import mongoose from 'mongoose';
import Joi from 'joi';
import { Event, Workshop, Trip, Bazaar, Booth, Conference, AWGEvent } from '../models/Event.js';
import { User } from '../models/User.js';
import { sendCommentDeletionWarning, sendCertificateEmail } from '../utils/mailer.js';
import { Notification } from '../models/Notification.js';

// Helper function to create notifications for new events
async function createNewEventNotifications(event) {
  try {
    // Find all users who should receive notifications
    // Students, Staff, TA, Professor, and Events Office
    const targetRoles = ['student', 'staff', 'ta', 'professor', 'events_office'];
    const users = await User.find({ role: { $in: targetRoles } }).select('_id');
    
    // Create notification message
    const message = `New ${event.eventType} added: "${event.eventName}" starting on ${new Date(event.startTime).toLocaleDateString()}`;
    
    // Create notifications for all users
    const notifications = users.map(user => ({
      user: user._id,
      event: event._id,
      eventName: event.eventName,
      eventType: event.eventType,
      eventStartTime: event.startTime,
      message,
      type: 'new_event_created',
      isRead: false
    }));
    
    // Bulk insert notifications
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`Created ${notifications.length} notifications for new event: ${event.eventName}`);
    }
  } catch (error) {
    console.error('Error creating new event notifications:', error);
    // Don't throw error - notifications are not critical for event creation
  }
}

// Helper function to create notifications for Events Office
async function createNotificationForEventsOffice(type, title, message, eventId, eventModel) {
  try {
    // Find all Events Office users
    const eventsOfficeUsers = await User.find({ role: 'events_office' }).select('_id');
    
    if (eventsOfficeUsers.length === 0) {
      console.log('No Events Office users found to notify');
      return;
    }

    // Create notifications for all Events Office users
    const notifications = eventsOfficeUsers.map(user => ({
      user: user._id,
      event: eventId,
      message,
      type,
      isRead: false
    }));
    
    await Notification.insertMany(notifications);
    console.log(`Created ${notifications.length} notifications for Events Office: ${title}`);
  } catch (error) {
    console.error('Error creating Events Office notifications:', error);
    throw error;
  }
}

// Archive an event (Events Office only)
export async function archiveEvent(req, res, next) {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, { archived: true }, { new: true });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ success: true, event });
  } catch (err) {
    next(err);
  }
}

// Update event restrictions (Events Office only)
const updateRestrictionsSchema = Joi.object({
  excludedUserTypes: Joi.array().items(Joi.string().valid('student','staff','professor','ta','vendor')).optional()
});

export async function updateEventRestrictions(req, res, next) {
  try {
    const { error, value } = updateRestrictionsSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id, 
      { excludedUserTypes: value.excludedUserTypes || [] }, 
      { new: true }
    );
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    res.json({ success: true, event });
  } catch (err) {
    next(err);
  }
}

// Generate QR code for external visitors (Events Office only)
export async function generateEventQRCode(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Only allow QR codes for bazaar and booth (career fair) events
    if (event.eventType !== 'bazaar' && event.eventType !== 'booth') {
      return res.status(400).json({ 
        message: 'QR codes can only be generated for bazaars and career fairs (booths)' 
      });
    }

    const QRCode = (await import('qrcode')).default;
    
    // Create QR code data with event information
    const qrData = JSON.stringify({
      eventId: event._id,
      eventName: event.eventName,
      eventType: event.eventType,
      location: event.location,
      startTime: event.startTime,
      endTime: event.endTime,
      // You can add a URL to a visitor registration page if you have one
      registrationUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/events/${event._id}/external-visitor`
    });

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
      width: 400,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    res.json({ 
      success: true, 
      qrCode: qrCodeDataUrl,
      eventName: event.eventName,
      eventType: event.eventType
    });
  } catch (err) {
    next(err);
  }
}

// Joi schema for optional query parameters (eventType, ownerId, q, professorName)
const getEventsSchema = Joi.object({
  eventType: Joi.string().valid('workshop', 'trip', 'bazaar', 'booth', 'conference', 'awg_event').optional(),
  ownerId: Joi.string().hex().length(24).optional(),
  professorId: Joi.string().hex().length(24).optional(),
  q: Joi.string().trim().optional(),
  professorName: Joi.string().trim().optional(),
  location: Joi.string().trim().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional().min(Joi.ref('startDate')),
  sortBy: Joi.string().valid('date:asc', 'date:desc').optional(),
  archived: Joi.boolean().optional()
});

// Joi schema for event creation
const createEventSchema = Joi.object({
  eventType: Joi.string().valid('workshop', 'trip', 'bazaar', 'booth', 'conference', 'awg_event').required(),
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
  capacity: Joi.when('eventType', { is: Joi.valid('workshop', 'trip', 'awg_event'), then: Joi.number().required(), otherwise: Joi.forbidden() }),
  
  // Trip and Workshop pricing - optional, can be 0 for free events
  // Max $999,999.99 (Stripe limit)
  price: Joi.when('eventType', { is: Joi.valid('trip', 'workshop'), then: Joi.number().min(0).max(999999.99).optional(), otherwise: Joi.forbidden() }),
  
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
        console.log('[createEvent] Creating workshop with ownerId:', req.user.id);
        newEvent = new Workshop({
          ...baseEventData,
          fullAgenda: typeSpecificData.fullAgenda,
          faculty: typeSpecificData.faculty,
          professorParticipants: typeSpecificData.professorParticipants,
          budget: typeSpecificData.budget,
          fundingSource: typeSpecificData.fundingSource,
          extraResources: typeSpecificData.extraResources || '',
          capacity: typeSpecificData.capacity,
          price: typeSpecificData.price || 0, // Optional price - defaults to 0 (free)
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

      case 'awg_event':
        // Only AWG users can create AWG events
        if (req.user.role !== 'awg') {
          return res.status(403).json({ message: 'Only AWG users can create AWG events' });
        }
        
        // Get AWG user details for awgName
        const awgUser = await User.findById(req.user.id);
        if (!awgUser || !awgUser.awgName) {
          return res.status(400).json({ message: 'AWG name not found' });
        }
        
        newEvent = new AWGEvent({
          ...baseEventData,
          capacity: typeSpecificData.capacity,
          participants: [],
          awgName: awgUser.awgName,
          status: 'pending' // AWG events need approval
        });
        break;

      default:
        return res.status(400).json({ message: 'Invalid event type' });
    }

    // Save the event
    await newEvent.save();

    console.log('[createEvent] Event saved:', { id: newEvent._id, ownerId: newEvent.ownerId, status: newEvent.status, eventName: newEvent.eventName, eventType: newEvent.eventType });

    // Create notifications for all eligible users about the new event (only for published events)
    if (newEvent.status === 'published') {
      await createNewEventNotifications(newEvent);
    }

    // If it's a workshop, update participating professors' participatingWorkshops array
    if (eventType === 'workshop' && typeSpecificData.professorParticipants) {
      await User.updateMany(
        { _id: { $in: typeSpecificData.professorParticipants }, role: 'professor' },
        { $addToSet: { participatingWorkshops: newEvent._id } }
      );
      
      // Create notification for Events Office when professor submits a workshop
      if (req.user.role === 'professor') {
        try {
          // Fetch professor's full details for the notification
          const professor = await User.findById(req.user.id);
          const professorName = professor.firstName && professor.lastName 
            ? `${professor.firstName} ${professor.lastName}` 
            : professor.email;
          
          await createNotificationForEventsOffice(
            'workshop_submitted',
            'New Workshop Submission',
            `Professor ${professorName} has submitted a new workshop: "${eventName}" for review.`,
            newEvent._id,
            'Event'
          );
          console.log('✅ Notification created for Events Office');
        } catch (notificationError) {
          console.error('❌ Failed to create notification:', notificationError);
          // Don't fail the request if notification creation fails
        }
      }
    }
    
    // If it's an AWG event, create notification for Events Office
    if (eventType === 'awg_event') {
      try {
        const awgUser = await User.findById(req.user.id);
        await createNotificationForEventsOffice(
          'awg_event_pending',
          'New AWG Event Submission',
          `${awgUser.awgName} has submitted a new event: "${eventName}" for review.`,
          newEvent._id,
          'Event'
        );
        console.log('✅ AWG Event notification created for Events Office');
      } catch (notificationError) {
        console.error('❌ Failed to create AWG event notification:', notificationError);
        // Don't fail the request if notification creation fails
      }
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
    if (!event) event = await AWGEvent.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Only allow registration for events with capacity and participants (workshop/trip/conference/awg_event)
    if (!('capacity' in event) || !('participants' in event)) {
      return res.status(400).json({ success: false, message: 'Registration not supported for this event type' });
    }

    // For AWG events, only allow students, staff, TAs, and professors to register
    if (event.eventType === 'awg_event') {
      const allowedRoles = ['student', 'staff', 'ta', 'professor'];
      if (!allowedRoles.includes(req.user?.role)) {
        return res.status(403).json({ success: false, message: 'Only students, staff, TAs, and professors can join AWG events' });
      }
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

// Unregister from event (workshop/trip/conference/awg_event)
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
    if (!event) event = await AWGEvent.findById(eventId);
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
    const baseFilter = {};
    if (value.archived !== undefined) {
      baseFilter.archived = value.archived;
    }
    if (value.eventType) baseFilter.eventType = value.eventType;
    if (value.ownerId) baseFilter.ownerId = value.ownerId;
    if (value.location) {
      baseFilter.location = { $regex: new RegExp(value.location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }
    // Exclude archived events unless explicitly requested
    if (!('archived' in req.query)) {
      // Show events where archived is false or missing
      baseFilter.$or = [
        { archived: false },
        { archived: { $exists: false } }
      ];
    } else if (req.query.archived === 'true') {
      baseFilter.archived = true;
    }

    const andClauses = [];

    // Date range filter
    if (value.startDate) {
      andClauses.push({ startTime: { $gte: new Date(value.startDate) } });
    }
    if (value.endDate) {
      // To include events that start on the end date, we look for events that start before the day after
      const nextDay = new Date(value.endDate);
      nextDay.setDate(nextDay.getDate() + 1);
      andClauses.push({ startTime: { $lt: nextDay } });
    }

    // If professorId is provided, include events where professor is owner OR participant
    if (value.professorId) {
      andClauses.push({
        $or: [
          { ownerId: value.professorId },
          { professorParticipants: value.professorId }
        ]
      });
    }

    // If q/professorName are provided, resolve matching professor ids by name
    let professorIdsByName = [];
    const nameQuery = (value.professorName || value.q || '').trim();
    if (nameQuery) {
      const regex = new RegExp(nameQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingProfs = await User.find({
        role: 'professor',
        $or: [
          { firstName: { $regex: regex } },
          { lastName: { $regex: regex } },
          // Allow matching "first last" in a naive way by checking either name contains the query
        ]
      }).select('_id').lean();
      professorIdsByName = matchingProfs.map(p => p._id);
    }

    // If q is provided, search by eventName OR description OR professor involvement matched by name
    if (value.q) {
      const searchRegex = new RegExp(value.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const searchConditions = [
        { eventName: { $regex: searchRegex } },
        { description: { $regex: searchRegex } }
      ];
      
      // Also search by professor if we found matching professors
      if (professorIdsByName.length > 0) {
        searchConditions.push(
          { ownerId: { $in: professorIdsByName } },
          { professorParticipants: { $in: professorIdsByName } }
        );
      }
      
      andClauses.push({ $or: searchConditions });
    }

    // If professorName specifically provided (stronger filter), require professor involvement
    if (value.professorName && professorIdsByName.length > 0) {
      andClauses.push({
        $or: [
          { ownerId: { $in: professorIdsByName } },
          { professorParticipants: { $in: professorIdsByName } }
        ]
      });
    } else if (value.professorName && professorIdsByName.length === 0) {
      // If professorName was provided but no matches found, return empty result early
      return res.json({ events: [] });
    }

    const filter = andClauses.length > 0 ? { ...baseFilter, $and: andClauses } : baseFilter;

    // Determine sort order
    let sortOrder = {};
    if (value.sortBy) {
      const [field, direction] = value.sortBy.split(':');
      if (field === 'date') {
        sortOrder = { startTime: direction === 'desc' ? -1 : 1 };
      }
    } else {
      // Default sort: upcoming events first, then by start date
      sortOrder = { startTime: 1 };
    }

    // Visibility filtering: hide events that explicitly exclude the requesting user's role
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const bypassRoles = ['admin', 'events_office', 'eventsoffice']; // roles that bypass allowedUserIds whitelist and status filters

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

    // Status filter: Only show published/approved events to non-admin users
    // Admin and events_office can see all events regardless of status
    // Owners (like vendors for booths, professors for workshops) can see their own events regardless of status
    // Students, staff, and TAs can only see published workshops (not approved, pending, or rejected)
    let statusFilter = null;
    if (!bypassRoles.includes(userRole)) {
      const restrictedRoles = ['student', 'staff', 'ta'];
      const isRestrictedRole = restrictedRoles.includes(userRole);
      
      if (isRestrictedRole) {
        // Students, staff, and TAs: only show published workshops OR non-workshop events (published/approved/no status)
        statusFilter = {
          $or: [
            // For workshops, only show published
            { $and: [{ eventType: 'workshop' }, { status: 'published' }] },
            // For non-workshops, show published, approved, or no status
            { $and: [{ eventType: { $ne: 'workshop' } }, { $or: [{ status: 'published' }, { status: 'approved' }, { status: { $exists: false } }] }] }
          ]
        };
      } else {
        // For other users (professors, vendors), show published or approved events
        // Also show events without status field (for backwards compatibility)
        // Exception: owners can see their own events (covered by ownerId check)
        const statusConditions = [
          { status: 'published' },
          { status: 'approved' },
          { status: { $exists: false } }
        ];
        
        // If user is authenticated, also show their own events regardless of status
        if (userId) {
          console.log('[Status Filter] Adding owner condition for userId:', userId);
          statusConditions.push({ ownerId: userId });
        }
        
        statusFilter = { $or: statusConditions };
      }
    }

    // Combine filters
    const conditions = [];
    if (Object.keys(filter).length > 0) conditions.push(filter);
    if (roleExclusionFilter) conditions.push(roleExclusionFilter);
    if (allowedUsersFilter) conditions.push(allowedUsersFilter);
    if (statusFilter) conditions.push(statusFilter);

    const finalFilter = conditions.length === 0 ? {} : conditions.length === 1 ? conditions[0] : { $and: conditions };

    console.log('[getAllEvents] Final filter:', JSON.stringify(finalFilter, null, 2));
    console.log('[getAllEvents] User:', { userId, userRole });

    // Populate owner data (User) for each event
    const events = await Event.find(finalFilter).sort(sortOrder).populate('ownerId').lean();

    console.log('[getAllEvents] Found events:', events.length);
    console.log('[getAllEvents] Workshop owners:', events.filter(e => e.eventType === 'workshop').map(e => ({ name: e.eventName, ownerId: e.ownerId?._id || e.ownerId, status: e.status })));

    res.json({ events });
  } catch (err) {
    next(err);
  }
}

// --- Comments & Ratings API ---
export async function getEventComments(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) return res.status(400).json({ message: 'Invalid event ID' });
    // Ensure we populate user info and include _id so frontend can determine ownership
    const event = await Event.findById(eventId).populate('comments.userId', '_id firstName lastName name email').lean();
    if (!event) return res.status(404).json({ message: 'Event not found' });
    const comments = (event.comments || []).map(c => ({
      _id: c._id,
      user: c.userId,
      // include explicit userId (string/ObjectId) to make ownership checks straightforward on the client
      userId: c.userId && (c.userId._id ? c.userId._id : c.userId),
      rating: c.rating,
      text: c.text,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt
    }));
    res.json({ comments });
  } catch (err) {
    next(err);
  }
}

export async function addCommentToEvent(req, res, next) {
  try {
    // Ensure userId is a string for reliable comparisons with ObjectId.toString()
    const userId = String(req.user?.id);
    const { eventId } = req.params;
    const { rating, text } = req.body;

    if (!mongoose.Types.ObjectId.isValid(eventId)) return res.status(400).json({ message: 'Invalid event ID' });
    if (rating !== undefined && (typeof rating !== 'number' || rating < 1 || rating > 5)) {
      return res.status(400).json({ message: 'Rating must be a number between 1 and 5' });
    }

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    // Only allow commenting if user is the event owner, a registered participant, a participating professor,
    // or an admin/events office. We intentionally do NOT allow arbitrary public comments on published events.
    const isOwner = event.ownerId && event.ownerId.toString() === userId;
    const isParticipant = Array.isArray(event.participants) && event.participants.some(p => p.toString() === userId);
    const isProfessorParticipant = Array.isArray(event.professorParticipants) && event.professorParticipants.some(p => p.toString() === userId);
    const isAdminOrEventsOffice = req.user && (req.user.role === 'admin' || req.user.role === 'events_office' || req.user.role === 'eventsoffice');

    if (!isOwner && !isParticipant && !isProfessorParticipant && !isAdminOrEventsOffice) {
      return res.status(403).json({ message: 'You are not allowed to comment on this event' });
    }

    // If a rating is being submitted, ensure this user hasn't already submitted a rating for this event.
    // We still allow multiple textual comments per user, but only one numeric rating.
    if (rating !== undefined && rating !== null) {
      // Check if the user already has a rating entry
      const existingIndex = (event.comments || []).findIndex(c => c.userId && String(c.userId) === String(userId) && c.rating !== undefined && c.rating !== null);
      if (existingIndex !== -1) {
        // Update the existing rating entry (both rating and text)
        event.comments[existingIndex].rating = rating
        event.comments[existingIndex].text = text || event.comments[existingIndex].text
        event.comments[existingIndex].updatedAt = new Date()
      } else {
        // No existing rating by this user; append new entry with rating (and optional text)
        event.comments = event.comments || [];
        event.comments.push({ userId, rating, text, createdAt: new Date() });
      }
    } else {
      // No numeric rating provided — append textual comment only
      event.comments = event.comments || [];
      event.comments.push({ userId, rating: undefined, text, createdAt: new Date() });
    }

    await event.save();

    // Return the updated comments (populate user info)
    const populated = await Event.findById(eventId).populate('comments.userId', 'firstName lastName name email').lean();
    res.json({ comments: populated.comments || [] });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventComment(req, res, next) {
  try {
    // Ensure userId is a string for reliable comparisons with ObjectId.toString()
    const userId = String(req.user?.id);
    const { eventId, commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId) || !mongoose.Types.ObjectId.isValid(commentId)) return res.status(400).json({ message: 'Invalid id' });
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const comment = (event.comments || []).find(c => c._id && c._id.toString() === commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    // Only admins are allowed to delete comments
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin) return res.status(403).json({ message: 'Not authorized to delete this comment' });

    // Get the user who posted the comment to send them a warning email
    const commentUser = await User.findById(comment.userId);
    const deletedCommentText = comment.text || 'No comment text available';
    
    // Remove the entire comment from the array
    event.comments = (event.comments || []).filter(c => !(c._id && c._id.toString() === commentId));
    await event.save();
    
    // Send warning email to the user who posted the comment
    if (commentUser && commentUser.email) {
      try {
        await sendCommentDeletionWarning(
          commentUser.email, 
          event.eventName || 'an event', 
          'inappropriate content',
          deletedCommentText
        );
        console.log(`[deleteEventComment] Warning email sent to ${commentUser.email}`);
      } catch (emailErr) {
        console.error('[deleteEventComment] Failed to send warning email:', emailErr);
        // Don't fail the deletion if email fails
      }
    }

    return res.json({ success: true, message: 'Comment deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function approveWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId).populate('ownerId');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Authorization is handled by requireEventsOffice middleware
    // No need for additional role check here

    event.status = 'approved';
    // Clear edit request when workshop is processed
    event.editRequested = false;
    await event.save();

    // Send notification to the professor who created the workshop
    try {
      const professor = event.ownerId;
      const professorName = professor.firstName && professor.lastName 
        ? `${professor.firstName} ${professor.lastName}` 
        : professor.email;
      
      const { createNotification } = await import('./NotificationController.js');
      await createNotification(
        professor._id,
        'workshop_approved',
        'Workshop Approved! 🎉',
        `Your workshop "${event.eventName}" has been approved by the Events Office! It can now be published.`,
        event._id,
        'Event'
      );
      console.log(`✅ Approval notification sent to professor: ${professorName}`);
    } catch (notificationError) {
      console.error('❌ Failed to send approval notification:', notificationError);
      // Don't fail the request if notification fails
    }

    res.json({ message: 'Workshop approved successfully', event });
  } catch (err) {
    next(err);
  }
}

export async function publishWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId).populate('ownerId');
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
    
    // Send notification to the professor who created the workshop
    try {
      const professor = event.ownerId;
      const professorName = professor.firstName && professor.lastName 
        ? `${professor.firstName} ${professor.lastName}` 
        : professor.email;
      
      const { createNotification } = await import('./NotificationController.js');
      await createNotification(
        professor._id,
        'workshop_published',
        'Workshop Published! 🎊',
        `Your workshop "${event.eventName}" is now live and open for registrations!`,
        event._id,
        'Event'
      );
      console.log(`✅ Published notification sent to professor: ${professorName}`);
    } catch (notificationError) {
      console.error('❌ Failed to send published notification:', notificationError);
      // Don't fail the request if notification fails
    }

    // Create notifications for all eligible users about the newly published workshop
    await createNewEventNotifications(event);
    
    res.json({ message: 'Workshop published successfully', event });
  } catch (err) {
    next(err);
  }
}

export async function rejectWorkshop(req, res, next) {
  try {
    const { eventId } = req.params;
    const { reason } = req.body;
    
    const event = await Event.findById(eventId).populate('ownerId');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (event.eventType !== 'workshop' && event.eventType !== 'awg_event') {
      return res.status(400).json({ message: 'Only workshops and AWG events can be rejected' });
    }
    
    if (event.status === 'published') {
      return res.status(400).json({ message: 'Cannot reject published events' });
    }
    
    // Handle AWG events - delete them completely
    if (event.eventType === 'awg_event') {
      try {
        const owner = event.ownerId;
        const ownerName = owner.awgName || owner.email;
        const eventName = event.eventName;
        
        // Delete the event
        await Event.findByIdAndDelete(eventId);
        
        // Send notification to the AWG user
        const { createNotification } = await import('./NotificationController.js');
        await createNotification(
          owner._id,
          'awg_event_rejected',
          'AWG Event Rejected',
          `Your AWG event "${eventName}" has been rejected by the Events Office${reason ? `: ${reason}` : '.'}`,
          null, // No event reference since it's deleted
          'Event'
        );
        console.log(`✅ Rejection notification sent to AWG: ${ownerName}`);
        
        return res.json({ message: 'AWG event rejected and deleted successfully' });
      } catch (notificationError) {
        console.error('❌ Failed to send rejection notification:', notificationError);
        // Event is still deleted even if notification fails
        return res.json({ message: 'AWG event rejected and deleted successfully' });
      }
    }
    
    // Handle workshops - mark as rejected
    event.status = 'rejected';
    // Clear edit request when workshop is processed
    event.editRequested = false;
    await event.save();
    
    // Send notification to the professor who created the workshop
    try {
      const professor = event.ownerId;
      const professorName = professor.firstName && professor.lastName 
        ? `${professor.firstName} ${professor.lastName}` 
        : professor.email;
      
      const { createNotification } = await import('./NotificationController.js');
      await createNotification(
        professor._id,
        'workshop_rejected',
        'Workshop Rejected',
        `Your workshop "${event.eventName}" has been rejected by the Events Office${reason ? `: ${reason}` : '.'}`,
        event._id,
        'Event'
      );
      console.log(`✅ Rejection notification sent to professor: ${professorName}`);
    } catch (notificationError) {
      console.error('❌ Failed to send rejection notification:', notificationError);
      // Don't fail the request if notification fails
    }
    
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
            price, // Optional price field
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
            price: price || 0, // Default to 0 (free) if not provided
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

        // Update fields directly on the document to ensure discriminator fields are updated
        // Base Event fields
        if (req.body.eventName !== undefined) workshop.eventName = req.body.eventName;
        if (req.body.location !== undefined) workshop.location = req.body.location;
        if (req.body.startTime !== undefined) workshop.startTime = req.body.startTime;
        if (req.body.endTime !== undefined) workshop.endTime = req.body.endTime;
        if (req.body.description !== undefined) workshop.description = req.body.description;
        if (req.body.registrationDeadline !== undefined) workshop.registrationDeadline = req.body.registrationDeadline;
        
        // Workshop discriminator fields
        if (req.body.fullAgenda !== undefined) workshop.fullAgenda = req.body.fullAgenda;
        if (req.body.faculty !== undefined) workshop.faculty = req.body.faculty;
        if (req.body.professorParticipants !== undefined) workshop.professorParticipants = req.body.professorParticipants;
        if (req.body.budget !== undefined) workshop.budget = req.body.budget;
        if (req.body.fundingSource !== undefined) workshop.fundingSource = req.body.fundingSource;
        if (req.body.extraResources !== undefined) workshop.extraResources = req.body.extraResources;
        if (req.body.capacity !== undefined) workshop.capacity = req.body.capacity;
        if (req.body.price !== undefined) workshop.price = req.body.price;
        
        // Set editRequested to false
        workshop.editRequested = false;

        // Save the workshop
        const updatedWorkshop = await workshop.save();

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
    
    // Use the NEW startTime if provided, otherwise use the existing one
    const startTimeToCheck = req.body.startTime ? new Date(req.body.startTime) : new Date(trip.startTime);
    const deadlineToCheck = req.body.registrationDeadline ? new Date(req.body.registrationDeadline) : new Date(trip.registrationDeadline);
    
    if (new Date(trip.startTime) <= now) {
      return res.status(400).json({ message: 'Cannot edit a trip that has already started' });
    }

    if (new Date(trip.registrationDeadline) <= now) {
      return res.status(400).json({ message: 'Cannot edit trip — registration deadline has passed' });
    }
    
    // Validate the new dates if they're being updated
    if (req.body.startTime || req.body.endTime || req.body.registrationDeadline) {
      const newStartTime = req.body.startTime ? new Date(req.body.startTime) : new Date(trip.startTime);
      const newEndTime = req.body.endTime ? new Date(req.body.endTime) : new Date(trip.endTime);
      const newDeadline = req.body.registrationDeadline ? new Date(req.body.registrationDeadline) : new Date(trip.registrationDeadline);
      
      if (newStartTime >= newEndTime) {
        return res.status(400).json({ message: 'Start time must be before end time' });
      }
      if (newDeadline >= newStartTime) {
        return res.status(400).json({ message: 'Registration deadline must be before start time' });
      }
      if (newDeadline <= now) {
        return res.status(400).json({ message: 'Registration deadline must be in the future' });
      }
    }

    const updatedTrip = await Trip.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ trip: updatedTrip });

  } catch (err) {
    next(err);
  }
}

// Send certificates to all workshop participants
export async function sendWorkshopCertificates(req, res, next) {
  try {
    const { workshopId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({ message: 'Invalid workshop ID' });
    }

    // Find the workshop
    const workshop = await Event.findById(workshopId).populate('participants').populate('professorParticipants');
    
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found' });
    }

    if (workshop.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Certificates can only be sent for workshops' });
    }

    // Check if certificates have already been sent
    if (workshop.certificatesSent) {
      return res.status(400).json({ message: 'Certificates have already been sent for this workshop' });
    }

    // Check if workshop has ended
    const now = new Date();
    if (new Date(workshop.endTime) > now) {
      return res.status(400).json({ message: 'Cannot send certificates - workshop has not ended yet' });
    }

    const workshopDetails = {
      workshopName: workshop.eventName,
      startTime: workshop.startTime,
      endTime: workshop.endTime,
      location: workshop.location
    };

    const emailsSent = [];
    const emailsFailed = [];

    // Send certificates to regular participants (students, staff, TAs)
    if (workshop.participants && workshop.participants.length > 0) {
      for (const participant of workshop.participants) {
        try {
          const userDetails = {
            firstName: participant.firstName,
            lastName: participant.lastName,
            name: participant.name
          };
          
          await sendCertificateEmail(participant.email, userDetails, workshopDetails);
          emailsSent.push(participant.email);
        } catch (err) {
          console.error(`Failed to send certificate to ${participant.email}:`, err);
          emailsFailed.push(participant.email);
        }
      }
    }

    // Send certificates to professor participants
    if (workshop.professorParticipants && workshop.professorParticipants.length > 0) {
      for (const professor of workshop.professorParticipants) {
        try {
          const userDetails = {
            firstName: professor.firstName,
            lastName: professor.lastName,
            name: professor.name
          };
          
          await sendCertificateEmail(professor.email, userDetails, workshopDetails);
          emailsSent.push(professor.email);
        } catch (err) {
          console.error(`Failed to send certificate to ${professor.email}:`, err);
          emailsFailed.push(professor.email);
        }
      }
    }

    // Mark certificates as sent
    workshop.certificatesSent = true;
    await workshop.save();

    res.json({
      success: true,
      message: `Certificates sent to ${emailsSent.length} participant(s)`,
      successCount: emailsSent.length,
      failureCount: emailsFailed.length,
      totalParticipants: emailsSent.length + emailsFailed.length,
      failures: emailsFailed
    });

  } catch (err) {
    next(err);
  }
}
