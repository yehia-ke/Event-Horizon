import express from 'express';
import { Bazaar } from '../models/Event.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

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

    const query = requesterRole ? { $or: [ { excludedUserTypes: { $exists: false } }, { excludedUserTypes: { $nin: [requesterRole] } } ] } : {};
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
    const { name, startDate, endDate, location, description, registrationDeadline, ownerId, excludedUserTypes } = req.body;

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
      excludedUserTypes: Array.isArray(excludedUserTypes) ? excludedUserTypes : [],
      status: 'published',
    });

    await bazaar.save();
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

    // Allow editing excludedUserTypes as well
    if (req.body.excludedUserTypes !== undefined) {
      bazaar.excludedUserTypes = Array.isArray(req.body.excludedUserTypes) ? req.body.excludedUserTypes : [];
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
