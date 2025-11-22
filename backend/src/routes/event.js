
import express from 'express';
import { getAllEvents, createEvent, approveWorkshop, publishWorkshop, rejectWorkshop, deleteEvent, makePendingWorkshop, unpublishWorkshop, requestWorkshopEdit,  registerForEvent, unregisterForEvent, updateWorkshopEvent, createWorkshopEvent, editTrip, getEventComments, addCommentToEvent, deleteEventComment, sendWorkshopCertificates } from '../controllers/EventController.js';
import { authenticateToken, requireAdmin, requireEventsOffice, requireAdminOrEventsOffice } from '../middleware/auth.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';

const router = express.Router();

// Get all events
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

// Send certificates for completed workshops
router.post('/:workshopId/send-certificates', authenticateToken, requireEventsOffice, sendWorkshopCertificates);

// Comments & ratings
router.get('/:eventId/comments', getEventComments);
router.post('/:eventId/comments', authenticateToken, addCommentToEvent);
router.delete('/:eventId/comments/:commentId', authenticateToken, deleteEventComment);
router.put('/:workshopId', authenticateToken, updateWorkshopEvent);
router.route('/trips/:id').put(authenticateToken, isEventsOffice, editTrip);

export default router;