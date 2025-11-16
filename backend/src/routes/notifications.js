import express from 'express';
import {
  getMyNotifications,
  getUnreadCount,
  getVendorRequestNotifications,
  getUnreadVendorRequestCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  triggerReminderCreation
} from '../controllers/notificationController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// User notification routes
router.get('/my-notifications', authenticateToken, getMyNotifications);
router.get('/unread-count', authenticateToken, getUnreadCount);
router.put('/:notificationId/read', authenticateToken, markAsRead);
router.put('/mark-all-read', authenticateToken, markAllAsRead);
router.delete('/:notificationId', authenticateToken, deleteNotification);

// Vendor request notification routes (Admin and Events Office only)
router.get('/vendor-requests', authenticateToken, getVendorRequestNotifications);
router.get('/vendor-requests/unread-count', authenticateToken, getUnreadVendorRequestCount);

// Admin route to manually trigger reminder creation (for testing)
router.post('/trigger-reminders', authenticateToken, requireAdmin, triggerReminderCreation);

export default router;
