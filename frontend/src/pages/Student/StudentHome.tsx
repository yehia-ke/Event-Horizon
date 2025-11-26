import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid2';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import SearchIcon from '@mui/icons-material/Search';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import LandscapeIcon from '@mui/icons-material/Landscape';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import SpaIcon from '@mui/icons-material/Spa';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import PageContainer from './components/PageContainer';
import MyFavorites from '../../components/MyFavorites/MyFavorites';
import { getAllEvents, type Event } from '../../api/events';

const heroImage = 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1800&q=80';

const travelStoriesFallback = [
  {
    title: 'Campus tastemakers guide',
    description: 'The ultimate checklist for late-night bites, brunch hangouts, and coffee labs loved by students.',
    highlights: ['12 tasting stops', 'Map for each budget', 'Verified by 400+ voters'],
    icon: <LocalDiningIcon />,
    path: '/vendor-polls',
  },
  {
    title: 'Adventure and adrenaline',
    description: 'Kayak meetups, dune excursions, and pop-up hikes powered by the outdoor society.',
    highlights: ['Campus to coast transport', 'Gear rentals covered', 'Certified guides'],
    icon: <LandscapeIcon />,
    path: '/events',
  },
];

const heroFilters = [
  { label: 'Day trips', path: '/events' },
  { label: 'Foodie picks', path: '/vendor-polls' },
  { label: 'Outdoor thrills', path: '/court-schedules' },
  { label: 'Wellness', path: '/gym-schedule' },
];

export default function StudentHome() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [eventsLoading, setEventsLoading] = React.useState(true);
  const [eventsError, setEventsError] = React.useState<string | null>(null);
  const [categorizedEvents, setCategorizedEvents] = React.useState<{
    trips: Event[];
    workshops: Event[];
    bazaars: Event[];
    booths: Event[];
  }>({ trips: [], workshops: [], bazaars: [], booths: [] });

  const eventImages: Record<string, string> = React.useMemo(
    () => ({
      trip: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      workshop: 'https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=1200&q=80',
      bazaar: 'https://images.unsplash.com/photo-1504753793650-d4a2b783c15e?auto=format&fit=crop&w=1200&q=80',
      booth: 'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=1200&q=80',
      default: heroImage,
    }),
    [],
  );

  React.useEffect(() => {
    let isMounted = true;
    const fetchEvents = async () => {
      try {
        setEventsLoading(true);
        const events = await getAllEvents({ archived: false, sortBy: 'date:asc' });
        if (!isMounted) return;
        setCategorizedEvents({
          trips: events.filter((event) => event.eventType === 'trip'),
          workshops: events.filter((event) => event.eventType === 'workshop'),
          bazaars: events.filter((event) => event.eventType === 'bazaar'),
          booths: events.filter((event) => event.eventType === 'booth'),
        });
        setEventsError(null);
      } catch (error) {
        console.error('Failed to load events', error);
        if (isMounted) {
          setEventsError('We could not load campus experiences right now. Please try again in a moment.');
        }
      } finally {
        if (isMounted) {
          setEventsLoading(false);
        }
      }
    };
    fetchEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  const truncate = React.useCallback((value?: string, length = 120) => {
    if (!value) return 'Details coming soon. Check back for more info.';
    return value.length > length ? `${value.slice(0, length)}…` : value;
  }, []);

  const formatDateRange = React.useCallback((start?: string, end?: string) => {
    if (!start) return 'Date TBA';
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : undefined;
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    const startLabel = Number.isNaN(startDate.valueOf()) ? 'Date TBA' : startDate.toLocaleDateString(undefined, opts);
    if (!endDate || Number.isNaN(endDate.valueOf())) {
      return startLabel;
    }
    return `${startLabel} – ${endDate.toLocaleDateString(undefined, opts)}`;
  }, []);

  const getEventImage = React.useCallback(
    (eventType: Event['eventType']) => eventImages[eventType] ?? eventImages.default,
    [eventImages],
  );

  const handleSearch = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const query = searchQuery.trim();
      navigate(query ? `/events?query=${encodeURIComponent(query)}` : '/events');
    },
    [navigate, searchQuery],
  );

  const travelStories = React.useMemo(() => {
    const stories = [] as Array<{
      title: string;
      description: string;
      highlights: string[];
      icon: React.ReactNode;
      path: string;
    }>;

    if (categorizedEvents.workshops.length) {
      const nextWorkshop = categorizedEvents.workshops[0];
      stories.push({
        title: `${nextWorkshop.eventName} insights`,
        description: truncate(nextWorkshop.description, 140),
        highlights: [
          `Hosted by ${nextWorkshop.ownerId?.name ?? 'faculty'}`,
          formatDateRange(nextWorkshop.startTime, nextWorkshop.endTime),
          nextWorkshop.location || 'On campus',
        ],
        icon: <LocalDiningIcon />,
        path: '/events?eventType=workshop',
      });
    }

    if (categorizedEvents.trips.length) {
      const featuredTrip = categorizedEvents.trips[0];
      stories.push({
        title: `${featuredTrip.eventName} travel brief`,
        description: truncate(featuredTrip.description, 140),
        highlights: [
          `Departs ${formatDateRange(featuredTrip.startTime, featuredTrip.endTime)}`,
          featuredTrip.location || 'Destination TBD',
          `${featuredTrip.participants?.length ?? 0} registered classmates`,
        ],
        icon: <LandscapeIcon />,
        path: '/events?eventType=trip',
      });
    }

    return stories.length ? stories : travelStoriesFallback;
  }, [categorizedEvents, formatDateRange, truncate]);

  const campusSpotlights = React.useMemo(() => {
    const list = [] as Array<{
      title: string;
      detail: string;
      icon: React.ReactNode;
      path: string;
    }>;

    categorizedEvents.bazaars.slice(0, 1).forEach((bazaar) => {
      list.push({
        title: bazaar.eventName,
        detail: `${formatDateRange(bazaar.startTime, bazaar.endTime)} · ${bazaar.location || 'On campus'}`,
        icon: <DirectionsBikeIcon fontSize="small" />,
        path: '/events?eventType=bazaar',
      });
    });

    categorizedEvents.booths.slice(0, 1).forEach((booth) => {
      list.push({
        title: booth.eventName,
        detail: `${formatDateRange(booth.startTime, booth.endTime)} · ${booth.location || 'Student hub'}`,
        icon: <SpaIcon fontSize="small" />,
        path: '/events?eventType=booth',
      });
    });

    return list.length ? list : [
      {
        title: 'Pitch & Serve finals',
        detail: 'Vendor showdown with tastings + live judging.',
        icon: <DirectionsBikeIcon fontSize="small" />,
        path: '/vendor-polls',
      },
      {
        title: 'After Hours rooftop sessions',
        detail: 'Live DJ, open-air cinema, and art pop-ups.',
        icon: <SpaIcon fontSize="small" />,
        path: '/events',
      },
    ];
  }, [categorizedEvents, formatDateRange]);

  const renderEventSection = React.useCallback(
    (title: string, events: Event[], eventType: Event['eventType'], emptyMessage: string) => (
      <Box>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', md: 'center' }}
          sx={{ mb: 2 }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          <Button onClick={() => navigate(`/events?eventType=${eventType}`)}>
            View all {title.toLowerCase()}
          </Button>
        </Stack>
        {eventsLoading ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <CircularProgress size={32} />
          </Box>
        ) : events.length === 0 ? (
          <Alert severity="info">{emptyMessage}</Alert>
        ) : (
          <Grid container spacing={3}>
            {events.slice(0, 4).map((event) => (
              <Grid size={{ xs: 12, sm: 6, md: 3 }} key={event._id}>
                <Card sx={{ height: '100%', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                  <CardActionArea
                    onClick={() => navigate(`/events?eventType=${eventType}`)}
                    sx={{ flexGrow: 1, alignItems: 'stretch' }}
                  >
                    <CardMedia
                      component="div"
                      sx={{
                        height: 160,
                        backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.55)), url(${getEventImage(event.eventType)})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                    <CardContent>
                      <Chip
                        label={event.eventType.toUpperCase()}
                        size="small"
                        sx={{ mb: 1 }}
                      />
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {event.eventName}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                        <PlaceRoundedIcon fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          {event.location || 'Venue TBA'}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CalendarMonthRoundedIcon fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          {formatDateRange(event.startTime, event.endTime)}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ mt: 1 }} color="text.secondary">
                        {truncate(event.description, 90)}
                      </Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    ),
    [eventsLoading, formatDateRange, getEventImage, navigate, truncate],
  );

  return (
    <PageContainer
      title="Plan your perfect campus escape"
      breadcrumbs={[{ title: 'Dashboard' }, { title: 'Discover' }]}
    >
      <Stack spacing={4}>
        <Box
          sx={{
            position: 'relative',
            borderRadius: 4,
            overflow: 'hidden',
            minHeight: 360,
            backgroundImage: `linear-gradient(120deg, rgba(0, 91, 65, 0.65), rgba(0, 0, 0, 0.4)), url(${heroImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: 'common.white',
          }}
        >
          <Stack spacing={3} sx={{ p: { xs: 3, md: 6 }, maxWidth: 520 }}>
            <Typography variant="overline" sx={{ letterSpacing: 2 }}>
              Inspired by TripAdvisor
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              Stay curious. See what GUC students are booking next.
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.92 }}>
              Browse trending retreats, food adventures, and community-run events tailored for your calendar.
            </Typography>

            <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <TextField
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search for a city, experience, or host"
                variant="outlined"
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                  sx: {
                    borderRadius: 999,
                    bgcolor: 'rgba(255,255,255,0.9)',
                  },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                sx={{ px: 4, borderRadius: 999 }}
              >
                Explore
              </Button>
            </Box>

            <Stack direction="row" flexWrap="wrap" gap={1}
              sx={{
                '& .MuiChip-root': {
                  bgcolor: 'rgba(255,255,255,0.15)',
                  color: 'inherit',
                  border: '1px solid rgba(255,255,255,0.3)',
                },
              }}
            >
              {heroFilters.map((filter) => (
                <Chip
                  key={filter.label}
                  label={filter.label}
                  onClick={() => navigate(filter.path)}
                />
              ))}
            </Stack>
          </Stack>
        </Box>

        {eventsError ? (
          <Alert severity="warning">{eventsError}</Alert>
        ) : null}

        {renderEventSection(
          'Trips & retreats',
          categorizedEvents.trips,
          'trip',
          'No upcoming trips are published yet. Check back soon to reserve a seat.',
        )}

        {renderEventSection(
          'Hands-on workshops',
          categorizedEvents.workshops,
          'workshop',
          'Faculty and student workshops will appear here as soon as they go live.',
        )}

        {renderEventSection(
          'Campus bazaars',
          categorizedEvents.bazaars,
          'bazaar',
          'Bazaars and pop-up markets will show here once scheduled for the semester.',
        )}

        {renderEventSection(
          'Booths & pop-up hubs',
          categorizedEvents.booths,
          'booth',
          'Student and vendor booths will appear here as soon as they open for registration.',
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                Guides curated for you
              </Typography>
              {travelStories.map((story) => (
                <Paper
                  key={story.title}
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    bgcolor: 'background.paper',
                    border: (theme) => `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Stack direction="row" spacing={2} alignItems="flex-start">
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 2,
                        bgcolor: 'primary.light',
                        color: 'primary.contrastText',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {story.icon}
                    </Box>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {story.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {story.description}
                      </Typography>
                      <Stack spacing={1}>
                        {story.highlights.map((highlight) => (
                          <Stack key={highlight} direction="row" spacing={1} alignItems="center">
                            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
                            <Typography variant="body2">{highlight}</Typography>
                          </Stack>
                        ))}
                      </Stack>
                      <Button sx={{ mt: 2 }} onClick={() => navigate(story.path)}>
                        Open guide
                      </Button>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                Campus moments you can’t miss
              </Typography>
              {campusSpotlights.map((spotlight) => (
                <Card key={spotlight.title} sx={{ borderRadius: 3 }}>
                  <CardActionArea onClick={() => navigate(spotlight.path)}>
                    <CardContent>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            bgcolor: 'success.light',
                            color: 'success.contrastText',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {spotlight.icon}
                        </Box>
                        <Box>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {spotlight.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {spotlight.detail}
                          </Typography>
                        </Box>
                      </Stack>
                    </CardContent>
                  </CardActionArea>
                </Card>
              ))}
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Stack spacing={2}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Community favorites
          </Typography>
          <MyFavorites />
        </Stack>
      </Stack>
    </PageContainer>
  );
}