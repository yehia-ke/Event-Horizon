import { useState, useEffect } from 'react'
import type { Event } from '../../api/events'
import { registerForEvent, unregisterForEvent } from '../../api/events'
import { getUserById, type User } from '../../api/users'
import { formatDate } from '../../utils/date'

interface EventCardProps {
  event: Event
  onParticipantsUpdate?: (eventId: string, userId: string, isRegistering: boolean) => void
  onEventUpdate?: () => void
}

export default function EventCard({ event, onParticipantsUpdate, onEventUpdate }: EventCardProps) {
  const [organizer, setOrganizer] = useState<User | null>(null)
  const [isRegistering, setIsRegistering] = useState(false)
  const [isUnregistering, setIsUnregistering] = useState(false)
  const [registrationError, setRegistrationError] = useState<string | null>(null)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const isUpcoming = new Date(event.startTime) > new Date()

  useEffect(() => {
    const fetchOrganizer = async () => {
      try {
        // ownerId is a string (user id) in event data
        const user = await getUserById(typeof event.ownerId === 'string' ? event.ownerId : event.ownerId._id)
        setOrganizer(user)
      } catch (error) {
        console.error('Error fetching organizer details:', error)
      }
    }
    fetchOrganizer()
  }, [event.ownerId])

  // Get current user info from JWT in localStorage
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
  const currentUserId = currentUserInfo?.id
  const currentUserType = currentUserInfo?.userType

  // Allowed user types who can register for events (lowercase to match JWT)
  const allowedUserTypes = ['student', 'staff', 'ta', 'professor']
  const canRegister = currentUserType && allowedUserTypes.includes(currentUserType)

  // Helper to get display name for any user type
  function getDisplayName(user: User | null): string {
    if (!user) return ''
    if (typeof (user as any).adminName === 'string' && (user as any).adminName) return (user as any).adminName
    if (typeof (user as any).eventName === 'string' && (user as any).eventName) return (user as any).eventName
    if (typeof (user as any).companyName === 'string' && (user as any).companyName) return (user as any).companyName
    if (typeof (user as any).firstName === 'string' && typeof (user as any).lastName === 'string' && (user as any).firstName && (user as any).lastName) return `${(user as any).firstName} ${(user as any).lastName}`
    if (typeof (user as any).name === 'string' && (user as any).name) return (user as any).name
    if (typeof (user as any).email === 'string' && (user as any).email) return (user as any).email
    return 'Unknown'
  }

  // Some event types may not have participants
  const participants = Array.isArray((event as any).participants) ? (event as any).participants : []
  const isRegistered = currentUserId && participants.some(
    (id: any) => typeof id === 'string' ? id === currentUserId : id?._id === currentUserId
  )

  const handleRegister = async () => {
    if (!currentUserId || !canRegister) return
    
    setIsRegistering(true)
    setRegistrationError(null)
    setRegistrationSuccess(false)
    
    // Store original state for rollback
    const wasRegistered = isRegistered
    
    try {
      // 1. OPTIMISTIC UPDATE - Update parent state immediately
      if (onParticipantsUpdate) {
        onParticipantsUpdate(event._id, currentUserId, true)
      }
      
      // 2. API CALL - Update database
      await registerForEvent(event._id)
      
      // 3. SUCCESS - Show confirmation
      setRegistrationSuccess(true)
      
      // 4. BACKGROUND SYNC - Refresh data after delay if needed
      setTimeout(() => {
        if (onEventUpdate) {
          onEventUpdate()
        }
      }, 3000) // Refresh after 3 seconds to ensure consistency
      
    } catch (error) {
      // 5. REVERT ON ERROR - Rollback optimistic update
      if (onParticipantsUpdate && !wasRegistered) {
        onParticipantsUpdate(event._id, currentUserId, false)
      }
      setRegistrationError(error instanceof Error ? error.message : 'Failed to register for event')
    } finally {
      setIsRegistering(false)
    }
  }

  const handleUnregister = async () => {
    if (!currentUserId || !canRegister) return
    
    setIsUnregistering(true)
    setRegistrationError(null)
    setRegistrationSuccess(false)
    
    // Store original state for rollback
    const wasRegistered = isRegistered
    
    try {
      // 1. OPTIMISTIC UPDATE - Update parent state immediately
      if (onParticipantsUpdate) {
        onParticipantsUpdate(event._id, currentUserId, false)
      }
      
      // 2. API CALL - Update database
      await unregisterForEvent(event._id)
      
      // 3. BACKGROUND SYNC - Refresh data after delay if needed
      setTimeout(() => {
        if (onEventUpdate) {
          onEventUpdate()
        }
      }, 3000) // Refresh after 3 seconds to ensure consistency
      
    } catch (error) {
      // 4. REVERT ON ERROR - Rollback optimistic update
      if (onParticipantsUpdate && wasRegistered) {
        onParticipantsUpdate(event._id, currentUserId, true)
      }
      setRegistrationError(error instanceof Error ? error.message : 'Failed to unregister for event')
    } finally {
      setIsUnregistering(false)
    }
  }

  return (
    <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-4 transform hover:scale-[1.02] transition-all duration-300 hover:shadow-2xl hover:shadow-purple-900/20">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-[#a78bfa] hover:text-[#9061f9] transition-colors">{event.eventName}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={`px-2 py-1 text-xs font-medium rounded ${
              event.eventType === 'workshop' ? 'bg-blue-500/20 text-blue-300' :
              event.eventType === 'trip' ? 'bg-green-500/20 text-green-300' :
              event.eventType === 'bazaar' ? 'bg-yellow-500/20 text-yellow-300' :
              event.eventType === 'booth' ? 'bg-pink-500/20 text-pink-300' :
              'bg-purple-500/20 text-purple-300'
            }`}>
              {event.eventType.toUpperCase()}
            </span>
          </div>
        </div>
        {!isUpcoming && (
          <span className="px-3 py-1 text-xs font-medium bg-gray-700/50 text-gray-300 rounded-full border border-gray-600">
            Past Event
          </span>
        )}
      </div>

      <p className="text-gray-300 mb-4">{event.description}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 mt-4">
        <div className="bg-[#271E37]/50 p-3 rounded-lg">
          <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Location</p>
          <p className="text-gray-200 font-medium">{event.location}</p>
        </div>
        <div className="bg-[#271E37]/50 p-3 rounded-lg">
          <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Organized by</p>
          <p className="text-gray-200 font-medium">
            {organizer ? getDisplayName(organizer) : 'Loading...'}
          </p>
          {organizer && (
            <p className="text-gray-400 text-xs mt-1">{organizer.email}</p>
          )}
        </div>
        <div className="bg-[#271E37]/50 p-3 rounded-lg">
          <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Start Time</p>
          <p className="text-gray-200 font-medium">{formatDate(event.startTime)}</p>
        </div>
        <div className="bg-[#271E37]/50 p-3 rounded-lg">
          <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">End Time</p>
          <p className="text-gray-200 font-medium">{formatDate(event.endTime)}</p>
        </div>
      </div>
      
      <p className="text-gray-300 mb-6 bg-[#1E1629]/50 p-4 rounded-lg border border-[#271E37]/50">
        {event.description}
      </p>

      {/* Event-specific details */}
      {event.eventType === 'workshop' && (
        <div className="mt-4 border-t border-[#271E37] pt-4">
          <h4 className="text-[#a78bfa] font-medium mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Workshop Details
          </h4>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-[#271E37]/30 p-3 rounded-lg">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Faculty</p>
              <p className="text-gray-200 font-medium">{event.faculty}</p>
            </div>
            <div className="bg-[#271E37]/30 p-3 rounded-lg">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Capacity</p>
              <p className="text-gray-200 font-medium">{event.capacity} participants</p>
            </div>
          </div>
          <div className="bg-[#271E37]/30 p-4 rounded-lg">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Full Agenda</p>
            <p className="text-gray-200 whitespace-pre-line leading-relaxed">{event.fullAgenda}</p>
          </div>
        </div>
      )}

      {event.eventType === 'trip' && (
        <div className="mt-4 border-t border-[#271E37] pt-4">
          <h4 className="text-[#a78bfa] font-medium mb-2">Trip Details</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-400 text-sm">Price</p>
              <p className="text-gray-200">${event.price}</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Capacity</p>
              <p className="text-gray-200">{event.capacity} participants</p>
            </div>
          </div>
        </div>
      )}

      {(event.eventType === 'bazaar' || event.eventType === 'booth') && (
        <div className="mt-4 border-t border-[#271E37] pt-4">
          <h4 className="text-[#a78bfa] font-medium mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Vendor Information
          </h4>
          {event.eventType === 'bazaar' && (
            <div className="space-y-4">
              <p className="text-gray-400 text-sm uppercase tracking-wider mb-2">Participating Companies</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {event.companies.map((company, index) => (
                  <div key={index} className="bg-[#271E37]/30 p-4 rounded-lg border border-[#271E37]/50 hover:border-[#a78bfa]/30 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-200 font-medium">Vendor #{index + 1}</span>
                      <span className={`px-2 py-1 text-xs rounded ${
                        company.boothSize === '2x2' ? 'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'
                      }`}>
                        {company.boothSize} booth
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">ID: {company.vendorParticipants}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {event.eventType === 'booth' && (
            <div className="space-y-4">
              <div className="bg-[#271E37]/30 p-4 rounded-lg inline-block">
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Booth Size</p>
                <p className="text-gray-200 font-medium">{event.size}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm uppercase tracking-wider mb-3">Participating Vendors</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {event.vendorParticipants.map((vendor, index) => (
                    <div key={index} className="bg-[#271E37]/30 p-4 rounded-lg border border-[#271E37]/50 hover:border-[#a78bfa]/30 transition-colors">
                      <p className="text-gray-200 font-medium">Vendor #{index + 1}</p>
                      <p className="text-gray-400 text-sm">ID: {vendor}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {event.eventType === 'conference' && (
        <div className="mt-4 border-t border-[#271E37] pt-4">
          <h4 className="text-[#a78bfa] font-medium mb-4 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Conference Details
          </h4>
          <div className="grid grid-cols-1 gap-4 mb-4">
            <div className="bg-[#271E37]/30 p-3 rounded-lg">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Capacity</p>
              <p className="text-gray-200 font-medium">{event.participants?.length || 0} / {event.capacity} participants</p>
            </div>
            <div className="bg-[#271E37]/30 p-4 rounded-lg">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Website</p>
              <a 
                href={event.websiteLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#a78bfa] hover:text-[#9061f9] break-all"
              >
                {event.websiteLink}
              </a>
            </div>
            <div className="bg-[#271E37]/30 p-4 rounded-lg">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Full Agenda</p>
              <p className="text-gray-200 whitespace-pre-line leading-relaxed">{event.fullAgenda}</p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-[#271E37] pt-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Registration deadline: {formatDate(event.registrationDeadline)}
          </div>
          
          {isUpcoming && (
            <div className="flex items-center gap-3">
              {registrationSuccess ? (
                <div className="flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-300 rounded-lg">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Registered Successfully
                </div>
              ) : isRegistered ? (
                canRegister ? (
                  <button
                    onClick={handleUnregister}
                    disabled={isUnregistering}
                    className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2
                      ${isUnregistering
                        ? 'bg-red-500/20 text-red-300 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                      }`}
                  >
                    {isUnregistering ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        Unregistering...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Unregister
                      </>
                    )}
                  </button>
                ) : (
                  <div className="px-4 py-2 bg-gray-500/20 text-gray-300 rounded-lg text-sm">
                    Registered (Cannot modify)
                  </div>
                )
              ) : canRegister ? (
                <button
                  onClick={handleRegister}
                  disabled={isRegistering}
                  className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2
                    ${isRegistering 
                      ? 'bg-purple-500/20 text-purple-300 cursor-not-allowed'
                      : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                >
                  {isRegistering ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                      Registering...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                      Register Now
                    </>
                  )}
                </button>
              ) : (
                <div className="px-4 py-2 bg-gray-500/20 text-gray-300 rounded-lg text-sm">
                  Registration not available for your user type
                </div>
              )}
            </div>
          )}
        </div>
        
        {registrationError && (
          <div className="mt-3 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center gap-2 animate-fade-in-out">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {registrationError}
          </div>
        )}
      </div>
    </div>
  )
}