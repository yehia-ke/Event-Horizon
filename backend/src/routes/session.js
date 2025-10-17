import express from 'express';
import { 
  getAllSessions, 
  getSessionById, 
  createSession, 
  updateSession, 
  deleteSession, 
  joinSession, 
  leaveSession, 
  getUserSessions 
} from '../controllers/SessionController.js';
import { authenticateToken, requireEventsOffice, requireAdminOrEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// Public routes (or routes that need different auth)
router.get('/', getAllSessions); // Get all sessions (could be public for students to view)
router.get('/my-sessions', authenticateToken, getUserSessions); // Get current user's sessions

// Session management routes (Events Office only)
router.post('/', authenticateToken, requireEventsOffice, createSession);
router.get('/:sessionId', getSessionById);
router.put('/:sessionId', authenticateToken, requireEventsOffice, updateSession);
router.delete('/:sessionId', authenticateToken, requireAdminOrEventsOffice, deleteSession);

// Participant management routes
router.post('/:sessionId/join', authenticateToken, joinSession); // Students join sessions
router.post('/:sessionId/leave', authenticateToken, leaveSession); // Students/Events Office remove participants

export default router;