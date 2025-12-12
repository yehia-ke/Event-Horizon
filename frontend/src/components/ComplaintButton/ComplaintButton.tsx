import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Alert,
  CircularProgress
} from '@mui/material';
import FlagIcon from '@mui/icons-material/Flag';
import { submitEventComplaint } from '../../api/complaints';

interface ComplaintButtonProps {
  eventId: string;
  eventName: string;
  onComplaintSubmitted?: () => void;
}

export default function ComplaintButton({ 
  eventId, 
  eventName,
  onComplaintSubmitted 
}: ComplaintButtonProps) {
  const [open, setOpen] = useState(false);
  const [complaintText, setComplaintText] = useState('');
  const [category, setCategory] = useState<string>('other');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const categories = [
    { value: 'logistics', label: 'Logistics (Time, Location, etc.)' },
    { value: 'content', label: 'Event Content' },
    { value: 'behavior', label: 'Behavior Issues' },
    { value: 'safety', label: 'Safety Concerns' },
    { value: 'accessibility', label: 'Accessibility' },
    { value: 'other', label: 'Other' }
  ];

  const handleOpen = () => {
    setOpen(true);
    setError(null);
    setSuccess(false);
  };

  const handleClose = () => {
    if (!loading) {
      setOpen(false);
      setComplaintText('');
      setCategory('other');
      setError(null);
      setSuccess(false);
    }
  };

  const handleSubmit = async () => {
    if (complaintText.trim().length < 10) {
      setError('Complaint must be at least 10 characters long');
      return;
    }

    if (complaintText.length > 1000) {
      setError('Complaint must not exceed 1000 characters');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await submitEventComplaint(eventId, {
        complaintText: complaintText.trim(),
        category: category as any
      });

      setSuccess(true);
      setTimeout(() => {
        handleClose();
        onComplaintSubmitted?.();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        startIcon={<FlagIcon />}
        onClick={handleOpen}
        size="small"
      >
        Report Issue
      </Button>

      <Dialog 
        open={open} 
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Report Issue with {eventName}</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Complaint submitted successfully! Events Office will review it.
            </Alert>
          )}

          <TextField
            select
            fullWidth
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            margin="normal"
            disabled={loading || success}
          >
            {categories.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            multiline
            rows={4}
            label="Describe the issue"
            value={complaintText}
            onChange={(e) => setComplaintText(e.target.value)}
            placeholder="Please provide details about your complaint..."
            margin="normal"
            disabled={loading || success}
            helperText={`${complaintText.length}/1000 characters (minimum 10)`}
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
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            color="error"
            disabled={loading || success || complaintText.trim().length < 10}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
