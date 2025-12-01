import { useState, useEffect } from 'react';
import { useTheme, alpha } from '@mui/material/styles';
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Chip from '@mui/material/Chip'
import Rating from '@mui/material/Rating'
import TextareaAutosize from '@mui/material/TextareaAutosize'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import PeopleIcon from '@mui/icons-material/People'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import SchoolIcon from '@mui/icons-material/School'
import BusinessIcon from '@mui/icons-material/Business'
import LinkIcon from '@mui/icons-material/Link'
import StarIcon from '@mui/icons-material/Star'
import RateReviewIcon from '@mui/icons-material/RateReview'
import DeleteIcon from '@mui/icons-material/Delete'
import { getFavorites, removeFavorite } from '../../api/favorites';
import type { Event } from '../../api/events';
import { registerForEvent, getUserRegistrations, postEventComment, deleteEventComment } from '../../api/events';
import { getCurrentUser } from '../../api/user';
import { getUserById } from '../../api/users';
import EventCard from '../../pages/Events/EventCard';
import PaymentModal from '../PaymentModal/PaymentModal';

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

export default function MyFavorites() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [favorites, setFavorites] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal state
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(new Set());
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<{
    eventId: string
    eventName: string
    amount: number
    registrationData: { name: string; email: string; studentOrStaffId: string }
  } | null>(null);
  
  // Review state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [professorNames, setProfessorNames] = useState<string[]>([]);
  const [loadingProfessors, setLoadingProfessors] = useState(false);
  const [vendorNames, setVendorNames] = useState<string[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Get current user info from JWT
  function getCurrentUserInfo() {
    const token = localStorage.getItem('token')
    if (!token) return null
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return {
        id: payload.id || payload._id || null,
        userType: payload.role || payload.userType || null
      }
    } catch {
      return null
    }
  }

  const currentUserInfo = getCurrentUserInfo()
  const currentUserType = currentUserInfo?.userType
  const currentUserId = currentUserInfo?.id || null

  // Helper function to get display name for any user type
  function getDisplayName(user: unknown): string {
    if (!user || typeof user !== 'object') return ''
    const userObj = user as UserReference
    if (userObj.adminName) return userObj.adminName
    if (userObj.eventName) return userObj.eventName
    if (userObj.companyName) return userObj.companyName
    if (userObj.firstName && userObj.lastName) return `${userObj.firstName} ${userObj.lastName}`
    return userObj.name || userObj.email || 'Unknown'
  }

  // Helper function to calculate average rating
  const calculateRating = (event: Event): { avgRating: number | null; ratingCount: number } => {
    if (!event.comments || event.comments.length === 0) {
      return { avgRating: null, ratingCount: 0 }
    }
    const ratingsWithValues = event.comments.filter(c => typeof c.rating === 'number')
    if (ratingsWithValues.length === 0) {
      return { avgRating: null, ratingCount: 0 }
    }
    const sum = ratingsWithValues.reduce((acc, c) => acc + (c.rating || 0), 0)
    return {
      avgRating: sum / ratingsWithValues.length,
      ratingCount: ratingsWithValues.length
    }
  }

  // Helper function to format date range
  const formatDateRange = (startTime?: string | Date, endTime?: string | Date): string => {
    if (!startTime) return 'Date TBA'
    const start = new Date(startTime)
    if (!endTime) {
      return start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
    const end = new Date(endTime)
    const startMonth = start.toLocaleDateString('en-US', { month: 'short' })
    const endMonth = end.toLocaleDateString('en-US', { month: 'short' })
    const startDay = start.getDate()
    const endDay = end.getDate()
    if (start.toDateString() === end.toDateString()) {
      return `${startMonth} ${startDay}`
    }
    if (startMonth === endMonth) {
      return `${startMonth} ${startDay}-${endDay}`
    }
    return `${startMonth} ${startDay} - ${endMonth} ${endDay}`
  }

  // Refresh function
  function refreshFavorites() {
    setRefreshTrigger(prev => prev + 1)
  }

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        setLoading(true);
        const response = await getFavorites();
        // Normalize response: backend may return Event[] or { favorites: Event[] }
        const normalizeResponse = (r: unknown): Event[] => {
          if (Array.isArray(r)) return r as Event[]
          const obj = r as { favorites?: Event[] } | null
          if (obj && Array.isArray(obj.favorites)) return obj.favorites
          return []
        }
        setFavorites(normalizeResponse(response));
        setError(null);
      } catch (err) {
        setError('Failed to load your favorite events. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [refreshTrigger]);

  const handleFavoriteToggle = async (eventId: string, e?: React.MouseEvent) => {
    // Prevent card click from firing
    if (e) {
      e.stopPropagation()
    }

    if (!currentUserId) {
      alert('Please log in to favorite events')
      return
    }

    try {
      await removeFavorite(eventId)
      // Refresh favorites list
      refreshFavorites()
    } catch (error) {
      console.error('Failed to remove favorite:', error)
      alert('Failed to remove favorite. Please try again.')
    }
  }

  // Load user registrations
  useEffect(() => {
    const loadRegistrations = async () => {
      try {
        const registrations = await getUserRegistrations()
        const eventNames = new Set<string>(
          (registrations as Array<{ eventName?: string }>)
            .map((reg) => reg.eventName?.toLowerCase().trim())
            .filter((name): name is string => Boolean(name))
        )
        setRegisteredEvents(eventNames)
      } catch (error) {
        console.error('Failed to load registrations:', error)
      }
    }
    loadRegistrations()
  }, [])

  // Load professor names when modal opens
  useEffect(() => {
    if (!selectedEvent) {
      setProfessorNames([])
      return
    }

    const loadProfessors = async () => {
      if (!('professorParticipants' in selectedEvent) || !selectedEvent.professorParticipants?.length) {
        return
      }

      setLoadingProfessors(true)
      try {
        const names = await Promise.all(
          selectedEvent.professorParticipants.map(async (prof) => {
            try {
              if (typeof prof === 'string') {
                const user = await getUserById(prof) as any
                return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || user.email || 'Unknown'
              } else if (prof && typeof prof === 'object') {
                const profObj = prof as any
                return `${profObj.firstName || ''} ${profObj.lastName || ''}`.trim() || profObj.name || profObj.email || 'Unknown'
              }
              return 'Unknown'
            } catch {
              return 'Unknown'
            }
          })
        )
        setProfessorNames(names.filter((n: string) => n !== 'Unknown'))
      } catch (error) {
        console.error('Failed to load professor names:', error)
      } finally {
        setLoadingProfessors(false)
      }
    }

    loadProfessors()
  }, [selectedEvent])

  // Load vendor names when modal opens
  useEffect(() => {
    if (!selectedEvent) {
      setVendorNames([])
      return
    }

    const loadVendors = async () => {
      let vendorIds: string[] = []
      
      // For Bazaar events, extract vendors from companies array
      if (selectedEvent.eventType === 'bazaar' && 'companies' in selectedEvent && selectedEvent.companies?.length) {
        vendorIds = selectedEvent.companies
          .map(company => {
            if (typeof company.vendorParticipants === 'string') {
              return company.vendorParticipants
            } else if (company.vendorParticipants && typeof company.vendorParticipants === 'object' && '_id' in company.vendorParticipants) {
              return (company.vendorParticipants as any)._id
            }
            return null
          })
          .filter((id): id is string => id !== null)
      }
      // For Booth events, get vendors directly from vendorParticipants array
      else if (selectedEvent.eventType === 'booth' && 'vendorParticipants' in selectedEvent && selectedEvent.vendorParticipants?.length) {
        vendorIds = selectedEvent.vendorParticipants
          .map(vendor => {
            if (typeof vendor === 'string') {
              return vendor
            } else if (vendor && typeof vendor === 'object' && '_id' in vendor) {
              return (vendor as any)._id
            }
            return null
          })
          .filter((id): id is string => id !== null)
      }

      if (vendorIds.length === 0) {
        return
      }

      setLoadingVendors(true)
      try {
        const names = await Promise.all(
          vendorIds.map(async (vendorId) => {
            try {
              const user = await getUserById(vendorId) as any
              return user.companyName || user.name || user.email || 'Unknown'
            } catch {
              return 'Unknown'
            }
          })
        )
        setVendorNames(names.filter((n: string) => n !== 'Unknown'))
      } catch (error) {
        console.error('Failed to load vendor names:', error)
      } finally {
        setLoadingVendors(false)
      }
    }

    loadVendors()
  }, [selectedEvent])

  // Sync selectedEvent with favorites list when favorites are refreshed
  useEffect(() => {
    if (selectedEvent) {
      const updatedEvent = favorites.find(e => e._id === selectedEvent._id)
      if (updatedEvent) {
        setSelectedEvent(updatedEvent)
      }
    }
  }, [favorites, selectedEvent])

  // Check if user is already registered for an event
  const isAlreadyRegistered = (eventName: string) => {
    return registeredEvents.has(eventName.toLowerCase().trim())
  }

  // Check if registration deadline has passed
  const isRegistrationDeadlinePassed = (deadline?: string) => {
    if (!deadline) return false
    return new Date(deadline).getTime() < Date.now()
  }

  // Check if event requires registration
  const requiresRegistration = (eventType: string) => {
    return ['trip', 'workshop', 'conference'].includes(eventType.toLowerCase())
  }

  // Check if event has ended
  const hasEventEnded = (endTime?: string) => {
    if (!endTime) return false
    return new Date(endTime).getTime() < Date.now()
  }

  // Check if user has attended the event
  const hasUserAttended = (event: Event) => {
    if (!currentUserId) return false
    
    const participants = 'participants' in event && Array.isArray(event.participants)
      ? event.participants
      : []
    const isParticipant = participants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )
    
    if (currentUserType === 'professor' && event.eventType === 'workshop') {
      const professorParticipants = 'professorParticipants' in event && Array.isArray(event.professorParticipants)
        ? event.professorParticipants
        : []
      const isProfessorParticipant = professorParticipants.some(
        (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
      )
      return isParticipant || isProfessorParticipant
    }
    
    return isParticipant
  }

  // Check if user can rate the event
  const canRateEvent = (event: Event) => {
    return hasUserAttended(event) && hasEventEnded(event.endTime)
  }

  // Check if user has already rated the event
  const hasUserRated = (event: Event) => {
    if (!currentUserId || !event.comments) return false
    return event.comments.some(
      (comment) => {
        const userId = comment.user?._id || (typeof comment.user === 'string' ? comment.user : null) || (comment as any).userId
        const userIdString = typeof userId === 'string' ? userId : userId?._id || userId?.toString()
        return userIdString === currentUserId && typeof comment.rating === 'number'
      }
    )
  }

  // Get user's existing review
  const getUserReview = (event: Event) => {
    if (!currentUserId || !event.comments) return null
    return event.comments.find(
      (comment) => {
        const userId = comment.user?._id || (typeof comment.user === 'string' ? comment.user : null) || (comment as any).userId
        const userIdString = typeof userId === 'string' ? userId : userId?._id || userId?.toString()
        return userIdString === currentUserId && typeof comment.rating === 'number'
      }
    )
  }

  // Check if user can see sensitive information
  const canSeeSensitiveInfo = (event: Event) => {
    if (currentUserType === 'admin' || currentUserType === 'events_office') {
      return true
    }
    if (typeof event.ownerId === 'object' && event.ownerId !== null) {
      return event.ownerId._id === currentUserInfo?.id
    }
    return false
  }

  // Handle registration
  const handleRegister = async () => {
    if (!selectedEvent) return

    setIsRegistering(true)
    setRegistrationError(null)
    setRegistrationSuccess(false)

    try {
      const user = await getCurrentUser()
      if (!user) {
        throw new Error('Please log in to register for events.')
      }

      const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || ''
      const email = user.email || ''
      const studentOrStaffId = user.gucId || user.studentOrStaffId || user.id || ''

      if (!name || !email || !studentOrStaffId) {
        throw new Error('Missing required user information. Please update your profile.')
      }

      const registrationData = { name, email, studentOrStaffId }

      // Check if event has a price (trip)
      if ('price' in selectedEvent && selectedEvent.price && selectedEvent.price > 0) {
        setPaymentData({
          eventId: selectedEvent._id,
          eventName: selectedEvent.eventName,
          amount: selectedEvent.price,
          registrationData
        })
        setShowPaymentModal(true)
        setIsRegistering(false)
        return
      }

      // Free event - register directly
      const response = await registerForEvent({
        name: registrationData.name,
        email: registrationData.email,
        studentOrStaffId: registrationData.studentOrStaffId,
        eventName: selectedEvent.eventName,
        eventType: selectedEvent.eventType as 'workshop' | 'trip'
      })
      if (response) {
        setRegistrationSuccess(true)
        setRegisteredEvents(prev => new Set([...prev, selectedEvent.eventName.toLowerCase().trim()]))
        refreshFavorites()
      }
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : 'Registration failed')
    } finally {
      setIsRegistering(false)
    }
  }

  // Handle review submission
  const handleSubmitReview = async () => {
    if (!selectedEvent || !reviewRating) return

    setSubmittingReview(true)
    setReviewError(null)

    try {
      await postEventComment(selectedEvent._id, {
        rating: reviewRating,
        text: reviewText.trim() || undefined
      })

      setReviewSuccess(true)
      setShowReviewForm(false)
      setReviewRating(null)
      setReviewText('')

      refreshFavorites()

      setTimeout(() => setReviewSuccess(false), 3000)
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Failed to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  // Handle comment deletion (admin only)
  const handleDeleteComment = async (commentId: string) => {
    if (!selectedEvent || !currentUserType || currentUserType !== 'admin') return
    
    if (!window.confirm('Are you sure you want to delete this comment? This will send a warning email to the user.')) {
      return
    }

    setDeletingCommentId(commentId)
    try {
      await deleteEventComment(selectedEvent._id, commentId)
      refreshFavorites()
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete comment')
    } finally {
      setDeletingCommentId(null)
    }
  }

  if (loading) {
    return (
      <Card
        sx={{
          mt: 3,
          borderRadius: 3,
          p: 2,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(16px)',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.6)' : 'rgba(255,255,255,0.6)',
          border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
          boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <h2 className="text-2xl font-bold mb-6 pb-3" style={{
            color: isDark ? '#c4b5fd' : '#7c3aed',
            borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
            textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
          }}>My Favorites</h2>
          <p className="text-center p-8 rounded-xl border border-dashed" style={{
            color: isDark ? '#9ca3af' : '#6b7280',
            backdropFilter: 'blur(10px)',
            background: 'rgba(167, 139, 250, 0.03)',
            borderColor: 'rgba(167, 139, 250, 0.2)',
          }}>Loading your favorite events...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card
        sx={{
          mt: 3,
          borderRadius: 3,
          p: 2,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(16px)',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.35)' : 'rgba(255,255,255,0.35)',
          border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
          boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <h2 className="text-2xl font-bold mb-6 pb-3" style={{
            color: isDark ? '#c4b5fd' : '#7c3aed',
            borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
            textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
          }}>My Favorites</h2>
          <p className="text-center p-8 rounded-xl border border-dashed" style={{
            color: isDark ? '#fca5a5' : '#dc2626',
            backdropFilter: 'blur(10px)',
            background: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)',
          }}>{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card
        sx={{
          mt: 3,
          borderRadius: 3,
          p: 2,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(16px)',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.6)' : 'rgba(255,255,255,0.6)',
          border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
          boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <div className="flex items-center justify-between mb-6 pb-3 relative z-10" style={{
            borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
          }}>
            <h2 className="text-2xl font-bold" style={{
              color: isDark ? '#c4b5fd' : '#7c3aed',
              textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
            }}>My Favorites</h2>
            <span className="px-3 py-1.5 text-sm rounded-full border transition-all" style={{
              color: isDark ? '#c4b5fd' : '#7c3aed',
              backdropFilter: 'blur(10px)',
              background: 'rgba(167, 139, 250, 0.1)',
              borderColor: 'rgba(167, 139, 250, 0.3)',
              boxShadow: '0 0 15px rgba(167, 139, 250, 0.2)',
            }}>{favorites.length} saved</span>
          </div>
          {(!Array.isArray(favorites) || favorites.length === 0) ? (
            <p className="text-center p-8 rounded-xl border border-dashed relative z-10" style={{
              color: isDark ? '#9ca3af' : '#6b7280',
              backdropFilter: 'blur(10px)',
              background: 'rgba(167, 139, 250, 0.03)',
              borderColor: 'rgba(167, 139, 250, 0.2)',
            }}>You haven't added any events to your favorites yet. Click the heart icon on an event to save it here!</p>
          ) : (
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 3,
              }}
            >
              {Array.isArray(favorites) && favorites.map((event) => {
                const { avgRating, ratingCount } = calculateRating(event)
                return (
                  <Box key={event._id} sx={{ flex: '1 1 280px', minWidth: 0 }}>
                    <EventCard
                      event={event}
                      avgRating={avgRating}
                      ratingCount={ratingCount}
                      onClick={() => setSelectedEvent(event)}
                      isFavorited={true}
                      onToggleFavorite={(e) => handleFavoriteToggle(event._id, e)}
                    />
                  </Box>
                )
              })}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Event Details Dialog */}
      {selectedEvent && (
        <Dialog
          open
          onClose={() => {
            setSelectedEvent(null)
            setRegistrationSuccess(false)
            setRegistrationError(null)
            setShowReviewForm(false)
            setReviewRating(null)
            setReviewText('')
            setReviewError(null)
            setReviewSuccess(false)
          }}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
              {selectedEvent.eventName}
            </Typography>
            <Chip
              label={selectedEvent.eventType.toUpperCase()}
              size="small"
            />
          </DialogTitle>
          <DialogContent dividers sx={{ p: 0 }}>
            <Stack spacing={0} sx={{ width: '100%' }}>
              {/* Description Section */}
              <Box sx={{ p: 3 }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  About this Event
                </Typography>
                <Typography variant="body1" color="text.primary" sx={{ lineHeight: 1.6 }}>
                  {selectedEvent.description || 'Details for this event will be shared soon.'}
                </Typography>
              </Box>

              <Divider />

              {/* Details Grid */}
              <Box sx={{ p: 3, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                {/* Date & Time */}
                <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonthRoundedIcon fontSize="small" color="primary" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Date & Time</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {formatDateRange(selectedEvent.startTime, selectedEvent.endTime)}
                    </Typography>
                  </Stack>
                </Box>

                {/* Location */}
                <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PlaceRoundedIcon fontSize="small" color="primary" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Location</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {selectedEvent.location || 'Location TBA'}
                    </Typography>
                  </Stack>
                </Box>

                {/* Organized By */}
                {typeof selectedEvent.ownerId === 'object' && selectedEvent.ownerId !== null && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <BusinessIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Organized by</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {getDisplayName(selectedEvent.ownerId)}
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Registration Deadline */}
                <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonthRoundedIcon fontSize="small" color="primary" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Deadline</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {selectedEvent.registrationDeadline
                        ? formatDateRange(selectedEvent.registrationDeadline)
                        : 'Not announced'}
                    </Typography>
                  </Stack>
                </Box>

                {/* Capacity */}
                {'capacity' in selectedEvent && selectedEvent.capacity && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <PeopleIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Capacity</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {selectedEvent.capacity} participants
                        {'participants' in selectedEvent && selectedEvent.participants && (
                          <Typography component="span" variant="caption" display="block">
                            ({selectedEvent.participants.length} registered)
                          </Typography>
                        )}
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Price */}
                {'price' in selectedEvent && selectedEvent.price !== undefined && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AttachMoneyIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Price</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {selectedEvent.price === 0 ? 'Free' : `$${selectedEvent.price}`}
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Faculty */}
                {'faculty' in selectedEvent && selectedEvent.faculty && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <SchoolIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Faculty</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {selectedEvent.faculty}
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Professors */}
                {professorNames.length > 0 && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 100%' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <SchoolIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Professors Participating</Typography>
                      </Stack>
                      {loadingProfessors ? (
                        <CircularProgress size={16} />
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {professorNames.join(', ')}
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                )}

                {/* Vendors */}
                {vendorNames.length > 0 && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 100%' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <BusinessIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Participating Vendors</Typography>
                      </Stack>
                      {loadingVendors ? (
                        <CircularProgress size={16} />
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {vendorNames.join(', ')}
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                )}

                {/* Agenda */}
                {'fullAgenda' in selectedEvent && selectedEvent.fullAgenda && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 100%' }}>
                    <Stack spacing={1}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Agenda</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                        {selectedEvent.fullAgenda}
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Website */}
                {'websiteLink' in selectedEvent && selectedEvent.websiteLink && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <LinkIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Website</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                        <a
                          href={selectedEvent.websiteLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'inherit', textDecoration: 'underline' }}
                        >
                          {selectedEvent.websiteLink}
                        </a>
                      </Typography>
                    </Stack>
                  </Box>
                )}

                {/* Ratings and Comments */}
                {selectedEvent.comments && selectedEvent.comments.length > 0 && (() => {
                  const { avgRating, ratingCount } = calculateRating(selectedEvent)
                  const commentsWithText = selectedEvent.comments.filter(c => c.text && c.text.trim())
                  return (
                    <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 100%' }}>
                      <Stack spacing={2}>
                        {/* Average Rating */}
                        {avgRating !== null && (
                          <Box>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                              <StarIcon fontSize="small" color="primary" />
                              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Average Rating</Typography>
                            </Stack>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Rating value={avgRating} precision={0.1} readOnly size="small" />
                              <Typography variant="body2" color="text.secondary">
                                {avgRating.toFixed(1)} ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                              </Typography>
                            </Stack>
                          </Box>
                        )}
                        
                        {/* Comments */}
                        {commentsWithText.length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Reviews</Typography>
                            <Stack spacing={1.5}>
                              {commentsWithText.map((comment, idx) => (
                                <Box key={comment._id || idx} sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                                  <Stack spacing={0.5}>
                                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                                      <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                          {comment.user?.firstName && comment.user?.lastName
                                            ? `${comment.user.firstName} ${comment.user.lastName}`
                                            : comment.user?.name || 'Anonymous'}
                                        </Typography>
                                        {typeof comment.rating === 'number' && (
                                          <Rating value={comment.rating} readOnly size="small" />
                                        )}
                                      </Stack>
                                      {currentUserType === 'admin' && comment._id && (
                                        <Button
                                          size="small"
                                          color="error"
                                          onClick={() => handleDeleteComment(comment._id)}
                                          disabled={deletingCommentId === comment._id}
                                          startIcon={deletingCommentId === comment._id ? <CircularProgress size={12} /> : <DeleteIcon fontSize="small" />}
                                          sx={{ minWidth: 'auto', px: 1 }}
                                        >
                                          {deletingCommentId === comment._id ? '' : 'Delete'}
                                        </Button>
                                      )}
                                    </Stack>
                                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                      {comment.text}
                                    </Typography>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                      {comment.createdAt && (
                                        <Typography variant="caption" color="text.disabled">
                                          {new Date(comment.createdAt).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'short',
                                            day: 'numeric'
                                          })}
                                        </Typography>
                                      )}
                                      {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
                                        <Typography variant="caption" color="text.disabled" sx={{ fontStyle: 'italic' }}>
                                          (edited)
                                        </Typography>
                                      )}
                                    </Stack>
                                  </Stack>
                                </Box>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </Stack>
                    </Box>
                  )
                })()}

                {/* Budget */}
                {canSeeSensitiveInfo(selectedEvent) && 'budget' in selectedEvent && selectedEvent.budget && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AttachMoneyIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Budget</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        ${selectedEvent.budget}
                        {'fundingSource' in selectedEvent && selectedEvent.fundingSource && (
                          <Typography component="span" variant="caption" display="block">
                            (Source: {selectedEvent.fundingSource})
                          </Typography>
                        )}
                      </Typography>
                    </Stack>
                  </Box>
                )}
              </Box>

              {/* User's Existing Review Display */}
              {canRateEvent(selectedEvent) && hasUserRated(selectedEvent) && !showReviewForm && (() => {
                const userReview = getUserReview(selectedEvent)
                if (!userReview) return null
                return (
                  <Box sx={{ p: 3, bgcolor: alpha(theme.palette.primary.main, 0.05), borderTop: '1px solid', borderColor: 'divider' }}>
                    <Stack spacing={2}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Your Review</Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            setReviewRating(userReview.rating || null)
                            setReviewText(userReview.text || '')
                            setShowReviewForm(true)
                          }}
                          startIcon={<RateReviewIcon />}
                        >
                          Edit Review
                        </Button>
                      </Stack>
                      <Box>
                        <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>Rating</Typography>
                        <Rating value={userReview.rating || 0} readOnly size="large" />
                      </Box>
                      {userReview.text && (
                        <Box>
                          <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>Review</Typography>
                          <Typography variant="body1" color="text.primary">
                            {userReview.text}
                          </Typography>
                        </Box>
                      )}
                      {userReview.updatedAt && userReview.updatedAt !== userReview.createdAt && (
                        <Typography variant="caption" color="text.disabled" sx={{ fontStyle: 'italic' }}>
                          Last edited: {new Date(userReview.updatedAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                )
              })()}

              {/* Review Form */}
              {showReviewForm && (
                <Box 
                  sx={{ p: 3, bgcolor: alpha(theme.palette.primary.main, 0.05), borderTop: '1px solid', borderColor: 'divider' }}
                >
                  <Stack spacing={2}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{hasUserRated(selectedEvent) ? 'Edit Review' : 'Leave a Review'}</Typography>
                    
                    {reviewError && (
                      <Alert severity="error" onClose={() => setReviewError(null)}>
                        {reviewError}
                      </Alert>
                    )}
                    
                    {reviewSuccess && (
                      <Alert severity="success">
                        Review submitted successfully!
                      </Alert>
                    )}

                    <Box>
                      <Typography variant="body2" sx={{ mb: 1 }}>Rating *</Typography>
                      <Rating
                        value={reviewRating}
                        onChange={(_, newValue) => setReviewRating(newValue)}
                        size="large"
                      />
                    </Box>

                    <Box>
                      <Typography variant="body2" sx={{ mb: 1 }}>Your Review (optional)</Typography>
                      <TextareaAutosize
                        minRows={3}
                        maxRows={8}
                        value={reviewText}
                        onChange={(e) => {
                          const words = e.target.value.trim().split(/\s+/).filter(w => w.length > 0)
                          const limited = words.slice(0, 100).join(' ')
                          setReviewText(words.length <= 100 ? e.target.value : limited)
                        }}
                        placeholder="Share your experience (max 100 words)..."
                        style={{
                          width: '100%',
                          padding: '12px 14px',
                          resize: 'vertical',
                          lineHeight: 1.5,
                          boxSizing: 'border-box',
                          borderRadius: 8,
                          border: `1px solid ${theme.palette.divider}`,
                          background: theme.palette.background.paper,
                          color: theme.palette.text.primary,
                          fontFamily: 'inherit',
                          fontSize: '0.95rem',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                          whiteSpace: 'pre-wrap',
                          hyphens: 'auto',
                          outline: 'none'
                        }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          mt: 0.5,
                          display: 'block',
                          color: (theme) => {
                            const count = reviewText.trim().split(/\s+/).filter(w => w.length > 0).length
                            return count >= 100 ? theme.palette.error.main : theme.palette.text.secondary
                          }
                        }}
                      >
                        {reviewText.trim().split(/\s+/).filter(w => w.length > 0).length} / 100 words
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        onClick={() => {
                          setShowReviewForm(false)
                          setReviewRating(null)
                          setReviewText('')
                          setReviewError(null)
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="contained"
                        onClick={handleSubmitReview}
                        disabled={!reviewRating || submittingReview}
                        startIcon={submittingReview ? <CircularProgress size={16} /> : null}
                      >
                        {submittingReview ? 'Submitting...' : (selectedEvent && hasUserRated(selectedEvent) ? 'Update Review' : 'Submit Review')}
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', gap: 1, flex: 1 }}>
              {isAlreadyRegistered(selectedEvent.eventName) && !registrationSuccess && (
                <Alert severity="info" sx={{ py: 0, flex: 1 }}>
                  You're already registered for this event.
                </Alert>
              )}
              {registrationSuccess && (
                <Alert severity="success" sx={{ py: 0, flex: 1 }}>
                  Successfully registered!
                </Alert>
              )}
              {registrationError && (
                <Alert severity="error" sx={{ py: 0, flex: 1 }}>
                  {registrationError}
                </Alert>
              )}
              {reviewSuccess && (
                <Alert severity="success" sx={{ py: 0, flex: 1 }}>
                  Review submitted successfully!
                </Alert>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                onClick={() => {
                  setSelectedEvent(null)
                  setRegistrationSuccess(false)
                  setRegistrationError(null)
                  setShowReviewForm(false)
                  setReviewRating(null)
                  setReviewText('')
                  setReviewError(null)
                  setReviewSuccess(false)
                }}
              >
                Close
              </Button>
              {canRateEvent(selectedEvent) && !hasUserRated(selectedEvent) && !showReviewForm && (
                <Button
                  variant="outlined"
                  onClick={() => setShowReviewForm(true)}
                  startIcon={<RateReviewIcon />}
                >
                  Leave Review
                </Button>
              )}
              {requiresRegistration(selectedEvent.eventType) &&
                !isAlreadyRegistered(selectedEvent.eventName) &&
                !isRegistrationDeadlinePassed(selectedEvent.registrationDeadline) &&
                !registrationSuccess && (
                  <Button
                    variant="contained"
                    onClick={handleRegister}
                    disabled={isRegistering}
                    startIcon={isRegistering ? <CircularProgress size={16} /> : null}
                  >
                    {isRegistering ? 'Registering...' : 'Register Now'}
                  </Button>
                )}
            </Box>
          </DialogActions>
        </Dialog>
      )}

      {/* Payment Modal */}
      {showPaymentModal && paymentData && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false)
            setPaymentData(null)
          }}
          eventId={paymentData.eventId}
          eventName={paymentData.eventName}
          amount={paymentData.amount}
          registrationData={paymentData.registrationData}
          onPaymentSuccess={() => {
            // Modal will show success message for 2 seconds before this is called
            setShowPaymentModal(false)
            setPaymentData(null)
            setRegistrationSuccess(true)
            if (selectedEvent) {
              setRegisteredEvents(prev => new Set([...prev, selectedEvent.eventName.toLowerCase().trim()]))
            }
            // Refresh the page immediately after modal closes
            window.location.reload()
          }}
        />
      )}
    </>
  );
}
