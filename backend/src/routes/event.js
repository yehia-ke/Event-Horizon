
import express from 'express';
import { getAllEvents, createWorkshopEvent, updateWorkshopEvent } from '../controllers/EventController.js';

const router = express.Router();

// Get all events
router.get('/', getAllEvents);

// Create a workshop event
router.post('/', createWorkshopEvent);

// Update a workshop event
router.put('/:workshopId', updateWorkshopEvent);

export default router;