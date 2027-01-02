import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  getApps,
  getAppById,
  getAppOverview,
  getAppGrowth,
  compareApps,
  getRankings,
  getRankHistory,
  getAsoAudit,
} from "../controllers/apps.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { charge } from "../middleware/charge.middleware.js";

const router = express.Router();

const list = (ids) => [
  ...new Set(
    String(ids || "")
      .split(",")
      .map((i) => i.trim())
      .filter(Boolean),
  ),
];

const compareCharge = charge({
  type: "compare",
  price: (req) => (list(req.query.ids).length > 2 ? "compareMany" : "compare2"),
  key: (req) =>
    `${list(req.query.ids).sort()}|${String(req.query.country || "").toUpperCase()}`,
  hasData: (body) =>
    body.comparison?.some(
      (app) => Object.keys(app.latestMetricsByCountry).length,
    ),
});

const growthCharge = charge({
  type: "growth",
  price: () => "growth",
  key: (req) =>
    `${req.params.id}|${String(req.query.country || "").toUpperCase()}`,
  hasData: (body) => ["success", "partial"].includes(body.status),
});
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
router.get("/compare", compareCharge, compareApps);
router.get("/rankings", getRankings); // /:id se upar
router.get("/:id/overview", getAppOverview);
router.get("/:id/growth", growthCharge, getAppGrowth);
router.get(
  "/:id/rank-history",
  charge({
    type: "rankHistory",
    price: () => "rankHistory",
    key: (req) =>
      `${req.params.id}|${String(req.query.country || "US").toUpperCase()}|${req.query.chartType || "free"}`,
    hasData: (body) => body.history?.length > 1,
  }),
  getRankHistory,
);

router.get(
  "/:id/aso",
  charge({
    type: "aso",
    price: () => "aso",
    key: (req) => req.params.id,
    hasData: (body) => Boolean(body.audit),
  }),
  getAsoAudit,
);
router.get("/:id", getAppById); // hamesha aakhir mein
export default router;
