import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

// Login check: "Authorization: Bearer <token>"
export const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ message: "Please log in" });
  }

  const user = await User.unscoped().findByPk(payload.id);
  if (!user?.isActive || user.tokenVersion !== payload.v) {
    return res.status(401).json({ message: "Please log in" });
  }
  req.user = user;
  next();
};

// Role check, jaise allow("admin")
export const allow =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: "Not allowed" });
