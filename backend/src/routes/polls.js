import express from 'express';
import { authenticateToken, requireEventsOffice } from '../middleware/auth.js';
import { createPollFromVendorApplications, listPolls, getPollById, deletePoll, voteOnPoll, resolvePoll } from '../controllers/pollController.js';

const router = express.Router();

// Create polls from vendor applications (Events Office only)
router.post('/create-from-apps', authenticateToken, requireEventsOffice, createPollFromVendorApplications);

// List polls (authenticated users)
router.get('/', authenticateToken, listPolls);

// Get poll by id (authenticated users)
router.get('/:pollId', authenticateToken, getPollById);

// Vote on a poll (authenticated users - allowed roles enforced in controller)
router.post('/:pollId/vote', authenticateToken, voteOnPoll);

// Resolve a poll by accepting a winner (Events Office only)
router.post('/:pollId/resolve', authenticateToken, requireEventsOffice, resolvePoll);

// Delete a poll
router.delete('/:pollId', authenticateToken, requireEventsOffice, deletePoll);

export default router;
