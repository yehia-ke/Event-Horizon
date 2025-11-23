import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';

/**
 * Get sales report with revenue from all events
 * Supports filtering by event type and date range
 * Supports sorting by revenue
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

    // Calculate revenue for each event
    const salesData = await Promise.all(events.map(async (event) => {
      let revenue = 0;
      let attendeeCount = 0;

      // Calculate revenue based on event type
      if (event.eventType === 'trip' && event.price) {
        // For trips, revenue = price * number of participants
        const participants = event.participants || [];
        attendeeCount = participants.length;
        revenue = event.price * attendeeCount;
      } else if (event.eventType === 'workshop' || event.eventType === 'conference') {
        // For workshops and conferences, check registrations or participants
        const participants = event.participants || [];
        attendeeCount = participants.length;
        // Workshops and conferences might be free, but we track attendees
        revenue = 0; // Set to 0 unless there's a price field
      } else if (event.eventType === 'bazaar' || event.eventType === 'booth') {
        // For bazaars and booths, we might calculate based on vendor participation
        // For now, we'll set revenue to 0 as there's no price model defined
        revenue = 0;
        attendeeCount = 0;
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
        attendeeCount,
        revenue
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
    const totalAttendees = salesData.reduce((sum, item) => sum + item.attendeeCount, 0);

    res.json({
      success: true,
      summary: {
        totalEvents: salesData.length,
        totalRevenue,
        totalAttendees,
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
