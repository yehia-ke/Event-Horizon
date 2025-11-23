import express from 'express';
import { Bazaar } from '../models/Event.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';

// Helper function to create notifications for new events
async function createNewEventNotifications(event) {
  try {
    console.log('[Notifications] Starting notification creation for event:', event.eventName);
    
    // Find all users who should receive notifications
    // Students, Staff, TA, Professor, and Events Office
    const targetRoles = ['student', 'staff', 'ta', 'professor', 'events_office'];
    const users = await User.find({ role: { $in: targetRoles } }).select('_id');
    
    console.log(`[Notifications] Found ${users.length} eligible users`);
    
    // Create notification message
    const message = `New ${event.eventType} added: "${event.eventName}" starting on ${new Date(event.startTime).toLocaleDateString()}`;
    
    console.log('[Notifications] Message:', message);
    
    // Create notifications for all users
    const notifications = users.map(user => ({
      user: user._id,
      event: event._id,
      eventName: event.eventName,
      eventType: event.eventType,
      eventStartTime: event.startTime,
      message,
      type: 'new_event_created',
      isRead: false
    }));
    
    console.log(`[Notifications] Created ${notifications.length} notification objects`);
    
    // Bulk insert notifications
    if (notifications.length > 0) {
      const result = await Notification.insertMany(notifications);
      console.log(`[Notifications] Successfully inserted ${result.length} notifications for new event: ${event.eventName}`);
    } else {
      console.log('[Notifications] No notifications to insert');
    }
  } catch (error) {
    console.error('[Notifications] Error creating new event notifications:', error);
    // Don't throw error - notifications are not critical for event creation
  }
}

const router = express.Router();

/**
 * ===========================
 * PUBLIC / EVENTS OFFICE — GET ALL BAZAARS
 * ===========================
 */
router.get('/', async (req, res) => {
  try {
    const bazaars = await Bazaar.find().sort({ startTime: 1 });
    res.json(bazaars);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching bazaars', error: err.message });
  }
});

/**
 * ===========================
 * PUBLIC — GET SINGLE BAZAAR BY ID
 * (for edit or details page)
 * ===========================
 */
router.get('/:id', async (req, res) => {
  try {
    const bazaar = await Bazaar.findById(req.params.id);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });
    res.json(bazaar);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching bazaar', error: err.message });
  }
});

/**
 * ===========================
 * EVENTS OFFICE — CREATE BAZAAR
 * ===========================
 */
router.post('/', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    const { name, startDate, endDate, location, description, registrationDeadline, ownerId } = req.body;

    console.log('Creating bazaar with data:', { name, startDate, endDate, location });

    if (!name || !startDate || !endDate || !location || !registrationDeadline || !ownerId) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    const bazaar = new Bazaar({
      eventType: 'bazaar',
      eventName: name,
      startTime: startDate,
      endTime: endDate,
      location,
      description,
      registrationDeadline,
      ownerId,
      status: 'published',
    });

    await bazaar.save();
    console.log('Bazaar saved successfully:', bazaar._id);
    
    // Create notifications for all eligible users about the new bazaar
    console.log('Creating notifications for new bazaar...');
    await createNewEventNotifications(bazaar);
    console.log('Notifications created successfully');
    
    res.status(201).json(bazaar);
  } catch (err) {
    res.status(500).json({ message: 'Error creating bazaar', error: err.message });
  }
});

/**
 * ===========================
 * EVENTS OFFICE — EDIT BAZAAR DETAILS
 * Only if the bazaar hasn’t started yet
 * ===========================
 */
router.put('/:id', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    console.log('PUT /api/bazaars/:id - Received data:', req.body);
    
    const bazaar = await Bazaar.findById(req.params.id);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    console.log('Found bazaar:', bazaar);

    // Prevent editing if the bazaar has already started
    const now = new Date();
    if (now >= new Date(bazaar.startTime)) {
      return res.status(400).json({ message: 'Cannot edit a bazaar that has already started' });
    }

    Object.assign(bazaar, req.body);
    console.log('Bazaar after update:', bazaar);
    
    await bazaar.save();

    res.json(bazaar);
  } catch (err) {
    console.error('Error updating bazaar:', err);
    res.status(500).json({ message: 'Error updating bazaar', error: err.message });
  }
});



export default router;
