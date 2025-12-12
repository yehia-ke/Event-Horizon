import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  TextField,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Stack,
  IconButton
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import RefreshIcon from '@mui/icons-material/Refresh';
import PageContainer from './components/PageContainer';
import {
  getAllComplaints,
  updateComplaintStatus,
  type EventComplaint
} from '../../api/complaints';

export default function EventComplaints() {
  const [complaints, setComplaints] = useState<EventComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'reviewing' | 'resolved' | 'dismissed'>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<EventComplaint | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadComplaints = async () => {
    try {
      setLoading(true);
      setError(null);
      const filterStatus = filter === 'all' ? undefined : filter;
      const result = await getAllComplaints({ status: filterStatus });
      setComplaints(result.complaints);
    } catch (err: any) {
      setError(err.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [filter]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'reviewing': return 'info';
      case 'resolved': return 'success';
      case 'dismissed': return 'default';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      logistics: 'Logistics',
      content: 'Content',
      behavior: 'Behavior',
      safety: 'Safety',
      accessibility: 'Accessibility',
      other: 'Other'
    };
    return labels[category] || category;
  };

  const handleUpdateStatus = async (
    complaintId: string,
    newStatus: string,
    newPriority?: string
  ) => {
    try {
      setUpdatingStatus(true);
      await updateComplaintStatus(complaintId, {
        status: newStatus as any,
        priority: newPriority as any,
        resolutionText: newStatus === 'resolved' ? resolutionText : undefined
      });
      await loadComplaints();
      setSelectedComplaint(null);
      setResolutionText('');
    } catch (err: any) {
      setError(err.message || 'Failed to update complaint');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const pendingCount = complaints.filter(c => c.status === 'pending').length;
  const reviewingCount = complaints.filter(c => c.status === 'reviewing').length;

  return (
    <PageContainer title="Event Complaints">
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <IconButton onClick={loadComplaints} disabled={loading}>
            <RefreshIcon />
          </IconButton>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Stack direction="row" spacing={2} mb={3}>
          <Chip
            label={`All (${complaints.length})`}
            onClick={() => setFilter('all')}
            color={filter === 'all' ? 'primary' : 'default'}
          />
          <Chip
            label={`Pending (${pendingCount})`}
            onClick={() => setFilter('pending')}
            color={filter === 'pending' ? 'warning' : 'default'}
          />
          <Chip
            label={`Reviewing (${reviewingCount})`}
            onClick={() => setFilter('reviewing')}
            color={filter === 'reviewing' ? 'info' : 'default'}
          />
          <Chip
            label="Resolved"
            onClick={() => setFilter('resolved')}
            color={filter === 'resolved' ? 'success' : 'default'}
          />
          <Chip
            label="Dismissed"
            onClick={() => setFilter('dismissed')}
            color={filter === 'dismissed' ? 'default' : 'default'}
          />
        </Stack>
      </Box>

      {loading ? (
        <Typography>Loading complaints...</Typography>
      ) : complaints.length === 0 ? (
        <Alert severity="info">No complaints found</Alert>
      ) : (
        <Grid container spacing={2}>
          {complaints.map((complaint) => (
            <Grid size={{ xs: 12, md: 6 }} key={complaint._id}>
              <Card>
                <CardContent>
                  <Stack spacing={2}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {complaint.event?.eventName || complaint.eventName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {complaint.event?.eventType || complaint.eventType}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1}>
                        <Chip
                          label={complaint.status}
                          color={getStatusColor(complaint.status)}
                          size="small"
                        />
                        <Chip
                          label={complaint.priority}
                          color={getPriorityColor(complaint.priority)}
                          size="small"
                        />
                      </Stack>
                    </Stack>

                    <Box>
                      <Chip 
                        label={getCategoryLabel(complaint.category)} 
                        size="small" 
                        sx={{ mb: 1 }} 
                      />
                      <Typography variant="body2" paragraph>
                        {complaint.complaintText}
                      </Typography>
                    </Box>

                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" color="text.secondary">
                        By: {complaint.user?.firstName && complaint.user?.lastName
                          ? `${complaint.user.firstName} ${complaint.user.lastName}`
                          : complaint.user?.email}
                        <br />
                        {new Date(complaint.createdAt).toLocaleString()}
                      </Typography>

                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => setSelectedComplaint(complaint)}
                      >
                        Manage
                      </Button>
                    </Stack>

                    {complaint.resolution && (
                      <Alert severity="success">
                        <Typography variant="body2">
                          <strong>Resolution:</strong> {complaint.resolution.text}
                        </Typography>
                        <Typography variant="caption">
                          Resolved by {complaint.resolution.resolvedBy?.firstName} {complaint.resolution.resolvedBy?.lastName} on{' '}
                          {new Date(complaint.resolution.resolvedAt).toLocaleString()}
                        </Typography>
                      </Alert>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Manage Complaint Dialog */}
      <Dialog
        open={!!selectedComplaint}
        onClose={() => !updatingStatus && setSelectedComplaint(null)}
        maxWidth="sm"
        fullWidth
      >
        {selectedComplaint && (
          <>
            <DialogTitle>Manage Complaint</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Event: {selectedComplaint.event?.eventName || selectedComplaint.eventName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {selectedComplaint.complaintText}
                  </Typography>
                </Box>

                <TextField
                  select
                  fullWidth
                  label="Status"
                  value={selectedComplaint.status}
                  onChange={(e) =>
                    setSelectedComplaint({ ...selectedComplaint, status: e.target.value as any })
                  }
                  disabled={updatingStatus}
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="reviewing">Reviewing</MenuItem>
                  <MenuItem value="resolved">Resolved</MenuItem>
                  <MenuItem value="dismissed">Dismissed</MenuItem>
                </TextField>

                <TextField
                  select
                  fullWidth
                  label="Priority"
                  value={selectedComplaint.priority}
                  onChange={(e) =>
                    setSelectedComplaint({ ...selectedComplaint, priority: e.target.value as any })
                  }
                  disabled={updatingStatus}
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                </TextField>

                {selectedComplaint.status === 'resolved' && (
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Resolution Notes"
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Describe how this issue was resolved..."
                    disabled={updatingStatus}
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
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedComplaint(null)} disabled={updatingStatus}>
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={() =>
                  handleUpdateStatus(
                    selectedComplaint._id,
                    selectedComplaint.status,
                    selectedComplaint.priority
                  )
                }
                disabled={updatingStatus}
              >
                {updatingStatus ? 'Updating...' : 'Update'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </PageContainer>
  );
}
