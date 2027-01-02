import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { protect } from "../middleware/auth.middleware.js";
import { charge } from "../middleware/charge.middleware.js";
import {
  getCountryGap,
  getOpportunities,
  getRising,
  readFilters,
  readGap,
  readRising,
} from "../controllers/insights.controller.js";

const router = Router();
router.use(rateLimit({ windowMs: 60 * 1000, limit: 30 }), protect);

router.get(
  "/opportunities",
  charge({
    type: "opportunity",
    price: () => "opportunity",
    key: (req) => JSON.stringify(readFilters(req.query)),
    hasData: (body) => body.opportunities?.length > 0,
  }),
  getOpportunities,
);

router.get(
  "/rising",
  charge({
    type: "rising",
    price: () => "rising",
    key: (req) => JSON.stringify(readRising(req.query)),
    hasData: (body) => body.rising?.length > 0 || body.newEntries?.length > 0,
  }),
  getRising,
);

router.get(
  "/country-gap",
  charge({
    type: "gap",
    price: () => "gap",
    key: (req) => JSON.stringify(readGap(req.query)),
    hasData: (body) => body.apps?.length > 0,
  }),
  getCountryGap,
);
export default router;
