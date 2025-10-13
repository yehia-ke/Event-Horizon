import express from 'express';
import {
  registerForEvent,
  getMyEventRegistrations,
  getAllRegistrations,
  getEventRegistrations,
  deleteRegistration
} from '../controllers/EventRegistrationController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { getAllEvents } from '../controllers/EventController.js';

const router = express.Router();

/* ----------------------------- USER ROUTES ----------------------------- */
router.post('/register', authenticateToken, registerForEvent);
router.get('/my-registrations', authenticateToken, getMyEventRegistrations);
router.get('/', getAllEvents);

/* ----------------------------- ADMIN ROUTES ----------------------------- */
router.get('/all', authenticateToken, requireAdmin, getAllRegistrations);
router.get('/event/:eventName', authenticateToken, requireAdmin, getEventRegistrations);
router.delete('/:id', authenticateToken, requireAdmin, deleteRegistration);

export default router;
