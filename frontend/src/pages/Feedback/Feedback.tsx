import * as React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Rating from '@mui/material/Rating';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useTheme, alpha } from '@mui/material/styles';
import { useColorScheme } from '@mui/material/styles';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import SendIcon from '@mui/icons-material/Send';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';

type FeedbackCategory = 'bug' | 'feature' | 'improvement' | 'other';

export default function Feedback() {
  const theme = useTheme();
  const { mode, setMode } = useColorScheme();
  const [category, setCategory] = React.useState<FeedbackCategory>('improvement');
  const [rating, setRating] = React.useState<number | null>(4);
  const [subject, setSubject] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [showSuccess, setShowSuccess] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const toggleTheme = () => {
    setMode(mode === 'dark' ? 'light' : 'dark');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Reset form
    setCategory('improvement');
    setRating(4);
    setSubject('');
    setMessage('');
    setIsSubmitting(false);
    setShowSuccess(true);
  };

  const handleCloseSuccess = () => {
    setShowSuccess(false);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: theme.palette.mode === 'dark' ? '#05070a' : '#ffffff',
        py: 8,
        position: 'relative',
      }}
    >
      {/* Theme Toggle Button */}
      <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
        <IconButton
          onClick={toggleTheme}
          sx={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 1000,
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`,
            '&:hover': {
              bgcolor: alpha(theme.palette.primary.main, 0.2),
              transform: 'scale(1.1)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Tooltip>

      <Container maxWidth="md">
        {/* Header */}
        <Stack spacing={2} alignItems="center" sx={{ mb: 6 }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              border: `2px solid ${alpha(theme.palette.primary.main, 0.3)}`,
            }}
          >
            <HelpOutlineIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          </Box>
          <Typography
            variant="h3"
            component="h1"
            gutterBottom
            sx={{
              fontWeight: 700,
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.light} 100%)`,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textAlign: 'center',
            }}
          >
            Send Us Feedback
          </Typography>
          <Typography
            variant="h6"
            color="text.secondary"
            sx={{ textAlign: 'center', maxWidth: 600 }}
          >
            Help us improve Event Horizon. Share your thoughts, report issues, or suggest new features.
          </Typography>
        </Stack>

        {/* Feedback Form */}
        <Card
          sx={{
            bgcolor: 'background.paper',
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            borderRadius: 3,
            boxShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.08)}`,
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <form onSubmit={handleSubmit}>
              <Stack spacing={3}>
                {/* Category Selection */}
                <FormControl>
                  <FormLabel
                    id="feedback-category-label"
                    sx={{
                      color: 'text.primary',
                      fontWeight: 600,
                      mb: 1,
                      '&.Mui-focused': {
                        color: 'primary.main',
                      },
                    }}
                  >
                    Feedback Category
                  </FormLabel>
                  <RadioGroup
                    aria-labelledby="feedback-category-label"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                    row
                  >
                    <FormControlLabel
                      value="bug"
                      control={<Radio />}
                      label="Bug Report"
                    />
                    <FormControlLabel
                      value="feature"
                      control={<Radio />}
                      label="Feature Request"
                    />
                    <FormControlLabel
                      value="improvement"
                      control={<Radio />}
                      label="Improvement"
                    />
                    <FormControlLabel
                      value="other"
                      control={<Radio />}
                      label="Other"
                    />
                  </RadioGroup>
                </FormControl>

                {/* Rating */}
                <Box>
                  <Typography
                    component="legend"
                    sx={{ color: 'text.primary', fontWeight: 600, mb: 1 }}
                  >
                    Overall Experience
                  </Typography>
                  <Rating
                    value={rating}
                    onChange={(_, newValue) => setRating(newValue)}
                    size="large"
                    sx={{
                      '& .MuiRating-iconFilled': {
                        color: 'primary.main',
                      },
                    }}
                  />
                </Box>

                {/* Subject */}
                <TextField
                  label="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  fullWidth
                  variant="outlined"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': {
                        borderColor: alpha(theme.palette.primary.main, 0.5),
                      },
                    },
                  }}
                />

                {/* Message */}
                <TextField
                  label="Your Feedback"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  fullWidth
                  multiline
                  rows={6}
                  variant="outlined"
                  placeholder="Tell us what's on your mind..."
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': {
                        borderColor: alpha(theme.palette.primary.main, 0.5),
                      },
                    },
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

                {/* Submit Button */}
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={isSubmitting}
                  endIcon={<SendIcon />}
                  sx={{
                    py: 1.5,
                    bgcolor: 'primary.main',
                    '&:hover': {
                      bgcolor: 'primary.dark',
                      transform: 'translateY(-2px)',
                      boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.3)}`,
                    },
                    transition: 'all 0.3s ease',
                  }}
                >
                  {isSubmitting ? 'Sending...' : 'Send Feedback'}
                </Button>
              </Stack>
            </form>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card
          sx={{
            mt: 4,
            bgcolor: alpha(theme.palette.info.main, 0.05),
            border: `1px solid ${alpha(theme.palette.info.main, 0.2)}`,
            borderRadius: 3,
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ color: 'info.main', fontWeight: 600 }}>
              💡 Quick Tips
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                • Be specific about the issue or suggestion
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Include steps to reproduce if reporting a bug
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Describe the expected vs actual behavior
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • We typically respond within 24-48 hours
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Container>

      {/* Success Snackbar */}
      <Snackbar
        open={showSuccess}
        autoHideDuration={6000}
        onClose={handleCloseSuccess}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSuccess}
          severity="success"
          variant="filled"
          sx={{ width: '100%' }}
        >
          Thank you for your feedback! We'll review it shortly.
        </Alert>
      </Snackbar>
    </Box>
  );
}
