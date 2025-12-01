import { Event, Bazaar, Booth } from '../models/Event.js';
import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { User } from '../models/User.js';
import { sendReceiptEmail, sendQrCodesEmail } from '../utils/mailer.js';
import crypto from 'crypto';
import { Notification } from '../models/Notification.js';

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

// 📦 1️⃣ View upcoming bazaars
export const viewUpcomingBazaars = async (req, res) => {
  try {
    const bazaars = await Bazaar.find({
      startTime: { $gte: new Date() },
    });
    res.json(bazaars);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 📝 2️⃣ Apply to a bazaar
export const applyToBazaar = async (req, res) => {
  try {
    const { 
      eventId, 
      eventType,
      boothSize,
      durationWeeks,
      location,
      specialRequirements,
      requestMessage,
      attendees
    } = req.body;

    let finalEventId = eventId;

    // For bazaar applications, validate event exists
    if (eventType === 'bazaar') {
      if (!eventId) {
        return res.status(400).json({ message: "EventId is required for bazaar applications" });
      }
      const event = await Bazaar.findById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });

      // Block duplicate applications by the same vendor to the same bazaar
      const existingBazaarApplication = await VendorApplicationRequest.findOne({
        vendorId: req.user.id,
        eventType: 'bazaar',
        eventId,
        status: { $in: ['pending', 'accepted'] }
      });

      if (existingBazaarApplication) {
        return res.status(400).json({
          message: 'You already have an application for this bazaar. Please cancel it before applying again.',
          applicationId: existingBazaarApplication._id
        });
      }
    }
    
    // For booth applications, create a booth event first
    if (eventType === 'booth') {
      if (!durationWeeks || durationWeeks < 1 || durationWeeks > 4) {
        return res.status(400).json({ message: "Duration must be between 1-4 weeks" });
      }
      if (!location) {
        return res.status(400).json({ message: "Location is required for booth applications" });
      }
      if (!boothSize || !['2x2', '4x4'].includes(boothSize)) {
        return res.status(400).json({ message: "Valid booth size is required (2x2 or 4x4)" });
      }

      // Check for existing booth at the same location
      // Only block creation if this vendor already has an ACCEPTED application for the same location.
      // Pending applications should not prevent creating a new application.
      const existingAccepted = await VendorApplicationRequest.findOne({
        vendorId: req.user.id,
        eventType: 'booth',
        location: location,
        status: 'accepted'
      });

      if (existingAccepted) {
        return res.status(400).json({ 
          message: `You already have an accepted application for booth location ${location}` 
        });
      }

      // Create booth event dynamically
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(startDate.getDate() + (durationWeeks * 7)); // Convert weeks to days

      const boothEvent = new Booth({
        eventType: 'booth',
        ownerId: req.user.id, // Vendor becomes the owner
        location: `Platform Booth ${location}`,
        eventName: `Platform Booth ${location} - ${durationWeeks} Week${durationWeeks > 1 ? 's' : ''}`,
        description: `Platform booth at location ${location} for ${durationWeeks} week${durationWeeks > 1 ? 's' : ''}. Size: ${boothSize}`,
        startTime: startDate,
        endTime: endDate,
        registrationDeadline: startDate, // Immediate registration
        status: 'pending', // Booth event starts as pending, will be approved when application is approved
        vendorParticipants: [req.user.id],
        size: boothSize
      });

      const savedBoothEvent = await boothEvent.save();
      finalEventId = savedBoothEvent._id;
      
      console.log(`🏠 Created booth event for location ${location}:`, savedBoothEvent._id);
    }

    // At this point, finalEventId is always required and available
    if (!finalEventId) {
      return res.status(400).json({ message: "EventId is required for all applications" });
    }

    // Fetch vendor details from User model to auto-populate fields
    const vendor = await User.findById(req.user.id);
    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    // Prepare application data - eventId is now always required
    const applicationData = {
      vendorId: req.user.id,
      eventId: finalEventId, // Always include eventId (either existing bazaar or newly created booth)
      eventType,
      specialRequirements,
      requestMessage,
      attendees,
      status: "pending",
      // Auto-populated vendor information
      companyName: vendor.companyName || '',
      contactPerson: vendor.firstName && vendor.lastName ? `${vendor.firstName} ${vendor.lastName}` : '',
      contactEmail: vendor.email || '',
      contactPhone: vendor.contactPhone || '',
      businessDescription: vendor.businessDescription || ''
    };

    // Add event-specific fields
    if (eventType === 'bazaar') {
      applicationData.boothSize = boothSize;
    } else if (eventType === 'booth') {
      applicationData.requestedSize = boothSize; // Use requestedSize for booth applications
      applicationData.durationWeeks = durationWeeks;
      applicationData.location = location;
    }

    const newApp = new VendorApplicationRequest(applicationData);

    await newApp.save();

    // Populate the vendor request with event details for notification
    const populatedRequest = await VendorApplicationRequest.findById(newApp._id)
      .populate('eventId', 'eventName eventType');

    // Create notifications for Admin and Events Office users
    await createVendorRequestNotification(populatedRequest, 'vendor_request_pending');

    res.status(201).json(newApp);
  } catch (error) {
    console.error("Error applying to bazaar:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const viewMyApplications = async (req, res) => {
  try {
    const vendorId = req.user.id;

    // ✅ Populate event (bazaar) info with correct field names
    const applications = await VendorApplicationRequest.find({ vendorId })
      .populate("eventId", "eventName location startTime endTime")
      .lean();

    console.log("🧾 Raw applications:", applications);

    // ✅ Format response for frontend
    const formatted = applications.map((a) => ({
      _id: a._id,
      eventId: a.eventId?._id,
      bazaarName: a.eventId?.eventName || (a.eventType === 'booth' ? 'Platform Booth' : "Unnamed Event"),
      location: a.eventType === 'booth' ? a.location : (a.eventId?.location || "Unknown Location"),
      startDate: a.eventId?.startTime || null,
      endDate: a.eventId?.endTime || null,
      eventType: a.eventType || 'bazaar',
      boothSize: a.boothSize,
      requestedSize: a.requestedSize,
      durationWeeks: a.durationWeeks, // Include booth duration
      boothLocation: a.location, // Include booth-specific location
      companyName: a.companyName,
      contactPerson: a.contactPerson,
      contactEmail: a.contactEmail,
      contactPhone: a.contactPhone,
      businessDescription: a.businessDescription,
      specialRequirements: a.specialRequirements,
      requestMessage: a.requestMessage,
      responseMessage: a.responseMessage,
      attendees: a.attendees,
      // Payment fields
      feeAmount: a.feeAmount,
      paymentDeadline: a.paymentDeadline,
      paymentStatus: a.paymentStatus,
      paymentReceipt: a.paymentReceipt,
      status: a.status,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      reviewedBy: a.reviewedBy,
      reviewedAt: a.reviewedAt,
    }));

    res.json(formatted);
  } catch (err) {
    console.error("💥 Error in viewMyApplications:", err);
    res.status(500).json({ message: err.message });
  }
};




// ✅ 4️⃣ View accepted applications
export const viewAcceptedApplications = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const accepted = await VendorApplicationRequest.find({
      vendorId,
      status: 'accepted',
    }).populate('bazaarId', 'eventName location startTime endTime');
    res.json(accepted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ 5️⃣ Get all vendor applications for a specific bazaar (for Events Office)
export const getApplicantsForBazaar = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const applications = await VendorApplicationRequest.find({ eventId: bazaarId })
      .populate('vendorId', 'name email') // optional, if you have vendor user data
      .populate('eventId', 'eventName location')
      .lean();

    res.json(applications);
  } catch (err) {
    console.error("💥 Error in getApplicantsForBazaar:", err);
    res.status(500).json({ message: err.message });
  }
};

// ✅ 6️⃣ Update application status (accept or reject)
export const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params; // application ID
    const { status } = req.body; // should be 'accepted' or 'rejected'

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const updated = await VendorApplicationRequest.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Application not found" });

    res.json(updated);
  } catch (err) {
    console.error("💥 Error in updateApplicationStatus:", err);
    res.status(500).json({ message: err.message });
  }
};

// ✅ 7️⃣ Upload attendee IDs for an application
export const uploadAttendeeIDs = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { attendeeIndex } = req.body; // Index of attendee (0-4)
    
    console.log('🔍 Upload ID request:', { 
      applicationId, 
      attendeeIndex, 
      userId: req.user.id,
      userRole: req.user.role 
    });
    
    // Find the application
    const application = await VendorApplicationRequest.findById(applicationId);
    
    if (!application) {
      console.log('❌ Application not found');
      return res.status(404).json({ message: "Application not found" });
    }

    console.log('📋 Application found:', { 
      _id: application._id,
      vendorId: application.vendorId, 
      vendorIdType: typeof application.vendorId,
      userId: req.user.id,
      userIdType: typeof req.user.id,
      match: application.vendorId?.toString() === req.user.id?.toString()
    });

    // Verify ownership - handle both populated and non-populated vendorId
    // Convert both to strings for comparison
    const applicationVendorId = application.vendorId ? application.vendorId.toString() : null;
    const userId = req.user.id ? req.user.id.toString() : null;
    
    if (!applicationVendorId) {
      console.log('⚠️ Application has no vendorId - allowing upload for any authenticated vendor');
      // If there's no vendorId, set it to the current user for future reference
      application.vendorId = req.user.id;
    } else if (applicationVendorId !== userId) {
      console.log('❌ Vendor ID mismatch:', { applicationVendorId, userId });
      return res.status(403).json({ message: "Not authorized to update this application" });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Validate attendee index
    if (attendeeIndex === undefined || attendeeIndex < 0 || attendeeIndex >= application.attendees.length) {
      return res.status(400).json({ message: "Invalid attendee index" });
    }

    // Update the attendee's ID document
    application.attendees[attendeeIndex].idDocument = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
      uploadedAt: new Date()
    };

    await application.save();

    res.json({ 
      message: "ID uploaded successfully", 
      application,
      uploadedFile: {
        filename: req.file.filename,
        originalName: req.file.originalname
      }
    });
  } catch (err) {
    console.error("💥 Error uploading attendee ID:", err);
    res.status(500).json({ message: err.message });
  }
};

// ✅ 8️⃣ Get attendee ID document
export const getAttendeeID = async (req, res) => {
  try {
    const { applicationId, attendeeIndex } = req.params;
    
    const application = await VendorApplicationRequest.findById(applicationId);
    
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Verify ownership or admin/events office access
    const isOwner = application.vendorId.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin' || req.user.role === 'events_office';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to view this document" });
    }

    const attendee = application.attendees[attendeeIndex];
    
    if (!attendee || !attendee.idDocument || !attendee.idDocument.path) {
      return res.status(404).json({ message: "ID document not found for this attendee" });
    }

    // Send file
    res.sendFile(attendee.idDocument.path);
  } catch (err) {
    console.error("💥 Error retrieving attendee ID:", err);
    res.status(500).json({ message: err.message });
  }
};

// ✅ 10️⃣ Vendor cancels their application (only if not paid)
export const cancelApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const application = await VendorApplicationRequest.findById(id).populate('eventId').populate('vendorId');
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // ownership check
    if (!application.vendorId || application.vendorId._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this application' });
    }

    // cannot cancel if already paid
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Cannot cancel an application that has been paid' });
    }

    // Remove vendor from event participants if they were added
    try {
      const event = application.eventId;
      const vendorId = application.vendorId._id;
      if (event) {
        if (event.eventType === 'bazaar' && Array.isArray(event.companies)) {
          event.companies = event.companies.filter(c => c.vendorParticipants.toString() !== vendorId.toString());
        } else if (event.eventType === 'booth' && Array.isArray(event.vendorParticipants)) {
          event.vendorParticipants = event.vendorParticipants.filter(v => v.toString() !== vendorId.toString());
        }
        await event.save();
      }
    } catch (e) {
      console.error('[cancel] failed to remove vendor from event participants:', e);
    }

    // Delete the application instead of marking as cancelled
    await application.deleteOne();

    res.json({ message: 'Application deleted successfully' });
  } catch (err) {
    console.error('💥 Error in cancelApplication:', err);
    res.status(500).json({ message: err.message });
  }
}

// ✅ 9️⃣ Vendor pays participation fee (mock gateway)
export const payApplicationFee = async (req, res) => {
  try {
    const { id } = req.params; // application id
    const { paymentMethod, paymentDetails } = req.body || {};

    const application = await VendorApplicationRequest.findById(id).populate('vendorId');
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Verify ownership
    if (!application.vendorId || application.vendorId._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to pay for this application' });
    }

    // If already paid -> allow resend of receipt
    if (application.paymentStatus === 'paid') {
      try {
        const vendorEmail = application.vendorId?.email || application.contactEmail;
        if (vendorEmail && application.paymentReceipt) {
          await sendReceiptEmail(vendorEmail, application.paymentReceipt);
        }
      } catch (err) {
        console.error('[payment] failed to re-send receipt email:', err);
      }
      return res.json({ message: 'Payment already recorded; receipt re-sent if email available', application });
    }

    // If fee not calculated yet (older requests), compute it now and set deadline/status
    if ((!application.feeAmount || !application.paymentDeadline) && application.status === 'accepted') {
      try {
        // compute fee similar to acceptance logic
        const event = await Event.findById(application.eventId);
        let fee = 0;
        if (event && event.eventType === 'booth') {
          const weeks = application.durationWeeks || 1;
          const size = application.requestedSize || '2x2';
          const sizeMultiplier = size === '4x4' ? 2 : 1;
          fee = 100 * weeks * sizeMultiplier;
        } else {
          const size = application.boothSize || '2x2';
          fee = size === '4x4' ? 350 : 200;
        }

        application.feeAmount = fee;
        application.paymentDeadline = application.paymentDeadline || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        application.paymentStatus = 'pending';
        await application.save();
      } catch (e) {
        console.error('[payment] fee backfill failed:', e);
      }
    }

    if (!application.feeAmount || application.paymentStatus !== 'pending') {
      console.log('[payment] cannot proceed: feeAmount=', application.feeAmount, 'paymentStatus=', application.paymentStatus, 'applicationStatus=', application.status);
      return res.status(400).json({ message: 'No pending payment for this application' });
    }

    // Mock payment processing: accept any paymentDetails and mark paid
    const transactionId = crypto.randomBytes(8).toString('hex');
    const paidAt = new Date();

    application.paymentReceipt = {
      amount: application.feeAmount,
      method: paymentMethod || 'mock',
      transactionId,
      paidAt
    };
    application.paymentStatus = 'paid';
    await application.save();

    // Send receipt email to vendor
    try {
      const vendorEmail = application.vendorId?.email || application.contactEmail;
      if (vendorEmail) {
        await sendReceiptEmail(vendorEmail, application.paymentReceipt);
        try {
          await sendQrCodesEmail(vendorEmail, application);
        } catch (e) {
          console.error('[payment] failed to send QR codes email after payment:', e);
        }
      }
    } catch (err) {
      console.error('[payment] failed to send receipt email:', err);
    }

    res.json({ message: 'Payment recorded', application });
  } catch (err) {
    console.error('💥 Error in payApplicationFee:', err);
    res.status(500).json({ message: err.message });
  }
};

