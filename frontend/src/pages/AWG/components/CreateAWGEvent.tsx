import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Grid,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EventIcon from '@mui/icons-material/Event';
import { createEvent } from '../../../api/events';

interface AWGEventFormData {
  eventName: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  capacity: number;
}

export default function CreateAWGEvent() {
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState<AWGEventFormData>({
    eventName: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    registrationDeadline: '',
    capacity: 50
  });

  const handleOpenDialog = () => {
    setOpenDialog(true);
    setError(null);
    setSuccess(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setFormData({
      eventName: '',
      description: '',
      location: '',
      startTime: '',
      endTime: '',
      registrationDeadline: '',
      capacity: 50
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'capacity' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);

      // Validate required fields
      if (!formData.eventName || !formData.description || !formData.location || 
          !formData.startTime || !formData.endTime || !formData.registrationDeadline) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      if (formData.capacity < 1) {
        setError('Capacity must be at least 1');
        setLoading(false);
        return;
      }

      // Create the event with eventType: 'awg_event'
      await createEvent({
        eventType: 'awg_event',
        eventName: formData.eventName,
        description: formData.description,
        location: formData.location,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
        registrationDeadline: new Date(formData.registrationDeadline).toISOString(),
        capacity: formData.capacity
      });

      setSuccess('Event created successfully! It will be visible once approved by the Events Office.');
      handleCloseDialog();
      
      // Refresh the page after a short delay to show the new event
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error && 'response' in err 
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message
        : 'Failed to create event';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      {/* Success Alert */}
      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Create Event Card */}
      <Card
        sx={{
          borderRadius: 3,
          background: (theme) => alpha(theme.palette.primary.main, 0.05),
          border: '2px dashed',
          borderColor: 'primary.main',
          cursor: 'pointer',
          transition: 'all 0.3s',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: 4,
            background: (theme) => alpha(theme.palette.primary.main, 0.1)
          }
        }}
        onClick={handleOpenDialog}
      >
        <CardContent sx={{ textAlign: 'center', py: 4 }}>
          <EventIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
            Create New Event
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Click to create an event for your AWG
          </Typography>
        </CardContent>
      </Card>

      {/* Create Event Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AddIcon color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Create New AWG Event
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <TextField
              label="Event Name"
              name="eventName"
              value={formData.eventName}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important'
                }
              }}
            />

            <TextField
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              fullWidth
              multiline
              rows={4}
              variant="outlined"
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

            <TextField
              label="Location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important'
                }
              }}
            />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Start Date & Time"
                  name="startTime"
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiInputBase-input': {
                      position: 'relative !important',
                      display: 'block !important'
                    }
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="End Date & Time"
                  name="endTime"
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={handleInputChange}
                  required
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiInputBase-input': {
                      position: 'relative !important',
                      display: 'block !important'
                    }
                  }}
                />
              </Grid>
            </Grid>

            <TextField
              label="Registration Deadline"
              name="registrationDeadline"
              type="datetime-local"
              value={formData.registrationDeadline}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              InputLabelProps={{ shrink: true }}
              helperText="Must be before the event start time"
              sx={{
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important'
                }
              }}
            />

            <TextField
              label="Maximum Capacity"
              name="capacity"
              type="number"
              value={formData.capacity}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              inputProps={{ min: 1 }}
              helperText="Maximum number of participants"
              sx={{
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important'
                }
              }}
            />

            <Alert severity="info">
              Your event will be submitted for approval by the Events Office. Once approved, it will be visible to all users.
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={handleCloseDialog} disabled={loading} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
            sx={{ textTransform: 'none', px: 3 }}
          >
            {loading ? 'Creating...' : 'Create Event'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
