import express from 'express';
import { getAllEvents, registerForEvent, unregisterForEvent } from '../controllers/EventController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();


router.get('/', getAllEvents);
router.post('/:eventId/register', authenticateToken, registerForEvent);
router.post('/:eventId/unregister', authenticateToken, unregisterForEvent);

export default router;