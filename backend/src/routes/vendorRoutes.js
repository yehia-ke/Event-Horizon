import express from "express";
import {
  viewUpcomingBazaars,
  applyToBazaar,
  viewMyApplications,
  viewAcceptedApplications,
  uploadAttendeeIDs,
  getAttendeeID,
  payApplicationFee,
  cancelApplication,
} from "../controllers/vendorController.js";

import {
  updateVendorRequestStatus,
} from "../controllers/VendorApplicationController.js";

import {
  getOccupiedBooths,
  getOccupiedBoothsByEvent,
} from "../controllers/occupiedBoothsController.js";

import {
  createPaymentSession,
  verifyPayment,
  createVendorPaymentIntent,
  confirmVendorPayment,
} from "../controllers/stripeController.js";

import { authenticateToken } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

// Vendor actions
router.get("/bazaars", authenticateToken, viewUpcomingBazaars);
router.post("/apply", authenticateToken, applyToBazaar);
router.get("/applications", authenticateToken, viewMyApplications);
router.get("/accepted", authenticateToken, viewAcceptedApplications);

// Occupied booths/tracks endpoints (accessible to authenticated vendors)
router.get("/occupied-booths", authenticateToken, getOccupiedBooths);
router.get("/occupied-booths/event/:eventId", authenticateToken, getOccupiedBoothsByEvent);

// Attendee ID upload routes
router.post("/applications/:applicationId/attendee-id", authenticateToken, upload.single('idDocument'), uploadAttendeeIDs);
router.get("/applications/:applicationId/attendee-id/:attendeeIndex", authenticateToken, getAttendeeID);

// Payment route for vendors to record payment
router.post('/applications/:id/pay', authenticateToken, payApplicationFee);

// Stripe payment routes (embedded payment with PaymentIntent)
router.post('/applications/:id/create-payment-intent', authenticateToken, createVendorPaymentIntent);
router.post('/applications/:id/confirm-payment', authenticateToken, confirmVendorPayment);

// Legacy Stripe Checkout routes (redirect-based)
router.post('/applications/:id/create-payment-session', authenticateToken, createPaymentSession);
router.get('/payment/verify/:sessionId', authenticateToken, verifyPayment);

// Vendor cancel their application (only allowed if not paid)
router.post('/applications/:id/cancel', authenticateToken, cancelApplication);

// Admin or Events Office routes
router.patch("/applications/:id/status", authenticateToken, updateVendorRequestStatus);

export default router;