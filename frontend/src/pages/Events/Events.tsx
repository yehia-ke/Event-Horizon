import { useNavigate } from 'react-router-dom'
import Button from '@mui/material/Button'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import GridViewIcon from '@mui/icons-material/GridView'
import ViewListIcon from '@mui/icons-material/ViewList'
import { useTheme } from '@mui/material/styles'
import { useEffect, useState } from 'react'
import type { Event } from '../../api/events'
import { getAllEvents, archiveEvent, getEventAttendeesCount, getRegisteredUsersForExport } from '../../api/events'
import EventCard from '../../components/EventCard/EventCard'
import DashboardLayout from '../Student/components/DashboardLayout'
import PageContainer from '../EventsOffice/components/PageContainer'
import { getSalesReport, type SalesReportEvent } from '../../api/sales'
import ExcelJS from 'exceljs'

// Type for user objects that might be in ownerId
interface UserReference {
  _id?: string
  adminName?: string
  eventName?: string
  companyName?: string
  firstName?: string
  lastName?: string
  name?: string
  email?: string
}

export default function Events() {
  const theme = useTheme()
  const navigate = useNavigate()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [professorFilter, setProfessorFilter] = useState('')
  const [filterEventType, setFilterEventType] = useState<'' | 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'>('')
  const [locationFilter, setLocationFilter] = useState('')
  const [startDateFilter, setStartDateFilter] = useState('') // YYYY-MM-DD
  const [endDateFilter, setEndDateFilter] = useState('') // YYYY-MM-DD
  const [sortBy, setSortBy] = useState<'date:asc' | 'date:desc' | ''>('')
  const [showUpcomingOnly, setShowUpcomingOnly] = useState(false)
  const [showOnlyMine, setShowOnlyMine] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [view, setView] = useState<'grid'|'list'>('grid')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const useServerFilters = search.trim().length > 0 || professorFilter.trim().length > 0 || filterEventType !== '' || locationFilter.trim().length > 0 || startDateFilter !== '' || endDateFilter !== '' || sortBy !== ''

  // Events Office Reports State
  const [showReports, setShowReports] = useState(false)
  const [reportView, setReportView] = useState<'sales' | 'attendees'>('sales')
  const [salesData, setSalesData] = useState<SalesReportEvent[]>([])
  const [salesSummary, setSalesSummary] = useState({ totalRevenue: 0, totalPaidAttendees: 0, totalRegisteredAttendees: 0 })
  const [exportingEventId, setExportingEventId] = useState<string | null>(null)

  // Get current user info from JWT
  function getCurrentUserInfo() {
    const token = localStorage.getItem('token')
    if (!token) return null
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return {
        id: payload.id || payload._id || null,
        userType: payload.role || payload.userType || null // Use 'role' from JWT
      }
    } catch {
      return null
    }
  }

  const currentUserInfo = getCurrentUserInfo()
  const currentUserType = currentUserInfo?.userType

  // Get dashboard path based on user type
  function getDashboardPath(userType: string | null): string {
    switch (userType) {
      case 'student': return '/student'
      case 'staff': return '/staff'
      case 'professor': return '/professor'
      case 'ta': return '/ta'
      case 'events_office': return '/events-office'
      case 'admin': return '/admin'
      case 'vendor': return '/vendor'
      default: return '/dashboard'
    }
  }

  const dashboardPath = getDashboardPath(currentUserType)

  // Fetch events from MongoDB
  const fetchEventsFromDB = async (opts?: { q?: string; professorName?: string; eventType?: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'; location?: string; startDate?: string; endDate?: string; sortBy?: 'date:asc' | 'date:desc'; archived?: boolean }) => {
    try {
      setLoading(true)
      // Only include 'archived' filter if explicitly toggled
      const apiParams = { ...opts };
      if (showArchived) {
        apiParams.archived = true;
      } else if (showArchived === false && opts?.archived !== true) {
        // Do not set archived at all, so backend returns all (archived missing or false)
        delete apiParams.archived;
      }
      const fetchedEvents = await getAllEvents(apiParams);
      // Sort events by start time, upcoming first
      fetchedEvents.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      setEvents(fetchedEvents)
      setError(null)
    } catch (err) {
      setError('Failed to load events. Please try again later.')
      console.error('Error fetching events:', err)
    } finally {
      setLoading(false)
    }
  }

  // Load sales report for Events Office
  const loadSalesReport = async () => {
    try {
      const data = await getSalesReport({
        eventType: filterEventType || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        sortBy: sortBy === 'date:asc' ? 'asc' : sortBy === 'date:desc' ? 'desc' : undefined
      })
      if (data.success) {
        setSalesData(data.events)
        setSalesSummary({
          totalRevenue: data.summary.totalRevenue,
          totalPaidAttendees: data.summary.totalPaidAttendees || 0,
          totalRegisteredAttendees: data.summary.totalRegisteredAttendees || data.summary.totalAttendees || 0
        })
      }
    } catch (err) {
      console.error('Error loading sales report:', err)
    }
  }

  // Export attendees to Excel
  const exportAttendees = async (eventId: string, eventName: string) => {
    try {
      setExportingEventId(eventId)
      const response = await getRegisteredUsersForExport(eventId)
      
      // Handle response that might be wrapped in an object
      const users = Array.isArray(response) ? response : response?.users || response?.data || []
      
      if (!users || users.length === 0) {
        alert('No attendees found for this event')
        return
      }

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Attendees')

      worksheet.columns = [
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Email', key: 'email', width: 35 },
        { header: 'Student/Staff ID', key: 'studentOrStaffId', width: 20 },
        { header: 'Registration Date', key: 'registrationDate', width: 20 },
        { header: 'Payment Status', key: 'paymentStatus', width: 18 },
        { header: 'Payment Method', key: 'paymentMethod', width: 18 },
        { header: 'Amount Paid', key: 'amount', width: 15 }
      ]

      users.forEach((user: any) => {
        worksheet.addRow({
          name: user.name,
          email: user.email,
          studentOrStaffId: user.studentOrStaffId,
          registrationDate: user.registrationDate ? new Date(user.registrationDate).toLocaleDateString() : 'N/A',
          paymentStatus: user.paymentStatus || 'not_required',
          paymentMethod: user.paymentMethod || 'none',
          amount: user.amount ? `$${user.amount.toFixed(2)}` : '$0.00'
        })
      })

      worksheet.getRow(1).font = { bold: true }
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
      }

      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${eventName.replace(/[^a-z0-9]/gi, '_')}_attendees.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export error:', err)
      alert('Failed to export attendees')
    } finally {
      setExportingEventId(null)
    }
  }

  // Load sales report when switching to reports view
  useEffect(() => {
    if (showReports && (currentUserType === 'events_office' || currentUserType === 'admin')) {
      loadSalesReport()
    }
  }, [showReports, filterEventType, startDateFilter, endDateFilter, sortBy])

  useEffect(() => {
    // Validate date range before fetching
    if (startDateFilter && endDateFilter) {
      const s = new Date(startDateFilter)
      const e = new Date(endDateFilter)
      if (e < s) {
        setDateError('End date must be the same as or after the start date')
        return
      }
    }
    setDateError(null)

    fetchEventsFromDB(useServerFilters ? {
      q: search.trim() || undefined,
      professorName: professorFilter.trim() || undefined,
      eventType: (filterEventType || undefined) as any,
      location: locationFilter.trim() || undefined,
      startDate: startDateFilter || undefined,
      endDate: endDateFilter || undefined,
      sortBy: sortBy || undefined
    } : undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger])

  // Debounced re-fetch when search changes
  useEffect(() => {
    const t = setTimeout(() => {
      // Validate date range before fetching
      if (startDateFilter && endDateFilter) {
        const s = new Date(startDateFilter)
        const e = new Date(endDateFilter)
        if (e < s) {
          setDateError('End date must be the same as or after the start date')
          return
        }
      }
      setDateError(null)

      fetchEventsFromDB(useServerFilters ? {
        q: search.trim() || undefined,
        professorName: professorFilter.trim() || undefined,
        eventType: (filterEventType || undefined) as any,
        location: locationFilter.trim() || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        sortBy: sortBy || undefined
      } : undefined)
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, professorFilter, filterEventType, locationFilter, startDateFilter, endDateFilter, sortBy])

  function getCurrentUserId() {
    const token = localStorage.getItem('token')
    if (!token) return null
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.id || payload._id || null
    } catch {
      return null
    }
  }
  const currentUserId = getCurrentUserId()

  // Helper to get display name for any user type
  function getDisplayName(user: unknown): string {
    if (!user || typeof user !== 'object') return ''
    const userObj = user as UserReference
    if (userObj.adminName) return userObj.adminName
    if (userObj.eventName) return userObj.eventName
    if (userObj.companyName) return userObj.companyName
    if (userObj.firstName && userObj.lastName) return `${userObj.firstName} ${userObj.lastName}`
    return userObj.name || userObj.email || 'Unknown'
  }

  // Update local events state when EventCard modifies participants
  const updateEventParticipants = (eventId: string, userId: string, isRegistering: boolean) => {
    setEvents(prevEvents => 
      prevEvents.map(event => {
        if (event._id === eventId && 'participants' in event) {
          const currentParticipants = Array.isArray(event.participants) 
            ? [...event.participants] 
            : []
          
          if (isRegistering) {
            // Add user to participants if not already there
            if (!currentParticipants.some((id) => 
              typeof id === 'string' ? id === userId : (id as { _id?: string })?._id === userId
            )) {
              currentParticipants.push(userId)
            }
            return {
              ...event,
              participants: currentParticipants
            } as Event
          } else {
            // Remove user from participants
            return {
              ...event,
              participants: currentParticipants.filter((id) => 
                typeof id === 'string' ? id !== userId : (id as { _id?: string })?._id !== userId
              )
            } as Event
          }
        }
        return event
      })
    )
  }

  // Refresh function to force re-fetch from MongoDB
  const refreshEvents = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  // ALWAYS use the current events state for filtering
  const filteredEvents = events.filter(event => {
    const eventName = event.eventName?.toLowerCase() || ''
    const eventType = event.eventType?.toLowerCase() || ''
    let organizerName = ''
    if (typeof event.ownerId === 'object' && event.ownerId !== null) {
      organizerName = getDisplayName(event.ownerId).toLowerCase()
    }
    const q = search.toLowerCase()
    // If server already filtered by q/eventType, don't re-filter by text here to avoid hiding server matches
    const matchesSearch = useServerFilters ? true : (eventName.includes(q) || eventType.includes(q) || organizerName.includes(q))
    if (!matchesSearch) return false

    // When searching/filtering, optionally show only upcoming
    if (useServerFilters && showUpcomingOnly) {
      if (new Date(event.startTime) <= new Date()) return false
    }

    // Respect per-event exclusion lists so certain user roles don't see the event
    const excludedList = 'excludedUserTypes' in event && Array.isArray((event as any).excludedUserTypes) ? (event as any).excludedUserTypes as string[] : []
    if (currentUserType && excludedList.length > 0 && excludedList.includes(currentUserType)) return false
    
    // Check if user is owner or participant of this workshop (for professors)
    const ownerIdString = typeof event.ownerId === 'string' 
      ? event.ownerId 
      : (event.ownerId as { _id?: string })?._id
    const isOwner = currentUserId && ownerIdString === currentUserId
    
    // Check if professor is participating in this workshop
    const professorParticipants = 'professorParticipants' in event && Array.isArray(event.professorParticipants) 
      ? event.professorParticipants 
      : []
    const isProfessorParticipant = currentUserType === 'professor' && currentUserId && professorParticipants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )
    
    // STATUS FILTER: Only show published/approved events to regular users
    // Exceptions: Events Office, Admin, and Professors (for their own/participating workshops)
    const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
    const isProfessorOwnerOrParticipant = currentUserType === 'professor' && (isOwner || isProfessorParticipant)
    
    if (!isAdminOrEventsOffice && !isProfessorOwnerOrParticipant) {
      // Regular users (students, staff, TAs, vendors) can only see published events
      // For workshops, also allow 'approved' status (but typically should be published)
      if (event.eventType === 'workshop') {
        const workshopStatus = 'status' in event ? (event as { status?: string }).status : undefined
        if (workshopStatus !== 'published' && workshopStatus !== 'approved') {
          return false
        }
      }
      // For other event types (trips, bazaars, etc.), check if they have a status field
      // If no status field, assume it's visible (backwards compatibility)
      const eventStatus = 'status' in event ? (event as { status?: string }).status : undefined
      if (eventStatus && eventStatus !== 'published' && eventStatus !== 'approved') {
        return false
      }
    }
    
    if (!showOnlyMine) return true
    
    // Use CURRENT participants data (local state)
    const participants = 'participants' in event && Array.isArray(event.participants) 
      ? event.participants 
      : []
    const isRegisteredParticipant = currentUserId && participants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )
    
    // For professors, also check if they're in professorParticipants (workshops they're teaching/participating in)
    if (currentUserType === 'professor' && event.eventType === 'workshop') {
      return isRegisteredParticipant || isProfessorParticipant
    }
    
    return isRegisteredParticipant
  })

  const upcomingEvents = filteredEvents.filter(event => new Date(event.startTime) > new Date())
  const pastEvents = filteredEvents.filter(event => new Date(event.startTime) <= new Date())

  // For professors: separate out workshops they created
  const myCreatedWorkshops = currentUserType === 'professor' 
    ? events.filter(event => {
        const ownerIdString = typeof event.ownerId === 'string' 
          ? event.ownerId 
          : (event.ownerId as { _id?: string })?._id
        return event.eventType === 'workshop' && ownerIdString === currentUserId
      })
    : []

  const upcomingCreatedWorkshops = myCreatedWorkshops.filter(event => new Date(event.startTime) > new Date())
  const pastCreatedWorkshops = myCreatedWorkshops.filter(event => new Date(event.startTime) <= new Date())

  // If inside Events Office role (nested route /events-office/events), render within existing dashboard chrome
  if (currentUserType === 'events_office') {
    return (
      <PageContainer
        title="Events"
        breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Events' }]}
        subtitle="Browse and manage all campus events"
        actions={
          <Button size="small" variant="contained" onClick={() => navigate('/events-office')}>Dashboard</Button>
        }
      >
        {/* Reports Toggle */}
        {(currentUserType === 'events_office' || currentUserType === 'admin') && (
          <div className="bg-[#1a1629] rounded-xl p-4 mb-6 border border-[#271E37]">
            <div className="flex gap-2">
              <button
                onClick={() => setShowReports(false)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  !showReports
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                📋 Events List
              </button>
              <button
                onClick={() => {setShowReports(true); setReportView('sales')}}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  showReports && reportView === 'sales'
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                💰 Sales Report
              </button>
              <button
                onClick={() => {setShowReports(true); setReportView('attendees')}}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  showReports && reportView === 'attendees'
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                👥 Attendees Report
              </button>
            </div>
          </div>
        )}
        {/* Existing content reused below (filters, lists) */}
        {/* Sales Summary */}
        {showReports && reportView === 'sales' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-green-400 mt-1">${salesSummary.totalRevenue.toFixed(2)}</p>
            </div>
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Paid Attendees</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">{salesSummary.totalPaidAttendees}</p>
            </div>
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Total Registered</p>
              <p className="text-2xl font-bold text-purple-400 mt-1">{salesSummary.totalRegisteredAttendees}</p>
            </div>
          </div>
        )}
        <div className="mb-8 flex items-center gap-3 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by event name, type, or organizer..."
            className="w-full sm:w-96 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />
          <input
            type="text"
            value={professorFilter}
            onChange={e => setProfessorFilter(e.target.value)}
            placeholder="Professor name (workshops & conferences)"
            className="w-full sm:w-80 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />
          <input
            type="text"
            value={locationFilter}
            onChange={e => setLocationFilter(e.target.value)}
            placeholder="Location"
            className="w-full sm:w-64 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />
          <input type="date" value={startDateFilter} onChange={e => setStartDateFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]" title="Start date" />
          <input type="date" value={endDateFilter} onChange={e => setEndDateFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]" title="End date" />
          {dateError && (<div className="w-full sm:w-auto text-sm text-red-400 mt-2">{dateError}</div>)}
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]">
            <option value="">Default sort</option>
            <option value="date:asc">Date ↑ (earliest first)</option>
            <option value="date:desc">Date ↓ (latest first)</option>
          </select>
          <select value={filterEventType} onChange={e => setFilterEventType(e.target.value as any)} className="px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]">
            <option value="">All types</option>
            <option value="workshop">Workshop</option>
            <option value="trip">Trip</option>
            <option value="bazaar">Bazaar</option>
            <option value="booth">Booth</option>
            <option value="conference">Conference</option>
          </select>
          {useServerFilters && (
            <button onClick={() => setShowUpcomingOnly(v => !v)} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 border ${showUpcomingOnly ? 'bg-[#a78bfa] text-white border-[#a78bfa]' : 'bg-[#1a1629] text-[#a78bfa] border-[#a78bfa]'}`}>{showUpcomingOnly ? 'Showing Upcoming Only' : 'Show Upcoming Only'}</button>
          )}
          <button onClick={refreshEvents} className="px-4 py-2 rounded-lg font-medium bg-[#1a1629] text-[#a78bfa] border border-[#a78bfa] hover:bg-[#a78bfa] hover:text-white transition-all duration-200 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Refresh Events
          </button>
          <ToggleButtonGroup value={view} exclusive onChange={(e, v) => { if (v) setView(v) }} size="small" aria-label="view" className="ml-auto">
            <ToggleButton value="grid" aria-label="grid view"><GridViewIcon fontSize="small" /></ToggleButton>
            <ToggleButton value="list" aria-label="list view"><ViewListIcon fontSize="small" /></ToggleButton>
          </ToggleButtonGroup>
          <button onClick={() => navigate('/my-conferences')} className="px-4 py-2 rounded-lg font-medium bg-[#7c3aed] text-white hover:bg-[#6d28d9] transition-colors duration-200">My Conferences</button>
        </div>
        {loading && (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#a78bfa]"></div>
            <p className="text-gray-400 mt-4 text-lg">Loading events...</p>
          </div>
        )}
        {!loading && error && (
          <div className="bg-red-900/20 border border-red-500 rounded-xl p-6 text-red-200 flex items-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>{error}
          </div>
        )}
        {!loading && !error && (
          (showReports && (currentUserType === 'events_office' || currentUserType === 'admin')) ? (
            <div className="bg-[#1a1629] rounded-xl border border-[#271E37] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#271E37]">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Event Name</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Type</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Date</th>
                      {reportView === 'sales' ? (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Price</th>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Paid</th>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Revenue</th>
                        </>
                      ) : (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Registered</th>
                          <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Actions</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#271E37]">
                    {reportView === 'sales' ? (
                      salesData.map((sale) => (
                        <tr key={sale.eventId} className="hover:bg-[#271E37] transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-white font-medium">{sale.eventName}</p>
                              <p className="text-sm text-gray-400">{sale.location || 'N/A'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">{sale.eventType}</span>
                          </td>
                          <td className="px-6 py-4 text-gray-300">{new Date(sale.startTime).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-right text-gray-300">${sale.price.toFixed(2)}</td>
                          <td className="px-6 py-4 text-right text-gray-300">{sale.paidCount}</td>
                          <td className="px-6 py-4 text-right font-semibold text-green-400">${sale.revenue.toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      events.map((event) => (
                        <tr key={event._id} className="hover:bg-[#271E37] transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-white font-medium">{event.eventName}</p>
                              <p className="text-sm text-gray-400">{event.location || 'N/A'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">{event.eventType}</span>
                          </td>
                          <td className="px-6 py-4 text-gray-300">{new Date(event.startTime).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-right text-gray-300">{(event.participants?.length || 0)}</td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => exportAttendees(event._id, event.eventName)}
                              disabled={exportingEventId === event._id}
                              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-1 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {exportingEventId === event._id ? 'Exporting...' : '📥 Export'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {((reportView === 'sales' && salesData.length === 0) || (reportView === 'attendees' && events.length === 0)) && (
                <div className="text-center py-12">
                  <p className="text-gray-400">No data available</p>
                </div>
              )}
            </div>
          ) : (
            <>
              {useServerFilters ? (
                <section className="mb-12">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-8 w-1 bg-blue-500 rounded-full"></div>
                    <h2 className="text-2xl font-semibold text-[#a78bfa]">Search Results</h2>
                    <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">{filteredEvents.length}</span>
                  </div>
                  {filteredEvents.length === 0 ? (
                    <div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]"><p className="text-gray-400 text-lg">No events match your search.</p><p className="text-gray-500 mt-2">Try a different keyword or clear filters.</p></div>
                  ) : (
                    <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                      {filteredEvents.map(event => (
                        <EventCard key={event._id} event={event} onParticipantsUpdate={updateEventParticipants} onEventUpdate={refreshEvents} onFavoriteToggle={refreshEvents} view={view} />
                      ))}
                    </div>
                  )}
                </section>
              ) : (
                <>
                  <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6"><div className="h-8 w-1 bg-green-500 rounded-full"></div><h2 className="text-2xl font-semibold text-[#a78bfa]">Upcoming Events</h2><span className="px-2.5 py-1 bg-green-500/20 text-green-300 rounded-full text-sm">{upcomingEvents.length}</span></div>
                    {upcomingEvents.length === 0 ? (<div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]"><p className="text-gray-400 text-lg">No upcoming events scheduled.</p><p className="text-gray-500 mt-2">Check back later for new events!</p></div>) : (
                      <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>{upcomingEvents.map(event => (<EventCard key={event._id} event={event} onParticipantsUpdate={updateEventParticipants} onEventUpdate={refreshEvents} onFavoriteToggle={refreshEvents} view={view} />))}</div>
                    )}
                  </section>
                  <section>
                    <div className="flex items-center gap-3 mb-6"><div className="h-8 w-1 bg-gray-500 rounded-full"></div><h2 className="text-2xl font-semibold text-[#a78bfa]">Past Events</h2><span className="px-2.5 py-1 bg-gray-500/20 text-gray-300 rounded-full text-sm">{pastEvents.length}</span></div>
                    {pastEvents.length === 0 ? (<div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]"><p className="text-gray-400 text-lg">No past events to show.</p><p className="text-gray-500 mt-2">Events will appear here after they end.</p></div>) : (<div className="space-y-6">{pastEvents.map(event => (<EventCard key={event._id} event={event} onParticipantsUpdate={updateEventParticipants} onEventUpdate={refreshEvents} onFavoriteToggle={refreshEvents} view={view} />))}</div>)}
                  </section>
                </>
              )}
            </>
          )
        )}
      </PageContainer>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2" style={{ color: theme.palette.primary.main }}>Events</h1>
            <p className="text-gray-400">Discover and join upcoming events at your university</p>
          </div>
          <Button
            onClick={() => navigate(dashboardPath)}
            variant="contained"
            color="primary"
            size="large"
            className="flex items-center gap-2"
          >
            <svg 
              className="w-5 h-5 transform transition-transform group-hover:-translate-x-1" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </Button>
        </div>

        {/* Admin & Events Office Reports Toggle */}
        {(currentUserType === 'events_office' || currentUserType === 'admin') && (
          <div className="bg-[#1a1629] rounded-xl p-4 mb-6 border border-[#271E37]">
            <div className="flex gap-2">
              <button
                onClick={() => setShowReports(false)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  !showReports
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                📋 Events List
              </button>
              <button
                onClick={() => {setShowReports(true); setReportView('sales')}}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  showReports && reportView === 'sales'
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                💰 Sales Report
              </button>
              <button
                onClick={() => {setShowReports(true); setReportView('attendees')}}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  showReports && reportView === 'attendees'
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#271E37] text-gray-300 hover:bg-[#3d2b5a]'
                }`}
              >
                👥 Attendees Report
              </button>
            </div>
          </div>
        )}

        {/* Sales Summary (only when in sales report view) */}
        {showReports && reportView === 'sales' && (currentUserType === 'events_office' || currentUserType === 'admin') && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-green-400 mt-1">${salesSummary.totalRevenue.toFixed(2)}</p>
            </div>
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Paid Attendees</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">{salesSummary.totalPaidAttendees}</p>
            </div>
            <div className="bg-[#1a1629] border border-[#271E37] rounded-xl p-4">
              <p className="text-gray-400 text-sm">Total Registered</p>
              <p className="text-2xl font-bold text-purple-400 mt-1">{salesSummary.totalRegisteredAttendees}</p>
            </div>
          </div>
        )}
        
        <div className="mb-8 flex items-center gap-3 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by event name, type, or organizer..."
            className="w-full sm:w-96 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />

          {/* Professor filter */}
          <input
            type="text"
            value={professorFilter}
            onChange={e => setProfessorFilter(e.target.value)}
            placeholder="Professor name (workshops & conferences)"
            className="w-full sm:w-80 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />

          {/* Location filter */}
          <input
            type="text"
            value={locationFilter}
            onChange={e => setLocationFilter(e.target.value)}
            placeholder="Location"
            className="w-full sm:w-64 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />

          {/* Start / End Date filters */}
          <input
            type="date"
            value={startDateFilter}
            onChange={e => setStartDateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            title="Start date"
          />
          <input
            type="date"
            value={endDateFilter}
            onChange={e => setEndDateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            title="End date"
          />

          {/* Date validation message */}
          {dateError && (
            <div className="w-full sm:w-auto text-sm text-red-400 mt-2">{dateError}</div>
          )}

          {/* Sort by date */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as any)}
            className="px-3 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
          >
            <option value="">Default sort</option>
            <option value="date:asc">Date ↑ (earliest first)</option>
            <option value="date:desc">Date ↓ (latest first)</option>
          </select>

          {/* Event type filter */}
          <select
            value={filterEventType}
            onChange={e => setFilterEventType(e.target.value as any)}
            className="px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
          >
            <option value="">All types</option>
            <option value="workshop">Workshop</option>
            <option value="trip">Trip</option>
            <option value="bazaar">Bazaar</option>
            <option value="booth">Booth</option>
            <option value="conference">Conference</option>
          </select>

          {/* Show upcoming only toggle (when searching/filtering) */}
          {useServerFilters && (
            <button
              onClick={() => setShowUpcomingOnly(v => !v)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 border ${showUpcomingOnly ? 'bg-[#a78bfa] text-white border-[#a78bfa]' : 'bg-[#1a1629] text-[#a78bfa] border-[#a78bfa]'}`}
            >
              {showUpcomingOnly ? 'Showing Upcoming Only' : 'Show Upcoming Only'}
            </button>
          )}

          {!(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && (
            <button
              onClick={() => setShowOnlyMine(v => !v)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 border border-[#a78bfa] ${showOnlyMine ? 'bg-[#a78bfa] text-white' : 'bg-[#1a1629] text-[#a78bfa]'}`}
            >
              {showOnlyMine ? 'Show All Events' : 'Show Only My Registered Events'}
            </button>
          )}

          {/* Show archived events toggle */}
          {currentUserType === 'events_office' && (
            <button
              onClick={() => {
                setShowArchived(v => !v);
                setRefreshTrigger(prev => prev + 1);
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 border ${showArchived ? 'bg-[#a78bfa] text-white border-[#a78bfa]' : 'bg-[#1a1629] text-[#a78bfa] border-[#a78bfa]'}`}
            >
              {showArchived ? 'Showing Active Events' : 'Show Archived Events'}
            </button>
          )}

          {(search.trim() || professorFilter.trim() || filterEventType || locationFilter.trim() || startDateFilter || endDateFilter || sortBy) && (
            <button
              onClick={() => { setSearch(''); setProfessorFilter(''); setFilterEventType(''); setLocationFilter(''); setStartDateFilter(''); setEndDateFilter(''); setSortBy(''); setDateError(null); setShowUpcomingOnly(false); setRefreshTrigger(prev => prev + 1) }}
              className="px-4 py-2 rounded-lg font-medium bg-[#332447] text-white hover:bg-[#3f2a57] transition-all border border-[#4a3466]"
            >
              Clear
            </button>
          )}
          
          {/* Manual refresh button */}
          <button
            onClick={refreshEvents}
            className="px-4 py-2 rounded-lg font-medium bg-[#1a1629] text-[#a78bfa] border border-[#a78bfa] hover:bg-[#a78bfa] hover:text-white transition-all duration-200 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh Events
          </button>

          {/* View toggle */}
          <ToggleButtonGroup
            value={view}
            exclusive
            onChange={(e, v) => { if (v) setView(v) }}
            size="small"
            aria-label="view"
            className="ml-auto"
          >
            <ToggleButton value="grid" aria-label="grid view">
              <GridViewIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="list" aria-label="list view">
              <ViewListIcon fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>

          {(currentUserType === 'events_office' || currentUserType === 'eventsoffice') && (
            <button
              onClick={() => navigate('/my-conferences')}
              className="px-4 py-2 rounded-lg font-medium bg-[#7c3aed] text-white hover:bg-[#6d28d9] transition-colors duration-200"
            >
              My Conferences
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#a78bfa]"></div>
            <p className="text-gray-400 mt-4 text-lg">Loading events...</p>
          </div>
        ) : error ? (
          <div className="bg-red-900/20 border border-red-500 rounded-xl p-6 text-red-200 flex items-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        ) : showReports && (currentUserType === 'events_office' || currentUserType === 'admin') ? (
          // Reports View for Events Office and Admin
          <div className="bg-[#1a1629] rounded-xl border border-[#271E37] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#271E37]">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Event Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Date</th>
                    {reportView === 'sales' ? (
                      <>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Price</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Paid</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Revenue</th>
                      </>
                    ) : (
                      <>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Registered</th>
                        <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Actions</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#271E37]">
                  {reportView === 'sales' ? (
                    salesData.map((sale) => (
                      <tr key={sale.eventId} className="hover:bg-[#271E37] transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-white font-medium">{sale.eventName}</p>
                            <p className="text-sm text-gray-400">{sale.location || 'N/A'}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">
                            {sale.eventType}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {new Date(sale.startTime).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          ${sale.price.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {sale.paidCount}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-green-400">
                          ${sale.revenue.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    events.map((event) => (
                      <tr key={event._id} className="hover:bg-[#271E37] transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-white font-medium">{event.eventName}</p>
                            <p className="text-sm text-gray-400">{event.location || 'N/A'}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">
                            {event.eventType}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {new Date(event.startTime).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {(event.participants?.length || 0)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => exportAttendees(event._id, event.eventName)}
                            disabled={exportingEventId === event._id}
                            className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-1 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {exportingEventId === event._id ? 'Exporting...' : '📥 Export'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {((reportView === 'sales' && salesData.length === 0) || (reportView === 'attendees' && events.length === 0)) && (
              <div className="text-center py-12">
                <p className="text-gray-400">No data available</p>
              </div>
            )}
          </div>
        ) : (
          <>
            {useServerFilters ? (
              <section className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-8 w-1 bg-blue-500 rounded-full"></div>
                  <h2 className="text-2xl font-semibold text-[#a78bfa]">
                    Search Results
                  </h2>
                  {(startDateFilter || endDateFilter) && (
                    <span className="ml-3 text-sm text-gray-300">
                      Date: {startDateFilter || 'any'} 17 {endDateFilter || 'any'}
                    </span>
                  )}
                  <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
                    {filteredEvents.length}
                  </span>
                </div>
                {filteredEvents.length === 0 ? (
                  <div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]">
                    <svg className="w-12 h-12 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-gray-400 text-lg">No events match your search.</p>
                    <p className="text-gray-500 mt-2">Try a different keyword or clear filters.</p>
                  </div>
                ) : (
                  <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                      {filteredEvents.map(event => (
                      <EventCard 
                        key={event._id} 
                        event={event} 
                        onParticipantsUpdate={updateEventParticipants}
                        onEventUpdate={refreshEvents}
                        onFavoriteToggle={refreshEvents}
                        view={view}
                      />
                    ))}
                  </div>
                )}
              </section>
            ) : (
            <>
            {/* My Created Workshops Section - Only for professors */}
            {currentUserType === 'professor' && myCreatedWorkshops.length > 0 && (
              <section className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-8 w-1 bg-purple-500 rounded-full"></div>
                  <h2 className="text-2xl font-semibold text-[#a78bfa]">
                    My Created Workshops
                  </h2>
                  <span className="px-2.5 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
                    {myCreatedWorkshops.length}
                  </span>
                </div>
                
                {/* Upcoming Created Workshops */}
                {upcomingCreatedWorkshops.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-medium text-gray-300 mb-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Upcoming ({upcomingCreatedWorkshops.length})
                    </h3>
                    <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                      {upcomingCreatedWorkshops.map(event => (
                        <EventCard 
                          key={event._id} 
                          event={event} 
                          onParticipantsUpdate={updateEventParticipants}
                          onEventUpdate={refreshEvents}
                          onFavoriteToggle={refreshEvents}
                          view={view}
                        />
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Past Created Workshops */}
                {pastCreatedWorkshops.length > 0 && (
                  <div>
                    <h3 className="text-lg font-medium text-gray-300 mb-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Past ({pastCreatedWorkshops.length})
                    </h3>
                    <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                      {pastCreatedWorkshops.map(event => (
                        <EventCard 
                          key={event._id} 
                          event={event} 
                          onParticipantsUpdate={updateEventParticipants}
                          onEventUpdate={refreshEvents}
                          onFavoriteToggle={refreshEvents}
                          view={view}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className="mb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-8 w-1 bg-green-500 rounded-full"></div>
                <h2 className="text-2xl font-semibold text-[#a78bfa]">
                  Upcoming Events
                </h2>
                <span className="px-2.5 py-1 bg-green-500/20 text-green-300 rounded-full text-sm">
                  {upcomingEvents.length}
                </span>
              </div>
              {upcomingEvents.length === 0 ? (
                <div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]">
                  <svg className="w-12 h-12 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-gray-400 text-lg">No upcoming events scheduled.</p>
                  <p className="text-gray-500 mt-2">Check back later for new events!</p>
                </div>
              ) : (
                    <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                  {upcomingEvents.map(event => (
                    <EventCard 
                      key={event._id} 
                      event={event} 
                      onParticipantsUpdate={updateEventParticipants}
                      onEventUpdate={refreshEvents}
                      onFavoriteToggle={refreshEvents}
                      view={view}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-8 w-1 bg-gray-500 rounded-full"></div>
                <h2 className="text-2xl font-semibold text-[#a78bfa]">
                  Past Events
                </h2>
                <span className="px-2.5 py-1 bg-gray-500/20 text-gray-300 rounded-full text-sm">
                  {pastEvents.length}
                </span>
              </div>
              {pastEvents.length === 0 ? (
                <div className="bg-[#1a1629] bg-opacity-95 rounded-xl p-8 text-center border border-[#271E37]">
                  <svg className="w-12 h-12 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <p className="text-gray-400 text-lg">No past events to show.</p>
                  <p className="text-gray-500 mt-2">Events will appear here after they end.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {pastEvents.map(event => (
                    <EventCard 
                      key={event._id} 
                      event={event} 
                      onParticipantsUpdate={updateEventParticipants}
                      onEventUpdate={refreshEvents}
                      onFavoriteToggle={refreshEvents}
                      view={view}
                    />
                  ))}
                </div>
              )}
            </section>
            </>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}