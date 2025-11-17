import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';

// Get all notifications for the logged-in user
export async function getMyNotifications(req, res) {
  try {
    const userId = req.user.id;
    const { isRead } = req.query;

    const filter = { user: userId };
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get unread notification count
export async function getUnreadCount(req, res) {
  try {
    const userId = req.user.id;
    const count = await Notification.countDocuments({ user: userId, isRead: false });
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get vendor request notifications (for Admin and Events Office)
export async function getVendorRequestNotifications(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Only allow admin and events_office to access this endpoint
    if (!['admin', 'events_office'].includes(userRole)) {
      return res.status(403).json({ message: 'Access denied. Only Admin and Events Office can view vendor request notifications.' });
    }

    const { isRead } = req.query;

    const filter = { 
      user: userId,
      type: { $in: ['vendor_request_pending', 'vendor_request_approved', 'vendor_request_rejected'] }
    };
    
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const notifications = await Notification.find(filter)
      .populate('vendorRequest')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching vendor request notifications:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get unread vendor request notification count (for Admin and Events Office)
export async function getUnreadVendorRequestCount(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Only allow admin and events_office to access this endpoint
    if (!['admin', 'events_office'].includes(userRole)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const count = await Notification.countDocuments({ 
      user: userId, 
      isRead: false,
      type: { $in: ['vendor_request_pending', 'vendor_request_approved', 'vendor_request_rejected'] }
    });

    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread vendor request count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get loyalty program notifications (for Admin and Events Office - pending programs)
export async function getLoyaltyProgramNotifications(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Only allow admin and events_office to access pending program notifications
    if (!['admin', 'events_office'].includes(userRole)) {
      return res.status(403).json({ message: 'Access denied. Only Admin and Events Office can view loyalty program requests.' });
    }

    const { isRead } = req.query;

    const filter = { 
      user: userId,
      type: { $in: ['loyalty_program_pending', 'loyalty_program_approved', 'loyalty_program_rejected'] }
    };
    
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const notifications = await Notification.find(filter)
      .populate('loyaltyProgramId')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching loyalty program notifications:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get unread loyalty program notification count (for Admin and Events Office)
export async function getUnreadLoyaltyProgramCount(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Only allow admin and events_office to access this endpoint
    if (!['admin', 'events_office'].includes(userRole)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const count = await Notification.countDocuments({ 
      user: userId, 
      isRead: false,
      type: { $in: ['loyalty_program_pending', 'loyalty_program_approved', 'loyalty_program_rejected'] }
    });

    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread loyalty program count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Mark notification as read
export async function markAsRead(req, res) {
  try {
    const userId = req.user.id;
    const { notificationId } = req.params;

    const notification = await Notification.findOne({ _id: notificationId, user: userId });
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    res.json({ message: 'Notification marked as read', notification });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Mark all notifications as read
export async function markAllAsRead(req, res) {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { user: userId, isRead: false },
      { isRead: true }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete a notification
export async function deleteNotification(req, res) {
  try {
    const userId = req.user.id;
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndDelete({ _id: notificationId, user: userId });
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Background job: Create event reminder notifications
// This should be called by a scheduled job (e.g., cron job)
export async function createEventReminders() {
  try {
    const now = new Date();
    
    // Wider time windows - check within 30-minute buffer for each reminder to catch events
    const oneDayFromNowMin = new Date(now.getTime() + (24 * 60 * 60 * 1000) - (30 * 60 * 1000)); // 1 day - 30 minutes
    const oneDayFromNowMax = new Date(now.getTime() + (24 * 60 * 60 * 1000) + (30 * 60 * 1000)); // 1 day + 30 minutes
    const oneHourFromNowMin = new Date(now.getTime() + (60 * 60 * 1000) - (30 * 60 * 1000)); // 1 hour - 30 minutes
    const oneHourFromNowMax = new Date(now.getTime() + (60 * 60 * 1000) + (30 * 60 * 1000)); // 1 hour + 30 minutes

    console.log(`[Reminder Check] Current time: ${now.toISOString()}`);
    console.log(`[Reminder Check] Looking for 1-day reminders between: ${oneDayFromNowMin.toISOString()} and ${oneDayFromNowMax.toISOString()}`);
    console.log(`[Reminder Check] Looking for 1-hour reminders between: ${oneHourFromNowMin.toISOString()} and ${oneHourFromNowMax.toISOString()}`);

    // Find events that start in approximately 1 day or 1 hour (within 25 hours from now)
    const maxWindow = new Date(now.getTime() + (25 * 60 * 60 * 1000));
    const upcomingEvents = await Event.find({
      startTime: { $gte: now, $lte: maxWindow }
    }).populate('participants');

    console.log(`[Reminder Check] Found ${upcomingEvents.length} upcoming events`);

    for (const event of upcomingEvents) {
      const eventStartTime = new Date(event.startTime);
      
      // Determine notification type based on precise time windows
      let notificationType = null;
      let message = '';
      
      // Check for 1 day reminder (24 hours ± 30 minutes)
      if (eventStartTime >= oneDayFromNowMin && eventStartTime <= oneDayFromNowMax) {
        notificationType = 'event_reminder_1day';
        message = `Reminder: "${event.eventName}" starts in 1 day (${eventStartTime.toLocaleString()})`;
        console.log(`[Reminder Check] Creating 1-day reminder for event: ${event.eventName} (starts at ${eventStartTime.toISOString()})`);
      }
      // Check for 1 hour reminder (1 hour ± 30 minutes)
      else if (eventStartTime >= oneHourFromNowMin && eventStartTime <= oneHourFromNowMax) {
        notificationType = 'event_reminder_1hour';
        message = `Reminder: "${event.eventName}" starts in 1 hour (${eventStartTime.toLocaleString()})`;
        console.log(`[Reminder Check] Creating 1-hour reminder for event: ${event.eventName} (starts at ${eventStartTime.toISOString()})`);
      }

      if (!notificationType) continue;

      // Get all registered users for this event
      const registeredUserIds = new Set();
      
      // Add participants from event.participants array
      if (event.participants && event.participants.length > 0) {
        event.participants.forEach(participant => {
          // Handle both populated and non-populated participants
          const userId = participant._id || participant;
          registeredUserIds.add(userId.toString());
        });
      }

      // Add users who have this event in their registeredEvents
      const usersWithEvent = await User.find({
        registeredEvents: event._id,
        role: { $in: ['student', 'staff', 'ta', 'professor', 'events_office'] }
      }).select('_id');

      usersWithEvent.forEach(user => {
        registeredUserIds.add(user._id.toString());
      });

      console.log(`[Reminder Check] Event "${event.eventName}" has ${registeredUserIds.size} registered users`);

      // Create notifications for each registered user
      for (const userId of registeredUserIds) {
        // Check if notification already exists
        const existingNotification = await Notification.findOne({
          user: userId,
          event: event._id,
          type: notificationType
        });

        if (!existingNotification) {
          await Notification.create({
            user: userId,
            event: event._id,
            eventName: event.eventName,
            eventType: event.eventType,
            eventStartTime: event.startTime,
            message,
            type: notificationType
          });
          console.log(`[Reminder Check] Created ${notificationType} notification for user ${userId}`);
        } else {
          console.log(`[Reminder Check] Notification already exists for user ${userId}`);
        }
      }
    }

    console.log(`Event reminders created at ${new Date().toISOString()}`);
    return { success: true, message: 'Event reminders created' };
  } catch (error) {
    console.error('Error creating event reminders:', error);
    return { success: false, error: error.message };
  }
}

// Endpoint to manually trigger reminder creation (for testing or manual runs)
export async function triggerReminderCreation(req, res) {
  try {
    const result = await createEventReminders();
    res.json(result);
  } catch (error) {
    console.error('Error triggering reminder creation:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
