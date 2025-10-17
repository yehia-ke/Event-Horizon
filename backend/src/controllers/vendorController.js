import { Bazaar } from '../models/Event.js';
import { VendorParticipation } from '../models/VendorParticipation.js';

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
      companyName, 
      contactPerson,
      contactEmail, 
      contactPhone,
      businessDescription,
      boothSize,
      specialRequirements,
      requestMessage
    } = req.body;

    const event = await Bazaar.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const existing = await VendorParticipation.findOne({
      vendorId: req.user.id, // ✅ req.user.id from authenticateToken
      eventId,
    });
    if (existing) return res.status(400).json({ message: "Already applied" });

    const newApp = new VendorParticipation({
      vendorId: req.user.id,
      eventId,
      eventType: eventType || 'bazaar',
      companyName,
      contactPerson,
      contactEmail,
      contactPhone,
      businessDescription,
      boothSize,
      specialRequirements,
      requestMessage,
      status: "pending",
    });

    await newApp.save();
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
    const applications = await VendorParticipation.find({ vendorId })
      .populate("eventId", "eventName location startTime endTime")
      .lean();

    console.log("🧾 Raw applications:", applications);

    // ✅ Format response for frontend
    const formatted = applications.map((a) => ({
      _id: a._id,
      eventId: a.eventId?._id,
      bazaarName: a.eventId?.eventName || "Unnamed Event",
      location: a.eventId?.location || "Unknown Location",
      startDate: a.eventId?.startTime || null,
      endDate: a.eventId?.endTime || null,
      companyName: a.companyName,
      contactPerson: a.contactPerson,
      status: a.status,
      createdAt: a.createdAt,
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
    const accepted = await VendorParticipation.find({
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
    const applications = await VendorParticipation.find({ eventId: bazaarId })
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

    const updated = await VendorParticipation.findByIdAndUpdate(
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
