import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Event } from '../models/Event.js';
import { sendStatusEmail, sendReceiptEmail, sendQrCodesEmail } from '../utils/mailer.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

/**
 * VENDOR PARTICIPATION FEE PRICING STRUCTURE
 * ==========================================
 * 
 * BOOTH (Platform Booths):
 * - Base Rate: $100/week (2x2) or $200/week (4x4)
 * - Duration: 1-4 weeks
 * - Location Multipliers:
 *   • Main Entrance/Entrance: 1.5x (premium)
 *   • Main Hall/Central/Center: 1.3x (high traffic)
 *   • Food Court: 1.2x (good visibility)
 *   • Standard: 1.0x (base price)
 *   • Outdoor: 0.8x (lower price)
 *   • Basement: 0.7x (discounted)
 * - Formula: Base Rate × Weeks × Location Multiplier
 * - Examples:
 *   - 2x2, 2 weeks, Main Entrance: $100 × 2 × 1.5 = $300
 *   - 4x4, 3 weeks, Central: $200 × 3 × 1.3 = $780
 * 
 * BAZAAR (Event Bazaars):
 * - Base Price: $250 (2x2) or $400 (4x4)
 * - Location Multipliers:
 *   • Mall/Shopping Center: 1.5x (premium venue)
 *   • Downtown: 1.4x (high foot traffic)
 *   • Convention/Exhibition Hall: 1.3x (professional venue)
 *   • University/Campus: 1.2x (student traffic)
 *   • Community Center: 1.0x (standard)
 *   • Park: 0.9x (outdoor, weather dependent)
 *   • Outdoor: 0.8x (basic setup)
 * - Formula: Base Price × Location Multiplier
 * - Examples:
 *   - 2x2 at Mall: $250 × 1.5 = $375
 *   - 4x4 at University: $400 × 1.2 = $480
 * 
 * PAYMENT DEADLINE: 3 days after acceptance email
 */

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

    // For booth events: allow new applications even if others are pending,
    // but block if any application has already been accepted for this event.
    if (eventType === 'booth') {
      const accepted = await VendorApplicationRequest.findOne({ eventId, status: 'accepted' });
      if (accepted) {
        return res.status(400).json({ message: 'This booth has already been reserved by another vendor' });
      }
    }

    // Create vendor request
    const vendorRequestData = {
      eventId,
      eventType,
      boothSize,
      specialRequirements,
      attendees
    };

    // Attach vendorId automatically if the request is authenticated
    if (req.user && req.user.id) {
      vendorRequestData.vendorId = req.user.id;
      // Optionally populate vendor contact fields from `req.user` if available
      if (req.user.companyName) vendorRequestData.companyName = req.user.companyName;
      if (req.user.email) vendorRequestData.contactEmail = req.user.email;
      if (req.user.contactPhone) vendorRequestData.contactPhone = req.user.contactPhone;
    }

    const vendorRequest = new VendorApplicationRequest(vendorRequestData);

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

      // For rejected booth applications, update the booth event status to 'rejected'
      if (request.eventType === 'booth' && request.eventId) {
        const event = await Event.findById(request.eventId);
        if (event && event.eventType === 'booth') {
          event.status = 'rejected';
          await event.save();
          console.log(`[booth-rejection] Updated booth event ${event._id} status to rejected`);
        }
      }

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
        // Fee calculation rules:
        // - booth: based on duration (weeks), location, and size
        // - bazaar: based on location and booth size
        let fee = 0;
        
        if (event.eventType === 'booth') {
          const weeks = request.durationWeeks || 1;
          const size = request.requestedSize || '2x2';
          const location = (request.location || event.location || '').toLowerCase();
          
          // Base price per week based on booth size
          let baseWeeklyRate = size === '4x4' ? 200 : 100; // 4x4: $200/week, 2x2: $100/week
          
          // Location multipliers for booths (premium locations cost more)
          const locationMultipliers = {
            'main entrance': 1.5,
            'entrance': 1.5,
            'main hall': 1.3,
            'central': 1.3,
            'center': 1.3,
            'food court': 1.2,
            'outdoor': 0.8,
            'basement': 0.7,
            'default': 1.0
          };
          
          // Find matching location multiplier
          let locationMultiplier = locationMultipliers['default'];
          for (const [key, multiplier] of Object.entries(locationMultipliers)) {
            if (location.includes(key)) {
              locationMultiplier = multiplier;
              break;
            }
          }
          
          fee = baseWeeklyRate * weeks * locationMultiplier;
          console.log(`[payment] Booth fee calculation: $${baseWeeklyRate}/week × ${weeks} weeks × ${locationMultiplier} location = $${fee}`);
          
        } else if (event.eventType === 'bazaar') {
          const size = request.boothSize || '2x2';
          const location = (event.location || '').toLowerCase();
          
          // Base price based on booth size
          let basePrice = size === '4x4' ? 400 : 250; // 4x4: $400, 2x2: $250
          
          // Location multipliers for bazaars (venue quality affects price)
          const locationMultipliers = {
            'mall': 1.5,
            'shopping center': 1.5,
            'downtown': 1.4,
            'university': 1.2,
            'campus': 1.2,
            'convention center': 1.3,
            'exhibition hall': 1.3,
            'park': 0.9,
            'outdoor': 0.8,
            'community center': 1.0,
            'default': 1.0
          };
          
          // Find matching location multiplier
          let locationMultiplier = locationMultipliers['default'];
          for (const [key, multiplier] of Object.entries(locationMultipliers)) {
            if (location.includes(key)) {
              locationMultiplier = multiplier;
              break;
            }
          }
          
          fee = basePrice * locationMultiplier;
          console.log(`[payment] Bazaar fee calculation: $${basePrice} base × ${locationMultiplier} location = $${fee}`);
        }

        // Set payment fields on request object (will be saved below)
        request.feeAmount = Math.round(fee * 100) / 100; // Round to 2 decimal places
        request.paymentDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
        request.paymentStatus = 'pending';
        
        console.log(`[payment] Application ${request._id}: Fee=$${request.feeAmount}, Deadline=${request.paymentDeadline.toISOString()}`);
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
        
        // Update booth status to 'published' when accepted
        event.status = 'published';
      }
      
      await event.save();
    }

    // PENDING: For booth applications set back to pending, update event status
    if (status === 'pending' && request.eventType === 'booth' && request.eventId) {
      const event = await Event.findById(request.eventId);
      if (event && event.eventType === 'booth') {
        event.status = 'pending';
        await event.save();
        console.log(`[booth-pending] Updated booth event ${event._id} status back to pending`);
      }
    }

    // Update request status and save (includes feeAmount if status=accepted)
    request.status = status;
    request.responseMessage = responseMessage || '';
    request.reviewedBy = req.user.id;
    request.reviewedAt = new Date();
    
    await request.save();
    
    console.log(`[vendor-status] Application ${request._id} saved with status=${request.status}, feeAmount=${request.feeAmount || 'N/A'}, paymentStatus=${request.paymentStatus || 'N/A'}`);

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

    // Create in-app notification for the vendor
    try {
      const { Notification } = await import('../models/Notification.js');
      const noteType = status === 'accepted' ? 'vendor_request_approved' : (status === 'rejected' ? 'vendor_request_rejected' : 'vendor_request_pending');
      const message = status === 'accepted'
        ? `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' has been accepted.`
        : status === 'rejected'
          ? `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' has been rejected.`
          : `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' is pending.`;

      await Notification.create({
        user: populatedRequest.vendorId?._id,
        event: populatedRequest.eventId?._id,
        vendorRequest: populatedRequest._id,
        eventName: populatedRequest.eventId?.eventName,
        eventType: populatedRequest.eventId?.eventType,
        eventStartTime: populatedRequest.eventId?.startTime,
        type: noteType,
        message,
        title: 'Vendor Application Update',
        relatedId: populatedRequest._id,
        relatedModel: 'VendorApplicationRequest'
      });
    } catch (err) {
      console.error('[vendor-notify] failed to create in-app notification:', err);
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