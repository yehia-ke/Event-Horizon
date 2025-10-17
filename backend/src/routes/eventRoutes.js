import express from 'express';
import {
  registerForEvent,
  getMyEventRegistrations,
  getMyRegisteredEvents,
  getAllRegistrations,
  getEventRegistrations,
  deleteRegistration,
  debugUserEventState
} from '../controllers/EventRegistrationController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { getAllEvents } from '../controllers/EventController.js';

const router = express.Router();

/* ----------------------------- USER ROUTES ----------------------------- */
router.post('/register', authenticateToken, registerForEvent);
router.get('/my-registrations', authenticateToken, getMyEventRegistrations);
router.get('/my-registered-events', authenticateToken, getMyRegisteredEvents);
router.get('/debug-state', authenticateToken, debugUserEventState);
router.get('/', getAllEvents);

/* ----------------------------- ADMIN ROUTES ----------------------------- */
router.get('/all', authenticateToken, requireAdmin, getAllRegistrations);
router.get('/event/:eventName', authenticateToken, requireAdmin, getEventRegistrations);
router.delete('/:id', authenticateToken, requireAdmin, deleteRegistration);

export default router;
