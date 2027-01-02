import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
} from "../controllers/watchlist.controller.js";

const router = Router();
router.use(protect);

router.get("/", getWatchlist);
router.post("/:appId", addToWatchlist);
router.delete("/:appId", removeFromWatchlist);

export default router;
