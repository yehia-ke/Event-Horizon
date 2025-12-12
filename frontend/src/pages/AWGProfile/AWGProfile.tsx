import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  Avatar,
  Stack,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Divider
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import PersonIcon from '@mui/icons-material/Person';
import DashboardLayout from '../Student/components/DashboardLayout';

// AWG Profile data - in a real app, this would come from the backend
const awgProfiles: Record<string, {
  name: string;
  motto: string;
  description: string;
  supervisor: string;
  president: string;
  vicePresidents: string[];
  logo?: string;
}> = {
  'vgs': {
    name: 'Vector Game Studio',
    motto: 'We make games, join us!',
    description: 'A club that teaches students how to create a game from a dev design or sound design or art design perspective.',
    supervisor: 'Amr Aboshousha',
    president: 'Aly Gaafar',
    vicePresidents: ['Yehia El-Tantawy', 'Loujain Hussein', 'Khaled Kotayem'],
    logo: '/VGS-Logo.png'
  }
};

export default function AWGProfile() {
  const { awgId } = useParams<{ awgId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<typeof awgProfiles[string] | null>(null);

  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      if (awgId && awgProfiles[awgId.toLowerCase()]) {
        setProfile(awgProfiles[awgId.toLowerCase()]);
        setLoading(false);
      } else {
        setError('AWG profile not found');
        setLoading(false);
      }
    }, 500);
  }, [awgId]);

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
            <CircularProgress />
          </Box>
        </Container>
      </DashboardLayout>
    );
  }

  if (error || !profile) {
    return (
      <DashboardLayout>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Alert severity="error" sx={{ mb: 3 }}>
            {error || 'Profile not found'}
          </Alert>
          <Button startIcon={<ArrowBackIcon />} onClick={handleBack}>
            Go Back
          </Button>
        </Container>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleBack}
          variant="outlined"
          sx={{ 
            mb: 3,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600
          }}
        >
          Back to Events
        </Button>

        <Card 
          sx={{ 
            borderRadius: 4,
            overflow: 'hidden',
            border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.2)}`,
            boxShadow: (theme) => theme.palette.mode === 'light' 
              ? '0 8px 32px rgba(15,23,42,0.08)' 
              : '0 12px 40px rgba(5,5,15,0.6)',
            bgcolor: (theme) => theme.palette.mode === 'light'
              ? alpha(theme.palette.background.paper, 0.95)
              : alpha(theme.palette.background.paper, 0.85),
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Header with Logo */}
          <Box
            sx={{
              background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 50%, #7f1d1d 100%)',
              p: 5,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
                pointerEvents: 'none'
              }
            }}
          >
            {profile.logo ? (
              <Avatar
                src={profile.logo}
                alt={profile.name}
                sx={{
                  width: 140,
                  height: 140,
                  mb: 3,
                  border: '5px solid white',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                  position: 'relative',
                  zIndex: 1
                }}
              />
            ) : (
              <Avatar
                sx={{
                  width: 140,
                  height: 140,
                  mb: 3,
                  bgcolor: 'rgba(255, 255, 255, 0.15)',
                  border: '5px solid white',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                  position: 'relative',
                  zIndex: 1
                }}
              >
                <GroupsIcon sx={{ fontSize: 70 }} />
              </Avatar>
            )}
            <Typography variant="h3" gutterBottom sx={{ fontWeight: 800, textShadow: '0 2px 8px rgba(0,0,0,0.3)', position: 'relative', zIndex: 1 }}>
              {profile.name}
            </Typography>
            <Box
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.95)',
                color: '#991b1b',
                fontWeight: 700,
                fontSize: '1.125rem',
                px: 4,
                py: 1.5,
                borderRadius: 10,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                position: 'relative',
                zIndex: 1,
                fontStyle: 'italic',
                letterSpacing: 0.5
              }}
            >
              "{profile.motto}"
            </Box>
          </Box>

          {/* Content */}
          <CardContent sx={{ p: 5 }}>
            <Stack spacing={5}>
              {/* About Section */}
              <Box>
                <Typography 
                  variant="h5" 
                  gutterBottom 
                  sx={{ 
                    fontWeight: 700, 
                    mb: 3,
                    color: '#991b1b',
                    fontSize: '1.75rem'
                  }}
                >
                  About Us
                </Typography>
                <Typography 
                  variant="body1" 
                  color="text.secondary" 
                  sx={{ 
                    lineHeight: 1.8,
                    fontSize: '1.1rem'
                  }}
                >
                  {profile.description}
                </Typography>
              </Box>

              <Divider sx={{ borderColor: (theme) => alpha(theme.palette.divider, 0.1) }} />

              {/* Leadership Section */}
              <Box>
                <Typography 
                  variant="h5" 
                  gutterBottom 
                  sx={{ 
                    fontWeight: 700, 
                    mb: 4, 
                    color: '#991b1b',
                    fontSize: '1.75rem'
                  }}
                >
                  Leadership Team
                </Typography>

                <Stack spacing={3}>
                  {/* Supervisor */}
                  <Box
                    sx={{
                      p: 3.5,
                      borderRadius: 4,
                      background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
                      color: 'white',
                      boxShadow: (theme) => theme.palette.mode === 'light'
                        ? '0 8px 24px rgba(220, 38, 38, 0.25)'
                        : '0 8px 24px rgba(220, 38, 38, 0.4)',
                      transition: 'all 0.3s ease',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: (theme) => theme.palette.mode === 'light'
                          ? '0 12px 32px rgba(220, 38, 38, 0.35)'
                          : '0 12px 32px rgba(220, 38, 38, 0.5)',
                      }
                    }}
                  >
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar 
                        sx={{ 
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                          width: 56,
                          height: 56,
                          border: '3px solid rgba(255, 255, 255, 0.3)'
                        }}
                      >
                        <PersonIcon sx={{ fontSize: 32 }} />
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 600, letterSpacing: 1 }}>
                          Supervisor
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>
                          {profile.supervisor}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>

                  {/* President */}
                  <Box
                    sx={{
                      p: 3.5,
                      borderRadius: 4,
                      background: 'linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)',
                      color: 'white',
                      boxShadow: (theme) => theme.palette.mode === 'light'
                        ? '0 8px 24px rgba(185, 28, 28, 0.25)'
                        : '0 8px 24px rgba(185, 28, 28, 0.4)',
                      transition: 'all 0.3s ease',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: (theme) => theme.palette.mode === 'light'
                          ? '0 12px 32px rgba(185, 28, 28, 0.35)'
                          : '0 12px 32px rgba(185, 28, 28, 0.5)',
                      }
                    }}
                  >
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar 
                        sx={{ 
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                          width: 56,
                          height: 56,
                          border: '3px solid rgba(255, 255, 255, 0.3)'
                        }}
                      >
                        <PersonIcon sx={{ fontSize: 32 }} />
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 600, letterSpacing: 1 }}>
                          President
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>
                          {profile.president}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>

                  {/* Vice Presidents */}
                  <Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700, 
                        mb: 3, 
                        color: '#991b1b',
                        fontSize: '1.25rem'
                      }}
                    >
                      Vice Presidents
                    </Typography>
                    <Stack spacing={2}>
                      {profile.vicePresidents.map((vp, index) => (
                        <Box
                          key={index}
                          sx={{
                            p: 3,
                            borderRadius: 3,
                            border: (theme) => `2px solid ${alpha('#dc2626', 0.3)}`,
                            bgcolor: (theme) => theme.palette.mode === 'light'
                              ? 'rgba(220, 38, 38, 0.04)'
                              : 'rgba(220, 38, 38, 0.08)',
                            transition: 'all 0.3s ease',
                            boxShadow: (theme) => theme.palette.mode === 'light'
                              ? '0 2px 8px rgba(220, 38, 38, 0.08)'
                              : '0 2px 8px rgba(220, 38, 38, 0.15)',
                            '&:hover': {
                              bgcolor: (theme) => theme.palette.mode === 'light'
                                ? 'rgba(220, 38, 38, 0.08)'
                                : 'rgba(220, 38, 38, 0.12)',
                              transform: 'translateX(8px)',
                              borderColor: '#991b1b',
                              boxShadow: (theme) => theme.palette.mode === 'light'
                                ? '0 4px 16px rgba(220, 38, 38, 0.15)'
                                : '0 4px 16px rgba(220, 38, 38, 0.25)',
                            }
                          }}
                        >
                          <Stack direction="row" spacing={2} alignItems="center">
                            <Avatar 
                              sx={{ 
                                bgcolor: '#dc2626',
                                width: 40,
                                height: 40
                              }}
                            >
                              <PersonIcon />
                            </Avatar>
                            <Typography variant="h6" sx={{ fontWeight: 600, color: '#991b1b' }}>
                              {vp}
                            </Typography>
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </DashboardLayout>
  );
}
