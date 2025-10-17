import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { Event } from '../../api/events'
import { getAllEvents } from '../../api/events'
import EventCard from '../../components/EventCard/EventCard'

export default function Events() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showOnlyMine, setShowOnlyMine] = useState(false)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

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
  const fetchEventsFromDB = async () => {
    try {
      setLoading(true)
      const fetchedEvents = await getAllEvents()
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

  useEffect(() => {
    fetchEventsFromDB()
  }, [refreshTrigger])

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
  function getDisplayName(user: any): string {
    if (!user) return ''
    if ('adminName' in user && user.adminName) return user.adminName
    if ('eventName' in user && user.eventName) return user.eventName
    if ('companyName' in user && user.companyName) return user.companyName
    if ('firstName' in user && 'lastName' in user && user.firstName && user.lastName) return `${user.firstName} ${user.lastName}`
    return user.name || user.email || 'Unknown'
  }

  // Update local events state when EventCard modifies participants
  const updateEventParticipants = (eventId: string, userId: string, isRegistering: boolean) => {
    setEvents(prevEvents => 
      prevEvents.map(event => {
        if (event._id === eventId) {
          const currentParticipants = Array.isArray((event as any).participants) 
            ? [...(event as any).participants] 
            : []
          
          if (isRegistering) {
            // Add user to participants if not already there
            if (!currentParticipants.some((id: any) => 
              typeof id === 'string' ? id === userId : id?._id === userId
            )) {
              currentParticipants.push(userId)
            }
          } else {
            // Remove user from participants
            return {
              ...event,
              participants: currentParticipants.filter((id: any) => 
                typeof id === 'string' ? id !== userId : id?._id !== userId
              )
            }
          }
          
          return {
            ...event,
            participants: currentParticipants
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
    const matchesSearch = eventName.includes(q) || eventType.includes(q) || organizerName.includes(q)
    if (!matchesSearch) return false
    if (!showOnlyMine) return true
    
    // Use CURRENT participants data (local state)
    const participants = Array.isArray((event as any).participants) ? (event as any).participants : []
    return currentUserId && participants.some(
      (id: any) => typeof id === 'string' ? id === currentUserId : id?._id === currentUserId
    )
  })

  const upcomingEvents = filteredEvents.filter(event => new Date(event.startTime) > new Date())
  const pastEvents = filteredEvents.filter(event => new Date(event.startTime) <= new Date())

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#a78bfa] mb-2">Events</h1>
            <p className="text-gray-400">Discover and join upcoming events at your university</p>
          </div>
          <button
            onClick={() => navigate(dashboardPath)}
            className="bg-[#271E37] hover:bg-[#332447] text-white px-6 py-2.5 rounded-lg transition-all duration-200 font-medium flex items-center gap-2 group"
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
          </button>
        </div>
        
        <div className="mb-8 flex items-center gap-3 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by event name, type, or organizer..."
            className="w-full sm:w-96 px-4 py-2 rounded-lg bg-[#1a1629] border border-[#271E37] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#a78bfa] transition-all"
          />

          {!(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && (
            <button
              onClick={() => setShowOnlyMine(v => !v)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 border border-[#a78bfa] ${showOnlyMine ? 'bg-[#a78bfa] text-white' : 'bg-[#1a1629] text-[#a78bfa]'}`}
            >
              {showOnlyMine ? 'Show All Events' : 'Show Only My Registered Events'}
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
        ) : (
          <>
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
                <div className="space-y-6">
                  {upcomingEvents.map(event => (
                    <EventCard 
                      key={event._id} 
                      event={event} 
                      onParticipantsUpdate={updateEventParticipants}
                      onEventUpdate={refreshEvents}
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
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}