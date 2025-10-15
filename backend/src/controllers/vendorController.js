import { Bazaar } from '../models/Bazaar.js';
import { VendorParticipation }  from '../models/VendorParticipation.js';

// 📦 1️⃣ View upcoming bazaars
export const viewUpcomingBazaars = async (req, res) => {
  try {
    const bazaars = await Bazaar.find({
      startDate: { $gte: new Date() },
    });
    res.json(bazaars);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 📝 2️⃣ Apply to a bazaar
export const applyToBazaar = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const { boothSize, attendees } = req.body;
    const vendorId = req.user.id;

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) return res.status(404).json({ message: 'Bazaar not found' });

    const existing = await VendorParticipation.findOne({ vendorId, bazaarId });
    if (existing)
      return res.status(400).json({ message: 'Already applied to this bazaar' });

    const application = new VendorParticipation({
      vendorId,
      bazaarId,
      boothSize,
      attendees,
      status: 'pending',
    });

    await application.save();
    res.status(201).json({ message: 'Application submitted', application });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// 🗂️ 3️⃣ View my applications
export const viewMyApplications = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const applications = await VendorParticipation.find({ vendorId })
      .populate('bazaarId', 'name location startDate endDate')
      .lean();

    const formatted = applications.map((a) => ({
      bazaarId: a.bazaarId?._id,
      bazaarName: a.bazaarId?.name,
      location: a.bazaarId?.location,
      startDate: a.bazaarId?.startDate,
      endDate: a.bazaarId?.endDate,
      status: a.status,
    }));

    res.json(formatted);
  } catch (err) {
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
    }).populate('bazaarId', 'name location startDate endDate');
    res.json(accepted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
