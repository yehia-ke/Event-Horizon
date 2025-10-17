import express from 'express';
import { getAllEvents, createEvent, approveWorkshop, publishWorkshop, rejectWorkshop, deleteEvent, makePendingWorkshop, unpublishWorkshop, requestWorkshopEdit } from '../controllers/EventController.js';
import { authenticateToken, requireAdmin, requireEventsOffice, requireAdminOrEventsOffice } from '../middleware/auth.js';
import { getAllEvents, registerForEvent, unregisterForEvent } from '../controllers/EventController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();


router.get('/', getAllEvents);
router.post('/', authenticateToken, createEvent);

// Admin and Events Office routes
router.delete('/:eventId', authenticateToken, requireAdminOrEventsOffice, deleteEvent);

// Events Office only workshop management routes
router.post('/:eventId/approve', authenticateToken, requireEventsOffice, approveWorkshop);
router.post('/:eventId/publish', authenticateToken, requireEventsOffice, publishWorkshop);
router.post('/:eventId/reject', authenticateToken, requireEventsOffice, rejectWorkshop);
router.post('/:eventId/make-pending', authenticateToken, requireEventsOffice, makePendingWorkshop);
router.post('/:eventId/unpublish', authenticateToken, requireEventsOffice, unpublishWorkshop);
router.post('/:eventId/request-edit', authenticateToken, requireEventsOffice, requestWorkshopEdit);
router.post('/:eventId/register', authenticateToken, registerForEvent);
router.post('/:eventId/unregister', authenticateToken, unregisterForEvent);

export default router;