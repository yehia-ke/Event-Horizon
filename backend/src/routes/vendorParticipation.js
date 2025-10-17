import express from 'express';
import { createVendorRequest, getAllVendorRequests, getVendorRequestsByEvent, updateVendorRequestStatus, approveVendorRequest, rejectVendorRequest } from '../controllers/VendorParticipationController.js';
import { authenticateToken, requireAdminOrEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// Create vendor participation request (no auth required - for vendors)
router.post('/', createVendorRequest);

// All other routes require admin or events office authentication
router.get('/', authenticateToken, requireAdminOrEventsOffice, getAllVendorRequests);
router.get('/event/:eventId', authenticateToken, requireAdminOrEventsOffice, getVendorRequestsByEvent);

// Flexible status update route (any status to any status)
router.put('/:requestId/status', authenticateToken, requireAdminOrEventsOffice, updateVendorRequestStatus);

// Legacy routes (maintained for backward compatibility)
router.post('/:requestId/approve', authenticateToken, requireAdminOrEventsOffice, approveVendorRequest);
router.post('/:requestId/reject', authenticateToken, requireAdminOrEventsOffice, rejectVendorRequest);

export default router;