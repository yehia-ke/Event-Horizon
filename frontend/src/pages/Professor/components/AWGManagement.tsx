import * as React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
  Stack,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  createAWGRequest,
  getMyAWGRequests,
  deleteAWGRequest,
  type AWGRequest,
} from '../../../api/awg';

interface AWGRegistrationFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function AWGRegistrationForm({ open, onClose, onSuccess }: AWGRegistrationFormProps) {
  const [formData, setFormData] = React.useState({
    awgName: '',
    visionMission: '',
    awgEmail: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setSubmitError(null);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.awgName.trim()) {
      newErrors.awgName = 'AWG name is required';
    }

    if (!formData.awgEmail.trim()) {
      newErrors.awgEmail = 'AWG email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.awgEmail)) {
      newErrors.awgEmail = 'Invalid email format';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await createAWGRequest({
        awgName: formData.awgName,
        visionMission: formData.visionMission,
        awgEmail: formData.awgEmail,
        password: formData.password,
      });

      setFormData({
        awgName: '',
        visionMission: '',
        awgEmail: '',
        password: '',
        confirmPassword: '',
      });
      onSuccess();
      onClose();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to submit AWG request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Register New AWG
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Create a new Active Working Group under your academic supervision
        </Typography>
      </DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2.5}>
            {submitError && (
              <Alert severity="error" sx={{ borderRadius: 2 }}>
                {submitError}
              </Alert>
            )}

            <TextField
              label="AWG Name"
              value={formData.awgName}
              onChange={handleChange('awgName')}
              error={!!errors.awgName}
              helperText={errors.awgName}
              required
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />

            <TextField
              label="Vision & Mission (Optional)"
              value={formData.visionMission}
              onChange={handleChange('visionMission')}
              multiline
              rows={3}
              fullWidth
              placeholder="Describe the AWG's goals and purpose..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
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

            <TextField
              label="AWG Email"
              type="email"
              value={formData.awgEmail}
              onChange={handleChange('awgEmail')}
              error={!!errors.awgEmail}
              helperText={errors.awgEmail || 'This will be the AWG login email'}
              required
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />

            <TextField
              label="Password"
              type="password"
              value={formData.password}
              onChange={handleChange('password')}
              error={!!errors.password}
              helperText={errors.password || 'Minimum 6 characters'}
              required
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />

            <TextField
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword}
              required
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
          <Button
            onClick={onClose}
            disabled={submitting}
            sx={{ borderRadius: 2, textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            sx={{ borderRadius: 2, textTransform: 'none', minWidth: 120 }}
          >
            {submitting ? <CircularProgress size={24} /> : 'Submit Request'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function AWGManagement() {
  const [requests, setRequests] = React.useState<AWGRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const fetchRequests = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { requests: fetchedRequests } = await getMyAWGRequests();
      setRequests(fetchedRequests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch AWG requests');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this AWG request?')) return;

    try {
      await deleteAWGRequest(id);
      setSuccessMessage('AWG request deleted successfully');
      fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete AWG request');
    }
  };

  const getStatusColor = (status: AWGRequest['status']) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'accepted':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'default';
    }
  };

  // Check if professor already has an accepted AWG
  const hasAcceptedAWG = requests.some((r) => r.status === 'accepted');
  // Check if professor has a pending request
  const hasPendingRequest = requests.some((r) => r.status === 'pending');

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>
            AWG Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Register and manage Active Working Groups under your supervision
          </Typography>
        </Box>
        {!hasAcceptedAWG && !hasPendingRequest && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              px: 3,
            }}
          >
            Register New AWG
          </Button>
        )}
      </Box>

      {hasAcceptedAWG && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
          You already have an accepted AWG. Professors can only advise one Active Working Group.
        </Alert>
      )}

      {!hasAcceptedAWG && hasPendingRequest && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
          You have a pending AWG registration request. Please wait for approval before creating another.
        </Alert>
      )}

      {successMessage && (
        <Alert
          severity="success"
          sx={{ mb: 2, borderRadius: 2 }}
          onClose={() => setSuccessMessage(null)}
        >
          {successMessage}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : requests.length === 0 ? (
        <Card
          sx={{
            borderRadius: 3,
            border: (theme) => `1px dashed ${theme.palette.divider}`,
            bgcolor: 'background.paper',
          }}
        >
          <CardContent sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No AWG Registrations Yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Click "Register New AWG" to create your first Active Working Group
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {requests.map((request) => (
            <Card
              key={request._id}
              sx={{
                borderRadius: 3,
                border: (theme) => `1px solid ${theme.palette.divider}`,
                transition: 'all 0.2s ease',
                '&:hover': {
                  boxShadow: (theme) => theme.shadows[4],
                },
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 2,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {request.awgName}
                      </Typography>
                      <Chip
                        label={request.status.toUpperCase()}
                        color={getStatusColor(request.status)}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </Box>

                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Email:</strong> {request.awgEmail}
                      </Typography>

                      {request.visionMission && (
                        <Box
                          sx={{
                            mt: 1.5,
                            p: 2,
                            borderRadius: 2,
                            bgcolor: (theme) =>
                              theme.palette.mode === 'dark'
                                ? 'rgba(255, 255, 255, 0.05)'
                                : 'rgba(0, 0, 0, 0.02)',
                          }}
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ fontWeight: 600, textTransform: 'uppercase', mb: 0.5, display: 'block' }}
                          >
                            Vision & Mission
                          </Typography>
                          <Typography variant="body2">{request.visionMission}</Typography>
                        </Box>
                      )}

                      {request.status === 'rejected' && request.rejectionReason && (
                        <Alert severity="error" sx={{ mt: 1.5, borderRadius: 2 }}>
                          <Typography variant="body2">
                            <strong>Rejection Reason:</strong> {request.rejectionReason}
                          </Typography>
                        </Alert>
                      )}

                      {request.status === 'accepted' && (
                        <Alert severity="success" sx={{ mt: 1.5, borderRadius: 2 }}>
                          <Typography variant="body2">
                            AWG account created successfully. The AWG can now log in with their credentials.
                          </Typography>
                        </Alert>
                      )}

                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                        Submitted on {new Date(request.createdAt).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </Typography>
                    </Stack>
                  </Box>

                  {request.status === 'pending' && (
                    <IconButton
                      onClick={() => handleDelete(request._id)}
                      color="error"
                      size="small"
                      sx={{
                        '&:hover': {
                          bgcolor: (theme) => alpha(theme.palette.error.main, 0.1),
                        },
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <AWGRegistrationForm
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={() => {
          setSuccessMessage('AWG registration request submitted successfully!');
          fetchRequests();
        }}
      />
    </Box>
  );
}
