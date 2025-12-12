import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import { submitEventComplaint } from '../../api/complaints';

const ComplaintsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const eventId = searchParams.get('eventId');
  const [complaint, setComplaint] = useState('');
  const [category, setCategory] = useState<'logistics' | 'content' | 'behavior' | 'safety' | 'accessibility' | 'other'>('other');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!eventId) {
      setError('Event ID is missing');
      return;
    }
    if (!complaint.trim()) {
      setError('Please enter a complaint');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await submitEventComplaint(eventId, {
        complaintText: complaint,
        category
      });
      setSuccess(true);
      setComplaint('');
      setTimeout(() => {
        navigate('/events');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ padding: 3, maxWidth: 800, margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>
        File a Complaint
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 3 }}>
        Your feedback helps us improve our events. Please describe your concern below.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Complaint submitted successfully! Redirecting...
        </Alert>
      )}

      <Stack spacing={2}>
        <TextField
          select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value as any)}
          fullWidth
        >
          <MenuItem value="logistics">Logistics</MenuItem>
          <MenuItem value="content">Content</MenuItem>
          <MenuItem value="behavior">Behavior</MenuItem>
          <MenuItem value="safety">Safety</MenuItem>
          <MenuItem value="accessibility">Accessibility</MenuItem>
          <MenuItem value="other">Other</MenuItem>
        </TextField>

        <TextField
          label="Your Complaint"
          multiline
          rows={6}
          fullWidth
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          placeholder="Please provide details about your complaint..."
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

        <Stack direction="row" spacing={2}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={loading || success}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/events')}
            disabled={loading}
          >
            Cancel
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};

export default ComplaintsPage;