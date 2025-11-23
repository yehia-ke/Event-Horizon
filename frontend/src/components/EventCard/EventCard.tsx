import { getBazaarQRCode } from '../../api/events'
import { useState, useEffect } from 'react'
import type { Event } from '../../api/events'
import { registerForEvent, approveWorkshop, publishWorkshop, rejectWorkshop, makePendingWorkshop, unpublishWorkshop, requestWorkshopEdit, unrequestWorkshopEdit, deleteEvent, getEventComments, postEventComment, deleteEventComment, getUserRegistrations, cancelRegistration, sendWorkshopCertificates } from '../../api/events'
import { getCurrentUser } from '../../api/user'
import { getUserById, type User, getAllProfessors, type Professor } from '../../api/users'
import { formatDate } from '../../utils/date'
import { ManageTrips } from '../ManageTrips/ManageTrips'
import { useNavigate } from 'react-router-dom'
import { updateWorkshop } from '../../api/workshops'
import { addFavorite, removeFavorite, getFavorites } from '../../api/favorites'
import PaymentModal from '../PaymentModal/PaymentModal'

interface EventCardProps {
  event: Event
  onParticipantsUpdate?: (eventId: string, userId: string, isRegistering: boolean) => void
  onEventUpdate?: () => void
  onFavoriteToggle?: () => void
}

export default function EventCard({ event, onParticipantsUpdate, onEventUpdate, onFavoriteToggle }: EventCardProps) {
  const navigate = useNavigate()
  const [organizer, setOrganizer] = useState<User | null>(null)
  const [professorParticipants, setProfessorParticipants] = useState<User[]>([])
  const [isRegistering, setIsRegistering] = useState(false)
  const [registrationError, setRegistrationError] = useState<string | null>(null)
    const [qrModalOpen, setQrModalOpen] = useState(false)
    const [qrLoading, setQrLoading] = useState(false)
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
    const [qrError, setQrError] = useState<string | null>(null)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [showEditTripModal, setShowEditTripModal] = useState(false)
  const [showEditWorkshopModal, setShowEditWorkshopModal] = useState(false)
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false)
  const [isFavorited, setIsFavorited] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [avgRating, setAvgRating] = useState<number | null>(null)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showRatingForm, setShowRatingForm] = useState(false)
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState<number | undefined>(undefined)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentRegistrationData, setPaymentRegistrationData] = useState<{
    name: string;
    email: string;
    studentOrStaffId: string;
  } | null>(null)
  const [submittingRating, setSubmittingRating] = useState(false)
  const [hasUserRated, setHasUserRated] = useState(false)
  const [userRegistrationId, setUserRegistrationId] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const [localIsRegistered, setLocalIsRegistered] = useState<boolean | null>(null)
  const [isSendingCertificates, setIsSendingCertificates] = useState(false)
  const [certificateMessage, setCertificateMessage] = useState<string | null>(null)
  const [showParticipantsList, setShowParticipantsList] = useState(false)
  const [workshopParticipants, setWorkshopParticipants] = useState<User[]>([])
  const [loadingParticipants, setLoadingParticipants] = useState(false)
  const isUpcoming = new Date(event.startTime) > new Date()

  // Helper to render star icons for ratings (rounded)
  const renderStars = (value?: number | null, size = 'w-4 h-4') => {
    const n = value ? Math.round(value) : 0
    return (
      <span className="flex items-center gap-0.5" aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <svg key={i} className={`${size} text-yellow-400`} viewBox="0 0 20 20" fill={i < n ? 'currentColor' : 'none'} stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.37 2.45a1 1 0 00-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118L10 14.347l-3.37 2.45c-.785.57-1.84-.197-1.54-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.644 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
          </svg>
        ))}
      </span>
    )
  }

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
    
    // Fetch professor participants for workshops and conferences
    const fetchProfessorParticipants = async () => {
      if (event.eventType === 'workshop' || event.eventType === 'conference') {
        const professorIds = (event as { professorParticipants?: (string | { _id: string })[] }).professorParticipants
        if (professorIds && Array.isArray(professorIds)) {
          try {
            const professors = await Promise.all(
              professorIds.map((profId) => 
                getUserById(typeof profId === 'string' ? profId : profId._id)
              )
            )
            setProfessorParticipants(professors)
          } catch (error) {
            console.error('Error fetching professor participants:', error)
          }
        }
      }
    }
    fetchProfessorParticipants()
    // fetch comments and compute average
    const fetchComments = async () => {
      try {
        const data = await getEventComments(event._id)
        setComments(data || [])
        if (Array.isArray(data) && data.length > 0) {
          const nums = data.map((c: any) => Number(c.rating) || 0).filter((n: number) => n > 0)
          const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
          setAvgRating(avg)
          // Detect if current user already submitted a numeric rating
          if (currentUserId) {
            const already = (data || []).some((c: any) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
            setHasUserRated(Boolean(already))
          } else {
            setHasUserRated(false)
          }
        } else {
          setAvgRating(null)
          setHasUserRated(false)
        }
      } catch (err) {
        console.error('Could not load comments', err)
      }
    }
    fetchComments()
  }, [event])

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

  const isEventsOffice = currentUserType === 'events_office' || currentUserType === 'eventsoffice'
  const canDelete = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
  const isAdmin = currentUserType === 'admin'

  // Allowed user types who can register for events (lowercase to match JWT)
  const allowedUserTypes = ['student', 'staff', 'ta', 'professor']
  const canRegister = currentUserType && allowedUserTypes.includes(currentUserType)
  // Only allow registration for workshops and trips (backend expects those types)
  const canRegisterForEvent = canRegister && (event.eventType === 'workshop' || event.eventType === 'trip')

  // Helper to get display name for any user type
  function getDisplayName(user: User | null): string {
    if (!user) return ''
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const u = user as unknown as { [k: string]: any }
  if (typeof u?.adminName === 'string' && u.adminName) return u.adminName
  if (typeof u?.eventName === 'string' && u.eventName) return u.eventName
  if (typeof u?.companyName === 'string' && u.companyName) return u.companyName
  if (typeof u?.firstName === 'string' && typeof u?.lastName === 'string' && u.firstName && u.lastName) return `${u.firstName} ${u.lastName}`
  if (typeof u?.name === 'string' && u.name) return u.name
  if (typeof u?.email === 'string' && u.email) return u.email
    return 'Unknown'
  }

  // Some event types may not have participants
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const participants: Array<string | { _id?: string }> = Array.isArray((event as unknown as any)?.participants) ? (event as unknown as any).participants : []
  const baseIsRegistered = Boolean(currentUserId && participants.some(
    (id) => typeof id === 'string' ? id === currentUserId : Boolean(id && (id as { _id?: string })._id === currentUserId)
  ))
  // Use local state if it's been set, otherwise use the calculated value
  const isRegistered = localIsRegistered !== null ? localIsRegistered : baseIsRegistered

  // Check if professor is already participating in the workshop
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const professorParticipantIds: Array<string | { _id?: string }> = Array.isArray((event as unknown as any)?.professorParticipants) ? (event as unknown as any).professorParticipants : []
  const isProfessorParticipant = Boolean(currentUserType === 'professor' && currentUserId && professorParticipantIds.some(
    (id) => typeof id === 'string' ? id === currentUserId : Boolean(id && (id as { _id?: string })._id === currentUserId)
  ))

  // Permission: allow commenting only for owners, registered participants, participating professors or admins/events office
  const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'

  // Determine if edit has been requested (some events may have this flag)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editRequestedFlag = !!(event as any)?.editRequested

  // Check if current user is the owner of this workshop
  const ownerIdString = typeof event.ownerId === 'string' 
    ? event.ownerId 
    : (event.ownerId as { _id?: string })?._id
  const isOwner = currentUserId && ownerIdString === currentUserId

  // Now that isOwner is known, finalize allowedToComment
  const allowedToComment = Boolean(isOwner || isRegistered || isProfessorParticipant || isAdminOrEventsOffice)

  useEffect(() => {
    const checkFavoriteStatus = async () => {
      if (!currentUserId) return

      try {
        const response = await getFavorites()
        const favoritesList = Array.isArray((response as any)?.favorites)
          ? (response as any).favorites
          : Array.isArray(response as any)
          ? (response as any)
          : []
        if (favoritesList.some((fav: { _id: string }) => fav._id === event._id)) setIsFavorited(true)
      } catch (error) {
        console.error('Could not fetch user favorites.', error)
      }
    }

    checkFavoriteStatus()
  }, [currentUserId, event._id])

  // Fetch user's registration ID for this event to enable cancellation
  useEffect(() => {
    const fetchUserRegistration = async () => {
      if (!currentUserId || !isRegistered) {
        setUserRegistrationId(null)
        return
      }
      
      try {
        const registrations = await getUserRegistrations() as Array<{
          _id: string
          eventName: string
          eventType: string
        }>
        
        const registration = registrations.find(
          r => r.eventName === event.eventName && r.eventType === event.eventType
        )
        
        if (registration) {
          setUserRegistrationId(registration._id)
        }
      } catch (error) {
        console.error('Failed to fetch user registration:', error)
      }
    }
    
    fetchUserRegistration()
  }, [event.eventName, event.eventType, currentUserId, isRegistered])

  // Sync local registration state with event prop changes
  useEffect(() => {
    // Only update if we haven't set a local override
    if (localIsRegistered === null) {
      setLocalIsRegistered(baseIsRegistered)
    }
  }, [baseIsRegistered, localIsRegistered])

  const handleToggleFavorite = async () => {
    if (!currentUserId || isTogglingFavorite) return

    setIsTogglingFavorite(true)
    const wasFavorited = isFavorited

    // Optimistic update
    setIsFavorited(!wasFavorited)

    try {
      if (wasFavorited) {
        await removeFavorite(event._id)
      } else {
        await addFavorite(event._id)
      }
      if (onFavoriteToggle) {
        onFavoriteToggle()
      }
      if (onEventUpdate) onEventUpdate()
    } catch (error) {
      console.error('Failed to toggle favorite', error)
      // Revert on error
      setIsFavorited(wasFavorited)
      alert('There was an issue updating your favorites. Please try again.')
    } finally {
      setIsTogglingFavorite(false)
    }
  }

  const handleRegister = async () => {
    if (!currentUserId || !canRegisterForEvent) return
    
    setIsRegistering(true)
    setRegistrationError(null)
    setRegistrationSuccess(false)
    
    // Store original state for rollback
    const wasRegistered = isRegistered
    
  try {
      // 1. Get current user details
      const currentUser = await getCurrentUser()
      const name = currentUser?.name ?? ((currentUser?.firstName || currentUser?.lastName) ? `${currentUser?.firstName ?? ''} ${currentUser?.lastName ?? ''}`.trim() : currentUser?.email ?? '')
      const email = currentUser?.email ?? ''
      const studentOrStaffId = currentUser?.gucId ?? currentUser?.studentOrStaffId ?? currentUser?.id ?? currentUser?._id ?? ''

      if (!name || !email || !studentOrStaffId) {
        throw new Error('Your profile is missing required information (name, email, or GUC ID). Please update your profile before registering.')
      }

      // 2. Check if event requires payment (workshop or trip with price > 0)
      const requiresPayment = (event.eventType === 'trip' || event.eventType === 'workshop') && 
                             'price' in event && 
                             event.price !== undefined && 
                             event.price > 0

      if (requiresPayment) {
        // Show payment modal for paid events
        setPaymentRegistrationData({ name, email, studentOrStaffId })
        setShowPaymentModal(true)
        setIsRegistering(false)
        return
      }

      // 3. For free events (workshops/trips with price = 0 or no price), proceed with direct registration
      // OPTIMISTIC UPDATE - Update parent state immediately
      if (onParticipantsUpdate) {
        onParticipantsUpdate(event._id, currentUserId, true)
      }

      // Update local registration state immediately
      setLocalIsRegistered(true)

      await registerForEvent({
        name,
        email,
        studentOrStaffId,
        eventName: event.eventName,
        eventType: event.eventType as 'workshop' | 'trip'
      })
      
      // SUCCESS - Show confirmation
      setRegistrationSuccess(true)
      
      // BACKGROUND SYNC - Refresh data after delay if needed
      setTimeout(() => {
        if (onEventUpdate) {
          onEventUpdate()
          // Reset local state after refresh to trust backend data
          setTimeout(() => {
            setLocalIsRegistered(null)
          }, 500)
        }
      }, 3000) // Refresh after 3 seconds to ensure consistency
      
    } catch (error) {
      // REVERT ON ERROR - Rollback optimistic update
      if (onParticipantsUpdate && !wasRegistered) {
        onParticipantsUpdate(event._id, currentUserId, false)
      }
      // Revert local registration state
      setLocalIsRegistered(false)
      setRegistrationError(error instanceof Error ? error.message : 'Failed to register for event')
    } finally {
      setIsRegistering(false)
    }
  }

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false)
    setPaymentRegistrationData(null)
    setRegistrationSuccess(true)
    
    // Update local registration state immediately
    setLocalIsRegistered(true)
    
    // Update parent state
    if (onParticipantsUpdate && currentUserId) {
      onParticipantsUpdate(event._id, currentUserId, true)
    }
    
    // Refresh after delay
    setTimeout(() => {
      if (onEventUpdate) {
        onEventUpdate()
        // Reset local state after refresh to trust backend data
        setTimeout(() => {
          setLocalIsRegistered(null)
        }, 500)
      }
    }, 1000)
  }

  const handleUnregister = async () => {
    if (!userRegistrationId || isCancelling) return

    // Check if event is at least 14 days away
    if (!event.startTime) {
      alert('Cannot cancel - event date is not available.')
      return
    }
    
    const eventDate = new Date(event.startTime)
    if (isNaN(eventDate.getTime())) {
      alert('Cannot cancel - event date is invalid.')
      return
    }
    
    const now = new Date()
    const timeDiff = eventDate.getTime() - now.getTime()
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24))

    if (daysDiff < 14) {
      alert(`Cannot cancel - event is only ${daysDiff} days away. You can only cancel registrations at least 14 days before the event.`)
      return
    }

    const hasPrice = (event.eventType === 'trip' && 'price' in event && typeof event.price === 'number' && event.price > 0) ||
                     (event.eventType === 'workshop' && 'price' in event && typeof event.price === 'number' && event.price > 0)

    const confirmed = window.confirm(
      `Are you sure you want to cancel your registration for "${event.eventName}"?\n\n` +
      `This event is ${daysDiff} days away.\n\n` +
      (hasPrice ? `Your payment will be refunded to your wallet.` : '')
    )

    if (!confirmed) return

    setIsCancelling(true)
    setRegistrationError(null)

    try {
      const response = await cancelRegistration(userRegistrationId) as {
        success: boolean
        message: string
        refunded: boolean
        refundAmount: number
      }

      // Update local registration state immediately
      setLocalIsRegistered(false)
      setUserRegistrationId(null)

      // Update UI optimistically
      if (onParticipantsUpdate && currentUserId) {
        onParticipantsUpdate(event._id, currentUserId, false)
      }

      alert(response.message)

      // Refresh the page data and reset local state after refresh
      if (onEventUpdate) {
        onEventUpdate()
        // Reset local state after a short delay to let the parent update
        setTimeout(() => {
          setLocalIsRegistered(null)
        }, 500)
      }
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'message' in error) {
        setRegistrationError((error as { message: string }).message)
        alert((error as { message: string }).message)
      } else {
        setRegistrationError('Failed to cancel registration')
        alert('Failed to cancel registration. Please try again.')
      }
    } finally {
      setIsCancelling(false)
    }
  }

  // Helper to refresh comments and recompute average rating
  const refreshCommentsAndAvg = async () => {
    try {
      const data = await getEventComments(event._id)
      setComments(data || [])
      const nums = (data || []).map((c: any) => Number(c.rating) || 0).filter((n: number) => n > 0)
      const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
      setAvgRating(avg)
      if (currentUserId) {
        const already = (data || []).some((c: any) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
        setHasUserRated(Boolean(already))
      } else {
        setHasUserRated(false)
      }
    } catch (err) {
      console.error('Failed to refresh comments', err)
    }
  }

  const handleSubmitRatingOnly = async () => {
    if (!currentUserId) { alert('Please log in to submit a rating'); return }
    if (reviewRating === undefined) { alert('Please select a rating'); return }
    setSubmittingRating(true)
    try {
      // Send rating to server; server will update existing rating if present
      await postEventComment(event._id, { rating: reviewRating })
      await refreshCommentsAndAvg()
      setReviewRating(undefined)
      // mark that user has rated (prevent further ratings)
      setHasUserRated(true)
      if (onEventUpdate) onEventUpdate()
    } catch (err) {
      console.error('Failed to submit rating', err)
      // If backend rejects because user already rated, surface that specifically
      const anyErr = err as any
      const msg = anyErr && anyErr.response && anyErr.response.data && anyErr.response.data.message ? anyErr.response.data.message : (err instanceof Error ? err.message : String(err))
      if (typeof msg === 'string' && msg.toLowerCase().includes('already')) {
        alert('You have already submitted a rating for this event.')
        setHasUserRated(true)
      } else {
        alert('Failed to submit rating. Please try again.')
      }
    } finally {
      setSubmittingRating(false)
    }
  }

  const handleSubmitCommentOnly = async () => {
    if (!currentUserId) { alert('Please log in to submit a comment'); return }
    if (reviewText.trim() === '') { alert('Please write a comment'); return }
    setSubmittingComment(true)
    try {
      await postEventComment(event._id, { text: reviewText.trim() })
      await refreshCommentsAndAvg()
      setReviewText('')
      if (onEventUpdate) onEventUpdate()
    } catch (err) {
      console.error('Failed to submit comment', err)
      alert('Failed to submit comment. Please try again.')
    } finally {
      setSubmittingComment(false)
    }
  }

  

  // Events Office actions (approve/publish/reject/make pending/unpublish/request edit)
  const handleApproveWorkshop = async () => {
    try {
      await approveWorkshop(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Workshop approved successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to approve workshop: ${msg}`)
    }
  }

  const handlePublishWorkshop = async () => {
    try {
      await publishWorkshop(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Workshop published successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to publish workshop: ${msg}`)
    }
  }

  const handleRejectWorkshop = async () => {
    try {
      await rejectWorkshop(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Workshop rejected successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to reject workshop: ${msg}`)
    }
  }

  const handleMakePendingWorkshop = async () => {
    try {
      await makePendingWorkshop(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Workshop set to pending successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to make workshop pending: ${msg}`)
    }
  }

  const handleUnpublishWorkshop = async () => {
    try {
      await unpublishWorkshop(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Workshop unpublished successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to unpublish workshop: ${msg}`)
    }
  }

  const handleRequestWorkshopEdit = async () => {
    try {
      await requestWorkshopEdit(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Edit request sent to workshop creator successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to request edit: ${msg}`)
    }
  }

  const handleUnrequestWorkshopEdit = async () => {
    try {
      await unrequestWorkshopEdit(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Edit request cancelled successfully')
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      alert(`Failed to cancel edit request: ${msg}`)
    }
  }

  const handleSendCertificates = async () => {
    if (!confirm(`Send certificates to all participants of "${event.eventName}"?`)) return
    
    setIsSendingCertificates(true)
    setCertificateMessage(null)
    
    try {
      const response = await sendWorkshopCertificates(event._id) as { successCount: number; failureCount: number; totalParticipants: number }
      const { successCount, failureCount, totalParticipants } = response
      
      if (failureCount === 0) {
        setCertificateMessage(`✅ Successfully sent ${successCount} certificate(s)!`)
      } else {
        setCertificateMessage(`⚠️ Sent ${successCount}/${totalParticipants} certificates. ${failureCount} failed.`)
      }
      
      // Trigger refresh to hide the button
      if (onEventUpdate) onEventUpdate()
      
      // Clear message after 5 seconds
      setTimeout(() => setCertificateMessage(null), 5000)
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      setCertificateMessage(`❌ Failed to send certificates: ${msg}`)
      setTimeout(() => setCertificateMessage(null), 5000)
    } finally {
      setIsSendingCertificates(false)
    }
  }

  const handleToggleParticipantsList = async () => {
    if (!showParticipantsList) {
      // Load participants when opening
      if (event.eventType === 'workshop' && 'participants' in event && event.participants) {
        setLoadingParticipants(true)
        try {
          const participantDetails = await Promise.all(
            event.participants.map(async (participantId) => {
              try {
                return await getUserById(participantId)
              } catch (error) {
                console.error(`Failed to fetch participant ${participantId}:`, error)
                return null
              }
            })
          )
          setWorkshopParticipants(participantDetails.filter((p): p is User => p !== null))
        } catch (error) {
          console.error('Error loading participants:', error)
        } finally {
          setLoadingParticipants(false)
        }
      }
    }
    setShowParticipantsList(!showParticipantsList)
  }

  const handleDeleteEvent = async () => {
    if (!confirm(`Are you sure you want to delete the event "${event.eventName}"? This action cannot be undone.`)) return
    try {
      await deleteEvent(event._id)
      if (onEventUpdate) onEventUpdate()
      alert('Event deleted successfully')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      alert(`Failed to delete event: ${msg}`)
    }
  }

  const handleEditTrip = () => {
    // Check if trip has already started
    const start = new Date(event.startTime)
    const isPast = start.getTime() < Date.now()
    
    if (isPast) {
      alert('Cannot edit a trip that has already started')
      return
    }
    
    setShowEditTripModal(true)
  }

  const handleEditBazaar = () => {
    // Check if bazaar has already started
    const start = new Date(event.startTime)
    const isPast = start.getTime() < Date.now()
    
    if (isPast) {
      alert('Cannot edit a bazaar that has already started')
      return
    }
    
    // Navigate to the edit bazaar page
    navigate(`/events-office/bazaars/edit/${event._id}`)
  }

  const handleEditWorkshop = () => {
    // Check if workshop has already started
    const start = new Date(event.startTime)
    const isPast = start.getTime() < Date.now()
    
    if (isPast) {
      alert('Cannot edit a workshop that has already started')
      return
    }
    
    setShowEditWorkshopModal(true)
  }

  // Archive button logic
  const isPastEvent = new Date(event.startTime) <= new Date();
  const isArchived = Boolean(event.archived);
  const showArchiveButton = isEventsOffice && isPastEvent && !isArchived;

  const handleArchiveEvent = async () => {
    if (!window.confirm('Are you sure you want to archive this event?')) return;
    try {
      await import('../../api/events').then(api => api.archiveEvent(event._id));
      if (onEventUpdate) onEventUpdate();
      alert('Event archived successfully.');
    } catch (err) {
      alert('Failed to archive event.');
    }
  };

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
            {isOwner && event.eventType === 'workshop' && (
              <span className="px-2 py-1 text-xs font-medium rounded bg-green-600 text-white">
                Owner
              </span>
            )}
            {((isOwner || isEventsOffice) && editRequestedFlag && event.eventType === 'workshop') && (
              <span className="px-2 py-1 text-xs font-medium rounded bg-orange-500 text-white animate-pulse">
                Edit Requested
              </span>
            )}
            {event.eventType === 'workshop' && event.status && (
              <span className={`px-2 py-1 text-xs font-medium rounded ${
                event.status === 'published' ? 'bg-green-700 text-white' :
                event.status === 'approved' ? 'bg-blue-700 text-white' :
                event.status === 'rejected' ? 'bg-red-700 text-white' :
                event.status === 'pending' ? 'bg-yellow-700 text-white' :
                'bg-gray-700 text-white'
              }`}>
                {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isUpcoming && canRegister && (
            <button
              onClick={handleToggleFavorite}
              disabled={isTogglingFavorite}
              className={`p-2 rounded-full transition-colors duration-200 ${
                isTogglingFavorite
                  ? 'text-gray-500 cursor-not-allowed'
                  : isFavorited
                  ? 'text-red-500 hover:bg-red-500/10'
                  : 'text-gray-400 hover:text-red-500 hover:bg-red-500/10'
              }`}
              title={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
            >
              <svg className="w-6 h-6" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.66l1.318-1.342a4.5 4.5 0 116.364 6.364L12 20.682l-7.682-7.682a4.5 4.5 0 010-6.364z" />
              </svg>
            </button>
          )}
          {!isUpcoming && (
            <span className="px-3 py-1 text-xs font-medium bg-gray-700/50 text-gray-300 rounded-full border border-gray-600">
              Past Event
            </span>
          )}
          {showArchiveButton && (
            <button
              onClick={handleArchiveEvent}
              className="px-3 py-1 text-xs font-medium rounded bg-red-600 text-white ml-2 hover:bg-red-700 transition-colors"
              title="Archive Event"
            >
              Archive
            </button>
          )}
        </div>
      </div>

      <p className="text-gray-300 mb-4">{event.description}</p>

      {/* Reviews / Ratings */}
      <div className="mt-4 mb-4 border-t border-[#271E37] pt-4">
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-yellow-400">
              {avgRating ? (
                <>
                  {renderStars(avgRating, 'w-4 h-4')}
                </>
              ) : (
                <span className="text-gray-400">No ratings yet</span>
              )}
            </div>
            <div className="text-sm text-gray-400">{comments.length} comment{comments.length !== 1 ? 's' : ''}</div>
          </div>
          {/* Rating is submitted via the comment form; users open "Add Comment & Rate" to rate or comment */}

          {allowedToComment && currentUserId && (
            <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const next = !showRatingForm
                    if (next) {
                      // prefill the rating select with user's existing rating if present
                      const userEntry = comments.find((c: any) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
                      if (userEntry) setReviewRating(Number(userEntry.rating))
                    } else {
                      setReviewRating(undefined)
                    }
                    setShowRatingForm(next)
                  }}
                  className={`px-3 py-1 bg-[#a78bfa] text-white rounded-lg text-sm ${showRatingForm ? 'bg-opacity-90' : ''}`}
                  title={showRatingForm ? 'Cancel' : (hasUserRated ? 'Change your rating' : 'Rate this event')}
                >
                  {showRatingForm ? 'Cancel' : (hasUserRated ? 'Change Rating' : 'Rate')}
                </button>
                {hasUserRated && (
                  <div className="text-sm text-gray-300">(You have rated this event)</div>
                )}
              <button onClick={() => setShowReviewForm(s => !s)} className="px-3 py-1 bg-[#271E37] text-[#a78bfa] rounded-lg border border-[#a78bfa] text-sm">
                {showReviewForm ? 'Cancel' : 'Comment'}
              </button>
            </div>
          )}
        </div>

        {showRatingForm && allowedToComment && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <label className="text-gray-300 text-sm">Rate</label>
              <select value={reviewRating ?? ''} onChange={e => setReviewRating(e.target.value ? Number(e.target.value) : undefined)} className="px-2 py-1 bg-[#1a1629] border border-[#271E37] rounded text-gray-200">
                <option value="">Select</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
              <button type="button" disabled={submittingRating || reviewRating === undefined} onClick={handleSubmitRatingOnly} className="px-4 py-2 bg-[#a78bfa] text-white rounded disabled:opacity-60">
                {submittingRating ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </div>
        )}

        {showReviewForm && allowedToComment && (
          <div className="mb-4">
            <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Write a short comment" className="w-full mb-3 px-3 py-2 rounded bg-[#17121f] border border-[#271E37] text-gray-200" />

            <div className="flex items-center gap-2">
              <button type="button" disabled={submittingComment || reviewText.trim() === ''} onClick={handleSubmitCommentOnly} className="px-4 py-2 bg-[#22c55e] text-white rounded disabled:opacity-60">
                {submittingComment ? 'Submitting...' : 'Submit Comment'}
              </button>
            </div>
          </div>
        )}

        {/* List of comments */}
        {comments.length > 0 && (
          <div className="space-y-3">
            {comments.map(c => (
              <div key={c._id} className="bg-[#17121f] p-3 rounded border border-[#271E37]">
                <div className="flex items-center justify-between">
                  <div className="text-gray-200 font-medium">{c.user?.firstName || c.user?.name || c.user?.email || 'User'}</div>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-yellow-400">{c.rating ? renderStars(c.rating, 'w-4 h-4') : null}</div>
                    {isAdmin && (
                      <button onClick={async () => {
                        if (!confirm('Remove comment text? This will preserve the numeric rating.')) return
                        try {
                          await deleteEventComment(event._id, c._id)
                          const data = await getEventComments(event._id)
                          setComments(data || [])
                          const nums = data.map((cc: any) => Number(cc.rating) || 0).filter((n: number) => n > 0)
                          const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
                          setAvgRating(avg)
                          if (onEventUpdate) onEventUpdate()
                        } catch (err) {
                          console.error('Failed to delete comment', err)
                          alert('Failed to remove comment text. Please try again.')
                        }
                      }} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                {c.text && <div className="text-gray-300 mt-2">{c.text}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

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
          {professorParticipants.length > 0 && (
            <div className="bg-[#271E37]/30 p-4 rounded-lg mt-4">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Participating Professors</p>
              <div className="space-y-2">
                {professorParticipants.map((professor) => (
                  <div key={professor._id} className="flex items-center gap-2 text-gray-200">
                    <svg className="w-4 h-4 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>{getDisplayName(professor)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Participants List - Only for Professor who owns the workshop */}
          {isOwner && currentUserType === 'professor' && 'participants' in event && (
            <div className="bg-[#271E37]/30 p-4 rounded-lg mt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Workshop Participants</p>
                  <p className="text-gray-200 text-sm">
                    {event.participants?.length || 0} / {event.capacity} spots filled
                    {event.capacity - (event.participants?.length || 0) > 0 && (
                      <span className="text-green-400 ml-2">
                        ({event.capacity - (event.participants?.length || 0)} spots remaining)
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={handleToggleParticipantsList}
                  className="text-[#a78bfa] hover:text-[#8b5cf6] transition-colors text-sm font-medium flex items-center gap-1"
                >
                  {showParticipantsList ? 'Hide' : 'View'} List
                  <svg 
                    className={`w-4 h-4 transition-transform ${showParticipantsList ? 'rotate-180' : ''}`}
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
              
              {showParticipantsList && (
                <div className="mt-3 border-t border-[#271E37] pt-3">
                  {loadingParticipants ? (
                    <div className="text-center text-gray-400 py-4">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#a78bfa]"></div>
                      <p className="mt-2 text-sm">Loading participants...</p>
                    </div>
                  ) : workshopParticipants.length > 0 ? (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {workshopParticipants.map((participant, index) => (
                        <div key={participant._id} className="flex items-center gap-3 text-gray-200 bg-[#1a1425] p-2 rounded">
                          <span className="text-gray-400 text-xs w-6">{index + 1}.</span>
                          <svg className="w-4 h-4 text-[#a78bfa] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <div className="flex-1">
                            <p className="font-medium">{getDisplayName(participant)}</p>
                            <p className="text-xs text-gray-400">{participant.email}</p>
                            {participant.role && (
                              <span className="text-xs text-[#a78bfa] capitalize">{participant.role}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm text-center py-4">No participants registered yet</p>
                  )}
                </div>
              )}
            </div>
          )}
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
          {professorParticipants.length > 0 && (
            <div className="bg-[#271E37]/30 p-4 rounded-lg mt-4">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Participating Professors</p>
              <div className="space-y-2">
                {professorParticipants.map((professor) => (
                  <div key={professor._id} className="flex items-center gap-2 text-gray-200">
                    <svg className="w-4 h-4 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>{getDisplayName(professor)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
                        <button
                          onClick={handleUnregister}
                          disabled={isCancelling}
                          className="px-4 py-2 bg-green-600 hover:bg-red-600 text-white rounded-lg flex items-center gap-2 transition-colors duration-200 cursor-pointer"
                          title="Click to unregister (if event is 14+ days away)"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          {isCancelling ? 'Cancelling...' : 'Registered (Click to Cancel)'}
                        </button>
              ) : isProfessorParticipant ? (
                <div className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Participating
                </div>
              ) : canRegisterForEvent ? (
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
                <div></div>
              )}
              
              {/* Edit button for Trips - only for events_office */}
              {isEventsOffice && event.eventType === 'trip' && (
                <button
                  onClick={handleEditTrip}
                  className="text-blue-400 hover:text-blue-300 hover:bg-blue-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-blue-800 border-opacity-30"
                  title="Edit Trip"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )}
              
              {/* Archive button for Events Office, past events, not archived */}
              {showArchiveButton && (
                <button
                  onClick={handleArchiveEvent}
                  className="text-red-400 hover:text-red-300 hover:bg-red-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-red-800 border-opacity-30"
                  title="Archive Event"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                  </svg>
                  Archive
                </button>
              )}
              
              
              {/* Edit button for Bazaars - only for events_office */}
              {isEventsOffice && event.eventType === 'bazaar' && (
                <button
                  onClick={handleEditBazaar}
                  className="text-blue-400 hover:text-blue-300 hover:bg-blue-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-blue-800 border-opacity-30"
                  title="Edit Bazaar"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )}
                {isEventsOffice && event.eventType === 'bazaar' && (
                  <button
                    onClick={async () => {
                      setQrModalOpen(true)
                      setQrLoading(true)
                      setQrError(null)
                      setQrDataUrl(null)
                      try {
                        const res = await getBazaarQRCode(event._id)
                        setQrDataUrl(res.qrDataUrl)
                      } catch (err) {
                        console.error('Failed to load QR', err)
                        setQrError('Failed to generate QR code')
                      } finally {
                        setQrLoading(false)
                      }
                    }}
                    className="text-green-400 hover:text-green-300 hover:bg-green-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-green-800 border-opacity-30"
                    title="Generate QR Code"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
                    </svg>
                  </button>
                )}
              
              {/* Edit button for Workshops - only for professors who own them */}
              {isOwner && event.eventType === 'workshop' && currentUserType === 'professor' && (
                <button
                  onClick={handleEditWorkshop}
                  className="text-blue-400 hover:text-blue-300 hover:bg-blue-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-blue-800 border-opacity-30"
                  title="Edit Workshop"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )}
              
              {/* Events Office small action buttons for workshops */}
              {isEventsOffice && event.eventType === 'workshop' && (
                <div className="flex items-center gap-2">
                  {(event.status === 'pending' || !event.status || event.status === 'rejected') && (
                    <button
                      onClick={handleApproveWorkshop}
                      className="text-green-400 hover:text-green-300 transition-colors p-1"
                      title="Approve Workshop"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  )}

                  {event.status === 'approved' && (
                    <button
                      onClick={handlePublishWorkshop}
                      className="text-[#a78bfa] hover:text-white transition-colors px-3 py-1 bg-[#271E37] rounded-lg border border-[#a78bfa] text-xs"
                      title="Publish Workshop"
                    >
                      Publish
                    </button>
                  )}

                  {(event.status === 'pending' || !event.status || event.status === 'approved') && (
                    <button
                      onClick={handleRejectWorkshop}
                      className="text-red-400 hover:text-red-300 transition-colors p-1"
                      title="Reject Workshop"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              )}
              {/* Delete button - only for admin or events_office */}
              {canDelete && (
                <button
                  onClick={handleDeleteEvent}
                  className="text-orange-400 hover:text-orange-300 hover:bg-orange-900 hover:bg-opacity-30 transition-colors p-1 rounded-lg border border-orange-800 border-opacity-30"
                  title={`Delete ${event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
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
      
      {/* Events Office bottom actions: Make Pending, Unpublish, Request Edit */}
      {isEventsOffice && event.eventType === 'workshop' && (event.status === 'rejected' || event.status === 'approved') && (
        <div className="mt-3 flex justify-end">
          <button 
            onClick={handleMakePendingWorkshop}
            className="text-yellow-400 hover:text-yellow-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-yellow-400 text-xs" 
            title="Make Pending"
          >
            Make Pending
          </button>
        </div>
      )}

      {isEventsOffice && event.eventType === 'workshop' && event.status === 'published' && (
        <div className="mt-3 flex justify-end">
          <button 
            onClick={handleUnpublishWorkshop}
            className="text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-blue-400 text-xs" 
            title="Unpublish Workshop"
          >
            Unpublish
          </button>
        </div>
      )}
  {isEventsOffice && event.eventType === 'workshop' && !editRequestedFlag && (
        <div className="mt-3 flex justify-end">
          <button 
            onClick={handleRequestWorkshopEdit}
            className="text-purple-400 hover:text-purple-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-purple-400 text-xs" 
            title="Request Edit from Creator"
          >
            Request Edit
          </button>
        </div>
      )}
      
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50" onClick={() => setQrModalOpen(false)}></div>
          <div className="relative bg-[#1a1629] rounded-xl p-6 max-w-md w-full border border-[#271E37]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-[#a78bfa]">Bazaar QR Code</h3>
              <button onClick={() => setQrModalOpen(false)} className="text-gray-300">Close</button>
            </div>
            <div className="min-h-[200px] flex items-center justify-center">
              {qrLoading && <p className="text-gray-300">Generating QR code...</p>}
              {qrError && <p className="text-red-400">{qrError}</p>}
              {qrDataUrl && (
                <div className="text-center">
                  <img src={qrDataUrl} alt="Bazaar QR" className="mx-auto mb-3" />
                  <a href={qrDataUrl} download={`bazaar-${event._id}-qr.png`} className="inline-block bg-[#7c3aed] text-white px-4 py-2 rounded">Download PNG</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {isEventsOffice && event.eventType === 'workshop' && editRequestedFlag && (
        <div className="mt-3 flex justify-end">
          <button 
            onClick={handleUnrequestWorkshopEdit}
            className="text-orange-400 hover:text-orange-300 transition-colors px-2 py-1 bg-[#271E37] rounded border border-orange-400 text-xs" 
            title="Cancel Edit Request"
          >
            Cancel Edit Request
          </button>
        </div>
      )}

      {/* Send Certificates Button - Only for Events Office on finished workshops that haven't had certificates sent */}
      {isEventsOffice && 
       event.eventType === 'workshop' && 
       new Date(event.endTime) < new Date() && 
       !('certificatesSent' in event && event.certificatesSent) &&
       'participants' in event && Array.isArray(event.participants) && event.participants.length > 0 && (
        <div className="mt-3">
          {certificateMessage && (
            <div className={`mb-2 p-2 rounded text-sm ${
              certificateMessage.includes('✅') ? 'bg-green-900/30 text-green-300' :
              certificateMessage.includes('⚠️') ? 'bg-yellow-900/30 text-yellow-300' :
              'bg-red-900/30 text-red-300'
            }`}>
              {certificateMessage}
            </div>
          )}
          <div className="flex justify-end">
            <button 
              onClick={handleSendCertificates}
              disabled={isSendingCertificates}
              className="text-green-400 hover:text-green-300 transition-colors px-3 py-1 bg-[#271E37] rounded border border-green-400 text-xs disabled:opacity-50 disabled:cursor-not-allowed" 
              title="Send certificates to all participants"
            >
              {isSendingCertificates ? 'Sending...' : '📜 Send Certificates'}
            </button>
          </div>
        </div>
      )}
      
      {/* Trip Edit Modal */}
      {event.eventType === 'trip' && (
        <ManageTrips
          isOpen={showEditTripModal}
          selectedTrip={event}
          onClose={() => {
            setShowEditTripModal(false)
            if (onEventUpdate) onEventUpdate()
          }}
        />
      )}
      
      {/* Workshop Edit Modal - for professors who own the workshop */}
      {event.eventType === 'workshop' && showEditWorkshopModal && (
        <EditWorkshopModal
          isOpen={showEditWorkshopModal}
          workshop={event}
          onClose={() => {
            setShowEditWorkshopModal(false)
            if (onEventUpdate) onEventUpdate()
          }}
        />
      )}

      {/* Payment Modal for Workshops and Trips with price > 0 */}
      {showPaymentModal && paymentRegistrationData && (event.eventType === 'trip' || event.eventType === 'workshop') && 'price' in event && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false)
            setPaymentRegistrationData(null)
          }}
          eventId={event._id}
          eventName={event.eventName}
          amount={event.price || 0}
          registrationData={paymentRegistrationData}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  )
}

// Workshop Edit Modal Component
interface EditWorkshopModalProps {
  isOpen: boolean
  workshop: Event
  onClose: () => void
}

function EditWorkshopModal({ isOpen, workshop, onClose }: EditWorkshopModalProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workshopData = workshop as any
  
  const [formData, setFormData] = useState({
    eventName: workshop.eventName || '',
    location: workshop.location || '',
    description: workshop.description || '',
    startTime: '',
    endTime: '',
    registrationDeadline: '',
    fullAgenda: workshopData.fullAgenda || '',
    faculty: workshopData.faculty || '',
    budget: workshopData.budget?.toString() || '',
    fundingSource: workshopData.fundingSource || '',
    extraResources: workshopData.extraResources || '',
    capacity: workshopData.capacity?.toString() || '',
    price: workshopData.price?.toString() || '0', // Optional price field
    professorParticipants: workshopData.professorParticipants || []
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [professors, setProfessors] = useState<Professor[]>([])
  const [loadingProfessors, setLoadingProfessors] = useState(false)

  // Fetch all professors
  useEffect(() => {
    const fetchProfessors = async () => {
      setLoadingProfessors(true)
      try {
        const response = await getAllProfessors()
        setProfessors(response.professors || [])
      } catch (err) {
        console.error('Error fetching professors:', err)
      } finally {
        setLoadingProfessors(false)
      }
    }
    
    if (isOpen) {
      fetchProfessors()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    
    // Format dates for datetime-local inputs
    const formatDateTime = (dateStr: string | Date) => {
      const date = new Date(dateStr)
      const pad = (n: number) => n.toString().padStart(2, '0')
      const yyyy = date.getFullYear()
      const mm = pad(date.getMonth() + 1)
      const dd = pad(date.getDate())
      const hh = pad(date.getHours())
      const min = pad(date.getMinutes())
      return `${yyyy}-${mm}-${dd}T${hh}:${min}`
    }

    setFormData({
      eventName: workshop.eventName || '',
      location: workshop.location || '',
      description: workshop.description || '',
      startTime: formatDateTime(workshop.startTime),
      endTime: formatDateTime(workshop.endTime),
      registrationDeadline: formatDateTime(workshop.registrationDeadline),
      fullAgenda: workshopData.fullAgenda || '',
      faculty: workshopData.faculty || '',
      budget: workshopData.budget?.toString() || '',
      fundingSource: workshopData.fundingSource || '',
      extraResources: workshopData.extraResources || '',
      capacity: workshopData.capacity?.toString() || '',
      price: workshopData.price?.toString() || '0',
      professorParticipants: workshopData.professorParticipants || []
    })
  }, [isOpen, workshop, workshopData])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    try {
      const updateData = {
        eventName: formData.eventName,
        location: formData.location,
        description: formData.description,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
        registrationDeadline: new Date(formData.registrationDeadline).toISOString(),
        fullAgenda: formData.fullAgenda,
        faculty: formData.faculty,
        budget: Number(formData.budget),
        fundingSource: formData.fundingSource,
        extraResources: formData.extraResources,
        capacity: Number(formData.capacity),
        price: formData.price ? Number(formData.price) : 0, // Include price in update
        professorParticipants: formData.professorParticipants.map((p: string | { _id: string }) => 
          typeof p === 'string' ? p : p._id
        )
      }

      await updateWorkshop(workshop._id, updateData)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update workshop')
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a1629] rounded-xl shadow-xl border border-[#a78bfa] w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#1a1629] border-b border-[#271E37] p-6 flex justify-between items-center">
          <h3 className="text-2xl font-bold text-[#a78bfa]">Edit Workshop</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-500 rounded text-red-200">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-gray-300 mb-2">Workshop Name *</label>
              <input
                type="text"
                name="eventName"
                value={formData.eventName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Location *</label>
              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              >
                <option value="">Select Location</option>
                <option value="GUC Cairo">GUC Cairo</option>
                <option value="GUC Berlin">GUC Berlin</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows={3}
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 mb-2">Start Time *</label>
                <input
                  type="datetime-local"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2">End Time *</label>
                <input
                  type="datetime-local"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Registration Deadline *</label>
              <input
                type="datetime-local"
                name="registrationDeadline"
                value={formData.registrationDeadline}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Full Agenda *</label>
              <textarea
                name="fullAgenda"
                value={formData.fullAgenda}
                onChange={handleChange}
                required
                rows={4}
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Faculty *</label>
              <input
                type="text"
                name="faculty"
                value={formData.faculty}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Participating Professors</label>
              {loadingProfessors ? (
                <div className="text-gray-400 text-sm">Loading professors...</div>
              ) : (
                <div className="bg-[#271E37] border border-[#3b2a5e] rounded-lg p-3 max-h-48 overflow-y-auto">
                  {professors.length === 0 ? (
                    <div className="text-gray-400 text-sm">No professors available</div>
                  ) : (
                    professors.map((prof) => {
                      const profId = typeof prof === 'object' && '_id' in prof ? prof._id : prof
                      const isSelected = formData.professorParticipants.some((p: string | { _id: string }) => 
                        typeof p === 'string' ? p === profId : p._id === profId
                      )
                      
                      return (
                        <label key={profId} className="flex items-center gap-2 py-2 hover:bg-[#3b2a5e]/30 px-2 rounded cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData(prev => ({
                                  ...prev,
                                  professorParticipants: [...prev.professorParticipants, profId]
                                }))
                              } else {
                                setFormData(prev => ({
                                  ...prev,
                                  professorParticipants: prev.professorParticipants.filter((p: string | { _id: string }) => 
                                    typeof p === 'string' ? p !== profId : p._id !== profId
                                  )
                                }))
                              }
                            }}
                            className="rounded border-gray-400 text-[#a78bfa] focus:ring-[#a78bfa]"
                          />
                          <span className="text-gray-200">
                            {prof.firstName} {prof.lastName} ({prof.email})
                          </span>
                        </label>
                      )
                    })
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 mb-2">Budget *</label>
                <input
                  type="number"
                  name="budget"
                  value={formData.budget}
                  onChange={handleChange}
                  required
                  min="0"
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2">Funding Source *</label>
                <input
                  type="text"
                  name="fundingSource"
                  value={formData.fundingSource}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Extra Resources</label>
              <textarea
                name="extraResources"
                value={formData.extraResources}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 mb-2">Capacity *</label>
                <input
                  type="number"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleChange}
                  required
                  min="1"
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2">Price (USD)</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  min="0"
                  max="999999.99"
                  step="0.01"
                  className="w-full px-4 py-2 rounded-lg bg-[#271E37] border border-[#3b2a5e] text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  placeholder="0.00 (free)"
                />
                <p className="text-xs text-gray-400 mt-1">Max: $999,999.99</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-lg bg-[#a78bfa] hover:bg-[#8b5cf6] disabled:bg-gray-600 text-white transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}