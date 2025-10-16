import express from 'express';
import { 
  createConference, 
  getAllConferences, 
  getConferenceById, 
  updateConference, 
  deleteConference 
} from '../controllers/EventController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All conference routes require authentication
router.post('/', authenticateToken, createConference);
router.get('/', authenticateToken, getAllConferences);
router.get('/:conferenceId', authenticateToken, getConferenceById);
router.put('/:conferenceId', authenticateToken, updateConference);
router.delete('/:conferenceId', authenticateToken, deleteConference);

export default router;
