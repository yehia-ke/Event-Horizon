import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Grid,
  Alert,
  Stack,
  Divider
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { getAllEvents } from '../../../api/events';
import { getCurrentUser } from '../../../api/user';

export default function MyAWGEvents() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const [allEvents, currentUser] = await Promise.all([
        getAllEvents(),
        getCurrentUser()
      ]);
      
      // Get user ID - it's stored as 'id' not '_id'
      const currentUserId = String(currentUser?.id || '');
      
      // Filter only AWG events created by current user
      // ownerId is populated as an object, so we need to access ownerId._id
      const myAwgEvents = allEvents.filter((event: any) => {
        const isAWGEvent = event.eventType === 'awg_event';
        // Handle both cases: ownerId as string or as object with _id
        const eventOwnerId = typeof event.ownerId === 'object' 
          ? String(event.ownerId?._id || '') 
          : String(event.ownerId || '');
        const match = eventOwnerId === currentUserId;
        
        return isAWGEvent && match;
      });
      setEvents(myAwgEvents);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error && 'response' in err 
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message
        : 'Failed to fetch events';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'published':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Box>
        <Typography>Loading your events...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
        My Event Requests
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {events.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
          <EventIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No events yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Create your first event using the form above
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {events.map((event) => (
            <Grid item xs={12} key={event._id}>
              <Card
                sx={{
                  borderRadius: 3,
                  transition: 'all 0.3s',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4
                  }
                }}
              >
                <CardContent>
                  <Stack spacing={2}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {event.eventName}
                      </Typography>
                      <Chip
                        label={event.status}
                        color={getStatusColor(event.status)}
                        size="small"
                        sx={{ textTransform: 'capitalize' }}
                      />
                    </Box>

                    <Typography variant="body2" color="text.secondary">
                      {event.description}
                    </Typography>

                    <Divider />

                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <LocationOnIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                          <Typography variant="body2">{event.location}</Typography>
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <EventIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                          <Typography variant="body2">
                            {formatDate(event.startTime)}
                          </Typography>
                        </Box>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <AccessTimeIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                          <Typography variant="body2">
                            Deadline: {formatDate(event.registrationDeadline)}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <PeopleIcon sx={{ fontSize: 18, mr: 1, color: 'text.secondary' }} />
                          <Typography variant="body2">
                            {event.participants?.length || 0} / {event.capacity} participants
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>

                    {event.status === 'pending' && (
                      <Alert severity="info" sx={{ mt: 1 }}>
                        Your event is pending approval from the Events Office
                      </Alert>
                    )}

                    {event.status === 'approved' && (
                      <Alert severity="success" sx={{ mt: 1 }}>
                        Your event has been approved and is now visible to all users!
                      </Alert>
                    )}

                    {event.status === 'published' && (
                      <Alert severity="success" sx={{ mt: 1 }}>
                        Your event is published and accepting registrations!
                      </Alert>
                    )}

                    {event.status === 'rejected' && (
                      <Alert severity="error" sx={{ mt: 1 }}>
                        Your event was rejected. Please contact the Events Office for more information.
                      </Alert>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
