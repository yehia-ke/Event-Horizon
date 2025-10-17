import express from 'express';
import { getAllUsers, createAdminUser, deleteUser, toggleUserStatus, getUserById } from '../controllers/UserController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();


router.get('/', authenticateToken, requireAdmin, getAllUsers);
router.post('/create-admin', authenticateToken, requireAdmin, createAdminUser);
router.delete('/:userId', authenticateToken, requireAdmin, deleteUser);
router.patch('/:userId/toggle-status', authenticateToken, requireAdmin, toggleUserStatus);
// Public route for fetching user by ID (for event organizer display)
router.get('/:userId', getUserById);

export default router;