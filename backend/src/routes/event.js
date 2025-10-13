import express from 'express';
import { getAllEvents, createEvent, approveWorkshop, publishWorkshop, rejectWorkshop, deleteEvent } from '../controllers/EventController.js';
import { authenticateToken, requireAdmin, requireEventsOffice } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAllEvents);
router.post('/', authenticateToken, createEvent);

// Admin-only routes
router.delete('/:eventId', authenticateToken, requireAdmin, deleteEvent);

// Events Office only workshop management routes
router.post('/:eventId/approve', authenticateToken, requireEventsOffice, approveWorkshop);
router.post('/:eventId/publish', authenticateToken, requireEventsOffice, publishWorkshop);
router.post('/:eventId/reject', authenticateToken, requireEventsOffice, rejectWorkshop);

export default router;