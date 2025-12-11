import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';
import {
  createAWGEvent,
  getMyAWGEvents,
  getAllAWGEvents,
  getAWGEventById,
  updateAWGEventStatus,
  deleteAWGEvent,
  registerForAWGEvent,
  unregisterFromAWGEvent,
  getAcceptedAWGEvents
} from '../controllers/awgEventController.js';

const router = express.Router();

// Public routes (anyone authenticated can view accepted events)
router.get('/accepted', authenticateToken, getAcceptedAWGEvents);

// AWG routes (only AWG users can access)
router.post('/create', authenticateToken, createAWGEvent);
router.get('/my-events', authenticateToken, getMyAWGEvents);
router.delete('/:id', authenticateToken, deleteAWGEvent);

// Events Office routes (only Events Office can manage)
router.get('/all', authenticateToken, isEventsOffice, getAllAWGEvents);
router.patch('/:id/status', authenticateToken, isEventsOffice, updateAWGEventStatus);

// Event details and registration (authenticated users)
router.get('/:id', authenticateToken, getAWGEventById);
router.post('/:id/register', authenticateToken, registerForAWGEvent);
router.delete('/:id/register', authenticateToken, unregisterFromAWGEvent);

export default router;
