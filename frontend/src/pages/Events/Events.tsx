import { useNavigate } from 'react-router-dom'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import Rating from '@mui/material/Rating'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import PeopleIcon from '@mui/icons-material/People'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import SchoolIcon from '@mui/icons-material/School'
import BusinessIcon from '@mui/icons-material/Business'
import LinkIcon from '@mui/icons-material/Link'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import { alpha } from '@mui/material/styles'
import { useEffect, useState } from 'react'
import type { Event } from '../../api/events'
import { getAllEvents, getRegisteredUsersForExport, registerForEvent, getUserRegistrations, postEventComment } from '../../api/events'
import { getCurrentUser } from '../../api/user'
import { getUserById } from '../../api/users'
import EventCard from './EventCard'
import DashboardLayout from '../Student/components/DashboardLayout'
import PaymentModal from '../../components/PaymentModal/PaymentModal'
import { getSalesReport, type SalesReportEvent } from '../../api/sales'
import ExcelJS from 'exceljs'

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

export default function Events() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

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
  const [professorFilter, setProfessorFilter] = useState('')
  const [filterEventType, setFilterEventType] = useState<'' | 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'>('')
  const [locationFilter, setLocationFilter] = useState('')
  const [startDateFilter, setStartDateFilter] = useState('') // YYYY-MM-DD
  const [endDateFilter, setEndDateFilter] = useState('') // YYYY-MM-DD
  const [sortBy, setSortBy] = useState<'date:asc' | 'date:desc' | ''>('')
  const [showUpcomingOnly, setShowUpcomingOnly] = useState(false)
  const [showOnlyMine, setShowOnlyMine] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [view] = useState<'grid' | 'list'>('grid')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const useServerFilters = search.trim().length > 0 || professorFilter.trim().length > 0 || filterEventType !== '' || locationFilter.trim().length > 0 || startDateFilter !== '' || endDateFilter !== '' || sortBy !== ''

  // Events Office Reports State
  const [showReports, setShowReports] = useState(false)
  const [reportView, setReportView] = useState<'sales' | 'attendees'>('sales')
  const [salesData, setSalesData] = useState<SalesReportEvent[]>([])
  const [salesSummary, setSalesSummary] = useState({ totalRevenue: 0, totalPaidAttendees: 0, totalRegisteredAttendees: 0 })
  const [exportingEventId, setExportingEventId] = useState<string | null>(null)

  // Modal state
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isRegistering, setIsRegistering] = useState(false)
  const [registrationError, setRegistrationError] = useState<string | null>(null)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(new Set())
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentData, setPaymentData] = useState<{
    eventId: string
    eventName: string
    amount: number
    registrationData: { name: string; email: string; studentOrStaffId: string }
  } | null>(null)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState<number | null>(null)
  const [reviewText, setReviewText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [professorNames, setProfessorNames] = useState<string[]>([])
  const [loadingProfessors, setLoadingProfessors] = useState(false)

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

  // Check if user can see sensitive information (budget, resources)
  const canSeeSensitiveInfo = (event: Event) => {
    // Admin and events office can always see
    if (currentUserType === 'admin' || currentUserType === 'events_office') {
      return true
    }
    // Event creator can see their own event details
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
        // Show payment modal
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

        // Refresh events list
        refreshEvents()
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

      // Refresh events to show new comment
      refreshEvents()

      // Reset success message after 3 seconds
      setTimeout(() => setReviewSuccess(false), 3000)
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Failed to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  // Get dashboard path based on user type


  // Fetch events from MongoDB
  const fetchEventsFromDB = async (opts?: { q?: string; professorName?: string; eventType?: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'; location?: string; startDate?: string; endDate?: string; sortBy?: 'date:asc' | 'date:desc'; archived?: boolean }) => {
    try {
      setLoading(true)
      // Only include 'archived' filter if explicitly toggled
      const apiParams = { ...opts };
      if (showArchived) {
        apiParams.archived = true;
      } else if (showArchived === false && opts?.archived !== true) {
        // Do not set archived at all, so backend returns all (archived missing or false)
        delete apiParams.archived;
      }
      const fetchedEvents = await getAllEvents(apiParams);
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

  // Load sales report for Events Office
  const loadSalesReport = async () => {
    try {
      const data = await getSalesReport({
        eventType: filterEventType || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        sortBy: sortBy === 'date:asc' ? 'asc' : sortBy === 'date:desc' ? 'desc' : undefined
      })
      if (data.success) {
        setSalesData(data.events)
        setSalesSummary({
          totalRevenue: data.summary.totalRevenue,
          totalPaidAttendees: data.summary.totalPaidAttendees || 0,
          totalRegisteredAttendees: data.summary.totalRegisteredAttendees || data.summary.totalAttendees || 0
        })
      }
    } catch (err) {
      console.error('Error loading sales report:', err)
    }
  }

  // Export attendees to Excel
  const exportAttendees = async (eventId: string, eventName: string) => {
    try {
      setExportingEventId(eventId)
      const response = await getRegisteredUsersForExport(eventId)

      // Handle response that might be wrapped in an object
      const users = Array.isArray(response) ? response : response?.users || []

      if (!users || users.length === 0) {
        alert('No attendees found for this event')
        return
      }

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Attendees')

      worksheet.columns = [
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Email', key: 'email', width: 35 },
        { header: 'Student/Staff ID', key: 'studentOrStaffId', width: 20 },
        { header: 'Registration Date', key: 'registrationDate', width: 20 },
        { header: 'Payment Status', key: 'paymentStatus', width: 18 },
        { header: 'Payment Method', key: 'paymentMethod', width: 18 },
        { header: 'Amount Paid', key: 'amount', width: 15 }
      ]

      users.forEach((user: any) => {
        worksheet.addRow({
          name: user.name,
          email: user.email,
          studentOrStaffId: user.studentOrStaffId,
          registrationDate: user.registrationDate ? new Date(user.registrationDate).toLocaleDateString() : 'N/A',
          paymentStatus: user.paymentStatus || 'not_required',
          paymentMethod: user.paymentMethod || 'none',
          amount: user.amount ? `$${user.amount.toFixed(2)}` : '$0.00'
        })
      })

      worksheet.getRow(1).font = { bold: true }
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
      }

      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${eventName.replace(/[^a-z0-9]/gi, '_')}_attendees.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export error:', err)
      alert('Failed to export attendees')
    } finally {
      setExportingEventId(null)
    }
  }

  // Load sales report when switching to reports view
  useEffect(() => {
    if (showReports && (currentUserType === 'events_office' || currentUserType === 'admin')) {
      loadSalesReport()
    }
  }, [showReports, filterEventType, startDateFilter, endDateFilter, sortBy])

  useEffect(() => {
    // Validate date range before fetching
    if (startDateFilter && endDateFilter) {
      const s = new Date(startDateFilter)
      const e = new Date(endDateFilter)
      if (e < s) {
        setDateError('End date must be the same as or after the start date')
        return
      }
    }
    setDateError(null)

    fetchEventsFromDB(useServerFilters ? {
      q: search.trim() || undefined,
      professorName: professorFilter.trim() || undefined,
      eventType: (filterEventType || undefined) as any,
      location: locationFilter.trim() || undefined,
      startDate: startDateFilter || undefined,
      endDate: endDateFilter || undefined,
      sortBy: sortBy || undefined
    } : undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger])

  // Debounced re-fetch when search changes
  useEffect(() => {
    const t = setTimeout(() => {
      // Validate date range before fetching
      if (startDateFilter && endDateFilter) {
        const s = new Date(startDateFilter)
        const e = new Date(endDateFilter)
        if (e < s) {
          setDateError('End date must be the same as or after the start date')
          return
        }
      }
      setDateError(null)

      fetchEventsFromDB(useServerFilters ? {
        q: search.trim() || undefined,
        professorName: professorFilter.trim() || undefined,
        eventType: (filterEventType || undefined) as any,
        location: locationFilter.trim() || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        sortBy: sortBy || undefined
      } : undefined)
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, professorFilter, filterEventType, locationFilter, startDateFilter, endDateFilter, sortBy])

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
  function getDisplayName(user: unknown): string {
    if (!user || typeof user !== 'object') return ''
    const userObj = user as UserReference
    if (userObj.adminName) return userObj.adminName
    if (userObj.eventName) return userObj.eventName
    if (userObj.companyName) return userObj.companyName
    if (userObj.firstName && userObj.lastName) return `${userObj.firstName} ${userObj.lastName}`
    return userObj.name || userObj.email || 'Unknown'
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
    // If server already filtered by q/eventType, don't re-filter by text here to avoid hiding server matches
    const matchesSearch = useServerFilters ? true : (eventName.includes(q) || eventType.includes(q) || organizerName.includes(q))
    if (!matchesSearch) return false

    // When searching/filtering, optionally show only upcoming
    if (useServerFilters && showUpcomingOnly) {
      if (new Date(event.startTime) <= new Date()) return false
    }

    // Respect per-event exclusion lists so certain user roles don't see the event
    const excludedList = 'excludedUserTypes' in event && Array.isArray((event as any).excludedUserTypes) ? (event as any).excludedUserTypes as string[] : []
    if (currentUserType && excludedList.length > 0 && excludedList.includes(currentUserType)) return false

    // Check if user is owner or participant of this workshop (for professors)
    const ownerIdString = typeof event.ownerId === 'string'
      ? event.ownerId
      : (event.ownerId as { _id?: string })?._id
    const isOwner = currentUserId && ownerIdString === currentUserId

    // Check if professor is participating in this workshop
    const professorParticipants = 'professorParticipants' in event && Array.isArray(event.professorParticipants)
      ? event.professorParticipants
      : []
    const isProfessorParticipant = currentUserType === 'professor' && currentUserId && professorParticipants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )

    // STATUS FILTER: Only show published/approved events to regular users
    // Exceptions: Events Office, Admin, and Professors (for their own/participating workshops)
    const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
    const isProfessorOwnerOrParticipant = currentUserType === 'professor' && (isOwner || isProfessorParticipant)

    if (!isAdminOrEventsOffice && !isProfessorOwnerOrParticipant) {
      // Regular users (students, staff, TAs, vendors) can only see published events
      // For workshops, also allow 'approved' status (but typically should be published)
      if (event.eventType === 'workshop') {
        const workshopStatus = 'status' in event ? (event as { status?: string }).status : undefined
        if (workshopStatus !== 'published' && workshopStatus !== 'approved') {
          return false
        }
      }
      // For other event types (trips, bazaars, etc.), check if they have a status field
      // If no status field, assume it's visible (backwards compatibility)
      const eventStatus = 'status' in event ? (event as { status?: string }).status : undefined
      if (eventStatus && eventStatus !== 'published' && eventStatus !== 'approved') {
        return false
      }
    }

    if (!showOnlyMine) return true

    // Use CURRENT participants data (local state)
    const participants = 'participants' in event && Array.isArray(event.participants)
      ? event.participants
      : []
    const isRegisteredParticipant = currentUserId && participants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )

    // For professors, also check if they're in professorParticipants (workshops they're teaching/participating in)
    if (currentUserType === 'professor' && event.eventType === 'workshop') {
      return isRegisteredParticipant || isProfessorParticipant
    }

    return isRegisteredParticipant
  })

  const upcomingEvents = filteredEvents.filter(event => {
    const now = new Date()
    const isRegistrationOpen = !event.registrationDeadline || new Date(event.registrationDeadline) > now
    return new Date(event.startTime) > now && isRegistrationOpen
  })

  const pastEvents = filteredEvents.filter(event => {
    const now = new Date()
    const isRegistrationClosed = event.registrationDeadline && new Date(event.registrationDeadline) <= now
    return new Date(event.startTime) <= now || isRegistrationClosed
  })

  // For professors: separate out workshops they created
  const myCreatedWorkshops = currentUserType === 'professor'
    ? events.filter(event => {
      const ownerIdString = typeof event.ownerId === 'string'
        ? event.ownerId
        : (event.ownerId as { _id?: string })?._id
      return event.eventType === 'workshop' && ownerIdString === currentUserId
    })
    : []

  const upcomingCreatedWorkshops = myCreatedWorkshops.filter(event => new Date(event.startTime) > new Date())
  const pastCreatedWorkshops = myCreatedWorkshops.filter(event => new Date(event.startTime) <= new Date())
  return (
    <DashboardLayout>
      <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3, md: 4 } }}>
        <Stack spacing={3}>
          {/* Header */}
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 600, mb: 0.5 }}>
                Events
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Discover and join upcoming events at your university
              </Typography>
            </Box>
          </Stack>

          {/* Admin & Events Office Reports Toggle */}
          {(currentUserType === 'events_office' || currentUserType === 'admin') && (
            <Card sx={{ bgcolor: (theme) => alpha(theme.palette.background.paper, 0.6) }}>
              <CardContent>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Button
                    onClick={() => setShowReports(false)}
                    variant={!showReports ? 'contained' : 'outlined'}
                    startIcon={<span>📋</span>}
                  >
                    Events List
                  </Button>
                  <Button
                    onClick={() => { setShowReports(true); setReportView('sales') }}
                    variant={showReports && reportView === 'sales' ? 'contained' : 'outlined'}
                    startIcon={<span>💰</span>}
                  >
                    Sales Report
                  </Button>
                  <Button
                    onClick={() => { setShowReports(true); setReportView('attendees') }}
                    variant={showReports && reportView === 'attendees' ? 'contained' : 'outlined'}
                    startIcon={<span>👥</span>}
                  >
                    Attendees Report
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}

          {/* Sales Summary (only when in sales report view) */}
          {showReports && reportView === 'sales' && (currentUserType === 'events_office' || currentUserType === 'admin') && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Card>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">Total Revenue</Typography>
                    <Typography variant="h4" sx={{ color: 'success.main', fontWeight: 600, mt: 1 }}>
                      ${salesSummary.totalRevenue.toFixed(2)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Card>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">Paid Attendees</Typography>
                    <Typography variant="h4" sx={{ color: 'info.main', fontWeight: 600, mt: 1 }}>
                      {salesSummary.totalPaidAttendees}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Card>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">Total Registered</Typography>
                    <Typography variant="h4" sx={{ color: 'primary.main', fontWeight: 600, mt: 1 }}>
                      {salesSummary.totalRegisteredAttendees}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Search and Filters */}
          <Card sx={{ bgcolor: (theme) => alpha(theme.palette.background.paper, 0.6) }}>
            <CardContent>
              <Stack spacing={2}>
                {/* Search Row */}
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <TextField
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by event name, type, or organizer..."
                    variant="outlined"
                    size="small"
                    sx={{ flexGrow: 1, minWidth: 250 }}
                  />
                  <TextField
                    value={professorFilter}
                    onChange={e => setProfessorFilter(e.target.value)}
                    placeholder="Professor name"
                    variant="outlined"
                    size="small"
                    sx={{ minWidth: 200 }}
                  />
                  <TextField
                    value={locationFilter}
                    onChange={e => setLocationFilter(e.target.value)}
                    placeholder="Location"
                    variant="outlined"
                    size="small"
                    sx={{ minWidth: 150 }}
                  />
                </Stack>

                {/* Date and Type Filters Row */}
                <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
                  <TextField
                    type="date"
                    value={startDateFilter}
                    onChange={e => setStartDateFilter(e.target.value)}
                    label="Start Date"
                    variant="outlined"
                    size="small"
                    InputLabelProps={{ shrink: true }}
                    sx={{ minWidth: 150 }}
                  />
                  <TextField
                    type="date"
                    value={endDateFilter}
                    onChange={e => setEndDateFilter(e.target.value)}
                    label="End Date"
                    variant="outlined"
                    size="small"
                    InputLabelProps={{ shrink: true }}
                    sx={{ minWidth: 150 }}
                  />
                  <TextField
                    select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as any)}
                    label="Sort By"
                    variant="outlined"
                    size="small"
                    sx={{ minWidth: 150 }}
                  >
                    <MenuItem value="">Default sort</MenuItem>
                    <MenuItem value="date:asc">Date ↑ (earliest first)</MenuItem>
                    <MenuItem value="date:desc">Date ↓ (latest first)</MenuItem>
                  </TextField>
                  <TextField
                    select
                    value={filterEventType}
                    onChange={e => setFilterEventType(e.target.value as any)}
                    label="Event Type"
                    variant="outlined"
                    size="small"
                    sx={{ minWidth: 150 }}
                  >
                    <MenuItem value="">All types</MenuItem>
                    <MenuItem value="workshop">Workshop</MenuItem>
                    <MenuItem value="trip">Trip</MenuItem>
                    <MenuItem value="bazaar">Bazaar</MenuItem>
                    <MenuItem value="booth">Booth</MenuItem>
                    <MenuItem value="conference">Conference</MenuItem>
                  </TextField>

                </Stack>

                {/* Date Error */}
                {dateError && (
                  <Typography variant="body2" color="error">
                    {dateError}
                  </Typography>
                )}

                {/* Action Buttons Row */}
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {useServerFilters && (
                    <Button
                      onClick={() => setShowUpcomingOnly(v => !v)}
                      variant={showUpcomingOnly ? 'contained' : 'outlined'}
                      size="small"
                    >
                      {showUpcomingOnly ? 'Showing Upcoming Only' : 'Show Upcoming Only'}
                    </Button>
                  )}

                  {!(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && (
                    <Button
                      onClick={() => setShowOnlyMine(v => !v)}
                      variant={showOnlyMine ? 'contained' : 'outlined'}
                      size="small"
                    >
                      {showOnlyMine ? 'Show All Events' : 'My Events'}
                    </Button>
                  )}

                  {currentUserType === 'events_office' && (
                    <Button
                      onClick={() => {
                        setShowArchived(v => !v);
                        setRefreshTrigger(prev => prev + 1);
                      }}
                      variant={showArchived ? 'contained' : 'outlined'}
                      size="small"
                    >
                      {showArchived ? 'Active Events' : 'Archived Events'}
                    </Button>
                  )}

                  {(search.trim() || professorFilter.trim() || filterEventType || locationFilter.trim() || startDateFilter || endDateFilter || sortBy) && (
                    <Button
                      onClick={() => {
                        setSearch('');
                        setProfessorFilter('');
                        setFilterEventType('');
                        setLocationFilter('');
                        setStartDateFilter('');
                        setEndDateFilter('');
                        setSortBy('');
                        setDateError(null);
                        setShowUpcomingOnly(false);
                        setRefreshTrigger(prev => prev + 1)
                      }}
                      variant="outlined"
                      size="small"
                      color="secondary"
                    >
                      Clear Filters
                    </Button>
                  )}

                  <Button
                    onClick={refreshEvents}
                    variant="outlined"
                    size="small"
                  >
                    Refresh
                  </Button>

                  {(currentUserType === 'events_office' || currentUserType === 'eventsoffice') && (
                    <Button
                      onClick={() => navigate('/my-conferences')}
                      variant="contained"
                      size="small"
                    >
                      My Conferences
                    </Button>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          {loading ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body1" color="text.secondary">Loading events...</Typography>
            </Box>
          ) : error ? (
            <Card sx={{ bgcolor: (theme) => alpha(theme.palette.error.main, 0.1), border: (theme) => `1px solid ${theme.palette.error.main}` }}>
              <CardContent>
                <Typography color="error">{error}</Typography>
              </CardContent>
            </Card>
          ) : showReports && (currentUserType === 'events_office' || currentUserType === 'admin') ? (
            // Reports View for Events Office and Admin
            <div className="bg-[#1a1629] rounded-xl border border-[#271E37] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#271E37]">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Event Name</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Type</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-[#a78bfa]">Date</th>
                      {reportView === 'sales' ? (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Price</th>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Paid</th>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Revenue</th>
                        </>
                      ) : (
                        <>
                          <th className="px-6 py-4 text-right text-sm font-semibold text-[#a78bfa]">Registered</th>
                          <th className="px-6 py-4 text-center text-sm font-semibold text-[#a78bfa]">Actions</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#271E37]">
                    {reportView === 'sales' ? (
                      salesData.map((sale) => (
                        <tr key={sale.eventId} className="hover:bg-[#271E37] transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-white font-medium">{sale.eventName}</p>
                              <p className="text-sm text-gray-400">{sale.location || 'N/A'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">
                              {sale.eventType}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-300">
                            {new Date(sale.startTime).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right text-gray-300">
                            ${sale.price.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right text-gray-300">
                            {sale.paidCount}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-green-400">
                            ${sale.revenue.toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      events.map((event) => (
                        <tr key={event._id} className="hover:bg-[#271E37] transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-white font-medium">{event.eventName}</p>
                              <p className="text-sm text-gray-400">{event.location || 'N/A'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#7c3aed] bg-opacity-20 text-[#a78bfa] capitalize">
                              {event.eventType}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-300">
                            {new Date(event.startTime).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right text-gray-300">
                            {('participants' in event ? (event.participants as any[])?.length : 0) || 0}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => exportAttendees(event._id, event.eventName)}
                              disabled={exportingEventId === event._id}
                              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-1 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {exportingEventId === event._id ? 'Exporting...' : '📥 Export'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {((reportView === 'sales' && salesData.length === 0) || (reportView === 'attendees' && events.length === 0)) && (
                <Card>
                  <CardContent sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant="body1" color="text.secondary">
                      No data available
                    </Typography>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <>
              {useServerFilters ? (
                <section className="mb-12">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-8 w-1 bg-blue-500 rounded-full"></div>
                    <h2 className="text-2xl font-semibold text-[#a78bfa]">
                      Search Results
                    </h2>
                    {(startDateFilter || endDateFilter) && (
                      <span className="ml-3 text-sm text-gray-300">
                        Date: {startDateFilter || 'any'} 17 {endDateFilter || 'any'}
                      </span>
                    )}
                    <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
                      {filteredEvents.length}
                    </span>
                  </div>
                  {filteredEvents.length === 0 ? (
                    <Card>
                      <CardContent sx={{ textAlign: 'center', py: 6 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                          No events match your search
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Try a different keyword or clear filters.
                        </Typography>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
                      {filteredEvents.map(event => {
                        const { avgRating, ratingCount } = calculateRating(event)
                        return (
                          <EventCard
                            key={event._id}
                            event={event}
                            avgRating={avgRating}
                            ratingCount={ratingCount}
                            onClick={() => setSelectedEvent(event)}
                          />
                        )
                      })}
                    </div>
                  )}
                </section>
              ) : (
                <>
                  {/* My Created Workshops Section - Only for professors */}
                  {currentUserType === 'professor' && myCreatedWorkshops.length > 0 && (
                    <Box sx={{ mb: 4 }}>
                      <Accordion defaultExpanded sx={{ bgcolor: 'transparent', boxShadow: 'none', '&:before': { display: 'none' } }}>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="h5" sx={{ fontWeight: 600 }}>
                              My Created Workshops
                            </Typography>
                            <Chip label={myCreatedWorkshops.length} size="small" color="secondary" />
                          </Stack>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 0, pb: 2 }}>
                          {/* Upcoming Created Workshops */}
                          {upcomingCreatedWorkshops.length > 0 && (
                            <Box sx={{ pl: 2, mb: 2 }}>
                              <Accordion defaultExpanded sx={{ bgcolor: 'transparent', boxShadow: 'none', '&:before': { display: 'none' } }}>
                                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2 }}>
                                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    Upcoming ({upcomingCreatedWorkshops.length})
                                  </Typography>
                                </AccordionSummary>
                                <AccordionDetails sx={{ px: 0 }}>
                                  <Box
                                    sx={{
                                      display: 'grid',
                                      gap: 3,
                                      gridTemplateColumns: {
                                        xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                                        lg: `repeat(${Math.min(upcomingCreatedWorkshops.length, 3)}, minmax(0, 1fr))`,
                                      },
                                    }}
                                  >
                                    {upcomingCreatedWorkshops.map(event => {
                                      const { avgRating, ratingCount } = calculateRating(event)
                                      return (
                                        <EventCard
                                          key={event._id}
                                          event={event}
                                          avgRating={avgRating}
                                          ratingCount={ratingCount}
                                          onClick={() => setSelectedEvent(event)}
                                        />
                                      )
                                    })}
                                  </Box>
                                </AccordionDetails>
                              </Accordion>
                            </Box>
                          )}

                          {/* Past Created Workshops */}
                          {pastCreatedWorkshops.length > 0 && (
                            <Box sx={{ pl: 2 }}>
                              <Accordion defaultExpanded sx={{ bgcolor: 'transparent', boxShadow: 'none', '&:before': { display: 'none' } }}>
                                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2 }}>
                                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    Past ({pastCreatedWorkshops.length})
                                  </Typography>
                                </AccordionSummary>
                                <AccordionDetails sx={{ px: 0 }}>
                                  <Box
                                    sx={{
                                      display: 'grid',
                                      gap: 3,
                                      gridTemplateColumns: {
                                        xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                                        lg: `repeat(${Math.min(pastCreatedWorkshops.length, 3)}, minmax(0, 1fr))`,
                                      },
                                    }}
                                  >
                                    {pastCreatedWorkshops.map(event => {
                                      const { avgRating, ratingCount } = calculateRating(event)
                                      return (
                                        <EventCard
                                          key={event._id}
                                          event={event}
                                          avgRating={avgRating}
                                          ratingCount={ratingCount}
                                          onClick={() => setSelectedEvent(event)}
                                        />
                                      )
                                    })}
                                  </Box>
                                </AccordionDetails>
                              </Accordion>
                            </Box>
                          )}
                        </AccordionDetails>
                      </Accordion>
                    </Box>
                  )}

                  <Box sx={{ mb: 4 }}>
                    <Accordion defaultExpanded sx={{ bgcolor: 'transparent', boxShadow: 'none', '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="h5" sx={{ fontWeight: 600 }}>
                            Upcoming Events
                          </Typography>
                          <Chip label={upcomingEvents.length} size="small" color="success" />
                        </Stack>
                      </AccordionSummary>
                      <AccordionDetails sx={{ px: 0, pb: 2 }}>
                        {upcomingEvents.length === 0 ? (
                          <Card>
                            <CardContent sx={{ textAlign: 'center', py: 6 }}>
                              <Typography variant="body1" color="text.secondary" gutterBottom>
                                No upcoming events scheduled.
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                Check back later for new events!
                              </Typography>
                            </CardContent>
                          </Card>
                        ) : (
                          <Box
                            sx={{
                              display: 'grid',
                              gap: 3,
                              gridTemplateColumns: {
                                xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                                lg: `repeat(${Math.min(upcomingEvents.length, 3)}, minmax(0, 1fr))`,
                              },
                            }}
                          >
                            {upcomingEvents.map(event => {
                              const { avgRating, ratingCount } = calculateRating(event)
                              return (
                                <EventCard
                                  key={event._id}
                                  event={event}
                                  avgRating={avgRating}
                                  ratingCount={ratingCount}
                                  onClick={() => setSelectedEvent(event)}
                                />
                              )
                            })}
                          </Box>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  </Box>

                  <Box>
                    <Accordion defaultExpanded sx={{ bgcolor: 'transparent', boxShadow: 'none', '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="h5" sx={{ fontWeight: 600 }}>
                            Past Events
                          </Typography>
                          <Chip label={pastEvents.length} size="small" />
                        </Stack>
                      </AccordionSummary>
                      <AccordionDetails sx={{ px: 0, pb: 2 }}>
                        {pastEvents.length === 0 ? (
                          <Card>
                            <CardContent sx={{ textAlign: 'center', py: 6 }}>
                              <Typography variant="body1" color="text.secondary" gutterBottom>
                                No past events to show.
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                Events will appear here after they end.
                              </Typography>
                            </CardContent>
                          </Card>
                        ) : (
                          <Box
                            sx={{
                              display: 'grid',
                              gap: 3,
                              gridTemplateColumns: {
                                xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                                lg: `repeat(${Math.min(pastEvents.length, 3)}, minmax(0, 1fr))`,
                              },
                            }}
                          >
                            {pastEvents.map(event => {
                              const { avgRating, ratingCount } = calculateRating(event)
                              return (
                                <EventCard
                                  key={event._id}
                                  event={event}
                                  avgRating={avgRating}
                                  ratingCount={ratingCount}
                                  onClick={() => setSelectedEvent(event)}
                                />
                              )
                            })}
                          </Box>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  </Box>
                </>
              )}
            </>
          )}
        </Stack>
      </Container>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <Dialog
          open
          onClose={() => setSelectedEvent(null)}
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
          <DialogContent dividers sx={{ py: 2 }}>
            <Stack spacing={2}>
              {/* Description */}
              <Typography variant="body2" color="text.primary">
                {selectedEvent.description || 'Details for this event will be shared soon.'}
              </Typography>

              <Divider />

              {/* Basic Info */}
              <Grid container spacing={0.75}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Stack spacing={0.5}>
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <CalendarMonthRoundedIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Date & Time
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                          {formatDateRange(selectedEvent.startTime, selectedEvent.endTime)}
                        </Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <PlaceRoundedIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Location
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                          {selectedEvent.location || 'Location TBA'}
                        </Typography>
                      </Box>
                    </Stack>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Stack spacing={0.5}>
                    {typeof selectedEvent.ownerId === 'object' && selectedEvent.ownerId !== null && (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Organized by
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                          {getDisplayName(selectedEvent.ownerId)}
                        </Typography>
                      </Box>
                    )}
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Registration Deadline
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                        {selectedEvent.registrationDeadline
                          ? formatDateRange(selectedEvent.registrationDeadline)
                          : 'Not announced'}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>

              {/* Type-specific details */}
              {'capacity' in selectedEvent && selectedEvent.capacity && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <PeopleIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Capacity
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                      {selectedEvent.capacity} participants
                      {'participants' in selectedEvent && selectedEvent.participants && (
                        <Typography component="span" variant="caption" color="text.secondary">
                          {' '}({selectedEvent.participants.length} registered)
                        </Typography>
                      )}
                    </Typography>
                  </Box>
                </Stack>
              )}

              {'price' in selectedEvent && selectedEvent.price !== undefined && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <AttachMoneyIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Price
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '0.875rem', fontWeight: 500 }}>
                      {selectedEvent.price === 0 ? 'Free' : `$${selectedEvent.price}`}
                    </Typography>
                  </Box>
                </Stack>
              )}

              {'faculty' in selectedEvent && selectedEvent.faculty && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <SchoolIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Faculty
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                      {selectedEvent.faculty}
                    </Typography>
                  </Box>
                </Stack>
              )}

              {professorNames.length > 0 && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <SchoolIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Professors Participating
                    </Typography>
                    {loadingProfessors ? (
                      <CircularProgress size={16} />
                    ) : (
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        {professorNames.join(', ')}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              )}

              {'fullAgenda' in selectedEvent && selectedEvent.fullAgenda && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                    Agenda
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                    {selectedEvent.fullAgenda}
                  </Typography>
                </Box>
              )}

              {'websiteLink' in selectedEvent && selectedEvent.websiteLink && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <LinkIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Website
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                      <a
                        href={selectedEvent.websiteLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'inherit', textDecoration: 'underline' }}
                      >
                        {selectedEvent.websiteLink}
                      </a>
                    </Typography>
                  </Box>
                </Stack>
              )}

              {canSeeSensitiveInfo(selectedEvent) && 'budget' in selectedEvent && selectedEvent.budget && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Budget
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                    ${selectedEvent.budget}
                    {'fundingSource' in selectedEvent && selectedEvent.fundingSource && (
                      <Typography component="span" variant="caption" color="text.secondary">
                        {' '}(Source: {selectedEvent.fundingSource})
                      </Typography>
                    )}
                  </Typography>
                </Box>
              )}

              {canSeeSensitiveInfo(selectedEvent) && 'extraResources' in selectedEvent && selectedEvent.extraResources && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                    Additional Resources
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                    {selectedEvent.extraResources}
                  </Typography>
                </Box>
              )}

              {'size' in selectedEvent && selectedEvent.size && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <BusinessIcon fontSize="small" color="action" sx={{ mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Booth Size
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                      {selectedEvent.size}
                    </Typography>
                  </Box>
                </Stack>
              )}

              {'companies' in selectedEvent && selectedEvent.companies && selectedEvent.companies.length > 0 && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                    Participating Companies
                  </Typography>
                  <Stack spacing={0.75}>
                    {selectedEvent.companies.map((company, index) => (
                      <Card key={index} variant="outlined" sx={{ p: 1 }}>
                        <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                          Booth Size: {company.boothSize}
                        </Typography>
                      </Card>
                    ))}
                  </Stack>
                </Box>
              )}

              {/* Reviews */}
              {selectedEvent.comments && selectedEvent.comments.length > 0 && (
                <>
                  <Divider />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                      Reviews & Ratings
                    </Typography>
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1.5 }}>
                      {(() => {
                        const { avgRating, ratingCount } = calculateRating(selectedEvent)
                        return avgRating ? (
                          <>
                            <Rating value={avgRating} readOnly size="small" precision={0.1} />
                            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                              {avgRating.toFixed(1)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                            </Typography>
                          </>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            No ratings yet
                          </Typography>
                        )
                      })()}
                    </Stack>
                    {selectedEvent.comments.filter(c => c.text).slice(0, 3).map((comment, index) => (
                      <Card key={index} variant="outlined" sx={{ p: 1.5, mb: 0.75 }}>
                        <Stack spacing={0.5}>
                          {comment.rating && (
                            <Rating value={comment.rating} readOnly size="small" />
                          )}
                          {comment.text && (
                            <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                              {comment.text}
                            </Typography>
                          )}
                          {comment.user && (
                            <Typography variant="caption" color="text.secondary">
                              — {comment.user.firstName || comment.user.name || 'Anonymous'}
                            </Typography>
                          )}
                        </Stack>
                      </Card>
                    ))}
                  </Box>
                </>
              )}

              {/* Review Form - Only for ended events */}
              {hasEventEnded(selectedEvent.endTime) && (
                <Box>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                    Rate & Review This Event
                  </Typography>

                  {!showReviewForm ? (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => setShowReviewForm(true)}
                      fullWidth
                    >
                      Write a Review
                    </Button>
                  ) : (
                    <Card variant="outlined" sx={{ p: 1.5 }}>
                      <Stack spacing={1.5}>
                        <Box>
                          <Typography variant="body2" sx={{ mb: 1 }}>
                            Rating *
                          </Typography>
                          <Rating
                            value={reviewRating}
                            onChange={(_, newValue) => setReviewRating(newValue)}
                            size="large"
                          />
                        </Box>
                        <TextField
                          label="Your Review (Optional)"
                          multiline
                          rows={3}
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder="Share your experience with this event..."
                          fullWidth
                        />
                        {reviewError && (
                          <Alert severity="error">{reviewError}</Alert>
                        )}
                        <Stack direction="row" spacing={1}>
                          <Button
                            variant="contained"
                            onClick={handleSubmitReview}
                            disabled={!reviewRating || submittingReview}
                            startIcon={submittingReview ? <CircularProgress size={16} /> : null}
                          >
                            {submittingReview ? 'Submitting...' : 'Submit Review'}
                          </Button>
                          <Button
                            variant="outlined"
                            onClick={() => {
                              setShowReviewForm(false)
                              setReviewRating(null)
                              setReviewText('')
                              setReviewError(null)
                            }}
                            disabled={submittingReview}
                          >
                            Cancel
                          </Button>
                        </Stack>
                      </Stack>
                    </Card>
                  )}
                </Box>
              )}

              {/* Registration Feedback */}
              {reviewSuccess && (
                <Alert severity="success">
                  Thank you for your review!
                </Alert>
              )}
              {registrationSuccess && (
                <Alert severity="success">
                  You're successfully registered for this event!
                </Alert>
              )}
              {registrationError && (
                <Alert severity="error">
                  {registrationError}
                </Alert>
              )}
              {isRegistrationDeadlinePassed(selectedEvent.registrationDeadline) && (
                <Alert severity="warning">
                  Registration deadline has passed for this event.
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            {isAlreadyRegistered(selectedEvent.eventName) && !registrationSuccess ? (
              <Alert severity="info" sx={{ py: 0, flex: 1, mr: 2 }}>
                You're already registered for this event.
              </Alert>
            ) : (
              <Box sx={{ flex: 1 }} />
            )}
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
            setShowPaymentModal(false)
            setPaymentData(null)
            setRegistrationSuccess(true)
            if (selectedEvent) {
              setRegisteredEvents(prev => new Set([...prev, selectedEvent.eventName.toLowerCase().trim()]))
            }
            refreshEvents()
          }}
        />
      )}
    </DashboardLayout>
  )
}