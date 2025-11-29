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
import { useTheme } from '@mui/material/styles'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Avatar from '@mui/material/Avatar'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Checkbox from '@mui/material/Checkbox'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Alert from '@mui/material/Alert'
import Rating from '@mui/material/Rating'
import CircularProgress from '@mui/material/CircularProgress'
import Badge from '@mui/material/Badge'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import PersonIcon from '@mui/icons-material/Person'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import CardMedia from '@mui/material/CardMedia'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import EditIcon from '@mui/icons-material/Edit'
import ArchiveIcon from '@mui/icons-material/Archive'
import CloseIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/Delete'
import Grid from '@mui/material/Grid'
import Menu from '@mui/material/Menu'
import useMediaQuery from '@mui/material/useMediaQuery'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import SchoolIcon from '@mui/icons-material/School'
import StorefrontIcon from '@mui/icons-material/Storefront'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'

interface EventCardProps {
  event: Event
  onParticipantsUpdate?: (eventId: string, userId: string, isRegistering: boolean) => void
  onEventUpdate?: () => void
  onFavoriteToggle?: () => void
}

const EVENT_TYPE_IMAGES: Record<string, string> = {
  workshop: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=900&q=80',
  trip: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  bazaar: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
  booth: 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=900&q=80',
  conference: 'https://images.unsplash.com/photo-1503424886307-b090341d25d1?auto=format&fit=crop&w=900&q=80',
  default: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80'
}

const getEventImage = (eventType?: string) => {
  const normalized = eventType?.toLowerCase() ?? ''
  return EVENT_TYPE_IMAGES[normalized] || EVENT_TYPE_IMAGES.default
}

interface EventComment {
  _id?: string
  rating?: number
  text?: string
  user?: { _id?: string; firstName?: string; name?: string; email?: string }
  userId?: string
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
  const [comments, setComments] = useState<EventComment[]>([])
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
  const [expandedDescription, setExpandedDescription] = useState(false)
  const [expandedCardOpen, setExpandedCardOpen] = useState(false)
  const [actionsAnchorEl, setActionsAnchorEl] = useState<HTMLElement | null>(null)
  const isUpcoming = new Date(event.startTime) > new Date()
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

  
  // Derived current user values for useEffects that run early
  const currentUserInfo = getCurrentUserInfo()
  const currentUserId = currentUserInfo?.id
  const currentUserType = currentUserInfo?.userType

  // Helper to render star icons for ratings (rounded)
// removed renderStars helper in favor of MUI Rating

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
          const nums = (data as EventComment[]).map((c) => Number(c.rating) || 0).filter((n: number) => n > 0)
          const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
          setAvgRating(avg)
          // Detect if current user already submitted a numeric rating
          if (currentUserId) {
            const already = ((data as EventComment[]) || []).some((c) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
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
  }, [event, currentUserId])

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
  const u = user as unknown as Record<string, unknown>
  if (u && typeof u.adminName === 'string' && u.adminName) return u.adminName as string
  if (typeof u?.eventName === 'string' && u.eventName) return u.eventName
  if (typeof u?.companyName === 'string' && u.companyName) return u.companyName
  if (typeof u?.firstName === 'string' && typeof u?.lastName === 'string' && u.firstName && u.lastName) return `${u.firstName} ${u.lastName}`
  if (typeof u?.name === 'string' && u.name) return u.name
  if (typeof u?.email === 'string' && u.email) return u.email
    return 'Unknown'
  }

  // Some event types may not have participants
  const participants: Array<string | { _id?: string }> = Array.isArray(((event as unknown) as { participants?: Array<string|{ _id?: string }> })?.participants) ? (((event as unknown) as { participants: Array<string | { _id?: string }> }).participants) : []
  const baseIsRegistered = Boolean(currentUserId && participants.some(
    (id) => typeof id === 'string' ? id === currentUserId : Boolean(id && (id as { _id?: string })._id === currentUserId)
  ))
  // Use local state if it's been set, otherwise use the calculated value
  const isRegistered = localIsRegistered !== null ? localIsRegistered : baseIsRegistered

  // Check if professor is already participating in the workshop
  const professorParticipantIds: Array<string | { _id?: string }> = Array.isArray(((event as unknown) as { professorParticipants?: Array<string|{ _id?: string }> })?.professorParticipants) ? (((event as unknown) as { professorParticipants: Array<string | { _id?: string }> }).professorParticipants) : []
  const isProfessorParticipant = Boolean(currentUserType === 'professor' && currentUserId && professorParticipantIds.some(
    (id) => typeof id === 'string' ? id === currentUserId : Boolean(id && (id as { _id?: string })._id === currentUserId)
  ))

  // Permission: allow commenting only for owners, registered participants, participating professors or admins/events office
  const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'

  // Determine if edit has been requested (some events may have this flag)
  const editRequestedFlag = !!(((event as unknown) as { editRequested?: boolean })?.editRequested)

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
        const responseUnknown: unknown = response
        let favoritesList: Array<{ _id?: string }> = []
        if (responseUnknown && typeof responseUnknown === 'object') {
          const r = responseUnknown as Record<string, unknown>
          if (Array.isArray(r.favorites)) favoritesList = r.favorites as Array<{ _id?: string }>
        }
        if (Array.isArray(responseUnknown)) favoritesList = responseUnknown as Array<{ _id?: string }>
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

  const renderRegistrationControls = () => {
    if (!isUpcoming) return null

    if (registrationSuccess) {
      return (
        <Chip
          icon={<CheckCircleIcon />}
          label="Registered Successfully"
          color="success"
          variant="filled"
        />
      )
    }

    if (isRegistered) {
      return (
        <Button
          onClick={handleUnregister}
          disabled={isCancelling}
          variant="contained"
          color="success"
          startIcon={<CheckCircleIcon />}
          sx={{
            ...pillButtonSx,
            boxShadow: '0 12px 25px rgba(46, 125, 50, 0.35)',
            '&:hover': { boxShadow: '0 18px 35px rgba(46, 125, 50, 0.45)' }
          }}
          title="Click to unregister (if event is 14+ days away)"
        >
          {isCancelling ? <CircularProgress size={16} color="inherit" /> : 'Registered (Click to Cancel)'}
        </Button>
      )
    }

    if (isProfessorParticipant) {
      return (
        <Chip
          icon={<PersonIcon />}
          label="Participating"
          color="primary"
          variant="filled"
        />
      )
    }

    if (canRegisterForEvent) {
      return (
        <Button
          onClick={handleRegister}
          disabled={isRegistering}
          variant="contained"
          color="primary"
          startIcon={isRegistering ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
          sx={gradientButtonSx}
        >
          {isRegistering ? 'Registering...' : 'Register Now'}
        </Button>
      )
    }

    return null
  }

  // Helper to refresh comments and recompute average rating
  const refreshCommentsAndAvg = async () => {
    try {
      const data = await getEventComments(event._id)
      setComments(data || [])
      const nums = ((data || []) as EventComment[]).map((c) => Number(c.rating) || 0).filter((n: number) => n > 0)
      const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
      setAvgRating(avg)
      if (currentUserId) {
        const already = ((data || []) as EventComment[]).some((c) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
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
      let msg = ''
      if (err && typeof err === 'object') {
        const maybeResponse = (err as Record<string, unknown>).response
        if (maybeResponse && typeof maybeResponse === 'object') {
          const maybeData = (maybeResponse as Record<string, unknown>).data
          if (maybeData && typeof maybeData === 'object' && 'message' in maybeData) msg = String((maybeData as Record<string, unknown>).message)
        }
      }
      if (!msg) msg = err instanceof Error ? err.message : String(err)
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
      console.error('Failed to archive event', err);
      alert('Failed to archive event.');
    }
  };

  const theme = useTheme()
  const isSmall = useMediaQuery(theme.breakpoints.down('sm'))
  const pillButtonSx = {
    borderRadius: 999,
    textTransform: 'none',
    fontWeight: 600,
    px: 3
  }
  const gradientButtonSx = {
    ...pillButtonSx,
    backgroundImage: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary?.main ?? theme.palette.primary.light})`,
    boxShadow: '0 12px 25px rgba(0,0,0,0.25)',
    '&:hover': {
      boxShadow: '0 18px 35px rgba(0,0,0,0.35)',
      opacity: 0.95
    }
  }
  const registrationControls = renderRegistrationControls()
  
  return (
    <>
      {/* Compact summary card - click to open full details */}
      {!expandedCardOpen && (
        <Card
          onClick={() => setExpandedCardOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setExpandedCardOpen(true) }}
          role="button"
          tabIndex={0}
          sx={{
            p: 1,
            mb: 2,
            cursor: 'pointer',
            height: 'auto',
            display: 'flex',
            gap: 2,
            alignItems: 'center',
            border: '1px solid rgba(255,255,255,0.04)',
            transition: 'transform 0.18s ease, box-shadow 0.18s ease',
            '&:hover': {
              transform: 'translateY(-4px)',
              boxShadow: '0 8px 20px rgba(0,0,0,0.12)'
            }
          }}
        >
          <CardMedia
            component="img"
            image={getEventImage(event.eventType)}
            alt={`${event.eventType ?? 'event'} hero image`}
            loading="lazy"
            sx={{ width: 160, height: 96, objectFit: 'cover', borderRadius: 1, flexShrink: 0 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{event.eventName}</Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ my: 0.5, flexWrap: 'wrap' }}>
              <Chip size="small" label={event.eventType.toUpperCase()} />
              <Typography variant="caption" color="text.secondary">{formatDate(event.startTime)}</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{event.description}</Typography>
          </Box>
        </Card>
      )}

      {/* Full card - hidden until expandedCardOpen is true */}
      <Card
        sx={{
          p: 2,
          mb: 2,
          height: '100%',
          display: expandedCardOpen ? 'flex' : 'none',
          flexDirection: 'column',
          border: '1px solid rgba(255,255,255,0.05)',
          transition: 'transform 0.25s ease, box-shadow 0.25s ease, border 0.25s ease',
          '&:hover': {
            transform: 'translateY(-6px) scale(1.01)',
            boxShadow: '0 25px 50px rgba(0,0,0,0.35)',
            borderColor: 'rgba(167,139,250,0.45)'
          }
        }}
      >
        {/* Close button for expanded full view */}
        {expandedCardOpen && (
          <IconButton
            onClick={() => setExpandedCardOpen(false)}
            aria-label="Close details"
            size="small"
            sx={{ position: 'absolute', right: 8, top: 8, zIndex: 6 }}
          >
            <CloseIcon />
          </IconButton>
        )}
      <CardMedia
        component="img"
        image={getEventImage(event.eventType)}
        alt={`${event.eventType ?? 'event'} hero image`}
        loading="lazy"
        sx={{ borderRadius: 2, height: 200, objectFit: 'cover', objectPosition: 'center', mb: 2 }}
      />
      <Divider sx={{ mb: 2, borderColor: 'rgba(255,255,255,0.08)', borderBottomWidth: 2 }} />
      <CardHeader
        title={<Typography variant="h6" sx={{ color: theme.palette.primary.main }}>{event.eventName}</Typography>}
        subheader={
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip size="small" label={event.eventType.toUpperCase()} />
            {isOwner && event.eventType === 'workshop' && <Chip size="small" label="Owner" color="success" />}
            {((isOwner || isEventsOffice) && editRequestedFlag && event.eventType === 'workshop') && <Chip size="small" label="Edit Requested" color="warning" />}
            {event.eventType === 'workshop' && event.status && <Chip size="small" label={event.status.charAt(0).toUpperCase() + event.status.slice(1)} color={event.status === 'published' ? 'success' : 'primary'} />}
          </Stack>
        }
        action={<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', minWidth: 0 }}>
          {isUpcoming && canRegister && (
            <IconButton
              onClick={handleToggleFavorite}
              disabled={isTogglingFavorite}
              aria-label={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
            >
              {isFavorited ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}
            </IconButton>
          )}
          {!isUpcoming && <Chip size="small" label="Past Event" />}
        </Box>}
      />
      <CardContent>
        {/* Keep card functionality intact; this clamp only affects presentation */}
        {!expandedDescription ? (
          <Typography
            variant="body2"
            color="text.secondary"
            title={event.description}
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 4,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              minHeight: 96
            }}
          >
            {event.description}
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary" title={event.description} sx={{ minHeight: 24 }}>
            {event.description}
          </Typography>
        )}
        {event.description && event.description.length > 220 && (
          <Box sx={{ mt: 1 }}>
            <Button size="small" onClick={() => setExpandedDescription(s => !s)} sx={{ textTransform: 'none' }}>
              {expandedDescription ? 'Show less' : 'Read more'}
            </Button>
          </Box>
        )}
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={2}
          useFlexGap
          sx={{ mt: 3, flexWrap: 'wrap', zIndex: 0 }}
        >
          {[{
            label: 'Location',
            content: (
              <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                {event.location || 'Location not specified'}
              </Typography>
            )
          }, {
            label: 'Organized by',
            content: (
              <Box>
                <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                  {organizer ? getDisplayName(organizer) : 'Loading...'}
                </Typography>
                {organizer && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ wordBreak: 'break-word', display: 'block' }}
                  >
                    {organizer.email}
                  </Typography>
                )}
              </Box>
            )
          }, {
            label: 'Start Time',
            content: (
              <Typography variant="body2">{formatDate(event.startTime)}</Typography>
            )
          }, {
            label: 'End Time',
            content: (
              <Typography variant="body2">{formatDate(event.endTime)}</Typography>
            )
          }].map(({ label, content }) => (
            <Box
              key={label}
              sx={{
                flex: { xs: '1 1 100%', lg: '1 1 220px' },
                minWidth: { xs: '100%', lg: 180 },
                bgcolor: 'background.paper',
                p: 2,
                borderRadius: 1,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 1.5,
                justifyContent: 'flex-start'
              }}
            >
              {/* Reminder: keep functionality intact while changing layout */}
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ letterSpacing: '0.08em', width: 110, flexShrink: 0, textAlign: 'left' }}
              >
                {label}
              </Typography>
              <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>{content}</Box>
            </Box>
          ))}
        </Stack>
      </CardContent>

      {/* Reviews / Ratings */}
      <Box sx={{ mt: 4, mb: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
            {avgRating ? (
              <Rating value={Number(avgRating)} precision={0.5} readOnly />
            ) : (
              <Typography variant="body2" color="text.secondary">No ratings yet</Typography>
            )}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Badge badgeContent={comments.length} color="primary" max={99}>
                <ChatBubbleOutlineIcon fontSize="small" color="action" />
              </Badge>
              <Box
                onClick={() => {
                  try {
                    const el = document.getElementById(`event-comments-${event._id}`)
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  } catch (e) {
                    /* ignore in non-browser env */
                  }
                }}
                sx={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                title={`${comments.length} comment${comments.length !== 1 ? 's' : ''}`}
                aria-label={`View ${comments.length} comment${comments.length !== 1 ? 's' : ''}`}
              >
                <Typography variant="body2" color="text.secondary">
                  comments
                </Typography>
              </Box>
            </Box>
          </Box>

          {allowedToComment && currentUserId && (
            isSmall ? (
              <>
                <IconButton size="small" onClick={(e) => setActionsAnchorEl(e.currentTarget as HTMLElement)} aria-label="Open actions">
                  <MoreVertIcon />
                </IconButton>
                <Menu anchorEl={actionsAnchorEl} open={Boolean(actionsAnchorEl)} onClose={() => setActionsAnchorEl(null)}>
                  <MenuItem onClick={() => {
                    const next = !showRatingForm
                    if (next) {
                      const userEntry = comments.find((c: EventComment) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false))))
                      if (userEntry) setReviewRating(Number(userEntry.rating))
                    } else {
                      setReviewRating(undefined)
                    }
                    setShowRatingForm(next)
                    setActionsAnchorEl(null)
                  }}>{showRatingForm ? 'Cancel Rating' : (hasUserRated ? 'Change Rating' : 'Rate')}</MenuItem>
                  <MenuItem onClick={() => { setShowReviewForm(s => !s); setActionsAnchorEl(null) }}>{showReviewForm ? 'Cancel Comment' : 'Comment'}</MenuItem>
                </Menu>
                {hasUserRated && <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>(You have rated this event)</Typography>}
              </>
            ) : (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', minWidth: 0 }}>
                <Button
                  size="small"
                  variant={showRatingForm ? 'outlined' : 'contained'}
                  color="primary"
                  onClick={() => { const next = !showRatingForm; if (next) { const userEntry = comments.find((c: EventComment) => c.rating && ((c.userId && String(c.userId) === String(currentUserId)) || (c.user && (c.user._id ? String(c.user._id) === String(currentUserId) : false)))); if (userEntry) setReviewRating(Number(userEntry.rating)); } else { setReviewRating(undefined) } setShowRatingForm(next) }}
                  sx={{ ...pillButtonSx, px: { xs: 1.25, sm: 2 }, whiteSpace: 'nowrap' }}
                >
                  {showRatingForm ? 'Cancel' : (hasUserRated ? 'Change Rating' : 'Rate')}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={() => setShowReviewForm(s => !s)}
                  sx={{ ...pillButtonSx, px: { xs: 1.25, sm: 2 }, whiteSpace: 'nowrap' }}
                >
                  {showReviewForm ? 'Cancel' : 'Comment'}
                </Button>
                {hasUserRated && <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>(You have rated this event)</Typography>}
              </Box>
            )
          )}
        </Box>

        {showRatingForm && allowedToComment && (
          <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography>Rate</Typography>
            <TextField select value={String(reviewRating ?? '')} onChange={e => setReviewRating(e.target.value ? Number(e.target.value) : undefined)} size="small">
              <MenuItem value="">Select</MenuItem>
              {[1,2,3,4,5].map(n => <MenuItem key={n} value={String(n)}>{n}</MenuItem>)}
            </TextField>
            <Button
              type="button"
              disabled={submittingRating || reviewRating === undefined}
              onClick={handleSubmitRatingOnly}
              variant="contained"
              sx={gradientButtonSx}
            >
              {submittingRating ? 'Submitting...' : 'Submit Rating'}
            </Button>
          </Box>
        )}

        {showReviewForm && allowedToComment && (
          <Box sx={{ mb: 2 }}>
            <TextField value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Write a short comment" multiline minRows={3} fullWidth sx={{ mb: 1 }} />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                type="button"
                disabled={submittingComment || reviewText.trim() === ''}
                onClick={handleSubmitCommentOnly}
                variant="contained"
                sx={gradientButtonSx}
              >
                {submittingComment ? 'Submitting...' : 'Submit Comment'}
              </Button>
            </Box>
          </Box>
        )}

        {comments.length > 0 && (
          <List id={`event-comments-${event._id}`}>
            {comments.map(c => (
              <div key={c._id}>
                <ListItem alignItems="flex-start" sx={{ bgcolor: 'background.paper', borderRadius: 1, mb: 1, position: 'relative' }}>
                  <ListItemAvatar>
                    <Avatar>{c.user?.firstName?.charAt(0) ?? c.user?.name?.charAt(0) ?? 'U'}</Avatar>
                  </ListItemAvatar>
                  <ListItemText sx={{ pr: 6, wordBreak: 'break-word' }} primary={c.user?.firstName || c.user?.name || c.user?.email || 'User'} secondary={
                    <Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{c.rating ? <Rating value={Number(c.rating)} size="small" readOnly /> : null}</Box>
                        {isAdmin && (
                          <ListItemSecondaryAction>
                            <Button
                              size="small"
                              color="error"
                              sx={{ ...pillButtonSx, px: 2 }}
                              onClick={async () => {
                              if (!confirm('Remove comment text? This will preserve the numeric rating.')) return
                              try {
                                await deleteEventComment(event._id, c._id)
                                const data = await getEventComments(event._id)
                                setComments(data || [])
                                const nums = (data as EventComment[]).map((cc) => Number(cc.rating) || 0).filter((n: number) => n > 0)
                                const avg = nums.length > 0 ? nums.reduce((a: number,b:number)=>a+b,0)/nums.length : null
                                setAvgRating(avg)
                                if (onEventUpdate) onEventUpdate()
                              } catch (err) {
                                console.error('Failed to delete comment', err)
                                alert('Failed to remove comment text. Please try again.')
                              }
                            }}>Delete</Button>
                          </ListItemSecondaryAction>
                        )}
                      </Box>
                      {c.text && <Typography sx={{ mt: 1, overflowWrap: 'anywhere' }}>{c.text}</Typography>}
                    </Box>
                  }/>
                </ListItem>
              </div>
            ))}
          </List>
        )}
      </Box>

      {/* Old Tailwind details removed - now included in MUI CardContent above */}

      {/* Event-specific details */}
      {event.eventType === 'workshop' && (
        <Box sx={{ mt: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 4 }}>
          <Typography variant="subtitle1" sx={{ color: theme.palette.primary.main, fontWeight: 500, mb: 2, display: 'flex', alignItems: 'center' }}>
            <Box component="span" sx={{ mr: 1, display: 'inline-flex' }}>
              {/* icon for workshop */}
              <SchoolIcon fontSize="small" color="primary" />
            </Box>
            Workshop Details
          </Typography>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6}>
              <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Faculty</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{event.faculty}</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Capacity</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{event.capacity} participants</Typography>
              </Box>
            </Grid>
          </Grid>
          <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
            <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Full Agenda</Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>{event.fullAgenda}</Typography>
          </Box>
          {professorParticipants.length > 0 && (
            <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 1, mt: 2 }}>
              <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Participating Professors</Typography>
              <Stack spacing={1}>
                {professorParticipants.map((professor) => (
                  <Box key={professor._id} sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary' }}>
                    <PersonIcon fontSize="small" color="primary" />
                    <Typography variant="body2">{getDisplayName(professor)}</Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
          
          {/* Participants List - Only for Professor who owns the workshop */}
          {isOwner && currentUserType === 'professor' && 'participants' in event && (
            <Box sx={{ mt: 4, p: 2, borderRadius: 1, bgcolor: 'background.paper' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Box>
                  <Typography variant="overline" color="text.secondary">Workshop Participants</Typography>
                  <Typography variant="body2">{event.participants?.length || 0} / {event.capacity} spots filled {event.capacity - (event.participants?.length || 0) > 0 && (<Typography component="span" sx={{ color: 'success.main', ml: 1 }}>({event.capacity - (event.participants?.length || 0)} spots remaining)</Typography>)}</Typography>
                </Box>
                <Button
                  size="small"
                  onClick={handleToggleParticipantsList}
                  endIcon={<ExpandMoreIcon sx={{ transform: showParticipantsList ? 'rotate(180deg)' : 'rotate(0deg)' }} />}
                  sx={{ ...pillButtonSx, px: 2 }}
                >
                  {showParticipantsList ? 'Hide' : 'View'} List
                </Button>
              </Box>

              {showParticipantsList && (
                <Box sx={{ mt: 1, pt: 1, borderTop: `1px solid ${theme.palette.divider}` }}>
                  {loadingParticipants ? (
                    <Box sx={{ textAlign: 'center', py: 2 }}>
                      <CircularProgress size={20} />
                      <Typography variant="body2" color="text.secondary">Loading participants...</Typography>
                    </Box>
                  ) : workshopParticipants.length > 0 ? (
                    <List sx={{ maxHeight: 240, overflow: 'auto' }}>
                      {workshopParticipants.map((participant) => (
                        <ListItem key={participant._id} sx={{ bgcolor: 'background.default', mb: 1, borderRadius: 1 }}>
                          <ListItemAvatar>
                            <Avatar>{getDisplayName(participant).charAt(0) || 'U'}</Avatar>
                          </ListItemAvatar>
                          <ListItemText primary={getDisplayName(participant)} secondary={participant.email} />
                          {participant.role && <Typography variant="caption" sx={{ color: 'primary.main', textTransform: 'capitalize' }}>{participant.role}</Typography>}
                        </ListItem>
                      ))}
                    </List>
                  ) : (
                    <Typography variant="body2" color="text.secondary" align="center">No participants registered yet</Typography>
                  )}
                </Box>
              )}
                </Box>
              )}
            </Box>
      )}

      {event.eventType === 'trip' && (
        <Box sx={{ mt: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 4 }}>
          <Typography variant="subtitle1" sx={{ color: theme.palette.primary.main, fontWeight: 500, mb: 2 }}>Trip Details</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" color="text.secondary">Price</Typography>
                <Typography variant="body2">${event.price}</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" color="text.secondary">Capacity</Typography>
                <Typography variant="body2">{event.capacity} participants</Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>
      )}

      {(event.eventType === 'bazaar' || event.eventType === 'booth') && (
        <Box sx={{ mt: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 4 }}>
          <Typography variant="subtitle1" sx={{ color: theme.palette.primary.main, fontWeight: 500, mb: 2, display: 'flex', alignItems: 'center' }}>
            <Box component="span" sx={{ mr: 1 }}>
              <StorefrontIcon fontSize="small" color="primary" />
            </Box>
            Vendor Information
          </Typography>
            {event.eventType === 'bazaar' && (
              <Stack spacing={2}>
              <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: 12 }}>Participating Companies</Typography>
              <Grid container spacing={2}>
                {event.companies.map((company, index) => (
                  <Grid item xs={12} md={6} key={index}>
                    <Box
                      sx={{
                        bgcolor: 'background.paper',
                        p: 2,
                        borderRadius: 1,
                        border: `1px solid ${theme.palette.divider}`,
                        minHeight: 96,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="body2">Vendor #{index + 1}</Typography>
                        <Chip label={`${company.boothSize} booth`} size="small" />
                      </Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ wordBreak: 'break-word', display: 'block' }}
                      >
                        ID: {company.vendorParticipants}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Stack>
          )}
          {event.eventType === 'booth' && (
            <Stack spacing={2}>
              <Box sx={{ display: 'inline-block', p: 2, borderRadius: 1, bgcolor: 'background.paper' }}>
                <Typography variant="caption" color="text.secondary">Booth Size</Typography>
                <Typography variant="body2">{event.size}</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: 12, mb: 1 }}>Participating Vendors</Typography>
                <Grid container spacing={2}>
                  {event.vendorParticipants.map((vendor, index) => (
                    <Grid item xs={12} md={6} key={index}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 1,
                          border: `1px solid ${theme.palette.divider}`,
                          bgcolor: 'background.paper',
                          minHeight: 96,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5
                        }}
                      >
                        <Typography variant="body2">Vendor #{index + 1}</Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ wordBreak: 'break-word', display: 'block' }}
                        >
                          ID: {vendor}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </Stack>
          )}
        </Box>
      )}

      {event.eventType === 'conference' && (
        <Box sx={{ mt: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 4 }}>
          <Typography variant="subtitle1" sx={{ color: theme.palette.primary.main, fontWeight: 500, mb: 2, display: 'flex', alignItems: 'center' }}>
            <Box component="span" sx={{ mr: 1 }}>
              <SchoolIcon fontSize="small" color="primary" />
            </Box>
            Conference Details
          </Typography>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12}>
              <Box sx={{ p: 2, borderRadius: 1, bgcolor: 'background.paper' }}>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Capacity</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{event.participants?.length || 0} / {event.capacity} participants</Typography>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ p: 2, borderRadius: 1, bgcolor: 'background.paper' }}>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Website</Typography>
                <Typography component="a" href={event.websiteLink} target="_blank" rel="noopener noreferrer" sx={{ color: 'primary.main', wordBreak: 'break-all', textDecoration: 'none' }}>{event.websiteLink}</Typography>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ p: 2, borderRadius: 1, bgcolor: 'background.paper' }}>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Full Agenda</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6, color: 'text.primary' }}>{event.fullAgenda}</Typography>
              </Box>
            </Grid>
          </Grid>
          {professorParticipants.length > 0 && (
            <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 1, mt: 2 }}>
              <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>Participating Professors</Typography>
              <Stack spacing={1}>
                {professorParticipants.map((professor) => (
                  <Box key={professor._id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PersonIcon fontSize="small" color="primary" />
                    <Typography variant="body2">{getDisplayName(professor)}</Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </Box>
      )}

      <Box sx={{ mt: 4, borderTop: `1px solid ${theme.palette.divider}`, pt: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">Registration deadline: {formatDate(event.registrationDeadline)}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {isUpcoming ? (
              registrationControls ?? null
            ) : (
              <Chip size="small" label="Event Completed" color="default" />
            )}

            {/* Edit button for Trips - only for events_office */}
            {isUpcoming && isEventsOffice && event.eventType === 'trip' && (
              <IconButton onClick={handleEditTrip} title="Edit Trip">
                <EditIcon />
              </IconButton>
            )}

            {/* Archive button for Events Office, past events, not archived */}
            {showArchiveButton && (
              <Button onClick={handleArchiveEvent} startIcon={<ArchiveIcon />} color="error">Archive</Button>
            )}

            {/* Edit button for Bazaars - only for events_office */}
            {isUpcoming && isEventsOffice && event.eventType === 'bazaar' && (
              <IconButton onClick={handleEditBazaar} title="Edit Bazaar">
                <EditIcon />
              </IconButton>
            )}
            {isUpcoming && isEventsOffice && event.eventType === 'bazaar' && (
              <Button onClick={async () => { 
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
              }} variant="outlined" size="small">QR Code</Button>
            )}

            {/* Edit button for Workshops - only for professors who own them */}
            {isUpcoming && isOwner && event.eventType === 'workshop' && currentUserType === 'professor' && (
              <IconButton onClick={handleEditWorkshop} title="Edit Workshop" size="small">
                <EditIcon />
              </IconButton>
            )}

            {/* Events Office small action buttons for workshops */}
            {isUpcoming && isEventsOffice && event.eventType === 'workshop' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {(event.status === 'pending' || !event.status || event.status === 'rejected') && (
                  <IconButton onClick={handleApproveWorkshop} color="success" size="small" title="Approve Workshop">
                    <CheckCircleIcon />
                  </IconButton>
                )}

                {event.status === 'approved' && (
                  <Button onClick={handlePublishWorkshop} variant="outlined" color="secondary" size="small">Publish</Button>
                )}

                {(event.status === 'pending' || !event.status || event.status === 'approved') && (
                  <IconButton onClick={handleRejectWorkshop} color="error" size="small" title="Reject Workshop">
                    <CloseIcon />
                  </IconButton>
                )}
              </Box>
            )}

            {/* Delete button - only for admin or events_office */}
            {isUpcoming && canDelete && (
              <IconButton onClick={handleDeleteEvent} title={`Delete ${event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}`} color="error" size="small">
                <DeleteIcon />
              </IconButton>
            )}
          </Box>
        </Box>
        
        {registrationError && (
          <Box sx={{ mt: 3 }}>
            <Alert severity="error">{registrationError}</Alert>
          </Box>
        )}
      </Box>
      
      {/* Events Office bottom actions: Make Pending, Unpublish, Request Edit */}
      {isEventsOffice && event.eventType === 'workshop' && (event.status === 'rejected' || event.status === 'approved') && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleMakePendingWorkshop} variant="outlined" color="warning" size="small">Make Pending</Button>
        </Box>
      )}

      {isEventsOffice && event.eventType === 'workshop' && event.status === 'published' && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleUnpublishWorkshop} variant="outlined" color="info" size="small">Unpublish</Button>
        </Box>
      )}
  {isEventsOffice && event.eventType === 'workshop' && !editRequestedFlag && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleRequestWorkshopEdit} variant="outlined" color="secondary" size="small">Request Edit</Button>
        </Box>
      )}
      
      <Dialog open={qrModalOpen} onClose={() => setQrModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Bazaar QR Code</DialogTitle>
        <DialogContent sx={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {qrLoading ? (
            <CircularProgress />
          ) : qrError ? (
            <Alert severity="error">{qrError}</Alert>
          ) : qrDataUrl ? (
            <Box sx={{ textAlign: 'center' }}>
              <img src={qrDataUrl} alt="Bazaar QR" style={{ maxWidth: '100%', maxHeight: 320 }} />
              <Box sx={{ mt: 1 }}>
                <Button href={qrDataUrl} download={`bazaar-${event._id}-qr.png`} variant="contained">Download PNG</Button>
              </Box>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">No QR available</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQrModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
      {isEventsOffice && event.eventType === 'workshop' && editRequestedFlag && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleUnrequestWorkshopEdit} variant="outlined" color="warning" size="small">Cancel Edit Request</Button>
        </Box>
      )}

      {/* Send Certificates Button - Only for Events Office on finished workshops that haven't had certificates sent */}
      {isEventsOffice && event.eventType === 'workshop' && new Date(event.endTime) < new Date() && !('certificatesSent' in event && event.certificatesSent) && 'participants' in event && Array.isArray(event.participants) && event.participants.length > 0 && (
        <Box sx={{ mt: 3 }}>
          {certificateMessage && (
            <Alert severity={certificateMessage.includes('✅') ? 'success' : certificateMessage.includes('⚠️') ? 'warning' : 'error'} sx={{ mb: 1 }}>{certificateMessage}</Alert>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={handleSendCertificates} disabled={isSendingCertificates} variant="contained" color="success" size="small">{isSendingCertificates ? 'Sending...' : 'Send Certificates'}</Button>
          </Box>
        </Box>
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

      </Card>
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
    </>
  )
}

// Workshop Edit Modal Component
interface EditWorkshopModalProps {
  isOpen: boolean
  workshop: Event
  onClose: () => void
}

function EditWorkshopModal({ isOpen, workshop, onClose }: EditWorkshopModalProps) {
  const workshopData = workshop as Event
  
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
    <Box sx={{ position: 'fixed', inset: 0, bgcolor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, p: 2 }}>
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, boxShadow: 4, border: `1px solid ${theme.palette.divider}`, width: '100%', maxWidth: 1152, maxHeight: '90vh', overflow: 'auto' }}>
        <Box sx={{ position: 'sticky', top: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper' }}>
          <Typography variant="h6" sx={{ color: theme.palette.primary.main }}>Edit Workshop</Typography>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>

        <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
          {error && (
            <Box sx={{ mb: 2 }}>
              <Alert severity="error">{error}</Alert>
            </Box>
          )}

          <Stack spacing={2}>
            <div>
              <TextField label="Workshop Name *" name="eventName" value={formData.eventName} onChange={handleChange} required fullWidth size="small" variant="outlined" />
            </div>

            <div>
              <TextField select label="Location *" name="location" value={formData.location} onChange={handleChange} required fullWidth size="small" variant="outlined">
                <MenuItem value="">Select Location</MenuItem>
                <MenuItem value="GUC Cairo">GUC Cairo</MenuItem>
                <MenuItem value="GUC Berlin">GUC Berlin</MenuItem>
              </TextField>
            </div>

            <div>
              <TextField label="Description *" name="description" value={formData.description} onChange={handleChange} required fullWidth size="small" variant="outlined" multiline rows={3} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <TextField label="Start Time *" name="startTime" type="datetime-local" value={formData.startTime} onChange={handleChange} InputLabelProps={{ shrink: true }} required fullWidth size="small" variant="outlined" />
              </div>

              <div>
                <TextField label="End Time *" name="endTime" type="datetime-local" value={formData.endTime} onChange={handleChange} InputLabelProps={{ shrink: true }} required fullWidth size="small" variant="outlined" />
              </div>
            </div>

            <div>
              <TextField label="Registration Deadline *" name="registrationDeadline" type="datetime-local" value={formData.registrationDeadline} onChange={handleChange} InputLabelProps={{ shrink: true }} required fullWidth size="small" variant="outlined" />
            </div>

            <div>
              <TextField label="Full Agenda *" name="fullAgenda" value={formData.fullAgenda} onChange={handleChange} required fullWidth size="small" variant="outlined" multiline rows={4} />
            </div>

            <div>
              <TextField label="Faculty *" name="faculty" value={formData.faculty} onChange={handleChange} required fullWidth size="small" variant="outlined" />
            </div>

            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Participating Professors</Typography>
              {loadingProfessors ? (
                <Typography variant="body2" color="text.secondary">Loading professors...</Typography>
              ) : (
                <Box sx={{ p: 1, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, maxHeight: 200, overflow: 'auto' }}>
                  {professors.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">No professors available</Typography>
                  ) : (
                    <FormGroup>
                      {professors.map((prof: Professor) => {
                        const profId = prof._id
                        const isSelected = formData.professorParticipants.some((p: string | { _id: string }) => (typeof p === 'string' ? p === profId : p._id === profId))
                        const labelText = `${prof.firstName ?? ''} ${prof.lastName ?? ''} (${prof.email ?? ''})`
                        return (
                          <FormControlLabel
                            key={profId}
                            control={<Checkbox checked={isSelected} size="small" onChange={(e) => {
                              if (e.target.checked) {
                                setFormData(prev => ({ ...prev, professorParticipants: [...prev.professorParticipants, profId] }))
                              } else {
                                setFormData(prev => ({ ...prev, professorParticipants: prev.professorParticipants.filter((p: string | { _id: string }) => typeof p === 'string' ? p !== profId : p._id !== profId) }))
                              }
                            }} />}
                            label={labelText}
                          />
                        )
                      })}
                    </FormGroup>
                  )}
                </Box>
              )}
            </div>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField label="Budget *" name="budget" type="number" value={formData.budget} onChange={handleChange} required fullWidth size="small" variant="outlined" inputProps={{ min: 0 }} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField label="Funding Source *" name="fundingSource" value={formData.fundingSource} onChange={handleChange} required fullWidth size="small" variant="outlined" />
              </Grid>
            </Grid>

            <div>
              <TextField label="Extra Resources" name="extraResources" value={formData.extraResources} onChange={handleChange} fullWidth size="small" variant="outlined" multiline rows={2} />
            </div>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField label="Capacity *" name="capacity" type="number" value={formData.capacity} onChange={handleChange} required fullWidth size="small" variant="outlined" inputProps={{ min: 1 }} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField label="Price (USD)" name="price" type="number" value={formData.price} onChange={handleChange} fullWidth size="small" variant="outlined" inputProps={{ min: 0, max: 999999.99, step: 0.01 }} placeholder="0.00 (free)" />
                <Typography variant="caption" color="text.secondary">Max: $999,999.99</Typography>
              </Grid>
            </Grid>
          </Stack>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
            <Button onClick={onClose} variant="outlined" color="inherit">Cancel</Button>
            <Button type="submit" disabled={saving} variant="contained" color="primary">{saving ? 'Saving...' : 'Save Changes'}</Button>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}