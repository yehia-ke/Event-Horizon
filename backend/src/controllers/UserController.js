import Joi from 'joi';
import { User } from '../models/User.js';

// Joi schema for query validation (currently no query params; ready for extension)
const getUsersSchema = Joi.object({});

export async function getAllUsers(req, res, next) {
  try {
    // Validate query params (none currently, but extensible)
    const { value, error } = getUsersSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    // Populate registeredEvents for relevant roles
    const users = await User.find().populate('registeredEvents').lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
}