import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllEvents, getEventAttendeesCount, getRegisteredUsersForExport } from '../../api/events'
import ExcelJS from 'exceljs'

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
  const [exportingEventId, setExportingEventId] = useState<string | null>(null)
  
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

  async function exportToExcel(eventId: string, eventName: string, eventType: string) {
    // Don't allow export for conferences
    if (eventType === 'conference') {
      alert('Export is not available for conferences')
      return
    }

    try {
      setExportingEventId(eventId)
      const data = await getRegisteredUsersForExport(eventId)
      
      if (!data.users || data.users.length === 0) {
        alert('No registered users found for this event')
        return
      }

      // Create workbook and worksheet using ExcelJS
      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Attendees')

      // Add headers
      worksheet.columns = [
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Role', key: 'role', width: 15 },
        { header: 'GUC ID', key: 'gucId', width: 15 }
      ]

      // Add data rows
      data.users.forEach(user => {
        worksheet.addRow({
          name: user.name,
          email: user.email,
          role: user.role,
          gucId: user.gucId
        })
      })

      // Style the header row
      worksheet.getRow(1).font = { bold: true }
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      }

      // Generate filename
      const sanitizedEventName = eventName.replace(/[^a-z0-9]/gi, '_')
      const filename = `${sanitizedEventName}_Attendees.xlsx`

      // Download file
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export error:', err)
      alert('Failed to export attendees. Please try again.')
    } finally {
      setExportingEventId(null)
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
                    <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Export</th>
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
                      <td className="px-6 py-4 text-center">
                        {report.eventType === 'conference' ? (
                          <span className="text-gray-500 text-sm">N/A</span>
                        ) : (
                          <button
                            onClick={() => exportToExcel(report.eventId, report.eventName, report.eventType)}
                            disabled={exportingEventId === report.eventId}
                            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center gap-2 mx-auto"
                          >
                            {exportingEventId === report.eventId ? (
                              <>
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Exporting...
                              </>
                            ) : (
                              <>
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Export
                              </>
                            )}
                          </button>
                        )}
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
