import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import PageContainer from './components/PageContainer';
import { ManageTrips } from '../../components/ManageTrips/ManageTrips';
import { getAllEvents, type Trip, type Event } from '../../api/events';

export default function TripsManagement() {
  const navigate = useNavigate();
  const [showManageTrips, setShowManageTrips] = React.useState(false);
  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = React.useState<Trip | null>(null);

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

  return (
    <PageContainer
      title="Trips Management"
      breadcrumbs={[
        { title: 'Dashboard', href: '/events-office' },
        { title: 'Trips' }
      ]}
      actions={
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
      }
    >
      <Grid container spacing={3}>
        {trips.length === 0 ? (
          <Grid size={12}>
            <Card
              sx={{
                backdropFilter: 'blur(16px)',
                background: (theme) => theme.palette.mode === 'dark'
                  ? 'rgba(30, 20, 50, 0.35)'
                  : 'rgba(255, 255, 255, 0.35)',
                border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                  ? 'rgba(167, 139, 250, 0.2)' 
                  : 'rgba(167, 139, 250, 0.3)'}`,
                borderRadius: 3,
                textAlign: 'center',
                py: 8,
              }}
            >
              <CardContent>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No trips available
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Create your first trip to get started
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          trips.map((trip) => {
            const start = trip.startTime ? new Date(trip.startTime) : null;
            const isPast = start ? start.getTime() < Date.now() : false;
            
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={trip._id}>
                <Card
                  sx={{
                    height: '100%',
                    backdropFilter: 'blur(16px)',
                    background: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(30, 20, 50, 0.35)'
                      : 'rgba(255, 255, 255, 0.35)',
                    border: (theme) => `1px solid ${theme.palette.mode === 'dark' 
                      ? 'rgba(167, 139, 250, 0.2)' 
                      : 'rgba(167, 139, 250, 0.3)'}`,
                    borderRadius: 3,
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: 'primary.main',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(167, 139, 250, 0.3)'
                        : '0 8px 32px rgba(167, 139, 250, 0.2)',
                    },
                  }}
                >
                  <CardContent>
                    <Stack spacing={1.5}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            fontWeight: 600,
                            flex: 1,
                          }}
                        >
                          {trip.eventName}
                        </Typography>
                        {isPast && (
                          <Chip 
                            label="Past" 
                            size="small" 
                            color="default"
                            sx={{ opacity: 0.7 }}
                          />
                        )}
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        📍 {trip.location}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        📅 {start ? start.toLocaleString() : 'N/A'}
                      </Typography>
                      <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>
                        💰 ${trip.price ?? 'N/A'}
                      </Typography>
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<EditIcon />}
                        disabled={isPast}
                        onClick={() => {
                          if (!isPast) {
                            setSelectedTrip(trip);
                            setShowManageTrips(true);
                          }
                        }}
                        sx={{
                          mt: 1,
                          background: (theme) => !isPast 
                            ? `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`
                            : undefined,
                          boxShadow: 'none',
                          '&:hover': {
                            boxShadow: (theme) => !isPast 
                              ? `0 4px 16px ${theme.palette.primary.main}50`
                              : undefined,
                          },
                        }}
                      >
                        {isPast ? 'Cannot Edit' : 'Edit Trip'}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })
        )}
      </Grid>

      {showManageTrips && (
        <ManageTrips
          isOpen={showManageTrips}
          selectedTrip={selectedTrip}
          onClose={() => {
            setShowManageTrips(false);
            setSelectedTrip(null);
            fetchTrips();
          }}
        />
      )}
    </PageContainer>
  );
}
