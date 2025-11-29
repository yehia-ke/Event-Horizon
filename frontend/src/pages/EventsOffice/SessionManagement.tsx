import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import { getAllSessions, createSession, updateSession, deleteSession } from '../../api/sessions'
import type { Session, CreateSessionData, UpdateSessionData } from '../../api/sessions'
import PageContainer from './components/PageContainer'
import { useTheme } from '@mui/material/styles'
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  MenuItem,
  Grid,
  Typography,
  Alert,
  CircularProgress,
  Chip,
  Stack,
  Tooltip,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'

interface User {
  id: string
  email: string
  role: string
  emailVerified: boolean
}

export default function SessionManagement() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  
  // Sessions State
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState<boolean>(false)
  const [sessionsError, setSessionsError] = useState<string | null>(null)
  
  // Form State
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false)
  const [editingSession, setEditingSession] = useState<Session | null>(null)
  const [formData, setFormData] = useState<CreateSessionData>({
    startDate: '',
    duration: 1,
    sessionType: 'yoga',
    maxParticipants: 20
  })
  const [formLoading, setFormLoading] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  const sessionTypes = [
    { value: 'yoga', label: 'Yoga' },
    { value: 'pilates', label: 'Pilates' },
    { value: 'zumba', label: 'Zumba' },
    { value: 'cross_circuit', label: 'Cross Circuit' },
    { value: 'aerobics', label: 'Aerobics' },
    { value: 'kickboxing', label: 'Kickboxing' }
  ]

  const theme = useTheme()
  const isLight = theme.palette.mode === 'light'
  const lightPalette = {
    background: '#ffffff',
    surface: '#f7f9fc',
    surfaceAlt: '#eff4fb',
    card: '#ffffff',
    cardMuted: '#f1f5f9',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    heading: '#0f172a',
    subheading: '#1e293b',
    body: '#334155',
    muted: '#64748b',
    icon: '#1d4ed8',
    accent: '#2563eb',
    accentSoft: '#3b82f6',
    success: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626',
    shadowXs: '0 1px 3px rgba(15,23,42,0.06)',
    shadowSm: '0 2px 8px rgba(15,23,42,0.08)',
    shadowMd: '0 12px 32px rgba(15,23,42,0.12)',
    shadowLg: '0 18px 48px rgba(15,23,42,0.18)'
  }
  const darkPalette = {
    background: '#05070a',
    card: '#05070a',
    border: 'rgba(107, 89, 170, 0.4)',
    muted: 'rgba(226, 222, 255, 0.78)',
    shadow: '0 25px 50px rgba(5, 5, 15, 0.65)'
  }

  function getSessionTypeEmoji(type: string): string {
    switch(type) {
      case 'yoga': return '🧘';
      case 'pilates': return '🤸';
      case 'zumba': return '💃';
      case 'cross_circuit': return '🏃';
      case 'aerobics': return '🕺';
      case 'kickboxing': return '🥊';
      default: return '💪';
    }
  }

  function getSessionTypeColor(type: string): string {
    const t = (type || '').toLowerCase();
    switch(t) {
      case 'yoga': return '#6b21a8';
      case 'pilates': return '#f97316';
      case 'zumba': return '#eab308';
      case 'cross_circuit': return '#dc2626';
      case 'aerobics': return '#1d4ed8';
      case 'kickboxing': return '#15803d';
      default: return '#4b5563';
    }
  }

  useEffect(() => {
    loadCurrentUser()
    loadSessions()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadCurrentUser() {
    try {
      const res = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object' && 'role' in userData) {
          setCurrentUser(userData as User)
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load user:', err)
      navigate('/login')
    }
  }

  async function loadSessions() {
    setSessionsLoading(true)
    setSessionsError(null)
    
    try {
      const response = await getAllSessions()
      if (Array.isArray(response)) {
        setSessions(response)
      } else {
        setSessions([])
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setSessionsError(typeof msg === 'string' ? msg : 'Failed to load sessions')
      setSessions([])
    } finally {
      setSessionsLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/login')
  }

  function resetForm() {
    setFormData({
      startDate: '',
      duration: 1,
      sessionType: 'yoga',
      maxParticipants: 20
    })
    setShowCreateForm(false)
    setEditingSession(null)
    setFormError(null)
  }

  function startEdit(session: Session) {
    setEditingSession(session)
    setFormData({
      startDate: new Date(session.startDate).toISOString().slice(0, 16),
      duration: session.duration,
      sessionType: session.sessionType,
      maxParticipants: session.maxParticipants
    })
    setShowCreateForm(true)
  }

  // Helper to check if two time ranges overlap
  function rangesOverlap(startA: number, endA: number, startB: number, endB: number) {
    return startA < endB && startB < endA
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormLoading(true)
    setFormError(null)

    try {
      // Pre-check for overlapping sessions
      const newStart = new Date(formData.startDate).getTime()
      const newEnd = newStart + Math.round(formData.duration * 60 * 60 * 1000)
      const conflict = sessions.some(s => {
        // ignore the session we're editing
        if (editingSession && s._id === editingSession._id) return false
        const sStart = new Date(s.startDate).getTime()
        const sEnd = sStart + Math.round(s.duration * 60 * 60 * 1000)
        return rangesOverlap(newStart, newEnd, sStart, sEnd)
      })
      if (conflict) {
        setFormError('This session conflicts with an existing session. Please choose a different time or duration.')
        setFormLoading(false)
        return
      }
      if (editingSession) {
        // Update existing session (only allowed fields)
        const updateData: UpdateSessionData = {
          startDate: formData.startDate,
          duration: formData.duration
        }
        await updateSession(editingSession._id, updateData)
        alert('Session updated successfully!')
      } else {
        // Create new session
        await createSession(formData)
        alert('Session created successfully!')
      }
      
      resetForm()
      loadSessions()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to ${editingSession ? 'update' : 'create'} session: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(sessionId: string) {
    if (!confirm('Are you sure you want to delete this session? This action cannot be undone.')) {
      return
    }

    try {
      await deleteSession(sessionId)
      alert('Session deleted successfully!')
      loadSessions()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to delete session: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function getSessionTypeLabel(type: string) {
    const sessionType = sessionTypes.find(t => t.value === type)
    return sessionType ? sessionType.label : type
  }

  if (!currentUser) {
    return (
      <PageContainer title="Gym Session Management" breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Sessions' }]}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress />
        </Box>
      </PageContainer>
    )
  }

  return (
    <PageContainer 
      title="Gym Session Management" 
      breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Sessions' }]}
      actions={
        <Button
          variant="contained"
          startIcon={<CalendarMonthIcon />}
          onClick={() => navigate('/events-office/gym-schedule')}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          View Gym Schedule
        </Button>
      }
    >
      <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
        {/* Controls */}
        <Card sx={{ 
          mb: 3, 
          bgcolor: isLight ? lightPalette.card : 'rgba(26,22,41,0.85)', 
          border: isLight ? `1px solid ${lightPalette.border}` : '1px solid #33264d', 
          boxShadow: isLight ? lightPalette.shadowSm : 4 
        }}>
          <CardContent>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setShowCreateForm(true)}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              Create New Session
            </Button>
          </CardContent>
        </Card>

        {/* Create/Edit Form */}
        {showCreateForm && (
          <Card sx={{ 
            mb: 3, 
            bgcolor: isLight ? lightPalette.card : 'rgba(26,22,41,0.85)', 
            border: isLight ? `1px solid ${lightPalette.border}` : '1px solid #33264d', 
            boxShadow: isLight ? lightPalette.shadowSm : 4 
          }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={600} mb={3}>
                {editingSession ? 'Edit Session' : 'Create New Session'}
              </Typography>
              
              <form onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                  {formError && (
                    <Grid item xs={12}>
                      <Alert severity="error" variant="outlined">{formError}</Alert>
                    </Grid>
                  )}
                  
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Date & Time"
                      type="datetime-local"
                      fullWidth
                      required
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Duration (hours)"
                      type="number"
                      fullWidth
                      required
                      inputProps={{ min: 0.5, max: 8, step: 0.5 }}
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: parseFloat(e.target.value) })}
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Session Type"
                      select
                      fullWidth
                      required
                      value={formData.sessionType}
                      onChange={(e) => setFormData({ ...formData, sessionType: e.target.value })}
                    >
                      {sessionTypes.map(type => (
                        <MenuItem key={type.value} value={type.value}>
                          {type.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Max Participants"
                      type="number"
                      fullWidth
                      required
                      inputProps={{ min: 1, max: 100 }}
                      value={formData.maxParticipants}
                      onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <Stack direction="row" spacing={2} justifyContent="flex-end">
                      <Button
                        variant="outlined"
                        onClick={resetForm}
                        sx={{ textTransform: 'none' }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={formLoading}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        {formLoading ? 'Saving...' : editingSession ? 'Update Session' : 'Create Session'}
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Sessions List */}
        <Card sx={{ 
          bgcolor: isLight ? lightPalette.card : 'rgba(26,22,41,0.85)', 
          border: isLight ? `1px solid ${lightPalette.border}` : '1px solid #33264d', 
          boxShadow: isLight ? lightPalette.shadowSm : 4 
        }}>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6" fontWeight={600}>
                All Sessions <Chip label={sessions.length} size="small" color="primary" sx={{ ml: 1 }} />
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {sessions.length} session{sessions.length !== 1 ? 's' : ''} found
              </Typography>
            </Stack>

            {sessionsLoading ? (
              <Box display="flex" flexDirection="column" alignItems="center" py={8}>
                <CircularProgress />
                <Typography variant="body2" color="text.secondary" mt={2}>Loading sessions...</Typography>
              </Box>
            ) : sessionsError ? (
              <Box display="flex" flexDirection="column" alignItems="center" py={8}>
                <Alert severity="error" variant="outlined" sx={{ mb: 2 }}>{sessionsError}</Alert>
                <Button variant="contained" onClick={loadSessions} sx={{ textTransform: 'none' }}>
                  Retry
                </Button>
              </Box>
            ) : sessions.length === 0 ? (
              <Box display="flex" justifyContent="center" py={8}>
                <Typography variant="body2" color="text.secondary">No sessions found. Create your first session!</Typography>
              </Box>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sessions.map((session) => {
                const participantsCount = session.participants.length
                const full = participantsCount >= session.maxParticipants
                const color = getSessionTypeColor(session.sessionType)
                const emoji = getSessionTypeEmoji(session.sessionType)
                return (
                  <div
                    key={session._id}
                    className="relative rounded-xl p-4 flex flex-col justify-between border transition-all"
                    style={{
                      background: isLight ? lightPalette.card : darkPalette.card,
                      borderColor: isLight 
                        ? (full ? lightPalette.danger : lightPalette.border)
                        : (full ? 'rgba(220,38,38,0.4)' : 'rgba(167,139,250,0.35)'),
                      boxShadow: isLight ? lightPalette.shadowMd : '0 6px 24px -8px rgba(0,0,0,0.4)'
                    }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
                          style={{
                            backgroundColor: color,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.35)'
                          }}
                        >
                          {emoji}
                        </div>
                        <div>
                          <h3 style={{ color: isLight ? lightPalette.heading : '#ffffff' }} className="font-semibold text-sm tracking-wide">
                            {getSessionTypeLabel(session.sessionType)}
                          </h3>
                          <p style={{ color: isLight ? lightPalette.muted : '#9ca3af' }} className="text-[11px] font-medium">
                            {participantsCount}/{session.maxParticipants} participants
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[10px] px-2 py-1 rounded-full font-semibold tracking-wide border"
                        style={{
                          backgroundColor: full 
                            ? (isLight ? 'rgba(220,38,38,0.1)' : 'rgba(220,38,38,0.3)')
                            : (isLight ? 'rgba(22,163,74,0.1)' : 'rgba(22,163,74,0.3)'),
                          color: full
                            ? (isLight ? lightPalette.danger : '#fca5a5')
                            : (isLight ? lightPalette.success : '#86efac'),
                          borderColor: full
                            ? (isLight ? lightPalette.danger : 'rgba(185,28,28,0.4)')
                            : (isLight ? lightPalette.success : 'rgba(21,128,61,0.4)')
                        }}
                      >
                        {full ? 'Full' : 'Open'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs" style={{ color: isLight ? lightPalette.body : '#d1d5db' }}>
                      <p><span style={{ color: isLight ? lightPalette.muted : '#9ca3af' }} className="font-medium">Date:</span> {formatDate(session.startDate)}</p>
                      <p><span style={{ color: isLight ? lightPalette.muted : '#9ca3af' }} className="font-medium">Duration:</span> {session.duration} hour{session.duration !== 1 ? 's' : ''}</p>
                      {participantsCount > 0 && (
                        <p className="line-clamp-3"><span style={{ color: isLight ? lightPalette.muted : '#9ca3af' }} className="font-medium">Participants:</span> {session.participants.map(p => `${p.firstName || ''} ${p.lastName || ''}`.trim()).join(', ')}</p>
                      )}
                    </div>

                    <div className="flex gap-2 mt-4">
                      <Tooltip title="Edit session">
                        <button
                          onClick={() => startEdit(session)}
                          className="flex-1 transition-colors px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1"
                          style={{
                            color: isLight ? lightPalette.accent : '#93c5fd',
                            borderColor: isLight ? lightPalette.accent : 'rgba(59,130,246,0.4)',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = isLight ? 'rgba(37,99,235,0.1)' : 'rgba(29,78,216,0.4)'
                            e.currentTarget.style.color = isLight ? lightPalette.accent : '#ffffff'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = isLight ? lightPalette.accent : '#93c5fd'
                          }}
                        >
                          <EditIcon sx={{ fontSize: 14 }} /> Edit
                        </button>
                      </Tooltip>
                      <Tooltip title="Delete session">
                        <button
                          onClick={() => handleDelete(session._id)}
                          className="flex-1 transition-colors px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1"
                          style={{
                            color: isLight ? lightPalette.danger : '#fca5a5',
                            borderColor: isLight ? lightPalette.danger : 'rgba(220,38,38,0.4)',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = isLight ? 'rgba(220,38,38,0.1)' : 'rgba(185,28,28,0.4)'
                            e.currentTarget.style.color = isLight ? lightPalette.danger : '#ffffff'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = isLight ? lightPalette.danger : '#fca5a5'
                          }}
                        >
                          <DeleteIcon sx={{ fontSize: 14 }} /> Delete
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          </CardContent>
        </Card>
      </Box>
    </PageContainer>
  )
}