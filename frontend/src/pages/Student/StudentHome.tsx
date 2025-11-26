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
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import SpaIcon from '@mui/icons-material/Spa';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import PageContainer from './components/PageContainer';
import { getAllEvents, type Event } from '../../api/events';

const heroImage = 'https://www.sphinxglass.com/wp-content/uploads/2023/10/Screen-Shot-2023-10-08-at-3.36.26-PM-1.png';

const heroFilters = [
  { label: 'Day trips', path: '/events' },
  { label: 'Foodie picks', path: '/vendor-polls' },
  { label: 'Outdoor thrills', path: '/court-schedules' },
  { label: 'Wellness', path: '/gym-schedule' },
];

const DISPLAY_EVENT_TYPES = ['trip', 'workshop', 'bazaar', 'booth'] as const;
type DisplayEventType = typeof DISPLAY_EVENT_TYPES[number];

const isDisplayEventType = (value: Event['eventType']): value is DisplayEventType =>
  DISPLAY_EVENT_TYPES.includes(value as DisplayEventType);

export default function StudentHome() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [eventsLoading, setEventsLoading] = React.useState(true);
  const [eventsError, setEventsError] = React.useState<string | null>(null);
  const [categorizedEvents, setCategorizedEvents] = React.useState<Record<DisplayEventType, Event[]>>({
    trip: [],
    workshop: [],
    bazaar: [],
    booth: [],
  });
  const [selectedEvent, setSelectedEvent] = React.useState<Event | null>(null);
  const [draggingType, setDraggingType] = React.useState<DisplayEventType | null>(null);
  const scrollContainersRef = React.useRef<Record<DisplayEventType, HTMLDivElement | null>>({
    trip: null,
    workshop: null,
    bazaar: null,
    booth: null,
  });
  const dragStateRef = React.useRef<{
    type: DisplayEventType | null;
    pointerId: number | null;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ type: null, pointerId: null, startX: 0, scrollLeft: 0, moved: false });
  const dragBlockClickRef = React.useRef(false);

  const clearActiveFocus = React.useCallback(() => {
    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        active.blur();
      }
    });
  }, []);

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
        const grouped: Record<DisplayEventType, Event[]> = {
          trip: [],
          workshop: [],
          bazaar: [],
          booth: [],
        };
        events.forEach((eventItem) => {
          if (isDisplayEventType(eventItem.eventType)) {
            grouped[eventItem.eventType].push(eventItem);
          }
        });
        setCategorizedEvents(grouped);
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

  const campusSpotlights = React.useMemo(() => {
    const list = [] as Array<{
      title: string;
      detail: string;
      icon: React.ReactNode;
      event?: Event;
      fallbackPath?: string;
    }>;

    categorizedEvents.bazaar.slice(0, 1).forEach((bazaar) => {
      list.push({
        title: bazaar.eventName,
        detail: `${formatDateRange(bazaar.startTime, bazaar.endTime)} · ${bazaar.location || 'On campus'}`,
        icon: <DirectionsBikeIcon fontSize="small" />,
        event: bazaar,
      });
    });

    categorizedEvents.booth.slice(0, 1).forEach((booth) => {
      list.push({
        title: booth.eventName,
        detail: `${formatDateRange(booth.startTime, booth.endTime)} · ${booth.location || 'Student hub'}`,
        icon: <SpaIcon fontSize="small" />,
        event: booth,
      });
    });

    return list.length
      ? list
      : ([
          {
            title: 'Pitch & Serve finals',
            detail: 'Vendor showdown with tastings + live judging.',
            icon: <DirectionsBikeIcon fontSize="small" />,
            fallbackPath: '/vendor-polls',
          },
          {
            title: 'After Hours rooftop sessions',
            detail: 'Live DJ, open-air cinema, and art pop-ups.',
            icon: <SpaIcon fontSize="small" />,
            fallbackPath: '/events',
          },
        ] as Array<{
          title: string;
          detail: string;
          icon: React.ReactNode;
          event?: Event;
          fallbackPath?: string;
        }>);
  }, [categorizedEvents, formatDateRange]);

  const setScrollContainerRef = React.useCallback(
    (eventType: DisplayEventType) => (node: HTMLDivElement | null) => {
      scrollContainersRef.current[eventType] = node;
    },
    [],
  );

  const handlePointerDown = React.useCallback(
    (eventType: DisplayEventType) => (event: React.PointerEvent<HTMLDivElement>) => {
      const container = scrollContainersRef.current[eventType];
      if (!container) return;
      dragBlockClickRef.current = false;
      dragStateRef.current = {
        type: eventType,
        pointerId: event.pointerId,
        startX: event.clientX,
        scrollLeft: container.scrollLeft,
        moved: false,
      };
      setDraggingType(eventType);
    },
    [],
  );

  const handlePointerMove = React.useCallback(
    (eventType: DisplayEventType) => (event: React.PointerEvent<HTMLDivElement>) => {
      const dragState = dragStateRef.current;
      if (dragState.type !== eventType) return;
      const container = scrollContainersRef.current[eventType];
      if (!container) return;
      const deltaX = event.clientX - dragState.startX;
      if (!dragState.moved && Math.abs(deltaX) > 3) {
        dragState.moved = true;
        dragBlockClickRef.current = true;
      }
      container.scrollLeft = dragState.scrollLeft - deltaX;
    },
    [],
  );

  const endDrag = React.useCallback(
    (eventType: DisplayEventType) => () => {
      const dragState = dragStateRef.current;
      if (dragState.type !== eventType) return;
      dragStateRef.current = { type: null, pointerId: null, startX: 0, scrollLeft: 0, moved: false };
      setDraggingType(null);
      if (dragBlockClickRef.current) {
        window.setTimeout(() => {
          dragBlockClickRef.current = false;
        }, 120);
      }
    },
    [],
  );

  const renderEventSection = React.useCallback(
    (title: string, events: Event[], eventType: DisplayEventType, emptyMessage: string) => {
      const handleCardClick = (eventItem: Event) => {
        if (dragBlockClickRef.current) {
          return;
        }
        setSelectedEvent(eventItem);
      };
      return (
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
            <Box sx={{ position: 'relative', overflow: 'hidden' }}>
              <Box
                ref={setScrollContainerRef(eventType)}
                onPointerDown={handlePointerDown(eventType)}
                onPointerMove={handlePointerMove(eventType)}
                onPointerUp={endDrag(eventType)}
                onPointerLeave={endDrag(eventType)}
                onPointerCancel={endDrag(eventType)}
                sx={{
                  display: 'flex',
                  gap: 2,
                  overflowX: 'auto',
                  pb: 1,
                  pr: 1,
                  pl: 1,
                  touchAction: 'pan-y',
                  cursor: draggingType === eventType ? 'grabbing' : 'grab',
                  userSelect: draggingType === eventType ? 'none' : 'auto',
                  WebkitMaskImage: events.length > 1
                    ? 'linear-gradient(90deg, transparent 0px, #000 60px, #000 calc(100% - 60px), transparent 100%)'
                    : undefined,
                  maskImage: events.length > 1
                    ? 'linear-gradient(90deg, transparent 0px, #000 60px, #000 calc(100% - 60px), transparent 100%)'
                    : undefined,
                  '&::-webkit-scrollbar': {
                    height: 8,
                  },
                  '&::-webkit-scrollbar-thumb': {
                    bgcolor: (theme) => alpha(theme.palette.text.primary, 0.25),
                    borderRadius: 999,
                  },
                }}
              >
                {events.map((eventItem) => (
                  <Card
                    key={eventItem._id}
                    sx={{
                      minWidth: { xs: 260, sm: 300 },
                      maxWidth: 320,
                      borderRadius: 3,
                      flex: '0 0 auto',
                      border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.3)}`,
                      bgcolor: (theme) =>
                        theme.palette.mode === 'light'
                          ? alpha(theme.palette.background.paper, 0.98)
                          : alpha(theme.palette.background.paper, 0.93),
                      color: 'text.primary',
                      boxShadow: (theme) => theme.shadows[1],
                      transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease, background-color 150ms ease',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: (theme) => `0 12px 30px ${alpha(theme.palette.primary.main, 0.16)}`,
                        borderColor: (theme) => theme.palette.primary.main,
                        bgcolor: (theme) =>
                          theme.palette.mode === 'light'
                            ? alpha(theme.palette.primary.main, 0.18)
                            : alpha(theme.palette.primary.main, 0.32),
                      },
                      '&:focus-within': {
                        borderColor: (theme) => theme.palette.primary.main,
                        boxShadow: (theme) => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.24)}`,
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => handleCardClick(eventItem)}
                      sx={{
                        alignItems: 'stretch',
                        borderRadius: 3,
                        outline: 'none',
                        transition: 'background-color 120ms ease',
                        '&:hover': {
                          backgroundColor: 'transparent',
                        },
                        '& .MuiCardActionArea-focusHighlight': {
                          opacity: 0,
                        },
                        '&.Mui-focusVisible': {
                          boxShadow: (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.4)}`,
                          borderRadius: 3,
                        },
                      }}
                    >
                      <CardMedia
                        component="div"
                        sx={{
                          height: 160,
                          borderTopLeftRadius: 12,
                          borderTopRightRadius: 12,
                          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.55)), url(${getEventImage(eventItem.eventType)})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      />
                      <CardContent>
                        <Chip
                          label={eventItem.eventType.toUpperCase()}
                          size="small"
                          sx={{
                            mb: 1,
                            fontWeight: 600,
                            letterSpacing: 0.5,
                            bgcolor: (theme) =>
                              theme.palette.mode === 'light'
                                ? alpha(theme.palette.primary.main, 0.12)
                                : alpha(theme.palette.primary.light, 0.35),
                            color: (theme) =>
                              theme.palette.mode === 'light'
                                ? theme.palette.primary.main
                                : theme.palette.primary.contrastText,
                            border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
                          }}
                        />
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 600 }}
                          noWrap
                          title={eventItem.eventName}
                        >
                          {eventItem.eventName}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                          <PlaceRoundedIcon fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary" noWrap title={eventItem.location}>
                            {eventItem.location || 'Venue TBA'}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <CalendarMonthRoundedIcon fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary">
                            {formatDateRange(eventItem.startTime, eventItem.endTime)}
                          </Typography>
                        </Stack>
                        <Typography
                          variant="body2"
                          sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                          color="text.secondary"
                        >
                          {truncate(eventItem.description, 140)}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Box>
            </Box>
          )}
        </Box>
      );
    },
    [draggingType, endDrag, eventsLoading, formatDateRange, getEventImage, handlePointerDown, handlePointerMove, navigate, setScrollContainerRef, truncate],
  );

  const requiresRegistration = React.useCallback(
    (eventType: Event['eventType']) => eventType === 'trip' || eventType === 'workshop',
    [],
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

            <Stack
              direction="row"
              flexWrap="wrap"
              gap={1}
              sx={(theme) => ({
                '& .MuiChip-root': {
                  bgcolor:
                    theme.palette.mode === 'light'
                      ? alpha(theme.palette.common.white, 0.95)
                      : alpha(theme.palette.common.white, 0.18),
                  color: theme.palette.mode === 'light' ? theme.palette.text.primary : theme.palette.common.white,
                  border: `1px solid ${
                    theme.palette.mode === 'light'
                      ? alpha(theme.palette.primary.main, 0.2)
                      : alpha(theme.palette.common.white, 0.35)
                  }`,
                  transition: 'border-color 120ms ease, background-color 120ms ease, color 120ms ease, box-shadow 120ms ease',
                  '&:hover, &.Mui-focusVisible': {
                    bgcolor:
                      theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.light, 0.25)
                        : alpha(theme.palette.primary.light, 0.35),
                    color: theme.palette.mode === 'light' ? theme.palette.primary.main : theme.palette.common.white,
                    borderColor: theme.palette.primary.main,
                    boxShadow: (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.25)}`,
                  },
                },
              })}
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
          categorizedEvents.trip,
          'trip',
          'No upcoming trips are published yet. Check back soon to reserve a seat.',
        )}

        {renderEventSection(
          'Hands-on workshops',
          categorizedEvents.workshop,
          'workshop',
          'Faculty and student workshops will appear here as soon as they go live.',
        )}

        {renderEventSection(
          'Campus bazaars',
          categorizedEvents.bazaar,
          'bazaar',
          'Bazaars and pop-up markets will show here once scheduled for the semester.',
        )}

        {renderEventSection(
          'Booths & pop-up hubs',
          categorizedEvents.booth,
          'booth',
          'Student and vendor booths will appear here as soon as they open for registration.',
        )}

        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
            Campus moments you can’t miss
          </Typography>
          <Grid container spacing={3}>
            {campusSpotlights.map((spotlight) => (
              <Grid size={{ xs: 12, md: 6 }} key={spotlight.title}>
                <Card sx={{ borderRadius: 3 }}>
                  <CardActionArea
                    onClick={() => {
                      if (spotlight.event) {
                        setSelectedEvent(spotlight.event);
                        return;
                      }
                      if (spotlight.fallbackPath) {
                        navigate(spotlight.fallbackPath);
                      }
                    }}
                  >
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
              </Grid>
            ))}
          </Grid>
        </Box>

        <Box
          component="footer"
          sx={{
            mt: 6,
            pt: 4,
            pb: 4,
            borderTop: (theme) => `1px solid ${theme.palette.divider}`,
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
          >
            <Box>
              <Typography variant="subtitle2" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                Event Horizon · Student life office
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Crafted for GUC students to explore trips, bazaars, workshops, and pop-up booths all semester long.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                component="a"
                href="mailto:studentlife@guc.edu.eg"
              >
                Contact support
              </Button>
              <Button variant="contained" color="primary" onClick={() => navigate('/events')}>
                Browse all events
              </Button>
            </Stack>
          </Stack>
        </Box>

        {selectedEvent ? (
          <Dialog
            open
            onClose={() => {
              setSelectedEvent(null);
              clearActiveFocus();
            }}
            maxWidth="sm"
            fullWidth
          >
            <DialogTitle>{selectedEvent.eventName}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Chip label={selectedEvent.eventType.toUpperCase()} size="small" sx={{ alignSelf: 'flex-start' }} />
                <Typography variant="body1" color="text.primary">
                  {selectedEvent.description || 'Details for this experience will be shared soon.'}
                </Typography>
                <Divider />
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <CalendarMonthRoundedIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {formatDateRange(selectedEvent.startTime, selectedEvent.endTime)}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <PlaceRoundedIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {selectedEvent.location || 'Location TBA'}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    Host: {selectedEvent.ownerId?.name ?? 'Student Life Office'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Registration deadline:{' '}
                    {selectedEvent.registrationDeadline
                      ? formatDateRange(selectedEvent.registrationDeadline)
                      : 'Not announced'}
                  </Typography>
                </Stack>
                <Alert severity={requiresRegistration(selectedEvent.eventType) ? 'warning' : 'success'}>
                  {requiresRegistration(selectedEvent.eventType)
                    ? 'Registration is required. Reserve your seat before the deadline to secure a spot.'
                    : 'No registration required. Drop by the venue during the scheduled time.'}
                </Alert>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => {
                  setSelectedEvent(null);
                  clearActiveFocus();
                }}
              >
                Close
              </Button>
              <Button
                variant="contained"
                onClick={() => {
                  setSelectedEvent(null);
                  clearActiveFocus();
                  navigate(`/events?eventType=${selectedEvent.eventType}`);
                }}
              >
                View similar events
              </Button>
            </DialogActions>
          </Dialog>
        ) : null}
      </Stack>
    </PageContainer>
  );
}