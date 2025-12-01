import express from 'express';
import { Bazaar } from '../models/Event.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import QRCode from 'qrcode';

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
    // Try to detect requester role from Authorization header (optional)
    let requesterRole = null;
    let requesterId = null;
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.split(' ')[1];
      if (token) {
        // Delay import to avoid circular deps
        const jwtModule = await import('jsonwebtoken');
        const jwt = jwtModule.default || jwtModule;
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        // payload may include role
        requesterRole = payload.role || null;
      }
    } catch (err) {
      // ignore - treat as anonymous
      requesterRole = null;
    }

    // Build query that respects excludedUserTypes and allowedUserIds
    const conditions = [];
    // role exclusion
    if (requesterRole) {
      conditions.push({ $or: [ { excludedUserTypes: { $exists: false } }, { excludedUserTypes: { $nin: [requesterRole] } } ] });
    } else {
      conditions.push({ $or: [ { excludedUserTypes: { $exists: false } }, { excludedUserTypes: { $size: 0 } } ] });
    }

    // allowedUserIds enforcement for non-bypass users
    const bypassRoles = ['admin', 'events_office'];
    if (requesterId && !bypassRoles.includes(requesterRole)) {
      conditions.push({ $or: [ { allowedUserIds: { $exists: false } }, { allowedUserIds: { $size: 0 } }, { allowedUserIds: requesterId }, { ownerId: requesterId } ] });
    } else {
      conditions.push({ $or: [ { allowedUserIds: { $exists: false } }, { allowedUserIds: { $size: 0 } } ] });
    }

    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };
    const bazaars = await Bazaar.find(query).sort({ startTime: 1 });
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
    // Attempt to detect requester identity (optional)
    let requesterRole = null;
    let requesterId = null;
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.split(' ')[1];
      if (token) {
        const jwtModule = await import('jsonwebtoken');
        const jwt = jwtModule.default || jwtModule;
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        requesterRole = payload.role || null;
        requesterId = payload.id || payload._id || null;
      }
    } catch (err) {
      requesterRole = null;
      requesterId = null;
    }

    // Enforce exclusions
    if (requesterRole && Array.isArray(bazaar.excludedUserTypes) && bazaar.excludedUserTypes.includes(requesterRole)) {
      return res.status(403).json({ message: 'You are not authorized to view this bazaar' });
    }

    // Enforce allowedUserIds if present
    if (Array.isArray(bazaar.allowedUserIds) && bazaar.allowedUserIds.length > 0) {
      const bypassRoles = ['admin', 'events_office'];
      const isOwner = bazaar.ownerId && bazaar.ownerId.toString() === String(requesterId);
      const isWhitelisted = requesterId && bazaar.allowedUserIds.some(id => id.toString() === String(requesterId));
      if (!(isOwner || isWhitelisted || (requesterRole && bypassRoles.includes(requesterRole)))) {
        return res.status(403).json({ message: 'You are not authorized to view this bazaar' });
      }
    }

    res.json(bazaar);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching bazaar', error: err.message });
  }
});

/**
 * ===========================
 * EVENTS OFFICE — Generate QR for Bazaar
 * Returns a PNG data URL containing a QR that links to the bazaar registration/details page
 * ===========================
 */
router.post('/:id/qr', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    const bazaarId = req.params.id;
    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    // Build a URL that external visitors will scan. Prefer a configured FRONTEND_URL.
    const frontendBase = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
    // Example target: frontend route to bazaar registration or details
    const targetUrl = `${frontendBase}/vendor/apply/${encodeURIComponent(bazaarId)}`;

    // Generate QR as data URL (PNG)
    const dataUrl = await QRCode.toDataURL(targetUrl, { errorCorrectionLevel: 'H', width: 400 });

    res.json({ success: true, qrDataUrl: dataUrl, targetUrl });
  } catch (err) {
    console.error('Error generating QR for bazaar:', err);
    res.status(500).json({ message: 'Error generating QR', error: String(err) });
  }
});

/**
 * ===========================
 * EVENTS OFFICE — CREATE BAZAAR
 * ===========================
 */
router.post('/', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    const { name, startDate, endDate, location, description, registrationDeadline, excludedUserTypes } = req.body;
    // Always trust authenticated user as owner
    const ownerId = req.user?.id;
    const allowedUserIds = req.body.allowedUserIds;

    console.log('Creating bazaar with data:', { name, startDate, endDate, location });

    if (!name || !startDate || !endDate || !location || !registrationDeadline || !ownerId) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    // Ensure description satisfies base Event schema requirement
    const safeDescription = (typeof description === 'string' && description.trim().length > 0)
      ? description
      : 'Bazaar event';

    const bazaar = new Bazaar({
      eventType: 'bazaar',
      eventName: name,
      startTime: startDate,
      endTime: endDate,
      location,
      description: safeDescription,
      registrationDeadline,
      ownerId,
      excludedUserTypes: Array.isArray(excludedUserTypes) ? excludedUserTypes : [],
      allowedUserIds: Array.isArray(allowedUserIds) ? allowedUserIds : [],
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
    console.error('Error creating bazaar:', err);
    res.status(500).json({ message: 'Error creating bazaar', error: err?.message || String(err) });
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

    // Allow editing excludedUserTypes as well
    if (req.body.excludedUserTypes !== undefined) {
      bazaar.excludedUserTypes = Array.isArray(req.body.excludedUserTypes) ? req.body.excludedUserTypes : [];
    }
    if (req.body.allowedUserIds !== undefined) {
      bazaar.allowedUserIds = Array.isArray(req.body.allowedUserIds) ? req.body.allowedUserIds : [];
    }
    // Assign remaining editable fields
    const allowed = ['eventName','startTime','endTime','location','description','registrationDeadline','status','companies'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) bazaar[key] = req.body[key];
    }
    console.log('Bazaar after update:', bazaar);
    
    await bazaar.save();

    res.json(bazaar);
  } catch (err) {
    console.error('Error updating bazaar:', err);
    res.status(500).json({ message: 'Error updating bazaar', error: err.message });
  }
});



export default router;
