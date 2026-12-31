import express from "express";

import {
  getApps,
  getAppById,
  getAppOverview,
  getAppGrowth,
  compareApps,
} from "../controllers/apps.controller.js";

const router = express.Router();

router.get("/", getApps);

// Specific routes first
router.get("/compare", compareApps);
router.get("/:id/overview", getAppOverview);
router.get("/:id/growth", getAppGrowth);

// Generic route always last
router.get("/:id", getAppById);

export default router;
