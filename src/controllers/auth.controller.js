import { User } from "../models/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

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
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({ accessToken, user });
};
