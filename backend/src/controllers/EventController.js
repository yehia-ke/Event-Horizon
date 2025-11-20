import mongoose from 'mongoose';
import Joi from 'joi';
import { Event, Workshop, Trip, Conference } from '../models/Event.js';

// Joi schema for optional query parameters (for future extensibility)
const getEventsSchema = Joi.object({});

// Register for event (workshop/trip/conference)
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
    if (!event) event = await Conference.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Only allow registration for events with capacity and participants (workshop/trip/conference)
    if (!('capacity' in event) || !('participants' in event)) {
      return res.status(400).json({ success: false, message: 'Registration not supported for this event type' });
    }

    // Check if registration deadline has passed
    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      return res.status(400).json({ success: false, message: 'Registration deadline has passed for this event' });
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

// Unregister from event (workshop/trip/conference)
export async function unregisterForEvent(req, res, next) {
  try {
    const userId = req.user?.id;
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID' });
    }
    let event = await Workshop.findById(eventId);
    if (!event) event = await Trip.findById(eventId);
    if (!event) event = await Conference.findById(eventId);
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

// Joi schema for creating a conference
const createConferenceSchema = Joi.object({
  eventName: Joi.string().required(),
  location: Joi.string().required(),
  startTime: Joi.date().iso().required(),
  endTime: Joi.date().iso().required(),
  description: Joi.string().required(),
  fullAgenda: Joi.string().required(),
  websiteLink: Joi.string().uri().required(),
  budget: Joi.number().min(0).required(),
  fundingSource: Joi.string().valid('external', 'GUC').required(),
  extraResources: Joi.string().allow('').optional(),
  registrationDeadline: Joi.date().iso().required(),
  capacity: Joi.number().min(1).required()
}).custom((value, helpers) => {
  // Validate registration deadline is before start time
  if (value.registrationDeadline && value.startTime) {
    const deadline = new Date(value.registrationDeadline);
    const start = new Date(value.startTime);
    if (deadline >= start) {
      return helpers.error('any.invalid', { 
        message: 'Registration deadline must be before the event start time' 
      });
    }
  }
  return value;
});

// Joi schema for updating a conference
const updateConferenceSchema = Joi.object({
  eventName: Joi.string().optional(),
  location: Joi.string().optional(),
  startTime: Joi.date().iso().optional(),
  endTime: Joi.date().iso().optional(),
  description: Joi.string().optional(),
  fullAgenda: Joi.string().optional(),
  websiteLink: Joi.string().uri().optional(),
  budget: Joi.number().min(0).optional(),
  fundingSource: Joi.string().valid('external', 'GUC').optional(),
  extraResources: Joi.string().allow('').optional(),
  registrationDeadline: Joi.date().iso().optional(),
  capacity: Joi.number().min(1).optional()
}).min(1).custom((value, helpers) => {
  // Validate registration deadline is before start time
  // Need to check against existing data if only one field is being updated
  if (value.registrationDeadline || value.startTime) {
    // This will be validated in the controller with access to existing data
    return value;
  }
  return value;
}); // At least one field must be provided

// Create a new conference
export async function createConference(req, res, next) {
  try {
    const userId = req.user?.id;
    
    // Validate request body
    const { value, error } = createConferenceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    // Create conference
    const conference = new Conference({
      eventType: 'conference',
      ownerId: userId,
      ...value
    });

    await conference.save();
    
    // Populate owner data before sending response
    await conference.populate('ownerId');

    res.status(201).json({ 
      success: true, 
      message: 'Conference created successfully',
      conference 
    });
  } catch (err) {
    next(err);
  }
}

// Get all conferences (only for the logged-in user)
export async function getAllConferences(req, res, next) {
  try {
    const userId = req.user?.id;
    
    // Note: Conference.find() queries the 'events' collection 
    // and filters for documents where eventType === 'conference'
    // This is Mongoose's discriminator pattern
    // Only return conferences created by the logged-in user
    const conferences = await Conference.find({ ownerId: userId }).populate('ownerId').lean();
    res.json({ success: true, conferences });
  } catch (err) {
    next(err);
  }
}

// Get a single conference by ID (only if user is the owner)
export async function getConferenceById(req, res, next) {
  try {
    const userId = req.user?.id;
    const { conferenceId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
      return res.status(400).json({ success: false, message: 'Invalid conference ID' });
    }

    const conference = await Conference.findById(conferenceId).populate('ownerId');
    
    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found' });
    }

    // Check if user is the owner of the conference
    if (conference.ownerId._id.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this conference' });
    }

    res.json({ success: true, conference });
  } catch (err) {
    next(err);
  }
}

// Update a conference
export async function updateConference(req, res, next) {
  try {
    const userId = req.user?.id;
    const { conferenceId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
      return res.status(400).json({ success: false, message: 'Invalid conference ID' });
    }

    // Validate request body
    const { value, error } = updateConferenceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    // Find conference
    const conference = await Conference.findById(conferenceId);
    
    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found' });
    }

    // Check if user is the owner of the conference
    if (conference.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to update this conference' });
    }

    // Validate registration deadline is before start time (considering both new and existing values)
    const newDeadline = value.registrationDeadline ? new Date(value.registrationDeadline) : new Date(conference.registrationDeadline);
    const newStartTime = value.startTime ? new Date(value.startTime) : new Date(conference.startTime);
    
    if (newDeadline >= newStartTime) {
      return res.status(400).json({ 
        success: false, 
        message: 'Registration deadline must be before the event start time' 
      });
    }

    // Update conference fields
    Object.assign(conference, value);
    await conference.save();
    
    // Populate owner data before sending response
    await conference.populate('ownerId');

    res.json({ 
      success: true, 
      message: 'Conference updated successfully',
      conference 
    });
  } catch (err) {
    next(err);
  }
}

// Delete a conference
export async function deleteConference(req, res, next) {
  try {
    const userId = req.user?.id;
    const { conferenceId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
      return res.status(400).json({ success: false, message: 'Invalid conference ID' });
    }

    const conference = await Conference.findById(conferenceId);
    
    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found' });
    }

    // Check if user is the owner of the conference
    if (conference.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to delete this conference' });
    }

    await Conference.findByIdAndDelete(conferenceId);

    res.json({ 
      success: true, 
      message: 'Conference deleted successfully'
    });
  } catch (err) {
    next(err);
  }
}