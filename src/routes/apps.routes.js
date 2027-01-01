import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  getApps,
  getAppById,
  getAppOverview,
  getAppGrowth,
  compareApps,
  getRankings,
} from "../controllers/apps.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();
const appsLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Try again shortly." },
});

router.use(appsLimit);
router.use(protect);

router.get("/", getApps);
router.get("/compare", compareApps);
router.get("/rankings", getRankings); // /:id se upar
router.get("/:id/overview", getAppOverview);
router.get("/:id/growth", getAppGrowth);
router.get("/:id", getAppById); // hamesha aakhir mein
export default router;
