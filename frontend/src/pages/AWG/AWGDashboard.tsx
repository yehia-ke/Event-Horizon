import * as React from 'react';
import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import DashboardHeader from '../Professor/components/DashboardHeader';
import EventHorizonIcon from '../Professor/components/EventHorizonIcon';
import { getCurrentUser } from '../../api/user';

export default function AWGDashboard() {
  const [dashboardPath, setDashboardPath] = React.useState('/awg');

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
      { label: 'Gym Schedule', path: '/gym-schedule' },
      { label: 'Courts', path: '/court-schedules' },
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
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
