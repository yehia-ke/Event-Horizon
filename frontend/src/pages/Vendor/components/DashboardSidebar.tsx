import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import HomeIcon from '@mui/icons-material/Home';
import StorefrontIcon from '@mui/icons-material/Storefront';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import DashboardSidebarContext from './DashboardSidebarContext';
import { DRAWER_WIDTH, MINI_DRAWER_WIDTH } from './constants';
import DashboardSidebarDividerItem from './DashboardSidebarDividerItem';
import {
  getDrawerSxTransitionMixin,
  getDrawerWidthTransitionMixin,
} from './mixins';
import { logout } from '../../../api/auth';
import { getCurrentUser, type CurrentUser } from '../../../api/user';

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
  const { pathname, search } = useLocation();

  const isOverSmViewport = useMediaQuery(theme.breakpoints.up('sm'));
  const isOverMdViewport = useMediaQuery(theme.breakpoints.up('md'));

  const [isFullyExpanded, setIsFullyExpanded] = React.useState(expanded);
  const [isFullyCollapsed, setIsFullyCollapsed] = React.useState(!expanded);
  const [user, setUser] = React.useState<CurrentUser | null>(null);
  const [profileMenuAnchor, setProfileMenuAnchor] = React.useState<null | HTMLElement>(null);

  const selectedSection = React.useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('section');
  }, [search]);

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await getCurrentUser();
        setUser(userData);
      } catch (error) {
        console.error('Failed to fetch user data:', error);
      }
    };
    fetchUser();
  }, []);

  React.useEffect(() => {
    if (expanded) {
      const timeout = setTimeout(() => setIsFullyExpanded(true), theme.transitions.duration.enteringScreen);
      return () => clearTimeout(timeout);
    }
    setIsFullyExpanded(false);
    return undefined;
  }, [expanded, theme.transitions.duration.enteringScreen]);

  React.useEffect(() => {
    if (!expanded) {
      const timeout = setTimeout(() => setIsFullyCollapsed(true), theme.transitions.duration.leavingScreen);
      return () => clearTimeout(timeout);
    }
    setIsFullyCollapsed(false);
    return undefined;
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

  const handleProfileMenuOpen = React.useCallback((event: React.MouseEvent<HTMLElement>) => {
    setProfileMenuAnchor(event.currentTarget);
  }, []);

  const handleProfileMenuClose = React.useCallback(() => {
    setProfileMenuAnchor(null);
  }, []);

  const handleProfileClick = React.useCallback(() => {
    // Navigate vendor to nested profile, others to global profile
    if (user?.role === 'vendor') {
      navigate('/vendor/profile');
    } else {
      navigate('/profile');
    }
    handleProfileMenuClose();
  }, [navigate, handleProfileMenuClose, user]);

  const handleLogoutClick = React.useCallback(() => {
    handleProfileMenuClose();
    handleLogout();
  }, [handleLogout, handleProfileMenuClose]);

  const handleSupportClick = React.useCallback((type: 'about' | 'feedback') => {
    if (typeof window === 'undefined') return;
    const subject = type === 'about' ? 'Vendor Portal Support' : 'Vendor Feedback';
    window.open(`mailto:eventhorizon@guc.edu.eg?subject=${encodeURIComponent(subject)}`);
  }, []);

  const getUserInitials = React.useCallback(() => {
    if (!user) return 'U';
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.name) {
      const parts = user.name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return user.name[0].toUpperCase();
    }
    if (user.companyName) {
      return user.companyName[0].toUpperCase();
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return 'U';
  }, [user]);

  const getDisplayName = React.useCallback(() => {
    if (!user) return 'Vendor';
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.companyName) return user.companyName;
    if (user.name) return user.name;
    return 'Vendor';
  }, [user]);

  const getDisplayEmail = React.useCallback(() => {
    if (!user?.email) return '';
    return user.email.length > 25 ? `${user.email.slice(0, 22)}…` : user.email;
  }, [user]);

  const getDrawerContent = React.useCallback(
    (viewport: 'phone' | 'tablet' | 'desktop') => {
      const navButtonSx = {
        color: 'text.secondary',
        transition: 'color 0.15s ease',
        '&.Mui-selected, &:hover': {
          color: 'primary.main',
        },
      } as const;

      const handleNavigate = (url: string, options?: { section?: string }) => () => {
        if (options?.section) {
          navigate(`${url}?section=${options.section}`);
        } else {
          navigate(url);
        }
        handlePageItemClick(url, Boolean(options?.section));
      };

      return (
        <React.Fragment>
          <Toolbar />
          <Box
            component="nav"
            aria-label={`${viewport} navigation`}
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
              <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
                <ListItemButton
                  selected={pathname === '/vendor' && !selectedSection}
                  onClick={handleNavigate('/vendor')}
                  sx={navButtonSx}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit', filter: (theme) => theme.palette.mode === 'dark' ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))' }}>
                    <HomeIcon />
                  </ListItemIcon>
                  {!mini && <ListItemText primary="Dashboard" primaryTypographyProps={{ color: 'inherit' }} />}
                </ListItemButton>
              </ListItem>
              <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
                <ListItemButton
                  selected={!!matchPath('/vendor/bazaars', pathname)}
                  onClick={handleNavigate('/vendor/bazaars')}
                  sx={navButtonSx}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit', filter: (theme) => theme.palette.mode === 'dark' ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))' }}>
                    <StorefrontIcon />
                  </ListItemIcon>
                  {!mini && <ListItemText primary="Available Bazaars" primaryTypographyProps={{ color: 'inherit' }} />}
                </ListItemButton>
              </ListItem>
              <DashboardSidebarDividerItem />
              <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
                <ListItemButton
                  selected={pathname === '/vendor' && selectedSection === 'loyalty'}
                  onClick={handleNavigate('/vendor', { section: 'loyalty' })}
                  sx={navButtonSx}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit', filter: (theme) => theme.palette.mode === 'dark' ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))' }}>
                    <CardGiftcardIcon />
                  </ListItemIcon>
                  {!mini && <ListItemText primary="Loyalty Program" primaryTypographyProps={{ color: 'inherit' }} />}
                </ListItemButton>
              </ListItem>
              <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
                <ListItemButton
                  selected={pathname === '/vendor' && selectedSection === 'applications'}
                  onClick={handleNavigate('/vendor', { section: 'applications' })}
                  sx={navButtonSx}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit', filter: (theme) => theme.palette.mode === 'dark' ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))' : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))' }}>
                    <AssignmentTurnedInIcon />
                  </ListItemIcon>
                  {!mini && <ListItemText primary="My Applications" primaryTypographyProps={{ color: 'inherit' }} />}
                </ListItemButton>
              </ListItem>
              <ListItem disablePadding sx={{ display: 'block', py: 0, px: 1 }}>
                {/* Profile navigation item removed per request */}
              </ListItem>
            </List>

            {/* Profile Section at Bottom */}
            <Box sx={{ mt: 'auto', pb: 2 }}>
            <Divider sx={{ mb: 2 }} />
            
            {/* About and Feedback buttons - only show when expanded */}
            {!mini && (
              <List dense sx={{ px: 1, py: 0, mb: 1 }}>
                <ListItem disablePadding>
                  <ListItemButton 
                    onClick={() => handleSupportClick('about')}
                    sx={{ 
                      borderRadius: 2,
                      py: 1,
                      px: 1.5,
                      color: 'text.secondary',
                      backdropFilter: 'blur(10px)',
                      bgcolor: (theme) => theme.palette.mode === 'dark' 
                        ? 'rgba(255, 255, 255, 0.03)' 
                        : 'rgba(0, 0, 0, 0.02)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                        ? 'rgba(255, 255, 255, 0.05)' 
                        : 'rgba(0, 0, 0, 0.08)'}`,
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: (theme) => theme.palette.mode === 'dark' 
                          ? 'rgba(255, 255, 255, 0.08)' 
                          : 'rgba(167, 139, 250, 0.15)',
                        borderColor: 'primary.main',
                        boxShadow: 'none',
                      }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                      <InfoOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="About" 
                      primaryTypographyProps={{ 
                        variant: 'body2',
                        color: 'inherit'
                      }} 
                    />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding sx={{ mt: 0.5 }}>
                  <ListItemButton 
                    onClick={() => handleSupportClick('feedback')}
                    sx={{ 
                      borderRadius: 2,
                      py: 1,
                      px: 1.5,
                      color: 'text.secondary',
                      backdropFilter: 'blur(10px)',
                      bgcolor: (theme) => theme.palette.mode === 'dark' 
                        ? 'rgba(255, 255, 255, 0.03)' 
                        : 'rgba(0, 0, 0, 0.02)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                        ? 'rgba(255, 255, 255, 0.05)' 
                        : 'rgba(0, 0, 0, 0.08)'}`,
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: (theme) => theme.palette.mode === 'dark' 
                          ? 'rgba(255, 255, 255, 0.08)' 
                          : 'rgba(167, 139, 250, 0.15)',
                        borderColor: 'primary.main',
                        boxShadow: 'none',
                      }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                      <HelpOutlineIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Feedback" 
                      primaryTypographyProps={{ 
                        variant: 'body2',
                        color: 'inherit'
                      }} 
                    />
                  </ListItemButton>
                </ListItem>
              </List>
            )}

            {/* Profile Card */}
            <Box sx={{ px: 1.5, pt: mini ? 0 : 1 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: mini ? 0 : 1.5,
                  p: mini ? 1 : 1.5,
                  borderRadius: 3,
                  backdropFilter: 'blur(10px)',
                  background: (theme) => theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(124, 58, 237, 0.05) 100%)'
                    : 'linear-gradient(135deg, rgba(167, 139, 250, 0.08) 0%, rgba(124, 58, 237, 0.04) 100%)',
                  border: (theme) => `1px solid ${theme.palette.mode === 'dark'
                    ? 'rgba(167, 139, 250, 0.2)'
                    : 'rgba(167, 139, 250, 0.3)'}`,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  justifyContent: mini ? 'center' : 'flex-start',
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: (theme) => theme.palette.mode === 'dark'
                      ? 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.15), transparent 70%)'
                      : 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.12), transparent 70%)',
                    opacity: 0,
                    transition: 'opacity 0.3s ease',
                  },
                  '&:hover': {
                    background: (theme) => theme.palette.mode === 'dark'
                      ? 'linear-gradient(135deg, rgba(167, 139, 250, 0.15) 0%, rgba(124, 58, 237, 0.08) 100%)'
                      : 'linear-gradient(135deg, rgba(167, 139, 250, 0.15) 0%, rgba(124, 58, 237, 0.08) 100%)',
                    borderColor: 'primary.main',
                    boxShadow: 'none',
                    transform: 'translateY(-2px)',
                    '&::before': {
                      opacity: 1,
                    },
                  },
                }}
              >
                <Avatar
                  sx={{
                    width: mini ? 32 : 40,
                    height: mini ? 32 : 40,
                    background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
                    fontSize: mini ? '0.875rem' : '1rem',
                    fontWeight: 600,
                    boxShadow: 'none',
                    border: (theme) => `2px solid ${theme.palette.mode === 'dark'
                      ? 'rgba(255, 255, 255, 0.1)'
                      : 'rgba(255, 255, 255, 0.5)'}`,
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {getUserInitials()}
                </Avatar>
                {!mini && (
                  <Box sx={{ flexGrow: 1, minWidth: 0, position: 'relative', zIndex: 1 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.primary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        textShadow: (theme) => theme.palette.mode === 'dark'
                          ? '0 2px 10px rgba(167, 139, 250, 0.3)'
                          : 'none',
                      }}
                    >
                      {getDisplayName()}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'block',
                        opacity: 0.8,
                      }}
                    >
                      {getDisplayEmail()}
                    </Typography>
                  </Box>
                )}
                <IconButton
                  size="small"
                  onClick={handleProfileMenuOpen}
                  sx={{
                    color: 'text.secondary',
                    ml: mini ? 0.5 : 1,
                    position: 'relative',
                    zIndex: 1,
                    backdropFilter: 'blur(10px)',
                    bgcolor: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(255, 255, 255, 0.05)'
                      : 'rgba(0, 0, 0, 0.03)',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: 'primary.main',
                      color: (theme) => theme.palette.mode === 'dark'
                        ? theme.palette.primary.light
                        : theme.palette.common.white,
                    },
                  }}
                >
                  <MoreVertIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </Box>
        </Box>
        </React.Fragment>
      );
    },
    [
      mini,
      hasDrawerTransitions,
      isFullyExpanded,
      pathname,
      selectedSection,
      navigate,
      handlePageItemClick,
      handleSupportClick,
      getUserInitials,
      getDisplayName,
      getDisplayEmail,
      handleProfileMenuOpen,
    ],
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
        '& .MuiDrawer-paper': {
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

  const sidebarContextValue = React.useMemo(
    () => ({
      onPageItemClick: handlePageItemClick,
      mini,
      fullyExpanded: isFullyExpanded,
      fullyCollapsed: isFullyCollapsed,
      hasDrawerTransitions,
    }),
    [handlePageItemClick, mini, isFullyExpanded, isFullyCollapsed, hasDrawerTransitions],
  );

  return (
    <DashboardSidebarContext.Provider value={sidebarContextValue}>
      <Drawer
        container={container}
        variant="temporary"
        open={expanded}
        onClose={handleSetSidebarExpanded(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: disableCollapsibleSidebar ? 'block' : 'none', md: 'none' },
          ...getDrawerSharedSx(true),
        }}
      >
        {getDrawerContent('phone')}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: disableCollapsibleSidebar ? 'none' : 'block', md: 'none' },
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

      <Menu
        anchorEl={profileMenuAnchor}
        open={Boolean(profileMenuAnchor)}
        onClose={handleProfileMenuClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        PaperProps={{ sx: { minWidth: 180, mt: -1 } }}
      >
        <MenuItem onClick={handleProfileClick}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Profile" />
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={handleLogoutClick}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </MenuItem>
      </Menu>
    </DashboardSidebarContext.Provider>
  );
}
