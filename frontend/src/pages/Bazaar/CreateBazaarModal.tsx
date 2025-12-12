import { useState, useEffect } from 'react'
import { useTheme } from '@mui/material/styles'
import { jwtDecode } from 'jwt-decode'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'

interface TokenPayload {
  id: string
  role: string
  exp: number
}

type Props = {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

export default function CreateBazaarModal({ open, onClose, onSuccess }: Props) {
  const theme = useTheme()
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [registrationDeadline, setRegistrationDeadline] = useState('')
  const [excludedUserTypes, setExcludedUserTypes] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showSnack, setShowSnack] = useState(false)

  useEffect(() => {
    if (!open) return
    const token = localStorage.getItem('token')
    if (!token) {
      setError('You must be logged in.')
      setShowSnack(true)
      return
    }
    try {
      const decoded = jwtDecode<TokenPayload>(token)
      if (decoded.role !== 'events_office') {
        setError('🚫 You are not authorized to access this feature.')
        setShowSnack(true)
      }
    } catch (err) {
      console.error('Token decoding failed:', err)
      setError('Authentication failed. Please log in again.')
      setShowSnack(true)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const token = localStorage.getItem('token')
    if (!token) {
      setError('You must be logged in.')
      setShowSnack(true)
      return
    }

    try {
      const decoded = jwtDecode<TokenPayload>(token)
      const response = await fetch('http://localhost:4000/api/bazaars', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          startDate,
          endDate,
          location,
          description,
          registrationDeadline,
          ownerId: decoded.id,
          excludedUserTypes,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Error creating bazaar')
      }

      setSuccess('Bazaar created successfully')
      setShowSnack(true)
      onSuccess?.()
      onClose()
    } catch (err: unknown) {
      console.error(err)
      setError('Error creating bazaar. Please try again.')
      setShowSnack(true)
    }
  }

  const pageBg = theme.palette.mode === 'dark' ? '#05070a' : '#ffffff'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth='lg'
      fullWidth
      scroll='body'
      sx={{
        '& .MuiDialog-container': {
          alignItems: 'center',
          justifyContent: 'center',
        },
      }}
      PaperProps={{
        sx: {
          bgcolor: pageBg,
          borderRadius: 2,
          width: '100%',
          maxWidth: '960px',
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, bgcolor: pageBg }}>
        <Typography variant='h5' sx={{ fontWeight: 600, mb: 1 }}>
          Create Bazaar
        </Typography>
        <Chip label='BAZAAR' size='small' sx={{ bgcolor: pageBg }} />
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0, bgcolor: pageBg, overflow: 'hidden',
        '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
        <Box sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label='Bazaar Name'
                  fullWidth
                  required
                  value={name}
                  variant='outlined'
                  size='small'
                  onChange={(e) => setName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label='Location'
                  fullWidth
                  required
                  value={location}
                  variant='outlined'
                  size='small'
                  onChange={(e) => setLocation(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label='Start Date & Time'
                  type='datetime-local'
                  fullWidth
                  required
                  value={startDate}
                  InputLabelProps={{ shrink: true }}
                  size='small'
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label='End Date & Time'
                  type='datetime-local'
                  fullWidth
                  required
                  value={endDate}
                  InputLabelProps={{ shrink: true }}
                  size='small'
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  label='Registration Deadline'
                  type='datetime-local'
                  fullWidth
                  required
                  value={registrationDeadline}
                  InputLabelProps={{ shrink: true }}
                  size='small'
                  onChange={(e) => setRegistrationDeadline(e.target.value)}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label='Description'
                  fullWidth
                  required
                  multiline
                  maxRows={8}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder='Describe purpose, target audience, and special notes'
                  size='small'
                  sx={{
                    '& .MuiInputBase-root': {
                      minHeight: '150px',
                      alignItems: 'flex-start'
                    },
                    '& .MuiInputBase-input': {
                      position: 'relative !important',
                      display: 'block !important',
                      minHeight: '130px'
                    }
                  }}
                />
              </Grid>

              <Grid size={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant='subtitle2' color='primary.light' gutterBottom>
                  Exclude User Types
                </Typography>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 1.5 }}>
                  Selected roles will not see this bazaar
                </Typography>
                <Stack direction='row' flexWrap='wrap' gap={1.2}>
                  {['student','staff','professor','ta','vendor','events_office','admin'].map(role => {
                    const selected = excludedUserTypes.includes(role)
                    return (
                      <Chip
                        key={role}
                        label={role}
                        color={selected ? 'secondary' : 'default'}
                        variant={selected ? 'filled' : 'outlined'}
                        onClick={() => {
                          setExcludedUserTypes(prev => prev.includes(role) ? prev.filter(r=>r!==role) : [...prev, role])
                        }}
                        sx={{ borderRadius: 2 }}
                      />
                    )
                  })}
                </Stack>
              </Grid>

              {error && (
                <Grid size={12}>
                  <Alert severity='error' variant='outlined' sx={{ mt: 1 }}>{error}</Alert>
                </Grid>
              )}
              {success && (
                <Grid size={12}>
                  <Alert severity='success' variant='outlined' sx={{ mt: 1 }}>{success}</Alert>
                </Grid>
              )}
            </Grid>
          </form>
        </Box>
      </DialogContent>
      <DialogActions sx={{ bgcolor: pageBg }}>
        <Button onClick={onClose} color='inherit'>Cancel</Button>
        <Button onClick={(e) => { e.preventDefault(); const form = document.querySelector('form'); form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })) }} variant='contained' color='primary'>Create Bazaar</Button>
      </DialogActions>
      <Snackbar
        open={showSnack}
        autoHideDuration={3000}
        onClose={() => setShowSnack(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        message={success ? success : error}
      />
    </Dialog>
  )
}
