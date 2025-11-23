import express from 'express';
import {
  applyToLoyaltyProgram,
  cancelLoyaltyProgram,
  getMyLoyaltyProgram,
  getAllActiveLoyaltyPrograms,
  updateLoyaltyProgram,
  getPendingLoyaltyPrograms,
  approveLoyaltyProgram,
  rejectLoyaltyProgram
} from '../controllers/loyaltyProgramController.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireAdminOrEventsOffice } from '../middleware/isEventsOffice.js';

const router = express.Router();

// Public route - Get all active loyalty programs (for students/staff to browse brands)
router.get('/active', getAllActiveLoyaltyPrograms);

// Vendor routes - require authentication
router.post('/apply', authenticateToken, applyToLoyaltyProgram);
router.get('/my-program', authenticateToken, getMyLoyaltyProgram);
router.put('/update', authenticateToken, updateLoyaltyProgram);
router.delete('/cancel', authenticateToken, cancelLoyaltyProgram);

// Admin/Events Office routes - require admin or events office role
router.get('/pending', authenticateToken, requireAdminOrEventsOffice, getPendingLoyaltyPrograms);
router.post('/:id/approve', authenticateToken, requireAdminOrEventsOffice, approveLoyaltyProgram);
router.post('/:id/reject', authenticateToken, requireAdminOrEventsOffice, rejectLoyaltyProgram);

export default router;
