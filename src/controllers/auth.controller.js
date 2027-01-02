import { Op } from "sequelize";
import { User } from "../models/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import {
  hashToken,
  sendVerificationEmail,
  sendResetEmail,
} from "../services/email.service.js";
import {
  createSession,
  rotateSession,
  endSession,
  endAllSessions,
} from "../services/session.service.js";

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
  const refreshToken = await createSession(user, req);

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

  return sendTokens(req, res, refreshToken, { accessToken, user });
};

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
};

const isMobile = (req) => req.get("X-Client") === "mobile";
const WEEK = 7 * 24 * 60 * 60 * 1000;

// Mobile ko body mein, web ko httpOnly cookie mein
const sendTokens = (req, res, refreshToken, body) => {
  if (isMobile(req)) return res.json({ ...body, refreshToken });
  res.cookie("refreshToken", refreshToken, { ...COOKIE, maxAge: WEEK });
  return res.json(body);
};
export const refresh = async (req, res) => {
  // Web ki cookie kabhi body mein wapas nahi jani chahiye
  const token = isMobile(req)
    ? req.body?.refreshToken
    : req.cookies.refreshToken;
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

  return sendTokens(req, res, newRefresh, { accessToken });
};

export const logout = async (req, res) => {
  const token = isMobile(req)
    ? req.body?.refreshToken
    : req.cookies.refreshToken;
  if (token) await endSession(req.user.id, token);
  res.clearCookie("refreshToken", COOKIE);
  return res.json({ message: "Logged out" });
};
// ===== Forgot / Reset password =====
const isToken = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

export const forgotPassword = async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== "string") {
    return res.status(400).json({ message: "Email is required" });
  }

  const user = await User.unscoped().findOne({
    where: { email: email.trim().toLowerCase(), isActive: true },
  });
  // await nahi: response se pata na chale ke email registered hai ya nahi
  if (user) {
    sendResetEmail(user).catch((error) =>
      console.error("Reset email failed:", error.message),
    );
  }
  res.json({
    message: "If that email is registered, a reset link has been sent.",
  });
};

export const showReset = (req, res) => {
  if (!isToken(req.query.token)) return res.status(400).send("Invalid link.");
  res.send(`<form method="post" action="?token=${req.query.token}">
    <input type="password" name="password" placeholder="New password (10+ characters)"
      minlength="10" maxlength="72" required>
    <button>Change password</button></form>`);
};

export const resetPassword = async (req, res) => {
  const { token } = req.query;
  const { password } = req.body || {};

  if (
    typeof password !== "string" ||
    password.length < 10 ||
    Buffer.byteLength(password) > 72
  ) {
    return res
      .status(400)
      .json({ message: "Password must be 10 to 72 characters" });
  }

  const user =
    isToken(token) &&
    (await User.unscoped().findOne({
      where: {
        resetTokenHash: hashToken(token),
        resetTokenExpiresAt: { [Op.gt]: new Date() },
        isActive: true,
      },
    }));
  if (!user) {
    return res.status(400).json({ message: "Link is invalid or expired." });
  }

  await user.update({
    password,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    refreshTokenHash: null,
    tokenVersion: user.tokenVersion + 1, // purane sessions khatam
    failedLoginAttempts: 0,
    lockedUntil: null,
    isEmailVerified: true, // link isi inbox mein gaya tha
  });
  await endAllSessions(user.id);
  res.json({ message: "Password changed. Please log in." });
};

export const deleteAccount = async (req, res) => {
  const user = req.user;
  if (user.role === "admin") {
    return res
      .status(403)
      .json({ message: "Admin account cannot be deleted here" });
  }

  const { password, confirm } = req.body || {};
  // Social login wale users ko apna password maloom nahi hota
  const social = user.googleId || user.facebookId;
  const verified =
    typeof password === "string" &&
    (await bcrypt.compare(password, user.password));

  if (!(verified || (social && confirm === "DELETE"))) {
    return res.status(400).json({
      message: social ? 'Send confirm: "DELETE"' : "Incorrect password",
    });
  }

  await user.destroy(); // sirf deletedAt lagega
  await endAllSessions(user.id);
  res.clearCookie("refreshToken", COOKIE);
  return res.json({ message: "Account deleted" });
};
