import React, { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid2'
import TextField from '@mui/material/TextField'
import Divider from '@mui/material/Divider'
import InputAdornment from '@mui/material/InputAdornment'
import Box from '@mui/material/Box'
import SearchIcon from '@mui/icons-material/Search'
import Chip from '@mui/material/Chip'
import { alpha } from '@mui/material/styles'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardMedia from '@mui/material/CardMedia'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import PeopleIcon from '@mui/icons-material/People'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import BusinessIcon from '@mui/icons-material/Business'
import AddIcon from '@mui/icons-material/Add'

import {
  getAllConferences,
  createConference,
  updateConference,
  deleteConference,
  type Conference,
  type CreateConferenceData,
  type UpdateConferenceData,
} from '../../api/conferences'
import { getAllUsers, type User } from '../../api/users'
import PageContainer from './components/PageContainer'

// A small in-file manager component that mirrors ManageTrips behavior
type ManageConferencesProps = {
  isOpen: boolean
  onClose: () => void
  selectedConference?: Conference | null
}

function ManageConferences({ isOpen, onClose, selectedConference }: ManageConferencesProps) {
  const [form, setForm] = useState<Partial<CreateConferenceData & UpdateConferenceData>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isOpen) return
    if (selectedConference) {
      setEditingId(selectedConference._id)
      setForm({
        ...selectedConference,
        startTime: selectedConference.startTime,
        endTime: selectedConference.endTime,
        registrationDeadline: selectedConference.registrationDeadline,
      })
    } else {
      setEditingId(null)
      setForm({})
    }
  }, [isOpen, selectedConference])

  useEffect(() => {
    if (!isOpen) return
    let mounted = true
    async function loadUsers() {
      setUsersLoading(true)
      try {
        const res: any = await getAllUsers()
        if (!mounted) return
        if (Array.isArray(res)) setUsers(res as User[])
        else if (res && typeof res === 'object' && 'users' in res) setUsers(Array.isArray(res.users) ? res.users : [])
        else setUsers([])
      } catch (err) {
        setUsers([])
      } finally {
        setUsersLoading(false)
      }
    }
    loadUsers()
    return () => { mounted = false }
  }, [isOpen])

  const toggleAllowed = (id: string) => setForm(prev => {
    const arr = (prev.allowedUserIds as string[]) || []
    return { ...prev, allowedUserIds: arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id] }
  })

  const toggleExcluded = (role: string) => setForm(prev => {
    const arr = (prev.excludedUserTypes as string[]) || []
    return { ...prev, excludedUserTypes: arr.includes(role) ? arr.filter(x => x !== role) : [...arr, role] }
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')
    try {
      const payload: any = {
        eventName: (form.eventName || '').toString(),
        description: (form.description || '').toString(),
        startTime: form.startTime,
        endTime: form.endTime,
        registrationDeadline: form.registrationDeadline,
        fullAgenda: form.fullAgenda,
        websiteLink: form.websiteLink,
        budget: Number(form.budget || 0),
        fundingSource: (form.fundingSource as any) || 'GUC',
        extraResources: form.extraResources,
        excludedUserTypes: form.excludedUserTypes || [],
        allowedUserIds: form.allowedUserIds || [],
        capacity: Number(form.capacity || 0),
      }
      if (editingId) await updateConference(editingId, payload)
      else await createConference(payload)
      setMessage(editingId ? '✅ Conference updated' : '✅ Conference created')
      setTimeout(() => onClose(), 900)
    } catch (err) {
      setMessage(String(err))
    }
  }

  if (!isOpen) return null

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>{editingId ? 'Edit Conference' : 'Create New Conference'}</Typography>
      </Stack>

      <Card sx={{ backdropFilter: 'blur(10px)' }}>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid size={12}>
                <TextField label="Conference Name" fullWidth required value={form.eventName || ''} onChange={e => setForm({ ...form, eventName: e.target.value })} size="small" />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField label="Start Date & Time" type="datetime-local" fullWidth InputLabelProps={{ shrink: true }} value={form.startTime || ''} onChange={e => setForm({ ...form, startTime: e.target.value })} size="small" />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField label="End Date & Time" type="datetime-local" fullWidth InputLabelProps={{ shrink: true }} value={form.endTime || ''} onChange={e => setForm({ ...form, endTime: e.target.value })} size="small" />
              </Grid>

              <Grid size={12}>
                <TextField label="Registration Deadline" type="datetime-local" fullWidth InputLabelProps={{ shrink: true }} value={form.registrationDeadline || ''} onChange={e => setForm({ ...form, registrationDeadline: e.target.value })} size="small" helperText="Must be before event start time" />
              </Grid>

              <Grid size={12}>
                <TextField label="Short Description" fullWidth multiline rows={3} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} size="small" sx={{ '& .MuiInputBase-input': { position: 'relative !important', display: 'block !important' } }} />
              </Grid>

              <Grid size={12}>
                <TextField label="Full Agenda" fullWidth multiline rows={4} value={form.fullAgenda || ''} onChange={e => setForm({ ...form, fullAgenda: e.target.value })} size="small" sx={{ '& .MuiInputBase-input': { position: 'relative !important', display: 'block !important' } }} />
              </Grid>

              <Grid size={12}>
                <TextField label="Conference Website Link" fullWidth value={form.websiteLink || ''} onChange={e => setForm({ ...form, websiteLink: e.target.value })} placeholder="https://example.com" size="small" />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField label="Required Budget" type="number" fullWidth inputProps={{ min: 0, step: 0.01 }} value={form.budget ?? ''} onChange={e => setForm(prev => ({ ...prev, budget: e.target.value === '' ? 0 : parseFloat((e.target as HTMLInputElement).value) }))} size="small" />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField label="Source of Funding" select fullWidth value={form.fundingSource || 'GUC'} onChange={e => setForm({ ...form, fundingSource: e.target.value as any })} size="small" SelectProps={{ native: true }}>
                  <option value="GUC">GUC</option>
                  <option value="external">External</option>
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField label="Capacity (Max Participants)" type="number" fullWidth inputProps={{ min: 1 }} value={form.capacity ?? ''} onChange={e => setForm(prev => ({ ...prev, capacity: e.target.value === '' ? 0 : parseInt((e.target as HTMLInputElement).value, 10) }))} size="small" />
              </Grid>

              <Grid size={12}>
                <TextField label="Extra Required Resources" fullWidth multiline rows={3} value={form.extraResources || ''} onChange={e => setForm({ ...form, extraResources: e.target.value })} size="small" />
              </Grid>

              <Grid size={12}>
                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" color="primary.light" gutterBottom>
                  Exclude User Types
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1.2}>
                  {['student', 'staff', 'professor', 'ta', 'vendor', 'events_office', 'admin'].map(role => (
                    <Chip key={role} label={role} onClick={() => toggleExcluded(role)} color={(form.excludedUserTypes || []).includes(role) ? 'secondary' : 'default'} variant={(form.excludedUserTypes || []).includes(role) ? 'filled' : 'outlined'} sx={{ borderRadius: 2 }} />
                  ))}
                </Stack>
              </Grid>

              <Grid size={12}>
                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" color="primary.light" gutterBottom>
                  Restrict To Specific Users
                </Typography>
                <TextField value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Search users by email or name…" fullWidth variant="outlined" size="small" sx={{ mb: 2 }} InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>) }} />
                <Box sx={{ maxHeight: 200, overflowY: 'auto', border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
                  {usersLoading ? (
                    <Typography color="text.secondary" variant="body2">Loading users...</Typography>
                  ) : (
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {users.filter(u => {
                        const q = userSearch.trim().toLowerCase()
                        if (!q) return true
                        return (u.email || '').toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q)
                      }).map(u => (
                        <Chip key={u._id} label={`${u.email}${u.name ? ` (${u.name})` : ''}`} onClick={() => toggleAllowed(u._id)} color={(form.allowedUserIds || []).includes(u._id) ? 'secondary' : 'default'} variant={(form.allowedUserIds || []).includes(u._id) ? 'filled' : 'outlined'} size="small" sx={{ borderRadius: 2, px: 0.5 }} />
                      ))}
                    </Stack>
                  )}
                </Box>
              </Grid>

              <Grid size={12} display="flex" justifyContent="flex-end" gap={2} sx={{ mt: 1.5 }}>
                <Button type="button" variant="outlined" onClick={() => { setForm({}); setEditingId(null); }}>
                  Reset
                </Button>
                <Button type="submit" variant="contained" color="primary" sx={{ px: 5, py: 1.3, textTransform: 'none', fontWeight: 600, boxShadow: 4 }}>
                  {editingId ? 'Update Conference' : 'Create Conference'}
                </Button>
              </Grid>
            </Grid>
          </form>
          {message && <Typography variant="body2" sx={{ mt: 1 }}>{message}</Typography>}
        </CardContent>
      </Card>
    </Box>
  )
}

export default function MyConferences() {
  const [conferences, setConferences] = useState<Conference[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showManageConferences, setShowManageConferences] = useState(false)
  const [selectedConference, setSelectedConference] = useState<Conference | null>(null)

  const initialForm: CreateConferenceData = {
    eventName: '',
    startTime: '',
    endTime: '',
    registrationDeadline: '',
    description: '',
    fullAgenda: '',
    websiteLink: '',
    budget: 0,
    fundingSource: 'GUC',
    capacity: 0,
    extraResources: '',
    excludedUserTypes: [],
    allowedUserIds: [],
  }

  const [formData, setFormData] = useState<CreateConferenceData>(initialForm)
  const [userSearch, setUserSearch] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(false)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setLoading(true)
    try {
      const confs = await getAllConferences()
      setConferences(confs)
    } catch (err) {
      setError(String(err))
    } finally {
      setLoading(false)
    }

    setUsersLoading(true)
    try {
      const u = (await getAllUsers()) as User[]
      setUsers(u)
    } catch (_) {
    } finally {
      setUsersLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target as any
    setFormData(prev => ({ ...prev, [name]: value } as any))
  }

  const toggleAllowedUser = (userId: string) => setFormData(prev => {
    const ids = new Set(prev.allowedUserIds || [])
    if (ids.has(userId)) ids.delete(userId)
    else ids.add(userId)
    return { ...prev, allowedUserIds: Array.from(ids) }
  })

  const toggleExcludedRole = (role: string) => setFormData(prev => {
    const setRoles = new Set(prev.excludedUserTypes || [])
    if (setRoles.has(role)) setRoles.delete(role)
    else setRoles.add(role)
    return { ...prev, excludedUserTypes: Array.from(setRoles) }
  })

  const resetForm = () => setFormData(initialForm)

  const handleDeleteConference = async (id: string) => {
    try {
      await deleteConference(id)
      setConferences(prev => prev.filter(c => c._id !== id))
    } catch (err) {
      setError(String(err))
    }
  }

  const formatDateTime = (s?: string) => (s ? new Date(s).toLocaleString() : '')

  const openEditModal = (conference: Conference) => {
    setSelectedConference(conference)
    setShowManageConferences(true)
  }

  return (
    <PageContainer
      title="Conferences Management"
      actions={
        showManageConferences ? (
          <Button variant="contained" onClick={() => { setShowManageConferences(false); setSelectedConference(null); loadData(); }} sx={{ background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`, boxShadow: 'none', '&:hover': { boxShadow: (theme) => `0 4px 16px ${theme.palette.primary.main}50` } }}>
            Back to Conferences
          </Button>
        ) : (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setSelectedConference(null); setShowManageConferences(true); }} sx={{ background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`, boxShadow: 'none', '&:hover': { boxShadow: (theme) => `0 4px 16px ${theme.palette.primary.main}50` } }}>
            Create Conference
          </Button>
        )
      }
    >

      {showManageConferences ? (
        <ManageConferences isOpen={showManageConferences} onClose={() => { setShowManageConferences(false); setSelectedConference(null); loadData(); }} selectedConference={selectedConference} />
      ) : (
        <>
          {loading && <div className="text-center text-gray-300 py-12">Loading conferences...</div>}
          {error && <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-300 px-4 py-3 rounded-lg mb-4">{error}</div>}

          {!loading && !error && conferences.length === 0 && (
            <div className="text-center text-gray-400 py-12">
              <p className="text-xl mb-4">You haven't created any conferences yet</p>
              <p>Create your first conference to get started!</p>
            </div>
          )}

          {!loading && conferences.length > 0 && (
            <Grid container spacing={3}>
              {conferences.map(conference => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={conference._id}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, border: theme => `1px solid ${theme.palette.divider}`, transition: 'all 120ms ease-in-out', '&:hover': { boxShadow: theme => theme.palette.mode === 'light' ? '0 4px 12px rgba(0,0,0,0.08)' : '0 4px 12px rgba(255,255,255,0.08)', transform: 'translateY(-2px)', borderColor: theme => theme.palette.mode === 'light' ? alpha(theme.palette.primary.main, 0.4) : alpha(theme.palette.primary.light, 0.4), bgcolor: theme => theme.palette.mode === 'light' ? alpha(theme.palette.primary.main, 0.18) : alpha(theme.palette.primary.main, 0.32) }, '&:focus-within': { borderColor: theme => theme.palette.primary.main, boxShadow: theme => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.24)}` } }}>
                    <CardMedia component="div" sx={{ height: 170, position: 'relative', overflow: 'hidden', borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundImage: `url(https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80)`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                    <CardContent sx={{ flexGrow: 1, width: '100%', display: 'flex', flexDirection: 'column', gap: 1.25, p: 2.5 }}>
                      <Chip label={'CONFERENCE'} size="small" sx={{ fontWeight: 600, letterSpacing: 0.5, bgcolor: theme => theme.palette.mode === 'light' ? alpha(theme.palette.primary.main, 0.12) : alpha(theme.palette.primary.light, 0.35), color: theme => theme.palette.mode === 'light' ? theme.palette.primary.main : theme.palette.primary.contrastText, border: theme => `1px solid ${alpha(theme.palette.primary.main, 0.25)}`, alignSelf: 'flex-start' }} />
                      <Typography variant="h6" sx={{ fontWeight: 600 }} noWrap title={conference.eventName}>{conference.eventName}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center"><CalendarMonthRoundedIcon fontSize="small" color="action" /><Typography variant="body2" color="text.secondary">{formatDateTime(conference.startTime)} - {formatDateTime(conference.endTime)}</Typography></Stack>
                      <Stack direction="row" spacing={1} alignItems="center"><PeopleIcon fontSize="small" color="action" /><Typography variant="body2" color="text.secondary">{conference.participants?.length || 0}/{conference.capacity} participants</Typography></Stack>
                      <Stack direction="row" spacing={1} alignItems="center"><AttachMoneyIcon fontSize="small" color="action" /><Typography variant="body2" color="text.secondary">Budget: ${conference.budget.toLocaleString()}</Typography></Stack>
                      <Stack direction="row" spacing={1} alignItems="center"><BusinessIcon fontSize="small" color="action" /><Typography variant="body2" color="text.secondary">Funding: {conference.fundingSource}</Typography></Stack>
                      <Typography variant="body2" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} color="text.secondary">{conference.description}</Typography>

                      <CardContent sx={{ p: 0 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                          <Button variant="contained" color="primary" size="small" onClick={() => openEditModal(conference)} sx={{ flex: 1, bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' } }}>Edit</Button>
                          <Button variant="contained" color="error" size="small" onClick={() => handleDeleteConference(conference._id)} sx={{ flex: 1, bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}>Delete</Button>
                        </Stack>
                      </CardContent>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

    </PageContainer>
  )
}
