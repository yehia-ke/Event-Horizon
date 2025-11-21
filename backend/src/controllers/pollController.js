import { Poll } from '../models/Poll.js';
import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';

// Create a poll from vendor applications matching filters or auto-group
export async function createPollFromVendorApplications(req, res, next) {
  try {
    const { eventId, durationWeeks, location, title } = req.body;

    // If specific filters provided, create a single poll for matching vendor requests
    if (eventId || durationWeeks || location) {
      const query = { eventType: 'booth', status: 'pending' };
      if (eventId) query.eventId = eventId;
      if (durationWeeks) query.durationWeeks = durationWeeks;
      if (location) query.location = location;

      const requests = await VendorApplicationRequest.find(query);
      if (!requests || requests.length === 0) {
        return res.status(404).json({ message: 'No matching vendor applications found for poll creation' });
      }

      const pollTitle = title || `Vendor poll ${new Date().toISOString()}`;

      const poll = new Poll({
        title: pollTitle,
        eventId: eventId || null,
        durationWeeks: durationWeeks || null,
        location: location || null,
        vendorRequests: requests.map(r => r._id),
        createdBy: req.user && req.user.id ? req.user.id : undefined
      });

      await poll.save();

      return res.status(201).json({ message: 'Poll created', poll });
    }

    // If no filters provided: auto-group pending booth requests by event/duration/location
    const pending = await VendorApplicationRequest.find({ eventType: 'booth', status: 'pending' });

    // Group pending booth requests by location + duration (ignore per-vendor eventId)
    // so vendors requesting the same booth station (e.g., R1C1) during the same
    // duration are grouped into a single poll.
    const groups = new Map();
    for (const reqItem of pending) {
      const key = `${reqItem.location || 'noloc'}::${reqItem.durationWeeks || 'nodur'}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(reqItem);
    }

    const createdOrUpdated = [];
    for (const [key, items] of groups.entries()) {
      // Only create or update a poll if more than one vendor requested same slot
      if (items.length < 2) continue;

      const sample = items[0];
      const pollTitle = `Vendor poll for ${sample.location || 'platform'} - ${sample.durationWeeks || 'weeks'}`;

      // Try to find an existing open poll for the same location+duration
      const existing = await Poll.findOne({ location: sample.location || null, durationWeeks: sample.durationWeeks || null });

      if (existing) {
        // Merge vendor request ids (avoid duplicates)
        const existingIds = (existing.vendorRequests || []).map(id => id.toString());
        for (const i of items) {
          const sid = i._id.toString();
          if (!existingIds.includes(sid)) existing.vendorRequests.push(i._id);
        }
        // Update title/updatedBy if desired
        existing.title = pollTitle;
        existing.createdBy = req.user && req.user.id ? req.user.id : existing.createdBy;
        await existing.save();
        createdOrUpdated.push(existing);
      } else {
        const poll = new Poll({
          title: pollTitle,
          eventId: null,
          durationWeeks: sample.durationWeeks || null,
          location: sample.location || null,
          vendorRequests: items.map(i => i._id),
          createdBy: req.user && req.user.id ? req.user.id : undefined
        });

        await poll.save();
        createdOrUpdated.push(poll);
      }
    }

    if (createdOrUpdated.length === 0) {
      return res.status(200).json({ message: 'No groups with multiple vendor applications found; no polls created/updated' });
    }

    res.status(201).json({ message: 'Polls created/updated', polls: createdOrUpdated });
  } catch (err) {
    next(err);
  }
}

export async function listPolls(req, res, next) {
  try {
    const polls = await Poll.find()
      .populate({ path: 'vendorRequests', populate: { path: 'vendorId', select: 'companyName contactEmail contactPhone' } })
      .populate('eventId', 'eventName startTime endTime')
      .populate('createdBy', 'email role');

    res.json(polls);
  } catch (err) {
    next(err);
  }
}

export async function getPollById(req, res, next) {
  try {
    const { pollId } = req.params;
    const poll = await Poll.findById(pollId)
      .populate({ path: 'vendorRequests', populate: { path: 'vendorId', select: 'companyName contactEmail contactPhone' } })
      .populate('eventId', 'eventName startTime endTime')
      .populate('createdBy', 'email role');

    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    res.json(poll);
  } catch (err) {
    next(err);
  }
}

export async function deletePoll(req, res, next) {
  try {
    const { pollId } = req.params;
    const removed = await Poll.findByIdAndDelete(pollId);
    if (!removed) return res.status(404).json({ message: 'Poll not found' });
    res.json({ message: 'Poll deleted', poll: removed });
  } catch (err) {
    next(err);
  }
}
