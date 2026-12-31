import express from "express";
import { getApps, getAppById } from "../controllers/apps.controller.js";
const router = express.Router();

router.get("/", getApps);
router.get("/:id", getAppById);

export default router;
