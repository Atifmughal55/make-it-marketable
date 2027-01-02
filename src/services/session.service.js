import crypto from "crypto";
import jwt from "jsonwebtoken";
import UserSession from "../models/UserSession.model.js";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

const sign = (user, sid) =>
  jwt.sign(
    { id: user.id, v: user.tokenVersion, sid },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: "7d",
      jwtid: crypto.randomUUID(),
    },
  );

export const createSession = async (user, req) => {
  const id = crypto.randomUUID();
  const token = sign(user, id);
  await UserSession.create({
    id,
    userId: user.id,
    tokenHash: hash(token),
    userAgent: req.get("User-Agent")?.slice(0, 255),
    expiresAt: new Date(Date.now() + WEEK),
  });
  return token;
};

// Purana token sirf aik dafa chalega
export const rotateSession = async (user, sid, oldToken) => {
  const token = sign(user, sid);
  const [count] = await UserSession.update(
    { tokenHash: hash(token), expiresAt: new Date(Date.now() + WEEK) },
    { where: { id: sid, userId: user.id, tokenHash: hash(oldToken) } },
  );
  return count ? token : null;
};

export const endSession = (userId, token) =>
  UserSession.destroy({ where: { userId, tokenHash: hash(token) } });

export const endAllSessions = (userId) =>
  UserSession.destroy({ where: { userId } });
