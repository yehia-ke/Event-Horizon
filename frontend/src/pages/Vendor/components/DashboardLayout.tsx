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
      { label: 'Dashboard', path: '/vendor' },
      { label: 'Bazaars', path: '/vendor/bazaars' },
      { label: 'Loyalty', path: '/vendor/loyalty' },
    ],
    [],
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <DashboardHeader
        logo={<EventHorizonIcon />}
        title="Vendor Portal"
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
