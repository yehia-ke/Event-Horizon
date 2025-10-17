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

    // ✅ Check duplicate applications for logged-in vendor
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
      vendorId: req.user?.id || null, // always store vendorId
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

export async function updateVendorRequestStatus(req, res, next) {
  try {
    const { requestId } = req.params;
    const { status } = req.body;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updated = await VendorParticipation.findByIdAndUpdate(
      requestId,
      { status },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'Application not found' });

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/**
 * 👥 Get all applicants for a specific Bazaar
 */
export async function getApplicantsForBazaar(req, res, next) {
  try {
    const { bazaarId } = req.params;

    // Fetch all vendor requests linked to this bazaar
    const applicants = await VendorParticipation.find({
      eventId: bazaarId,
      eventType: 'bazaar'
    })
      .populate('vendorId', 'name email companyName contactPerson')
      .populate('eventId', 'eventName location startTime endTime')
      .sort({ createdAt: -1 });

    res.json(applicants);
  } catch (err) {
    console.error('Error fetching applicants for bazaar:', err);
    res.status(500).json({ message: err.message });
  }
}
