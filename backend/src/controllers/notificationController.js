import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

// Create a notification for specific user(s)
export async function createNotification(userId, type, title, message, relatedId = null, relatedModel = null) {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      isRead: false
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
    const userId = req.user.id;
    const { unreadOnly } = req.query;
    
    console.log(`📬 Getting notifications for user: ${userId}`);
    
    let query = { user: userId };
    if (unreadOnly === 'true') {
      query.isRead = false;
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    const unreadCount = await Notification.countDocuments({ 
      user: userId,
      isRead: false
    });
    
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
    const userId = req.user.id;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { isRead: true },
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
    const userId = req.user.id;
    
    await Notification.updateMany(
      { user: userId },
      { isRead: true }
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
    const userId = req.user.id;
    
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      $or: [{ user: userId }, { userId }]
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
    const userId = req.user.id;
    
    console.log(`📊 Getting unread count for user: ${userId}`);
    
    const count = await Notification.countDocuments({ 
      user: userId,
      isRead: false
    });
    
    console.log(`Found ${count} unread notifications`);
    
    res.json({ unreadCount: count });
  } catch (error) {
    next(error);
  }
}

// Get vendor request notifications for admin and events office
export async function getVendorRequestNotifications(req, res, next) {
  try {
    const userId = req.user.id;
    const user = req.user;
    
    // Check if user is admin or events office
    if (!['admin', 'events_office'].includes(user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { isRead } = req.query;
    let query = {
      user: userId,
      type: { $in: ['vendor_request_pending', 'vendor_request_approved', 'vendor_request_rejected'] }
    };
    
    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    console.log(`📋 Found ${notifications.length} vendor request notifications for user ${userId}`);
    
    res.json({ notifications });
  } catch (error) {
    console.error('Error getting vendor request notifications:', error);
    next(error);
  }
}

export async function getUnreadVendorRequestCount(req, res, next) {
  try {
    const userId = req.user.id;
    const user = req.user;
    
    // Check if user is admin or events office
    if (!['admin', 'events_office'].includes(user.role)) {
      return res.json({ count: 0 });
    }
    
    const count = await Notification.countDocuments({
      user: userId,
      type: { $in: ['vendor_request_pending', 'vendor_request_approved', 'vendor_request_rejected'] },
      isRead: false
    });
    
    console.log(`📊 Vendor request unread count for user ${userId}: ${count}`);
    
    res.json({ count });
  } catch (error) {
    console.error('Error getting vendor request unread count:', error);
    next(error);
  }
}

export async function getLoyaltyProgramNotifications(req, res, next) {
  try {
    const userId = req.user.id;
    const user = req.user;
    
    // Check if user is admin or events office
    if (!['admin', 'events_office'].includes(user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { isRead } = req.query;
    let query = {
      user: userId,
      type: { $in: ['loyalty_program_pending', 'loyalty_program_approved', 'loyalty_program_rejected', 'new_loyalty_partner'] }
    };
    
    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    console.log(`💳 Found ${notifications.length} loyalty program notifications for user ${userId}`);
    
    res.json({ notifications });
  } catch (error) {
    console.error('Error getting loyalty program notifications:', error);
    next(error);
  }
}

export async function getUnreadLoyaltyProgramCount(req, res, next) {
  try {
    const userId = req.user.id;
    const user = req.user;
    
    // Check if user is admin or events office
    if (!['admin', 'events_office'].includes(user.role)) {
      return res.json({ count: 0 });
    }
    
    const count = await Notification.countDocuments({
      user: userId,
      type: { $in: ['loyalty_program_pending', 'loyalty_program_approved', 'loyalty_program_rejected', 'new_loyalty_partner'] },
      isRead: false
    });
    
    console.log(`💳 Loyalty program unread count for user ${userId}: ${count}`);
    
    res.json({ count });
  } catch (error) {
    console.error('Error getting all unread count:', error);
    next(error);
  }
}

// Create notification for vendor registration
export async function createVendorNotification(vendorData, status = 'pending') {
  try {
    const { companyName, contactPerson } = vendorData;
    let notificationType, message, actionRequired;
    
    switch (status) {
      case 'pending':
        notificationType = 'vendor_request_pending';
        message = `New vendor registration: ${companyName} (Contact: ${contactPerson})`;
        actionRequired = 'review_vendor_request';
        break;
      case 'approved':
        notificationType = 'vendor_request_approved';
        message = `Vendor approved: ${companyName}`;
        actionRequired = 'none';
        break;
      case 'rejected':
        notificationType = 'vendor_request_rejected';
        message = `Vendor rejected: ${companyName}`;
        actionRequired = 'none';
        break;
    }
    
    // Get all admin and events office users
    const adminUsers = await User.find({ role: { $in: ['admin', 'events_office'] } });
    
    // Create notifications for all admin and events office users
    const notifications = await Promise.all(
      adminUsers.map(admin => {
        return Notification.create({
          user: admin._id,
          type: notificationType,
          message,
          actionRequired,
          metadata: {
            companyName,
            contactPerson,
            vendorData: JSON.stringify(vendorData)
          }
        });
      })
    );
    
    console.log(`📧 Created ${notifications.length} vendor notifications for status: ${status}`);
    
    return notifications;
  } catch (error) {
    console.error('Error creating vendor notification:', error);
    throw error;
  }
}

// Create notification for loyalty program requests
export async function createLoyaltyProgramNotification(partnerData, status = 'pending') {
  try {
    const { partnerName, contactPerson } = partnerData;
    let notificationType, message, actionRequired;
    
    switch (status) {
      case 'pending':
        notificationType = 'loyalty_program_pending';
        message = `New loyalty partner request: ${partnerName} (Contact: ${contactPerson})`;
        actionRequired = 'review_loyalty_request';
        break;
      case 'approved':
        notificationType = 'loyalty_program_approved';
        message = `Loyalty partner approved: ${partnerName}`;
        actionRequired = 'none';
        break;
      case 'rejected':
        notificationType = 'loyalty_program_rejected';
        message = `Loyalty partner rejected: ${partnerName}`;
        actionRequired = 'none';
        break;
      case 'new_partner':
        notificationType = 'new_loyalty_partner';
        message = `New loyalty partner available: ${partnerName}`;
        actionRequired = 'none';
        break;
    }
    
    // Get all admin and events office users for approval notifications
    if (status === 'pending' || status === 'approved' || status === 'rejected') {
      const adminUsers = await User.find({ role: { $in: ['admin', 'events_office'] } });
      
      const notifications = await Promise.all(
        adminUsers.map(admin => {
          return Notification.create({
            user: admin._id,
            type: notificationType,
            message,
            actionRequired,
            metadata: {
              partnerName,
              contactPerson,
              partnerData: JSON.stringify(partnerData)
            }
          });
        })
      );
      
      console.log(`💳 Created ${notifications.length} loyalty program notifications for status: ${status}`);
      return notifications;
    }
    
    // For new partner announcements, notify students and staff
    if (status === 'new_partner') {
      const users = await User.find({ role: { $in: ['student', 'staff'] } });
      
      const notifications = await Promise.all(
        users.map(user => {
          return Notification.create({
            user: user._id,
            type: notificationType,
            message,
            actionRequired,
            metadata: {
              partnerName,
              partnerData: JSON.stringify(partnerData)
            }
          });
        })
      );
      
      console.log(`💳 Created ${notifications.length} new loyalty partner announcements`);
      return notifications;
    }
    
  } catch (error) {
    console.error('Error creating loyalty program notification:', error);
    throw error;
  }
}

export async function getMyNotifications(req, res, next) {
  return getUserNotifications(req, res, next);
}

export async function markAsRead(req, res, next) {
  return markNotificationAsRead(req, res, next);
}

export async function markAllAsRead(req, res, next) {
  return markAllNotificationsAsRead(req, res, next);
}

export async function triggerReminderCreation(req, res, next) {
  try {
    console.log('🔔 Manually triggering reminder creation...');
    await createEventReminders();
    res.json({ message: 'Reminder creation triggered successfully' });
  } catch (error) {
    console.error('Error triggering reminders:', error);
    next(error);
  }
}

// Create event reminders (called by scheduler)
export async function createEventReminders() {
  try {
    const { Event } = await import('../models/Event.js');
    const now = new Date();
    
    // Calculate time windows
    const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    const twentyThreeHoursFromNow = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const fiftyNineMinutesFromNow = new Date(now.getTime() + 59 * 60 * 1000);

    // Find events that need 1-day reminders (between 23-24 hours from now)
    const eventsFor1DayReminder = await Event.find({
      startTime: { $gte: twentyThreeHoursFromNow, $lte: oneDayFromNow },
      status: 'published',
      archived: false
    }).populate('participants');

    // Find events that need 1-hour reminders (between 59-60 minutes from now)
    const eventsFor1HourReminder = await Event.find({
      startTime: { $gte: fiftyNineMinutesFromNow, $lte: oneHourFromNow },
      status: 'published',
      archived: false
    }).populate('participants');

    // Process 1-day reminders
    for (const event of eventsFor1DayReminder) {
      if (event.participants && event.participants.length > 0) {
        for (const participant of event.participants) {
          // Check if reminder already sent
          const existingReminder = await Notification.findOne({
            user: participant._id,
            event: event._id,
            type: 'event_reminder_1day'
          });

          if (!existingReminder) {
            await Notification.create({
              user: participant._id,
              event: event._id,
              eventName: event.eventName,
              eventType: event.eventType,
              eventStartTime: event.startTime,
              type: 'event_reminder_1day',
              message: `Reminder: "${event.eventName}" starts tomorrow at ${event.startTime.toLocaleString()}`,
              isRead: false
            });
          }
        }
      }
    }

    // Process 1-hour reminders
    for (const event of eventsFor1HourReminder) {
      if (event.participants && event.participants.length > 0) {
        for (const participant of event.participants) {
          // Check if reminder already sent
          const existingReminder = await Notification.findOne({
            user: participant._id,
            event: event._id,
            type: 'event_reminder_1hour'
          });

          if (!existingReminder) {
            await Notification.create({
              user: participant._id,
              event: event._id,
              eventName: event.eventName,
              eventType: event.eventType,
              eventStartTime: event.startTime,
              type: 'event_reminder_1hour',
              message: `Reminder: "${event.eventName}" starts in 1 hour at ${event.startTime.toLocaleString()}`,
              isRead: false
            });
          }
        }
      }
    }

    const total1DayReminders = eventsFor1DayReminder.reduce((sum, e) => sum + (e.participants?.length || 0), 0);
    const total1HourReminders = eventsFor1HourReminder.reduce((sum, e) => sum + (e.participants?.length || 0), 0);
    
    if (total1DayReminders > 0 || total1HourReminders > 0) {
      console.log(`✅ Created reminders - 1-day: ${total1DayReminders}, 1-hour: ${total1HourReminders}`);
    }
  } catch (error) {
    console.error('❌ Error creating event reminders:', error);
  }
}

// Automatically send certificates for workshops that have just finished
export async function sendAutomaticWorkshopCertificates() {
  try {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000); // 5 minutes ago
    
    // Import Event model properly
    const { default: Event } = await import('../models/Event.js');
    
    const completedWorkshops = await Event.find({
      eventType: 'workshop',
      status: 'published', // Only published workshops
      endTime: {
        $gte: fiveMinutesAgo,
        $lte: now
      },
      certificatesSent: { $ne: true } // Certificates not sent yet
    }).populate('participants').populate('professorParticipants');
    
    if (completedWorkshops.length > 0) {
      console.log(`🔍 Checking for completed workshops... Found ${completedWorkshops.length} workshops to process`);
    }
    
    for (const workshop of completedWorkshops) {
      try {
        console.log(`📧 Auto-sending certificates for workshop: ${workshop.eventName}`);
        
        const workshopDetails = {
          workshopName: workshop.eventName,
          startTime: workshop.startTime,
          endTime: workshop.endTime,
          location: workshop.location
        };
        
        const emailsSent = [];
        const emailsFailed = [];
        
        // Import sendCertificateEmail function
        const { sendCertificateEmail } = await import('../utils/mailer.js');
        
        // Send certificates to regular participants (students, staff, TAs)
        if (workshop.participants && workshop.participants.length > 0) {
          for (const participant of workshop.participants) {
            try {
              const userDetails = {
                firstName: participant.firstName,
                lastName: participant.lastName,
                name: participant.name
              };
              
              await sendCertificateEmail(participant.email, userDetails, workshopDetails);
              emailsSent.push(participant.email);
              console.log(`✅ Certificate sent to participant: ${participant.email}`);
            } catch (err) {
              console.error(`❌ Failed to send certificate to ${participant.email}:`, err);
              emailsFailed.push(participant.email);
            }
          }
        }
        
        // Send certificates to professor participants
        if (workshop.professorParticipants && workshop.professorParticipants.length > 0) {
          for (const professor of workshop.professorParticipants) {
            try {
              const userDetails = {
                firstName: professor.firstName,
                lastName: professor.lastName,
                name: professor.name
              };
              
              await sendCertificateEmail(professor.email, userDetails, workshopDetails);
              emailsSent.push(professor.email);
              console.log(`✅ Certificate sent to professor: ${professor.email}`);
            } catch (err) {
              console.error(`❌ Failed to send certificate to ${professor.email}:`, err);
              emailsFailed.push(professor.email);
            }
          }
        }
        
        // Mark certificates as sent
        workshop.certificatesSent = true;
        await workshop.save();
        
        console.log(`🎓 Auto-certificates sent for "${workshop.eventName}": ${emailsSent.length} success, ${emailsFailed.length} failed`);
        
        // Create notification for the workshop owner (professor who created it)
        if (workshop.ownerId) {
          try {
            await createNotification(
              workshop.ownerId,
              'workshop_certificates_sent',
              'Workshop Certificates Sent 🎓',
              `Certificates have been automatically sent to all ${emailsSent.length} participants of your workshop "${workshop.eventName}".`,
              workshop._id,
              'Event'
            );
          } catch (notificationError) {
            console.error('❌ Failed to send certificate notification to professor:', notificationError);
          }
        }
        
      } catch (error) {
        console.error(`❌ Error processing workshop ${workshop._id}:`, error);
      }
    }
    
  } catch (error) {
    console.error('❌ Error in automatic certificate sending:', error);
  }
}
