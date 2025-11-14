import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllEvents, getEventAttendeesCount } from '../../api/events'

interface EventReport {
  eventId: string
  eventName: string
  eventType: string
  location: string
  startTime: string
  endTime: string
  registrationCount: number
  participantsCount: number
  uniqueAttendees: number
}

export default function EventAttendeesReport() {
  const navigate = useNavigate()
  const [reports, setReports] = useState<EventReport[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Filter states
  const [nameFilter, setNameFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [startDateFilter, setStartDateFilter] = useState('')
  const [endDateFilter, setEndDateFilter] = useState('')

  useEffect(() => {
    loadEventsAndReports()
  }, [])

  async function loadEventsAndReports() {
    try {
      setLoading(true)
      setError(null)
      const eventsData = await getAllEvents()
      
      // Fetch reports for all events
      const reportsPromises = eventsData.map(async (event) => {
        try {
          const report = await getEventAttendeesCount(event._id)
          return {
            ...report,
            location: event.location || 'N/A',
            startTime: event.startTime,
            endTime: event.endTime
          } as EventReport
        } catch (err) {
          console.error(`Failed to fetch report for event ${event._id}`, err)
          return null
        }
      })
      
      const reportsData = await Promise.all(reportsPromises)
      setReports(reportsData.filter((r): r is EventReport => r !== null))
    } catch (err) {
      console.error(err)
      setError('Failed to load events and reports')
    } finally {
      setLoading(false)
    }
  }

  // Filter reports based on user input
  const filteredReports = reports.filter((report) => {
    // Name filter
    if (nameFilter && !report.eventName.toLowerCase().includes(nameFilter.toLowerCase())) {
      return false
    }
    
    // Type filter
    if (typeFilter !== 'all' && report.eventType !== typeFilter) {
      return false
    }
    
    // Date range filter
    if (startDateFilter) {
      const eventStart = new Date(report.startTime)
      const filterStart = new Date(startDateFilter)
      if (eventStart < filterStart) return false
    }
    
    if (endDateFilter) {
      const eventEnd = new Date(report.endTime)
      const filterEnd = new Date(endDateFilter)
      if (eventEnd > filterEnd) return false
    }
    
    return true
  })

  // Calculate totals
  const totalUniqueAttendees = filteredReports.reduce((sum, r) => sum + r.uniqueAttendees, 0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Event Attendees Report</h1>
          <button
            onClick={() => navigate('/events-office')}
            className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-6">
          <h2 className="text-xl font-semibold text-[#a78bfa] mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Name Filter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Event Name
              </label>
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Search by name..."
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#a78bfa]"
              />
            </div>

            {/* Type Filter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Event Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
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
                Start Date From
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
                Start Date To
              </label>
              <input
                type="date"
                value={endDateFilter}
                onChange={(e) => setEndDateFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#271E37] border border-gray-600 rounded-lg text-white focus:outline-none focus:border-[#a78bfa]"
              />
            </div>
          </div>

          {/* Reset Filters Button */}
          {(nameFilter || typeFilter !== 'all' || startDateFilter || endDateFilter) && (
            <button
              onClick={() => {
                setNameFilter('')
                setTypeFilter('all')
                setStartDateFilter('')
                setEndDateFilter('')
              }}
              className="mt-4 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Summary Stats */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-[#a78bfa]">{filteredReports.length}</div>
              <div className="text-gray-400 mt-1">Total Events</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#a78bfa]">{totalUniqueAttendees}</div>
              <div className="text-gray-400 mt-1">Total Unique Attendees</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#a78bfa]">
                {filteredReports.length > 0 ? Math.round(totalUniqueAttendees / filteredReports.length) : 0}
              </div>
              <div className="text-gray-400 mt-1">Average Attendees per Event</div>
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl border border-[#271E37] overflow-hidden">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-400">Loading reports...</div>
            ) : filteredReports.length === 0 ? (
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
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Start Date</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Registrations</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Participants</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Unique Attendees</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#271E37]">
                  {filteredReports.map((report) => (
                    <tr key={report.eventId} className="hover:bg-[#271E37] transition-colors">
                      <td className="px-6 py-4 text-white font-medium">{report.eventName}</td>
                      <td className="px-6 py-4 text-gray-300 capitalize">{report.eventType}</td>
                      <td className="px-6 py-4 text-gray-300">{report.location}</td>
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(report.startTime).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-300">{report.registrationCount}</td>
                      <td className="px-6 py-4 text-center text-gray-300">{report.participantsCount}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-[#7c3aed] text-white">
                          {report.uniqueAttendees}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Refresh Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={loadEventsAndReports}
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
