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
  const [dashboardPath, setDashboardPath] = React.useState('/student');
  const [userRole, setUserRole] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const user = await getCurrentUser();
        if (user?.role) {
          setDashboardPath(`/${user.role}`);
          setUserRole(user.role);
        }
      } catch (error) {
        console.error('Failed to fetch user role:', error);
        setUserRole('student'); // fallback to student on error
      }
    };
    fetchUserRole();
  }, []);

  const navLinks = React.useMemo(
    () => {
      const links = [
        { label: 'Dashboard', path: dashboardPath },
        { label: 'Events', path: '/events' },
      ];

      // AWG users should not see Vendor Polls and Rewards
      // Only add these links once we know the user role
      if (userRole !== undefined && userRole !== 'awg') {
        links.push({ label: 'Vendor Polls', path: '/vendor-polls' });
      }

      links.push(
        { label: 'Gym Schedule', path: '/gym-schedule' },
        { label: 'Courts', path: '/court-schedules' }
      );

      if (userRole !== undefined && userRole !== 'awg') {
        links.push({ label: 'Rewards', path: '/loyalty-partners' });
      }

      return links;
    },
    [dashboardPath, userRole],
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
