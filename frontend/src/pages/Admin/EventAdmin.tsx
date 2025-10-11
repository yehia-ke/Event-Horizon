import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'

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
  name: string
  description: string
  location: string
  startDate: string
  endDate: string
  status: 'draft' | 'published' | 'cancelled'
  createdBy: string
  createdAt: string
  updatedAt: string
}

export default function EventAdmin() {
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
      // TODO: Replace with actual API call when events API is ready
      // const response = await api('/api/events', { method: 'GET' })
      // setEvents(response.events || [])
      
      // Mock data for now
      const mockEvents: Event[] = [
        {
          _id: '1',
          name: 'Tech Conference 2025',
          description: 'Annual technology conference featuring the latest innovations',
          location: 'Convention Center',
          startDate: '2025-11-15T09:00:00Z',
          endDate: '2025-11-15T17:00:00Z',
          status: 'published',
          createdBy: 'admin1',
          createdAt: '2025-10-01T10:00:00Z',
          updatedAt: '2025-10-01T10:00:00Z'
        },
        {
          _id: '2',
          name: 'Workshop on AI',
          description: 'Hands-on workshop covering artificial intelligence fundamentals',
          location: 'Lab Building',
          startDate: '2025-11-20T14:00:00Z',
          endDate: '2025-11-20T16:00:00Z',
          status: 'draft',
          createdBy: 'admin1',
          createdAt: '2025-10-05T14:30:00Z',
          updatedAt: '2025-10-05T14:30:00Z'
        },
        {
          _id: '3',
          name: 'Networking Event',
          description: 'Professional networking event for students and faculty',
          location: 'Student Union',
          startDate: '2025-12-01T18:00:00Z',
          endDate: '2025-12-01T20:00:00Z',
          status: 'cancelled',
          createdBy: 'admin2',
          createdAt: '2025-10-10T09:15:00Z',
          updatedAt: '2025-10-10T09:15:00Z'
        }
      ]
      setEvents(mockEvents)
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

  // Filter events based on selected filter
  const filteredEvents = events.filter(event => {
    if (eventFilter === 'all') return true
    return event.status === eventFilter
  })

  // Get unique event statuses for filter options
  const availableStatuses = ['all', ...Array.from(new Set(events.map(event => event.status)))]

  function getStatusColor(status: string) {
    switch (status) {
      case 'published':
        return 'text-green-400 bg-green-900 bg-opacity-30 border-green-800'
      case 'draft':
        return 'text-yellow-400 bg-yellow-900 bg-opacity-30 border-yellow-800'
      case 'cancelled':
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
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm"
              >
                {availableStatuses.map(status => (
                  <option key={status} value={status}>
                    {status === 'all' ? 'All Events' : status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
              
              <button className="bg-[#a78bfa] hover:bg-purple-400 text-[#271E37] px-4 py-2 rounded-lg font-medium transition-colors duration-200">
                Create Event
              </button>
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
                  {eventFilter === 'all' ? 'No events found' : `No ${eventFilter} events found`}
                </p>
              ) : (
                <div className="grid gap-4">
                  {filteredEvents.map((event) => (
                    <div key={event._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-white mb-1">{event.name}</h3>
                          <p className="text-gray-300 text-sm mb-2">{event.description}</p>
                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            <div className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              <span>{event.location}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{formatDate(event.startDate)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(event.status)}`}>
                            {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                          </span>
                          <div className="flex gap-2">
                            <button className="text-[#a78bfa] hover:text-white transition-colors p-1" title="Edit">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button className="text-red-400 hover:text-red-300 transition-colors p-1" title="Delete">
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