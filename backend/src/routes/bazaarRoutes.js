import express from 'express';
import { Bazaar } from '../models/Bazaar.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * EVENTS OFFICE — CREATE BAZAAR
 * Only accessible to users with role: 'events_office'
 */
router.post('/', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    const { name, startDate, endDate, location, description, registrationDeadline } = req.body;

    if (!name || !startDate || !endDate || !location || !registrationDeadline) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    const bazaar = new Bazaar({
      name,
      startDate,
      endDate,
      location,
      description,
      registrationDeadline,
    });

    await bazaar.save();
    res.status(201).json(bazaar);
  } catch (err) {
    res.status(500).json({ message: 'Error creating bazaar', error: err.message });
  }
});

/**
 * EVENTS OFFICE — EDIT BAZAAR DETAILS
 * Only if the bazaar hasn’t started yet
 */
router.put('/:id', authenticateToken, requireRole('events_office'), async (req, res) => {
  try {
    const bazaar = await Bazaar.findById(req.params.id);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    // Prevent editing if the bazaar has started
    const now = new Date();
    if (now >= new Date(bazaar.startDate)) {
      return res.status(400).json({ message: 'Cannot edit a bazaar that has already started' });
    }

    Object.assign(bazaar, req.body);
    await bazaar.save();

    res.json(bazaar);
  } catch (err) {
    res.status(500).json({ message: 'Error updating bazaar', error: err.message });
  }
});

/**
 * VENDOR — APPLY TO JOIN A BAZAAR
 */
router.post('/:id/apply', authenticateToken, requireRole('vendor'), async (req, res) => {
  try {
    const bazaar = await Bazaar.findById(req.params.id);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    const { attendees, boothSize } = req.body;
    if (!attendees || !boothSize) {
      return res.status(400).json({ message: 'Attendees and boothSize are required' });
    }

    // prevent multiple applications from same vendor
    const alreadyApplied = bazaar.applications.some(app => app.vendor.toString() === req.user.id);
    if (alreadyApplied) {
      return res.status(400).json({ message: 'You already applied for this bazaar' });
    }

    const application = {
      vendor: req.user.id,
      attendees,
      boothSize,
      status: 'pending',
    };

    bazaar.applications.push(application);
    await bazaar.save();

    res.status(201).json({ message: 'Application submitted successfully', bazaar });
  } catch (err) {
    res.status(500).json({ message: 'Error applying to bazaar', error: err.message });
  }
});

/**
 * VENDOR — APPLY FOR A BOOTH SETUP (separate form)
 */
router.post('/:id/booth', authenticateToken, requireRole('vendor'), async (req, res) => {
  try {
    const bazaar = await Bazaar.findById(req.params.id);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    const { attendees, boothSize, duration, location } = req.body;
    if (!attendees || !boothSize || !duration || !location) {
      return res.status(400).json({ message: 'All fields are required for booth setup' });
    }

    const alreadyApplied = bazaar.applications.some(app => app.vendor.toString() === req.user.id);
    if (alreadyApplied) {
      return res.status(400).json({ message: 'You already applied for this bazaar' });
    }

    bazaar.applications.push({
      vendor: req.user.id,
      attendees,
      boothSize,
      duration,
      location,
      status: 'pending',
    });

    await bazaar.save();
    res.status(201).json({ message: 'Booth application submitted', bazaar });
  } catch (err) {
    res.status(500).json({ message: 'Error applying for booth', error: err.message });
  }
});

/**
 * VENDOR — VIEW MY APPLICATIONS (accepted/pending/rejected)
 */
router.get('/my-applications', authenticateToken, requireRole('vendor'), async (req, res) => {
  try {
    const bazaars = await Bazaar.find({ 'applications.vendor': req.user.id })
      .select('name location startDate endDate applications');

    const myApplications = [];

    for (const bazaar of bazaars) {
      const myApp = bazaar.applications.find(app => app.vendor.toString() === req.user.id);
      if (myApp) {
        myApplications.push({
          bazaarId: bazaar._id,
          bazaarName: bazaar.name,
          location: bazaar.location,
          startDate: bazaar.startDate,
          endDate: bazaar.endDate,
          status: myApp.status,
        });
      }
    }

    res.json(myApplications);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching applications', error: err.message });
  }
});

export default router;
