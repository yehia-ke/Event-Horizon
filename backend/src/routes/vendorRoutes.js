// backend/src/routes/vendorRoutes.js
import express from "express";
import {
  viewUpcomingBazaars,
  applyToBazaar,
  viewAcceptedApplications,
} from "../controllers/vendorController.js";

import {
  getMyVendorRequests,
  getApplicantsForBazaar,     // ✅ Add this
  updateVendorRequestStatus,   // ✅ And this
} from "../controllers/VendorParticipationController.js";

import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// ✅ Vendor actions
router.get("/bazaars", authenticateToken, viewUpcomingBazaars);
router.post("/apply", authenticateToken, applyToBazaar);
router.get("/accepted", authenticateToken, viewAcceptedApplications);

// ✅ Unified endpoint for vendor’s own applications
router.get("/my-applications", authenticateToken, getMyVendorRequests);

// ✅ Admin or Events Office routes (depending on permissions)
router.get("/bazaars/:bazaarId/applicants", authenticateToken, getApplicantsForBazaar);
router.patch("/applications/:id/status", authenticateToken,   updateVendorRequestStatus,
);

export default router;
