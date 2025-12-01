import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
// Table imports removed to switch to card-based layout
import InputAdornment from '@mui/material/InputAdornment'
import SearchIcon from '@mui/icons-material/Search'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import DeleteIcon from '@mui/icons-material/Delete'
import BlockIcon from '@mui/icons-material/Block'
import CheckIcon from '@mui/icons-material/Check'
import StorefrontIcon from '@mui/icons-material/Storefront'
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard'
import DescriptionIcon from '@mui/icons-material/Description'
import EventIcon from '@mui/icons-material/Event'
import PageContainer from './components/PageContainer'
import type { Theme, PaletteColor } from '@mui/material/styles'
import { listSignupRequestsByStatus, approveSignupRequest, rejectSignupRequest } from '../../api/signupRequests'
import { getAllUsers, createAdminUser, deleteUser, toggleUserStatus } from '../../api/users'
import { getCurrentUser } from '../../api/auth'

type SignupRequest = {
  _id: string
  email: string
  role: string
  createdAt: string
  status: string
  data?: Record<string, unknown>
  verificationToken?: string
  verificationLink?: string
  verificationSentAt?: string
  verifiedAt?: string
}

type User = {
  _id: string
  id?: string
  email: string
  role: string
  createdAt: string
  status?: 'active' | 'blocked'
  firstName?: string
  lastName?: string
  gucId?: string
  adminName?: string
  eventName?: string
  companyName?: string
  fullName?: string
  displayName?: string
}

type CreateUserForm = {
  role: 'admin' | 'events_office'
  email: string
  password: string
  adminName: string
  eventName: string
}

export default function AdminHome() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)

  // Signup Requests State
  const [pendingRequests, setPendingRequests] = useState<SignupRequest[]>([])
  const [approvedRequests, setApprovedRequests] = useState<SignupRequest[]>([])
  const [requestsLoading, setRequestsLoading] = useState<boolean>(false)
  const [requestsError, setRequestsError] = useState<string | null>(null)

  // Users Management State
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState<boolean>(false)
  const [usersError, setUsersError] = useState<string | null>(null)
  const [userFilter, setUserFilter] = useState<string>('all')
  const [userSearch, setUserSearch] = useState<string>('')
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false)
  const [createFormError, setCreateFormError] = useState<string | null>(null)
  const [createFormLoading, setCreateFormLoading] = useState<boolean>(false)
  const [createForm, setCreateForm] = useState<CreateUserForm>({
    role: 'admin',
    email: '',
    password: '',
    adminName: '',
    eventName: ''
  })

  useEffect(() => {
    loadCurrentUser()
    loadRequests()
    loadUsers()
  }, [])

  async function loadCurrentUser() {
    try {
      const res: unknown = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object') {
          setCurrentUser(userData as User)
        }
      }
    } catch (err) {
      console.error('Failed to load current user:', err)
    }
  }

  async function loadRequests() {
    setRequestsLoading(true)
    setRequestsError(null)
    try {
      const [pendingRes, approvedRes] = await Promise.all([
        listSignupRequestsByStatus('pending'),
        listSignupRequestsByStatus('approved')
      ])
      
      const pendingData = pendingRes && typeof pendingRes === 'object' && 'requests' in pendingRes 
        ? (pendingRes as { requests?: unknown }).requests : []
      const approvedData = approvedRes && typeof approvedRes === 'object' && 'requests' in approvedRes 
        ? (approvedRes as { requests?: unknown }).requests : []
      
      setPendingRequests(Array.isArray(pendingData) ? pendingData as SignupRequest[] : [])
      setApprovedRequests(Array.isArray(approvedData) ? approvedData as SignupRequest[] : [])
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setRequestsLoading(false)
    }
  }

  async function loadUsers() {
    setUsersLoading(true)
    setUsersError(null)
    try {
      const res: unknown = await getAllUsers()
      let data: unknown = []
      if (res && typeof res === 'object' && 'users' in res) {
        data = (res as { users?: unknown }).users
      }
      setUsers(Array.isArray(data) ? (data as User[]) : [])
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setUsersLoading(false)
    }
  }

  async function handleApprove(id: string) {
    try {
      await approveSignupRequest(id)
      const request = pendingRequests.find(r => r._id === id)
      if (request) {
        setPendingRequests(prev => prev.filter(r => r._id !== id))
        const approvedRes = await listSignupRequestsByStatus('approved')
        const approvedData = approvedRes && typeof approvedRes === 'object' && 'requests' in approvedRes 
          ? (approvedRes as { requests?: unknown }).requests : []
        setApprovedRequests(Array.isArray(approvedData) ? approvedData as SignupRequest[] : [])
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleReject(id: string) {
    try {
      await rejectSignupRequest(id)
      setPendingRequests(prev => prev.filter(r => r._id !== id))
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleCreateUser() {
    setCreateFormError(null)
    setCreateFormLoading(true)
    
    try {
      const emailLower = createForm.email.toLowerCase()
      if (!emailLower.endsWith('@guc.edu.eg')) {
        setCreateFormError('Admin and Events Office accounts must use @guc.edu.eg email')
        return
      }

      const userData = {
        role: createForm.role,
        email: createForm.email,
        password: createForm.password,
        ...(createForm.role === 'admin' && { adminName: createForm.adminName }),
        ...(createForm.role === 'events_office' && { eventName: createForm.eventName })
      }
      
      await createAdminUser(userData)
      
      setCreateForm({
        role: 'admin',
        email: '',
        password: '',
        adminName: '',
        eventName: ''
      })
      setCreateFormError(null)
      setShowCreateForm(false)
      
      loadUsers()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setCreateFormError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setCreateFormLoading(false)
    }
  }

  async function handleDeleteUser(userId: string) {
    if (currentUser && (userId === currentUser.id || userId === currentUser._id)) {
      alert('You cannot delete your own account!')
      return
    }
    
    if (!confirm('Are you sure you want to delete this user?')) return
    
    try {
      await deleteUser(userId)
      setUsers(prev => prev.filter(u => u._id !== userId))
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleToggleUserStatus(userId: string) {
    if (currentUser && (userId === currentUser.id || userId === currentUser._id)) {
      alert('You cannot change your own account status!')
      return
    }

    try {
      const response = await toggleUserStatus(userId)
      
      if (response && typeof response === 'object' && 'user' in response) {
        const userResponse = response as { user: User; message?: string }
        
        setUsers(prev => prev.map(u => 
          u._id === userId ? { ...u, status: userResponse.user.status } : u
        ))
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      alert('Link copied to clipboard!')
    }).catch(() => {
      alert('Failed to copy link')
    })
  }

  const filteredUsers = users
    .filter(user => {
      if (userFilter === 'all') return true
      return user.role === userFilter
    })
    .filter(user => {
      const q = userSearch.trim().toLowerCase()
      if (!q) return true
      const fields = [
        user.email,
        user.displayName || '',
        `${user.firstName || ''} ${user.lastName || ''}`,
        user.companyName || '',
        user.gucId || '',
        user.role || '',
      ].map(s => s.toLowerCase())
      return fields.some(s => s.includes(q))
    })

  const availableRoles = ['all', ...Array.from(new Set(users.map(user => user.role)))]

  return (
    <PageContainer
      title="Admin Dashboard"
      breadcrumbs={[{ title: 'Dashboard' }]}
    >
      <Stack spacing={3}>
        {/* Quick Actions (match Student dashboard style) */}
        {(() => {
          type ActionColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'

          const getColorFromTheme = (theme: Theme, key: ActionColor): PaletteColor => {
            const map: Record<ActionColor, PaletteColor> = {
              primary: theme.palette.primary,
              secondary: theme.palette.secondary,
              error: theme.palette.error,
              warning: theme.palette.warning,
              info: theme.palette.info,
              success: theme.palette.success,
            }
            return map[key]
          }

          const quickActions: Array<{
            title: string
            description: string
            icon: React.ReactNode
            path: string
            color: ActionColor
          }> = [
            {
              title: 'Vendor Requests',
              description: 'Review and approve vendor booth requests',
              icon: <StorefrontIcon fontSize="large" />,
              path: '/admin/vendor-requests',
              color: 'primary',
            },
            {
              title: 'Loyalty Requests',
              description: 'Manage loyalty program partner applications',
              icon: <CardGiftcardIcon fontSize="large" />,
              path: '/admin/loyalty-requests',
              color: 'warning',
            },
            {
              title: 'Documents',
              description: 'Access events office documents and files',
              icon: <DescriptionIcon fontSize="large" />,
              path: '/admin/documents',
              color: 'info',
            },
            {
              title: 'Events',
              description: 'Browse and manage campus events',
              icon: <EventIcon fontSize="large" />,
              path: '/admin/events',
              color: 'secondary',
            },
          ]

          return (
            <Grid container spacing={3}>
              {quickActions.map((action) => (
                <Grid key={action.title} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Card
                    onClick={() => navigate(action.path)}
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                      backdropFilter: 'blur(16px)',
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'rgba(30, 20, 50, 0.35)'
                        : 'rgba(255, 255, 255, 0.35)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                        ? 'rgba(167, 139, 250, 0.2)' 
                        : 'rgba(167, 139, 250, 0.3)'}`,
                      borderRadius: 3,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s ease',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(0, 0, 0, 0.4)'
                        : '0 8px 32px rgba(0, 0, 0, 0.1)',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: (theme) => theme.palette.mode === 'dark'
                          ? 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.1), transparent 70%)'
                          : 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.08), transparent 70%)',
                        opacity: 0,
                        transition: 'opacity 0.3s ease',
                      },
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        background: (theme) => theme.palette.mode === 'dark'
                          ? 'rgba(50, 40, 70, 0.6)'
                          : 'rgba(255, 255, 255, 0.7)',
                        borderColor: 'primary.main',
                        borderWidth: '2px',
                        boxShadow: (theme) => theme.palette.mode === 'dark'
                          ? `0 12px 48px ${theme.palette.primary.main}70, inset 0 0 30px ${theme.palette.primary.main}25`
                          : `0 12px 48px ${theme.palette.primary.main}40, inset 0 0 30px ${theme.palette.primary.main}15`,
                        '&::before': {
                          opacity: 1,
                        },
                      },
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1 }}>
                      <Stack spacing={2}>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 56,
                            height: 56,
                            borderRadius: 2.5,
                            background: (theme) => {
                              const pal = getColorFromTheme(theme as Theme, action.color)
                              const colorMain = pal.main
                              const colorDark = pal.dark ?? colorMain
                              return `linear-gradient(135deg, ${colorMain}, ${colorDark})`
                            },
                            color: (theme) => theme.palette.common.white,
                            boxShadow: 'none',
                            filter: (theme) => theme.palette.mode === 'dark'
                              ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))'
                              : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))',
                            border: (theme) => `2px solid ${theme.palette.mode === 'dark' 
                              ? 'rgba(255, 255, 255, 0.1)' 
                              : 'rgba(255, 255, 255, 0.5)'}`,
                          }}
                        >
                          {action.icon}
                        </Box>
                        <Typography 
                          variant="h6" 
                          component="div"
                          sx={{
                            fontWeight: 600,
                            textShadow: (theme) => theme.palette.mode === 'dark'
                              ? '0 2px 8px rgba(167, 139, 250, 0.2)'
                              : 'none',
                          }}
                        >
                          {action.title}
                        </Typography>
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{ opacity: 0.85 }}
                        >
                          {action.description}
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )
        })()}

        <Grid container spacing={3}>
          {/* Signup Requests */}
          <Grid size={{ xs: 12, lg: 6 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h5" gutterBottom sx={{ color: 'primary.main', fontWeight: 600 }}>
                  Signup Requests
                </Typography>
                
                {requestsError && (
                  <Alert severity="error" sx={{ mb: 2 }}>{requestsError}</Alert>
                )}
                
                {requestsLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Stack spacing={3}>
                    {/* Pending Requests */}
                    <Box>
                      <Typography variant="h6" gutterBottom>
                        Pending ({pendingRequests.length})
                      </Typography>
                      {pendingRequests.length === 0 ? (
                        <Typography color="text.secondary" fontStyle="italic">
                          No pending requests
                        </Typography>
                      ) : (
                        <Stack spacing={2}>
                          {pendingRequests.map((request) => (
                            <Card key={request._id} variant="outlined">
                              <CardContent>
                                <Stack spacing={1}>
                                  <Typography variant="subtitle1" fontWeight={600}>
                                    {request.email}
                                  </Typography>
                                  <Chip 
                                    label={request.role} 
                                    size="small" 
                                    color="primary" 
                                    sx={{ width: 'fit-content', textTransform: 'capitalize' }}
                                  />
                                  <Typography variant="caption" color="text.secondary">
                                    {new Date(request.createdAt).toLocaleString()}
                                  </Typography>
                                  {request.data && (
                                    <Box sx={{ mt: 1 }}>
                                      {Object.entries(request.data).map(([k, v]) => (
                                        <Typography key={k} variant="body2">
                                          <strong>{k}:</strong> {String(v)}
                                        </Typography>
                                      ))}
                                    </Box>
                                  )}
                                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                                    <Button 
                                      variant="contained" 
                                      color="success"
                                      size="small"
                                      startIcon={<CheckCircleIcon />}
                                      onClick={() => handleApprove(request._id)}
                                    >
                                      Approve
                                    </Button>
                                    <Button 
                                      variant="contained" 
                                      color="error"
                                      size="small"
                                      startIcon={<CancelIcon />}
                                      onClick={() => handleReject(request._id)}
                                    >
                                      Reject
                                    </Button>
                                  </Stack>
                                </Stack>
                              </CardContent>
                            </Card>
                          ))}
                        </Stack>
                      )}
                    </Box>

                    <Divider />

                    {/* Approved Requests */}
                    <Box>
                      <Typography variant="h6" gutterBottom>
                        Approved (Awaiting Verification) ({approvedRequests.length})
                      </Typography>
                      {approvedRequests.length === 0 ? (
                        <Typography color="text.secondary" fontStyle="italic">
                          No approved requests awaiting verification
                        </Typography>
                      ) : (
                        <Stack spacing={2}>
                          {approvedRequests.map((request) => (
                            <Card key={request._id} variant="outlined" sx={{ borderColor: 'info.main' }}>
                              <CardContent>
                                <Stack spacing={1}>
                                  <Typography variant="subtitle1" fontWeight={600}>
                                    {request.email}
                                  </Typography>
                                  <Chip 
                                    label={request.role} 
                                    size="small" 
                                    color="info" 
                                    sx={{ width: 'fit-content', textTransform: 'capitalize' }}
                                  />
                                  <Typography variant="caption" color="text.secondary">
                                    Approved: {request.verificationSentAt ? new Date(request.verificationSentAt).toLocaleString() : 'N/A'}
                                  </Typography>
                                  {request.verificationLink && (
                                    <Card variant="outlined" sx={{ mt: 1, bgcolor: 'background.default' }}>
                                      <CardContent>
                                        <Typography variant="body2" fontWeight={600} gutterBottom>
                                          Verification Link:
                                        </Typography>
                                        <Typography 
                                          variant="caption" 
                                          sx={{ 
                                            wordBreak: 'break-all',
                                            color: 'primary.main',
                                            display: 'block',
                                            mb: 1
                                          }}
                                        >
                                          {request.verificationLink}
                                        </Typography>
                                        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
                                          <Tooltip title="Copy link" placement="top">
                                            <IconButton 
                                              size="small"
                                              color="primary"
                                              onClick={() => copyToClipboard(request.verificationLink!)}
                                              sx={{
                                                border: (theme) => `1px solid ${theme.palette.divider}`,
                                                bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.08)' : 'rgba(167,139,250,0.10)',
                                                '&:hover': {
                                                  bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.16)' : 'rgba(167,139,250,0.18)'
                                                }
                                              }}
                                            >
                                              <ContentCopyIcon fontSize="small" />
                                            </IconButton>
                                          </Tooltip>
                                        </Stack>
                                      </CardContent>
                                    </Card>
                                  )}
                                </Stack>
                              </CardContent>
                            </Card>
                          ))}
                        </Stack>
                      )}
                    </Box>
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* User Management */}
          <Grid size={{ xs: 12, lg: 6 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h5" sx={{ color: 'primary.main', fontWeight: 600 }}>
                    User Management
                  </Typography>
                  <Button 
                    variant="contained" 
                    onClick={() => setShowCreateForm(true)}
                  >
                    Create New User
                  </Button>
                </Stack>
                
                {/* Filters moved above list header */}
                
                {usersError && (
                  <Alert severity="error" sx={{ mb: 2 }}>{usersError}</Alert>
                )}
                
                {usersLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Box>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 1 }}>
                      <FormControl sx={{ minWidth: 220 }}>
                        <InputLabel>Filter by User Type</InputLabel>
                        <Select
                          value={userFilter}
                          label="Filter by User Type"
                          onChange={(e) => setUserFilter(e.target.value)}
                        >
                          {availableRoles.map(role => (
                            <MenuItem key={role} value={role}>
                              {role === 'all' ? 'All Users' : role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <TextField
                        fullWidth
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        label="Search users"
                        placeholder="Search by email, name, role"
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon />
                            </InputAdornment>
                          )
                        }}
                      />
                    </Stack>
                    <Typography variant="h6" gutterBottom>
                      {userFilter === 'all' ? 'All Users' : userFilter.charAt(0).toUpperCase() + userFilter.slice(1).replace('_', ' ')} ({filteredUsers.length})
                    </Typography>
                    {filteredUsers.length === 0 ? (
                      <Typography color="text.secondary" fontStyle="italic">
                        {userFilter === 'all' ? 'No users found' : `No ${userFilter.replace('_', ' ')} users found`}
                      </Typography>
                    ) : (
                      <Grid container spacing={2} sx={{ pr: 0 }}>
                        {filteredUsers.map((user) => (
                          <Grid key={user._id} size={{ xs: 12, sm: 12, md: 12 }}>
                            <Card variant="outlined" sx={{ overflow: 'hidden' }}>
                              <CardContent>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between">
                                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                      <Typography variant="subtitle1" fontWeight={600} sx={{ wordBreak: 'break-word' }}>
                                        {user.email}
                                      </Typography>
                                      <Chip label={user.role.replace('_', ' ')} size="small" sx={{ textTransform: 'capitalize' }} />
                                      {['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role) && (
                                        <Chip 
                                          label={user.status || 'active'} 
                                          size="small" 
                                          color={(user.status || 'active') === 'active' ? 'success' : 'error'}
                                          sx={{ textTransform: 'capitalize' }}
                                        />
                                      )}
                                    </Stack>
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                                      Created: {new Date(user.createdAt).toLocaleString()}
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 0.5, wordBreak: 'break-word' }}>
                                      {(user.displayName) ? user.displayName : (user.firstName && user.lastName) ? `${user.firstName} ${user.lastName}` : (user.companyName || '—')}
                                    </Typography>
                                    {user.gucId && (
                                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                                        <strong>GUC ID:</strong> {user.gucId}
                                      </Typography>
                                    )}
                                  </Box>
                                  <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1} sx={{ flexShrink: 0 }}>
                                    {['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role) && 
                                     !(currentUser && (user._id === currentUser.id || user._id === currentUser._id)) && (
                                      <Button 
                                        size="small"
                                        variant="outlined"
                                        color={(user.status || 'active') === 'active' ? 'warning' : 'success'}
                                        startIcon={(user.status || 'active') === 'active' ? <BlockIcon /> : <CheckIcon />}
                                        onClick={() => handleToggleUserStatus(user._id)}
                                      >
                                        {(user.status || 'active') === 'active' ? 'Block' : 'Activate'}
                                      </Button>
                                    )}
                                    {['admin', 'events_office'].includes(user.role) && (
                                      currentUser && (user._id === currentUser.id || user._id === currentUser._id) ? (
                                        <Button size="small" variant="outlined" disabled>
                                          Delete (You)
                                        </Button>
                                      ) : (
                                        <Button 
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          startIcon={<DeleteIcon />}
                                          onClick={() => handleDeleteUser(user._id)}
                                        >
                                          Delete
                                        </Button>
                                      )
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
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Create User Dialog */}
        <Dialog 
          open={showCreateForm} 
          onClose={() => setShowCreateForm(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Create New User</DialogTitle>
          <DialogContent>
            {createFormError && (
              <Alert severity="error" sx={{ mb: 2 }}>{createFormError}</Alert>
            )}
            
            <Stack spacing={2} sx={{ mt: 1 }}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={createForm.role}
                  label="Role"
                  onChange={(e) => setCreateForm({...createForm, role: e.target.value as 'admin' | 'events_office'})}
                >
                  <MenuItem value="admin">Admin</MenuItem>
                  <MenuItem value="events_office">Events Office</MenuItem>
                </Select>
              </FormControl>
              
              <TextField
                fullWidth
                type="email"
                label="Email"
                value={createForm.email}
                onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                placeholder="user@example.com"
              />
              
              <TextField
                fullWidth
                type="password"
                label="Password"
                value={createForm.password}
                onChange={(e) => setCreateForm({...createForm, password: e.target.value})}
                placeholder="Password (min 6 characters)"
              />
              
              {createForm.role === 'admin' && (
                <TextField
                  fullWidth
                  label="Admin Name"
                  value={createForm.adminName}
                  onChange={(e) => setCreateForm({...createForm, adminName: e.target.value})}
                  placeholder="Admin display name"
                />
              )}
              
              {createForm.role === 'events_office' && (
                <TextField
                  fullWidth
                  label="Event Name"
                  value={createForm.eventName}
                  onChange={(e) => setCreateForm({...createForm, eventName: e.target.value})}
                  placeholder="Event office name"
                />
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowCreateForm(false)}>
              Cancel
            </Button>
            <Button 
              variant="contained"
              onClick={handleCreateUser}
              disabled={createFormLoading}
            >
              {createFormLoading ? 'Creating...' : 'Create User'}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </PageContainer>
  )
}
