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
import { authenticateToken, requireAdmin, requireAdminOrEventsOffice, requireEventsOffice } from '../middleware/auth.js';
import { 
  getAllEvents, 
  deleteEvent, 
  approveWorkshop, 
  publishWorkshop, 
  rejectWorkshop, 
  makePendingWorkshop, 
  unpublishWorkshop, 
  requestWorkshopEdit,
  editTrip
} from '../controllers/EventController.js';
import { isEventsOffice } from '../middleware/isEventsOffice.js';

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
// router.delete('/:id', authenticateToken, requireAdmin, deleteRegistration);

/* ----------------------------- EVENTS OFFICE ROUTES ----------------------------- */
// Workshop management routes
router.post('/:eventId/approve', authenticateToken, requireEventsOffice, approveWorkshop);
router.post('/:eventId/publish', authenticateToken, requireEventsOffice, publishWorkshop);
router.post('/:eventId/reject', authenticateToken, requireEventsOffice, rejectWorkshop);
router.post('/:eventId/make-pending', authenticateToken, requireEventsOffice, makePendingWorkshop);
router.post('/:eventId/unpublish', authenticateToken, requireEventsOffice, unpublishWorkshop);
router.post('/:eventId/request-edit', authenticateToken, requireEventsOffice, requestWorkshopEdit);

// Trip edit route
router.put('/trips/:id', authenticateToken, isEventsOffice, editTrip);

// Delete event route (admin or events office)
router.delete('/:eventId', authenticateToken, requireAdminOrEventsOffice, deleteEvent);

export default router;
