import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import BlockIcon from '@mui/icons-material/Block';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LogoutIcon from '@mui/icons-material/Logout';
import { logout } from '../../api/auth';

export default function Unauthorized() {
  const navigate = useNavigate();

  const handleLogout = React.useCallback(() => {
    logout();
    navigate('/login');
  }, [navigate]);

  const goBack = React.useCallback(() => {
    navigate(-1);
  }, [navigate]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#05070a' : '#f5f5f5'),
        backgroundImage: (theme) =>
          theme.palette.mode === 'dark'
            ? 'radial-gradient(ellipse at top, rgba(139, 92, 246, 0.15), transparent 50%), radial-gradient(ellipse at bottom, rgba(59, 130, 246, 0.1), transparent 50%)'
            : 'radial-gradient(ellipse at top, rgba(139, 92, 246, 0.08), transparent 50%), radial-gradient(ellipse at bottom, rgba(59, 130, 246, 0.05), transparent 50%)',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: (theme) =>
            theme.palette.mode === 'dark'
              ? 'linear-gradient(45deg, transparent 30%, rgba(139, 92, 246, 0.02) 50%, transparent 70%)'
              : 'linear-gradient(45deg, transparent 30%, rgba(139, 92, 246, 0.01) 50%, transparent 70%)',
          animation: 'shimmer 3s ease-in-out infinite',
        },
        '@keyframes shimmer': {
          '0%, 100%': {
            transform: 'translateX(-100%)',
          },
          '50%': {
            transform: 'translateX(100%)',
          },
        },
      }}
    >
      <Container maxWidth="sm">
        <Card
          sx={{
            borderRadius: 4,
            boxShadow: (theme) =>
              theme.palette.mode === 'dark'
                ? `0 20px 60px ${alpha('#000', 0.4)}`
                : `0 20px 60px ${alpha(theme.palette.primary.main, 0.15)}`,
            border: (theme) =>
              `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.2 : 0.1)}`,
            bgcolor: (theme) =>
              theme.palette.mode === 'dark'
                ? alpha(theme.palette.background.paper, 0.8)
                : alpha(theme.palette.background.paper, 0.95),
            backdropFilter: 'blur(20px)',
            position: 'relative',
            overflow: 'visible',
          }}
        >
          <CardContent sx={{ p: { xs: 4, sm: 5 } }}>
            <Stack spacing={4} alignItems="center" textAlign="center">
              <Box
                sx={{
                  width: 100,
                  height: 100,
                  borderRadius: '50%',
                  bgcolor: (theme) => alpha(theme.palette.error.main, 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: (theme) => `3px solid ${alpha(theme.palette.error.main, 0.3)}`,
                  animation: 'pulse 2s ease-in-out infinite',
                  '@keyframes pulse': {
                    '0%, 100%': {
                      transform: 'scale(1)',
                      boxShadow: `0 0 0 0 ${alpha('#ef4444', 0.4)}`,
                    },
                    '50%': {
                      transform: 'scale(1.05)',
                      boxShadow: `0 0 0 10px ${alpha('#ef4444', 0)}`,
                    },
                  },
                }}
              >
                <BlockIcon
                  sx={{
                    fontSize: 60,
                    color: 'error.main',
                  }}
                />
              </Box>

              <Stack spacing={2} sx={{ width: '100%' }}>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 800,
                    background: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'linear-gradient(45deg, #ef4444 30%, #dc2626 90%)'
                        : 'linear-gradient(45deg, #dc2626 30%, #b91c1c 90%)',
                    backgroundClip: 'text',
                    textFillColor: 'transparent',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Access Denied
                </Typography>

                <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
                  You don't have permission to access this page
                </Typography>

                <Typography
                  variant="body1"
                  color="text.secondary"
                  sx={{ maxWidth: 400, mx: 'auto', lineHeight: 1.7 }}
                >
                  This page is restricted. If you believe you should have access, please contact your administrator or try logging in with a different account.
                </Typography>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: '100%', pt: 2 }}>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<ArrowBackIcon />}
                  onClick={goBack}
                  fullWidth
                  sx={{
                    borderRadius: 999,
                    py: 1.5,
                    fontWeight: 600,
                    textTransform: 'none',
                    borderWidth: 2,
                    '&:hover': {
                      borderWidth: 2,
                      transform: 'translateY(-2px)',
                      boxShadow: (theme) => `0 8px 20px ${alpha(theme.palette.primary.main, 0.2)}`,
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  Go Back
                </Button>

                <Button
                  variant="contained"
                  size="large"
                  startIcon={<LogoutIcon />}
                  onClick={handleLogout}
                  fullWidth
                  sx={{
                    borderRadius: 999,
                    py: 1.5,
                    fontWeight: 600,
                    textTransform: 'none',
                    bgcolor: 'error.main',
                    '&:hover': {
                      bgcolor: 'error.dark',
                      transform: 'translateY(-2px)',
                      boxShadow: (theme) => `0 8px 20px ${alpha(theme.palette.error.main, 0.3)}`,
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  Logout
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}