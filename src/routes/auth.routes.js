import express, { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  showReset,
  resetPassword,
  deleteAccount,
} from "../controllers/auth.controller.js";
import {
  showVerify,
  confirmVerify,
  resendVerify,
} from "../controllers/verify.controller.js";
import {
  googleStart,
  googleCallback,
  googleTokenLogin,
} from "../controllers/google.controller.js";
import {
  facebookStart,
  facebookCallback,
} from "../controllers/facebook.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Ek IP se 15 minute mein 20 koshishein
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/register", authLimit, register);
router.post("/login", authLimit, login);
router.post("/refresh", refresh);
router.post("/logout", protect, logout);
router.get("/me", protect, (req, res) => res.json({ user: req.user }));

router.get("/verify-email", authLimit, showVerify);
router.post("/verify-email", authLimit, confirmVerify);
router.post("/resend-verification", authLimit, protect, resendVerify);

router.post("/forgot-password", authLimit, forgotPassword);
router.get("/reset-password", authLimit, showReset);
router.post(
  "/reset-password",
  authLimit,
  express.urlencoded({ extended: false }),
  resetPassword,
);

router.get("/google", authLimit, googleStart);
router.get("/google/callback", authLimit, googleCallback);

router.get("/facebook", authLimit, facebookStart);
router.get("/facebook/callback", authLimit, facebookCallback);

router.delete("/me", authLimit, protect, deleteAccount);
router.post("/google/token", authLimit, googleTokenLogin);

export default router;
