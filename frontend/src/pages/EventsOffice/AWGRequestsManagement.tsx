import * as React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Alert,
  CircularProgress,
  Chip,
  Button,
  Stack,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Grid,
  Divider,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EventIcon from '@mui/icons-material/Event';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import {
  getAllAWGRequests,
  updateAWGRequestStatus,
  type AWGRequest,
} from '../../api/awg';
import { getAllEvents, approveWorkshop, rejectWorkshop } from '../../api/events';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`awg-tabpanel-${index}`}
      aria-labelledby={`awg-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

interface RejectDialogProps {
  open: boolean;
  request: AWGRequest | null;
  onClose: () => void;
  onReject: (reason: string) => void;
  submitting: boolean;
}

function RejectDialog({ open, request, onClose, onReject, submitting }: RejectDialogProps) {
  const [reason, setReason] = React.useState('');

  const handleSubmit = () => {
    onReject(reason);
    setReason('');
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Reject AWG Request</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          You are about to reject the AWG registration request for <strong>{request?.awgName}</strong>.
        </Typography>
        <TextField
          label="Rejection Reason (Optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          multiline
          rows={3}
          fullWidth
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
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          color="error"
          variant="contained"
          disabled={submitting}
        >
          {submitting ? <CircularProgress size={24} /> : 'Reject'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AWGRequestsManagement() {
  const [allRequests, setAllRequests] = React.useState<AWGRequest[]>([]);
  const [events, setEvents] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [eventsLoading, setEventsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = React.useState(false);
  const [eventRejectDialogOpen, setEventRejectDialogOpen] = React.useState(false);
  const [selectedRequest, setSelectedRequest] = React.useState<AWGRequest | null>(null);
  const [selectedEvent, setSelectedEvent] = React.useState<any | null>(null);
  const [eventRejectionReason, setEventRejectionReason] = React.useState('');
  const [mainTabValue, setMainTabValue] = React.useState(0);
  const [requestTabValue, setRequestTabValue] = React.useState(0);
  const [eventTabValue, setEventTabValue] = React.useState(0);

  const fetchRequests = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { requests } = await getAllAWGRequests();
      setAllRequests(requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch AWG requests');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchEvents = React.useCallback(async () => {
    setEventsLoading(true);
    try {
      const response = await getAllEvents();
      const awgEvents = response.filter((event: any) => event.eventType === 'awg_event');
      setEvents(awgEvents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch AWG events');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchRequests();
    fetchEvents();
  }, [fetchRequests, fetchEvents]);

  const handleAccept = async (request: AWGRequest) => {
    if (!window.confirm(`Are you sure you want to accept the AWG registration for "${request.awgName}"?`)) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      await updateAWGRequestStatus(request._id, { status: 'accepted' });
      setSuccessMessage(`AWG "${request.awgName}" has been successfully approved and the account has been created.`);
      fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept AWG request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectClick = (request: AWGRequest) => {
    setSelectedRequest(request);
    setRejectDialogOpen(true);
  };

  const handleReject = async (reason: string) => {
    if (!selectedRequest) return;

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      await updateAWGRequestStatus(selectedRequest._id, {
        status: 'rejected',
        rejectionReason: reason,
      });
      setSuccessMessage(`AWG request for "${selectedRequest.awgName}" has been rejected.`);
      setRejectDialogOpen(false);
      setSelectedRequest(null);
      fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject AWG request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveEvent = async (eventId: string) => {
    try {
      setSubmitting(true);
      await approveWorkshop(eventId);
      setSuccessMessage('AWG event approved successfully!');
      fetchEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectEventClick = (event: any) => {
    setSelectedEvent(event);
    setEventRejectDialogOpen(true);
    setEventRejectionReason('');
  };

  const handleRejectEvent = async () => {
    if (!selectedEvent) return;

    try {
      setSubmitting(true);
      await rejectWorkshop(selectedEvent._id, eventRejectionReason);
      setSuccessMessage('AWG event rejected');
      setEventRejectDialogOpen(false);
      setSelectedEvent(null);
      fetchEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject event');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: AWGRequest['status'] | string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'accepted':
      case 'approved':
      case 'published':
        return 'success';
      case 'rejected':
        return 'error';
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

  const pendingRequests = allRequests.filter((r) => r.status === 'pending');
  const processedRequests = allRequests.filter((r) => r.status !== 'pending');
  const pendingEvents = events.filter(e => e.status === 'pending');
  const processedEvents = events.filter(e => e.status !== 'pending');

  const renderEventCard = (event: any, showActions: boolean) => (
    <Grid item xs={12} key={event._id}>
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
        <CardContent>
          <Stack spacing={2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <EventIcon color="primary" />
                <Typography variant="h6">{event.eventName}</Typography>
              </Box>
              <Chip
                label={event.status?.toUpperCase() || 'PENDING'}
                color={getStatusColor(event.status || 'pending')}
                size="small"
              />
            </Box>

            <Typography variant="body2" color="text.secondary">
              {event.description}
            </Typography>

            <Divider />

            <Stack direction="row" spacing={3} flexWrap="wrap">
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <AccessTimeIcon fontSize="small" color="action" />
                <Typography variant="body2">
                  {formatDate(event.startTime)}
                </Typography>
              </Box>
              {event.location && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LocationOnIcon fontSize="small" color="action" />
                  <Typography variant="body2">{event.location}</Typography>
                </Box>
              )}
              {event.capacity && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PeopleIcon fontSize="small" color="action" />
                  <Typography variant="body2">
                    Capacity: {event.capacity}
                  </Typography>
                </Box>
              )}
            </Stack>

            {event.awgName && (
              <Typography variant="body2" color="text.secondary">
                <strong>AWG:</strong> {event.awgName}
              </Typography>
            )}

            {showActions && event.status === 'pending' && (
              <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  color="success"
                  size="small"
                  startIcon={<CheckCircleIcon />}
                  onClick={() => handleApproveEvent(event._id)}
                  disabled={submitting}
                >
                  Approve
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  startIcon={<CancelIcon />}
                  onClick={() => handleRejectEventClick(event)}
                  disabled={submitting}
                >
                  Reject
                </Button>
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Grid>
  );

  const renderRequestCard = (request: AWGRequest, showActions: boolean) => (
    <Card key={request._id}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="h6">{request.awgName}</Typography>
              <Chip
                label={request.status.toUpperCase()}
                color={getStatusColor(request.status)}
                size="small"
              />
            </Box>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              <strong>Email:</strong> {request.awgEmail}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              <strong>Academic Advisor:</strong>{' '}
              {request.academicAdvisor.firstName && request.academicAdvisor.lastName
                ? `${request.academicAdvisor.firstName} ${request.academicAdvisor.lastName}`
                : request.academicAdvisor.email}
            </Typography>
            {request.academicAdvisor.gucId && (
              <Typography variant="body2" color="text.secondary" gutterBottom>
                <strong>Advisor GUC ID:</strong> {request.academicAdvisor.gucId}
              </Typography>
            )}
            {request.visionMission && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                <strong>Vision & Mission:</strong> {request.visionMission}
              </Typography>
            )}
            {request.status === 'rejected' && request.rejectionReason && (
              <Alert severity="error" sx={{ mt: 2 }}>
                <strong>Rejection Reason:</strong> {request.rejectionReason}
              </Alert>
            )}
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              Submitted: {new Date(request.createdAt).toLocaleDateString()} at{' '}
              {new Date(request.createdAt).toLocaleTimeString()}
            </Typography>
            {request.status !== 'pending' && (
              <Typography variant="caption" color="text.secondary" display="block">
                Updated: {new Date(request.updatedAt).toLocaleDateString()} at{' '}
                {new Date(request.updatedAt).toLocaleTimeString()}
              </Typography>
            )}
          </Box>
          {showActions && request.status === 'pending' && (
            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                color="success"
                size="small"
                startIcon={<CheckCircleIcon />}
                onClick={() => handleAccept(request)}
                disabled={submitting}
              >
                Accept
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="small"
                startIcon={<CancelIcon />}
                onClick={() => handleRejectClick(request)}
                disabled={submitting}
              >
                Reject
              </Button>
            </Stack>
          )}
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        AWG Management
      </Typography>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={mainTabValue} onChange={(_e, newValue) => setMainTabValue(newValue)}>
          <Tab label={`Registration Requests (${pendingRequests.length} pending)`} />
          <Tab label={`Event Approvals (${pendingEvents.length} pending)`} />
        </Tabs>
      </Box>

      {/* Registration Requests Tab */}
      <TabPanel value={mainTabValue} index={0}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={requestTabValue} onChange={(_e, newValue) => setRequestTabValue(newValue)}>
            <Tab label={`Pending (${pendingRequests.length})`} />
            <Tab label={`Processed (${processedRequests.length})`} />
          </Tabs>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TabPanel value={requestTabValue} index={0}>
              {pendingRequests.length === 0 ? (
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" align="center">
                      No pending AWG registration requests.
                    </Typography>
                  </CardContent>
                </Card>
              ) : (
                <Stack spacing={2}>
                  {pendingRequests.map((request) => renderRequestCard(request, true))}
                </Stack>
              )}
            </TabPanel>

            <TabPanel value={requestTabValue} index={1}>
              {processedRequests.length === 0 ? (
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" align="center">
                      No processed AWG registration requests yet.
                    </Typography>
                  </CardContent>
                </Card>
              ) : (
                <Stack spacing={2}>
                  {processedRequests.map((request) => renderRequestCard(request, false))}
                </Stack>
              )}
            </TabPanel>
          </>
        )}
      </TabPanel>

      {/* Event Approvals Tab */}
      <TabPanel value={mainTabValue} index={1}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={eventTabValue} onChange={(_e, newValue) => setEventTabValue(newValue)}>
            <Tab label={`Pending (${pendingEvents.length})`} />
            <Tab label={`Processed (${processedEvents.length})`} />
          </Tabs>
        </Box>

        {eventsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TabPanel value={eventTabValue} index={0}>
              {pendingEvents.length === 0 ? (
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" align="center">
                      No pending AWG event approvals.
                    </Typography>
                  </CardContent>
                </Card>
              ) : (
                <Grid container spacing={2}>
                  {pendingEvents.map((event) => renderEventCard(event, true))}
                </Grid>
              )}
            </TabPanel>

            <TabPanel value={eventTabValue} index={1}>
              {processedEvents.length === 0 ? (
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" align="center">
                      No processed AWG events yet.
                    </Typography>
                  </CardContent>
                </Card>
              ) : (
                <Grid container spacing={2}>
                  {processedEvents.map((event) => renderEventCard(event, false))}
                </Grid>
              )}
            </TabPanel>
          </>
        )}
      </TabPanel>

      <RejectDialog
        open={rejectDialogOpen}
        request={selectedRequest}
        onClose={() => {
          setRejectDialogOpen(false);
          setSelectedRequest(null);
        }}
        onReject={handleReject}
        submitting={submitting}
      />

      {/* Event Rejection Dialog */}
      <Dialog open={eventRejectDialogOpen} onClose={() => setEventRejectDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject AWG Event</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            You are about to reject the AWG event <strong>{selectedEvent?.eventName}</strong>.
          </Typography>
          <TextField
            label="Rejection Reason (Optional)"
            value={eventRejectionReason}
            onChange={(e) => setEventRejectionReason(e.target.value)}
            multiline
            rows={3}
            fullWidth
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEventRejectDialogOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleRejectEvent}
            color="error"
            variant="contained"
            disabled={submitting}
          >
            {submitting ? <CircularProgress size={24} /> : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
