import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import Toolbar from '@mui/material/Toolbar';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import HomeIcon from '@mui/icons-material/Home';
import EventIcon from '@mui/icons-material/Event';
import PersonIcon from '@mui/icons-material/Person';
import PollIcon from '@mui/icons-material/Poll';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import SportsBasketballIcon from '@mui/icons-material/SportsBasketball';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import LogoutIcon from '@mui/icons-material/Logout';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import DashboardSidebarContext from './DashboardSidebarContext';
import { DRAWER_WIDTH, MINI_DRAWER_WIDTH } from './constants';
import DashboardSidebarHeaderItem from './DashboardSidebarHeaderItem';
import DashboardSidebarDividerItem from './DashboardSidebarDividerItem';
import {
  getDrawerSxTransitionMixin,
  getDrawerWidthTransitionMixin,
} from './mixins';
import { logout } from '../../../api/auth';

export interface DashboardSidebarProps {
  expanded?: boolean;
  setExpanded: (expanded: boolean) => void;
  disableCollapsibleSidebar?: boolean;
  container?: Element;
}

export default function DashboardSidebar({
  expanded = true,
  setExpanded,
  disableCollapsibleSidebar = false,
  container,
}: DashboardSidebarProps) {
  const theme = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isOverSmViewport = useMediaQuery(theme.breakpoints.up('sm'));
  const isOverMdViewport = useMediaQuery(theme.breakpoints.up('md'));

  const [isFullyExpanded, setIsFullyExpanded] = React.useState(expanded);
  const [isFullyCollapsed, setIsFullyCollapsed] = React.useState(!expanded);

  React.useEffect(() => {
    if (expanded) {
      const drawerWidthTransitionTimeout = setTimeout(() => {
        setIsFullyExpanded(true);
      }, theme.transitions.duration.enteringScreen);

      return () => clearTimeout(drawerWidthTransitionTimeout);
    }

    setIsFullyExpanded(false);

    return () => {};
  }, [expanded, theme.transitions.duration.enteringScreen]);

  React.useEffect(() => {
    if (!expanded) {
      const drawerWidthTransitionTimeout = setTimeout(() => {
        setIsFullyCollapsed(true);
      }, theme.transitions.duration.leavingScreen);

      return () => clearTimeout(drawerWidthTransitionTimeout);
    }

    setIsFullyCollapsed(false);

    return () => {};
  }, [expanded, theme.transitions.duration.leavingScreen]);

  const mini = !disableCollapsibleSidebar && !expanded;

  const handleSetSidebarExpanded = React.useCallback(
    (newExpanded: boolean) => () => {
      setExpanded(newExpanded);
    },
    [setExpanded],
  );

  const handlePageItemClick = React.useCallback(
    (_itemId: string, hasNestedNavigation: boolean) => {
      if (!isOverSmViewport && !hasNestedNavigation) {
        setExpanded(false);
      }
    },
    [setExpanded, isOverSmViewport],
  );

  const hasDrawerTransitions =
    isOverSmViewport && (!disableCollapsibleSidebar || isOverMdViewport);

  const handleLogout = React.useCallback(() => {
    logout();
    navigate('/login');
  }, [navigate]);

  const getDrawerContent = React.useCallback(
    (viewport: 'phone' | 'tablet' | 'desktop') => (
      <React.Fragment>
        <Toolbar />
        <Box
          component="nav"
          aria-label={`${viewport.charAt(0).toUpperCase()}${viewport.slice(1)}`}
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'auto',
            scrollbarGutter: mini ? 'stable' : 'auto',
            overflowX: 'hidden',
            pt: !mini ? 0 : 2,
            ...(hasDrawerTransitions
              ? getDrawerSxTransitionMixin(isFullyExpanded, 'padding')
              : {}),
          }}
        >
          <List
            dense
            sx={{
              padding: mini ? 0 : 0.5,
              width: mini ? MINI_DRAWER_WIDTH : 'auto',
            }}
          >
            <DashboardSidebarHeaderItem>Main</DashboardSidebarHeaderItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={pathname === '/student'}
                onClick={() => navigate('/student')}
              >
                <ListItemIcon>
                  <HomeIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Dashboard" />}
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/events/*', pathname)}
                onClick={() => navigate('/events')}
              >
                <ListItemIcon>
                  <EventIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Events" />}
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/profile', pathname)}
                onClick={() => navigate('/profile')}
              >
                <ListItemIcon>
                  <PersonIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Profile" />}
              </ListItemButton>
            </ListItem>
            <DashboardSidebarDividerItem />
            <DashboardSidebarHeaderItem>Activities</DashboardSidebarHeaderItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/vendor-polls', pathname)}
                onClick={() => navigate('/vendor-polls')}
              >
                <ListItemIcon>
                  <PollIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Vendor Polls" />}
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/gym-schedule', pathname)}
                onClick={() => navigate('/gym-schedule')}
              >
                <ListItemIcon>
                  <FitnessCenterIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Gym Schedule" />}
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/court-schedules', pathname)}
                onClick={() => navigate('/court-schedules')}
              >
                <ListItemIcon>
                  <SportsBasketballIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Court Schedules" />}
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton 
                selected={!!matchPath('/loyalty-partners', pathname)}
                onClick={() => navigate('/loyalty-partners')}
              >
                <ListItemIcon>
                  <CardGiftcardIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Loyalty Partners" />}
              </ListItemButton>
            </ListItem>
          </List>
          <List dense sx={{ padding: mini ? 0 : 0.5, pb: 2 }}>
            <DashboardSidebarDividerItem />
            <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
              <ListItemButton onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon />
                </ListItemIcon>
                {!mini && <ListItemText primary="Logout" />}
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </React.Fragment>
    ),
    [mini, hasDrawerTransitions, isFullyExpanded, pathname, handleLogout, navigate],
  );

  const getDrawerSharedSx = React.useCallback(
    (isTemporary: boolean) => {
      const drawerWidth = mini ? MINI_DRAWER_WIDTH : DRAWER_WIDTH;

      return {
        displayPrint: 'none',
        width: drawerWidth,
        flexShrink: 0,
        ...getDrawerWidthTransitionMixin(expanded),
        ...(isTemporary ? { position: 'absolute' } : {}),
        [`& .MuiDrawer-paper`]: {
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundImage: 'none',
          ...getDrawerWidthTransitionMixin(expanded),
        },
      };
    },
    [expanded, mini],
  );

  const sidebarContextValue = React.useMemo(() => {
    return {
      onPageItemClick: handlePageItemClick,
      mini,
      fullyExpanded: isFullyExpanded,
      fullyCollapsed: isFullyCollapsed,
      hasDrawerTransitions,
    };
  }, [
    handlePageItemClick,
    mini,
    isFullyExpanded,
    isFullyCollapsed,
    hasDrawerTransitions,
  ]);

  return (
    <DashboardSidebarContext.Provider value={sidebarContextValue}>
      <Drawer
        container={container}
        variant="temporary"
        open={expanded}
        onClose={handleSetSidebarExpanded(false)}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: {
            xs: 'block',
            sm: disableCollapsibleSidebar ? 'block' : 'none',
            md: 'none',
          },
          ...getDrawerSharedSx(true),
        }}
      >
        {getDrawerContent('phone')}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: {
            xs: 'none',
            sm: disableCollapsibleSidebar ? 'none' : 'block',
            md: 'none',
          },
          ...getDrawerSharedSx(false),
        }}
      >
        {getDrawerContent('tablet')}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          ...getDrawerSharedSx(false),
        }}
      >
        {getDrawerContent('desktop')}
      </Drawer>
    </DashboardSidebarContext.Provider>
  );
}
