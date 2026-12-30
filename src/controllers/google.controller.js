import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/index.js";

const client = () =>
  new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );
const secure = process.env.NODE_ENV === "production";

export const googleStart = (req, res) => {
  // state: fake login requests rokne ke liye
  const state = crypto.randomBytes(32).toString("hex");
  res.cookie("oauthState", state, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 600000,
  });
  res.redirect(
    client().generateAuthUrl({ scope: ["openid", "email", "profile"], state }),
  );
};

export const googleCallback = async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state || state !== req.cookies.oauthState) {
    return res.status(400).json({ message: "Google login failed" });
  }
  res.clearCookie("oauthState");

  const oauth = client();
  const { tokens } = await oauth.getToken(code);
  const ticket = await oauth.verifyIdToken({
    idToken: tokens.id_token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const profile = ticket.getPayload();
  if (!profile.email_verified)
    return res.status(403).json({ message: "Email not verified" });

  const db = User.unscoped();
  let user = await db.findOne({ where: { googleId: profile.sub } });

  if (!user) {
    user = await db.findOne({ where: { email: profile.email.toLowerCase() } });
    // Unverified account ko link karna khatarnak hai
    if (user && !user.isEmailVerified) {
      return res
        .status(409)
        .json({ message: "Please log in with your password" });
    }
    if (user) await user.update({ googleId: profile.sub });
    else
      user = await User.create({
        name: (profile.name || "Google User").slice(0, 80).padEnd(2, "."),
        email: profile.email,
        password: crypto.randomBytes(32).toString("hex"), // random, kisi ko maloom nahi
        googleId: profile.sub,
        isEmailVerified: true,
      });
  }
  if (!user.isActive)
    return res.status(403).json({ message: "Account disabled" });

  const refreshToken = jwt.sign(
    { id: user.id, v: user.tokenVersion },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d", jwtid: crypto.randomUUID() },
  );
  await user.update({
    refreshTokenHash: crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex"),
    lastLoginAt: new Date(),
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.redirect("/api/health"); // React banne par frontend par bhejenge
};
