import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { protect } from "../middleware/auth.middleware.js";
import { getWallet, claimDaily } from "../controllers/credit.controller.js";

const router = Router();
router.use(rateLimit({ windowMs: 60 * 1000, limit: 30 }), protect);

router.get("/", getWallet);
router.post("/claim", claimDaily);

export default router;
