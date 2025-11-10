import Joi from 'joi';
import { Court } from '../models/Court.js';
import { Session } from '../models/Session.js'; // Assuming sessions/bookings are stored here

const getCourtsSchema = Joi.object({});

export async function getAllCourts(req, res, next) {
  try {
    const { value, error } = getCourtsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    const courts = await Court.find().lean();
    res.json({ courts });
  } catch (err) {
    next(err);
  }
}

// New function to get available courts by courtType, date, and optional time
const getAvailableCourtsSchema = Joi.object({
  courtType: Joi.string().required(), // change from type to courtType
  date: Joi.date().iso().required(),
  time: Joi.string().optional() // e.g., "14:00"
});

export async function getAvailableCourts(req, res, next) {
  try {
    const { value, error } = getAvailableCourtsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    const { courtType, date, time } = value;

    // Find courts of the requested courtType
    const courts = await Court.find({ courtType }).lean();

    // Find sessions/bookings for these courts on the requested date (and time if provided)
    let sessionQuery = {
      court: { $in: courts.map(c => c._id) },
      date: new Date(date)
    };
    if (time) {
      sessionQuery.time = time;
    }

    const bookedSessions = await Session.find(sessionQuery).lean();
    const bookedCourtIds = bookedSessions.map(s => s.court.toString());

    // Filter out courts that are booked
    const availableCourts = courts.filter(court => !bookedCourtIds.includes(court._id.toString()));

    res.json({ courts: availableCourts });
  } catch (err) {
    next(err);
  }
}