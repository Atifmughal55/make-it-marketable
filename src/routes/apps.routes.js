import express from "express";
import { getApps } from "../controllers/apps.controller.js";

const router = express.Router();

router.get("/", getApps);

export default router;
