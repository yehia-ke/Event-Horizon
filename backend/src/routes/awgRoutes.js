import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';
import {
  createAWGRequest,
  getAllAWGRequests,
  getMyAWGRequests,
  getAWGRequestById,
  updateAWGRequestStatus,
  deleteAWGRequest
} from '../controllers/awgController.js';

const router = express.Router();

// Professor routes
router.post('/request', authenticateToken, createAWGRequest); // Professor creates AWG request
router.get('/my-requests', authenticateToken, getMyAWGRequests); // Professor gets their AWG requests
router.delete('/request/:id', authenticateToken, deleteAWGRequest); // Professor deletes their pending request

// Events Office routes
router.get('/requests', authenticateToken, isEventsOffice, getAllAWGRequests); // Events Office gets all requests
router.get('/request/:id', authenticateToken, isEventsOffice, getAWGRequestById); // Events Office gets specific request
router.patch('/request/:id/status', authenticateToken, isEventsOffice, updateAWGRequestStatus); // Events Office accepts/rejects request

export default router;
