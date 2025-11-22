import express from 'express';
import {
  registerForEvent,
  getMyEventRegistrations,
  getMyRegisteredEvents,
  getAllRegistrations,
  getEventRegistrations,
  deleteRegistration,
  debugUserEventState,
  cancelRegistration
} from '../controllers/eventRegistrationController.js';
import { authenticateToken, requireAdmin, requireAdminOrEventsOffice, requireEventsOffice, requireProfessorOrEventsOffice } from '../middleware/auth.js';
import { 
  getAllEvents,
  createEvent,
  deleteEvent, 
  approveWorkshop, 
  publishWorkshop, 
  rejectWorkshop, 
  makePendingWorkshop, 
  unpublishWorkshop, 
  requestWorkshopEdit,
  unrequestWorkshopEdit,
  editTrip,
  updateWorkshopEvent,
  sendWorkshopCertificates
} from '../controllers/EventController.js';
import { getEventComments, addCommentToEvent, deleteEventComment } from '../controllers/EventController.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';
import { archiveEvent } from '../controllers/EventController.js';

const router = express.Router();

/* ----------------------------- USER ROUTES ----------------------------- */
router.post('/register', authenticateToken, registerForEvent);
router.get('/my-registrations', authenticateToken, getMyEventRegistrations);
router.get('/my-registered-events', authenticateToken, getMyRegisteredEvents);
router.delete('/registrations/:registrationId/cancel', authenticateToken, cancelRegistration);
router.get('/debug-state', authenticateToken, debugUserEventState);
router.get('/', getAllEvents);

// Comments & ratings
router.get('/:eventId/comments', getEventComments);
router.post('/:eventId/comments', authenticateToken, addCommentToEvent);
router.delete('/:eventId/comments/:commentId', authenticateToken, deleteEventComment);

/* ----------------------------- EVENT CREATION ----------------------------- */
// Create event - Professors can only create workshops, Events Office can create all event types
router.post('/', authenticateToken, requireProfessorOrEventsOffice, createEvent);

/* ----------------------------- EVENTS OFFICE ROUTES ----------------------------- */
// Workshop management routes
router.post('/:eventId/approve', authenticateToken, requireEventsOffice, approveWorkshop);
router.post('/:eventId/publish', authenticateToken, requireEventsOffice, publishWorkshop);
router.post('/:eventId/reject', authenticateToken, requireEventsOffice, rejectWorkshop);
router.post('/:eventId/make-pending', authenticateToken, requireEventsOffice, makePendingWorkshop);
router.post('/:eventId/unpublish', authenticateToken, requireEventsOffice, unpublishWorkshop);
router.post('/:eventId/request-edit', authenticateToken, requireEventsOffice, requestWorkshopEdit);
router.post('/:eventId/unrequest-edit', authenticateToken, requireEventsOffice, unrequestWorkshopEdit);

// Send certificates for completed workshops
router.post('/:workshopId/send-certificates', authenticateToken, requireEventsOffice, sendWorkshopCertificates);

// Edit routes - specific routes first
router.put('/trips/:id', authenticateToken, isEventsOffice, editTrip);
router.put('/workshops/:workshopId', authenticateToken, updateWorkshopEvent);

// Delete event route (admin or events office)
router.delete('/:eventId', authenticateToken, requireAdminOrEventsOffice, deleteEvent);

// Archive event route (Events Office only)
router.patch('/:id/archive', authenticateToken, requireEventsOffice, archiveEvent);

export default router;
