import Joi from 'joi';
import { Event, Trip } from '../models/Event.js';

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

// Trip schema to validate with
const tripSchema = Joi.object({
  eventName: Joi.string().required(),
  location: Joi.string().required(),
  price: Joi.number().min(0).required(),
  description: Joi.string().required(),
  startTime: Joi.date().required(),
  endTime: Joi.date().greater(Joi.ref('startTime')).required(),
  registrationDeadline: Joi.date().max(Joi.ref('startTime')).required(),
  capacity: Joi.number().integer().min(1).required()
});

// Trip create function -- Requirement 32
export async function createTrip(req, res, next) {
  try {
    // validation
    const { error, value } = tripSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });
    // create trip
    const { eventName, location, price, description, startTime, endTime, registrationDeadline, capacity } = req.body;
    const trip = await Trip.create({
      eventType: "trip",
      ownerId: req.user.id,
      eventName,
      location,
      price,
      description,
      startTime,
      endTime,
      registrationDeadline,
      capacity
    });
    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
};

// Trip edit function -- Requirement 34
export async function editTrip(req, res, next) {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Requirement 34 - Prevent editing if the trip has already started
    const now = new Date();
    if (new Date(trip.startTime) <= now) {
      return res.status(400).json({ message: 'Cannot edit a trip that has already started' });
    }

    if (new Date(trip.registrationDeadline) <= now) {
      return res.status(400).json({ message: 'Cannot edit trip — registration deadline has passed' });
    }

    const updatedTrip = await Trip.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ trip: updatedTrip });

  } catch (err) {
    next(err);
  }
}
