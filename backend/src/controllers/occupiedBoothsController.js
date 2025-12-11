import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { Poll } from '../models/Poll.js';

// Get occupied booth/track locations across all events
export async function getOccupiedBooths(req, res, next) {
  try {
    // Accepted vendor applications for booth events
    const acceptedApps = await VendorApplicationRequest
      .find({ status: 'accepted', eventType: 'booth' })
      .select('location status eventId');

    // Open polls indicate contested locations that should be blocked
    const openPolls = await Poll
      .find({ status: 'open' })
      .select('location status eventId');

    const occupiedFromAccepted = acceptedApps
      .map(req => req.location)
      .filter(Boolean);

    const occupiedFromPolls = openPolls
      .map(p => p.location)
      .filter(Boolean);

    const occupiedSet = new Set([...occupiedFromAccepted, ...occupiedFromPolls]);

    res.json({
      occupiedLocations: Array.from(occupiedSet),
      totals: {
        accepted: occupiedFromAccepted.length,
        polls: occupiedFromPolls.length,
        unique: occupiedSet.size
      }
    });
  } catch (err) {
    next(err);
  }
}

// Get occupied locations for a specific event
export async function getOccupiedBoothsByEvent(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!eventId) {
      return res.status(400).json({ message: 'eventId is required' });
    }

    const acceptedApps = await VendorApplicationRequest
      .find({ status: 'accepted', eventType: 'booth', eventId })
      .select('location status eventId');

    const openPolls = await Poll
      .find({ status: 'open', eventId })
      .select('location status eventId');

    const occupiedFromAccepted = acceptedApps
      .map(req => req.location)
      .filter(Boolean);

    const occupiedFromPolls = openPolls
      .map(p => p.location)
      .filter(Boolean);

    const occupiedSet = new Set([...occupiedFromAccepted, ...occupiedFromPolls]);

    res.json({
      occupiedLocations: Array.from(occupiedSet),
      totals: {
        accepted: occupiedFromAccepted.length,
        polls: occupiedFromPolls.length,
        unique: occupiedSet.size
      },
      eventId
    });
  } catch (err) {
    next(err);
  }
}
