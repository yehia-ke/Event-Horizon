import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

// Create a notification for specific user(s)
export async function createNotification(userId, type, title, message, relatedId = null, relatedModel = null) {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel
    });
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

// Create notifications for all Events Office users
export async function createNotificationForEventsOffice(type, title, message, relatedId = null, relatedModel = null) {
  try {
    console.log('📧 Creating notification for Events Office...');
    console.log('Type:', type);
    console.log('Title:', title);
    console.log('Message:', message);
    
    // Find all Events Office users
    const eventsOfficeUsers = await User.find({ 
      role: { $in: ['events_office', 'eventsoffice'] } 
    });
    
    console.log(`Found ${eventsOfficeUsers.length} Events Office users`);
    
    if (eventsOfficeUsers.length === 0) {
      console.warn('⚠️ No Events Office users found in database!');
      return [];
    }
    
    // Create notification for each Events Office user
    const notifications = await Promise.all(
      eventsOfficeUsers.map(user => {
        console.log(`Creating notification for user: ${user.email}`);
        return createNotification(user._id, type, title, message, relatedId, relatedModel);
      })
    );
    
    console.log(`✅ Created ${notifications.length} notifications`);
    
    return notifications;
  } catch (error) {
    console.error('❌ Error creating notifications for Events Office:', error);
    throw error;
  }
}

// Get all notifications for a user
export async function getUserNotifications(req, res, next) {
  try {
    const userId = req.user.id; // Changed from req.user.userId to req.user.id
    const { unreadOnly } = req.query;
    
    console.log(`📬 Getting notifications for user: ${userId}`);
    
    const query = { userId };
    if (unreadOnly === 'true') {
      query.read = false;
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    const unreadCount = await Notification.countDocuments({ userId, read: false });
    
    console.log(`Found ${notifications.length} notifications, ${unreadCount} unread`);
    
    res.json({
      notifications,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
}

// Mark notification as read
export async function markNotificationAsRead(req, res, next) {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id; // Changed from req.user.userId to req.user.id
    
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { read: true },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ notification });
  } catch (error) {
    next(error);
  }
}

// Mark all notifications as read
export async function markAllNotificationsAsRead(req, res, next) {
  try {
    const userId = req.user.id; // Changed from req.user.userId to req.user.id
    
    await Notification.updateMany(
      { userId, read: false },
      { read: true }
    );
    
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
}

// Delete a notification
export async function deleteNotification(req, res, next) {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id; // Changed from req.user.userId to req.user.id
    
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      userId
    });
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    next(error);
  }
}

// Get unread count
export async function getUnreadCount(req, res, next) {
  try {
    const userId = req.user.id; // Changed from req.user.userId to req.user.id
    
    console.log(`📊 Getting unread count for user: ${userId}`);
    
    const count = await Notification.countDocuments({ userId, read: false });
    
    console.log(`Found ${count} unread notifications`);
    
    res.json({ unreadCount: count });
  } catch (error) {
    next(error);
  }
}
