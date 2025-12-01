import * as React from 'react';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import DashboardHeader from './DashboardHeader';
import EventHorizonIcon from './EventHorizonIcon';
import { getCurrentUser } from '../../../api/user';

export interface DashboardLayoutProps {
  children?: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [dashboardPath, setDashboardPath] = React.useState('/professor');

  React.useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const user = await getCurrentUser();
        if (user?.role) {
          setDashboardPath(`/${user.role}`);
        }
      } catch (error) {
        console.error('Failed to fetch user role:', error);
      }
    };
    fetchUserRole();
  }, []);

  const navLinks = React.useMemo(
    () => [
      { label: 'Dashboard', path: dashboardPath },
      { label: 'Events', path: '/events' },
      { label: 'Vendor Polls', path: '/vendor-polls' },
      { label: 'Gym Schedule', path: '/gym-schedule' },
      { label: 'Courts', path: '/court-schedules' },
      { label: 'Rewards', path: '/loyalty-partners' },
    ],
    [dashboardPath],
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
          backgroundColor: (theme) => (theme.palette.mode === 'dark' ? '#05070a' : '#ffffff'),
          position: 'relative',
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
