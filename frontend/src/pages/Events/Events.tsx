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
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import CircularProgress from '@mui/material/CircularProgress'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import PeopleIcon from '@mui/icons-material/People'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import SchoolIcon from '@mui/icons-material/School'
import BusinessIcon from '@mui/icons-material/Business'
import LinkIcon from '@mui/icons-material/Link'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import StarIcon from '@mui/icons-material/Star'
import RateReviewIcon from '@mui/icons-material/RateReview'
import DeleteIcon from '@mui/icons-material/Delete'
import CancelIcon from '@mui/icons-material/Cancel'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import PublishIcon from '@mui/icons-material/Publish'
import BlockIcon from '@mui/icons-material/Block'
import EditIcon from '@mui/icons-material/Edit'
import ArchiveIcon from '@mui/icons-material/Archive'
import QrCodeIcon from '@mui/icons-material/QrCode'
import DownloadIcon from '@mui/icons-material/Download'
import GroupsIcon from '@mui/icons-material/Groups'
import WarningIcon from '@mui/icons-material/Warning'
import Paper from '@mui/material/Paper'
import FlagIcon from '@mui/icons-material/Flag'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Rating from '@mui/material/Rating'
import { alpha, useTheme } from '@mui/material/styles'
import { useEffect, useState } from 'react'
import type { Event } from '../../api/events'
import { getAllEvents, getRegisteredUsersForExport, registerForEvent, getUserRegistrations, cancelRegistration, postEventComment, deleteEventComment, getWorkshopParticipants, type WorkshopParticipant, createWorkshop, updateWorkshop, type CreateWorkshopData, approveWorkshop, publishWorkshop, rejectWorkshop, requestWorkshopEdit, unrequestWorkshopEdit, archiveEvent, deleteEvent, updateEventRestrictions, generateEventQRCode } from '../../api/events'
import { getFavorites, addFavorite, removeFavorite } from '../../api/favorites'
import { getCurrentUser } from '../../api/user'
import { getUserById, getAllProfessors, type Professor } from '../../api/users'
import EventCard from './EventCard'
import DashboardLayout from '../Student/components/DashboardLayout'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import PaymentModal from '../../components/PaymentModal/PaymentModal'
import { getSalesReport, type SalesReportEvent } from '../../api/sales'
import { submitEventComplaint } from '../../api/complaints'
import ExcelJS from 'exceljs'
import TextareaAutosize from '@mui/material/TextareaAutosize'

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
  const theme = useTheme()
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
  const [filterEventType, setFilterEventType] = useState<'' | 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference' | 'awg_event'>('')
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
  const [salesSortBy, setSalesSortBy] = useState<'revenue:asc' | 'revenue:desc' | ''>('')

  // Modal state
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isRegistering, setIsRegistering] = useState(false)
  const [registrationError, setRegistrationError] = useState<string | null>(null)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(new Set())
  const [registrationMap, setRegistrationMap] = useState<Map<string, string>>(new Map())
  const [favoriteEvents, setFavoriteEvents] = useState<Set<string>>(new Set())
  const [isUnregistering, setIsUnregistering] = useState(false)
  const [unregisterError, setUnregisterError] = useState<string | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentData, setPaymentData] = useState<{
    eventId: string
    eventName: string
    amount: number
    registrationData: { name: string; email: string; studentOrStaffId: string }
  } | null>(null)
  const [showRegistrationForm, setShowRegistrationForm] = useState(false)
  const [registrationFormData, setRegistrationFormData] = useState({
    name: '',
    universityId: '',
    phoneNumber: ''
  })
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState<number | null>(null)
  const [reviewText, setReviewText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [showComplaintDialog, setShowComplaintDialog] = useState(false)
  const [complaintText, setComplaintText] = useState('')
  const [complaintCategory, setComplaintCategory] = useState<'logistics' | 'content' | 'behavior' | 'safety' | 'accessibility' | 'other'>('other')
  const [submittingComplaint, setSubmittingComplaint] = useState(false)
  const [complaintError, setComplaintError] = useState<string | null>(null)
  const [complaintSuccess, setComplaintSuccess] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)
  const [professorNames, setProfessorNames] = useState<string[]>([])
  const [loadingProfessors, setLoadingProfessors] = useState(false)
  const [showSuccessSnackbar, setShowSuccessSnackbar] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [scheduleConflict, setScheduleConflict] = useState<{
    conflicts: Array<{ eventName: string; eventType: string; date: string; timeConflict: boolean }>;
    details: string;
  } | null>(null)
  const [showConflictDialog, setShowConflictDialog] = useState(false)
  const [pendingRegistration, setPendingRegistration] = useState<any>(null)
  const [vendorNames, setVendorNames] = useState<string[]>([])
  const [loadingVendors, setLoadingVendors] = useState(false)
  const [showParticipants, setShowParticipants] = useState(false)
  const [participantsData, setParticipantsData] = useState<{
    eventName: string;
    capacity: number;
    currentParticipants: number;
    remainingSpots: number;
    participants: WorkshopParticipant[];
  } | null>(null)
  const [loadingParticipants, setLoadingParticipants] = useState(false)

  // Events Office workshop management state
  const [workshopActionLoading, setWorkshopActionLoading] = useState(false)
  const [workshopActionError, setWorkshopActionError] = useState<string | null>(null)
  const [workshopActionSuccess, setWorkshopActionSuccess] = useState<string | null>(null)

  // Event restrictions management state
  const [showRestrictionsDialog, setShowRestrictionsDialog] = useState(false)
  const [restrictionsLoading, setRestrictionsLoading] = useState(false)
  const [selectedRestrictions, setSelectedRestrictions] = useState<string[]>([])

  // QR Code state
  const [showQRDialog, setShowQRDialog] = useState(false)
  const [qrCodeData, setQRCodeData] = useState<string | null>(null)
  const [qrLoading, setQRLoading] = useState(false)

  // Workshop Creation/Editing State
  const [showWorkshopDialog, setShowWorkshopDialog] = useState(false)
  const [editingWorkshop, setEditingWorkshop] = useState<Event | null>(null)
  const [workshopFormData, setWorkshopFormData] = useState({
    workshopName: '',
    location: 'GUC Cairo',
    startDate: '',
    endDate: '',
    shortDescription: '',
    fullAgenda: '',
    facultyResponsible: '',
    professorParticipants: [] as string[],
    requiredBudget: 0,
    fundingSource: 'GUC',
    extraResources: '',
    capacity: 30,
    registrationDeadline: '',
    price: 0
  })
  const [allProfessors, setAllProfessors] = useState<Professor[]>([])
  const [loadingAllProfessors, setLoadingAllProfessors] = useState(false)
  const [submittingWorkshop, setSubmittingWorkshop] = useState(false)
  const [workshopError, setWorkshopError] = useState<string | null>(null)
  const [workshopSuccess, setWorkshopSuccess] = useState(false)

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
  const currentUserId = currentUserInfo?.id || null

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
  function refreshEvents() {
    setRefreshTrigger(prev => prev + 1)
  }

  // Load all professors for workshop form
  useEffect(() => {
    const loadProfessors = async () => {
      if (currentUserType !== 'professor') return
      setLoadingAllProfessors(true)
      try {
        const response = await getAllProfessors()
        setAllProfessors(response.professors || [])
      } catch (error) {
        console.error('Failed to load professors:', error)
      } finally {
        setLoadingAllProfessors(false)
      }
    }
    loadProfessors()
  }, [currentUserType])

  // Handle workshop form field changes
  const handleWorkshopFieldChange = (field: string, value: any) => {
    // If changing professorParticipants, ensure current user cannot be removed
    if (field === 'professorParticipants' && currentUserId) {
      const participants = value as string[]
      if (!participants.includes(currentUserId)) {
        // Always include current user
        value = [...participants, currentUserId]
      }
    }
    setWorkshopFormData(prev => ({ ...prev, [field]: value }))
  }

  // Open create workshop dialog
  const handleOpenCreateWorkshop = () => {
    setEditingWorkshop(null)
    setWorkshopFormData({
      workshopName: '',
      location: 'GUC Cairo',
      startDate: '',
      endDate: '',
      shortDescription: '',
      fullAgenda: '',
      facultyResponsible: '',
      professorParticipants: currentUserId ? [currentUserId] : [],
      requiredBudget: 0,
      fundingSource: 'GUC',
      extraResources: '',
      capacity: 30,
      registrationDeadline: '',
      price: 0
    })
    setWorkshopError(null)
    setWorkshopSuccess(false)
    setShowWorkshopDialog(true)
  }

  // Open edit workshop dialog
  const handleOpenEditWorkshop = (workshop: Event) => {
    setEditingWorkshop(workshop)
    
    // Pre-populate form with workshop data
    const professorIds = 'professorParticipants' in workshop && Array.isArray(workshop.professorParticipants)
      ? workshop.professorParticipants.map(p => typeof p === 'string' ? p : (p as any)._id)
      : []

    setWorkshopFormData({
      workshopName: workshop.eventName || '',
      location: workshop.location || 'GUC Cairo',
      startDate: workshop.startTime ? new Date(workshop.startTime).toISOString().slice(0, 16) : '',
      endDate: workshop.endTime ? new Date(workshop.endTime).toISOString().slice(0, 16) : '',
      shortDescription: workshop.description || '',
      fullAgenda: 'fullAgenda' in workshop ? (workshop as any).fullAgenda : '',
      facultyResponsible: 'faculty' in workshop ? (workshop as any).faculty : '',
      professorParticipants: professorIds,
      requiredBudget: 'budget' in workshop ? (workshop as any).budget : 0,
      fundingSource: 'fundingSource' in workshop ? (workshop as any).fundingSource : 'GUC',
      extraResources: 'extraResources' in workshop ? (workshop as any).extraResources : '',
      capacity: 'capacity' in workshop ? (workshop as any).capacity : 30,
      registrationDeadline: workshop.registrationDeadline ? new Date(workshop.registrationDeadline).toISOString().slice(0, 16) : '',
      price: 'price' in workshop ? (workshop as any).price || 0 : 0
    })
    setWorkshopError(null)
    setWorkshopSuccess(false)
    setShowWorkshopDialog(true)
  }

  // Submit workshop (create or update)
  const handleSubmitWorkshop = async () => {
    setSubmittingWorkshop(true)
    setWorkshopError(null)
    setWorkshopSuccess(false)

    try {
      // Validate required fields
      if (!workshopFormData.workshopName.trim()) {
        throw new Error('Workshop name is required')
      }
      if (!workshopFormData.location.trim()) {
        throw new Error('Location is required')
      }
      if (!workshopFormData.startDate) {
        throw new Error('Start date and time are required')
      }
      if (!workshopFormData.endDate) {
        throw new Error('End date and time are required')
      }
      if (!workshopFormData.shortDescription.trim()) {
        throw new Error('Short description is required')
      }
      if (!workshopFormData.fullAgenda.trim()) {
        throw new Error('Full agenda is required')
      }
      if (!workshopFormData.facultyResponsible.trim()) {
        throw new Error('Faculty responsible is required')
      }
      if (workshopFormData.professorParticipants.length === 0) {
        throw new Error('At least one professor must be participating')
      }
      if (!workshopFormData.fundingSource.trim()) {
        throw new Error('Funding source is required')
      }
      if (!workshopFormData.registrationDeadline) {
        throw new Error('Registration deadline is required')
      }

      // Validate dates
      const startDate = new Date(workshopFormData.startDate)
      const endDate = new Date(workshopFormData.endDate)
      const regDeadline = new Date(workshopFormData.registrationDeadline)

      if (endDate < startDate) {
        throw new Error('End date must be after start date')
      }
      if (regDeadline >= startDate) {
        throw new Error('Registration deadline must be before start date')
      }

      if (editingWorkshop) {
        // Update existing workshop - use exact backend field names
        const updatePayload = {
          eventName: workshopFormData.workshopName,
          location: workshopFormData.location,
          startTime: workshopFormData.startDate,
          endTime: workshopFormData.endDate,
          description: workshopFormData.shortDescription,
          registrationDeadline: workshopFormData.registrationDeadline,
          fullAgenda: workshopFormData.fullAgenda,
          faculty: workshopFormData.facultyResponsible,
          professorParticipants: workshopFormData.professorParticipants,
          budget: workshopFormData.requiredBudget,
          fundingSource: workshopFormData.fundingSource,
          extraResources: workshopFormData.extraResources || '',
          capacity: workshopFormData.capacity,
          price: workshopFormData.price || 0
        }

        console.log('Updating workshop with data:', updatePayload)
        await updateWorkshop(editingWorkshop._id, updatePayload as any)
        setWorkshopSuccess(true)
        
        // Refresh events and close dialog after a short delay
        setTimeout(() => {
          refreshEvents()
          setShowWorkshopDialog(false)
        }, 1500)
      } else {
        // Create new workshop
        if (!currentUserId) {
          throw new Error('User not authenticated')
        }

        const createData = {
          eventType: 'workshop',
          eventName: workshopFormData.workshopName,
          location: workshopFormData.location,
          startTime: workshopFormData.startDate,
          endTime: workshopFormData.endDate,
          description: workshopFormData.shortDescription,
          registrationDeadline: workshopFormData.registrationDeadline,
          fullAgenda: workshopFormData.fullAgenda,
          faculty: workshopFormData.facultyResponsible,
          professorParticipants: workshopFormData.professorParticipants,
          budget: workshopFormData.requiredBudget,
          fundingSource: workshopFormData.fundingSource,
          extraResources: workshopFormData.extraResources,
          capacity: workshopFormData.capacity,
          price: workshopFormData.price || 0
        }

        const newWorkshop = await createWorkshop(createData as any)
        console.log('Workshop created:', newWorkshop)
        setWorkshopSuccess(true)
        
        // Refresh events and close dialog after a short delay
        setTimeout(() => {
          console.log('Refreshing events after workshop creation...')
          refreshEvents()
          setShowWorkshopDialog(false)
        }, 1500)
      }
    } catch (error) {
      setWorkshopError(error instanceof Error ? error.message : 'Failed to save workshop')
    } finally {
      setSubmittingWorkshop(false)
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
        // Create a map of event names to registration IDs for cancellation
        const regMap = new Map<string, string>()
        ;(registrations as Array<{ _id?: string; eventName?: string }>).forEach((reg) => {
          if (reg._id && reg.eventName) {
            regMap.set(reg.eventName.toLowerCase().trim(), reg._id)
          }
        })
        setRegisteredEvents(eventNames)
        setRegistrationMap(regMap)
      } catch (error) {
        console.error('Failed to load registrations:', error)
      }
    }
    loadRegistrations()
  }, [])

  // Load user favorites
  useEffect(() => {
    const loadFavorites = async () => {
      if (!currentUserId) return
      try {
        const favorites = await getFavorites()
        const favoriteIds = new Set<string>(favorites.map((event) => event._id))
        setFavoriteEvents(favoriteIds)
      } catch (error) {
        console.error('Failed to load favorites:', error)
      }
    }
    loadFavorites()
  }, [currentUserId])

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
    return ['trip', 'workshop', 'conference', 'awg_event'].includes(eventType.toLowerCase())
  }

  // Check if user can register for AWG events (only students, staff, TAs, professors)
  const canRegisterForAWGEvent = () => {
    return ['student', 'staff', 'ta', 'professor'].includes(currentUserType || '')
  }

  // Check if event has ended
  const hasEventEnded = (endTime?: string) => {
    if (!endTime) return false
    return new Date(endTime).getTime() < Date.now()
  }

  // Check if user has attended the event (is registered/participated)
  const hasUserAttended = (event: Event) => {
    if (!currentUserId) return false
    
    // Check if user is in participants list
    const participants = 'participants' in event && Array.isArray(event.participants)
      ? event.participants
      : []
    const isParticipant = participants.some(
      (id) => typeof id === 'string' ? id === currentUserId : (id as { _id?: string })?._id === currentUserId
    )
    
    // Check if professor participated in workshop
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

  // Check if user can rate the event (attended and event has concluded)
  const canRateEvent = (event: Event) => {
    return hasUserAttended(event) && hasEventEnded(event.endTime)
  }

  // Check if user has already rated the event
  const hasUserRated = (event: Event) => {
    if (!currentUserId || !event.comments) return false
    return event.comments.some(
      (comment) => {
        // Check both user._id and userId fields (backend uses userId)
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
        // Check both user._id and userId fields (backend uses userId)
        const userId = comment.user?._id || (typeof comment.user === 'string' ? comment.user : null) || (comment as any).userId
        const userIdString = typeof userId === 'string' ? userId : userId?._id || userId?.toString()
        return userIdString === currentUserId && typeof comment.rating === 'number'
      }
    )
  }

  // Check if event has registrations
  const hasRegistrations = (event: Event) => {
    if ('participants' in event && Array.isArray(event.participants) && event.participants.length > 0) {
      return true
    }
    if ('companies' in event && Array.isArray(event.companies) && event.companies.length > 0) {
      return true
    }
    if ('vendorParticipants' in event && Array.isArray(event.vendorParticipants) && event.vendorParticipants.length > 0) {
      return true
    }
    return false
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

  // Check for schedule conflicts before registration
  const checkScheduleConflict = async () => {
    if (!selectedEvent) return null

    try {
      const user = await getCurrentUser()
      if (!user) return null

      // Get user's registrations
      const registrations = await getUserRegistrations()
      const registeredEventNames = (registrations as Array<{ eventName?: string; eventType?: string }>)
        .map(reg => ({ name: reg.eventName, type: reg.eventType }))
        .filter(e => e.name && e.type)

      // Find all registered events
      const allEvents = await getAllEvents()
      const registeredEvents = allEvents.filter(event => 
        registeredEventNames.some(r => r.name === event.eventName && r.type === event.eventType)
      )

      // Check for same-day conflicts
      const conflicts: any[] = []
      const newEventDate = new Date(selectedEvent.startTime || selectedEvent.date || selectedEvent.departureDate)
      const newEventDateOnly = new Date(newEventDate.getFullYear(), newEventDate.getMonth(), newEventDate.getDate())

      for (const regEvent of registeredEvents) {
        const regEventDate = new Date(regEvent.startTime || regEvent.date || regEvent.departureDate)
        const regDateOnly = new Date(regEventDate.getFullYear(), regEventDate.getMonth(), regEventDate.getDate())
        
        // Same day?
        if (regDateOnly.getTime() === newEventDateOnly.getTime()) {
          let timeConflict = false
          if (selectedEvent.startTime && regEvent.startTime && selectedEvent.duration && regEvent.duration) {
            const newStart = new Date(selectedEvent.startTime)
            const newEnd = new Date(newStart.getTime() + (selectedEvent.duration || 0) * 60 * 60 * 1000)
            const regStart = new Date(regEvent.startTime)
            const regEnd = new Date(regStart.getTime() + (regEvent.duration || 0) * 60 * 60 * 1000)
            
            if (newStart < regEnd && newEnd > regStart) {
              timeConflict = true
            }
          }

          conflicts.push({
            eventName: regEvent.eventName,
            eventType: regEvent.eventType,
            date: regEventDate,
            timeConflict: timeConflict || !selectedEvent.startTime
          })
        }
      }

      return conflicts.length > 0 ? conflicts : null
    } catch (error) {
      console.error('Failed to check schedule conflicts:', error)
      return null
    }
  }

  // Handle registration
  const handleRegister = async () => {
    if (!selectedEvent) return

    // Check for schedule conflicts first
    setIsRegistering(true)
    const conflicts = await checkScheduleConflict()
    setIsRegistering(false)

    if (conflicts && conflicts.length > 0) {
      // Show conflict dialog immediately
      setScheduleConflict({
        conflicts: conflicts,
        details: `You are already registered for ${conflicts.length} event(s) on the same day: ${conflicts.map((c: any) => c.eventName).join(', ')}`
      })
      setShowConflictDialog(true)
      return
    }

    // For AWG events, show registration form instead of auto-registering
    if (selectedEvent.eventType === 'awg_event') {
      const user = await getCurrentUser()
      if (!user) {
        setRegistrationError('Please log in to join events.')
        return
      }
      
      // Pre-fill form with user data
      setRegistrationFormData({
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || '',
        universityId: user.gucId || user.studentOrStaffId || '',
        phoneNumber: user.phoneNumber || ''
      })
      setShowRegistrationForm(true)
      return
    }

    setIsRegistering(true)
    setRegistrationError(null)
    setRegistrationSuccess(false)

    let registrationData: { name: string; email: string; studentOrStaffId: string } | null = null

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

      registrationData = { name, email, studentOrStaffId }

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
        eventType: selectedEvent.eventType as 'workshop' | 'trip' | 'awg_event',
        eventId: selectedEvent._id
      })
      if (response) {
        setRegistrationSuccess(true)
        setRegisteredEvents(prev => new Set([...prev, selectedEvent.eventName.toLowerCase().trim()]))

        // Refresh events list
        refreshEvents()
        
        // Show success notification
        setSuccessMessage(`Successfully registered for ${selectedEvent.eventName}!`)
        setShowSuccessSnackbar(true)
      }
    } catch (error) {
      // Check if it's a schedule conflict (409 status)
      const err = error as any
      if (err.status === 409 && err.body?.warning && err.body?.conflicts) {
        // Show conflict warning dialog
        setScheduleConflict({
          conflicts: err.body.conflicts,
          details: err.body.details
        })
        if (registrationData) {
          setPendingRegistration({
            name: registrationData.name,
            email: registrationData.email,
            studentOrStaffId: registrationData.studentOrStaffId,
            eventName: selectedEvent.eventName,
            eventType: selectedEvent.eventType
          })
        }
        setShowConflictDialog(true)
        setIsRegistering(false)
        return
      }
      setRegistrationError(error instanceof Error ? error.message : 'Registration failed')
    } finally {
      setIsRegistering(false)
    }
  }

  // Handle registration form submission for AWG events
  const handleSubmitRegistrationForm = async () => {
    if (!selectedEvent) return

    // Validate form data
    if (!registrationFormData.name.trim()) {
      setRegistrationError('Please enter your name')
      return
    }
    if (!registrationFormData.universityId.trim()) {
      setRegistrationError('Please enter your university ID')
      return
    }
    if (!registrationFormData.phoneNumber.trim()) {
      setRegistrationError('Please enter your phone number')
      return
    }

    setIsRegistering(true)
    setRegistrationError(null)

    try {
      const user = await getCurrentUser()
      if (!user) {
        throw new Error('Please log in to join events.')
      }

      console.log('Submitting registration:', {
        name: registrationFormData.name,
        email: user.email,
        studentOrStaffId: registrationFormData.universityId,
        eventName: selectedEvent.eventName,
        eventType: 'awg_event'
      })

      const response = await registerForEvent({
        name: registrationFormData.name,
        email: user.email || '',
        studentOrStaffId: registrationFormData.universityId,
        eventName: selectedEvent.eventName,
        eventType: 'awg_event',
        eventId: selectedEvent._id
      })

      console.log('Registration response:', response)

      if (response) {
        setRegistrationSuccess(true)
        const eventKey = selectedEvent.eventName.toLowerCase().trim()
        setRegisteredEvents(prev => new Set([...prev, eventKey]))
        
        // Add to registrationMap if we have the registration ID
        if (response.registration?._id) {
          setRegistrationMap(prev => {
            const newMap = new Map(prev)
            newMap.set(eventKey, response.registration._id)
            return newMap
          })
        }
        
        setShowRegistrationForm(false)
        
        // Reset form
        setRegistrationFormData({
          name: '',
          universityId: '',
          phoneNumber: ''
        })

        // Refresh events list
        refreshEvents()

        // Show success notification
        setSuccessMessage(`Successfully registered for ${selectedEvent.eventName}! You will receive a notification shortly.`)
        setShowSuccessSnackbar(true)
      }
    } catch (error) {
      console.error('Registration error:', error)
      
      // Check if it's a schedule conflict (409 status)
      const err = error as any
      if (err.status === 409 && err.body?.warning && err.body?.conflicts) {
        // Show conflict warning dialog
        setScheduleConflict({
          conflicts: err.body.conflicts,
          details: err.body.details
        })
        setPendingRegistration({
          name: registrationFormData.name,
          email: user.email || '',
          studentOrStaffId: registrationFormData.universityId,
          eventName: selectedEvent.eventName,
          eventType: 'awg_event'
        })
        setShowConflictDialog(true)
        setIsRegistering(false)
        setShowRegistrationForm(false)
        return
      }
      
      const errorMessage = error instanceof Error ? error.message : 'Registration failed'
      setRegistrationError(errorMessage)
    } finally {
      setIsRegistering(false)
    }
  }

  // Handle confirming registration despite schedule conflicts
  const handleConfirmRegistrationWithConflict = async () => {
    if (!pendingRegistration) return

    setIsRegistering(true)
    setShowConflictDialog(false)

    // Note: In a full implementation, you would modify the backend to accept a "force" parameter
    // For now, we'll just show the user they need to manually manage conflicts
    setRegistrationError('Please contact the Events Office to register for conflicting events, or cancel one of your existing registrations.')
    setIsRegistering(false)
    setPendingRegistration(null)
    setScheduleConflict(null)
  }

  // Handle canceling registration when conflict detected
  const handleCancelConflictRegistration = () => {
    setShowConflictDialog(false)
    setPendingRegistration(null)
    setScheduleConflict(null)
    setIsRegistering(false)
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

  // Handle comment deletion (admin only)
  const handleDeleteComment = async (commentId: string) => {
    if (!selectedEvent || !currentUserType || currentUserType !== 'admin') return
    
    if (!window.confirm('Are you sure you want to delete this comment? This will send a warning email to the user.')) {
      return
    }

    setDeletingCommentId(commentId)
    try {
      await deleteEventComment(selectedEvent._id, commentId)
      // Refresh events to show updated comments
      refreshEvents()
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete comment')
    } finally {
      setDeletingCommentId(null)
    }
  }

  // Handle view participants
  const handleViewParticipants = async (event: Event) => {
    setLoadingParticipants(true)
    try {
      const data = await getWorkshopParticipants(event._id)
      setParticipantsData(data)
      setShowParticipants(true)
    } catch (error: any) {
      console.error('Failed to load participants:', error)
      alert(error.message || 'Failed to load participants')
    } finally {
      setLoadingParticipants(false)
    }
  }

  // Handle unregister
  const handleUnregister = async () => {
    if (!selectedEvent) return

    const eventKey = selectedEvent.eventName.toLowerCase().trim()
    const registrationId = registrationMap.get(eventKey)

    if (!registrationId) {
      setUnregisterError('Registration ID not found')
      return
    }

    if (!window.confirm(`Are you sure you want to cancel your registration for "${selectedEvent.eventName}"? This action cannot be undone.`)) {
      return
    }

    setIsUnregistering(true)
    setUnregisterError(null)

    try {
      const result = await cancelRegistration(registrationId)
      
      // Update local state
      setRegisteredEvents(prev => {
        const newSet = new Set(prev)
        newSet.delete(eventKey)
        return newSet
      })
      setRegistrationMap(prev => {
        const newMap = new Map(prev)
        newMap.delete(eventKey)
        return newMap
      })

      // Show success message
      const eventName = selectedEvent.eventName
      const isAWGEvent = selectedEvent.eventType === 'awg_event'
      setSuccessMessage(isAWGEvent 
        ? `You have successfully left ${eventName}.` 
        : `Registration cancelled for ${eventName}. ${result && (result as any).message ? (result as any).message : ''}`
      )
      setShowSuccessSnackbar(true)

      // Refresh events list
      refreshEvents()
    } catch (error) {
      setUnregisterError(error instanceof Error ? error.message : 'Failed to cancel registration')
    } finally {
      setIsUnregistering(false)
    }
  }

  // Events Office: Approve workshop
  const handleApproveWorkshop = async () => {
    if (!selectedEvent) return
    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await approveWorkshop(selectedEvent._id)
      setWorkshopActionSuccess('Workshop approved successfully!')
      refreshEvents()
      
      // Update selected event status
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to approve workshop')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Publish workshop
  const handlePublishWorkshop = async () => {
    if (!selectedEvent) return
    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await publishWorkshop(selectedEvent._id)
      setWorkshopActionSuccess('Workshop published successfully!')
      refreshEvents()
      
      // Update selected event status
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to publish workshop')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Reject workshop
  const handleRejectWorkshop = async () => {
    if (!selectedEvent) return
    
    if (!window.confirm(`Are you sure you want to reject "${selectedEvent.eventName}"? This action will notify the professor.`)) {
      return
    }

    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await rejectWorkshop(selectedEvent._id)
      setWorkshopActionSuccess('Workshop rejected.')
      refreshEvents()
      
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to reject workshop')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Request edits
  const handleRequestEdits = async () => {
    if (!selectedEvent) return
    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await requestWorkshopEdit(selectedEvent._id)
      setWorkshopActionSuccess('Edit request sent to professor.')
      refreshEvents()
      
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to request edits')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Clear edit request
  const handleClearEditRequest = async () => {
    if (!selectedEvent) return
    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await unrequestWorkshopEdit(selectedEvent._id)
      setWorkshopActionSuccess('Edit request cleared.')
      refreshEvents()
      
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to clear edit request')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Archive event
  const handleArchiveEvent = async () => {
    if (!selectedEvent) return
    setWorkshopActionLoading(true)
    setWorkshopActionError(null)
    setWorkshopActionSuccess(null)

    try {
      await archiveEvent(selectedEvent._id)
      setWorkshopActionSuccess('Event archived successfully!')
      refreshEvents()
      
      setTimeout(() => {
        setSelectedEvent(null)
        setWorkshopActionSuccess(null)
      }, 2000)
    } catch (error) {
      setWorkshopActionError(error instanceof Error ? error.message : 'Failed to archive event')
    } finally {
      setWorkshopActionLoading(false)
    }
  }

  // Events Office: Update event restrictions
  const handleUpdateRestrictions = async () => {
    if (!selectedEvent) return
    setRestrictionsLoading(true)

    try {
      await updateEventRestrictions(selectedEvent._id, selectedRestrictions)
      refreshEvents()
      setShowRestrictionsDialog(false)
      setWorkshopActionSuccess('Event restrictions updated successfully!')
      
      setTimeout(() => {
        setWorkshopActionSuccess(null)
      }, 3000)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update restrictions')
    } finally {
      setRestrictionsLoading(false)
    }
  }

  // Events Office: Generate QR Code
  const handleGenerateQRCode = async () => {
    if (!selectedEvent) return
    setQRLoading(true)

    try {
      const response = await generateEventQRCode(selectedEvent._id) as { qrCode: string }
      setQRCodeData(response.qrCode)
      setShowQRDialog(true)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to generate QR code')
    } finally {
      setQRLoading(false)
    }
  }

  // Download QR Code
  const handleDownloadQRCode = () => {
    if (!qrCodeData || !selectedEvent) return
    
    const link = document.createElement('a')
    link.href = qrCodeData
    link.download = `${selectedEvent.eventName}-QRCode.png`
    link.click()
  }

  // Handle viewing AWG profile
  const handleViewAWGProfile = (event: Event, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    
    // Extract AWG name and navigate to profile
    const awgName = (event as any).awgName
    if (awgName) {
      // Convert AWG name to URL-friendly format (e.g., "Vector Game Studio" -> "vgs")
      const awgId = awgName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      // For VGS specifically, use 'vgs' as the ID
      const profileId = awgName.toLowerCase().includes('vector') || awgName.toLowerCase().includes('vgs') ? 'vgs' : awgId
      navigate(`/awg-profile/${profileId}`)
    }
  }

  // Handle favorite toggle
  const handleToggleFavorite = async (eventId: string, e?: React.MouseEvent) => {
    // Prevent card click from firing
    if (e) {
      e.stopPropagation()
    }

    if (!currentUserId) {
      alert('Please log in to favorite events')
      return
    }

    const isFavorited = favoriteEvents.has(eventId)
    
    // Optimistically update UI
    setFavoriteEvents(prev => {
      const newSet = new Set(prev)
      if (isFavorited) {
        newSet.delete(eventId)
      } else {
        newSet.add(eventId)
      }
      return newSet
    })

    try {
      if (isFavorited) {
        await removeFavorite(eventId)
      } else {
        await addFavorite(eventId)
      }
    } catch (error) {
      // Revert on error
      setFavoriteEvents(prev => {
        const newSet = new Set(prev)
        if (isFavorited) {
          newSet.add(eventId)
        } else {
          newSet.delete(eventId)
        }
        return newSet
      })
      console.error('Failed to toggle favorite:', error)
      alert('Failed to update favorite. Please try again.')
    }
  }

  // Get dashboard path based on user type


  // Fetch events from MongoDB
  const fetchEventsFromDB = async (opts?: { q?: string; professorName?: string; eventType?: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference' | 'awg_event'; location?: string; startDate?: string; endDate?: string; sortBy?: 'date:asc' | 'date:desc'; archived?: boolean }) => {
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
      console.log('[fetchEventsFromDB] Fetched events count:', fetchedEvents.length)
      console.log('[fetchEventsFromDB] Current user type:', currentUserType)
      console.log('[fetchEventsFromDB] All workshops:', fetchedEvents.filter((e: any) => e.eventType === 'workshop').map((e: any) => ({ name: e.eventName, status: e.status })))
      // Only sort client-side if no server-side sorting was requested
      if (!opts?.sortBy) {
        // Default sort: events by start time, upcoming first
        fetchedEvents.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      }
      // If server-side sorting was used, don't re-sort on client to preserve backend order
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

  useEffect(() => {
    if (showReports && reportView === 'sales') {
      loadSalesReport()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showReports, reportView, startDateFilter, endDateFilter, filterEventType, sortBy])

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
  }, [search, professorFilter, filterEventType, locationFilter, startDateFilter, endDateFilter, sortBy, refreshTrigger])

  // Sync selectedEvent with events list when events are refreshed
  useEffect(() => {
    if (selectedEvent) {
      const updatedEvent = events.find(e => e._id === selectedEvent._id)
      if (updatedEvent) {
        setSelectedEvent(updatedEvent)
      }
    }
  }, [events])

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
    // Exceptions: Events Office, Admin, Professors (for their own/participating workshops), and AWG users (for their own events)
    const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
    const isProfessorOwnerOrParticipant = currentUserType === 'professor' && (isOwner || isProfessorParticipant)
    const isAwgOwner = currentUserType === 'awg' && event.eventType === 'awg_event' && isOwner

    // Debug logging for first event
    if (event._id === events[0]?._id) {
      console.log('[Frontend Filter] First event check:', {
        eventName: event.eventName,
        eventType: event.eventType,
        status: 'status' in event ? (event as any).status : 'no status',
        currentUserType,
        isAdminOrEventsOffice,
        isProfessorOwnerOrParticipant,
        isAwgOwner,
        willApplyStatusFilter: !isAdminOrEventsOffice && !isProfessorOwnerOrParticipant && !isAwgOwner
      })
    }

    if (!isAdminOrEventsOffice && !isProfessorOwnerOrParticipant && !isAwgOwner) {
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

    // For AWG users, show AWG events they own
    if (currentUserType === 'awg' && event.eventType === 'awg_event') {
      return isOwner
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
            <>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card sx={{
                    borderRadius: 4,
                    border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
                    boxShadow: (theme) => theme.palette.mode === 'light' 
                      ? '0 8px 32px rgba(15,23,42,0.08)' 
                      : '0 12px 40px rgba(5,5,15,0.6)',
                    bgcolor: (theme) => theme.palette.mode === 'light'
                      ? alpha(theme.palette.background.paper, 0.95)
                      : alpha(theme.palette.background.paper, 0.85),
                    backdropFilter: 'blur(20px)',
                  }}>
                    <CardContent>
                      <Typography variant="body2" color="text.secondary">Total Revenue</Typography>
                      <Typography variant="h4" sx={{ color: 'success.main', fontWeight: 600, mt: 1 }}>
                        ${salesSummary.totalRevenue.toFixed(2)}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card sx={{
                    borderRadius: 4,
                    border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
                    boxShadow: (theme) => theme.palette.mode === 'light' 
                      ? '0 8px 32px rgba(15,23,42,0.08)' 
                      : '0 12px 40px rgba(5,5,15,0.6)',
                    bgcolor: (theme) => theme.palette.mode === 'light'
                      ? alpha(theme.palette.background.paper, 0.95)
                      : alpha(theme.palette.background.paper, 0.85),
                    backdropFilter: 'blur(20px)',
                  }}>
                    <CardContent>
                      <Typography variant="body2" color="text.secondary">Paid Attendees</Typography>
                      <Typography variant="h4" sx={{ color: 'info.main', fontWeight: 600, mt: 1 }}>
                        {salesSummary.totalPaidAttendees}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card sx={{
                    borderRadius: 4,
                    border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
                    boxShadow: (theme) => theme.palette.mode === 'light' 
                      ? '0 8px 32px rgba(15,23,42,0.08)' 
                      : '0 12px 40px rgba(5,5,15,0.6)',
                    bgcolor: (theme) => theme.palette.mode === 'light'
                      ? alpha(theme.palette.background.paper, 0.95)
                      : alpha(theme.palette.background.paper, 0.85),
                    backdropFilter: 'blur(20px)',
                  }}>
                    <CardContent>
                      <Typography variant="body2" color="text.secondary">Total Registered</Typography>
                      <Typography variant="h4" sx={{ color: 'primary.main', fontWeight: 600, mt: 1 }}>
                        {salesSummary.totalRegisteredAttendees}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
              
              {/* Sort Controls for Sales Report */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                <TextField
                  select
                  value={salesSortBy}
                  onChange={e => setSalesSortBy(e.target.value as any)}
                  label="Sort By Revenue"
                  variant="outlined"
                  size="small"
                  sx={{ minWidth: 200 }}
                >
                  <MenuItem value="">Default</MenuItem>
                  <MenuItem value="revenue:asc">Revenue ↑ (lowest first)</MenuItem>
                  <MenuItem value="revenue:desc">Revenue ↓ (highest first)</MenuItem>
                </TextField>
              </Box>
            </>
          )}

          {/* Banner with Search and Filters */}
          <Card
            sx={{
              borderRadius: 4,
              border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
              boxShadow: (theme) => theme.palette.mode === 'light' 
                ? '0 8px 32px rgba(15,23,42,0.08)' 
                : '0 12px 40px rgba(5,5,15,0.6)',
              bgcolor: (theme) => theme.palette.mode === 'light'
                ? alpha(theme.palette.background.paper, 0.95)
                : alpha(theme.palette.background.paper, 0.85),
              backdropFilter: 'blur(20px)',
            }}
          >
            <CardContent sx={{ p: { xs: 3, md: 0 } }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} sx={{ mb: 3 }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 60,
                      height: 60,
                      borderRadius: 3,
                      backgroundColor: (theme) => theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.12)
                        : alpha(theme.palette.primary.main, 0.25),
                      border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.2 : 0.3)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <EventAvailableIcon sx={{ fontSize: 32, color: 'primary.light' }} />
                  </Box>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      Campus Events
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                      Discover and register for workshops, trips, bazaars, and more.
                    </Typography>
                  </Box>
                </Stack>
              </Stack>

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
                    InputLabelProps={{ shrink: true }}
                    SelectProps={{
                      IconComponent: () => null
                    }}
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
                    InputLabelProps={{ shrink: true }}
                    SelectProps={{
                      IconComponent: () => null
                    }}
                    sx={{ minWidth: 150 }}
                  >
                    <MenuItem value="">All types</MenuItem>
                    <MenuItem value="workshop">Workshop</MenuItem>
                    <MenuItem value="trip">Trip</MenuItem>
                    <MenuItem value="bazaar">Bazaar</MenuItem>
                    <MenuItem value="booth">Booth</MenuItem>
                    <MenuItem value="conference">Conference</MenuItem>
                    <MenuItem value="awg_event">Clubs</MenuItem>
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
                  {currentUserType === 'professor' && (
                    <Button
                      onClick={handleOpenCreateWorkshop}
                      variant="contained"
                      size="small"
                      startIcon={<span>➕</span>}
                      sx={{ fontWeight: 600 }}
                    >
                      Create Workshop
                    </Button>
                  )}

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
            <Card sx={{
              borderRadius: 4,
              border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
              boxShadow: (theme) => theme.palette.mode === 'light' 
                ? '0 8px 32px rgba(15,23,42,0.08)' 
                : '0 12px 40px rgba(5,5,15,0.6)',
              bgcolor: (theme) => theme.palette.mode === 'light'
                ? alpha(theme.palette.background.paper, 0.95)
                : alpha(theme.palette.background.paper, 0.85),
              backdropFilter: 'blur(20px)',
              overflow: 'hidden'
            }}>
              <Box sx={{ overflowX: 'auto' }}>
                <Box
                  component="table"
                  sx={{ 
                    width: '100%', 
                    borderCollapse: 'collapse',
                    '& thead': {
                      bgcolor: theme.palette.mode === 'light' 
                        ? alpha(theme.palette.primary.main, 0.08)
                        : alpha(theme.palette.primary.main, 0.15),
                      '& th:first-of-type': {
                        borderTopLeftRadius: '12px'
                      },
                      '& th:last-of-type': {
                        borderTopRightRadius: '12px'
                      },
                      '& tr': {
                        '& th': {
                          borderBottom: `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.12 : 0.2)}`
                        }
                      }
                    },
                    '& th': {
                      px: 3,
                      py: 2,
                      textAlign: 'left',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: theme.palette.mode === 'light' ? 'primary.dark' : 'primary.light'
                    },
                    '& tbody tr': {
                      borderBottom: `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.15)}`,
                      transition: 'background-color 0.2s',
                      '&:hover': {
                        bgcolor: alpha(theme.palette.primary.main, 0.05)
                      },
                      '&:last-of-type td:first-of-type': {
                        borderBottomLeftRadius: '12px'
                      },
                      '&:last-of-type td:last-of-type': {
                        borderBottomRightRadius: '12px'
                      }
                    },
                    '& td': {
                      px: 3,
                      py: 2
                    }
                  }}
                >
                  <thead>
                    <tr>
                      <th>Event Name</th>
                      <th style={{ textAlign: 'center' }}>Type</th>
                      <th>Date</th>
                      {reportView === 'sales' ? (
                        <>
                          <th style={{ textAlign: 'right' }}>Price</th>
                          <th style={{ textAlign: 'right' }}>Paid</th>
                          <th style={{ textAlign: 'right' }}>Revenue</th>
                        </>
                      ) : (
                        <>
                          <th style={{ textAlign: 'right' }}>Registered</th>
                          <th style={{ textAlign: 'center' }}>Actions</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {reportView === 'sales' ? (
                      [...salesData]
                        .sort((a, b) => {
                          if (salesSortBy === 'revenue:asc') {
                            return a.revenue - b.revenue
                          } else if (salesSortBy === 'revenue:desc') {
                            return b.revenue - a.revenue
                          }
                          return 0
                        })
                        .map((sale) => (
                        <tr key={sale.eventId}>
                          <td>
                            <Box>
                              <Typography variant="body2" fontWeight={500} color="text.primary">
                                {sale.eventName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {sale.location || 'N/A'}
                              </Typography>
                            </Box>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <Chip 
                              label={sale.eventType}
                              size="small"
                              sx={{ 
                                bgcolor: alpha(theme.palette.primary.main, 0.15),
                                color: 'primary.light',
                                textTransform: 'capitalize',
                                fontSize: '0.75rem',
                                fontWeight: 500
                              }}
                            />
                          </td>
                          <td>
                            <Typography variant="body2" color="text.secondary">
                              {new Date(sale.startTime).toLocaleDateString()}
                            </Typography>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Typography variant="body2" color="text.secondary">
                              ${sale.price.toFixed(2)}
                            </Typography>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Typography variant="body2" color="text.secondary">
                              {sale.paidCount}
                            </Typography>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Typography variant="body2" fontWeight={600} color="success.main">
                              ${sale.revenue.toFixed(2)}
                            </Typography>
                          </td>
                        </tr>
                      ))
                    ) : (
                      events.map((event) => (
                        <tr key={event._id}>
                          <td>
                            <Box>
                              <Typography variant="body2" fontWeight={500} color="text.primary">
                                {event.eventName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {event.location || 'N/A'}
                              </Typography>
                            </Box>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <Chip 
                              label={event.eventType}
                              size="small"
                              sx={{ 
                                bgcolor: alpha(theme.palette.primary.main, 0.15),
                                color: 'primary.light',
                                textTransform: 'capitalize',
                                fontSize: '0.75rem',
                                fontWeight: 500
                              }}
                            />
                          </td>
                          <td>
                            <Typography variant="body2" color="text.secondary">
                              {new Date(event.startTime).toLocaleDateString()}
                            </Typography>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Typography variant="body2" color="text.secondary">
                              {('participants' in event ? (event.participants as any[])?.length : 0) || 0}
                            </Typography>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <Button
                              variant="contained"
                              size="small"
                              onClick={() => exportAttendees(event._id, event.eventName)}
                              disabled={exportingEventId === event._id}
                              sx={{
                                bgcolor: 'primary.main',
                                '&:hover': {
                                  bgcolor: 'primary.dark'
                                },
                                textTransform: 'none',
                                fontSize: '0.875rem',
                                minWidth: '100px'
                              }}
                            >
                              {exportingEventId === event._id ? 'Exporting...' : '📥 Export'}
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Box>
              </Box>

              {((reportView === 'sales' && salesData.length === 0) || (reportView === 'attendees' && events.length === 0)) && (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Typography variant="body1" color="text.secondary">
                    No data available
                  </Typography>
                </Box>
              )}
            </Card>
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
                        const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
                        const isWorkshop = event.eventType === 'workshop'
                        const showBadge = isAdminOrEventsOffice && isWorkshop
                        const canArchive = isAdminOrEventsOffice && !event.archived
                        const canDelete = isAdminOrEventsOffice && !hasRegistrations(event)
                        return (
                          <EventCard
                            key={event._id}
                            event={event}
                            avgRating={avgRating}
                            ratingCount={ratingCount}
                            onClick={() => setSelectedEvent(event)}
                            isFavorited={favoriteEvents.has(event._id)}
                            onToggleFavorite={(e) => handleToggleFavorite(event._id, e)}
                            showStatusBadge={showBadge}
                            canArchive={canArchive}
                            onArchive={async (e) => {
                              e.stopPropagation()
                              try {
                                await archiveEvent(event._id)
                                refreshEvents()
                              } catch (error) {
                                console.error('Failed to archive event:', error)
                              }
                            }}
                            canDelete={canDelete}
                            onDelete={async (e) => {
                              e.stopPropagation()
                              if (window.confirm(`Are you sure you want to delete "${event.eventName}"? This action cannot be undone.`)) {
                                try {
                                  await deleteEvent(event._id)
                                  refreshEvents()
                                } catch (error) {
                                  alert(error instanceof Error ? error.message : 'Failed to delete event')
                                }
                              }
                            }}
                            onViewAWGProfile={(e) => handleViewAWGProfile(event, e)}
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
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: 3,
                                    }}
                                  >
                                    {upcomingCreatedWorkshops.map(event => {
                                      const { avgRating, ratingCount } = calculateRating(event)
                                      return (
                                        <Box key={event._id} sx={{ flex: '1 1 280px', minWidth: 0 }}>
                                          <EventCard
                                            event={event}
                                            avgRating={avgRating}
                                            ratingCount={ratingCount}
                                            onClick={() => setSelectedEvent(event)}
                                            isFavorited={favoriteEvents.has(event._id)}
                                            onToggleFavorite={(e) => handleToggleFavorite(event._id, e)}
                                            canEdit={true}
                                            onEdit={(e) => {
                                              e.stopPropagation()
                                              handleOpenEditWorkshop(event)
                                            }}
                                            showStatusBadge={true}
                                            onViewAWGProfile={(e) => handleViewAWGProfile(event, e)}
                                          />
                                        </Box>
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
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: 3,
                                    }}
                                  >
                                    {pastCreatedWorkshops.map(event => {
                                      const { avgRating, ratingCount } = calculateRating(event)
                                      return (
                                        <Box key={event._id} sx={{ flex: '1 1 280px', minWidth: 0 }}>
                                          <EventCard
                                            event={event}
                                            avgRating={avgRating}
                                            ratingCount={ratingCount}
                                            onClick={() => setSelectedEvent(event)}
                                            isFavorited={favoriteEvents.has(event._id)}
                                            onToggleFavorite={(e) => handleToggleFavorite(event._id, e)}
                                            showStatusBadge={true}
                                            onViewAWGProfile={(e) => handleViewAWGProfile(event, e)}
                                          />
                                        </Box>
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
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 3,
                            }}
                          >
                            {upcomingEvents.map(event => {
                              const { avgRating, ratingCount } = calculateRating(event)
                              const ownerIdString = typeof event.ownerId === 'string' ? event.ownerId : event.ownerId?._id
                              const isOwner = currentUserId && ownerIdString === currentUserId
                              const isWorkshop = event.eventType === 'workshop'
                              const hasNotStarted = new Date(event.startTime) > new Date()
                              const canEdit = isOwner && isWorkshop && hasNotStarted
                              const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
                              const showBadge = isAdminOrEventsOffice && isWorkshop
                              const canArchive = isAdminOrEventsOffice && !event.archived
                              const canDelete = isAdminOrEventsOffice && !hasRegistrations(event)
                              const canComplain = ['student', 'staff', 'professor', 'ta'].includes(currentUserType || '')
                              return (
                                <Box key={event._id} sx={{ flex: '1 1 280px', minWidth: 0 }}>
                                  <EventCard
                                    event={event}
                                    avgRating={avgRating}
                                    ratingCount={ratingCount}
                                    onClick={() => setSelectedEvent(event)}
                                    isFavorited={favoriteEvents.has(event._id)}
                                    onToggleFavorite={(e) => handleToggleFavorite(event._id, e)}
                                    canEdit={canEdit}
                                    onEdit={(e) => {
                                      e.stopPropagation()
                                      handleOpenEditWorkshop(event)
                                    }}
                                    showStatusBadge={showBadge}
                                    canArchive={canArchive}
                                    onArchive={async (e) => {
                                      e.stopPropagation()
                                      try {
                                        await archiveEvent(event._id)
                                        refreshEvents()
                                      } catch (error) {
                                        console.error('Failed to archive event:', error)
                                      }
                                    }}
                                    canDelete={canDelete}
                                    onDelete={async (e) => {
                                      e.stopPropagation()
                                      if (window.confirm(`Are you sure you want to delete "${event.eventName}"? This action cannot be undone.`)) {
                                        try {
                                          await deleteEvent(event._id)
                                          refreshEvents()
                                        } catch (error) {
                                          alert(error instanceof Error ? error.message : 'Failed to delete event')
                                        }
                                      }
                                    }}
                                    onViewAWGProfile={(e) => handleViewAWGProfile(event, e)}
                                  />
                                </Box>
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
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 3,
                            }}
                          >
                            {pastEvents.map(event => {
                              const { avgRating, ratingCount } = calculateRating(event)
                              // Past events cannot be edited
                              const isAdminOrEventsOffice = currentUserType === 'admin' || currentUserType === 'events_office' || currentUserType === 'eventsoffice'
                              const isWorkshop = event.eventType === 'workshop'
                              const showBadge = isAdminOrEventsOffice && isWorkshop
                              const canArchive = isAdminOrEventsOffice && !event.archived
                              const canDelete = isAdminOrEventsOffice && !hasRegistrations(event)
                              const canComplain = ['student', 'staff', 'professor', 'ta'].includes(currentUserType || '')
                              return (
                                <Box key={event._id} sx={{ flex: '1 1 280px', minWidth: 0 }}>
                                  <EventCard
                                    event={event}
                                    avgRating={avgRating}
                                    ratingCount={ratingCount}
                                    onClick={() => setSelectedEvent(event)}
                                    isFavorited={favoriteEvents.has(event._id)}
                                    onToggleFavorite={(e) => handleToggleFavorite(event._id, e)}
                                    showStatusBadge={showBadge}
                                    canArchive={canArchive}
                                    onArchive={async (e) => {
                                      e.stopPropagation()
                                      try {
                                        await archiveEvent(event._id)
                                        refreshEvents()
                                      } catch (error) {
                                        console.error('Failed to archive event:', error)
                                      }
                                    }}
                                    canDelete={canDelete}
                                    onDelete={async (e) => {
                                      e.stopPropagation()
                                      if (window.confirm(`Are you sure you want to delete "${event.eventName}"? This action cannot be undone.`)) {
                                        try {
                                          await deleteEvent(event._id)
                                          refreshEvents()
                                        } catch (error) {
                                          alert(error instanceof Error ? error.message : 'Failed to delete event')
                                        }
                                      }
                                    }}
                                    onViewAWGProfile={(e) => handleViewAWGProfile(event, e)}
                                  />
                                </Box>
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
                {(selectedEvent.eventType === 'trip' || selectedEvent.eventType === 'workshop') && 'price' in selectedEvent && selectedEvent.price !== undefined && (
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider', flex: '1 1 200px' }}>
                    <Stack spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AttachMoneyIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Price</Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {selectedEvent.price === 0 ? 'Free' : `${selectedEvent.price} EGP`}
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

                {/* AWG Profile Button */}
                {selectedEvent.eventType === 'awg_event' && (
                  <Box sx={{ flex: '1 1 100%', display: 'flex', justifyContent: 'center', mt: 2 }}>
                    <Button
                      onClick={(e) => handleViewAWGProfile(selectedEvent, e)}
                      variant="contained"
                      size="large"
                      startIcon={<GroupsIcon />}
                      sx={{
                        borderRadius: 3,
                        textTransform: 'none',
                        fontWeight: 700,
                        fontSize: '1rem',
                        py: 1.5,
                        px: 4,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        boxShadow: '0 4px 16px rgba(102, 126, 234, 0.5)',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        '& .MuiButton-startIcon': {
                          marginRight: '8px',
                          marginLeft: 0
                        },
                        '&:hover': {
                          background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                          boxShadow: '0 6px 24px rgba(102, 126, 234, 0.7)',
                          transform: 'translateY(-2px)',
                        }
                      }}
                    >
                      Check out {(selectedEvent as any).awgName || 'Club'}
                    </Button>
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
                          // Preserve trailing space if under limit to keep typing natural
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
          <DialogActions sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="error"
              startIcon={<FlagIcon />}
              onClick={(e) => {
                e.stopPropagation();
                setShowComplaintDialog(true);
              }}
              sx={{ mr: 'auto' }}
            >
              Report Issue
            </Button>
            <Box sx={{ display: 'flex', gap: 1, flex: 1 }}>
              {isAlreadyRegistered(selectedEvent.eventName) && !registrationSuccess && !unregisterError && !workshopActionSuccess && (
                <Alert severity="info" sx={{ py: 0, flex: 1 }}>
                  You're already registered for this event.
                </Alert>
              )}
              {unregisterError && (
                <Alert severity="error" sx={{ py: 0, flex: 1 }}>
                  {unregisterError}
                </Alert>
              )}
              {registrationSuccess && !workshopActionSuccess && (
                <Alert severity="success" sx={{ py: 0, flex: 1 }}>
                  Successfully registered!
                </Alert>
              )}
              {reviewSuccess && (
                <Alert severity="success" sx={{ py: 0, flex: 1 }}>
                  Review submitted successfully!
                </Alert>
              )}
              {workshopActionError && (
                <Alert severity="error" sx={{ py: 0, flex: 1 }}>
                  {workshopActionError}
                </Alert>
              )}
              {workshopActionSuccess && (
                <Alert severity="success" sx={{ py: 0, flex: 1 }}>
                  {workshopActionSuccess}
                </Alert>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                onClick={() => {
                  setSelectedEvent(null)
                  setRegistrationSuccess(false)
                  setRegistrationError(null)
                  setUnregisterError(null)
                  setShowReviewForm(false)
                  setReviewRating(null)
                  setReviewText('')
                  setReviewError(null)
                  setReviewSuccess(false)
                }}
              >
                Close
              </Button>
              {/* Events Office: Workshop Management Actions */}
              {selectedEvent.eventType === 'workshop' && (currentUserType === 'events_office' || currentUserType === 'eventsoffice') && (
                <>
                  {('status' in selectedEvent && (selectedEvent as any).status === 'pending') && (
                    <>
                      <Button
                        variant="contained"
                        color="success"
                        startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <CheckCircleIcon />}
                        onClick={handleApproveWorkshop}
                        disabled={workshopActionLoading}
                      >
                        {workshopActionLoading ? 'Approving...' : 'Approve'}
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <BlockIcon />}
                        onClick={handleRejectWorkshop}
                        disabled={workshopActionLoading}
                      >
                        {workshopActionLoading ? 'Rejecting...' : 'Reject'}
                      </Button>
                      {('editRequested' in selectedEvent && (selectedEvent as any).editRequested === true) ? (
                        <Button
                          variant="outlined"
                          color="secondary"
                          startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <CheckCircleIcon />}
                          onClick={handleClearEditRequest}
                          disabled={workshopActionLoading}
                        >
                          {workshopActionLoading ? 'Clearing...' : 'Clear Request'}
                        </Button>
                      ) : (
                        <Button
                          variant="outlined"
                          color="warning"
                          startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <EditIcon />}
                          onClick={handleRequestEdits}
                          disabled={workshopActionLoading}
                        >
                          {workshopActionLoading ? 'Requesting...' : 'Request Edits'}
                        </Button>
                      )}
                    </>
                  )}
                  {('status' in selectedEvent && (selectedEvent as any).status === 'approved') && (
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <PublishIcon />}
                      onClick={handlePublishWorkshop}
                      disabled={workshopActionLoading}
                    >
                      {workshopActionLoading ? 'Publishing...' : 'Publish Workshop'}
                    </Button>
                  )}
                </>
              )}
              {/* Events Office: Manage Restrictions */}
              {(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && (
                <Button
                  variant="outlined"
                  color="info"
                  onClick={() => {
                    const currentRestrictions = 'excludedUserTypes' in selectedEvent && Array.isArray(selectedEvent.excludedUserTypes) 
                      ? selectedEvent.excludedUserTypes as string[]
                      : []
                    setSelectedRestrictions(currentRestrictions)
                    setShowRestrictionsDialog(true)
                  }}
                >
                  Manage Restrictions
                </Button>
              )}
              {/* Events Office: Generate QR Code for Bazaars/Career Fairs */}
              {(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && 
                (selectedEvent.eventType === 'bazaar' || selectedEvent.eventType === 'booth') && (
                <Button
                  variant="outlined"
                  color="secondary"
                  startIcon={qrLoading ? <CircularProgress size={16} /> : <QrCodeIcon />}
                  onClick={handleGenerateQRCode}
                  disabled={qrLoading}
                >
                  {qrLoading ? 'Generating...' : 'Generate QR Code'}
                </Button>
              )}
              {/* Events Office: Archive Events */}
              {(currentUserType === 'events_office' || currentUserType === 'eventsoffice' || currentUserType === 'admin') && 
                !selectedEvent.archived && (
                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={workshopActionLoading ? <CircularProgress size={16} /> : <ArchiveIcon />}
                  onClick={handleArchiveEvent}
                  disabled={workshopActionLoading}
                >
                  {workshopActionLoading ? 'Archiving...' : 'Archive Event'}
                </Button>
              )}
              {selectedEvent.eventType === 'workshop' && currentUserType === 'professor' && selectedEvent.ownerId?._id === currentUserId && (
                <Button
                  variant="outlined"
                  startIcon={<PeopleIcon />}
                  onClick={() => handleViewParticipants(selectedEvent)}
                  disabled={loadingParticipants}
                >
                  {loadingParticipants ? 'Loading...' : 'View Participants'}
                </Button>
              )}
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
                isAlreadyRegistered(selectedEvent.eventName) &&
                !registrationSuccess &&
                !(selectedEvent.eventType === 'workshop' && selectedEvent.ownerId?._id === currentUserId) &&
                !(selectedEvent.eventType === 'awg_event' && selectedEvent.ownerId?._id === currentUserId) && (
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={handleUnregister}
                    disabled={isUnregistering}
                    startIcon={isUnregistering ? <CircularProgress size={16} /> : <CancelIcon />}
                  >
                    {isUnregistering ? 'Cancelling...' : selectedEvent.eventType === 'awg_event' ? 'Leave Event' : 'Cancel Registration'}
                  </Button>
                )}
              {requiresRegistration(selectedEvent.eventType) &&
                !isAlreadyRegistered(selectedEvent.eventName) &&
                !isRegistrationDeadlinePassed(selectedEvent.registrationDeadline) &&
                !registrationSuccess &&
                !(selectedEvent.eventType === 'workshop' && selectedEvent.ownerId?._id === currentUserId) &&
                !(selectedEvent.eventType === 'awg_event' && !canRegisterForAWGEvent()) && (
                  <Button
                    variant="contained"
                    onClick={handleRegister}
                    disabled={isRegistering}
                    startIcon={isRegistering ? <CircularProgress size={16} /> : null}
                  >
                    {isRegistering ? 'Registering...' : selectedEvent.eventType === 'awg_event' ? 'Join Event' : 'Register Now'}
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

      {/* Complaint Dialog */}
      <Dialog
        open={showComplaintDialog}
        onClose={() => {
          setShowComplaintDialog(false);
          setComplaintText('');
          setComplaintCategory('other');
          setComplaintError(null);
          setComplaintSuccess(false);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Report an Issue</DialogTitle>
        <DialogContent dividers>
          {complaintError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setComplaintError(null)}>
              {complaintError}
            </Alert>
          )}
          {complaintSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Complaint submitted successfully!
            </Alert>
          )}
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Help us improve by reporting any issues you encountered with this event.
            </Typography>
            <TextField
              select
              label="Category"
              value={complaintCategory}
              onChange={(e) => setComplaintCategory(e.target.value as any)}
              fullWidth
              disabled={submittingComplaint || complaintSuccess}
            >
              <MenuItem value="logistics">Logistics</MenuItem>
              <MenuItem value="content">Content</MenuItem>
              <MenuItem value="behavior">Behavior</MenuItem>
              <MenuItem value="safety">Safety</MenuItem>
              <MenuItem value="accessibility">Accessibility</MenuItem>
              <MenuItem value="other">Other</MenuItem>
            </TextField>
            <TextField
              label="Describe the Issue"
              multiline
              rows={6}
              fullWidth
              value={complaintText}
              onChange={(e) => setComplaintText(e.target.value)}
              placeholder="Please provide details about the issue... (minimum 10 characters)"
              disabled={submittingComplaint || complaintSuccess}
              helperText={`${complaintText.length}/1000 characters`}
              sx={{
                '& .MuiInputBase-root': {
                  minHeight: '200px',
                  alignItems: 'flex-start'
                },
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important',
                  minHeight: '180px'
                }
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setShowComplaintDialog(false);
              setComplaintText('');
              setComplaintCategory('other');
              setComplaintError(null);
              setComplaintSuccess(false);
            }}
            disabled={submittingComplaint}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={async () => {
              if (!selectedEvent) return;
              if (!complaintText.trim()) {
                setComplaintError('Please describe the issue');
                return;
              }
              if (complaintText.trim().length < 10) {
                setComplaintError('Complaint must be at least 10 characters long');
                return;
              }
              if (complaintText.length > 1000) {
                setComplaintError('Complaint must not exceed 1000 characters');
                return;
              }
              try {
                setSubmittingComplaint(true);
                setComplaintError(null);
                await submitEventComplaint(selectedEvent._id, {
                  complaintText,
                  category: complaintCategory
                });
                setComplaintSuccess(true);
                setComplaintText('');
                setTimeout(() => {
                  setShowComplaintDialog(false);
                  setComplaintSuccess(false);
                }, 2000);
              } catch (err: any) {
                setComplaintError(err.message || 'Failed to submit complaint');
              } finally {
                setSubmittingComplaint(false);
              }
            }}
            disabled={submittingComplaint || complaintSuccess || !complaintText.trim() || complaintText.trim().length < 10}
            startIcon={submittingComplaint ? <CircularProgress size={20} /> : null}
          >
            {submittingComplaint ? 'Submitting...' : 'Submit Report'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Participants Dialog */}
      <Dialog
        open={showParticipants}
        onClose={() => setShowParticipants(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Workshop Participants
          {participantsData && (
            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 0.5 }}>
              {participantsData.eventName}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent dividers>
          {participantsData ? (
            <Stack spacing={3}>
              <Box display="flex" gap={2} flexWrap="wrap">
                <Chip
                  icon={<PeopleIcon />}
                  label={`Capacity: ${participantsData.capacity}`}
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  label={`Registered: ${participantsData.currentParticipants}`}
                  color="success"
                />
                <Chip
                  label={`Remaining Spots: ${participantsData.remainingSpots}`}
                  color={participantsData.remainingSpots === 0 ? 'error' : 'info'}
                />
              </Box>

              {participantsData.participants.length > 0 ? (
                <TableContainer component={Paper} variant="outlined">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Name</strong></TableCell>
                        <TableCell><strong>Email</strong></TableCell>
                        <TableCell><strong>Role</strong></TableCell>
                        <TableCell><strong>GUC ID</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {participantsData.participants.map((participant) => (
                        <TableRow key={participant._id}>
                          <TableCell>{participant.name || 'N/A'}</TableCell>
                          <TableCell>{participant.email}</TableCell>
                          <TableCell sx={{ textTransform: 'capitalize' }}>{participant.role}</TableCell>
                          <TableCell>{participant.gucId || 'N/A'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Alert severity="info">
                  No participants have registered for this workshop yet.
                </Alert>
              )}
            </Stack>
          ) : (
            <CircularProgress />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowParticipants(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Workshop Creation/Editing Dialog */}
      <Dialog
        open={showWorkshopDialog}
        onClose={() => !submittingWorkshop && setShowWorkshopDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingWorkshop ? 'Edit Workshop' : 'Create New Workshop'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ pt: 2 }}>
            {workshopError && (
              <Alert severity="error" onClose={() => setWorkshopError(null)}>
                {workshopError}
              </Alert>
            )}
            {workshopSuccess && (
              <Alert severity="success">
                Workshop {editingWorkshop ? 'updated' : 'created'} successfully!
              </Alert>
            )

            }

            <TextField
              label="Workshop Name"
              value={workshopFormData.workshopName}
              onChange={(e) => handleWorkshopFieldChange('workshopName', e.target.value)}
              fullWidth
              required
              disabled={submittingWorkshop}
            />

            <TextField
              select
              label="Location"
              value={workshopFormData.location}
              onChange={(e) => handleWorkshopFieldChange('location', e.target.value)}
              fullWidth
              required
              disabled={submittingWorkshop}
            >
              <MenuItem value="GUC Cairo">GUC Cairo</MenuItem>
              <MenuItem value="GUC Berlin">GUC Berlin</MenuItem>
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Start Date & Time"
                type="datetime-local"
                value={workshopFormData.startDate}
                onChange={(e) => handleWorkshopFieldChange('startDate', e.target.value)}
                fullWidth
                required
                disabled={submittingWorkshop}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="End Date & Time"
                type="datetime-local"
                value={workshopFormData.endDate}
                onChange={(e) => handleWorkshopFieldChange('endDate', e.target.value)}
                fullWidth
                required
                disabled={submittingWorkshop}
                InputLabelProps={{ shrink: true }}
              />
            </Stack>

            <TextField
              label="Registration Deadline"
              type="datetime-local"
              value={workshopFormData.registrationDeadline}
              onChange={(e) => handleWorkshopFieldChange('registrationDeadline', e.target.value)}
              fullWidth
              required
              disabled={submittingWorkshop}
              InputLabelProps={{ shrink: true }}
              helperText="Must be before the workshop starts"
            />

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: 'text.primary' }}>
                Short Description *
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mb: 1, color: 'text.secondary' }}>
                Brief overview of the workshop
              </Typography>
              <TextareaAutosize
                value={workshopFormData.shortDescription}
                onChange={(e) => handleWorkshopFieldChange('shortDescription', e.target.value)}
                minRows={3}
                disabled={submittingWorkshop}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  fontFamily: 'inherit',
                  borderRadius: '4px',
                  border: '1px solid rgba(0, 0, 0, 0.23)',
                  resize: 'vertical',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = theme.palette.primary.main}
                onBlur={(e) => e.target.style.borderColor = 'rgba(0, 0, 0, 0.23)'}
              />
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: 'text.primary' }}>
                Full Agenda *
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mb: 1, color: 'text.secondary' }}>
                Detailed agenda with schedule and topics
              </Typography>
              <TextareaAutosize
                value={workshopFormData.fullAgenda}
                onChange={(e) => handleWorkshopFieldChange('fullAgenda', e.target.value)}
                minRows={5}
                disabled={submittingWorkshop}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  fontFamily: 'inherit',
                  borderRadius: '4px',
                  border: '1px solid rgba(0, 0, 0, 0.23)',
                  resize: 'vertical',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = theme.palette.primary.main}
                onBlur={(e) => e.target.style.borderColor = 'rgba(0, 0, 0, 0.23)'}
              />
            </Box>

            <TextField
              select
              label="Faculty Responsible"
              value={workshopFormData.facultyResponsible}
              onChange={(e) => handleWorkshopFieldChange('facultyResponsible', e.target.value)}
              fullWidth
              required
              disabled={submittingWorkshop}
            >
              <MenuItem value="MET">MET (Media Engineering & Technology)</MenuItem>
              <MenuItem value="IET">IET (Information Engineering & Technology)</MenuItem>
              <MenuItem value="Management">Management</MenuItem>
              <MenuItem value="Pharmacy">Pharmacy</MenuItem>
              <MenuItem value="Biotechnology">Biotechnology</MenuItem>
              <MenuItem value="Law">Law</MenuItem>
              <MenuItem value="Applied Arts & Sciences">Applied Arts & Sciences</MenuItem>
            </TextField>

            <TextField
              select
              label="Professor(s) Participating"
              value={workshopFormData.professorParticipants}
              onChange={(e) => handleWorkshopFieldChange('professorParticipants', e.target.value)}
              fullWidth
              required
              disabled={submittingWorkshop || loadingAllProfessors}
              SelectProps={{
                multiple: true,
                renderValue: (selected) => {
                  const selectedIds = selected as string[]
                  return selectedIds
                    .map(id => {
                      const prof = allProfessors.find(p => p._id === id)
                      return prof ? `${prof.firstName} ${prof.lastName}` : id
                    })
                    .join(', ')
                }
              }}
              helperText="Select one or more professors"
            >
              {loadingAllProfessors ? (
                <MenuItem disabled>
                  <CircularProgress size={20} />
                </MenuItem>
              ) : (
                allProfessors.map((prof) => {
                  const isCurrentUser = prof._id === currentUserId
                  const isChecked = workshopFormData.professorParticipants.indexOf(prof._id) > -1
                  return (
                    <MenuItem key={prof._id} value={prof._id} disabled={isCurrentUser && !editingWorkshop}>
                      <Checkbox 
                        checked={isChecked}
                        disabled={isCurrentUser && !editingWorkshop}
                        sx={{ mr: 1 }}
                      />
                      {prof.firstName} {prof.lastName} ({prof.email})
                      {isCurrentUser && !editingWorkshop && (
                        <Typography variant="caption" sx={{ ml: 1, color: 'primary.main', fontStyle: 'italic' }}>
                          (You)
                        </Typography>
                      )}
                    </MenuItem>
                  )
                })
              )}
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                label="Required Budget"
                type="number"
                value={workshopFormData.requiredBudget}
                onChange={(e) => handleWorkshopFieldChange('requiredBudget', Number(e.target.value))}
                fullWidth
                required
                disabled={submittingWorkshop}
                InputProps={{ inputProps: { min: 0 } }}
              />
              <TextField
                select
                label="Funding Source"
                value={workshopFormData.fundingSource}
                onChange={(e) => handleWorkshopFieldChange('fundingSource', e.target.value)}
                fullWidth
                required
                disabled={submittingWorkshop}
              >
                <MenuItem value="GUC">GUC</MenuItem>
                <MenuItem value="external">External</MenuItem>
              </TextField>
            </Stack>

            <TextField
              label="Extra Required Resources"
              value={workshopFormData.extraResources}
              onChange={(e) => handleWorkshopFieldChange('extraResources', e.target.value)}
              fullWidth
              multiline
              rows={2}
              disabled={submittingWorkshop}
              helperText="Optional: List any additional resources needed"
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label="Capacity"
                type="number"
                value={workshopFormData.capacity}
                onChange={(e) => handleWorkshopFieldChange('capacity', Number(e.target.value))}
                fullWidth
                required
                disabled={submittingWorkshop}
                InputProps={{ inputProps: { min: 1 } }}
                helperText="Maximum number of participants"
              />
              <TextField
                label="Price (Optional)"
                type="number"
                value={workshopFormData.price}
                onChange={(e) => handleWorkshopFieldChange('price', Number(e.target.value))}
                fullWidth
                disabled={submittingWorkshop}
                InputProps={{ inputProps: { min: 0 } }}
                helperText="Leave 0 for free workshop"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowWorkshopDialog(false)} 
            disabled={submittingWorkshop}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmitWorkshop}
            variant="contained"
            disabled={submittingWorkshop}
            startIcon={submittingWorkshop ? <CircularProgress size={16} /> : null}
          >
            {submittingWorkshop ? 'Saving...' : (editingWorkshop ? 'Update Workshop' : 'Create Workshop')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Event Restrictions Dialog */}
      <Dialog
        open={showRestrictionsDialog}
        onClose={() => setShowRestrictionsDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Manage Event Restrictions
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Select which user types should NOT be able to see or register for this event
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {['student', 'staff', 'professor', 'ta', 'vendor'].map((userType) => (
              <Box
                key={userType}
                sx={{
                  p: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  cursor: 'pointer',
                  bgcolor: selectedRestrictions.includes(userType) ? 'action.selected' : 'transparent',
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
                onClick={() => {
                  setSelectedRestrictions(prev =>
                    prev.includes(userType)
                      ? prev.filter(t => t !== userType)
                      : [...prev, userType]
                  )
                }}
              >
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                    {userType === 'ta' ? 'TA' : userType}
                  </Typography>
                  <Checkbox
                    checked={selectedRestrictions.includes(userType)}
                    onChange={() => {}}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Stack>
              </Box>
            ))}
            <Alert severity="info">
              Admin and Events Office can always see all events regardless of restrictions.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowRestrictionsDialog(false)}
            disabled={restrictionsLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpdateRestrictions}
            variant="contained"
            disabled={restrictionsLoading}
            startIcon={restrictionsLoading ? <CircularProgress size={16} /> : null}
          >
            {restrictionsLoading ? 'Saving...' : 'Save Restrictions'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog
        open={showQRDialog}
        onClose={() => {
          setShowQRDialog(false)
          setQRCodeData(null)
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          External Visitor QR Code
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {selectedEvent?.eventName}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} alignItems="center">
            {qrCodeData ? (
              <>
                <Box
                  sx={{
                    p: 3,
                    bgcolor: 'white',
                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <img 
                    src={qrCodeData} 
                    alt="Event QR Code" 
                    style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
                  />
                </Box>
                <Alert severity="info">
                  External visitors can scan this QR code to register for the event. Share or print this code at the event entrance.
                </Alert>
              </>
            ) : (
              <CircularProgress />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setShowQRDialog(false)
              setQRCodeData(null)
            }}
          >
            Close
          </Button>
          <Button
            onClick={handleDownloadQRCode}
            variant="contained"
            startIcon={<DownloadIcon />}
            disabled={!qrCodeData}
          >
            Download QR Code
          </Button>
        </DialogActions>
      </Dialog>

      {/* AWG Event Registration Form Modal */}
      <Dialog 
        open={showRegistrationForm} 
        onClose={() => !isRegistering && setShowRegistrationForm(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 600
        }}>
          Join {selectedEvent?.eventName || 'Event'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {registrationError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {registrationError}
            </Alert>
          )}
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Please fill in your details to join this event.
          </Typography>

          <Stack spacing={2.5}>
            <TextField
              label="Full Name"
              value={registrationFormData.name}
              onChange={(e) => setRegistrationFormData({ ...registrationFormData, name: e.target.value })}
              fullWidth
              required
              disabled={isRegistering}
            />
            
            <TextField
              label="University ID"
              value={registrationFormData.universityId}
              onChange={(e) => setRegistrationFormData({ ...registrationFormData, universityId: e.target.value })}
              fullWidth
              required
              disabled={isRegistering}
              placeholder="e.g., 12345678"
            />
            
            <TextField
              label="Phone Number"
              value={registrationFormData.phoneNumber}
              onChange={(e) => setRegistrationFormData({ ...registrationFormData, phoneNumber: e.target.value })}
              fullWidth
              required
              disabled={isRegistering}
              placeholder="e.g., +20 123 456 7890"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={() => setShowRegistrationForm(false)}
            disabled={isRegistering}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmitRegistrationForm}
            disabled={isRegistering}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
              }
            }}
          >
            {isRegistering ? <CircularProgress size={24} sx={{ color: 'white' }} /> : 'Join Event'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Schedule Conflict Warning Dialog */}
      <Dialog
        open={showConflictDialog}
        onClose={handleCancelConflictRegistration}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
          color: 'white',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <WarningIcon />
          Schedule Conflict Detected
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            {scheduleConflict?.details}
          </Alert>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            You are already registered for the following event(s) on the same day:
          </Typography>

          <Stack spacing={1.5}>
            {scheduleConflict?.conflicts.map((conflict, index) => (
              <Paper key={index} elevation={1} sx={{ p: 2, bgcolor: 'warning.lighter' }}>
                <Typography variant="subtitle2" fontWeight={600} color="warning.dark">
                  {conflict.eventName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Type: {conflict.eventType} • Date: {new Date(conflict.date).toLocaleDateString()}
                </Typography>
                {conflict.timeConflict && (
                  <Chip 
                    label="Time Overlap" 
                    size="small" 
                    color="warning" 
                    sx={{ mt: 1 }}
                  />
                )}
              </Paper>
            ))}
          </Stack>

          <Alert severity="info" sx={{ mt: 3 }}>
            <Typography variant="body2">
              <strong>Recommendation:</strong> Please consider your schedule carefully. Attending multiple events on the same day may be challenging.
            </Typography>
          </Alert>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            You can cancel one of your existing registrations from the event details page, or contact the Events Office for assistance.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleCancelConflictRegistration}
            variant="contained"
            color="primary"
          >
            Got It
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Snackbar */}
      <Snackbar
        open={showSuccessSnackbar}
        autoHideDuration={6000}
        onClose={() => setShowSuccessSnackbar(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowSuccessSnackbar(false)} 
          severity="success" 
          variant="filled"
          sx={{ 
            width: '100%',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
            '& .MuiAlert-icon': {
              fontSize: '28px'
            }
          }}
        >
          {successMessage}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  )
}