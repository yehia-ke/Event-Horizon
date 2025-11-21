import express from 'express';
import { authenticateToken, requireEventsOffice } from '../middleware/auth.js';
import { createPollFromVendorApplications, listPolls, getPollById, deletePoll } from '../controllers/PollController.js';

const router = express.Router();

// Create polls from vendor applications (Events Office only)
router.post('/create-from-apps', authenticateToken, requireEventsOffice, createPollFromVendorApplications);

// List polls
router.get('/', authenticateToken, requireEventsOffice, listPolls);

// Get poll by id
router.get('/:pollId', authenticateToken, requireEventsOffice, getPollById);

// Delete a poll
router.delete('/:pollId', authenticateToken, requireEventsOffice, deletePoll);

export default router;
