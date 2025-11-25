import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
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
import type { Theme, PaletteColor } from '@mui/material/styles';
import PageContainer from './components/PageContainer';
import MyFavorites from '../../components/MyFavorites/MyFavorites';

export default function StudentHome() {
  const navigate = useNavigate();
  type ActionColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success';

  const getColorFromTheme = (theme: Theme, key: ActionColor): PaletteColor => {
    const map: Record<ActionColor, PaletteColor> = {
      primary: theme.palette.primary,
      secondary: theme.palette.secondary,
      error: theme.palette.error,
      warning: theme.palette.warning,
      info: theme.palette.info,
      success: theme.palette.success,
    };
    return map[key];
  };

  const quickActions: Array<{
    title: string;
    description: string;
    icon: React.ReactNode;
    path: string;
    color: ActionColor;
  }> = [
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
      <Stack spacing={3}>
        <Card
          sx={{
            backdropFilter: 'blur(16px)',
            background: (theme) => theme.palette.mode === 'dark'
              ? 'rgba(30, 20, 50, 0.35)'
              : 'rgba(255, 255, 255, 0.35)',
            border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
              ? 'rgba(167, 139, 250, 0.2)' 
              : 'rgba(167, 139, 250, 0.3)'}`,
            borderRadius: 3,
            position: 'relative',
            overflow: 'hidden',
            boxShadow: (theme) => theme.palette.mode === 'dark'
              ? '0 8px 32px rgba(0, 0, 0, 0.4)'
              : '0 8px 32px rgba(0, 0, 0, 0.1)',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: (theme) => theme.palette.mode === 'dark'
                ? 'radial-gradient(circle at 20% 50%, rgba(167, 139, 250, 0.1), transparent 50%)'
                : 'radial-gradient(circle at 20% 50%, rgba(167, 139, 250, 0.08), transparent 50%)',
              pointerEvents: 'none',
            },
          }}
        >
          <CardContent sx={{ position: 'relative', zIndex: 1 }}>
            <Typography 
              variant="h5" 
              gutterBottom
              sx={{
                fontWeight: 600,
                textShadow: (theme) => theme.palette.mode === 'dark'
                  ? '0 2px 10px rgba(167, 139, 250, 0.3)'
                  : 'none',
              }}
            >
              Welcome, Student!
            </Typography>
            <Typography variant="body1" color="text.secondary">
              This is your student dashboard. Here you can view and register for events, 
              manage your registrations, and access student-specific features.
            </Typography>
          </CardContent>
        </Card>

        <Box>
          <Typography 
            variant="h6" 
            gutterBottom 
            sx={{ 
              mb: 2,
              fontWeight: 600,
              textShadow: (theme) => theme.palette.mode === 'dark'
                ? '0 2px 10px rgba(167, 139, 250, 0.3)'
                : 'none',
            }}
          >
            Quick Actions
          </Typography>
          <Grid container spacing={3}>
            {quickActions.map((action) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={action.title}>
                <Card 
                  sx={{ 
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    backdropFilter: 'blur(16px)',
                    background: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(30, 20, 50, 0.35)'
                      : 'rgba(255, 255, 255, 0.35)',
                    border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                      ? 'rgba(167, 139, 250, 0.2)' 
                      : 'rgba(167, 139, 250, 0.3)'}`,
                    borderRadius: 3,
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    boxShadow: (theme) => theme.palette.mode === 'dark'
                      ? '0 8px 32px rgba(0, 0, 0, 0.4)'
                      : '0 8px 32px rgba(0, 0, 0, 0.1)',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.1), transparent 70%)'
                        : 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.08), transparent 70%)',
                      opacity: 0,
                      transition: 'opacity 0.3s ease',
                    },
                    '&:hover': {
                      transform: 'translateY(-8px) scale(1.02)',
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'rgba(50, 40, 70, 0.6)'
                        : 'rgba(255, 255, 255, 0.7)',
                      borderColor: 'primary.main',
                      borderWidth: '2px',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? `0 12px 48px ${theme.palette.primary.main}70, inset 0 0 30px ${theme.palette.primary.main}25`
                        : `0 12px 48px ${theme.palette.primary.main}40, inset 0 0 30px ${theme.palette.primary.main}15`,
                      '&::before': {
                        opacity: 1,
                      },
                    },
                  }}
                  onClick={() => navigate(action.path)}
                >
                  <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1 }}>
                    <Stack spacing={2}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 56,
                          height: 56,
                          borderRadius: 2.5,
                          background: (theme: Theme) => {
                            const pal = getColorFromTheme(theme, action.color);
                            const colorMain = pal.main;
                            const colorDark = pal.dark ?? colorMain;
                            return `linear-gradient(135deg, ${colorMain}, ${colorDark})`;
                          },
                          color: (theme: Theme) => theme.palette.common.white,
                          boxShadow: 'none',
                          filter: (theme: Theme) => theme.palette.mode === 'dark'
                            ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))'
                            : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))',
                          border: (theme) => `2px solid ${theme.palette.mode === 'dark' 
                            ? 'rgba(255, 255, 255, 0.1)' 
                            : 'rgba(255, 255, 255, 0.5)'}`,
                        }}
                      >
                        {action.icon}
                      </Box>
                      <Typography 
                        variant="h6" 
                        component="div"
                        sx={{
                          fontWeight: 600,
                          textShadow: (theme) => theme.palette.mode === 'dark'
                            ? '0 2px 8px rgba(167, 139, 250, 0.2)'
                            : 'none',
                        }}
                      >
                        {action.title}
                      </Typography>
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ opacity: 0.85 }}
                      >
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