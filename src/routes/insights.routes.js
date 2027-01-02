import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { protect } from "../middleware/auth.middleware.js";
import { charge } from "../middleware/charge.middleware.js";
import {
  getOpportunities,
  getRising,
  readFilters,
  readRising,
} from "../controllers/insights.controller.js";

const router = Router();
router.use(rateLimit({ windowMs: 60 * 1000, limit: 30 }), protect);

router.get(
  "/opportunities",
  charge({
    type: "opportunity",
    cost: () => 15,
    key: (req) => JSON.stringify(readFilters(req.query)),
    hasData: (body) => body.opportunities?.length > 0,
  }),
  getOpportunities,
);

router.get(
  "/rising",
  charge({
    type: "rising",
    cost: () => 10,
    key: (req) => JSON.stringify(readRising(req.query)),
    hasData: (body) => body.rising?.length > 0 || body.newEntries?.length > 0,
  }),
  getRising,
);

export default router;
