import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Event } from '../models/Event.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

// Helper function to create vendor request notifications for Events Office and Admin users
async function createVendorRequestNotification(vendorRequest, type = 'vendor_request_pending') {
  try {
    // Find all Events Office and Admin users
    const adminAndEventsOfficeUsers = await User.find({
      role: { $in: ['admin', 'events_office'] },
      status: 'active'
    }).select('_id');

    // Create notification message based on type
    let message = '';
    switch (type) {
      case 'vendor_request_pending':
        message = `New vendor participation request from ${vendorRequest.companyName || 'a vendor'} for ${vendorRequest.eventId?.eventName || 'an event'}`;
        break;
      case 'vendor_request_approved':
        message = `Vendor request from ${vendorRequest.companyName} has been approved`;
        break;
      case 'vendor_request_rejected':
        message = `Vendor request from ${vendorRequest.companyName} has been rejected`;
        break;
      default:
        message = `Vendor request update from ${vendorRequest.companyName}`;
    }

    // Create notifications for each admin/events office user
    const notifications = adminAndEventsOfficeUsers.map(user => ({
      user: user._id,
      vendorRequest: vendorRequest._id,
      eventName: vendorRequest.eventId?.eventName,
      eventType: vendorRequest.eventType,
      message,
      type,
      isRead: false
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`Created ${notifications.length} vendor request notifications for ${type}`);
    }
  } catch (error) {
    console.error('Error creating vendor request notifications:', error);
    // Don't throw - notifications are not critical to the main operation
  }
}

// Create a new vendor participation request (for vendors - no auth required)
export async function createVendorRequest(req, res, next) {
  try {
    const {
      eventId,
      eventType,
      boothSize,
      specialRequirements,
      attendees
    } = req.body;

    // Validate required fields - only eventId, eventType, attendees, and boothSize for bazaars
    if (!eventId || !eventType) {
      return res.status(400).json({ message: 'Missing required fields: eventId and eventType' });
    }
    
    if (eventType === 'bazaar' && (!attendees || !Array.isArray(attendees) || attendees.length === 0)) {
      return res.status(400).json({ message: 'Attendees list is required for bazaar applications' });
    }
    
    if (eventType === 'bazaar' && !boothSize) {
      return res.status(400).json({ message: 'Booth size is required for bazaar applications' });
    }

    // Validate event exists and is correct type
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.eventType !== eventType) {
      return res.status(400).json({ message: 'Event type mismatch' });
    }

    if (!['bazaar', 'booth'].includes(eventType)) {
      return res.status(400).json({ message: 'Event must be bazaar or booth type' });
    }

    // Create vendor request
    const vendorRequest = new VendorApplicationRequest({
      eventId,
      eventType,
      boothSize,
      specialRequirements,
      attendees
    });

    await vendorRequest.save();

    // Populate the vendor request with event details for notification
    const populatedRequest = await VendorApplicationRequest.findById(vendorRequest._id)
      .populate('eventId', 'eventName eventType')
      .populate('vendorId', 'companyName');

    // Create notifications for Admin and Events Office users
    await createVendorRequestNotification(populatedRequest, 'vendor_request_pending');

    res.status(201).json({
      message: 'Vendor participation request submitted successfully',
      request: vendorRequest
    });

  } catch (error) {
    console.error('Error creating vendor request:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// Get all vendor participation requests (for Events Office/Admin)
export async function getAllVendorRequests(req, res, next) {
  try {
    const requests = await VendorApplicationRequest.find()
      .populate('eventId', 'eventName eventType location startTime endTime status')
      .populate('vendorId', 'email companyName firstName lastName contactPhone businessDescription')
      .populate('reviewedBy', 'email role adminName')
      .sort({ createdAt: -1 }); // Most recent first

    res.json(requests);
  } catch (err) {
    next(err);
  }
}

// Get vendor participation requests for a specific event
export async function getVendorRequestsByEvent(req, res, next) {
  try {
    const { eventId } = req.params;

    const requests = await VendorApplicationRequest.find({ eventId })
      .populate('vendorId', 'email vendorName companyName')
      .populate('reviewedBy', 'email role adminName')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    next(err);
  }
}

// Update vendor participation request status (flexible - any status to any status)
export async function updateVendorRequestStatus(req, res, next) {
  try {
    const { requestId } = req.params;
    const { status, responseMessage } = req.body;

    // Validate status
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be pending, accepted, or rejected' });
    }

    const request = await VendorApplicationRequest.findById(requestId)
      .populate('eventId')
      .populate('vendorId');
      
    if (!request) {
      return res.status(404).json({ message: 'Vendor participation request not found' });
    }

    // REJECTED: Mark as rejected but don't delete
    if (status === 'rejected') {
      request.status = status;
      request.responseMessage = responseMessage || '';
      request.reviewedBy = req.user.id;
      request.reviewedAt = new Date();
      
      await request.save();

      const populatedRequest = await VendorApplicationRequest.findById(requestId)
        .populate('eventId', 'eventName eventType location startTime endTime')
        .populate('vendorId', 'email vendorName companyName')
        .populate('reviewedBy', 'email role adminName');

      return res.json({ 
        message: 'Vendor participation request rejected',
        request: populatedRequest
      });
    }

    // ACCEPTED: Add vendor to event participants
    if (status === 'accepted') {
      const event = request.eventId;
      const vendorId = request.vendorId._id;
      
      if (!event) {
        return res.status(404).json({ message: 'Event not found for this request' });
      }

      // Add vendor to appropriate event type
      if (event.eventType === 'bazaar') {
        // For bazaar, add to companies array with booth size
        if (!event.companies) {
          event.companies = [];
        }
        
        // Check if vendor is not already in the companies array
        const alreadyExists = event.companies.some(
          company => company.vendorParticipants.toString() === vendorId.toString()
        );
        
        if (!alreadyExists) {
          event.companies.push({
            vendorParticipants: vendorId,
            boothSize: request.boothSize || request.requestedSize || '2x2'
          });
        }
      } else if (event.eventType === 'booth') {
        // For booth, add to vendorParticipants array
        if (!event.vendorParticipants) {
          event.vendorParticipants = [];
        }
        
        // Check if vendor is not already in the array
        if (!event.vendorParticipants.includes(vendorId)) {
          event.vendorParticipants.push(vendorId);
        }
      }
      
      await event.save();
    }

    // Update request status
    request.status = status;
    request.responseMessage = responseMessage || '';
    request.reviewedBy = req.user.id;
    request.reviewedAt = new Date();
    
    await request.save();

    const populatedRequest = await VendorApplicationRequest.findById(requestId)
      .populate('eventId', 'eventName eventType location startTime endTime')
      .populate('vendorId', 'email vendorName companyName')
      .populate('reviewedBy', 'email role adminName');

    const statusMessages = {
      'pending': 'Vendor participation request set to pending',
      'accepted': 'Vendor participation request approved and vendor added to event successfully', 
      'rejected': 'Vendor participation request rejected and deleted'
    };

    res.json({ 
      message: statusMessages[status], 
      request: populatedRequest 
    });
  } catch (err) {
    next(err);
  }
}

// Legacy approve function (calls updateVendorRequestStatus)
export async function approveVendorRequest(req, res, next) {
  req.body.status = 'accepted';
  return updateVendorRequestStatus(req, res, next);
}

// Legacy reject function (calls updateVendorRequestStatus)
export async function rejectVendorRequest(req, res, next) {
  req.body.status = 'rejected';
  return updateVendorRequestStatus(req, res, next);
}