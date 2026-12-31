import express from "express";
import {
  getApps,
  getAppById,
  getAppOverview,
  getAppGrowth,
} from "../controllers/apps.controller.js";

const router = express.Router();

router.get("/", getApps);
router.get("/:id/overview", getAppOverview);
router.get("/:id/growth", getAppGrowth);
router.get("/:id", getAppById);

export default router;
