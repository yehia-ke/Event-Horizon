import express from "express";
import {
  viewUpcomingBazaars,
  applyToBazaar,
  viewMyApplications,
  viewAcceptedApplications,
} from "../controllers/vendorController.js";

import {
  updateVendorRequestStatus,
} from "../controllers/VendorApplicationController.js";

import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Vendor actions
router.get("/bazaars", authenticateToken, viewUpcomingBazaars);
router.post("/apply", authenticateToken, applyToBazaar);
router.get("/applications", authenticateToken, viewMyApplications);
router.get("/accepted", authenticateToken, viewAcceptedApplications);

// Admin or Events Office routes
router.patch("/applications/:id/status", authenticateToken, updateVendorRequestStatus);

export default router;