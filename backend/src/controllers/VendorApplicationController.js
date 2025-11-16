import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Event } from '../models/Event.js';
import { sendStatusEmail } from '../utils/mailer.js';
import { sendReceiptEmail, sendQrCodesEmail } from '../utils/mailer.js';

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

      // Send notification email to vendor
      try {
        const vendorEmail = populatedRequest.vendorId?.email || populatedRequest.contactEmail;
        if (vendorEmail) {
          const subj = `Your vendor application has been rejected`;
          const body = `Hello ${populatedRequest.contactPerson || ''},\n\nYour application for ${populatedRequest.eventId?.eventName || 'the event'} has been rejected.\n\nResponse: ${populatedRequest.responseMessage || 'No message provided.'}\n\nIf you have questions, please contact the events office.`;
          await sendStatusEmail(vendorEmail, subj, body);
        } else {
          console.log('[vendor-notify] no vendor email to notify for rejected request', populatedRequest._id);
        }
      } catch (err) {
        console.error('[vendor-notify] failed to send rejection email:', err);
      }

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

      // Calculate participation fee and set payment deadline (3 days from now)
      try {
        // Basic fee calculation rules:
        // - booth: based on duration (weeks) and location/size -> simple example: base 100 per week * size multiplier
        // - bazaar: based on booth size and event-specific pricing -> simple example: 200 for 2x2, 350 for 4x4
        let fee = 0;
        if (event.eventType === 'booth') {
          const weeks = request.durationWeeks || 1;
          const size = request.requestedSize || '2x2';
          const sizeMultiplier = size === '4x4' ? 2 : 1;
          fee = 100 * weeks * sizeMultiplier; // example pricing
        } else if (event.eventType === 'bazaar') {
          const size = request.boothSize || '2x2';
          fee = size === '4x4' ? 350 : 200; // example bazaar pricing
        }

        request.feeAmount = fee;
        request.paymentDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days
        request.paymentStatus = 'pending';
      } catch (e) {
        console.error('[payment] fee calculation failed:', e);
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

    // Send notification email for accepted/pending
    try {
      const vendorEmail = populatedRequest.vendorId?.email || populatedRequest.contactEmail;
      if (vendorEmail && (status === 'accepted' || status === 'pending')) {
        if (status === 'accepted') {
          // Ensure paymentDeadline is an actual date string in the populated request
          const deadline = populatedRequest.paymentDeadline ? new Date(populatedRequest.paymentDeadline) : null;
          const subj = `Your vendor application has been accepted, payment due`;
          const body = `Hello ${populatedRequest.contactPerson || ''},\n\nCongratulations; your application for ${populatedRequest.eventId?.eventName || 'the event'} has been accepted.\n\nParticipation fee: ${populatedRequest.feeAmount || 'TBD'}\nPayment deadline: ${deadline ? deadline.toUTCString() : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toUTCString()}\n\nPlease pay the fee within 3 days to confirm your participation. You will receive QR codes for your attendees after payment is completed.\n\nRegards,\nEvents Office`;
          await sendStatusEmail(vendorEmail, subj, body);
        } else {
          const subj = `Your vendor application status updated`;
          const body = `Hello ${populatedRequest.contactPerson || ''},\n\nYour application for ${populatedRequest.eventId?.eventName || 'the event'} has been set to '${status}'.\n\nResponse: ${populatedRequest.responseMessage || 'No message provided.'}\n\nRegards,\nEvents Office`;
          await sendStatusEmail(vendorEmail, subj, body);
        }
      } else if (!vendorEmail) {
        console.log('[vendor-notify] no vendor email to notify for request', populatedRequest._id);
      }
    } catch (err) {
      console.error('[vendor-notify] failed to send status email:', err);
    }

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