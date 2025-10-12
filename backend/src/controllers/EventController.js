import mongoose from 'mongoose';
import Joi from 'joi';
import { Event, Workshop, Trip } from '../models/Event.js';

// Joi schema for optional query parameters (for future extensibility)
const getEventsSchema = Joi.object({});

// Register for event (workshop/trip)
export async function registerForEvent(req, res, next) {
  try {
    const userId = req.user?.id;
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID' });
    }
    // Find event and use correct discriminator
    let event = await Workshop.findById(eventId);
    if (!event) event = await Trip.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Only allow registration for events with capacity and participants (workshop/trip)
    if (!('capacity' in event) || !('participants' in event)) {
      return res.status(400).json({ success: false, message: 'Registration not supported for this event type' });
    }

    // Check if already registered
    if (event.participants.some(id => id.equals(userId))) {
      return res.status(400).json({ success: false, message: 'You are already registered for this event' });
    }

    // Check capacity
    if (event.participants.length >= event.capacity) {
      return res.status(400).json({ success: false, message: 'Event is full. No more spots available.' });
    }

    // Add user to participants
    event.participants.push(userId);
    await event.save();

    return res.json({ success: true, message: 'Registered successfully!' });
  } catch (err) {
    next(err);
  }
}

// Unregister from event (workshop/trip)
export async function unregisterForEvent(req, res, next) {
  try {
    const userId = req.user?.id;
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID' });
    }
    let event = await Workshop.findById(eventId);
    if (!event) event = await Trip.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (!('capacity' in event) || !('participants' in event)) {
      return res.status(400).json({ success: false, message: 'Unregistration not supported for this event type' });
    }

    // Remove user from participants (compare as string)
    const before = event.participants.length;
    event.participants = event.participants.filter(id => id.toString() !== userId.toString());
    if (event.participants.length === before) {
      return res.status(400).json({ success: false, message: 'You are not registered for this event' });
    }
    await event.save();
    return res.json({ success: true, message: 'Unregistered successfully!' });
  } catch (err) {
    next(err);
  }
}

export async function getAllEvents(req, res, next) {
  try {
    // Validate query params (currently none, but ready for future extension)
    const { value, error } = getEventsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    // Populate owner data (User) for each event
    const events = await Event.find().populate('ownerId').lean();

    res.json({ events });
  } catch (err) {
    next(err);
  }
}