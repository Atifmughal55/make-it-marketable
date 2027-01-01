import { User } from "../models/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendVerificationEmail } from "../services/email.service.js";

export const register = async (req, res) => {
  // Sirf yeh 3 fields lo, "role" user se kabhi nahi lena
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res
      .status(400)
      .json({ message: "Name, email and password are required" });
  }

  // bcrypt 72 bytes se aage nahi parhta
  if (password.length < 10 || Buffer.byteLength(password) > 72) {
    return res
      .status(400)
      .json({ message: "Password must be 10 to 72 characters" });
  }

  try {
    const user = await User.create({ name: name.trim(), email, password });

    // Email fail ho to bhi account ban jaye; user resend kar sakta hai
    await sendVerificationEmail(user).catch((error) =>
      console.error("Verification email failed:", error.message),
    );

    return res.status(201).json({ user }); // toJSON secrets hata deta hai
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ message: "Email already registered" });
    }
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({ message: "Invalid name or email" });
    }
    throw error;
  }
};

// Same time taken if the email will be wrong
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

export const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.unscoped().findOne({
    where: { email: email.trim().toLowerCase() },
  });
  const matches = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  const locked = user?.lockedUntil > new Date();

  if (!user || !matches || locked || !user.isActive) {
    // 15 minutes lock for every 5 wrong attempts
    if (user && !matches && !locked) {
      const attempts = user.failedLoginAttempts + 1;
      await user.update({
        failedLoginAttempts: attempts >= 5 ? 0 : attempts,
        lockedUntil:
          attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      });
    }
    return res.status(401).json({ message: "Login failed" });
  }

  const accessToken = jwt.sign(
    { id: user.id, v: user.tokenVersion },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
  const refreshToken = jwt.sign(
    { id: user.id, v: user.tokenVersion },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d", jwtid: crypto.randomUUID() },
  );

  // Database mein token nahi, us ka hash rakho
  await user.update({
    refreshTokenHash: crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex"),
    failedLoginAttempts: 0,
    lockedUntil: null,
    lastLoginAt: new Date(),
  });

  // httpOnly cookie ko JavaScript nahi parh sakti
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken, user });
};

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
};

export const refresh = async (req, res) => {
  const token = req.cookies.refreshToken;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ message: "Please log in" });
  }

  const user = await User.unscoped().findByPk(payload.id);
  if (
    !user?.isActive ||
    user.tokenVersion !== payload.v ||
    user.refreshTokenHash !== hash(token)
  ) {
    return res.status(401).json({ message: "Please log in" });
  }

  // Har refresh par naya token; purana bekaar
  const data = { id: user.id, v: user.tokenVersion };
  const accessToken = jwt.sign(data, process.env.JWT_ACCESS_SECRET, {
    expiresIn: "15m",
  });
  const newRefresh = jwt.sign(data, process.env.JWT_REFRESH_SECRET, {
    expiresIn: "7d",
    jwtid: crypto.randomUUID(),
  });
  await user.update({ refreshTokenHash: hash(newRefresh) });

  res.cookie("refreshToken", newRefresh, {
    ...COOKIE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return res.json({ accessToken });
};

export const logout = async (req, res) => {
  // tokenVersion barhane se saare purane tokens khatam
  await req.user.update({
    refreshTokenHash: null,
    tokenVersion: req.user.tokenVersion + 1,
  });
  res.clearCookie("refreshToken", COOKIE);
  return res.json({ message: "Logged out" });
};
