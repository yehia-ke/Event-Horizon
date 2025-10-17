// src/controllers/vendorParticipationController.js
import { VendorParticipation } from '../models/VendorParticipation.js';
import { Event } from '../models/Event.js';
import { Bazaar } from '../models/Bazaar.js';


/**
 * 🧾 Vendor creates a participation request (Apply to Bazaar or Booth)
 */
export async function createVendorRequest(req, res, next) {
  try {
    const {
      eventId,
      eventType,
      companyName,
      contactPerson,
      contactEmail,
      contactPhone,
      businessDescription,
      boothSize,
      requestedSize,
      specialRequirements,
      requestMessage
    } = req.body;

    // ✅ Validation
    if (!eventId || !eventType || !companyName || !contactPerson || !contactEmail || !businessDescription) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    let event;
    if (eventType === 'bazaar') {
      event = await Bazaar.findById(eventId);
    } else if (eventType === 'booth') {
      event = await Event.findById(eventId);
    } else {
      return res.status(400).json({ message: 'Invalid event type' });
    }

    if (!event) {
      return res.status(404).json({ message: `${eventType} not found` });
    }

    // ✅ Verify event exists
  //  const event = await Event.findById(eventId);
  //  if (!event) return res.status(404).json({ message: 'Event not found' });

  //  if (event.eventType !== eventType) {
  //    return res.status(400).json({ message: 'Event type mismatch' });
  //  }

    // ✅ Check duplicate applications
    const existingRequest = await VendorParticipation.findOne({
      eventId,
      vendorId: req.user?.id,
    });
    if (existingRequest) {
      return res.status(400).json({ message: 'You already applied to this event.' });
    }

    // ✅ Create vendor participation request
    const newRequest = new VendorParticipation({
      eventId,
      vendorId: req.user.id, // optional if unauthenticated
      eventType,
      companyName,
      contactPerson,
      contactEmail,
      contactPhone,
      businessDescription,
      boothSize: eventType === 'bazaar' ? boothSize : undefined,
      requestedSize: eventType === 'booth' ? requestedSize : undefined,
      specialRequirements,
      requestMessage
    });

    await newRequest.save();

    res.status(201).json({
      message: 'Vendor participation request submitted successfully!',
      request: newRequest
    });

  } catch (error) {
    console.error('Error creating vendor request:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * 🧩 Get all vendor participation requests (Admin / Events Office)
 */
export async function getAllVendorRequests(req, res, next) {
  try {
    const requests = await VendorParticipation.find()
      .populate('eventId', 'eventName eventType location startTime endTime status')
      .populate('vendorId', 'email name companyName')
      .populate('reviewedBy', 'email role name')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    next(err);
  }
}

/**
 * 🎯 Get vendor participation requests for a specific event
 */
export async function getVendorRequestsByEvent(req, res, next) {
  try {
    const { eventId } = req.params;

    const requests = await VendorParticipation.find({ eventId })
      .populate('vendorId', 'email name companyName')
      .populate('reviewedBy', 'email role name')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    next(err);
  }
}

/**
 * 🧍‍♀️ View all my vendor applications (Vendor only)
 */
export async function getMyVendorRequests(req, res, next) {
  try {
    console.log('🧾 Fetching vendor applications for user:', req.user);

    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'Unauthorized: Missing user info' });
    }

    const requests = await VendorParticipation.find({ vendorId: req.user.id })
      .populate('eventId', 'eventName eventType startTime endTime')
      .sort({ createdAt: -1 });

    console.log('✅ Found requests:', requests.length);

    res.json(requests);
  } catch (err) {
    console.error('💥 Error fetching vendor applications:', err);
    res.status(500).json({ message: err.message });
  }
}

/**
 * 🧮 Update vendor request status (Admin)
 */
export async function updateVendorRequestStatus(req, res, next) {
  try {
    const { requestId } = req.params;
    const { status, responseMessage } = req.body;

    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be pending, accepted, or rejected' });
    }

    const request = await VendorParticipation.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Vendor participation request not found' });
    }

    request.status = status;
    request.responseMessage = responseMessage || '';
    request.reviewedBy = req.user.id;
    request.reviewedAt = new Date();

    await request.save();

    const populated = await VendorParticipation.findById(requestId)
      .populate('eventId', 'eventName eventType location startTime endTime')
      .populate('vendorId', 'email name companyName')
      .populate('reviewedBy', 'email role name');

    res.json({
      message: `Vendor participation request ${status}.`,
      request: populated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Shortcuts for approve / reject (legacy compatibility)
 */
export async function approveVendorRequest(req, res, next) {
  req.body.status = 'accepted';
  return updateVendorRequestStatus(req, res, next);
}

export async function rejectVendorRequest(req, res, next) {
  req.body.status = 'rejected';
  return updateVendorRequestStatus(req, res, next);
}

