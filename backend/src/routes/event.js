import express from 'express';
import { getAllEvents, createTrip, editTrip } from '../controllers/EventController.js';
import { authenticateToken } from '../middleware/auth.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';

const router = express.Router();

router.get('/', getAllEvents);
router.route('/trips').post(authenticateToken, isEventsOffice, createTrip);
router.route('/trips/:id').put(authenticateToken, isEventsOffice, editTrip);

export default router;