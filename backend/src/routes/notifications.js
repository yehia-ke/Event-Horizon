import express from 'express';
import { 
  getUserNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead,
  deleteNotification,
  getUnreadCount
} from '../controllers/NotificationController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Specific routes MUST come before parameterized routes
// Get unread count
router.get('/unread-count', getUnreadCount);

// Mark all notifications as read
router.patch('/read-all', markAllNotificationsAsRead);

// Get user's notifications
router.get('/', getUserNotifications);

// Mark notification as read (parameterized route - must come after specific routes)
router.patch('/:notificationId/read', markNotificationAsRead);

// Delete notification (parameterized route - must come after specific routes)
router.delete('/:notificationId', deleteNotification);

export default router;
