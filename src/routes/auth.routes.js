import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  register,
  login,
  refresh,
  logout,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import {
  googleStart,
  googleCallback,
} from "../controllers/google.controller.js";
import {
  facebookStart,
  facebookCallback,
} from "../controllers/facebook.controller.js";

const router = Router();

// Ek IP se 15 minute mein 20 koshishein
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/register", authLimit, register);
router.post("/login", authLimit, login);
router.post("/refresh", refresh);
router.post("/logout", protect, logout);
router.get("/me", protect, (req, res) => res.json({ user: req.user }));

router.get("/google", authLimit, googleStart);
router.get("/google/callback", authLimit, googleCallback);

router.get("/facebook", authLimit, facebookStart);
router.get("/facebook/callback", authLimit, facebookCallback);

export default router;
