import express from 'express';
import { VendorParticipation } from '../models/VendorParticipation.js';
// ✅ import the model
import { 
  createVendorRequest, 
  getAllVendorRequests, 
  getVendorRequestsByEvent, 
  updateVendorRequestStatus, 
  approveVendorRequest, 
  rejectVendorRequest 
} from '../controllers/VendorParticipationController.js';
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

// ✅ GET all applicants for Events Office dashboard
// src/routes/vendorParticipation.js
router.get(
  '/all-applicants',
  authenticateToken,
  requireAdminOrEventsOffice,
  async (req, res, next) => {
    try {
      const applicants = await VendorParticipation.find()
        .populate('vendorId', 'name email companyName')
        .populate('eventId', 'eventName name location startDate endDate') // include both in case of field mismatch
        .sort({ createdAt: -1 });

      // Map response for frontend
      const formatted = applicants.map(a => ({
        _id: a._id,
        companyName: a.companyName,
        eventName: a.eventId?.eventName || a.eventId?.name || "Unnamed Event",
        location: a.eventId?.location || "Unknown Location",
        type: a.eventType,
        status: a.status,
        startDate: a.eventId?.startDate,
        endDate: a.eventId?.endDate,
        description: a.businessDescription,
      }));

      res.json(formatted);
    } catch (err) {
      next(err);
    }
  }
);


export default router;
