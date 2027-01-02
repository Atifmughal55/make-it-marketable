import { Router } from "express";
import { allow, protect } from "../middleware/auth.middleware.js";
import {
  getStats,
  getUsers,
  updateUser,
  updateApp,
  deleteApp,
  getRuns,
  startCollection,
  getCountries,
  restoreUser,
} from "../controllers/admin.controller.js";

const router = Router();
router.use(protect, allow("admin"));

router.get("/stats", getStats);
router.get("/users", getUsers);
router.patch("/users/:id", updateUser);

router.patch("/apps/:id", updateApp);
router.delete("/apps/:id", deleteApp);
router.get("/runs", getRuns);
router.post("/collect", startCollection);
router.get("/countries", getCountries);
router.post("/users/:id/restore", restoreUser);
export default router;
