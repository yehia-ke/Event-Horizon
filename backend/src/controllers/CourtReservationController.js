import { Court } from '../models/Court.js';
import { CourtReservation } from '../models/CourtReservation.js';
import { User } from '../models/User.js';

// Create a reservation for a court slot
export async function reserveCourt(req, res, next) {
  try {
    const { courtId, slot } = req.body;
    if (!courtId || !slot) {
      return res.status(400).json({ message: 'courtId and slot are required' });
    }

    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const user = await User.findById(userId).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Validate role allowed to reserve
    const allowedRoles = ['student','staff','professor','ta'];
    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({ message: 'Role not allowed to reserve courts' });
    }

    const court = await Court.findById(courtId).lean();
    if (!court) return res.status(404).json({ message: 'Court not found' });

    const slotDate = new Date(slot);
    if (isNaN(slotDate.getTime())) {
      return res.status(400).json({ message: 'Invalid slot datetime' });
    }

    // Ensure slot exists in availableSlots for the court
    const slotExists = (court.availableSlots || []).some(s => new Date(s).getTime() === slotDate.getTime());
    if (!slotExists) {
      return res.status(400).json({ message: 'Slot not listed as available for this court' });
    }

    // Check duplicate reservation
    const existing = await CourtReservation.findOne({ court: court._id, slot: slotDate });
    if (existing) {
      return res.status(409).json({ message: 'Slot already reserved' });
    }

    const studentName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : undefined;
    const gucId = user.gucId || undefined;

    const reservation = await CourtReservation.create({
      court: court._id,
      user: user._id,
      slot: slotDate,
      studentName,
      gucId
    });

    // Remove slot using application-side filtering for reliability
    try {
      const freshCourt = await Court.findById(court._id).select('availableSlots');
      if (freshCourt && Array.isArray(freshCourt.availableSlots)) {
        const before = freshCourt.availableSlots.length;
        const filtered = freshCourt.availableSlots.filter(s => new Date(s).getTime() !== slotDate.getTime());
        await Court.updateOne({ _id: court._id }, { $set: { availableSlots: filtered } });
        const after = filtered.length;
        console.log('[reserveCourt] slots before:', before, 'after remove:', after);
      }
    } catch (e) {
      console.error('Failed filtering court availableSlots after reservation', e);
    }

    const updatedCourt = await Court.findById(court._id).select('availableSlots');
    res.status(201).json({ message: 'Reservation created', reservation, court: { _id: court._id, availableSlots: updatedCourt?.availableSlots || [] } });
  } catch (err) {
    next(err);
  }
}

// List reservations for a given date (YYYY-MM-DD) to disable reserved slots
export async function listReservations(req, res, next) {
  try {
    const { date } = req.query; // expected yyyy-mm-dd
    let query = {};
    if (date) {
      const dayStart = new Date(date + 'T00:00:00Z');
      const dayEnd = new Date(dayStart); dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
      query.slot = { $gte: dayStart, $lt: dayEnd };
    }
    const reservations = await CourtReservation.find(query)
      .populate('court','courtType')
      .populate('user','firstName lastName gucId role');
    res.json({ reservations });
  } catch (err) {
    next(err);
  }
}

// Cancel a reservation by court+slot or reservationId
export async function cancelReservation(req, res, next) {
  try {
    const { reservationId, courtId, slot } = req.body;
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    let reservation;
    if (reservationId) {
      reservation = await CourtReservation.findById(reservationId);
    } else if (courtId && slot) {
      const slotDate = new Date(slot);
      reservation = await CourtReservation.findOne({ court: courtId, slot: slotDate });
    } else {
      return res.status(400).json({ message: 'Provide reservationId or courtId+slot' });
    }

    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });

    // Allow owner or events_office/admin to cancel
    const requester = await User.findById(userId).lean();
    const isOwner = reservation.user.toString() === userId.toString();
    const allowed = requester && (requester.role === 'events_office' || requester.role === 'admin' || isOwner);
    if (!allowed) return res.status(403).json({ message: 'Not allowed to cancel this reservation' });

    await CourtReservation.findByIdAndDelete(reservation._id);

    // Add back slot (ensure no duplicates)
    try {
      const courtDoc = await Court.findById(reservation.court).select('availableSlots');
      const existing = (courtDoc?.availableSlots || []).map(s => new Date(s).getTime());
      const slotTs = new Date(reservation.slot).getTime();
      if (!existing.includes(slotTs)) {
        const nextSlots = [...(courtDoc?.availableSlots || []), new Date(reservation.slot)];
        nextSlots.sort((a,b) => new Date(a).getTime() - new Date(b).getTime());
        await Court.updateOne({ _id: reservation.court }, { $set: { availableSlots: nextSlots } });
      }
    } catch (e) {
      console.error('Failed to restore court availableSlots after cancellation', e);
    }
    const updatedCourt = await Court.findById(reservation.court).select('availableSlots');
    res.json({ message: 'Reservation cancelled', court: { _id: reservation.court, availableSlots: updatedCourt?.availableSlots || [] } });
  } catch (err) {
    next(err);
  }
}
