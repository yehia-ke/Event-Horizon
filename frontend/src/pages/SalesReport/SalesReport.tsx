import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSalesReport } from '../../api/sales'
import type { SalesReportEvent, SalesReportFilters } from '../../api/sales'

export default function SalesReport() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<SalesReportEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Summary stats
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [totalEvents, setTotalEvents] = useState(0)
  const [totalAttendees, setTotalAttendees] = useState(0)
  const [averageRevenue, setAverageRevenue] = useState(0)

  // Filter states
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all')
  const [startDateFilter, setStartDateFilter] = useState('')
  const [endDateFilter, setEndDateFilter] = useState('')
  const [sortBy, setSortBy] = useState<'asc' | 'desc' | ''>('')

  useEffect(() => {
    loadSalesReport()
  }, [])

  async function loadSalesReport(filters?: SalesReportFilters) {
    try {
      setLoading(true)
      setError(null)
      
      const data = await getSalesReport(filters)
      
      if (data.success) {
        setEvents(data.events)
        setTotalRevenue(data.summary.totalRevenue)
        setTotalEvents(data.summary.totalEvents)
        setTotalAttendees(data.summary.totalAttendees)
        setAverageRevenue(data.summary.averageRevenuePerEvent)
      } else {
        setError('Failed to load sales report')
      }
    } catch (err) {
      console.error('Error loading sales report:', err)
      setError('Failed to load sales report')
    } finally {
      setLoading(false)
    }
  }

  function handleApplyFilters() {
    const filters: SalesReportFilters = {
      eventType: eventTypeFilter,
      startDate: startDateFilter,
      endDate: endDateFilter,
      sortBy: sortBy || undefined
    }
    loadSalesReport(filters)
  }

  function handleClearFilters() {
    setEventTypeFilter('all')
    setStartDateFilter('')
    setEndDateFilter('')
    setSortBy('')
    loadSalesReport()
  }

  function handleSortChange(newSortBy: 'asc' | 'desc') {
    setSortBy(newSortBy)
    const filters: SalesReportFilters = {
      eventType: eventTypeFilter,
      startDate: startDateFilter,
      endDate: endDateFilter,
      sortBy: newSortBy
    }
    loadSalesReport(filters)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F0728] via-[#1a0b2e] to-[#16003B] py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Sales Report</h1>
          <button
            onClick={() => navigate(-1)}
            className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Back
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400">${totalRevenue.toFixed(2)}</div>
              <div className="text-gray-400 mt-1">Total Revenue</div>
            </div>
          </div>
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <div className="text-center">
              <div className="text-3xl font-bold text-[#a78bfa]">{totalEvents}</div>
              <div className="text-gray-400 mt-1">Total Events</div>
            </div>
          </div>
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400">{totalAttendees}</div>
              <div className="text-gray-400 mt-1">Total Attendees</div>
            </div>
          </div>
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400">${averageRevenue.toFixed(2)}</div>
              <div className="text-gray-400 mt-1">Average Revenue</div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-6">
          <h2 className="text-xl font-semibold text-[#a78bfa] mb-4">Filters & Sorting</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Event Type Filter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Event Type
              </label>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white focus:outline-none focus:border-[#a78bfa]"
              >
                <option value="all">All Types</option>
                <option value="workshop">Workshop</option>
                <option value="trip">Trip</option>
                <option value="conference">Conference</option>
                <option value="bazaar">Bazaar</option>
                <option value="booth">Booth</option>
              </select>
            </div>

            {/* Start Date Filter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Start Date (From)
              </label>
              <input
                type="date"
                value={startDateFilter}
                onChange={(e) => setStartDateFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white focus:outline-none focus:border-[#a78bfa]"
              />
            </div>

            {/* End Date Filter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                End Date (To)
              </label>
              <input
                type="date"
                value={endDateFilter}
                onChange={(e) => setEndDateFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white focus:outline-none focus:border-[#a78bfa]"
              />
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Sort by Revenue
              </label>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as 'asc' | 'desc')}
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white focus:outline-none focus:border-[#a78bfa]"
              >
                <option value="">No Sorting</option>
                <option value="asc">Least to Greatest</option>
                <option value="desc">Greatest to Least</option>
              </select>
            </div>
          </div>

          {/* Filter Buttons */}
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleApplyFilters}
              disabled={loading}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] disabled:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Apply Filters
            </button>
            <button
              onClick={handleClearFilters}
              disabled={loading}
              className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Sales Table */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl border border-[#271E37] overflow-hidden">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-400">Loading sales report...</div>
            ) : events.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                No events found matching your filters.
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-[#271E37]">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Event Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Location</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Date</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Status</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Price</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Attendees</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#271E37]">
                  {events.map((event) => (
                    <tr key={event.eventId} className="hover:bg-[#271E37] transition-colors">
                      <td className="px-6 py-4 text-white font-medium">{event.eventName}</td>
                      <td className="px-6 py-4 text-gray-300 capitalize">{event.eventType}</td>
                      <td className="px-6 py-4 text-gray-300">{event.location}</td>
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(event.startTime).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold
                          ${event.status === 'published' ? 'bg-green-900/50 text-green-300' :
                            event.status === 'approved' ? 'bg-blue-900/50 text-blue-300' :
                            event.status === 'pending' ? 'bg-yellow-900/50 text-yellow-300' :
                            'bg-red-900/50 text-red-300'}`}
                        >
                          {event.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-gray-300">
                        ${event.price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-300">
                        {event.attendeeCount}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-green-400 font-bold">
                          ${event.revenue.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#271E37]">
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-right text-sm font-bold text-[#a78bfa]">
                      Total Revenue:
                    </td>
                    <td className="px-6 py-4 text-right text-lg font-bold text-green-400">
                      ${totalRevenue.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </div>

        {/* Refresh Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={() => loadSalesReport()}
            disabled={loading}
            className="bg-[#a78bfa] hover:bg-[#8b5cf6] disabled:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>
    </div>
  )
}
