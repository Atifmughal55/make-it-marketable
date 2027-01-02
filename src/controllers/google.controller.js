import { randomBytes, randomUUID, createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/index.js";
import { createSession } from "../services/session.service.js";
// Google OAuth Client
const client = () =>
  new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

const secure = process.env.NODE_ENV === "production";

// Google Login Start
export const googleStart = (req, res) => {
  const state = randomBytes(32).toString("hex");

  res.cookie("oauthState", state, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 600000,
  });

  res.redirect(
    client().generateAuthUrl({
      scope: ["openid", "email", "profile"],
      state,
    }),
  );
};

const findOrCreateGoogleUser = async (profile) => {
  const db = User.unscoped();
  const email = profile.email.toLowerCase();

  let user = await db.findOne({ where: { googleId: profile.sub } });
  if (user) return user.isActive ? { user } : { error: "Account disabled" };

  user = await db.findOne({ where: { email }, paranoid: false });
  if (user?.deletedAt) return { error: "Account deleted. Contact support." };
  if (user && !user.isEmailVerified)
    return { error: "Please log in with your password" };

  if (user) {
    await user.update({ googleId: profile.sub });
  } else {
    user = await User.create({
      name: (profile.name || "Google User").slice(0, 80).padEnd(2, "."),
      email,
      password: randomBytes(32).toString("hex"),
      googleId: profile.sub,
      isEmailVerified: true,
    });
  }
  return user.isActive ? { user } : { error: "Account disabled" };
};

// Google Login Callback
export const googleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;

    if (
      !code ||
      !state ||
      typeof state !== "string" ||
      state !== req.cookies?.oauthState
    ) {
      return res.status(400).json({
        message: "Invalid OAuth state or missing code",
      });
    }

    res.clearCookie("oauthState");

    const oauth = client();
    const { tokens } = await oauth.getToken(code);

    if (!tokens.id_token) {
      throw new Error("Google ID token missing");
    }

    const ticket = await oauth.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const profile = ticket.getPayload();

    if (!profile || !profile.email || !profile.email_verified) {
      return res.status(403).json({
        message: "Google email not verified",
      });
    }

    const { user, error } = await findOrCreateGoogleUser(profile);
    if (error) return res.status(403).json({ message: error });

    const refreshToken = await createSession(user, req);
    await user.update({
      lastLoginAt: new Date(),
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/v1/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.redirect(process.env.FRONTEND_URL || "http://localhost:5173");
  } catch (error) {
    console.error("GOOGLE CALLBACK ERROR:", error.message);
    return res.status(500).json({ message: "Google login failed" });
  }
};

export const googleTokenLogin = async (req, res) => {
  const { idToken } = req.body || {};
  if (typeof idToken !== "string") {
    return res.status(400).json({ message: "idToken is required" });
  }

  let profile;
  try {
    const ticket = await new OAuth2Client().verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Invalid Google token" });
  }
  if (!profile?.email || !profile.email_verified) {
    return res.status(403).json({ message: "Google email not verified" });
  }

  const { user, error } = await findOrCreateGoogleUser(profile);
  if (error) return res.status(403).json({ message: error });

  const refreshToken = await createSession(user, req);
  const accessToken = jwt.sign(
    { id: user.id, v: user.tokenVersion },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
  await user.update({ lastLoginAt: new Date() });
  res.json({ accessToken, refreshToken, user });
};
