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
      .populate('createdBy', 'email role')
      .populate({ path: 'votes.voter', select: 'email role' })
      .populate({ path: 'votes.vendorRequest', select: 'companyName' });

    // For each poll, compute vote counts per vendorRequest id
    const result = polls.map(p => {
      const obj = p.toObject();
      const counts = {};
      for (const v of obj.votes || []) {
        const vid = v.vendorRequest ? String(v.vendorRequest._id || v.vendorRequest) : null;
        if (!vid) continue;
        counts[vid] = (counts[vid] || 0) + 1;
      }
      obj.voteCounts = counts;
      // if user present, include their vote
      if (req.user && req.user.id) {
        const myVote = (obj.votes || []).find(v => String(v.voter._id || v.voter) === String(req.user.id));
        obj.myVote = myVote ? String(myVote.vendorRequest._id || myVote.vendorRequest) : null;
      }
      return obj;
    });

    res.json(result);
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
      .populate('createdBy', 'email role')
      .populate({ path: 'votes.voter', select: 'email role' })
      .populate({ path: 'votes.vendorRequest', select: 'companyName' });

    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    const obj = poll.toObject();
    const counts = {};
    for (const v of obj.votes || []) {
      const vid = v.vendorRequest ? String(v.vendorRequest._id || v.vendorRequest) : null;
      if (!vid) continue;
      counts[vid] = (counts[vid] || 0) + 1;
    }
    obj.voteCounts = counts;
    if (req.user && req.user.id) {
      const myVote = (obj.votes || []).find(v => String(v.voter._id || v.voter) === String(req.user.id));
      obj.myVote = myVote ? String(myVote.vendorRequest._id || myVote.vendorRequest) : null;
    }
    res.json(obj);
  } catch (err) {
    next(err);
  }
}

export async function voteOnPoll(req, res, next) {
  try {
    const { pollId } = req.params;
    const { vendorRequestId } = req.body;
    // vendorRequestId may be null to indicate an unvote; if undefined it's a bad request
    if (vendorRequestId === undefined) return res.status(400).json({ message: 'vendorRequestId is required (use null to unvote)' });

    // Only allow certain roles to vote
    const allowed = ['student', 'staff', 'ta', 'professor'];
    if (!req.user || !allowed.includes(req.user.role)) {
      return res.status(403).json({ message: 'Only students, staff, TAs and professors may vote' });
    }

    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    if (poll.status !== 'open') return res.status(400).json({ message: 'Poll is not open for voting' });

    // If vendorRequestId is null => unvote (remove existing vote if any)
    const existingIdx = (poll.votes || []).findIndex(v => String(v.voter) === String(req.user.id));
    if (vendorRequestId === null) {
      if (existingIdx >= 0) {
        poll.votes.splice(existingIdx, 1);
      } else {
        return res.status(200).json({ message: 'No existing vote to remove' });
      }
    } else {
      // Ensure vendorRequestId is part of poll.vendorRequests
      const hasVendor = (poll.vendorRequests || []).some(id => String(id) === String(vendorRequestId));
      if (!hasVendor) return res.status(400).json({ message: 'Vendor request not part of this poll' });

      if (existingIdx >= 0) {
        // update existing vote
        if (String(poll.votes[existingIdx].vendorRequest) === String(vendorRequestId)) {
          return res.status(200).json({ message: 'Vote already recorded for this vendor' });
        }
        poll.votes[existingIdx].vendorRequest = vendorRequestId;
      } else {
        poll.votes = poll.votes || [];
        poll.votes.push({ voter: req.user.id, vendorRequest: vendorRequestId });
      }
    }

    await poll.save();

    // return updated poll
    const updated = await Poll.findById(pollId)
      .populate({ path: 'vendorRequests', populate: { path: 'vendorId', select: 'companyName contactEmail contactPhone' } })
      .populate('eventId', 'eventName startTime endTime')
      .populate('createdBy', 'email role')
      .populate({ path: 'votes.voter', select: 'email role' })
      .populate({ path: 'votes.vendorRequest', select: 'companyName' });

    const obj = updated.toObject();
    const counts = {};
    for (const v of obj.votes || []) {
      const vid = v.vendorRequest ? String(v.vendorRequest._id || v.vendorRequest) : null;
      if (!vid) continue;
      counts[vid] = (counts[vid] || 0) + 1;
    }
    obj.voteCounts = counts;
    const myVote = (obj.votes || []).find(v => String(v.voter._id || v.voter) === String(req.user.id));
    obj.myVote = myVote ? String(myVote.vendorRequest._id || myVote.vendorRequest) : null;

    res.json({ message: 'Vote recorded', poll: obj });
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

// Close poll and accept winning vendor application
export async function resolvePoll(req, res, next) {
  try {
    const { pollId } = req.params;
    const { winningVendorRequestId, responseMessage } = req.body;

    if (!winningVendorRequestId) {
      return res.status(400).json({ message: 'winningVendorRequestId is required' });
    }

    const poll = await Poll.findById(pollId).populate('vendorRequests');
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    // Verify the winning request is part of this poll
    const isValidWinner = poll.vendorRequests.some(req => 
      String(req._id) === String(winningVendorRequestId)
    );
    
    if (!isValidWinner) {
      return res.status(400).json({ 
        message: 'Winning vendor request is not part of this poll' 
      });
    }

    // Update poll status to closed
    poll.status = 'closed';
    poll.resolvedAt = new Date();
    poll.winningVendorRequest = winningVendorRequestId;
    await poll.save();

    // Accept the winning vendor application
    const winningApp = await VendorApplicationRequest.findById(winningVendorRequestId);
    if (winningApp) {
      winningApp.status = 'accepted';
      winningApp.responseMessage = responseMessage || 'Selected through community voting poll';
      winningApp.reviewedBy = req.user?.id;
      winningApp.reviewedAt = new Date();
      await winningApp.save();
    }

    // Reject all other applications in this poll
    const losingRequestIds = poll.vendorRequests
      .map(req => req._id)
      .filter(id => String(id) !== String(winningVendorRequestId));

    await VendorApplicationRequest.updateMany(
      { _id: { $in: losingRequestIds } },
      { 
        status: 'rejected',
        responseMessage: responseMessage || 'Not selected in community voting poll',
        reviewedBy: req.user?.id,
        reviewedAt: new Date()
      }
    );

    console.log(`📊 Poll ${pollId} resolved: Winner ${winningVendorRequestId}, ${losingRequestIds.length} rejected`);

    res.json({ 
      message: 'Poll resolved successfully',
      winnerAccepted: 1,
      othersRejected: losingRequestIds.length,
      poll: poll
    });
  } catch (err) {
    next(err);
  }
}
