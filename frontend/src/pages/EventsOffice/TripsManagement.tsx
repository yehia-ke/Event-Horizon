import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import PageContainer from './components/PageContainer';
import { ManageTrips } from '../../components/ManageTrips/ManageTrips';
import { getAllEvents, type Trip, type Event } from '../../api/events';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import { useTheme } from '@mui/material/styles';

export default function TripsManagement() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [showManageTrips, setShowManageTrips] = React.useState(false);
  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = React.useState<Trip | null>(null);

  const tripImages = [
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80', // Paris
    'https://images.unsplash.com/photo-1513581166391-887a96ddeafd?auto=format&fit=crop&w=1200&q=80', // Santorini
    'https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=1200&q=80', // Bali
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80', // Mountains
    'https://images.unsplash.com/photo-1524850011238-e3d235c7d4c9?auto=format&fit=crop&w=1200&q=80', // Tokyo
    'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=1200&q=80', // Dubai
    'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1200&q=80', // Barcelona
    'https://images.unsplash.com/photo-1529963183134-61a90db47eaf?auto=format&fit=crop&w=1200&q=80', // Rome
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', // Beach
    'https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&w=1200&q=80', // Travel
  ];

  const getTripImage = (index: number) => {
    return tripImages[index % tripImages.length];
  };

  const fetchTrips = async () => {
    try {
      const response: Event[] = await getAllEvents();
      const onlyTrips = response.filter(
        (r): r is Trip => r.eventType === 'trip'
      );
      setTrips(onlyTrips);
    } catch (error) {
      console.error('Error fetching trips:', error);
    }
  };

  React.useEffect(() => {
    fetchTrips();
  }, []);

  const pageBg = theme.palette.mode === 'dark' ? '#05070a' : '#ffffff';

  return (
    <PageContainer
      title="Trips Management"
      actions={
        showManageTrips ? (
          <Button
            variant="contained"
            onClick={() => {
              setShowManageTrips(false);
              setSelectedTrip(null);
              fetchTrips();
            }}
            sx={{
              background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: (theme) => `0 4px 16px ${theme.palette.primary.main}50`,
              },
            }}
          >
            Back to Trips
          </Button>
        ) : (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setSelectedTrip(null);
              setShowManageTrips(true);
            }}
            sx={{
              background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: (theme) => `0 4px 16px ${theme.palette.primary.main}50`,
              },
            }}
          >
            Create Trip
          </Button>
        )
      }
    >
      {showManageTrips ? (
        <Dialog
          open={showManageTrips}
          onClose={() => {
            setShowManageTrips(false);
            setSelectedTrip(null);
          }}
          maxWidth="lg"
          fullWidth
          scroll='body'
          sx={{ '& .MuiDialog-container': { alignItems: 'center', justifyContent: 'center' } }}
          PaperProps={{ sx: { bgcolor: pageBg, borderRadius: 2, width: '100%', maxWidth: '960px' } }}
        >
          <DialogTitle sx={{ pb: 1, bgcolor: pageBg }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>{selectedTrip ? 'Edit Trip' : 'Create Trip'}</Typography>
              <Chip label="TRIP" size="small" sx={{ bgcolor: pageBg }} />
            </Stack>
          </DialogTitle>
          <DialogContent dividers sx={{ p: 0, bgcolor: pageBg, overflow: 'hidden', '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
            <Box sx={{ p: 3 }}>
              <ManageTrips
                isOpen={true}
                selectedTrip={selectedTrip}
                onClose={() => {
                  setShowManageTrips(false);
                  setSelectedTrip(null);
                  fetchTrips();
                }}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ bgcolor: pageBg }}>
            <Button onClick={() => { setShowManageTrips(false); setSelectedTrip(null); }} color="inherit">Close</Button>
          </DialogActions>
        </Dialog>
      ) : (
        (() => {
          const now = Date.now();
          const upcomingTrips = trips.filter(trip => {
            const start = trip.startTime ? new Date(trip.startTime) : null;
            return start && start.getTime() >= now;
          });
          const pastTrips = trips.filter(trip => {
            const start = trip.startTime ? new Date(trip.startTime) : null;
            return start && start.getTime() < now;
          });
          return (
            <>
              <Box mb={3}><Accordion defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6" fontWeight={700}>Upcoming Trips</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={3}>
                    {upcomingTrips.length === 0 ? (
                      <Grid size={12}>
                        <Card sx={{ backdropFilter: 'blur(16px)', background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30, 20, 50, 0.35)' : 'rgba(255, 255, 255, 0.35)', border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.2)' : 'rgba(167, 139, 250, 0.3)'}`, borderRadius: 3, textAlign: 'center', py: 8 }}>
                          <CardContent>
                            <Typography variant="h6" color="text.secondary" gutterBottom>No upcoming trips</Typography>
                            <Typography variant="body2" color="text.secondary">Create your first trip to get started</Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ) : (
                      upcomingTrips.map((trip, index) => {
                        const start = trip.startTime ? new Date(trip.startTime) : null;
                        return (
                          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={trip._id}>
                            <Card sx={{ 
                              height: 200, 
                              position: 'relative', 
                              overflow: 'hidden', 
                              borderRadius: 3, 
                              border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.2)}`, 
                              transition: 'all 0.3s ease', 
                              cursor: 'pointer',
                              '&:hover': { 
                                transform: 'translateY(-4px)',
                                borderColor: 'primary.main',
                                borderWidth: '2px', 
                                boxShadow: (theme) => theme.palette.mode === 'dark'
                                  ? `0 12px 48px ${theme.palette.primary.main}70`
                                  : `0 12px 48px ${theme.palette.primary.main}40`,
                                '& .trip-card-bg': { transform: 'scale(1.06)' } 
                              } 
                            }}>
                              <Box className="trip-card-bg" sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${getTripImage(index)})`, backgroundSize: 'cover', backgroundPosition: 'center', transition: 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                              <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.75) 100%)' }} />
                              <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', p: 1.5, color: 'common.white' }}>
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                  {/* No Past chip for upcoming */}
                                </Box>
                                <Stack spacing={0.75}>
                                  <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', color: 'common.white', textShadow: '0 2px 8px rgba(0,0,0,0.4)', lineHeight: 1.2 }}>{trip.eventName}</Typography>
                                  <Stack spacing={0.4}>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <PlaceRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.9)', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>{trip.location}</Typography>
                                    </Stack>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <CalendarMonthRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.9)', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>{start ? start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</Typography>
                                    </Stack>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <AttachMoneyRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'common.white', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>${trip.price ?? 'N/A'}</Typography>
                                    </Stack>
                                  </Stack>
                                  <IconButton size="small" color="primary" onClick={() => { setSelectedTrip(trip); setShowManageTrips(true); }} sx={{ mt: 0.25, bgcolor: (theme) => theme.palette.mode === 'light' ? 'common.white' : 'rgba(255, 255, 255, 0.95)', '&:hover': { bgcolor: (theme) => theme.palette.mode === 'light' ? 'rgba(255, 255, 255, 0.8)' : 'common.white' } }}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Stack>
                              </Box>
                            </Card>
                          </Grid>
                        );
                      })
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion></Box>
              <Box mb={3}><Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6" fontWeight={700}>Past Trips</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={3}>
                    {pastTrips.length === 0 ? (
                      <Grid size={12}>
                        <Card sx={{ backdropFilter: 'blur(16px)', background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30, 20, 50, 0.35)' : 'rgba(255, 255, 255, 0.35)', border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.2)' : 'rgba(167, 139, 250, 0.3)'}`, borderRadius: 3, textAlign: 'center', py: 8 }}>
                          <CardContent>
                            <Typography variant="h6" color="text.secondary" gutterBottom>No past trips</Typography>
                            <Typography variant="body2" color="text.secondary">No trips have ended yet</Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ) : (
                      pastTrips.map((trip, index) => {
                        const start = trip.startTime ? new Date(trip.startTime) : null;
                        return (
                          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={trip._id}>
                            <Card sx={{ 
                              height: 200, 
                              position: 'relative', 
                              overflow: 'hidden', 
                              borderRadius: 3, 
                              border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.2)}`, 
                              transition: 'all 0.3s ease', 
                              cursor: 'pointer',
                              '&:hover': { 
                                transform: 'translateY(-4px)',
                                borderColor: 'primary.main',
                                borderWidth: '2px', 
                                boxShadow: (theme) => theme.palette.mode === 'dark'
                                  ? `0 12px 48px ${theme.palette.primary.main}70`
                                  : `0 12px 48px ${theme.palette.primary.main}40`,
                                '& .trip-card-bg': { transform: 'scale(1.06)' } 
                              } 
                            }}>
                              <Box className="trip-card-bg" sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${getTripImage(index)})`, backgroundSize: 'cover', backgroundPosition: 'center', transition: 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                              <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.75) 100%)' }} />
                              <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', p: 1.5, color: 'common.white' }}>
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                  <Chip label="Past" size="small" sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', color: (theme) => theme.palette.mode === 'dark' ? 'common.white' : '#000000', '& .MuiChip-label': { color: (theme) => theme.palette.mode === 'dark' ? 'common.white !important' : '#000000 !important' }, backdropFilter: 'blur(8px)', fontWeight: 600 }} />
                                </Box>
                                <Stack spacing={0.75}>
                                  <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', color: 'common.white', textShadow: '0 2px 8px rgba(0,0,0,0.4)', lineHeight: 1.2 }}>{trip.eventName}</Typography>
                                  <Stack spacing={0.4}>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <PlaceRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.9)', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>{trip.location}</Typography>
                                    </Stack>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <CalendarMonthRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.9)', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>{start ? start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</Typography>
                                    </Stack>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <AttachMoneyRoundedIcon sx={{ fontSize: 14 }} />
                                      <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'common.white', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>${trip.price ?? 'N/A'}</Typography>
                                    </Stack>
                                  </Stack>
                                  {/* No Edit button for past trips */}
                                </Stack>
                              </Box>
                            </Card>
                          </Grid>
                        );
                      })
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion></Box>
            </>
          );
        })()
      )}
    </PageContainer>
  );
}
