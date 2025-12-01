import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, updateUserProfile } from '../../api/user'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import TextField from '@mui/material/TextField'
import Stack from '@mui/material/Stack'
import Grid from '@mui/material/Grid2'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Avatar from '@mui/material/Avatar'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import { alpha } from '@mui/material/styles'
import PersonIcon from '@mui/icons-material/Person'
import EditIcon from '@mui/icons-material/Edit'
import SaveIcon from '@mui/icons-material/Save'
import CloseIcon from '@mui/icons-material/Close'
import EmailIcon from '@mui/icons-material/Email'
import BadgeIcon from '@mui/icons-material/Badge'
import BusinessIcon from '@mui/icons-material/Business'
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import DashboardLayout from '../Student/components/DashboardLayout'

interface UserProfile {
  _id: string
  email: string
  role: string
  firstName?: string
  lastName?: string
  name?: string
  gucId?: string
  studentOrStaffId?: string
  department?: string
  companyName?: string
  wallet?: number
  createdAt?: string
}

export default function Profile() {
  const navigate = useNavigate()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form fields
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [department, setDepartment] = useState('')
  const [gucId, setGucId] = useState('')

  useEffect(() => {
    fetchUserProfile()
  }, [])

  const fetchUserProfile = async () => {
    try {
      setLoading(true)
      const userData = await getCurrentUser()
      
      if (!userData) {
        setError('Failed to load profile')
        return
      }
      
      setUser(userData as UserProfile)
      
      // Initialize form fields
      setFirstName(userData.firstName || '')
      setLastName(userData.lastName || '')
      setDepartment(userData.department || '')
      setGucId(userData.gucId || userData.studentOrStaffId || '')
    } catch (err) {
      setError('Failed to load profile')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)

      const updates: Record<string, string> = {}
      if (firstName) updates.firstName = firstName
      if (lastName) updates.lastName = lastName
      if (department) updates.department = department
      if (gucId && (user?.role === 'student' || user?.role === 'staff' || user?.role === 'ta' || user?.role === 'professor')) {
        updates.gucId = gucId
      }

      await updateUserProfile(updates)
      
      setSuccess('Profile updated successfully!')
      setEditing(false)
      
      // Refresh user data
      await fetchUserProfile()
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'message' in err) {
        setError((err as { message: string }).message)
      } else {
        setError('Failed to update profile')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    // Reset form to original values
    setFirstName(user?.firstName || '')
    setLastName(user?.lastName || '')
    setDepartment(user?.department || '')
    setGucId(user?.gucId || user?.studentOrStaffId || '')
    setEditing(false)
    setError(null)
    setSuccess(null)
  }

  const getDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    if (user?.name) return user.name
    if (user?.companyName) return user.companyName
    return user?.email || 'User'
  }

  const getRoleName = (role: string) => {
    const roleMap: Record<string, string> = {
      student: 'Student',
      staff: 'Staff',
      professor: 'Professor',
      ta: 'Teaching Assistant',
      admin: 'Administrator',
      events_office: 'Events Office',
      vendor: 'Vendor'
    }
    return roleMap[role] || role
  }

  const theme = useTheme()
  const isLight = theme.palette.mode === 'light'

  if (loading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress size={48} />
        </Box>
      </DashboardLayout>
    )
  }

  if (!user) {
    return (
      <DashboardLayout>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Alert severity="error">Failed to load profile</Alert>
        </Container>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <Box
        sx={{
          bgcolor: theme.palette.mode === 'light' ? '#f7f9fc' : theme.palette.background.default,
          minHeight: '100vh',
          py: { xs: 3, md: 5 },
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={3}>
            {/* Header Banner */}
            <Card
              sx={{
                borderRadius: 4,
                border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
                boxShadow: theme.palette.mode === 'light'
                  ? '0 8px 32px rgba(15,23,42,0.08)'
                  : '0 12px 40px rgba(5,5,15,0.6)',
                bgcolor: theme.palette.mode === 'light'
                  ? alpha(theme.palette.background.paper, 0.95)
                  : alpha(theme.palette.background.paper, 0.85),
                backdropFilter: 'blur(20px)',
              }}
            >
              <CardContent sx={{ p: { xs: 3, md: 0 } }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 60,
                      height: 60,
                      borderRadius: 3,
                      backgroundColor: theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.12)
                        : alpha(theme.palette.primary.main, 0.25),
                      border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.2 : 0.3)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <PersonIcon sx={{ fontSize: 32, color: 'primary.light' }} />
                  </Box>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      My Profile
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                      Manage your account information and preferences
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            {/* Success/Error Messages */}
            {success && (
              <Alert severity="success" onClose={() => setSuccess(null)}>
                {success}
              </Alert>
            )}
            {error && (
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            )}

            {/* Profile Content */}
            <Grid container spacing={3}>
              {/* Left Column - Profile Summary */}
              <Grid size={{ xs: 12, md: 4 }}>
                <Card
                  sx={{
                    borderRadius: 4,
                    border: (theme) => `1px solid ${alpha(theme.palette.primary.main, isLight ? 0.08 : 0.2)}`,
                    boxShadow: isLight ? '0 8px 32px rgba(15,23,42,0.08)' : '0 12px 40px rgba(5,5,15,0.6)',
                  }}
                >
                  <CardContent sx={{ p: 3, textAlign: 'center' }}>
                    <Avatar
                      sx={{
                        width: 120,
                        height: 120,
                        mx: 'auto',
                        mb: 2,
                        fontSize: '3rem',
                        fontWeight: 700,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        boxShadow: isLight ? '0 8px 24px rgba(102, 126, 234, 0.25)' : '0 8px 24px rgba(118, 75, 162, 0.4)',
                      }}
                    >
                      {getDisplayName().charAt(0).toUpperCase()}
                    </Avatar>
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                      {getDisplayName()}
                    </Typography>
                    <Chip
                      label={getRoleName(user.role)}
                      color="primary"
                      sx={{
                        fontWeight: 600,
                        borderRadius: 2,
                        px: 1,
                      }}
                    />
                    <Divider sx={{ my: 3 }} />
                    <Stack spacing={2} alignItems="flex-start">
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                        <EmailIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ color: 'text.secondary', wordBreak: 'break-all' }}>
                          {user.email}
                        </Typography>
                      </Stack>
                      {(user.gucId || user.studentOrStaffId) && (
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                          <BadgeIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            {user.gucId || user.studentOrStaffId}
                          </Typography>
                        </Stack>
                      )}
                      {user.createdAt && (
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                          <CalendarTodayIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                          </Typography>
                        </Stack>
                      )}
                      {typeof user.wallet === 'number' && (
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                          <AccountBalanceWalletIcon sx={{ color: 'success.main', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 700 }}>
                            ${user.wallet.toFixed(2)}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Right Column - Editable Information */}
              <Grid size={{ xs: 12, md: 8 }}>
                <Card
                  sx={{
                    borderRadius: 4,
                    border: (theme) => `1px solid ${alpha(theme.palette.primary.main, isLight ? 0.08 : 0.2)}`,
                    boxShadow: isLight ? '0 8px 32px rgba(15,23,42,0.08)' : '0 12px 40px rgba(5,5,15,0.6)',
                  }}
                >
                  <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Personal Information
                      </Typography>
                      {!editing ? (
                        <Button
                          variant="contained"
                          startIcon={<EditIcon />}
                          onClick={() => setEditing(true)}
                          sx={{
                            borderRadius: 999,
                            px: 3,
                            textTransform: 'none',
                            fontWeight: 600,
                          }}
                        >
                          Edit Profile
                        </Button>
                      ) : null}
                    </Stack>

                    <Stack spacing={3}>
                      {/* First Name */}
                      {user.role !== 'vendor' && (
                        <TextField
                          label="First Name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          disabled={!editing}
                          fullWidth
                          variant="outlined"
                          placeholder="Enter your first name"
                        />
                      )}

                      {/* Last Name */}
                      {user.role !== 'vendor' && (
                        <TextField
                          label="Last Name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          disabled={!editing}
                          fullWidth
                          variant="outlined"
                          placeholder="Enter your last name"
                        />
                      )}

                      {/* Department */}
                      {(user.role === 'staff' || user.role === 'professor' || user.role === 'ta') && (
                        <TextField
                          label="Department"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          disabled={!editing}
                          fullWidth
                          variant="outlined"
                          placeholder="Enter your department"
                          InputProps={{
                            startAdornment: <BusinessIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                          }}
                        />
                      )}

                      {/* Company Name (Vendor only, read-only) */}
                      {user.role === 'vendor' && user.companyName && (
                        <TextField
                          label="Company Name"
                          value={user.companyName}
                          disabled
                          fullWidth
                          variant="outlined"
                          InputProps={{
                            startAdornment: <BusinessIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                          }}
                        />
                      )}

                      {/* Action Buttons */}
                      {editing && (
                        <Stack direction="row" spacing={2} sx={{ pt: 2 }}>
                          <Button
                            variant="contained"
                            color="primary"
                            startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
                            onClick={handleSave}
                            disabled={saving}
                            fullWidth
                            sx={{
                              borderRadius: 999,
                              py: 1.5,
                              textTransform: 'none',
                              fontWeight: 600,
                            }}
                          >
                            {saving ? 'Saving...' : 'Save Changes'}
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<CloseIcon />}
                            onClick={handleCancel}
                            disabled={saving}
                            fullWidth
                            sx={{
                              borderRadius: 999,
                              py: 1.5,
                              textTransform: 'none',
                              fontWeight: 600,
                            }}
                          >
                            Cancel
                          </Button>
                        </Stack>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Stack>
        </Container>
      </Box>
    </DashboardLayout>
  )
}
