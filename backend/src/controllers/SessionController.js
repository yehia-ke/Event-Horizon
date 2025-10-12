import Joi from 'joi';
import { Session } from '../models/Session.js';

// Joi schema for query validation
const getSessionsSchema = Joi.object({
  month: Joi.string().pattern(/^\d{4}-\d{2}$/).optional() // e.g., "2025-10"
});

export async function getAllSessions(req, res, next) {
  try {
    // Validate query parameters
    const { value, error } = getSessionsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    let query = {};

    if (value.month) {
      const [year, month] = value.month.split('-').map(Number);

      // Start and end of month in UTC to match stored session dates
      const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
      const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

      // Apply filter
      query.startDate = { $gte: startDate, $lte: endDate };
    }

    // Fetch sessions and populate participants
    const sessions = await Session.find(query).populate('participants').lean();

    // Respond with sessions
    res.json({ sessions });
  } catch (err) {
    next(err); // Keep error handling intact
  }
}
