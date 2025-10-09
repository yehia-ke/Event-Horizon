import Joi from 'joi';
import { Event } from '../models/Event.js';

// Joi schema for optional query parameters (for future extensibility)
const getEventsSchema = Joi.object({});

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