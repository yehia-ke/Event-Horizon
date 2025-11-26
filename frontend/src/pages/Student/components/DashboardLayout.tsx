import * as React from 'react';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import DashboardHeader from './DashboardHeader';
import EventHorizonIcon from './EventHorizonIcon';

export interface DashboardLayoutProps {
  children?: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const navLinks = React.useMemo(
    () => [
      { label: 'Dashboard', path: '/student' },
      { label: 'Events', path: '/events' },
      { label: 'Vendor Polls', path: '/vendor-polls' },
      { label: 'Gym Schedule', path: '/gym-schedule' },
      { label: 'Courts', path: '/court-schedules' },
      { label: 'Rewards', path: '/loyalty-partners' },
      { label: 'Favorites', path: '/student/favorites' },
    ],
    [],
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <DashboardHeader
        logo={<EventHorizonIcon />}
        title="Event Horizon"
        navLinks={navLinks}
      />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: '100vh',
          overflow: 'auto',
          width: '100%',
          background: (theme) => theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #012a2f 0%, #003f49 40%, #012a2f 100%)'
            : 'linear-gradient(135deg, #f0fff8 0%, #e3f5f0 45%, #f7fff5 100%)',
          position: 'relative',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: (theme) => theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 20% 30%, rgba(72, 253, 180, 0.18), transparent 55%), radial-gradient(circle at 80% 70%, rgba(0, 200, 160, 0.15), transparent 60%)'
              : 'radial-gradient(circle at 15% 35%, rgba(0, 150, 100, 0.12), transparent 55%), radial-gradient(circle at 85% 65%, rgba(250, 216, 89, 0.18), transparent 60%)',
            pointerEvents: 'none',
            zIndex: 0,
          },
        }}
      >
        <Toolbar />
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
