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
  getUserWallet,
  adjustCredits,
  setPrice,
  getBusinessStats,
} from "../controllers/admin.controller.js";
import {
  listPackages,
  createPackage,
  updatePackage,
} from "../controllers/package.controller.js";
import {
  allPayments,
  reviewPayment,
} from "../controllers/payment.controller.js";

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

router.get("/users/:id/credits", getUserWallet);
router.post("/users/:id/credits", adjustCredits);

router.get("/packages", listPackages(true));
router.post("/packages", createPackage);
router.patch("/packages/:id", updatePackage);

router.get("/payments", allPayments);
router.patch("/payments/:id", reviewPayment);

router.put("/prices/:key", setPrice);

router.get("/stats/business", getBusinessStats);
export default router;
