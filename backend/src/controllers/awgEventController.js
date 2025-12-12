import Joi from 'joi';
import { AWGEvent } from '../models/AWGEvent.js';
import { User } from '../models/User.js';
import { createNotification } from './notificationController.js';

// Validation schemas
const createAWGEventSchema = Joi.object({
  eventName: Joi.string().min(1).max(200).required(),
  location: Joi.string().min(1).max(300).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  startTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
  endTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
  maxParticipants: Joi.number().integer().min(1).required(),
  description: Joi.string().max(2000).optional().allow('')
});

const updateAWGEventStatusSchema = Joi.object({
  status: Joi.string().valid('accepted', 'rejected').required(),
  rejectionReason: Joi.string().max(500).optional().allow('')
});

// AWG creates an event
export async function createAWGEvent(req, res) {
  try {
    const { value, error } = createAWGEventSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // Ensure the requester is an AWG
    if (req.user.role !== 'awg') {
      return res.status(403).json({ message: 'Only AWG users can create AWG events' });
    }

    // Get AWG user details
    const awgUser = await User.findById(req.user.id);
    if (!awgUser) {
      return res.status(404).json({ message: 'AWG user not found' });
    }

    // Validate dates
    if (new Date(value.endDate) < new Date(value.startDate)) {
      return res.status(400).json({ message: 'End date must be after start date' });
    }

    // Create the AWG event
    const awgEvent = await AWGEvent.create({
      eventName: value.eventName,
      location: value.location,
      startDate: value.startDate,
      endDate: value.endDate,
      startTime: value.startTime,
      endTime: value.endTime,
      maxParticipants: value.maxParticipants,
      description: value.description || '',
      createdBy: req.user.id,
      awgName: awgUser.awgName || 'AWG',
      status: 'pending'
    });

    // Notify all Events Office users about the new event request
    try {
      const eventsOfficeUsers = await User.find({ role: 'events_office' });
      
      await Promise.all(
        eventsOfficeUsers.map(user =>
          createNotification(
            user._id,
            'awg_event_pending',
            'New AWG Event Request',
            `${awgUser.awgName} has submitted an event request for "${value.eventName}"`,
            awgEvent._id,
            'AWGEvent'
          )
        )
      );
    } catch (notificationError) {
      console.error('Error creating notifications for Events Office:', notificationError);
    }

    res.status(201).json({
      message: 'AWG event created and submitted for approval',
      event: awgEvent
    });
  } catch (error) {
    console.error('Error creating AWG event:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get all AWG events for the logged-in AWG user
export async function getMyAWGEvents(req, res) {
  try {
    const events = await AWGEvent.find({ createdBy: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json({ events });
  } catch (error) {
    console.error('Error fetching AWG events:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get all AWG events (for Events Office)
export async function getAllAWGEvents(req, res) {
  try {
    const { status } = req.query;
    
    const filter = {};
    if (status) {
      filter.status = status;
    }

    const events = await AWGEvent.find(filter)
      .populate('createdBy', 'awgName email')
      .sort({ createdAt: -1 });

    res.status(200).json({ events });
  } catch (error) {
    console.error('Error fetching all AWG events:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get a single AWG event by ID
export async function getAWGEventById(req, res) {
  try {
    const { id } = req.params;

    const event = await AWGEvent.findById(id)
      .populate('createdBy', 'awgName email visionMission')
      .populate('participants', 'firstName lastName email');

    if (!event) {
      return res.status(404).json({ message: 'AWG event not found' });
    }

    res.status(200).json({ event });
  } catch (error) {
    console.error('Error fetching AWG event:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Update AWG event status (accept/reject) - Events Office only
export async function updateAWGEventStatus(req, res) {
  try {
    const { id } = req.params;
    const { value, error } = updateAWGEventStatusSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { status, rejectionReason } = value;

    const event = await AWGEvent.findById(id)
      .populate('createdBy', 'awgName email');

    if (!event) {
      return res.status(404).json({ message: 'AWG event not found' });
    }

    if (event.status !== 'pending') {
      return res.status(400).json({ message: 'Event has already been processed' });
    }

    // Update event status
    event.status = status;
    if (status === 'rejected' && rejectionReason) {
      event.rejectionReason = rejectionReason;
    }
    await event.save();

    // Notify the AWG user
    try {
      const notificationTitle = status === 'accepted' 
        ? 'AWG Event Approved' 
        : 'AWG Event Rejected';
      
      const notificationMessage = status === 'accepted'
        ? `Your event "${event.eventName}" has been approved and is now live!`
        : `Your event "${event.eventName}" has been rejected. ${rejectionReason ? `Reason: ${rejectionReason}` : ''}`;

      await createNotification(
        event.createdBy._id,
        status === 'accepted' ? 'awg_event_accepted' : 'awg_event_rejected',
        notificationTitle,
        notificationMessage,
        event._id,
        'AWGEvent'
      );
    } catch (notificationError) {
      console.error('Error creating notification for AWG:', notificationError);
    }

    res.status(200).json({
      message: `AWG event ${status}`,
      event
    });
  } catch (error) {
    console.error('Error updating AWG event status:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete an AWG event (only if pending and by the AWG who created it)
export async function deleteAWGEvent(req, res) {
  try {
    const { id } = req.params;

    const event = await AWGEvent.findById(id);

    if (!event) {
      return res.status(404).json({ message: 'AWG event not found' });
    }

    // Only the AWG who created the event can delete it
    if (req.user.role === 'awg' && event.createdBy.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own events' });
    }

    if (event.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending events can be deleted' });
    }

    await AWGEvent.findByIdAndDelete(id);

    res.status(200).json({ message: 'AWG event deleted successfully' });
  } catch (error) {
    console.error('Error deleting AWG event:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Register for an AWG event (students, staff, professors, TAs can register)
export async function registerForAWGEvent(req, res) {
  try {
    const { id } = req.params;

    const event = await AWGEvent.findById(id);

    if (!event) {
      return res.status(404).json({ message: 'AWG event not found' });
    }

    if (event.status !== 'accepted') {
      return res.status(400).json({ message: 'This event is not yet approved' });
    }

    // Check if event is full
    if (event.participants.length >= event.maxParticipants) {
      return res.status(400).json({ message: 'This event is already full' });
    }

    // Check if user is already registered
    if (event.participants.includes(req.user.id)) {
      return res.status(400).json({ message: 'You are already registered for this event' });
    }

    // Add user to participants
    event.participants.push(req.user.id);
    await event.save();

    res.status(200).json({
      message: 'Successfully registered for the event',
      event
    });
  } catch (error) {
    console.error('Error registering for AWG event:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Unregister from an AWG event
export async function unregisterFromAWGEvent(req, res) {
  try {
    const { id } = req.params;

    const event = await AWGEvent.findById(id);

    if (!event) {
      return res.status(404).json({ message: 'AWG event not found' });
    }

    // Check if user is registered
    const participantIndex = event.participants.findIndex(
      p => p.toString() === req.user.id.toString()
    );

    if (participantIndex === -1) {
      return res.status(400).json({ message: 'You are not registered for this event' });
    }

    // Remove user from participants
    event.participants.splice(participantIndex, 1);
    await event.save();

    res.status(200).json({
      message: 'Successfully unregistered from the event',
      event
    });
  } catch (error) {
    console.error('Error unregistering from AWG event:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get all accepted AWG events (public - for students/staff/professors to view)
export async function getAcceptedAWGEvents(req, res) {
  try {
    const events = await AWGEvent.find({ status: 'accepted' })
      .populate('createdBy', 'awgName visionMission')
      .sort({ startDate: 1 });

    res.status(200).json({ events });
  } catch (error) {
    console.error('Error fetching accepted AWG events:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
