import express from 'express';
import {
  submitEventComplaint,
  getAllComplaints,
  getComplaintById,
  updateComplaintStatus,
  getMyComplaints,
  deleteComplaint
} from '../controllers/eventComplaintController.js';
import { authenticateToken, requireEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// User routes - submit complaint for an event
router.post('/events/:eventId/complaints', authenticateToken, submitEventComplaint);

// User routes - get their own complaints
router.get('/my-complaints', authenticateToken, getMyComplaints);

// Events Office routes - get all complaints with optional filters
router.get('/complaints', authenticateToken, requireEventsOffice, getAllComplaints);

// Events Office routes - get single complaint details
router.get('/complaints/:complaintId', authenticateToken, requireEventsOffice, getComplaintById);

// Events Office routes - update complaint status/priority/resolution
router.patch('/complaints/:complaintId', authenticateToken, requireEventsOffice, updateComplaintStatus);

// Delete complaint - user can delete their own, Events Office can delete any
router.delete('/complaints/:complaintId', authenticateToken, deleteComplaint);

export default router;
