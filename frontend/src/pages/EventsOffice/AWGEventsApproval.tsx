import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Button,
  Grid,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Divider,
  Stack
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import EventIcon from '@mui/icons-material/Event';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { getAllEvents, approveWorkshop, rejectWorkshop } from '../../api/events';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function AWGEventsApproval() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await getAllEvents();
      console.log('[AWGEventsApproval] Total events fetched:', response.length);
      console.log('[AWGEventsApproval] All events:', response.map((e: any) => ({ 
        name: e.eventName, 
        type: e.eventType, 
        status: e.status 
      })));
      // Filter only AWG events
      const awgEvents = response.filter((event: any) => event.eventType === 'awg_event');
      console.log('[AWGEventsApproval] AWG events after filter:', awgEvents.length);
      console.log('[AWGEventsApproval] AWG events:', awgEvents.map((e: any) => ({ 
        name: e.eventName, 
        status: e.status 
      })));
      setEvents(awgEvents);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error && 'response' in err 
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message
        : 'Failed to fetch AWG events';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleApprove = async (eventId: string) => {
    try {
      await approveWorkshop(eventId);
      setSuccess('AWG event approved successfully!');
      fetchEvents();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error && 'response' in err 
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message
        : 'Failed to approve event';
      setError(errorMessage);
    }
  };

  const handleOpenRejectDialog = (event: any) => {
    setSelectedEvent(event);
    setRejectDialogOpen(true);
    setRejectionReason('');
  };

  const handleCloseRejectDialog = () => {
    setRejectDialogOpen(false);
    setSelectedEvent(null);
    setRejectionReason('');
  };

  const handleReject = async () => {
    if (!selectedEvent) return;

    try {
      await rejectWorkshop(selectedEvent._id, rejectionReason);
      setSuccess('AWG event rejected');
      handleCloseRejectDialog();
      fetchEvents();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error && 'response' in err 
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message
        : 'Failed to reject event';
      setError(errorMessage);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'published':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const pendingEvents = events.filter(e => e.status === 'pending');
  const processedEvents = events.filter(e => e.status !== 'pending');

  const renderEventCard = (event: any, showActions: boolean) => (
    <Grid item xs={12} key={event._id}>
      <Card
        sx={{
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          transition: 'all 0.3s',
          '&:hover': {
            boxShadow: 4
          }
        }}
      >
        <CardContent>
          <Stack spacing={2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  {event.eventName}
                </Typography>
                <Chip
                  label="AWG Event"
                  size="small"
                  color="info"
                  sx={{ mr: 1 }}
                />
                {event.awgName && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Organized by: <strong>{event.awgName}</strong>
                  </Typography>
                )}
              </Box>
              <Chip
                label={event.status}
                color={getStatusColor(event.status)}
                size="small"
                sx={{ textTransform: 'capitalize' }}
              />
            </Box>

            <Divider />

            <Typography variant="body2" color="text.secondary">
              {event.description}
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                  <LocationOnIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2">{event.location}</Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                  <EventIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2">
                    {formatDate(event.startTime)} - {formatDate(event.endTime)}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                  <AccessTimeIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2">
                    Registration Deadline: {formatDate(event.registrationDeadline)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                  <PeopleIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2">
                    Max {event.capacity} participants
                    {event.participants && ` (${event.participants.length} registered)`}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {showActions && event.status === 'pending' && (
              <>
                <Divider />
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<CancelIcon />}
                    onClick={() => handleOpenRejectDialog(event)}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2,
                      '&:hover': {
                        backgroundColor: alpha('#d32f2f', 0.1)
                      }
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => handleApprove(event._id)}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2
                    }}
                  >
                    Approve
                  </Button>
                </Box>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Grid>
  );

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Loading AWG events...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        AWG Events Approval
      </Typography>

      {/* Alerts */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab
            label={`Pending (${pendingEvents.length})`}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          />
          <Tab
            label={`Processed (${processedEvents.length})`}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          />
        </Tabs>
      </Box>

      {/* Pending Events Tab */}
      <TabPanel value={tabValue} index={0}>
        {pendingEvents.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
            <EventIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No pending AWG events
            </Typography>
          </Card>
        ) : (
          <Grid container spacing={2}>
            {pendingEvents.map(event => renderEventCard(event, true))}
          </Grid>
        )}
      </TabPanel>

      {/* Processed Events Tab */}
      <TabPanel value={tabValue} index={1}>
        {processedEvents.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
            <EventIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No processed AWG events
            </Typography>
          </Card>
        ) : (
          <Grid container spacing={2}>
            {processedEvents.map(event => renderEventCard(event, false))}
          </Grid>
        )}
      </TabPanel>

      {/* Reject Dialog */}
      <Dialog
        open={rejectDialogOpen}
        onClose={handleCloseRejectDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle>Reject AWG Event</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Are you sure you want to reject "{selectedEvent?.eventName}"?
          </Typography>
          <TextField
            label="Rejection Reason (optional)"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            multiline
            rows={4}
            fullWidth
            placeholder="Provide a reason for rejection..."
            sx={{
              '& .MuiInputBase-root': {
                minHeight: '180px',
                alignItems: 'flex-start'
              },
              '& .MuiInputBase-input': {
                position: 'relative !important',
                display: 'block !important',
                minHeight: '160px'
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={handleCloseRejectDialog} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={handleReject}
            variant="contained"
            color="error"
            sx={{ textTransform: 'none', px: 3 }}
          >
            Reject Event
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
