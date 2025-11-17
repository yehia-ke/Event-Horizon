import { EventRegistration } from '../models/EventRegistration.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import mongoose from 'mongoose';

/* ----------------------------- USER FUNCTIONS ----------------------------- */

// Register for an event
export async function registerForEvent(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { name, email, studentOrStaffId, eventName, eventType } = req.body;
    const userId = req.user.id;

    if (!name || !email || !studentOrStaffId || !eventName || !eventType) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if already registered
    const existing = await EventRegistration.findOne({ user: userId, eventName, eventType }).session(session);
    if (existing) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // Find the event by name and type
    const event = await Event.findOne({ eventName, eventType }).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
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
    const registrations = await EventRegistration.find({ user: req.user.id });
    res.json(registrations);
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
