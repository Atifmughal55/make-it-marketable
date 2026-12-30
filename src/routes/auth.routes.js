import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login } from "../controllers/auth.controller.js";

const router = Router();

// Ek IP se 15 minute mein 20 koshishein
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/register", authLimit, register);
router.post("/login", authLimit, login);

export default router;
