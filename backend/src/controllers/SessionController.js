import Joi from 'joi';
import { Session } from '../models/Session.js';

// Joi schema for query validation (currently no query parameters, but ready for extension)
const getSessionsSchema = Joi.object({});

export async function getAllSessions(req, res, next) {
  try {
    // Validate query params (currently none, but extensible)
    const { value, error } = getSessionsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    // Populate participant data for each session (if needed)
    const sessions = await Session.find().populate('participants').lean();
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}