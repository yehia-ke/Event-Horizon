import { useState, useEffect } from 'react'
import { getAllEvents, registerForEvent, getUserRegistrations } from '../../api/events'
import { getCurrentUser } from '../../api/user'
import PaymentModal from '../PaymentModal/PaymentModal'

type Event = {
  _id: string
  eventType: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'
  eventName: string
  description: string
  location: string
  startTime: string
  endTime: string
  registrationDeadline: string
  status?: string
  capacity?: number
  participants?: string[]
  price?: number  // For trips
}

type Registration = {
  _id: string
  name: string
  email: string
  studentOrStaffId: string
  eventName: string
  eventType: string
  registrationDate: string
}

type CurrentUser = {
  _id?: string
  id?: string
  name?: string
  firstName?: string
  lastName?: string
  email?: string
  gucId?: string
  studentOrStaffId?: string
}

interface EventRegistrationProps {
  userRole: 'student' | 'staff' | 'ta' | 'professor'
}

export default function EventRegistration({ userRole }: EventRegistrationProps) {
  const [events, setEvents] = useState<Event[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(false)
  const [registering, setRegistering] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [registrationData, setRegistrationData] = useState<{
    name: string;
    email: string;
    studentOrStaffId: string;
  } | null>(null)

  useEffect(() => {
    loadEventsAndRegistrations()
  }, [])

  async function loadEventsAndRegistrations() {
    setLoading(true)
    try {
      const [eventsData, registrationsData, userData] = await Promise.all([
        getAllEvents(),
        getUserRegistrations(),
        getCurrentUser()
      ])
  setCurrentUser((userData as CurrentUser) ?? null)
      
      // Handle the API response format { events: [...] }
      const eventsArray = eventsData && typeof eventsData === 'object' && 'events' in eventsData 
        ? (eventsData as { events: Event[] }).events 
        : Array.isArray(eventsData) ? eventsData : []
      
      if (Array.isArray(eventsArray)) {
        // Filter only published workshops and trips
        const availableEvents = eventsArray.filter((event: Event) => {
          const isPublished = event.status === 'published'
          const isWorkshopOrTrip = event.eventType === 'workshop' || event.eventType === 'trip'
          const isNotExpired = new Date(event.registrationDeadline) > new Date()
          
          return isPublished && isWorkshopOrTrip && isNotExpired
        })
        
        setEvents(availableEvents)
      }
      
      if (Array.isArray(registrationsData)) {
        console.log('Loaded registrations:', registrationsData)
        setRegistrations(registrationsData)
      }
    } catch (error) {
      console.error('Error loading data:', error)
      setMessage('❌ Failed to load events')
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(event: Event) {
    setRegistering(event._id)
    setMessage('')
    
    console.log('=== Registration Debug ===')
    console.log('Event:', event)
    console.log('Event Type:', event.eventType)
    console.log('Event Price:', event.price)
    console.log('Is Trip?:', event.eventType === 'trip')
    
    try {
      // Use current logged-in user's info to register
  const user = currentUser ?? (await getCurrentUser() as CurrentUser)
      if (!user) {
        setMessage('❌ Unable to determine current user. Please login.')
        setRegistering(null)
        return
      }

  const u: CurrentUser = user as CurrentUser
  const name = u.name ?? ((u.firstName || u.lastName) ? `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() : u.email ?? '')
  const email = u.email ?? ''
  // backend expects studentOrStaffId; user model uses gucId for students/staff/etc
  const id = u.gucId ?? u.studentOrStaffId ?? u.id ?? u._id ?? ''

      if (!name || !email || !id) {
        setMessage('❌ Your profile is missing required information (name, email, or GUC ID). Please update your profile.')
        setRegistering(null)
        return
      }

      const regData = {
        name,
        email,
        studentOrStaffId: id
      }
      
      // If it's a trip, show payment modal instead of direct registration
      if (event.eventType === 'trip') {
        console.log('Opening payment modal for trip')
        setSelectedEvent(event)
        setRegistrationData(regData)
        setShowPaymentModal(true)
        setRegistering(null)
        return
      }
      
      // For workshops, register directly (no payment required)
      console.log('Registering for workshop (no payment)')
      await registerForEvent({
        ...regData,
        eventName: event.eventName,
        eventType: event.eventType as 'workshop' | 'trip'
      })
      
  setMessage('✅ Successfully registered for ' + event.eventName + (userRole ? ` (${userRole})` : ''))
      await loadEventsAndRegistrations() // Refresh data with await
    } catch (error: unknown) {
      console.error('Registration error:', error)
      setMessage('❌ ' + (error instanceof Error ? error.message : 'Registration failed'))
    } finally {
      setRegistering(null)
    }
  }

  function handlePaymentSuccess() {
    setMessage('✅ Payment successful! Registration complete.')
    setShowPaymentModal(false)
    setSelectedEvent(null)
    setRegistrationData(null)
    loadEventsAndRegistrations() // Refresh to show new registration
  }

  function isRegistered(eventName: string) {
    const registered = registrations.some(reg => reg.eventName === eventName)
    console.log(`isRegistered check for "${eventName}":`, registered, 'registrations:', registrations)
    return registered
  }

  return (
    <>
      {/* Message */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.startsWith('✅') 
            ? 'bg-green-900 bg-opacity-30 text-green-400 border border-green-800' 
            : 'bg-red-900 bg-opacity-30 text-red-400 border border-red-800'
        }`}>
          {message}
        </div>
      )}

      {/* Available Events */}
      <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-8">
        <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">Available Events</h2>
        
        {loading ? (
          <p className="text-gray-300">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-gray-300">No events available for registration at this time.</p>
        ) : (
          <div className="grid gap-4">
            {events.map((event) => (
              <div
                key={event._id}
                className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white mb-2">
                      {event.eventName}
                    </h3>
                    <div className="text-sm text-gray-300 space-y-1">
                      <p><strong>Type:</strong> {event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}</p>
                      {event.eventType === 'trip' && event.price && (
                        <p className="text-lg font-semibold text-[#a78bfa]"><strong>Price:</strong> ${event.price.toFixed(2)}</p>
                      )}
                      <p><strong>Location:</strong> {event.location}</p>
                      <p><strong>Start:</strong> {new Date(event.startTime).toLocaleString()}</p>
                      <p><strong>End:</strong> {new Date(event.endTime).toLocaleString()}</p>
                      <p><strong>Registration Deadline:</strong> {new Date(event.registrationDeadline).toLocaleString()}</p>
                      {event.capacity && (
                        <p><strong>Capacity:</strong> {event.participants?.length || 0}/{event.capacity}</p>
                      )}
                    </div>
                    <p className="text-gray-300 mt-3">{event.description}</p>
                  </div>
                  
                  <div className="ml-6">
                    {isRegistered(event.eventName) ? (
                      <span className="bg-green-600 text-white px-4 py-2 rounded-lg">
                        ✅ Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => handleRegister(event)}
                        disabled={registering === event._id}
                        className="bg-[#a78bfa] hover:bg-[#8b5cf6] disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                      >
                        {registering === event._id ? 'Processing...' : event.eventType === 'trip' ? 'Pay & Register' : 'Register'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Registrations */}
      <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
        <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">My Registrations</h2>
        
        {registrations.length === 0 ? (
          <p className="text-gray-300">You haven't registered for any events yet.</p>
        ) : (
          <div className="grid gap-4">
            {registrations.map((registration) => (
              <div
                key={registration._id}
                className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-4"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {registration.eventName}
                    </h3>
                    <div className="text-sm text-gray-300">
                      <p><strong>Type:</strong> {registration.eventType}</p>
                      <p><strong>Registered:</strong> {new Date(registration.registrationDate).toLocaleString()}</p>
                      <p><strong>ID:</strong> {registration.studentOrStaffId}</p>
                    </div>
                  </div>
                  <span className="bg-green-900 bg-opacity-30 text-green-400 border border-green-800 px-3 py-1 rounded-full text-sm">
                    Registered
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedEvent && registrationData && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false)
            setSelectedEvent(null)
            setRegistrationData(null)
          }}
          eventId={selectedEvent._id}
          eventName={selectedEvent.eventName}
          amount={selectedEvent.price || 0}
          registrationData={registrationData}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </>
  )
}