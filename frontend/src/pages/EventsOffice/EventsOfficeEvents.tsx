import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'
import { getAllEvents, approveWorkshop, publishWorkshop, rejectWorkshop } from '../../api/events'

type User = {
  _id: string
  id?: string
  email: string
  role: string
  createdAt: string
  status?: 'active' | 'blocked'
  firstName?: string
  lastName?: string
  adminName?: string
  displayName?: string
}

type Event = {
  _id: string
  eventType: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'
  ownerId: {
    _id: string
    email: string
    role: string
    firstName?: string
    lastName?: string
  }
  location: string
  eventName: string
  description: string
  startTime: string
  endTime: string
  registrationDeadline: string
  status: 'pending' | 'approved' | 'rejected' | 'published'
  createdAt: string
  updatedAt: string
  // Workshop-specific fields (when eventType is 'workshop')
  fullAgenda?: string
  faculty?: string
  budget?: number
  fundingSource?: string
  extraResources?: string
  capacity?: number
  participants?: string[]
}

export default function EventsOfficeEvents() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  
  // Events State
  const [events, setEvents] = useState<Event[]>([])
  const [eventsLoading, setEventsLoading] = useState<boolean>(false)
  const [eventsError, setEventsError] = useState<string | null>(null)
  const [eventFilter, setEventFilter] = useState<string>('all')
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  useEffect(() => {
    loadCurrentUser()
    loadEvents()
  }, [])

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return

    const refreshInterval = setInterval(() => {
      loadEvents()
      setLastRefresh(new Date())
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(refreshInterval)
  }, [autoRefresh])

  async function loadCurrentUser() {
    try {
      const res: unknown = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object') {
          console.log('Current user loaded:', userData)
          setCurrentUser(userData as User)
        }
      }
    } catch (err) {
      console.error('Error loading current user:', err)
    }
  }

  async function loadEvents() {
    setEventsLoading(true)
    setEventsError(null)
    try {
      const response: unknown = await getAllEvents()
      if (response && typeof response === 'object' && 'events' in response) {
        const eventsData = (response as { events?: unknown }).events
        if (Array.isArray(eventsData)) {
          setEvents(eventsData as Event[])
        } else {
          setEvents([])
        }
      } else {
        setEvents([])
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setEventsError(typeof msg === 'string' ? msg : 'Failed to load events')
    } finally {
      setEventsLoading(false)
    }
  }

  function handleRefresh() {
    loadEvents()
    setLastRefresh(new Date())
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function handleBackToDashboard() {
    navigate('/events-office')
  }

  async function handleApproveWorkshop(eventId: string) {
    try {
      await approveWorkshop(eventId)
      loadEvents()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to approve workshop: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  async function handlePublishWorkshop(eventId: string) {
    try {
      await publishWorkshop(eventId)
      loadEvents()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to publish workshop: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  async function handleRejectWorkshop(eventId: string) {
    try {
      await rejectWorkshop(eventId)
      loadEvents()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to reject workshop: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  // Filter events based on selected filter (only show workshops)
  const filteredEvents = events.filter(event => {
    // Only show workshops since that's what events office manages
    if (event.eventType !== 'workshop') return false
    if (eventFilter === 'all') return true
    return (event.status || 'pending') === eventFilter
  })

  // Get unique event statuses for filter options
  const availableStatuses = ['all', ...Array.from(new Set(events.map(event => event.status || 'pending').filter(status => status)))]

  function getStatusColor(status: string) {
    switch (status) {
      case 'published':
        return 'text-green-400 bg-green-900 bg-opacity-30 border-green-800'
      case 'approved':
        return 'text-blue-400 bg-blue-900 bg-opacity-30 border-blue-800'
      case 'pending':
        return 'text-yellow-400 bg-yellow-900 bg-opacity-30 border-yellow-800'
      case 'rejected':
        return 'text-red-400 bg-red-900 bg-opacity-30 border-red-800'
      default:
        return 'text-gray-400 bg-gray-900 bg-opacity-30 border-gray-800'
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={handleBackToDashboard}
              className="text-[#a78bfa] hover:text-white transition-colors p-2 rounded-lg hover:bg-[#271E37] hover:bg-opacity-50"
              title="Back to Dashboard"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-3xl font-bold text-[#a78bfa]">Event Management</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-400">
              {currentUser && (
                <span>Welcome, {currentUser.email} ({currentUser.role})</span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor="event-filter" className="text-sm font-medium text-gray-300">
                  Filter by Status:
                </label>
                <select
                  id="event-filter"
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className="bg-[#1a1629] border border-gray-600 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                >
                  {availableStatuses.map(status => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="auto-refresh"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-gray-600 bg-[#1a1629] text-[#a78bfa] focus:ring-[#a78bfa] focus:ring-offset-0"
                />
                <label htmlFor="auto-refresh" className="text-sm text-gray-300">
                  Auto-refresh (30s)
                </label>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-xs text-gray-400">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </div>
              <button
                onClick={handleRefresh}
                disabled={eventsLoading}
                className="bg-[#a78bfa] hover:bg-white hover:text-[#271E37] text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {eventsLoading ? 'Loading...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>

        {/* Events List */}
        <div className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-white">
              Workshop Events ({filteredEvents.length})
            </h2>
          </div>

          {eventsError && (
            <div className="bg-red-900 bg-opacity-30 border border-red-800 text-red-400 px-4 py-3 rounded-lg mb-4">
              <p>Error: {eventsError}</p>
            </div>
          )}

          {eventsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
              <p className="mt-2 text-gray-300">Loading events...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEvents.length === 0 ? (
                <p className="text-gray-400 italic text-center py-8">
                  {eventFilter === 'all' ? 'No workshops found' : `No ${eventFilter} workshops found`}
                </p>
              ) : (
                <div className="grid gap-4">
                  {filteredEvents.map((event) => (
                    <div key={event._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-white">{event.eventName}</h3>
                            <span className="text-xs bg-[#a78bfa] bg-opacity-20 text-white px-2 py-1 rounded-full border border-[#a78bfa] border-opacity-30">
                              {event.eventType}
                            </span>
                          </div>
                          <p className="text-gray-300 text-sm mb-2">{event.description}</p>
                          <div className="text-xs text-gray-400 space-y-1">
                            <div>📍 {event.location}</div>
                            <div>📅 {formatDate(event.startTime)} - {formatDate(event.endTime)}</div>
                            <div>⏰ Registration deadline: {formatDate(event.registrationDeadline)}</div>
                            {event.faculty && <div>🏫 Faculty: {event.faculty}</div>}
                            {event.capacity && <div>👥 Capacity: {event.capacity}</div>}
                          </div>
                          <div className="text-xs text-gray-500">
                            Created by: {event.ownerId.email} ({event.ownerId.role})
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(event.status || 'pending')}`}>
                            {event.status ? (event.status.charAt(0).toUpperCase() + event.status.slice(1)) : 'Pending'}
                          </span>
                          {event.eventType === 'workshop' && (
                            <div className="flex gap-2">
                              {(event.status === 'pending' || !event.status) && (
                                <>
                                  <button 
                                    onClick={() => handleApproveWorkshop(event._id)}
                                    className="text-green-400 hover:text-green-300 transition-colors p-1" 
                                    title="Approve Workshop"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </button>
                                  <button 
                                    onClick={() => handleRejectWorkshop(event._id)}
                                    className="text-red-400 hover:text-red-300 transition-colors p-1" 
                                    title="Reject Workshop"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                </>
                              )}
                              {event.status === 'approved' && (
                                <button 
                                  onClick={() => handlePublishWorkshop(event._id)}
                                  className="text-[#a78bfa] hover:text-white transition-colors px-3 py-1 bg-[#271E37] rounded-lg border border-[#a78bfa] text-xs" 
                                  title="Publish Workshop"
                                >
                                  Publish
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Expandable Details for Workshops */}
                      {event.eventType === 'workshop' && event.fullAgenda && (
                        <div className="mt-3 pt-3 border-t border-gray-600">
                          <div className="text-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium text-gray-300 mb-1">Full Agenda:</h4>
                                <p className="text-xs text-gray-400">{event.fullAgenda}</p>
                              </div>
                              <div className="space-y-2">
                                {event.budget && (
                                  <div>
                                    <span className="font-medium text-gray-300">Budget: </span>
                                    <span className="text-xs text-gray-400">${event.budget}</span>
                                  </div>
                                )}
                                {event.fundingSource && (
                                  <div>
                                    <span className="font-medium text-gray-300">Funding: </span>
                                    <span className="text-xs text-gray-400">{event.fundingSource}</span>
                                  </div>
                                )}
                                {event.extraResources && (
                                  <div>
                                    <span className="font-medium text-gray-300">Resources: </span>
                                    <span className="text-xs text-gray-400">{event.extraResources}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}