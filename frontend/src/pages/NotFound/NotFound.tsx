import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography, Button, useTheme, alpha } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const NotFound: React.FC = () => {
  const theme = useTheme();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: theme.palette.mode === 'dark'
          ? `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${alpha(theme.palette.primary.main, 0.1)} 100%)`
          : `linear-gradient(135deg, ${theme.palette.background.default} 0%, ${alpha(theme.palette.primary.main, 0.05)} 100%)`,
        p: 3,
      }}
    >
      <Container maxWidth="sm">
        <Box
          sx={{
            textAlign: 'center',
            p: 5,
            borderRadius: 4,
            bgcolor: 'background.paper',
            boxShadow: theme.shadows[10],
            border: `1px solid ${theme.palette.divider}`,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Decorative background element */}
          <Box
            sx={{
              position: 'absolute',
              top: -50,
              left: -50,
              width: 150,
              height: 150,
              borderRadius: '50%',
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              zIndex: 0,
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: -30,
              right: -30,
              width: 100,
              height: 100,
              borderRadius: '50%',
              bgcolor: alpha(theme.palette.secondary.main, 0.1),
              zIndex: 0,
            }}
          />

          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography
              variant="h1"
              component="h1"
              sx={{
                fontSize: { xs: '6rem', sm: '8rem' },
                fontWeight: 800,
                color: 'primary.main',
                lineHeight: 1,
                mb: 2,
                textShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.3)}`,
              }}
            >
              404
            </Typography>

            <Typography
              variant="h4"
              component="h2"
              gutterBottom
              sx={{ fontWeight: 600 }}
            >
              Page Not Found
            </Typography>

            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mb: 5, maxWidth: '80%', mx: 'auto' }}
            >
              Sorry, the page you are looking for doesn't exist or has been moved.
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, justifyContent: 'center' }}>
              <Button
                component={RouterLink}
                to="/"
                variant="contained"
                size="large"
                startIcon={<HomeIcon />}
                sx={{ px: 4, py: 1.5, borderRadius: 2 }}
              >
                Go to Home
              </Button>
              <Button
                onClick={() => window.history.back()}
                variant="outlined"
                size="large"
                startIcon={<ArrowBackIcon />}
                sx={{ px: 4, py: 1.5, borderRadius: 2 }}
              >
                Go Back
              </Button>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default NotFound;
