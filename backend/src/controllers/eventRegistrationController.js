import { EventRegistration } from '../models/EventRegistration.js';

/* ----------------------------- USER FUNCTIONS ----------------------------- */

// Register for an event
export async function registerForEvent(req, res) {
  try {
    const { name, email, studentOrStaffId, eventName, eventType } = req.body;
    const userId = req.user.id;

    if (!name || !email || !studentOrStaffId || !eventName || !eventType) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const existing = await EventRegistration.findOne({ user: userId, eventName, eventType });
    if (existing) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    const registration = new EventRegistration({
      user: userId,
      name,
      email,
      studentOrStaffId,
      eventName,
      eventType
    });

    await registration.save();
    res.status(201).json({ message: 'Registration successful', registration });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// View logged-in user's registrations
export async function getMyEventRegistrations(req, res) {
  try {
    const registrations = await EventRegistration.find({ user: req.user.id });
    res.json(registrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

/* ----------------------------- ADMIN FUNCTIONS ----------------------------- */

// View all event registrations
export async function getAllRegistrations(req, res) {
  try {
    const { eventType } = req.query;

    let filter = {};
    if (eventType) filter.eventType = eventType;

    const registrations = await EventRegistration.find(filter)
      .populate('user', 'name email role')
      .sort({ registrationDate: -1 });

    res.json(registrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// View registrations for a specific event
export async function getEventRegistrations(req, res) {
  try {
    const { eventName } = req.params;

    const registrations = await EventRegistration.find({ eventName })
      .populate('user', 'name email role')
      .sort({ registrationDate: -1 });

    if (registrations.length === 0) {
      return res.status(404).json({ message: 'No registrations found for this event' });
    }

    res.json(registrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete a specific registration (Admin only)
export async function deleteRegistration(req, res) {
  try {
    const { id } = req.params;
    const deleted = await EventRegistration.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    res.json({ message: 'Registration deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
