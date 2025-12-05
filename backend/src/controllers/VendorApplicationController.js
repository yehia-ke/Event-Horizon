import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Event } from '../models/Event.js';
import { sendStatusEmail, sendVendorStatusEmail, sendReceiptEmail, sendQrCodesEmail } from '../utils/mailer.js';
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
    });

    // Create notification message based on type
    let message = '';
    let emailSubject = '';
    let emailText = '';
    let emailHtml = '';
    
    const companyName = vendorRequest.companyName || vendorRequest.contactPerson || 'Unknown Vendor';
    const eventName = vendorRequest.eventId?.eventName || 'Event';
    
    switch (type) {
      case 'vendor_request_pending':
        message = `New vendor participation request from ${companyName} for ${eventName}`;
        emailSubject = `🔔 New Vendor Application - ${companyName}`;
        emailText = `New vendor application received\n\nVendor: ${companyName}\nEvent: ${eventName}\nType: ${vendorRequest.eventType}\nContact: ${vendorRequest.contactEmail || 'N/A'}\n${vendorRequest.requestMessage ? `Message: ${vendorRequest.requestMessage}\n` : ''}\nStatus: Pending Review\n\nPlease review and approve/reject this application.`;
        
        emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #0ea5e9; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
              <h2 style="margin: 0;">🔔 New Vendor Application</h2>
            </div>
            <div style="background-color: white; padding: 25px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
              <p style="font-size: 16px; margin-bottom: 20px;">A new vendor application has been submitted and requires review:</p>
              <div style="background-color: #f0f9ff; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0ea5e9;">
                <p style="margin: 5px 0;"><strong>Vendor:</strong> ${companyName}</p>
                <p style="margin: 5px 0;"><strong>Event:</strong> ${eventName}</p>
                <p style="margin: 5px 0;"><strong>Type:</strong> ${vendorRequest.eventType}</p>
                <p style="margin: 5px 0;"><strong>Contact:</strong> ${vendorRequest.contactEmail || 'N/A'}</p>
                ${vendorRequest.requestMessage ? `<p style="margin: 5px 0;"><strong>Message:</strong> ${vendorRequest.requestMessage}</p>` : ''}
                <p style="margin: 5px 0;"><strong>Status:</strong> <span style="color: #f59e0b; font-weight: bold;">Pending Review</span></p>
              </div>
              <div style="text-align: center; margin: 25px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/admin/vendor-requests" 
                   style="background-color: #a78bfa; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">Review Application</a>
              </div>
              <p style="color: #666; font-size: 14px;">Please review and approve or reject this application promptly.</p>
              <p style="color: #666; font-size: 14px; margin-bottom: 0;">Event Horizon Admin System</p>
            </div>
          </div>
        `;
        break;
      case 'vendor_request_approved':
        message = `Vendor request from ${companyName} has been approved`;
        emailSubject = `✅ Vendor Application Approved - ${companyName}`;
        break;
      case 'vendor_request_rejected':
        message = `Vendor request from ${companyName} has been rejected`;
        emailSubject = `❌ Vendor Application Rejected - ${companyName}`;
        break;
      default:
        message = `Vendor request update from ${companyName}`;
        emailSubject = `📋 Vendor Application Update - ${companyName}`;
    }

    // Create in-app notifications for each admin/events office user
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
      console.log(`✅ Created ${notifications.length} vendor request notifications for ${type}`);
    }

    // Send email notifications for new applications
    if (type === 'vendor_request_pending' && emailSubject) {
      for (const user of adminAndEventsOfficeUsers) {
        if (user.email) {
          try {
            await sendStatusEmail(user.email, emailSubject, emailText, emailHtml);
            console.log(`✅ Sent new application email to ${user.email}`);
          } catch (emailError) {
            console.error(`❌ Failed to send application email to ${user.email}:`, emailError);
          }
        }
      }
      console.log(`📧 Sent ${adminAndEventsOfficeUsers.filter(u => u.email).length} new application emails`);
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

      // Send enhanced notification email to vendor
      try {
        const vendorEmail = populatedRequest.vendorId?.email || populatedRequest.contactEmail;
        if (vendorEmail) {
          await sendVendorStatusEmail(vendorEmail, 'rejected', {
            contactPerson: populatedRequest.contactPerson,
            eventName: populatedRequest.eventId?.eventName,
            eventType: populatedRequest.eventId?.eventType,
            responseMessage: populatedRequest.responseMessage
          });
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

    // Send enhanced notification email for accepted/pending
    try {
      const vendorEmail = populatedRequest.vendorId?.email || populatedRequest.contactEmail;
      if (vendorEmail && (status === 'accepted' || status === 'pending')) {
        await sendVendorStatusEmail(vendorEmail, status, {
          contactPerson: populatedRequest.contactPerson,
          eventName: populatedRequest.eventId?.eventName,
          eventType: populatedRequest.eventId?.eventType,
          responseMessage: populatedRequest.responseMessage,
          feeAmount: populatedRequest.feeAmount,
          paymentDeadline: populatedRequest.paymentDeadline
        });
      } else if (!vendorEmail) {
        console.log('[vendor-notify] no vendor email to notify for request', populatedRequest._id);
      }
    } catch (err) {
      console.error('[vendor-notify] failed to send status email:', err);
    }

    // Send email notifications to admin and events office
    try {
      const { User } = await import('../models/User.js');
      const adminUsers = await User.find({ role: { $in: ['admin', 'events_office'] } });
      const reviewerName = populatedRequest.reviewedBy?.adminName || populatedRequest.reviewedBy?.email || 'Staff';
      const companyName = populatedRequest.companyName || populatedRequest.contactPerson || 'Unknown Vendor';
      const eventName = populatedRequest.eventId?.eventName || 'Event';

      if (adminUsers.length > 0) {
        let adminSubject, adminHtml, adminText;
        
        if (status === 'accepted') {
          adminSubject = `✅ Vendor Application Approved - ${companyName}`;
          adminText = `Vendor application approved by ${reviewerName}\n\nVendor: ${companyName}\nEvent: ${eventName}\nType: ${populatedRequest.eventId?.eventType}\n${populatedRequest.feeAmount ? `Fee: $${populatedRequest.feeAmount}\n` : ''}${populatedRequest.responseMessage ? `Message: ${populatedRequest.responseMessage}\n` : ''}\nReviewed by: ${reviewerName}`;
          
          adminHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background-color: #059669; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                <h2 style="margin: 0;">✅ Vendor Application Approved</h2>
              </div>
              <div style="background-color: white; padding: 25px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
                <p style="font-size: 16px; margin-bottom: 20px;">A vendor application has been approved by <strong>${reviewerName}</strong>:</p>
                <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
                  <p style="margin: 5px 0;"><strong>Vendor:</strong> ${companyName}</p>
                  <p style="margin: 5px 0;"><strong>Event:</strong> ${eventName}</p>
                  <p style="margin: 5px 0;"><strong>Type:</strong> ${populatedRequest.eventId?.eventType || 'N/A'}</p>
                  ${populatedRequest.feeAmount ? `<p style="margin: 5px 0;"><strong>Fee:</strong> $${populatedRequest.feeAmount}</p>` : ''}
                  ${populatedRequest.responseMessage ? `<p style="margin: 5px 0;"><strong>Message:</strong> ${populatedRequest.responseMessage}</p>` : ''}
                  <p style="margin: 5px 0;"><strong>Reviewed by:</strong> ${reviewerName}</p>
                </div>
                <p style="color: #666; font-size: 14px;">Event Horizon Admin System</p>
              </div>
            </div>
          `;
        } else if (status === 'rejected') {
          adminSubject = `❌ Vendor Application Rejected - ${companyName}`;
          adminText = `Vendor application rejected by ${reviewerName}\n\nVendor: ${companyName}\nEvent: ${eventName}\nType: ${populatedRequest.eventId?.eventType}\n${populatedRequest.responseMessage ? `Reason: ${populatedRequest.responseMessage}\n` : ''}\nReviewed by: ${reviewerName}`;
          
          adminHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background-color: #dc2626; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                <h2 style="margin: 0;">❌ Vendor Application Rejected</h2>
              </div>
              <div style="background-color: white; padding: 25px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
                <p style="font-size: 16px; margin-bottom: 20px;">A vendor application has been rejected by <strong>${reviewerName}</strong>:</p>
                <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
                  <p style="margin: 5px 0;"><strong>Vendor:</strong> ${companyName}</p>
                  <p style="margin: 5px 0;"><strong>Event:</strong> ${eventName}</p>
                  <p style="margin: 5px 0;"><strong>Type:</strong> ${populatedRequest.eventId?.eventType || 'N/A'}</p>
                  ${populatedRequest.responseMessage ? `<p style="margin: 5px 0;"><strong>Reason:</strong> ${populatedRequest.responseMessage}</p>` : ''}
                  <p style="margin: 5px 0;"><strong>Reviewed by:</strong> ${reviewerName}</p>
                </div>
                <p style="color: #666; font-size: 14px;">Event Horizon Admin System</p>
              </div>
            </div>
          `;
        } else {
          adminSubject = `📋 Vendor Application Status Update - ${companyName}`;
          adminText = `Vendor application status updated by ${reviewerName}\n\nVendor: ${companyName}\nEvent: ${eventName}\nType: ${populatedRequest.eventId?.eventType}\nStatus: ${status}\n${populatedRequest.responseMessage ? `Message: ${populatedRequest.responseMessage}\n` : ''}\nReviewed by: ${reviewerName}`;
          
          adminHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background-color: #f59e0b; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                <h2 style="margin: 0;">📋 Vendor Application Update</h2>
              </div>
              <div style="background-color: white; padding: 25px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
                <p style="font-size: 16px; margin-bottom: 20px;">A vendor application status has been updated by <strong>${reviewerName}</strong>:</p>
                <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
                  <p style="margin: 5px 0;"><strong>Vendor:</strong> ${companyName}</p>
                  <p style="margin: 5px 0;"><strong>Event:</strong> ${eventName}</p>
                  <p style="margin: 5px 0;"><strong>Type:</strong> ${populatedRequest.eventId?.eventType || 'N/A'}</p>
                  <p style="margin: 5px 0;"><strong>Status:</strong> ${status}</p>
                  ${populatedRequest.responseMessage ? `<p style="margin: 5px 0;"><strong>Message:</strong> ${populatedRequest.responseMessage}</p>` : ''}
                  <p style="margin: 5px 0;"><strong>Reviewed by:</strong> ${reviewerName}</p>
                </div>
                <p style="color: #666; font-size: 14px;">Event Horizon Admin System</p>
              </div>
            </div>
          `;
        }

        // Send emails to all admin and events office users
        for (const adminUser of adminUsers) {
          if (adminUser.email) {
            try {
              await sendStatusEmail(adminUser.email, adminSubject, adminText, adminHtml);
              console.log(`✅ Sent admin notification email to ${adminUser.email}`);
            } catch (emailError) {
              console.error(`❌ Failed to send admin email to ${adminUser.email}:`, emailError);
            }
          }
        }
        
        console.log(`📧 Sent ${adminUsers.length} admin/events office emails for ${status} status`);
      }
    } catch (err) {
      console.error('[admin-notify] failed to send admin notification emails:', err);
    }

    // Create in-app notifications for vendor, admin, and events office
    try {
      const { Notification } = await import('../models/Notification.js');
      const { User } = await import('../models/User.js');
      
      // Notification for vendor
      const vendorNoteType = status === 'accepted' ? 'vendor_request_approved' : (status === 'rejected' ? 'vendor_request_rejected' : 'vendor_request_pending');
      const vendorMessage = status === 'accepted'
        ? `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' has been accepted. ${populatedRequest.feeAmount ? `Payment required: $${populatedRequest.feeAmount}` : 'Check your email for next steps.'}`
        : status === 'rejected'
          ? `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' has been rejected. ${populatedRequest.responseMessage ? `Reason: ${populatedRequest.responseMessage}` : 'Check your email for details.'}`
          : `Your vendor application for '${populatedRequest.eventId?.eventName || 'the event'}' is pending review.`;

      // Create notification for vendor
      if (populatedRequest.vendorId?._id) {
        await Notification.create({
          user: populatedRequest.vendorId._id,
          event: populatedRequest.eventId?._id,
          vendorRequest: populatedRequest._id,
          eventName: populatedRequest.eventId?.eventName,
          eventType: populatedRequest.eventId?.eventType,
          eventStartTime: populatedRequest.eventId?.startTime,
          type: vendorNoteType,
          message: vendorMessage,
          title: 'Vendor Application Update',
          relatedId: populatedRequest._id,
          relatedModel: 'VendorApplicationRequest'
        });
        console.log(`✅ Created vendor notification for ${populatedRequest.vendorId._id}`);
      }

      // Notifications for admin and events office
      const adminUsers = await User.find({ role: { $in: ['admin', 'events_office'] } });
      const reviewerName = populatedRequest.reviewedBy?.adminName || populatedRequest.reviewedBy?.email || 'Staff';
      
      const adminNoteType = status === 'accepted' ? 'vendor_request_approved' : (status === 'rejected' ? 'vendor_request_rejected' : 'vendor_request_pending');
      const adminMessage = status === 'accepted'
        ? `Vendor application from ${populatedRequest.companyName || populatedRequest.contactPerson || 'Unknown'} for '${populatedRequest.eventId?.eventName || 'the event'}' has been approved by ${reviewerName}. ${populatedRequest.feeAmount ? `Fee: $${populatedRequest.feeAmount}` : ''}`
        : status === 'rejected'
          ? `Vendor application from ${populatedRequest.companyName || populatedRequest.contactPerson || 'Unknown'} for '${populatedRequest.eventId?.eventName || 'the event'}' has been rejected by ${reviewerName}.`
          : `Vendor application from ${populatedRequest.companyName || populatedRequest.contactPerson || 'Unknown'} for '${populatedRequest.eventId?.eventName || 'the event'}' has been set to pending by ${reviewerName}.`;

      // Create notifications for all admin and events office users
      const adminNotifications = await Promise.all(
        adminUsers.map(adminUser => {
          return Notification.create({
            user: adminUser._id,
            event: populatedRequest.eventId?._id,
            vendorRequest: populatedRequest._id,
            eventName: populatedRequest.eventId?.eventName,
            eventType: populatedRequest.eventId?.eventType,
            eventStartTime: populatedRequest.eventId?.startTime,
            type: adminNoteType,
            message: adminMessage,
            title: 'Vendor Application Status Updated',
            relatedId: populatedRequest._id,
            relatedModel: 'VendorApplicationRequest',
            metadata: {
              reviewedBy: reviewerName,
              companyName: populatedRequest.companyName,
              status: status,
              feeAmount: populatedRequest.feeAmount
            }
          });
        })
      );
      
      console.log(`✅ Created ${adminNotifications.length} admin/events office notifications for status change`);
    } catch (err) {
      console.error('[vendor-notify] failed to create in-app notifications:', err);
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