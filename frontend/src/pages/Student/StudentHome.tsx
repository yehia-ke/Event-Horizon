import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EventIcon from '@mui/icons-material/Event';
import PersonIcon from '@mui/icons-material/Person';
import PollIcon from '@mui/icons-material/Poll';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import SportsBasketballIcon from '@mui/icons-material/SportsBasketball';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import PageContainer from './components/PageContainer';
import MyFavorites from '../../components/MyFavorites/MyFavorites';

export default function StudentHome() {
  const navigate = useNavigate();

  const quickActions = [
    {
      title: 'View Events',
      description: 'Browse and register for upcoming campus events',
      icon: <EventIcon fontSize="large" />,
      path: '/events',
      color: 'primary',
    },
    {
      title: 'My Profile',
      description: 'Manage your account and preferences',
      icon: <PersonIcon fontSize="large" />,
      path: '/profile',
      color: 'success',
    },
    {
      title: 'Vendor Polls',
      description: 'Vote for your favorite campus vendors',
      icon: <PollIcon fontSize="large" />,
      path: '/vendor-polls',
      color: 'info',
    },
    {
      title: 'Gym Schedule',
      description: 'Check gym availability and hours',
      icon: <FitnessCenterIcon fontSize="large" />,
      path: '/gym-schedule',
      color: 'secondary',
    },
    {
      title: 'Court Schedules',
      description: 'Reserve sports courts for activities',
      icon: <SportsBasketballIcon fontSize="large" />,
      path: '/court-schedules',
      color: 'warning',
    },
    {
      title: 'Loyalty Partners',
      description: 'Explore rewards and discounts',
      icon: <CardGiftcardIcon fontSize="large" />,
      path: '/loyalty-partners',
      color: 'error',
    },
  ];

  return (
    <PageContainer
      title="Student Dashboard"
      breadcrumbs={[{ title: 'Dashboard' }]}
    >
      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Typography variant="h5" gutterBottom>
              Welcome, Student!
            </Typography>
            <Typography variant="body1" color="text.secondary">
              This is your student dashboard. Here you can view and register for events, 
              manage your registrations, and access student-specific features.
            </Typography>
          </CardContent>
        </Card>

        <Box>
          <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
            Quick Actions
          </Typography>
          <Grid container spacing={2}>
            {quickActions.map((action) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={action.title}>
                <Card 
                  sx={{ 
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4,
                    },
                  }}
                  onClick={() => navigate(action.path)}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack spacing={2}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 56,
                          height: 56,
                          borderRadius: 2,
                          bgcolor: `${action.color}.main`,
                          color: 'white',
                        }}
                      >
                        {action.icon}
                      </Box>
                      <Typography variant="h6" component="div">
                        {action.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {action.description}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        <MyFavorites />
      </Stack>
    </PageContainer>
  );
}