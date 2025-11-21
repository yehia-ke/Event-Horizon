import mongoose from 'mongoose';
import Joi from 'joi';
import { Event, Workshop, Trip, Bazaar, Booth, Conference } from '../models/Event.js';
import { User } from '../models/User.js';

// Joi schema for optional query parameters (eventType, ownerId)
const getEventsSchema = Joi.object({
  eventType: Joi.string().valid('workshop', 'trip', 'bazaar', 'booth', 'conference').optional(),
  ownerId: Joi.string().hex().length(24).optional(),
  professorId: Joi.string().hex().length(24).optional()
});

// Joi schema for event creation
const createEventSchema = Joi.object({
  eventType: Joi.string().valid('workshop', 'trip', 'bazaar', 'booth', 'conference').required(),
  location: Joi.string().required(),
  eventName: Joi.string().required(),
  description: Joi.string().required(),
  startTime: Joi.date().required(),
  endTime: Joi.date().required(),
  registrationDeadline: Joi.date().required(),
  // Optional list of user roles that should NOT see this event
  excludedUserTypes: Joi.array().items(Joi.string().valid('student','staff','professor','ta','events_office','admin','vendor')).optional(),
  // Optional whitelist of user ids that are allowed to see this event
  allowedUserIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  
  // Workshop-specific fields
  fullAgenda: Joi.when('eventType', { is: 'workshop', then: Joi.string().required(), otherwise: Joi.forbidden() }),
  faculty: Joi.when('eventType', { is: 'workshop', then: Joi.string().required(), otherwise: Joi.forbidden() }),
  professorParticipants: Joi.when('eventType', { is: 'workshop', then: Joi.array().items(Joi.string().hex().length(24)).min(1).required(), otherwise: Joi.forbidden() }),
  budget: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.number().required(), otherwise: Joi.forbidden() }),
  fundingSource: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.string().required(), otherwise: Joi.forbidden() }),
  extraResources: Joi.when('eventType', { is: Joi.valid('workshop', 'conference'), then: Joi.string().allow('').optional(), otherwise: Joi.forbidden() }),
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

    // Professors can only create workshops
    if (req.user.role === 'professor' && eventType !== 'workshop') {
      return res.status(403).json({ message: 'Professors can only create workshops' });
    }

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
      registrationDeadline: deadline,
      excludedUserTypes: value.excludedUserTypes || []
    };
    // Only attach allowedUserIds if a non-empty array was provided
    if (Array.isArray(value.allowedUserIds) && value.allowedUserIds.length > 0) {
      baseEventData.allowedUserIds = value.allowedUserIds;
    }

    let newEvent;

    // Create event based on type using discriminators
    switch (eventType) {
      case 'workshop':
        newEvent = new Workshop({
          ...baseEventData,
          fullAgenda: typeSpecificData.fullAgenda,
          faculty: typeSpecificData.faculty,
          professorParticipants: typeSpecificData.professorParticipants,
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
          participants: [],
          status: 'published'
        });
        break;

      case 'bazaar':
        newEvent = new Bazaar({
          ...baseEventData,
          companies: typeSpecificData.companies || [],
          status: 'published'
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
          extraResources: typeSpecificData.extraResources || '',
          status: 'published'
        });
        break;

      default:
        return res.status(400).json({ message: 'Invalid event type' });
    }

    // Save the event
    await newEvent.save();

    // If it's a workshop, update participating professors' participatingWorkshops array
    if (eventType === 'workshop' && typeSpecificData.professorParticipants) {
      await User.updateMany(
        { _id: { $in: typeSpecificData.professorParticipants }, role: 'professor' },
        { $addToSet: { participatingWorkshops: newEvent._id } }
      );
    }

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

    // Visibility checks: ensure the requesting user is allowed to see / interact with this event
    const userRole = req.user?.role;
    const userIdCheck = req.user?.id;
    // If the event explicitly excludes this user's role, deny access
    if (userRole && Array.isArray(event.excludedUserTypes) && event.excludedUserTypes.includes(userRole)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to access this event' });
    }

    // If allowedUserIds is present and non-empty, enforce whitelist unless user is admin/events_office or owner
    if (Array.isArray(event.allowedUserIds) && event.allowedUserIds.length > 0) {
      const bypassRoles = ['admin', 'events_office'];
      const isOwner = event.ownerId && event.ownerId.toString() === String(userIdCheck);
      const isWhitelisted = event.allowedUserIds.some(id => id.toString() === String(userIdCheck));
      if (!(isOwner || isWhitelisted || (userRole && bypassRoles.includes(userRole)))) {
        return res.status(403).json({ success: false, message: 'You are not authorized to access this event' });
      }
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

    // Build query filter from optional params
    const filter = {};
    if (value.eventType) filter.eventType = value.eventType;
    if (value.ownerId) filter.ownerId = value.ownerId;

    // If professorId is provided, find workshops where professor is owner OR participant
    if (value.professorId) {
      // Use $or to find events where professor is either owner or in professorParticipants array
      filter.$or = [
        { ownerId: value.professorId },
        { professorParticipants: value.professorId }
      ];
      // Remove ownerId from filter if it was set, as we're using $or now
      delete filter.ownerId;
    }

    // Visibility filtering: hide events that explicitly exclude the requesting user's role
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const bypassRoles = ['admin', 'events_office']; // roles that bypass allowedUserIds whitelist

    // Build role-exclusion filter
    const roleExclusionFilter = userRole
      ? { $or: [ { excludedUserTypes: { $exists: false } }, { excludedUserTypes: { $nin: [userRole] } } ] }
      : { $or: [ { excludedUserTypes: { $exists: false } }, { excludedUserTypes: { $size: 0 } } ] };

    // Build allowedUserIds filter: if an event has a non-empty allowedUserIds array, only allow access
    // to users in that array unless they have a bypass role (admin/events_office) or are the owner.
    let allowedUsersFilter = null;
    if (userId && !bypassRoles.includes(userRole)) {
      allowedUsersFilter = { $or: [ { allowedUserIds: { $exists: false } }, { allowedUserIds: { $size: 0 } }, { allowedUserIds: userId }, { ownerId: userId } ] };
    } else {
      // For anonymous or bypass roles, don't enforce whitelist
      allowedUsersFilter = { $or: [ { allowedUserIds: { $exists: false } }, { allowedUserIds: { $size: 0 } } ] };
    }

    // Combine filters
    const conditions = [];
    if (Object.keys(filter).length > 0) conditions.push(filter);
    if (roleExclusionFilter) conditions.push(roleExclusionFilter);
    if (allowedUsersFilter) conditions.push(allowedUsersFilter);

    const finalFilter = conditions.length === 0 ? {} : conditions.length === 1 ? conditions[0] : { $and: conditions };

    // Populate owner data (User) for each event
    const events = await Event.find(finalFilter).populate('ownerId').lean();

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
    // Clear edit request when workshop is processed
    event.editRequested = false;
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
    
    if (event.status === 'published') {
      return res.status(400).json({ message: 'Cannot reject published workshops' });
    }
    
    event.status = 'rejected';
    // Clear edit request when workshop is processed
    event.editRequested = false;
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
      return res.status(404).json({ message: 'Event not found' + eventId });
    }
    
    // Check if anyone has registered for this event
    let hasRegistrations = false;
    let registrationCount = 0;
    
    switch (event.eventType) {
      case 'workshop':
      case 'trip':
        // Check participants array
        if (event.participants && event.participants.length > 0) {
          hasRegistrations = true;
          registrationCount = event.participants.length;
        }
        break;
        
      case 'bazaar':
        // Check companies array with vendorParticipants
        if (event.companies && event.companies.length > 0) {
          hasRegistrations = true;
          registrationCount = event.companies.length;
        }
        break;
        
      case 'booth':
        // Check vendorParticipants array
        if (event.vendorParticipants && event.vendorParticipants.length > 0) {
          hasRegistrations = true;
          registrationCount = event.vendorParticipants.length;
        }
        break;
        
      case 'conference':
        // Conferences don't have direct participant tracking in the model
        // But we should still check if users have this event in their registeredEvents
        break;
    }
    
    // Additional check: Look for users who have this event in their registeredEvents
    const User = (await import('../models/User.js')).User;
    const usersWithThisEvent = await User.countDocuments({
      registeredEvents: eventId
    });
    
    if (usersWithThisEvent > 0) {
      hasRegistrations = true;
      registrationCount = Math.max(registrationCount, usersWithThisEvent);
    }
    
    if (hasRegistrations) {
      return res.status(400).json({ 
        message: `Cannot delete event. ${registrationCount} user(s) have already registered for this event.` 
      });
    }
    
    await Event.findByIdAndDelete(eventId);
    
    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
}
// Joi schema for creating a conference
const createConferenceSchema = Joi.object({
  eventName: Joi.string().required(),
  startTime: Joi.date().iso().required(),
  endTime: Joi.date().iso().required(),
  description: Joi.string().required(),
  fullAgenda: Joi.string().required(),
  websiteLink: Joi.string().uri().required(),
  budget: Joi.number().min(0).required(),
  fundingSource: Joi.string().valid('external', 'GUC').required(),
  extraResources: Joi.string().allow('').optional(),
  // Optional roles to exclude from seeing this conference
  excludedUserTypes: Joi.array().items(Joi.string().valid('student','staff','professor','ta','events_office','admin','vendor')).optional(),
  // Optional whitelist of user ids that are allowed to see this conference
  allowedUserIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  registrationDeadline: Joi.date().iso().required(),
  capacity: Joi.number().min(1).required(),
  professorParticipants: Joi.array().items(Joi.string()).optional()
});

// Joi schema for updating a conference
const updateConferenceSchema = Joi.object({
  eventName: Joi.string().optional(),
  startTime: Joi.date().iso().optional(),
  endTime: Joi.date().iso().optional(),
  description: Joi.string().optional(),
  fullAgenda: Joi.string().optional(),
  websiteLink: Joi.string().uri().optional(),
  budget: Joi.number().min(0).optional(),
  fundingSource: Joi.string().valid('external', 'GUC').optional(),
  extraResources: Joi.string().allow('').optional(),
  excludedUserTypes: Joi.array().items(Joi.string().valid('student','staff','professor','ta','events_office','admin','vendor')).optional(),
  registrationDeadline: Joi.date().iso().optional(),
  capacity: Joi.number().min(1).optional(),
  professorParticipants: Joi.array().items(Joi.string()).optional()
}).min(1); // At least one field must be provided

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
      status: 'published',
      ...value
    });

    await conference.save();
    
    // If professorParticipants are provided, update their participatingConferences array
    if (value.professorParticipants && value.professorParticipants.length > 0) {
      await User.updateMany(
        { _id: { $in: value.professorParticipants }, role: 'professor' },
        { $addToSet: { participatingConferences: conference._id } }
      );
    }
    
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


export const createWorkshopEvent = async (req, res) => {
    try {
        // Map frontend fields to Event/Workshop model fields
        const {
            workshopName,
            location,
            startDate,
            endDate,
            shortDescription,
            fullAgenda,
            facultyResponsible,
            requiredBudget,
            fundingSource,
            extraResources,
            capacity,
            registrationDeadline,
            ownerId // should be provided by frontend or from auth
        } = req.body;

  const workshop = await Event.create({
            eventType: 'workshop',
            eventName: workshopName,
            location,
            description: shortDescription,
            startTime: startDate,
            endTime: endDate,
            registrationDeadline,
            ownerId,
            fullAgenda,
            faculty: facultyResponsible,
            budget: requiredBudget,
            fundingSource,
            extraResources,
            capacity,
            type: 'workshop'
        });

        res.status(201).json(workshop);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const updateWorkshopEvent = async (req, res) => {
    try {
        const { workshopId } = req.params;
        const workshop = await Event.findById(workshopId);

        if (!workshop) {
            return res.status(404).json({ message: 'Workshop not found' });
        }

        if (workshop.type !== 'workshop' && workshop.eventType !== 'workshop') {
            return res.status(400).json({ message: 'Event is not a workshop' });
        }

        // Check if user is authenticated (if req.user exists) and is the owner
        // Convert both to strings for comparison
        if (req.user && workshop.ownerId.toString() !== req.user.id.toString()) {
            return res.status(403).json({ message: 'You can only edit workshops you created' });
        }

        // Store old professorParticipants before updating
        const oldProfessorParticipants = workshop.professorParticipants || [];

        // When updating, set editRequested to false
        const updateData = {
            ...req.body,
            editRequested: false
        };

        const updatedWorkshop = await Event.findByIdAndUpdate(
            workshopId,
            updateData,
            { new: true, runValidators: true }
        );

        // If professorParticipants were updated, sync the professors' participatingWorkshops arrays
        if (req.body.professorParticipants !== undefined) {
            const newProfessorParticipants = req.body.professorParticipants || [];
            
            // Remove workshop from professors who are no longer participating
            const professorIds = oldProfessorParticipants.map(id => id.toString());
            const newProfessorIds = newProfessorParticipants.map(id => id.toString());
            const removedProfessors = professorIds.filter(id => !newProfessorIds.includes(id));
            
            if (removedProfessors.length > 0) {
                await User.updateMany(
                    { _id: { $in: removedProfessors }, role: 'professor' },
                    { $pull: { participatingWorkshops: workshopId } }
                );
            }
            
            // Add workshop to new professors
            if (newProfessorParticipants.length > 0) {
                await User.updateMany(
                    { _id: { $in: newProfessorParticipants }, role: 'professor' },
                    { $addToSet: { participatingWorkshops: workshopId } }
                );
            }
        }

        res.json(updatedWorkshop);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};


export async function makePendingWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be made pending' });
    }
    
    if (event.status === 'pending') {
      return res.status(400).json({ message: 'Workshop is already pending' });
    }
    
    event.status = 'pending';
    await event.save();
    
    res.json({ message: 'Workshop status changed to pending successfully', event });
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

export async function unpublishWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be unpublished' });
    }
    
    if (event.status !== 'published') {
      return res.status(400).json({ message: 'Workshop must be published to unpublish' });
    }
    
    event.status = 'approved';
    await event.save();
    
    res.json({ message: 'Workshop unpublished successfully', event });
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

    const userRole = req.user?.role;
    const bypassRoles = ['admin', 'events_office'];

    // If conference excludes this user's role, forbid
    if (userRole && Array.isArray(conference.excludedUserTypes) && conference.excludedUserTypes.includes(userRole)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this conference' });
    }

    // If allowedUserIds whitelist exists, enforce it (allow owner and bypass roles)
    if (Array.isArray(conference.allowedUserIds) && conference.allowedUserIds.length > 0) {
      const isOwner = conference.ownerId && conference.ownerId._id.toString() === String(userId);
      const isWhitelisted = userId && conference.allowedUserIds.some(id => id.toString() === String(userId));
      if (!(isOwner || isWhitelisted || (userRole && bypassRoles.includes(userRole)))) {
        return res.status(403).json({ success: false, message: 'You are not authorized to view this conference' });
      }
    } else {
      // No whitelist: require owner or bypass role to view (preserve previous behavior)
      if (!(conference.ownerId._id.toString() === String(userId) || (userRole && bypassRoles.includes(userRole)))) {
        return res.status(403).json({ success: false, message: 'You are not authorized to view this conference' });
      }
    }

    res.json({ success: true, conference });
  } catch (err) {
    next(err);
  }
}

export async function requestWorkshopEdit(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can have edit requests' });
    }
    
    // Check if event creator is a professor
    const User = (await import('../models/User.js')).User;
    const creator = await User.findById(event.ownerId);
    if (!creator || creator.role !== 'professor') {
      return res.status(400).json({ message: 'Edit requests can only be made for workshops created by professors' });
    }
    
    if (event.editRequested) {
      return res.status(400).json({ message: 'Edit request has already been made for this workshop' });
    }
    
    event.editRequested = true;
    await event.save();
    
    res.json({ message: 'Edit request sent to workshop creator successfully', event });
  } catch (err) {
    next(err);
  }
}

// Unrequest workshop edit (Events Office only)
export async function unrequestWorkshopEdit(req, res, next) {
  try {
    const { eventId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can have edit requests' });
    }
    
    if (!event.editRequested) {
      return res.status(400).json({ message: 'No edit request exists for this workshop' });
    }
    
    event.editRequested = false;
    await event.save();
    
    res.json({ message: 'Edit request cancelled successfully', event });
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
