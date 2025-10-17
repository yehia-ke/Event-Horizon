import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'
import { getAllEvents, approveWorkshop, publishWorkshop, rejectWorkshop, makePendingWorkshop, unpublishWorkshop, requestWorkshopEdit, deleteEvent } from '../../api/events'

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

  async function handleMakePendingWorkshop(eventId: string) {
    try {
      await makePendingWorkshop(eventId)
      loadEvents()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to make workshop pending: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  async function handleUnpublishWorkshop(eventId: string) {
    try {
      await unpublishWorkshop(eventId)
      loadEvents()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to unpublish workshop: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  async function handleRequestWorkshopEdit(eventId: string, eventName: string) {
    if (!confirm(`Request edit from the creator of "${eventName}"? They will be notified to make changes.`)) {
      return
    }

    try {
      await requestWorkshopEdit(eventId)
      loadEvents()
      alert('Edit request sent to workshop creator successfully')
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to request edit: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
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

  // Filter events based on selected filter (show all events)
  const filteredEvents = events.filter(event => {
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
            <button
              onClick={() => navigate('/events-office/bazaars/new')}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium"
            >
              ➕ Create Bazaar
            </button>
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
            </div>

            <div className="flex items-center gap-4">
              {/* Auto-refresh controls */}
              <div className="flex items-center gap-2 bg-[#1a1629] bg-opacity-95 px-3 py-2 rounded-lg border border-[#271E37]">
                <button
                  onClick={handleRefresh}
                  disabled={eventsLoading}
                  className="flex items-center gap-1 text-[#a78bfa] hover:text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Refresh now"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span className="text-sm">{eventsLoading ? 'Loading...' : 'Refresh'}</span>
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
            </div>
          </div>
        </div>

        {/* Events List */}
        <div className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-white">
              All Events ({filteredEvents.length})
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
                  {eventFilter === 'all' ? 'No events found' : `No ${eventFilter} events found`}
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
                            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                            {(event as any).editRequested && (
                              <span className="text-xs px-2 py-1 rounded-full border border-yellow-400 text-yellow-400 bg-yellow-900 bg-opacity-20">
                                Edit Requested
                              </span>
                            )}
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
                            {/* Workshop-specific buttons */}
                            {event.eventType === 'workshop' && (
                              <>
                                {/* Approve button - for pending and rejected workshops */}
                                {(event.status === 'pending' || !event.status || event.status === 'rejected') && (
                                  <button 
                                    onClick={() => handleApproveWorkshop(event._id)}
                                    className="text-green-400 hover:text-green-300 transition-colors p-1" 
                                    title="Approve Workshop"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </button>
                                )}
                                
                                {/* Publish button - only for approved workshops */}
                                {event.status === 'approved' && (
                                  <button 
                                    onClick={() => handlePublishWorkshop(event._id)}
                                    className="text-[#a78bfa] hover:text-white transition-colors px-3 py-1 bg-[#271E37] rounded-lg border border-[#a78bfa] text-xs" 
                                    title="Publish Workshop"
                                  >
                                    Publish
                                  </button>
                                )}
                                
                                {/* Reject button - only for pending and approved workshops */}
                                {(event.status === 'pending' || !event.status || event.status === 'approved') && (
                                  <button 
                                    onClick={() => handleRejectWorkshop(event._id)}
                                    className="text-red-400 hover:text-red-300 transition-colors p-1" 
                                    title="Reject Workshop"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                )}
                                
                              </>
                            )}
                            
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
                      
                      {/* Make Pending button - bottom right of the whole card */}
                      {event.eventType === 'workshop' && (event.status === 'rejected' || event.status === 'approved') && (
                        <div className="mt-3 flex justify-end">
                          <button 
                            onClick={() => handleMakePendingWorkshop(event._id)}
                            className="text-yellow-400 hover:text-yellow-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-yellow-400 text-xs" 
                            title="Make Pending"
                          >
                            Make Pending
                          </button>
                        </div>
                      )}
                      
                      {/* Unpublish button - bottom right of the whole card */}
                      {event.eventType === 'workshop' && event.status === 'published' && (
                        <div className="mt-3 flex justify-end">
                          <button 
                            onClick={() => handleUnpublishWorkshop(event._id)}
                            className="text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-blue-400 text-xs" 
                            title="Unpublish Workshop"
                          >
                            Unpublish
                          </button>
                        </div>
                      )}
                      
                      {/* Request Edit button - bottom right of the whole card */}
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {event.eventType === 'workshop' && event.ownerId.role === 'professor' && !(event as any).editRequested && (
                        <div className="mt-3 flex justify-end">
                          <button 
                            onClick={() => handleRequestWorkshopEdit(event._id, event.eventName)}
                            className="text-purple-400 hover:text-purple-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-purple-400 text-xs" 
                            title="Request Edit from Creator"
                          >
                            Request Edit
                          </button>
                        </div>
                      )}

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