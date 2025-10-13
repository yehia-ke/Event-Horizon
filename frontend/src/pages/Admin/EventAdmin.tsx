import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'
import { getAllEvents, deleteEvent } from '../../api/events'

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

export default function EventAdmin() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  
  // Events State
  const [events, setEvents] = useState<Event[]>([])
  const [eventsLoading, setEventsLoading] = useState<boolean>(false)
  const [eventsError, setEventsError] = useState<string | null>(null)
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all')
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  // Helper function to get participant count for different event types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function getParticipantCount(event: any): number {
    switch (event.eventType) {
      case 'workshop':
      case 'trip':
        return event.participants ? event.participants.length : 0
      case 'bazaar':
        return event.companies ? event.companies.length : 0
      case 'booth':
        return event.vendorParticipants ? event.vendorParticipants.length : 0
      case 'conference':
        // Conferences don't have direct participant tracking in the model
        return 0
      default:
        return 0
    }
  }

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
          // Debug: log events to see their structure
          console.log('Events received:', eventsData)
          console.log('Events with missing status:', eventsData.filter(event => !event.status))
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
    navigate('/admin')
  }

  async function handleDeleteEvent(eventId: string, eventName: string) {
    if (!confirm(`Are you sure you want to delete the event "${eventName}"? This action cannot be undone.`)) {
      return
    }

    try {
      await deleteEvent(eventId)
      loadEvents() // Reload events to show updated list
      alert('Event deleted successfully')
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to delete event: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  // Filter events based on selected filter (show all event types)
  const filteredEvents = events.filter(event => {
    if (eventTypeFilter === 'all') return true
    return event.eventType === eventTypeFilter
  })

  // Get unique event types for filter options
  const availableEventTypes = ['all', ...Array.from(new Set(events.map(event => event.eventType)))]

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

  function getEventTypeColor(eventType: string) {
    switch (eventType) {
      case 'workshop':
        return 'bg-purple-900 bg-opacity-30 text-purple-400 border-purple-800'
      case 'trip':
        return 'bg-blue-900 bg-opacity-30 text-blue-400 border-blue-800'
      case 'bazaar':
        return 'bg-green-900 bg-opacity-30 text-green-400 border-green-800'
      case 'booth':
        return 'bg-yellow-900 bg-opacity-30 text-yellow-400 border-yellow-800'
      case 'conference':
        return 'bg-red-900 bg-opacity-30 text-red-400 border-red-800'
      default:
        return 'bg-gray-900 bg-opacity-30 text-gray-400 border-gray-800'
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
              className="flex items-center gap-2 text-[#a78bfa] hover:text-white transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-3xl font-bold text-[#a78bfa]">Event Administration</h1>
          </div>
          <div className="flex items-center gap-4">
            {/* Auto-refresh controls */}
            <div className="flex items-center gap-2 bg-[#1a1629] bg-opacity-95 px-3 py-2 rounded-lg border border-[#271E37]">
              <button
                onClick={handleRefresh}
                className="flex items-center gap-1 text-[#a78bfa] hover:text-white transition-colors duration-200"
                title="Refresh now"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="text-sm">Refresh</span>
              </button>
              <div className="h-4 w-px bg-[#271E37]"></div>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="form-checkbox h-3 w-3 text-[#a78bfa] bg-transparent border-[#271E37] rounded focus:ring-[#a78bfa] focus:ring-1"
                />
                <span>Auto-refresh</span>
              </label>
              {lastRefresh && (
                <>
                  <div className="h-4 w-px bg-[#271E37]"></div>
                  <span className="text-xs text-gray-400">
                    Last: {lastRefresh.toLocaleTimeString()}
                  </span>
                </>
              )}
            </div>
            {currentUser && (
              <span className="text-gray-300">Welcome, {currentUser.email}</span>
            )}
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Events Management Container */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-[#a78bfa]">Event Management</h2>
            <div className="flex items-center gap-4">
              {/* Filter dropdown */}
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm"
              >
                {availableEventTypes.map(type => (
                  <option key={type} value={type}>
                    {type === 'all' ? 'All Event Types' : type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {eventsError && (
            <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
              {eventsError}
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
                  {eventTypeFilter === 'all' ? 'No events found' : `No ${eventTypeFilter} events found`}
                </p>
              ) : (
                <div className="grid gap-4">
                  {filteredEvents.map((event) => (
                    <div key={event._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-white">{event.eventName}</h3>
                            <span className={`text-xs px-2 py-1 rounded-full border ${getEventTypeColor(event.eventType)}`}>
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
                            <div>👤 Registered: {getParticipantCount(event)}</div>
                          </div>
                          <div className="text-xs text-gray-500">
                            Created by: {event.ownerId.email} ({event.ownerId.role})
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(event.status || 'pending')}`}>
                            {event.status ? (event.status.charAt(0).toUpperCase() + event.status.slice(1)) : 'Pending'}
                          </span>
                          <div className="flex gap-2">
                            {/* Delete button - for all events */}
                            <button 
                              onClick={() => handleDeleteEvent(event._id, event.eventName)}
                              className="text-orange-400 hover:text-orange-300 hover:bg-orange-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-orange-800 border-opacity-30" 
                              title={`Delete ${event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        Created: {formatDate(event.createdAt)} | Updated: {formatDate(event.updatedAt)}
                      </div>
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