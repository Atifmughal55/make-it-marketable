import { randomBytes, randomUUID, createHash, createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const secure = process.env.NODE_ENV === "production";

export const facebookStart = (req, res) => {
  const state = randomBytes(32).toString("hex");
  res.cookie("fbState", state, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 600000,
  });
  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID,
    redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
    scope: "email,public_profile",
    state,
  });
  res.redirect(
    `https://www.facebook.com/${process.env.FACEBOOK_API_VERSION}/dialog/oauth?${params}`,
  );
};

// Graph API se JSON lao
const graph = async (path, params) => {
  const url = `https://graph.facebook.com/${process.env.FACEBOOK_API_VERSION}/${path}?${new URLSearchParams(params)}`;
  const data = await (await fetch(url)).json();
  if (data.error) throw new Error(data.error.message);
  return data;
};

export const facebookCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    if (typeof code !== "string" || !state || state !== req.cookies?.fbState) {
      return res.status(400).json({ message: "Facebook login failed" });
    }
    res.clearCookie("fbState");

    const { access_token } = await graph("oauth/access_token", {
      client_id: process.env.FACEBOOK_APP_ID,
      client_secret: process.env.FACEBOOK_APP_SECRET,
      redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
      code,
    });
    const profile = await graph("me", {
      fields: "id,name,email",
      access_token,
      appsecret_proof: createHmac("sha256", process.env.FACEBOOK_APP_SECRET)
        .update(access_token)
        .digest("hex"),
    });

    let user = await User.unscoped().findOne({
      where: { facebookId: profile.id },
    });

    if (!user) {
      if (!profile.email) {
        return res
          .status(400)
          .json({ message: "Facebook did not share an email" });
      }
      const email = profile.email.toLowerCase();
      // Sirf email match hone par account link nahi karte
      if (await User.findOne({ where: { email }, paranoid: false })) {
        return res.status(409).json({
          message: "Email already registered. Use your original login",
        });
      }
      user = await User.create({
        name: (profile.name || "Facebook User").slice(0, 80).padEnd(2, "."),
        email,
        password: randomBytes(32).toString("hex"),
        facebookId: profile.id,
      });
    }
    if (!user.isActive)
      return res.status(403).json({ message: "Account disabled" });

    const refreshToken = jwt.sign(
      { id: user.id, v: user.tokenVersion },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d", jwtid: randomUUID() },
    );
    await user.update({
      refreshTokenHash: createHash("sha256").update(refreshToken).digest("hex"),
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
    console.error("FACEBOOK CALLBACK ERROR:", error.message);
    res.status(500).json({ message: "Facebook login failed" });
  }
};
