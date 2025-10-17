// backend/src/routes/vendorRoutes.js
import express from "express";
import {
  viewUpcomingBazaars,
  applyToBazaar,
  viewAcceptedApplications,
} from "../controllers/vendorController.js";
import { getMyVendorRequests } from "../controllers/VendorParticipationController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// ✅ Vendor actions
router.get("/bazaars", authenticateToken, viewUpcomingBazaars);
router.post("/apply", authenticateToken, applyToBazaar);
router.get("/accepted", authenticateToken, viewAcceptedApplications);

// ✅ Unified endpoint for vendor’s own applications
router.get("/my-applications", authenticateToken, getMyVendorRequests);

export default router;
