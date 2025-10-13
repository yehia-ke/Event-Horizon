import { Bazaar } from '../models/Bazaar.js';
import { VendorApplication } from '../models/VendorApplication.js';

export async function viewUpcomingBazaars(req, res) {
  const bazaars = await Bazaar.find({ startDate: { $gte: new Date() } });
  res.json(bazaars);
}

export async function applyToBazaar(req, res) {
  try {
    const { bazaarId, boothSize, attendees } = req.body;
    if (!bazaarId || !boothSize) return res.status(400).json({ message: 'Missing fields' });

    const application = new VendorApplication({
      vendor: req.user.id,
      bazaar: bazaarId,
      type: 'bazaar',
      boothSize,
      attendees
    });
    await application.save();
    res.status(201).json({ message: 'Application submitted', application });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function applyForBooth(req, res) {
  try {
    const { location, durationWeeks, boothSize, attendees } = req.body;
    const application = new VendorApplication({
      vendor: req.user.id,
      type: 'booth',
      location,
      durationWeeks,
      boothSize,
      attendees
    });
    await application.save();
    res.status(201).json({ message: 'Booth request submitted', application });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function viewMyApplications(req, res) {
  const applications = await VendorApplication.find({ vendor: req.user.id });
  res.json(applications);
}

export async function viewAcceptedApplications(req, res) {
  const applications = await VendorApplication.find({ vendor: req.user.id, status: 'accepted' });
  res.json(applications);
}
