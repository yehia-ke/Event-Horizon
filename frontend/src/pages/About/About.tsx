import * as React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useTheme, alpha } from '@mui/material/styles';
import { useColorScheme } from '@mui/material/styles';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import EventIcon from '@mui/icons-material/Event';
import GroupIcon from '@mui/icons-material/Group';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SchoolIcon from '@mui/icons-material/School';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';

const features = [
  {
    icon: <EventIcon sx={{ fontSize: 40 }} />,
    title: 'Event Management',
    description: 'Discover and register for conferences, workshops, bazaars, and campus activities all in one place.',
  },
  {
    icon: <GroupIcon sx={{ fontSize: 40 }} />,
    title: 'Community Building',
    description: 'Connect with fellow students, professors, and staff. Participate in vendor polls and community decisions.',
  },
  {
    icon: <EmojiEventsIcon sx={{ fontSize: 40 }} />,
    title: 'Loyalty Rewards',
    description: 'Earn points through event participation and redeem rewards from campus partners.',
  },
  {
    icon: <SchoolIcon sx={{ fontSize: 40 }} />,
    title: 'Campus Integration',
    description: 'Seamless integration with GUC systems including gym scheduling, court reservations, and more.',
  },
];

export default function About() {
  const theme = useTheme();
  const { mode, setMode } = useColorScheme();

  const toggleTheme = () => {
    setMode(mode === 'dark' ? 'light' : 'dark');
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

      <Container maxWidth="lg">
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
            <InfoOutlinedIcon sx={{ fontSize: 40, color: 'primary.main' }} />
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
            About Event Horizon
          </Typography>
          <Typography
            variant="h6"
            color="text.secondary"
            sx={{ textAlign: 'center', maxWidth: 700 }}
          >
            Your central hub for all campus events and activities at the German University in Cairo
          </Typography>
        </Stack>

        {/* Mission Statement */}
        <Card
          sx={{
            mb: 6,
            bgcolor: alpha(theme.palette.primary.main, 0.05),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            borderRadius: 3,
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" gutterBottom sx={{ color: 'primary.main', fontWeight: 600 }}>
              Our Mission
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Event Horizon is designed to streamline campus life at GUC by providing a unified platform
              for event discovery, registration, and participation. We aim to enhance student engagement,
              simplify event management for organizers, and foster a vibrant campus community.
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Whether you're looking to attend a workshop, book a court, participate in a bazaar, or
              earn loyalty rewards, Event Horizon makes it simple and accessible for everyone.
            </Typography>
          </CardContent>
        </Card>

        {/* Features Grid */}
        <Typography
          variant="h4"
          gutterBottom
          sx={{ mb: 4, fontWeight: 600, color: 'text.primary', textAlign: 'center' }}
        >
          Key Features
        </Typography>
        <Grid container spacing={3} sx={{ mb: 6 }}>
          {features.map((feature, index) => (
            <Grid size={{ xs: 12, sm: 6 }} key={index}>
              <Card
                sx={{
                  height: '100%',
                  transition: 'all 0.3s ease',
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                  bgcolor: 'background.paper',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.15)}`,
                    borderColor: 'primary.main',
                  },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 60,
                      height: 60,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(theme.palette.primary.main, 0.1),
                      color: 'primary.main',
                      mb: 2,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Stats Section */}
        <Card
          sx={{
            bgcolor: alpha(theme.palette.primary.main, 0.05),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            borderRadius: 3,
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Stack alignItems="center" spacing={1}>
                  <Typography variant="h3" sx={{ color: 'primary.main', fontWeight: 700 }}>
                    500+
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Events Hosted
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Stack alignItems="center" spacing={1}>
                  <Typography variant="h3" sx={{ color: 'primary.main', fontWeight: 700 }}>
                    10K+
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Active Users
                  </Typography>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Stack alignItems="center" spacing={1}>
                  <Typography variant="h3" sx={{ color: 'primary.main', fontWeight: 700 }}>
                    50+
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Campus Partners
                  </Typography>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Footer */}
        <Box sx={{ mt: 6, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Built with ❤️ for the GUC Community
          </Typography>
          <Typography variant="caption" color="text.secondary">
            © 2025 Event Horizon. All rights reserved.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
