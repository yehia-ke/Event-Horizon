import { EventRegistration } from '../models/EventRegistration.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { Payment } from '../models/Payment.js';
import mongoose from 'mongoose';

/* ----------------------------- USER FUNCTIONS ----------------------------- */

// Register for an event
export async function registerForEvent(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { name, email, studentOrStaffId, eventName, eventType, eventId } = req.body;
    const userId = req.user.id;

    if (!name || !email || !studentOrStaffId || !eventName || !eventType) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Find the event - prefer eventId if provided, otherwise fall back to name/type
    let event;
    if (eventId && mongoose.Types.ObjectId.isValid(eventId)) {
      event = await Event.findById(eventId).session(session);
    } else {
      event = await Event.findOne({ eventName, eventType }).session(session);
    }
    
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if already registered for THIS specific event
    const existing = await EventRegistration.findOne({ 
      user: userId, 
      eventName: event.eventName, 
      eventType: event.eventType 
    }).session(session);
    if (existing) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // For AWG events, only allow students, staff, TAs, and professors to register
    if (event.eventType === 'awg_event') {
      const allowedRoles = ['student', 'staff', 'ta', 'professor'];
      if (!allowedRoles.includes(req.user?.role)) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'Only students, staff, TAs, and professors can join AWG events' });
      }
    }

    // Check if registration deadline has passed
    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration deadline has passed for this event' });
    }

    // Visibility checks: ensure the requesting user is allowed to see/interact with this event
    const userRole = req.user?.role;
    // If the event explicitly excludes this user's role, deny access
    if (userRole && Array.isArray(event.excludedUserTypes) && event.excludedUserTypes.includes(userRole)) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You are not authorized to access this event' });
    }

    // CHECK IF EVENT REQUIRES PAYMENT (workshops and trips with price > 0)
    const requiresPayment = (event.eventType === 'trip' || event.eventType === 'workshop') && 
                           event.price !== undefined && 
                           event.price > 0;
    
    if (requiresPayment) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: `This ${event.eventType} requires payment. Please use the payment endpoint to register.`,
        requiresPayment: true,
        price: event.price
      });
    }

    // Check if event has capacity and is full
    if (event.capacity && event.participants && event.participants.length >= event.capacity) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Event is at full capacity' });
    }

    // Check if user is already in event participants
    if (event.participants && event.participants.includes(userId)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // CHECK FOR SCHEDULE CONFLICTS - find events user is registered for on the same day
    const eventStartDate = event.startTime || event.date || event.departureDate;
    if (eventStartDate) {
      // Get all user's registered events
      const userRegistrations = await EventRegistration.find({ user: userId }).session(session);
      const registeredEventNames = userRegistrations.map(reg => ({ name: reg.eventName, type: reg.eventType }));
      
      // Find all registered events
      const registeredEvents = await Event.find({
        $or: registeredEventNames.map(e => ({ eventName: e.name, eventType: e.type }))
      }).session(session);

      // Check for same-day conflicts
      const conflicts = [];
      const newEventDate = new Date(eventStartDate);
      const newEventDateOnly = new Date(newEventDate.getFullYear(), newEventDate.getMonth(), newEventDate.getDate());

      for (const regEvent of registeredEvents) {
        const regEventDate = regEvent.startTime || regEvent.date || regEvent.departureDate;
        if (regEventDate) {
          const regDate = new Date(regEventDate);
          const regDateOnly = new Date(regDate.getFullYear(), regDate.getMonth(), regDate.getDate());
          
          // Same day?
          if (regDateOnly.getTime() === newEventDateOnly.getTime()) {
            // Check for time overlap if both have startTime and duration
            let timeConflict = false;
            if (event.startTime && regEvent.startTime && event.duration && regEvent.duration) {
              const newStart = new Date(event.startTime);
              const newEnd = new Date(newStart.getTime() + event.duration * 60 * 60 * 1000);
              const regStart = new Date(regEvent.startTime);
              const regEnd = new Date(regStart.getTime() + regEvent.duration * 60 * 60 * 1000);
              
              // Check if times overlap
              if (newStart < regEnd && newEnd > regStart) {
                timeConflict = true;
              }
            }

            conflicts.push({
              eventName: regEvent.eventName,
              eventType: regEvent.eventType,
              date: regEventDate,
              timeConflict: timeConflict || !event.startTime // If no time info, assume potential conflict
            });
          }
        }
      }

      // If conflicts found, return warning (but allow registration to proceed if user confirms)
      if (conflicts.length > 0) {
        await session.abortTransaction();
        return res.status(409).json({ 
          message: 'Schedule conflict detected',
          conflicts: conflicts,
          warning: true,
          details: `You are already registered for ${conflicts.length} event(s) on the same day: ${conflicts.map(c => c.eventName).join(', ')}`
        });
      }
    }

    // Create the registration record
    const registration = new EventRegistration({
      user: userId,
      name,
      email,
      studentOrStaffId,
      eventName,
      eventType
    });

    // Update event participants - add user to event's participants array
    if (!event.participants) {
      event.participants = [];
    }
    event.participants.push(userId);
    await event.save({ session });

    // Update user registeredEvents - add event to user's registeredEvents array
    const currentUser = await User.findById(userId).session(session);
    if (!currentUser.registeredEvents) {
      currentUser.registeredEvents = [];
    }
    currentUser.registeredEvents.push(event._id);
    await currentUser.save({ session });

    await registration.save({ session });
    
    // Commit the transaction
    await session.commitTransaction();
    
    res.status(201).json({ message: 'Registration successful', registration });
  } catch (error) {
    await session.abortTransaction();
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  } finally {
    session.endSession();
  }
}

// View logged-in user's registrations
export async function getMyEventRegistrations(req, res) {
  try {
    const registrations = await EventRegistration.find({ user: req.user.id }).lean();
    
    // Enrich registrations with event date information
    const enrichedRegistrations = await Promise.all(
      registrations.map(async (registration) => {
        // Find the event to get its date
        const event = await Event.findOne({
          eventName: registration.eventName,
          eventType: registration.eventType
        }).select('date departureDate startTime').lean();
        
        // Determine the event date (use date, departureDate, or startTime)
        let eventDate = null;
        if (event) {
          eventDate = event.date || event.departureDate || event.startTime || null;
        }
        
        return {
          ...registration,
          eventDate
        };
      })
    );
    
    res.json(enrichedRegistrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// View logged-in user's registered events with full event details
export async function getMyRegisteredEvents(req, res) {
  try {
    const user = await User.findById(req.user.id).populate('registeredEvents');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.registeredEvents || []);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Cancel registration and refund if applicable
export async function cancelRegistration(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { registrationId } = req.params;
    const userId = req.user.id;

    // Find the registration
    const registration = await EventRegistration.findById(registrationId).session(session);
    if (!registration) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Registration not found' });
    }

    // Verify the registration belongs to the current user
    if (registration.user.toString() !== userId.toString()) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Not authorized to cancel this registration' });
    }

    // Find the event
    const event = await Event.findOne({ 
      eventName: registration.eventName, 
      eventType: registration.eventType 
    }).session(session);

    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Get the event start time
    const eventDate = event.startTime;

    if (!eventDate) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Event date not available for cancellation check' });
    }

    // Check if there are at least 2 weeks (14 days) until the event
    // AWG events are exempt from this restriction for more flexibility
    const isAWGEvent = event.eventType === 'awg_event';
    if (!isAWGEvent) {
      const now = new Date();
      const eventDateTime = new Date(eventDate);
      const timeDiff = eventDateTime - now;
      const daysDiff = timeDiff / (1000 * 60 * 60 * 24);

      if (daysDiff < 14) {
        await session.abortTransaction();
        return res.status(400).json({ 
          message: 'Cancellation not allowed. You can only cancel registrations at least 2 weeks before the event.',
          daysUntilEvent: Math.floor(daysDiff),
          eventDate: eventDateTime
        });
      }
    }

    // Get the user
    const user = await User.findById(userId).session(session);
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'User not found' });
    }

    // Handle refund if payment was made
    let refundAmount = 0;
    if (registration.paymentRequired && registration.paymentStatus === 'completed' && registration.amount > 0) {
      refundAmount = registration.amount;
      
      // Add refund to user's wallet
      if (!user.wallet) {
        user.wallet = 0;
      }
      user.wallet += refundAmount;
      
      // Update payment status if there's a payment record
      if (registration.paymentId) {
        const payment = await Payment.findById(registration.paymentId).session(session);
        if (payment) {
          payment.paymentStatus = 'refunded';
          payment.refundedAt = new Date();
          await payment.save({ session });
        }
      }
    }

    // Remove user from event participants
    if (event.participants) {
      event.participants = event.participants.filter(
        participantId => participantId.toString() !== userId.toString()
      );
      await event.save({ session });
    }

    // Remove event from user's registeredEvents
    if (user.registeredEvents) {
      user.registeredEvents = user.registeredEvents.filter(
        eventId => eventId.toString() !== event._id.toString()
      );
    }
    
    // Save user after updating wallet and registeredEvents
    await user.save({ session });

    // Delete the registration
    await EventRegistration.findByIdAndDelete(registrationId).session(session);

    await session.commitTransaction();

    res.json({ 
      success: true,
      message: refundAmount > 0 
        ? `Registration cancelled successfully. $${refundAmount.toFixed(2)} has been refunded to your wallet.`
        : 'Registration cancelled successfully.',
      refunded: refundAmount > 0,
      refundAmount,
      newWalletBalance: user.wallet
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Cancel registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  } finally {
    session.endSession();
  }
}

// Debug function to check current state
export async function debugUserEventState(req, res) {
  try {
    const userId = req.user.id;
    
    // Get user with populated registeredEvents
    const user = await User.findById(userId).populate('registeredEvents');
    
    // Get all events and their participants
    const events = await Event.find({ participants: userId });
    
    // Get registration records
    const registrations = await EventRegistration.find({ user: userId });
    
    res.json({
      user: {
        id: user._id,
        role: user.role,
        registeredEvents: user.registeredEvents || []
      },
      eventsWhereUserIsParticipant: events,
      registrationRecords: registrations
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

/* ----------------------------- ADMIN FUNCTIONS ----------------------------- */

// View all event registrations
export async function getAllRegistrations(req, res) {
  try {
    const { eventType } = req.query;

    let filter = {};
    if (eventType) filter.eventType = eventType;

    const registrations = await EventRegistration.find(filter)
      .populate('user', 'name email role')
      .sort({ registrationDate: -1 });

    res.json(registrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// View registrations for a specific event
export async function getEventRegistrations(req, res) {
  try {
    const { eventName } = req.params;

    const registrations = await EventRegistration.find({ eventName })
      .populate('user', 'name email role')
      .sort({ registrationDate: -1 });

    if (registrations.length === 0) {
      return res.status(404).json({ message: 'No registrations found for this event' });
    }

    res.json(registrations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Report: total attendees for an event (registrations, participants, and unique attendees)
export async function getEventAttendeesCount(req, res) {
  try {
    const { eventId } = req.params;

    // Find the event
    const event = await Event.findById(eventId).lean();
    if (!event) return res.status(404).json({ message: 'Event not found' });

    // Count registration records that match the event by name and type
    const registrations = await EventRegistration.find({ eventName: event.eventName, eventType: event.eventType }).select('user');

    // Collect user IDs from registrations and event participants
    const registrationUserIds = registrations.map(r => (r.user ? r.user.toString() : null)).filter(Boolean);
    const participantIds = (event.participants || []).map(p => p.toString());

    // Compute unique attendees (union of both sets)
    const uniqueSet = new Set([...registrationUserIds, ...participantIds]);

    res.json({
      eventId: event._id,
      eventName: event.eventName,
      eventType: event.eventType,
      registrationCount: registrations.length,
      participantsCount: participantIds.length,
      uniqueAttendees: uniqueSet.size
    });
  } catch (error) {
    console.error('Error fetching attendees count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete a specific registration (Admin only)
export async function deleteRegistration(req, res) {
  try {
    const { id } = req.params;
    const deleted = await EventRegistration.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    res.json({ message: 'Registration deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get workshop participants (Professor can view their own workshops)
export async function getWorkshopParticipants(req, res) {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    // Find the event
    const event = await Event.findById(eventId)
      .populate('participants', 'firstName lastName email role gucId')
      .populate('professorParticipants', 'firstName lastName email')
      .lean();
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Only allow workshops
    if (event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'This endpoint is only for workshops' });
    }

    // Check if user is the owner or a professor participant
    // Handle different formats of ownerId (ObjectId, string, or populated object)
    let ownerId;
    if (typeof event.ownerId === 'string') {
      ownerId = event.ownerId;
    } else if (event.ownerId?._id) {
      ownerId = event.ownerId._id.toString();
    } else if (event.ownerId) {
      ownerId = event.ownerId.toString();
    }

    console.log('Authorization check:', { userId, ownerId, eventId: event._id });
    
    const isOwner = ownerId === userId || ownerId === userId.toString();
    
    // Check if user is in professorParticipants array
    const isProfessorParticipant = event.professorParticipants && 
      event.professorParticipants.some(prof => {
        const profId = typeof prof === 'string' ? prof : prof._id?.toString();
        return profId === userId || profId === userId.toString();
      });

    console.log('Authorization result:', { isOwner, isProfessorParticipant });

    if (!isOwner && !isProfessorParticipant) {
      return res.status(403).json({ message: 'You do not have permission to view participants for this workshop' });
    }

    // Get registrations
    const registrations = await EventRegistration.find({ 
      eventName: event.eventName, 
      eventType: event.eventType 
    }).populate('user', 'firstName lastName email role gucId').lean();

    // Collect participant details
    const participants = [];
    
    if (event.participants && event.participants.length > 0) {
      event.participants.forEach(user => {
        if (user && user._id) {
          // Get name from populated user data or from registration record
          let name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
          
          // If name is empty from user object, try to get it from registration
          if (!name) {
            const registration = registrations.find(r => r.user?._id?.toString() === user._id.toString());
            if (registration) {
              // Registration has a name field directly
              name = registration.name || `${registration.user?.firstName || ''} ${registration.user?.lastName || ''}`.trim();
            }
          }
          
          participants.push({
            _id: user._id,
            name: name || 'N/A',
            email: user.email || '',
            role: user.role || '',
            gucId: user.gucId || '',
            registeredAt: registrations.find(r => r.user?._id?.toString() === user._id.toString())?.registrationDate
          });
        }
      });
    }

    // Calculate remaining spots
    const capacity = event.capacity || 0;
    const currentParticipants = participants.length;
    const remainingSpots = capacity - currentParticipants;

    res.json({
      eventId: event._id,
      eventName: event.eventName,
      capacity,
      currentParticipants,
      remainingSpots,
      participants
    });
  } catch (error) {
    console.error('Error fetching workshop participants:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get registered users with details for export (Admin/Events Office only)
export async function getRegisteredUsersForExport(req, res) {
  try {
    const { eventId } = req.params;

    // Find the event
    const event = await Event.findById(eventId).populate('participants', 'firstName lastName email role gucId').lean();
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Don't allow export for conferences
    if (event.eventType === 'conference') {
      return res.status(400).json({ message: 'Export not available for conferences' });
    }

    // Get registrations from EventRegistration model
    const registrations = await EventRegistration.find({ 
      eventName: event.eventName, 
      eventType: event.eventType 
    }).populate('user', 'firstName lastName email role gucId').lean();

    // Collect user details from both sources
    const userMap = new Map();

    // Add users from participants
    if (event.participants && event.participants.length > 0) {
      event.participants.forEach(user => {
        if (user && user._id) {
          userMap.set(user._id.toString(), {
            name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
            email: user.email || '',
            role: user.role || '',
            gucId: user.gucId || ''
          });
        }
      });
    }

    // Add users from registrations
    registrations.forEach(reg => {
      if (reg.user && reg.user._id) {
        const userId = reg.user._id.toString();
        if (!userMap.has(userId)) {
          userMap.set(userId, {
            name: `${reg.user.firstName || ''} ${reg.user.lastName || ''}`.trim(),
            email: reg.user.email || '',
            role: reg.user.role || '',
            gucId: reg.user.gucId || ''
          });
        }
      }
    });

    // Convert map to array
    const users = Array.from(userMap.values());

    res.json({
      eventId: event._id,
      eventName: event.eventName,
      eventType: event.eventType,
      users
    });
  } catch (error) {
    console.error('Error fetching registered users for export:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
