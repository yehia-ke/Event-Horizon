import Joi from 'joi';
import { Event, Workshop, Trip, Bazaar, Booth, Conference } from '../models/Event.js';

// Joi schema for optional query parameters (for future extensibility)
const getEventsSchema = Joi.object({});

// Joi schema for event creation
const createEventSchema = Joi.object({
  eventType: Joi.string().valid('workshop', 'trip', 'bazaar', 'booth', 'conference').required(),
  location: Joi.string().required(),
  eventName: Joi.string().required(),
  description: Joi.string().required(),
  startTime: Joi.date().required(),
  endTime: Joi.date().required(),
  registrationDeadline: Joi.date().required(),
  
  // Workshop-specific fields
  fullAgenda: Joi.when('eventType', { is: 'workshop', then: Joi.string().required(), otherwise: Joi.forbidden() }),
  faculty: Joi.when('eventType', { is: 'workshop', then: Joi.string().required(), otherwise: Joi.forbidden() }),
  budget: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.number().required(), otherwise: Joi.forbidden() }),
  fundingSource: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.string().required(), otherwise: Joi.forbidden() }),
  extraResources: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.string().optional(), otherwise: Joi.forbidden() }),
  capacity: Joi.when('eventType', { is: Joi.valid('workshop', 'trip'), then: Joi.number().required(), otherwise: Joi.forbidden() }),
  
  // Trip-specific fields
  price: Joi.when('eventType', { is: 'trip', then: Joi.number().required(), otherwise: Joi.forbidden() }),
  
  // Conference-specific fields
  websiteLink: Joi.when('eventType', { is: 'conference', then: Joi.string().uri().required(), otherwise: Joi.forbidden() }),
  
  // Bazaar-specific fields
  companies: Joi.when('eventType', { 
    is: 'bazaar', 
    then: Joi.array().items(Joi.object({
      vendorParticipants: Joi.string().required(), // ObjectId as string
      boothSize: Joi.string().valid('2x2', '4x4').required()
    })).optional(),
    otherwise: Joi.forbidden() 
  }),
  
  // Booth-specific fields
  vendorParticipants: Joi.when('eventType', { is: 'booth', then: Joi.array().items(Joi.string()).required(), otherwise: Joi.forbidden() }),
  size: Joi.when('eventType', { is: 'booth', then: Joi.string().valid('2x2', '4x4').required(), otherwise: Joi.forbidden() })
});

export async function createEvent(req, res, next) {
  try {
    // Validate request body
    const { value, error } = createEventSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    // Extract validated data
    const {
      eventType,
      location,
      eventName,
      description,
      startTime,
      endTime,
      registrationDeadline,
      ...typeSpecificData
    } = value;

    // Validate dates
    const start = new Date(startTime);
    const end = new Date(endTime);
    const deadline = new Date(registrationDeadline);
    const now = new Date();

    if (start >= end) {
      return res.status(400).json({ message: 'Start time must be before end time' });
    }
    if (deadline >= start) {
      return res.status(400).json({ message: 'Registration deadline must be before start time' });
    }
    if (deadline <= now) {
      return res.status(400).json({ message: 'Registration deadline must be in the future' });
    }

    // Base event data
    const baseEventData = {
      eventType,
      ownerId: req.user.id, // From authenticated user
      location,
      eventName,
      description,
      startTime: start,
      endTime: end,
      registrationDeadline: deadline
    };

    let newEvent;

    // Create event based on type using discriminators
    switch (eventType) {
      case 'workshop':
        newEvent = new Workshop({
          ...baseEventData,
          fullAgenda: typeSpecificData.fullAgenda,
          faculty: typeSpecificData.faculty,
          budget: typeSpecificData.budget,
          fundingSource: typeSpecificData.fundingSource,
          extraResources: typeSpecificData.extraResources || '',
          capacity: typeSpecificData.capacity,
          participants: []
        });
        break;

      case 'trip':
        newEvent = new Trip({
          ...baseEventData,
          price: typeSpecificData.price,
          capacity: typeSpecificData.capacity,
          participants: []
        });
        break;

      case 'bazaar':
        newEvent = new Bazaar({
          ...baseEventData,
          companies: typeSpecificData.companies || []
        });
        break;

      case 'booth':
        newEvent = new Booth({
          ...baseEventData,
          vendorParticipants: typeSpecificData.vendorParticipants,
          size: typeSpecificData.size
        });
        break;

      case 'conference':
        newEvent = new Conference({
          ...baseEventData,
          fullAgenda: typeSpecificData.fullAgenda,
          websiteLink: typeSpecificData.websiteLink,
          budget: typeSpecificData.budget,
          fundingSource: typeSpecificData.fundingSource,
          extraResources: typeSpecificData.extraResources || ''
        });
        break;

      default:
        return res.status(400).json({ message: 'Invalid event type' });
    }

    // Save the event
    await newEvent.save();

    // Populate owner data before sending response
    await newEvent.populate('ownerId');

    res.status(201).json({ 
      message: 'Event created successfully', 
      event: newEvent 
    });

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

export async function approveWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be approved' });
    }
    
    event.status = 'approved';
    await event.save();
    
    res.json({ message: 'Workshop approved successfully', event });
  } catch (err) {
    next(err);
  }
}

export async function publishWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be published' });
    }
    
    if (event.status !== 'approved') {
      return res.status(400).json({ message: 'Workshop must be approved before publishing' });
    }
    
    event.status = 'published';
    await event.save();
    
    res.json({ message: 'Workshop published successfully', event });
  } catch (err) {
    next(err);
  }
}

export async function rejectWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be rejected' });
    }
    
    event.status = 'rejected';
    await event.save();
    
    res.json({ message: 'Workshop rejected successfully', event });
  } catch (err) {
    next(err);
  }
}

export async function deleteEvent(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    await Event.findByIdAndDelete(eventId);
    
    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
}