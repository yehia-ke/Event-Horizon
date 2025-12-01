import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'
import { getAllVendorRequests, updateVendorRequestStatus } from '../../api/vendorApplications'
import PageContainer from '../EventsOffice/components/PageContainer'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Grid from '@mui/material/Grid2'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'

// Icons
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import PendingIcon from '@mui/icons-material/Pending'
import BusinessIcon from '@mui/icons-material/Business'
import EventIcon from '@mui/icons-material/Event'
import PersonIcon from '@mui/icons-material/Person'
import EmailIcon from '@mui/icons-material/Email'
import PhoneIcon from '@mui/icons-material/Phone'
import LogoutIcon from '@mui/icons-material/Logout'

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

type VendorRequest = {
  _id: string
  eventId: {
    _id: string
    eventName: string
    eventType: 'bazaar' | 'booth'
    location: string
    startTime: string
    endTime: string
    status: string
  } | null
  vendorId: {
    _id: string
    email: string
    vendorName?: string
    companyName?: string
  }
  eventType: 'bazaar' | 'booth'
  status: 'pending' | 'accepted' | 'rejected'
  boothSize?: string
  requestedSize?: string
  companyName: string
  contactPerson: string
  contactEmail: string
  contactPhone: string
  businessDescription: string
  requestMessage?: string
  responseMessage?: string
  reviewedBy?: {
    _id: string
    email: string
    role: string
    adminName?: string
  }
  reviewedAt?: string
  createdAt: string
  updatedAt: string
}

export default function VendorRequests() {
  const navigate = useNavigate()
  const theme = useTheme()

  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)

  // Vendor Requests State
  const [vendorRequests, setVendorRequests] = useState<VendorRequest[]>([])
  const [requestsLoading, setRequestsLoading] = useState<boolean>(false)
  const [requestsError, setRequestsError] = useState<string | null>(null)
  const [processLoading, setProcessLoading] = useState<boolean>(false)
  const [processError, setProcessError] = useState<string | null>(null)
  const [processSuccess, setProcessSuccess] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all')

  // Response modal state
  const [showResponseModal, setShowResponseModal] = useState<boolean>(false)
  const [modalRequest, setModalRequest] = useState<VendorRequest | null>(null)
  const [modalAction, setModalAction] = useState<'pending' | 'accepted' | 'rejected'>('accepted')
  const [responseMessage, setResponseMessage] = useState<string>('')

  useEffect(() => {
    loadCurrentUser()
    loadVendorRequests()

    // Auto-refresh every 30 seconds (industry standard)
    const refreshInterval = setInterval(() => {
      loadVendorRequests()
    }, 30000)

    return () => clearInterval(refreshInterval)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadCurrentUser() {
    try {
      const res = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object') {
          setCurrentUser(userData as User)
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load current user:', err)
      navigate('/login')
    }
  }

  async function loadVendorRequests() {
    setRequestsLoading(true)
    setRequestsError(null)
    try {
      const requests = await getAllVendorRequests()
      if (Array.isArray(requests)) {
        setVendorRequests(requests)
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : 'Failed to load vendor requests')
    } finally {
      setRequestsLoading(false)
    }
  }

  async function handleLogout() {
    try {
      await logout()
      navigate('/login')
    } catch (err: unknown) {
      console.error('Logout failed:', err)
      navigate('/login')
    }
  }

  function openResponseModal(request: VendorRequest, action: 'pending' | 'accepted' | 'rejected') {
    setModalRequest(request)
    setModalAction(action)
    setResponseMessage('')
    setShowResponseModal(true)
  }

  function closeResponseModal() {
    setShowResponseModal(false)
    setModalRequest(null)
    setResponseMessage('')
  }

  async function handleProcessRequest() {
    if (!modalRequest) return

    setProcessLoading(true)
    setProcessError(null)
    setProcessSuccess(null)
    try {
      await updateVendorRequestStatus(modalRequest._id, modalAction, responseMessage)

      const statusMessages: Record<string, string> = {
        pending: 'Vendor request set to pending successfully',
        accepted: 'Vendor request approved successfully',
        rejected: 'Vendor request rejected successfully',
      }

      const successMessage = statusMessages[modalAction]
      setProcessSuccess(successMessage)
      closeResponseModal()
      // Refresh list immediately after mutation (industry standard)
      loadVendorRequests()
      // Clear success message after delay
      setTimeout(() => setProcessSuccess(null), 3000)
    } catch (err: unknown) {
      const bodyMsg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : undefined
      const bodyErr = (err && typeof err === 'object' && 'body' in err) ? (err as { body?: unknown }).body : undefined
      const msg = typeof bodyMsg === 'string' ? bodyMsg : typeof bodyErr === 'string' ? bodyErr : String(err)
      setProcessError(msg || 'Failed to update request status')
    } finally {
      setProcessLoading(false)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function getStatusColor(status: string): 'warning' | 'success' | 'error' | 'default' {
    switch (status) {
      case 'pending':
        return 'warning'
      case 'accepted':
        return 'success'
      case 'rejected':
        return 'error'
      default:
        return 'default'
    }
  }

  function getEventTypeColor(eventType: string): 'primary' | 'secondary' | 'default' {
    switch (eventType) {
      case 'bazaar':
        return 'primary'
      case 'booth':
        return 'secondary'
      default:
        return 'default'
    }
  }

  // Filter requests based on selected filters
  const filteredRequests = vendorRequests.filter(request => {
    if (statusFilter !== 'all' && request.status !== statusFilter) return false
    if (eventTypeFilter !== 'all' && request.eventType !== eventTypeFilter) return false
    return true
  })

  // Get available statuses and event types for filter options
  const availableStatuses = ['all', ...Array.from(new Set(vendorRequests.map(request => request.status)))]
  const availableEventTypes = ['all', ...Array.from(new Set(vendorRequests.map(request => request.eventType)))]

  if (!currentUser) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <PageContainer
      title="Vendor Participation Requests"
      breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Vendor Requests' }]}
    >
      <Stack spacing={3}>
        {/* Header & Controls */}
        <Card sx={{ borderRadius: 3, boxShadow: theme.shadows[2] }}>
          <CardContent>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={2} flexWrap="wrap" flexGrow={1}>
                <TextField
                  select
                  label="Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  size="small"
                  sx={{ minWidth: 150 }}
                >
                  {availableStatuses.map(status => (
                    <MenuItem key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  label="Event Type"
                  value={eventTypeFilter}
                  onChange={(e) => setEventTypeFilter(e.target.value)}
                  size="small"
                  sx={{ minWidth: 150 }}
                >
                  {availableEventTypes.map(type => (
                    <MenuItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Content */}
        {requestsError && (
          <Alert severity="error">
            {requestsError}
          </Alert>
        )}

        {requestsLoading && filteredRequests.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            {filteredRequests.length === 0 ? (
              <Card sx={{ borderRadius: 3, border: '1px dashed ' + theme.palette.divider, boxShadow: 'none', bgcolor: 'transparent' }}>
                <CardContent sx={{ textAlign: 'center', py: 8 }}>
                  <Typography variant="h6" color="text.secondary">
                    {statusFilter === 'all' && eventTypeFilter === 'all'
                      ? 'No vendor participation requests found'
                      : `No ${statusFilter !== 'all' ? statusFilter + ' ' : ''}${eventTypeFilter !== 'all' ? eventTypeFilter + ' ' : ''}requests found`
                    }
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              <Grid container spacing={3}>
                {filteredRequests.map((request) => (
                  <Grid key={request._id} size={{ xs: 12, lg: filteredRequests.length === 1 ? 12 : 6 }}>
                    <Card
                      sx={{
                        height: '100%',
                        backdropFilter: 'blur(16px)',
                        background: (theme) => theme.palette.mode === 'dark'
                          ? 'rgba(30, 20, 50, 0.35)'
                          : 'rgba(255, 255, 255, 0.6)',
                        border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                          ? 'rgba(167, 139, 250, 0.2)' 
                          : 'rgba(167, 139, 250, 0.3)'}`,
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: (theme) => `0 12px 28px ${theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.15)'}`,
                          borderColor: 'primary.main'
                        }
                      }}
                    >
                    <CardContent>
                      {/* Header */}
                      <Stack direction="row" spacing={2} alignItems="center" mb={3}>
                        <Box
                          sx={{
                            width: 56,
                            height: 56,
                            borderRadius: 2,
                            display: 'grid',
                            placeItems: 'center',
                            background: (theme) => theme.palette.mode === 'dark'
                              ? theme.palette.primary.main + '20'
                              : theme.palette.primary.light + '40',
                            color: 'primary.main',
                            fontWeight: 700,
                            fontSize: '1.5rem'
                          }}
                        >
                          {request.companyName?.charAt(0).toUpperCase() || 'V'}
                        </Box>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="h6" fontWeight={700}>
                            {request.companyName}
                          </Typography>
                          <Stack direction="row" spacing={1} flexWrap="wrap" mt={0.5}>
                            <Chip
                              label={request.requestType === 'bazaar' ? 'Bazaar' : 'Booth'}
                              size="small"
                              color="primary"
                              sx={{ textTransform: 'capitalize', fontWeight: 600 }}
                            />
                            <Chip
                              label={request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                              size="small"
                              color={
                                request.status === 'pending' ? 'warning' :
                                request.status === 'accepted' ? 'success' :
                                'error'
                              }
                              sx={{ fontWeight: 600 }}
                            />
                          </Stack>
                        </Box>
                      </Stack>

                      <Divider sx={{ mb: 2 }} />

                      {/* Event Details */}
                      <Box mb={2}>
                        {request.eventId ? (
                          <Stack spacing={1}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <EventIcon fontSize="small" color="primary" />
                              <Typography variant="subtitle1" fontWeight={600}>
                                {request.eventId.eventName}
                              </Typography>
                              <Chip 
                                label={request.eventType} 
                                size="small" 
                                sx={{ textTransform: 'capitalize' }}
                              />
                            </Stack>
                            <Typography variant="body2" color="text.secondary">
                              📍 {request.eventId.location || 'Location not specified'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              📅 {formatDate(request.eventId.startTime)} - {formatDate(request.eventId.endTime)}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              🏷️ Booth Size: {request.boothSize || request.requestedSize || 'Not specified'}
                            </Typography>
                          </Stack>
                        ) : (
                          <Alert severity="warning">Event not found (may have been deleted)</Alert>
                        )}
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* Contact & Business Info */}
                      <Grid container spacing={2} mb={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Card variant="outlined" sx={{ height: '100%' }}>
                            <CardContent>
                              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                                <PersonIcon color="primary" fontSize="small" />
                                <Typography variant="subtitle2" fontWeight={700}>
                                  Contact Info
                                </Typography>
                              </Stack>
                              <Stack spacing={1}>
                                <Box>
                                  <Typography variant="caption" color="text.secondary">Name</Typography>
                                  <Typography variant="body2" fontWeight={500}>{request.contactPerson}</Typography>
                                </Box>
                                <Box>
                                  <Typography variant="caption" color="text.secondary">Email</Typography>
                                  <Typography variant="body2">{request.contactEmail}</Typography>
                                </Box>
                                <Box>
                                  <Typography variant="caption" color="text.secondary">Phone</Typography>
                                  <Typography variant="body2">{request.contactPhone}</Typography>
                                </Box>
                              </Stack>
                            </CardContent>
                          </Card>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Card variant="outlined" sx={{ height: '100%' }}>
                            <CardContent>
                              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                                <BusinessIcon color="primary" fontSize="small" />
                                <Typography variant="subtitle2" fontWeight={700}>
                                  Business Description
                                </Typography>
                              </Stack>
                              <Typography variant="body2" color="text.secondary">
                                {request.businessDescription}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Grid>
                      </Grid>

                      {/* Messages */}
                      {(request.requestMessage || request.responseMessage) && (
                        <>
                          <Divider sx={{ my: 2 }} />
                          <Stack spacing={2}>
                            {request.requestMessage && (
                              <Box>
                                <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                                  Vendor Message:
                                </Typography>
                                <Card variant="outlined">
                                  <CardContent>
                                    <Typography variant="body2">{request.requestMessage}</Typography>
                                  </CardContent>
                                </Card>
                              </Box>
                            )}
                            {request.responseMessage && (
                              <Box>
                                <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                                  Response:
                                </Typography>
                                <Card variant="outlined" sx={{ borderColor: 'success.main' }}>
                                  <CardContent>
                                    <Typography variant="body2">{request.responseMessage}</Typography>
                                  </CardContent>
                                </Card>
                              </Box>
                            )}
                          </Stack>
                        </>
                      )}

                      {/* Timeline & Actions */}
                      <Divider sx={{ my: 2 }} />
                      
                      <Stack spacing={2}>
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Submitted: {formatDate(request.createdAt)}
                          </Typography>
                          {request.reviewedBy && request.reviewedAt && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Reviewed by: {request.reviewedBy.email} on {formatDate(request.reviewedAt)}
                            </Typography>
                          )}
                        </Box>

                        <Stack direction="row" spacing={1} flexWrap="wrap">
                          {request.status !== 'accepted' && (
                            <Button
                              variant="contained"
                              color="success"
                              size="small"
                              startIcon={<CheckCircleIcon />}
                              onClick={() => openResponseModal(request, 'accepted')}
                            >
                              Accept
                            </Button>
                          )}
                          {request.status !== 'rejected' && (
                            <Button
                              variant="contained"
                              color="error"
                              size="small"
                              startIcon={<CancelIcon />}
                              onClick={() => openResponseModal(request, 'rejected')}
                            >
                              Reject
                            </Button>
                          )}
                          {request.status !== 'pending' && (
                            <Button
                              variant="outlined"
                              color="warning"
                              size="small"
                              startIcon={<PendingIcon />}
                              onClick={() => openResponseModal(request, 'pending')}
                            >
                              Set Pending
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
            )}
          </Box>
        )}
      </Stack>

      {/* Response Modal */}
      <Dialog open={showResponseModal} onClose={closeResponseModal} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {modalAction === 'accepted' ? 'Accept' : modalAction === 'rejected' ? 'Reject' : 'Set to Pending'} Vendor Request
        </DialogTitle>
        <DialogContent>
          {modalRequest && (
            <Stack spacing={3} pt={1}>
              <Typography variant="body1">
                {modalAction === 'accepted' ? 'Accepting' : modalAction === 'rejected' ? 'Rejecting' : 'Setting to pending'} request from <strong>{modalRequest.companyName}</strong>
                {modalRequest.eventId ? (
                  <> for event <strong>{modalRequest.eventId.eventName}</strong></>
                ) : (
                  <> for a deleted event</>
                )}
              </Typography>

              <TextField
                label="Response Message (Optional)"
                multiline
                rows={3}
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Enter a message to send to the vendor..."
                fullWidth
                variant="outlined"
              />

              {processError && (
                <Alert severity="error" sx={{ borderRadius: 2 }}>{processError}</Alert>
              )}
              {processSuccess && (
                <Alert severity="success" sx={{ borderRadius: 2 }}>{processSuccess}</Alert>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={closeResponseModal} disabled={processLoading} sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button
            onClick={handleProcessRequest}
            variant="contained"
            color={modalAction === 'accepted' ? 'success' : modalAction === 'rejected' ? 'error' : 'warning'}
            disabled={processLoading}
            startIcon={processLoading && <CircularProgress size={20} color="inherit" />}
            sx={{ borderRadius: 2, px: 3 }}
          >
            {modalAction === 'accepted' ? 'Accept' : modalAction === 'rejected' ? 'Reject' : 'Set to Pending'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  )
}