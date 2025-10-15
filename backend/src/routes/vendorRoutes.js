import express from 'express';
import { authenticateToken } from '../middleware/auth.js';

import {
  createVendorRequest,
  getAllVendorRequests,
  getVendorRequestsByEvent,
  updateVendorRequestStatus,
  approveVendorRequest,
  getMyVendorRequests,  
  rejectVendorRequest
} from '../controllers/VendorParticipationController.js';
import { viewUpcomingBazaars } from '../controllers/vendorController.js';

const router = express.Router();

// Vendor applies to an event (bazaar or booth)
router.post('/apply', createVendorRequest);

// Vendor views all their applications (requires login)
// router.get('/applications', authenticateToken, getAllVendorRequests);

// View upcoming bazaars
router.get('/bazaars', authenticateToken, viewUpcomingBazaars);

// Get all requests for a specific event (admin/events office)
router.get('/event/:eventId', authenticateToken, getVendorRequestsByEvent);

// Update status (accept/reject)
router.put('/status/:requestId', authenticateToken, updateVendorRequestStatus);
router.put('/approve/:requestId', authenticateToken, approveVendorRequest);
router.put('/reject/:requestId', authenticateToken, rejectVendorRequest);

router.get('/my-applications', authenticateToken, getMyVendorRequests);

export default router;
