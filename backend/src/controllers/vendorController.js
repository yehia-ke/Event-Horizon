import { Bazaar, Booth } from '../models/Event.js';
import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { User } from '../models/User.js';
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
      const existingBoothAtLocation = await VendorApplicationRequest.findOne({
        vendorId: req.user.id,
        eventType: 'booth',
        location: location,
        status: { $in: ['pending', 'accepted'] }
      });

      if (existingBoothAtLocation) {
        const statusLabel = existingBoothAtLocation.status === 'pending' ? 'pending application' : 'accepted application';
        return res.status(400).json({ 
          message: `You already have a ${statusLabel} for booth location ${location}` 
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
      businessDescription: vendor.businessDescription || '',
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
