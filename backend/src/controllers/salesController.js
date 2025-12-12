import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Payment } from '../models/Payment.js';
import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';

/**
 * Get sales report with ACTUAL revenue from completed payments
 * Tracks:
 * - Student/staff payments for trips and workshops (from Payment model)
 * - Vendor participation fees for bazaars and booths (from VendorApplicationRequest)
 * 
 * Query parameters:
 * - eventType: Filter by event type (workshop, trip, bazaar, booth, conference)
 * - startDate: Filter events starting from this date
 * - endDate: Filter events ending before this date
 * - sortBy: Sort by revenue ('asc' for least to greatest, 'desc' for greatest to least)
 */
export async function getSalesReport(req, res) {
  try {
    const { eventType, startDate, endDate, sortBy } = req.query;

    // Build query filter
    const filter = {};
    
    // Filter by event type
    if (eventType && eventType !== 'all') {
      filter.eventType = eventType;
    }

    // Filter by date range
    if (startDate || endDate) {
      filter.startTime = {};
      if (startDate) {
        filter.startTime.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.startTime.$lte = new Date(endDate);
      }
    }

    // Fetch all events matching the filter
    const events = await Event.find(filter).lean();

    // Calculate ACTUAL revenue for each event from completed payments
    const salesData = await Promise.all(events.map(async (event) => {
      let revenue = 0;
      let paidCount = 0;
      let totalAttendeeCount = 0;

      // For trips, workshops, conferences, and AWG events: Get actual payments from Payment model
      if (event.eventType === 'trip' || event.eventType === 'workshop' || event.eventType === 'conference' || event.eventType === 'awg_event') {
        // Count total registered attendees (paid + unpaid)
        totalAttendeeCount = (event.participants || []).length;

        // Calculate ACTUAL revenue from completed payments only
        const completedPayments = await Payment.find({
          event: event._id,
          paymentStatus: 'completed'
        }).lean();

        paidCount = completedPayments.length;
        revenue = completedPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);

        // Alternative check: Count registrations with completed payment status
        const paidRegistrations = await EventRegistration.countDocuments({
          eventName: event.eventName,
          eventType: event.eventType,
          paymentStatus: 'completed'
        });

        // Use the higher count (in case of data inconsistencies)
        paidCount = Math.max(paidCount, paidRegistrations);
      }

      // For bazaars and booths: Get vendor participation fees
      if (event.eventType === 'bazaar' || event.eventType === 'booth') {
        // Count vendor participants
        const vendorCount = (event.companies || []).length + (event.vendorParticipants || []).length;
        totalAttendeeCount = vendorCount;

        // Calculate revenue from PAID vendor applications
        const paidVendorApplications = await VendorApplicationRequest.find({
          eventId: event._id,
          status: 'accepted',
          paymentStatus: 'paid'
        }).lean();

        paidCount = paidVendorApplications.length;
        revenue = paidVendorApplications.reduce((sum, app) => sum + (app.feeAmount || 0), 0);
      }

      return {
        eventId: event._id,
        eventName: event.eventName,
        eventType: event.eventType,
        location: event.location || 'N/A',
        startTime: event.startTime,
        endTime: event.endTime,
        status: event.status,
        price: event.price || 0,
        totalAttendeeCount,    // Total registered (paid + unpaid)
        paidCount,             // How many actually paid
        revenue                // Actual revenue from completed payments
      };
    }));

    // Sort by revenue if requested
    if (sortBy === 'asc') {
      salesData.sort((a, b) => a.revenue - b.revenue); // Least to greatest
    } else if (sortBy === 'desc') {
      salesData.sort((a, b) => b.revenue - a.revenue); // Greatest to least
    }

    // Calculate totals
    const totalRevenue = salesData.reduce((sum, item) => sum + item.revenue, 0);
    const totalPaidAttendees = salesData.reduce((sum, item) => sum + item.paidCount, 0);
    const totalRegisteredAttendees = salesData.reduce((sum, item) => sum + item.totalAttendeeCount, 0);

    res.json({
      success: true,
      summary: {
        totalEvents: salesData.length,
        totalRevenue,
        totalPaidAttendees,         // People who actually paid
        totalRegisteredAttendees,   // Total registrations (includes unpaid)
        averageRevenuePerEvent: salesData.length > 0 ? totalRevenue / salesData.length : 0
      },
      events: salesData
    });
  } catch (error) {
    console.error('Error generating sales report:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to generate sales report', 
      error: error.message 
    });
  }
}
