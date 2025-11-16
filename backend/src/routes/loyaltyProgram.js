import express from 'express';
import {
  applyToLoyaltyProgram,
  cancelLoyaltyProgram,
  getMyLoyaltyProgram,
  getAllActiveLoyaltyPrograms,
  updateLoyaltyProgram
} from '../controllers/loyaltyProgramController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Public route - Get all active loyalty programs (for students/staff to browse brands)
router.get('/active', getAllActiveLoyaltyPrograms);

// Vendor routes - require authentication
router.post('/apply', authenticateToken, applyToLoyaltyProgram);
router.get('/my-program', authenticateToken, getMyLoyaltyProgram);
router.put('/update', authenticateToken, updateLoyaltyProgram);
router.delete('/cancel', authenticateToken, cancelLoyaltyProgram);

export default router;
