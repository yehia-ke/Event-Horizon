import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Event } from '../models/Event.js';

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

    const request = await VendorApplicationRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Vendor participation request not found' });
    }

    // Allow any status transition (no restrictions)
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
      'accepted': 'Vendor participation request approved successfully', 
      'rejected': 'Vendor participation request rejected'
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