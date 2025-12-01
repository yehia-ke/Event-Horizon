import * as React from 'react';
import { alpha, styled, useColorScheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import MuiAppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Switch from '@mui/material/Switch';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import NotificationCenter from '../../../components/NotificationCenter/NotificationCenter';
import { logout } from '../../../api/auth';
import { getCurrentUser, type CurrentUser } from '../../../api/user';

const AppBar = styled(MuiAppBar)(({ theme }) => ({
  borderWidth: 0,
  borderBottomWidth: 1,
  borderStyle: 'solid',
  borderColor: theme.palette.divider,
  boxShadow: 'none',
  zIndex: theme.zIndex.drawer + 1,
}));

const LogoContainer = styled('div')({
  position: 'relative',
  height: 40,
  display: 'flex',
  alignItems: 'center',
  '& img': {
    maxHeight: 40,
  },
});

export interface DashboardHeaderProps {
  logo?: React.ReactNode;
  title?: string;
  navLinks?: Array<{ label: string; path: string }>;
}

export default function DashboardHeader({
  logo,
  title,
  navLinks = [],
}: DashboardHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileAnchorEl, setProfileAnchorEl] = React.useState<null | HTMLElement>(null);
  const [currentUser, setCurrentUser] = React.useState<CurrentUser | null>(null);
  const [dashboardPath, setDashboardPath] = React.useState('/student');
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedColorMode = React.useMemo(
    () => (systemMode || mode || 'light') as 'light' | 'dark',
    [mode, systemMode],
  );

  const isActive = React.useCallback(
    (path: string) => {
      if (path === '/') {
        return location.pathname === '/';
      }
      return location.pathname === path || location.pathname.startsWith(`${path}/`);
    },
    [location.pathname],
  );

  const handleNavigate = React.useCallback(
    (path: string) => () => navigate(path),
    [navigate],
  );

  React.useEffect(() => {
    let isMounted = true;
    const fetchUser = async () => {
      try {
        const user = await getCurrentUser();
        if (isMounted) {
          setCurrentUser(user);
          if (user?.role) {
            setDashboardPath(`/${user.role}`);
          }
        }
      } catch (error) {
        console.error('Failed to load current user', error);
      }
    };
    fetchUser();
    return () => {
      isMounted = false;
    };
  }, []);

  const initials = React.useMemo(() => {
    if (!currentUser) return 'U';
    if (currentUser.firstName || currentUser.lastName) {
      return `${(currentUser.firstName || '').charAt(0)}${(currentUser.lastName || '').charAt(0)}`.toUpperCase() || 'U';
    }
    if (currentUser.name) {
      return currentUser.name
        .split(' ')
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();
    }
    if (currentUser.email) {
      return currentUser.email.charAt(0).toUpperCase();
    }
    return 'U';
  }, [currentUser]);

  const handleProfileMenuOpen = React.useCallback((event: React.MouseEvent<HTMLElement>) => {
    setProfileAnchorEl(event.currentTarget);
  }, []);

  const handleProfileMenuClose = React.useCallback(() => {
    setProfileAnchorEl(null);
  }, []);

  const handleLogout = React.useCallback(() => {
    handleProfileMenuClose();
    logout();
    navigate('/login');
  }, [handleProfileMenuClose, navigate]);

  const handleThemeToggle = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!setMode) return;
      setMode(event.target.checked ? 'dark' : 'light');
    },
    [setMode],
  );

  const renderNavLinks = () => (
    <Box
      sx={{
        display: 'flex',
        gap: 1,
        overflowX: 'auto',
        py: 1,
        px: { xs: 0.5, md: 0 },
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {navLinks.map((link) => {
        const active = isActive(link.path);
        return (
          <Button
            key={link.path}
            onClick={handleNavigate(link.path)}
            size="small"
            variant={active ? 'contained' : 'text'}
            sx={(theme) => ({
              textTransform: 'none',
              borderRadius: 999,
              fontWeight: 600,
              px: 2,
              color: active
                ? theme.palette.getContrastText(theme.palette.primary.main)
                : theme.palette.text.secondary,
              backgroundColor: active
                ? theme.palette.primary.main
                : alpha(theme.palette.text.secondary, 0.08),
              '&:hover': {
                backgroundColor: active
                  ? theme.palette.primary.dark
                  : alpha(theme.palette.primary.main, 0.18),
              },
            })}
          >
            {link.label}
          </Button>
        );
      })}
    </Box>
  );

  return (
    <AppBar color="inherit" position="fixed" sx={{ displayPrint: 'none' }}>
      <Toolbar
        sx={{
          backgroundColor: 'inherit',
          mx: { xs: -0.75, sm: -1 },
          flexWrap: 'wrap',
          rowGap: 1.5,
          columnGap: 2,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1} sx={{ order: 1 }}>
          <Link to={dashboardPath} style={{ textDecoration: 'none' }}>
            <Stack direction="row" alignItems="center">
              {logo ? <LogoContainer>{logo}</LogoContainer> : null}
              {title ? (
                <Typography
                  variant="h6"
                  sx={(theme) => ({
                    color: theme.palette.primary.main,
                    fontWeight: '700',
                    ml: 1,
                    whiteSpace: 'nowrap',
                    lineHeight: 1,
                  })}
                >
                  {title}
                </Typography>
              ) : null}
            </Stack>
          </Link>
        </Stack>

        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ order: { xs: 2, md: 3 }, marginLeft: { md: 'auto' } }}
        >
          <NotificationCenter />
          <IconButton
            aria-label="View favorites"
            onClick={() => navigate(`${dashboardPath}/favorites`)}
            sx={{
              borderRadius: '50%',
              border: (theme) => `1px solid ${alpha(theme.palette.text.secondary, 0.2)}`,
            }}
          >
            <FavoriteBorderRoundedIcon />
          </IconButton>
          <IconButton onClick={handleProfileMenuOpen} size="small" sx={{ p: 0 }}>
            <Avatar sx={{ width: 36, height: 36, fontWeight: 600 }}>
              {initials}
            </Avatar>
          </IconButton>
        </Stack>

        <Box sx={{ order: { xs: 3, md: 2 }, width: { xs: '100%', md: 'auto' } }}>
          {renderNavLinks()}
        </Box>
      </Toolbar>
      <Menu
        anchorEl={profileAnchorEl}
        open={Boolean(profileAnchorEl)}
        onClose={handleProfileMenuClose}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      >
        <MenuItem sx={{ py: 1.5 }} disableRipple>
          <ListItemIcon>
            <AccountBalanceWalletIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Wallet"
            secondary={`$${currentUser?.wallet?.toFixed(2) || '0.00'}`}
            primaryTypographyProps={{ fontWeight: 600 }}
            secondaryTypographyProps={{ fontWeight: 700, color: 'success.main' }}
          />
        </MenuItem>
        <MenuItem sx={{ py: 1.5 }} disableRipple>
          <ListItemIcon>
            {resolvedColorMode === 'dark' ? (
              <DarkModeRoundedIcon fontSize="small" />
            ) : (
              <LightModeRoundedIcon fontSize="small" />
            )}
          </ListItemIcon>
          <ListItemText
            primary="Dark mode"
            secondary={resolvedColorMode === 'dark' ? 'Lights off' : 'Lights on'}
            primaryTypographyProps={{ fontWeight: 600 }}
          />
          <Switch
            edge="end"
            size="small"
            checked={resolvedColorMode === 'dark'}
            onChange={handleThemeToggle}
            inputProps={{ 'aria-label': 'Toggle dark mode' }}
          />
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>
    </AppBar>
  );
}
