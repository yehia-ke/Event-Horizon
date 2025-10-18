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
