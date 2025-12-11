import { EventComplaint } from '../models/EventComplaint.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { createNotificationForEventsOffice } from './notificationController.js';

// Submit a complaint about an event
export async function submitEventComplaint(req, res) {
  try {
    const { eventId } = req.params;
    const { complaintText, category = 'other' } = req.body;
    const userId = req.user.id;

    // Validate complaint text
    if (!complaintText || complaintText.trim().length < 10) {
      return res.status(400).json({ 
        message: 'Complaint must be at least 10 characters long' 
      });
    }

    if (complaintText.length > 1000) {
      return res.status(400).json({ 
        message: 'Complaint must not exceed 1000 characters' 
      });
    }

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Get user info
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is eligible to complain (student, ta, professor, staff, awg)
    if (!['student', 'ta', 'professor', 'staff', 'awg'].includes(user.role)) {
      return res.status(403).json({ 
        message: 'You do not have permission to submit complaints' 
      });
    }

    // Create complaint
    const complaint = new EventComplaint({
      event: eventId,
      user: userId,
      complaintText: complaintText.trim(),
      category,
      eventName: event.eventName,
      eventType: event.eventType,
      status: 'pending'
    });

    await complaint.save();

    // Send notification to Events Office (don't fail submission if notification fails)
    const userName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.email;
    
    try {
      await createNotificationForEventsOffice(
        'event_complaint_submitted',
        'New Event Complaint',
        `${userName} submitted a complaint about "${event.eventName}"`,
        complaint._id,
        'EventComplaint'
      );
      console.log(`✅ Event complaint notification sent to Events Office`);
    } catch (notifError) {
      console.error('⚠️ Failed to send notification to Events Office:', notifError.message);
      // Continue anyway - notification failure shouldn't block complaint submission
    }

    console.log(`✅ Event complaint submitted by ${userName} for event: ${event.eventName}`);

    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint: {
        _id: complaint._id,
        complaintText: complaint.complaintText,
        category: complaint.category,
        status: complaint.status,
        createdAt: complaint.createdAt
      }
    });
  } catch (error) {
    console.error('Error submitting complaint:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get all complaints (Events Office only)
export async function getAllComplaints(req, res) {
  try {
    const { status, eventId, priority } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (eventId) filter.event = eventId;
    if (priority) filter.priority = priority;

    const complaints = await EventComplaint.find(filter)
      .populate('user', 'firstName lastName email role')
      .populate('event', 'eventName eventType startTime')
      .populate('resolution.resolvedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.json({ 
      complaints,
      total: complaints.length 
    });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get single complaint details
export async function getComplaintById(req, res) {
  try {
    const { complaintId } = req.params;

    const complaint = await EventComplaint.findById(complaintId)
      .populate('user', 'firstName lastName email role')
      .populate('event', 'eventName eventType startTime location')
      .populate('resolution.resolvedBy', 'firstName lastName email');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    res.json({ complaint });
  } catch (error) {
    console.error('Error fetching complaint:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Update complaint status (Events Office only)
export async function updateComplaintStatus(req, res) {
  try {
    const { complaintId } = req.params;
    const { status, priority, resolutionText } = req.body;

    const complaint = await EventComplaint.findById(complaintId)
      .populate('user', 'firstName lastName email')
      .populate('event', 'eventName');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Update status and priority if provided
    const oldStatus = complaint.status;
    if (status) complaint.status = status;
    if (priority) complaint.priority = priority;

    // Handle resolution
    if (status === 'resolved' && resolutionText) {
      complaint.resolution = {
        text: resolutionText,
        resolvedBy: req.user.id,
        resolvedAt: new Date()
      };
    }

    await complaint.save();

    // Send notification to user when status changes
    if (status && status !== oldStatus) {
      try {
        const { createNotification } = await import('./notificationController.js');
        let notificationTitle = '';
        let notificationMessage = '';
        
        switch (status) {
          case 'resolved':
            notificationTitle = 'Complaint Resolved';
            notificationMessage = `Your complaint about "${complaint.event.eventName}" has been resolved`;
            if (resolutionText) {
              notificationMessage += `: ${resolutionText}`;
            }
            break;
          case 'dismissed':
            notificationTitle = 'Complaint Dismissed';
            notificationMessage = `Your complaint about "${complaint.event.eventName}" has been dismissed`;
            if (resolutionText) {
              notificationMessage += `: ${resolutionText}`;
            }
            break;
          case 'reviewing':
            notificationTitle = 'Complaint Under Review';
            notificationMessage = `Your complaint about "${complaint.event.eventName}" is now under review`;
            break;
        }
        
        if (notificationTitle) {
          await createNotification(
            complaint.user._id,
            `event_complaint_${status}`,
            notificationTitle,
            notificationMessage,
            complaint._id,
            'EventComplaint'
          );
          console.log(`✅ Complaint ${status} notification sent to user: ${complaint.user.email}`);
        }
      } catch (notifError) {
        console.error('⚠️ Failed to send notification to user:', notifError.message);
        // Continue anyway - notification failure shouldn't block status update
      }
    }

    console.log(`✅ Complaint ${complaintId} status updated to: ${status}`);

    res.json({
      message: 'Complaint updated successfully',
      complaint
    });
  } catch (error) {
    console.error('Error updating complaint:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get user's own complaints
export async function getMyComplaints(req, res) {
  try {
    const userId = req.user.id;

    const complaints = await EventComplaint.find({ user: userId })
      .populate('event', 'eventName eventType startTime')
      .populate('resolution.resolvedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.json({ 
      complaints,
      total: complaints.length 
    });
  } catch (error) {
    console.error('Error fetching user complaints:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete complaint (user can only delete their own, Events Office can delete any)
export async function deleteComplaint(req, res) {
  try {
    const { complaintId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const complaint = await EventComplaint.findById(complaintId);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check authorization
    const isOwner = complaint.user.toString() === userId;
    const isEventsOffice = ['events_office', 'eventsoffice', 'admin'].includes(userRole);

    if (!isOwner && !isEventsOffice) {
      return res.status(403).json({ 
        message: 'Not authorized to delete this complaint' 
      });
    }

    await EventComplaint.findByIdAndDelete(complaintId);

    console.log(`✅ Complaint ${complaintId} deleted by user: ${userId}`);

    res.json({ message: 'Complaint deleted successfully' });
  } catch (error) {
    console.error('Error deleting complaint:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
