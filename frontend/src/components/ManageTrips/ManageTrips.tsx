import React, { useEffect, useState } from 'react';
import { updateTrip, createEvent } from '../../api/events';
import type { Trip } from '../../api/events';
import { getAllUsers, type User } from '../../api/users';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid2';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';

type ManageTripsProps = {
  isOpen: boolean
  onClose: () => void
  selectedTrip?: Trip | null
}

export function ManageTrips({ isOpen, onClose, selectedTrip }: ManageTripsProps) {
  const [formData, setFormData] = useState<Partial<Trip>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  useEffect(() => {
    if (!isOpen) return
    // helper to format ISO date/Date into `yyyy-MM-ddTHH:mm` for <input type="datetime-local">
    const fmt = (d?: string | Date | null) => {
      if (!d) return undefined
      const date = typeof d === 'string' ? new Date(d) : d
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) return undefined
      const pad = (n: number) => n.toString().padStart(2, '0')
      const yyyy = date.getFullYear()
      const mm = pad(date.getMonth() + 1)
      const dd = pad(date.getDate())
      const hh = pad(date.getHours())
      const min = pad(date.getMinutes())
      return `${yyyy}-${mm}-${dd}T${hh}:${min}`
    }

    // If parent provided a selectedTrip, fill the form for editing (format dates for inputs)
    if (selectedTrip) {
      setEditingId(selectedTrip._id)
      setFormData({
        ...selectedTrip,
        startTime: fmt(selectedTrip.startTime),
        endTime: fmt(selectedTrip.endTime),
        registrationDeadline: fmt(selectedTrip.registrationDeadline)
      })
    } else {
      setEditingId(null)
      setFormData({})
    }
  }, [isOpen, selectedTrip])

  function toggleExcludedRole(role: string) {
    setFormData(prev => {
      const arr = (prev.excludedUserTypes as string[]) || []
      const exists = arr.includes(role)
      return { ...prev, excludedUserTypes: exists ? arr.filter(r => r !== role) : [...arr, role] }
    })
  }

  function toggleAllowedUser(userId: string) {
    setFormData(prev => {
      const arr = (prev.allowedUserIds as string[]) || []
      const exists = arr.includes(userId)
      return { ...prev, allowedUserIds: exists ? arr.filter(id => id !== userId) : [...arr, userId] }
    })
  }

  useEffect(() => {
    if (!isOpen) return
    // Fetch users for the selector
    let mounted = true;
    async function loadUsers() {
      setUsersLoading(true);
      try {
        const res: any = await getAllUsers();
        if (!mounted) return;
        if (res && typeof res === 'object' && 'users' in res) {
          setUsers(Array.isArray(res.users) ? res.users : []);
        } else {
          setUsers([]);
        }
      } catch (err) {
        console.error('Failed to load users for allowedUserIds selector', err);
        setUsers([]);
      } finally {
        setUsersLoading(false);
      }
    }
    loadUsers();
    return () => { mounted = false }
  }, [isOpen]);




  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Clear previous messages
    setMessage('');
    setErrors({});
    
    // client-side validation
    const validationErrors: Record<string, string> = {};
    const name = (formData.eventName || '').toString().trim();
    const location = (formData.location || '').toString().trim();
    const description = (formData.description || '').toString().trim();
    const price = formData.price !== undefined && formData.price !== null && formData.price !== '' 
      ? Number(formData.price) 
      : 0; // Default to 0 (free) if not provided
    const capacity = Number(formData.capacity ?? NaN);
    const start = formData.startTime ? new Date(formData.startTime) : null;
    const end = formData.endTime ? new Date(formData.endTime) : null;
    const deadline = formData.registrationDeadline ? new Date(formData.registrationDeadline) : null;

    if (!name) validationErrors.eventName = 'Event name is required';
    if (!location) validationErrors.location = 'Location is required';
    if (!description) validationErrors.description = 'Description is required';
    if (!formData.startTime) validationErrors.startTime = 'Start time is required';
    if (!formData.endTime) validationErrors.endTime = 'End time is required';
    if (!formData.registrationDeadline) validationErrors.registrationDeadline = 'Registration deadline is required';
    // Price is optional - can be 0 for free trips
    if (Number.isNaN(price)) validationErrors.price = 'Price must be a valid number';
    else if (price < 0) validationErrors.price = 'Price cannot be negative';
    else if (price > 999999.99) validationErrors.price = 'Price cannot exceed $999,999.99';
    if (Number.isNaN(capacity)) validationErrors.capacity = 'Capacity is required and must be a number';
    else if (!Number.isInteger(capacity) || capacity <= 0) validationErrors.capacity = 'Capacity must be a positive integer';
    if (start && end && start >= end) validationErrors.endTime = 'End time must be after start time';
    if (deadline && start && deadline >= start) validationErrors.registrationDeadline = 'Registration deadline must be before start time';

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setMessage('❌ Please fix the highlighted fields');
      return;
    }

    try {
      // Prepare payload with proper type conversion and defaults
      const payload: any = {
        eventName: name,
        location,
        description,
        startTime: formData.startTime,
        endTime: formData.endTime,
        registrationDeadline: formData.registrationDeadline,
        price,
        capacity,
        eventType: 'trip',
        excludedUserTypes: formData.excludedUserTypes || [],
        allowedUserIds: formData.allowedUserIds || []
      };

      console.log('ManageTrips - Submitting payload:', payload);

      if (editingId) {
        await updateTrip(editingId, payload);
        setMessage("✅ Trip updated successfully");
      } else {
        const result = await createEvent(payload);
        console.log('ManageTrips - createEvent result:', result);
        setMessage("✅ Trip created successfully");
      }
      
      // Wait a moment to show success message before closing
      setTimeout(() => {
        setEditingId(null);
        setFormData({});
        setErrors({});
        onClose();
      }, 1000);
    } catch (error: unknown) {
      console.error("Error saving trip:", error);

      let errorMessage = "❌ Failed to save trip"
      if (typeof error === 'object' && error !== null) {
        const err = error as Record<string, unknown>
        const body = err.body as Record<string, unknown> | undefined
        if (body && typeof body.message === 'string') {
          errorMessage = `❌ ${body.message}`
        } else if (typeof err.message === 'string') {
          errorMessage = `❌ ${err.message}`
        }
      } else if (typeof error === 'string') {
        errorMessage = `❌ ${error}`
      }

      setMessage(errorMessage)
    }
  };

  if (!isOpen) return null

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          {editingId ? 'Edit Trip' : 'Create New Trip'}
        </Typography>
      </Stack>

      <Card sx={{ backdropFilter: 'blur(10px)' }}>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid size={12}>
                <TextField
                  label="Event Name"
                  fullWidth
                  required
                  value={formData.eventName || ""}
                  onChange={(e) => { setFormData({ ...formData, eventName: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.eventName; return c; }); }}
                  error={!!errors.eventName}
                  helperText={errors.eventName}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Location"
                  fullWidth
                  required
                  value={formData.location || ""}
                  onChange={(e) => { setFormData({ ...formData, location: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.location; return c; }); }}
                  error={!!errors.location}
                  helperText={errors.location}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Price (USD)"
                  type="number"
                  fullWidth
                  inputProps={{ min: 0, max: 999999.99, step: 0.01 }}
                  value={formData.price ?? ""}
                  onChange={(e) => { setFormData({ ...formData, price: e.target.value === '' ? undefined : Number(e.target.value) }); setErrors(prev => { const c = { ...prev }; delete c.price; return c; }); }}
                  error={!!errors.price}
                  helperText={errors.price}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={12}>
                <TextField
                  label="Description"
                  fullWidth
                  multiline
                  maxRows={8}
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  error={!!errors.description}
                  helperText={errors.description}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label="Start Time"
                  type="datetime-local"
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  value={formData.startTime || ""}
                  onChange={(e) => { setFormData({ ...formData, startTime: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.startTime; delete c.endTime; delete c.registrationDeadline; return c; }); }}
                  error={!!errors.startTime}
                  helperText={errors.startTime}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label="End Time"
                  type="datetime-local"
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  value={formData.endTime || ""}
                  onChange={(e) => { setFormData({ ...formData, endTime: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.endTime; return c; }); }}
                  error={!!errors.endTime}
                  helperText={errors.endTime}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label="Registration Deadline"
                  type="datetime-local"
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  value={formData.registrationDeadline || ""}
                  onChange={(e) => { setFormData({ ...formData, registrationDeadline: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.registrationDeadline; return c; }); }}
                  error={!!errors.registrationDeadline}
                  helperText={errors.registrationDeadline}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Capacity"
                  type="number"
                  fullWidth
                  required
                  inputProps={{ min: 1 }}
                  value={formData.capacity ?? ""}
                  onChange={(e) => { setFormData({ ...formData, capacity: e.target.value === '' ? undefined : Number(e.target.value) }); setErrors(prev => { const c = { ...prev }; delete c.capacity; return c; }); }}
                  error={!!errors.capacity}
                  helperText={errors.capacity}
                  variant="outlined"
                  size="small"
                />
              </Grid>
              
              <Grid size={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" color="primary.light" gutterBottom>
                  Exclude User Types
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Selected roles will not see this trip in the events listings
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1.2}>
                  {['student','staff','professor','ta','vendor','events_office','admin'].map(role => (
                    <Chip
                      key={role}
                      label={role}
                      onClick={() => toggleExcludedRole(role)}
                      color={((formData.excludedUserTypes as string[])||[]).includes(role) ? 'secondary' : 'default'}
                      variant={((formData.excludedUserTypes as string[])||[]).includes(role) ? 'filled' : 'outlined'}
                      sx={{ borderRadius: 2 }}
                    />
                  ))}
                </Stack>
              </Grid>
              
              <Grid size={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" color="primary.light" gutterBottom>
                  Restrict To Specific Users
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  If you select users here, only those users (plus admins/events_office and the owner) will see this trip
                </Typography>
                <TextField
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users by email or name…"
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{ mb: 2 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
                <Box sx={{ maxHeight: 200, overflowY: 'auto', border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
                  {usersLoading ? (
                    <Typography color="text.secondary" variant="body2">Loading users...</Typography>
                  ) : (
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {(users.filter(u => {
                        const q = userSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (u.email || '').toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q);
                      }).slice(0, 100)).map(u => (
                        <Chip
                          key={u._id}
                          label={`${u.email}${u.name ? ` (${u.name})` : ''}`}
                          onClick={() => toggleAllowedUser(u._id)}
                          color={((formData.allowedUserIds as string[])||[]).includes(u._id) ? 'secondary' : 'default'}
                          variant={((formData.allowedUserIds as string[])||[]).includes(u._id) ? 'filled' : 'outlined'}
                          size="small"
                          sx={{ borderRadius: 2, px: 0.5 }}
                        />
                      ))}
                    </Stack>
                  )}
                </Box>
              </Grid>
              {message && (
                <Grid size={12}>
                  <Alert severity={message.includes('✅') ? 'success' : 'error'} variant="outlined" sx={{ mt: 1 }}>
                    {message}
                  </Alert>
                </Grid>
              )}
              
              <Grid size={12} display="flex" justifyContent="flex-end" gap={2} sx={{ mt: 1.5 }}>
                <Button
                  type="button"
                  variant="outlined"
                  onClick={() => { setEditingId(null); setFormData({}); }}
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  sx={{ px: 5, py: 1.3, textTransform: 'none', fontWeight: 600, boxShadow: 4 }}
                >
                  {editingId ? "Update Trip" : "Create Trip"}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
    </Box>
  )
}
