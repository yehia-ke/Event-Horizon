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
import IconButton from '@mui/material/IconButton';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { alpha } from '@mui/material/styles';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import SpaIcon from '@mui/icons-material/Spa';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import PageContainer from './components/PageContainer';
import PaymentModal from '../../components/PaymentModal/PaymentModal';
import AWGManagement from './components/AWGManagement';
import { getAllEvents, getUserRegistrations, registerForEvent, type Event } from '../../api/events';
import { getCurrentUser, type CurrentUser } from '../../api/user';
import { getUserById } from '../../api/users';

const heroImage = 'https://www.sphinxglass.com/wp-content/uploads/2023/10/Screen-Shot-2023-10-08-at-3.36.26-PM-1.png';

const quickExploreCategories = [
  {
    label: 'Workshops',
    subtitle: 'Hands-on learning labs',
    eventType: 'workshop',
    image: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Trips',
    subtitle: 'Weekend adventures',
    eventType: 'trip',
    image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Bazaars',
    subtitle: 'Campus pop-up markets',
    eventType: 'bazaar',
    image: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Booths',
    subtitle: 'Student brand showcases',
    eventType: 'booth',
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Conferences',
    subtitle: 'Talks & panels',
    eventType: 'conference',
    image: 'https://images.unsplash.com/photo-1503428593586-e225b39bddfe?auto=format&fit=crop&w=1200&q=80',
  },
] as const;

const DISPLAY_EVENT_TYPES = ['trip', 'workshop', 'bazaar', 'booth'] as const;
const MAX_CARDS_PER_VIEW = 5;
type DisplayEventType = typeof DISPLAY_EVENT_TYPES[number];

const isDisplayEventType = (value: Event['eventType']): value is DisplayEventType =>
  DISPLAY_EVENT_TYPES.includes(value as DisplayEventType);

const chunkBy = <T,>(items: T[], size: number): T[][] => {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
};

type UserProfile = Event['ownerId'] & {
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
};

type ProfessorParticipantEntry =
  | string
  | {
    _id?: string | null;
    name?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
  }
  | UserProfile;

const formatUserDisplayName = (user: UserProfile | null, fallback = 'Unknown Host'): string => {
  if (!user) return fallback;
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  if (user.username) return user.username;
  return user.email || fallback;
};

const isLikelyObjectId = (id: string) => /^[0-9a-fA-F]{24}$/.test(id);

const normalizeEventKey = (name: string) => name.trim().toLowerCase();

const requiresRegistration = (type: string) => type === 'trip' || type === 'workshop';

const getEventPrice = (event: Event): number | null => {
  const price = (event as any).ticketPrice;
  if (typeof price === 'number') return price;
  return null;
};

const getEventImage = (type: string) => {
  switch (type) {
    case 'trip':
      return 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';
    case 'workshop':
      return 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=80';
    case 'bazaar':
      return 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=1200&q=80';
    case 'booth':
      return 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80';
    default:
      return 'https://images.unsplash.com/photo-1503428593586-e225b39bddfe?auto=format&fit=crop&w=1200&q=80';
  }
};

const formatDateRange = (start: string | Date, end?: string | Date) => {
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  if (!e) {
    return s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  if (s.toDateString() === e.toDateString()) {
    return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }
  return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
};

const truncate = (str: string | undefined, n: number) => {
  if (!str) return '';
  return str.length > n ? str.substr(0, n - 1) + '...' : str;
};

export default function ProfessorHome() {
  const navigate = useNavigate();
  const [events, setEvents] = React.useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = React.useState(true);
  const [eventsError, setEventsError] = React.useState<string | null>(null);
  const [currentUser, setCurrentUser] = React.useState<CurrentUser | null>(null);
  const [registeredEvents, setRegisteredEvents] = React.useState<Set<string>>(new Set());
  const [selectedEvent, setSelectedEvent] = React.useState<Event | null>(null);
  const [registrationFeedback, setRegistrationFeedback] = React.useState<{ eventId: string; type: 'success' | 'error' | 'warning'; message: string } | null>(null);
  const [registeringEventId, setRegisteringEventId] = React.useState<string | null>(null);
  const [pendingPayment, setPendingPayment] = React.useState<{ eventId: string; eventName: string; amount: number; registrationData: any } | null>(null);
  const [carouselIndex, setCarouselIndex] = React.useState<Record<string, number>>({});
  const [professorRoster, setProfessorRoster] = React.useState<string[]>([]);

  const clearActiveFocus = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  React.useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      try {
        const [allEvents, user, registrations] = await Promise.all([
          getAllEvents(),
          getCurrentUser(),
          getUserRegistrations(),
        ]);
        if (mounted) {
          setEvents(allEvents);
          setCurrentUser(user);
          const regSet = new Set<string>();
          (registrations as any[]).forEach((r: any) => {
            const key = normalizeEventKey(r.eventName);
            if (key) regSet.add(key);
          });
          setRegisteredEvents(regSet);
        }
      } catch (err) {
        if (mounted) {
          console.error('Failed to fetch data:', err);
          setEventsError('Could not load events. Please try again later.');
        }
      } finally {
        if (mounted) setEventsLoading(false);
      }
    };
    fetchData();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCarouselNav = (eventType: string, direction: 'prev' | 'next', totalPages: number) => {
    setCarouselIndex((prev) => {
      const current = prev[eventType] ?? 0;
      let nextIndex = current;
      if (direction === 'prev') {
        nextIndex = Math.max(0, current - 1);
      } else {
        nextIndex = Math.min(totalPages - 1, current + 1);
      }
      return { ...prev, [eventType]: nextIndex };
    });
  };

  const categorizedEvents = React.useMemo(() => {
    const groups: Record<DisplayEventType, Event[]> = {
      trip: [],
      workshop: [],
      bazaar: [],
      booth: [],
    };
    events.forEach((event) => {
      if (isDisplayEventType(event.eventType)) {
        groups[event.eventType].push(event);
      }
    });
    return groups;
  }, [events]);

  const campusSpotlights = React.useMemo(() => {
    const spots = [];
    if (categorizedEvents.trip.length > 0) {
      spots.push({
        title: 'Weekend Getaways',
        detail: 'Explore new destinations with student-organized trips.',
        icon: <DirectionsBikeIcon />,
        event: categorizedEvents.trip[0],
      });
    }
    if (categorizedEvents.workshop.length > 0) {
      spots.push({
        title: 'Skill Workshops',
        detail: 'Learn something new from faculty and peers.',
        icon: <SpaIcon />,
        event: categorizedEvents.workshop[0],
      });
    }
    if (spots.length === 0) {
      spots.push({
        title: 'Community Events',
        detail: 'Join the vibrant campus life.',
        icon: <SpaIcon />,
        fallbackPath: '/events',
      });
    }
    return spots;
  }, [categorizedEvents]);

  const resolveRegistrationFields = React.useCallback(async () => {
    if (!currentUser) return {};
    return {
      studentOrStaffId: currentUser.studentOrStaffId || '',
      name: `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || currentUser.name || '',
      email: currentUser.email || '',
    };
  }, [currentUser]);

  const handleRegisterSelectedEvent = React.useCallback(async () => {
    if (!selectedEvent || !requiresRegistration(selectedEvent.eventType)) {
      return;
    }
    setRegistrationFeedback(null);
    setRegisteringEventId(selectedEvent._id);
    try {
      const registrationFields = await resolveRegistrationFields();
      const eventPrice = getEventPrice(selectedEvent);
      const requiresPayment = Boolean(
        eventPrice && eventPrice > 0 &&
        (selectedEvent.eventType === 'trip' || selectedEvent.eventType === 'workshop'),
      );
      if (requiresPayment && eventPrice) {
        setPendingPayment({
          eventId: selectedEvent._id,
          eventName: selectedEvent.eventName,
          amount: eventPrice,
          registrationData: registrationFields,
        });
        return;
      }
      // @ts-ignore
      await registerForEvent({
        ...registrationFields,
        eventName: selectedEvent.eventName,
        eventType: selectedEvent.eventType === 'trip' ? 'trip' : 'workshop',
      });
      setRegistrationFeedback({
        eventId: selectedEvent._id,
        type: 'success',
        message: `You're registered for ${selectedEvent.eventName}.`,
      });
      setRegisteredEvents((prev) => {
        const next = new Set(prev);
        const key = normalizeEventKey(selectedEvent.eventName);
        if (key) {
          next.add(key);
        }
        return next;
      });
    } catch (error) {
      setPendingPayment(null);
      setRegisteringEventId(null);
      // Keep event selected
    }
  }, [selectedEvent, requiresRegistration, resolveRegistrationFields, getEventPrice, normalizeEventKey]);

  const renderEventSection = React.useCallback(
    (title: string, events: Event[], eventType: DisplayEventType, emptyMessage: string) => {
      const handleCardClick = (eventItem: Event) => {
        setRegistrationFeedback(null);
        setPendingPayment(null);
        setRegisteringEventId(null);
        setSelectedEvent(eventItem);
      };

      const pages = chunkBy(events, MAX_CARDS_PER_VIEW);
      const totalPages = pages.length;
      const storedIndex = carouselIndex[eventType] ?? 0;
      const activeIndex = totalPages > 0 ? Math.min(storedIndex, totalPages - 1) : 0;
      const showNavigation = totalPages > 1;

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
            <Box sx={{ position: 'relative' }}>
              {showNavigation && (
                <>
                  <IconButton
                    size="small"
                    onClick={() => handleCarouselNav(eventType, 'prev', totalPages)}
                    disabled={activeIndex === 0}
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: { xs: 0, sm: -12 },
                      transform: 'translate(-50%, -50%)',
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      boxShadow: (theme) => theme.shadows[4],
                      '&:hover': { bgcolor: 'background.paper' },
                      '&.Mui-disabled': { opacity: 0.3 },
                    }}
                  >
                    <ArrowBackIosNewRoundedIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleCarouselNav(eventType, 'next', totalPages)}
                    disabled={activeIndex >= totalPages - 1}
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      right: { xs: 0, sm: -12 },
                      transform: 'translate(50%, -50%)',
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      boxShadow: (theme) => theme.shadows[4],
                      '&:hover': { bgcolor: 'background.paper' },
                      '&.Mui-disabled': { opacity: 0.3 },
                    }}
                  >
                    <ArrowForwardIosRoundedIcon fontSize="small" />
                  </IconButton>
                </>
              )}
              <Box sx={{ overflow: 'hidden', position: 'relative', py: { xs: 1, sm: 1.5 } }}>
                <Box
                  sx={{
                    display: 'flex',
                    width: '100%',
                    transform: `translateX(-${activeIndex * 100}%)`,
                    transition: 'transform 480ms cubic-bezier(0.65, 0, 0.35, 1)',
                  }}
                >
                  {pages.map((pageEvents, pageIndex) => (
                    <Box
                      key={`${eventType}-page-${pageIndex}`}
                      sx={{
                        flex: '0 0 100%',
                        px: { xs: 0.5, sm: 1 },
                        py: 1,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'grid',
                          gap: 2,
                          gridTemplateColumns: {
                            xs: 'repeat(auto-fit, minmax(220px, 1fr))',
                            lg: `repeat(${Math.min(pageEvents.length, MAX_CARDS_PER_VIEW)}, minmax(0, 1fr))`,
                          },
                        }}
                      >
                        {pageEvents.map((eventItem) => {
                          const mediaImage = getEventImage(eventItem.eventType);
                          const ratingValues = (eventItem.comments ?? [])
                            .map((comment) => (typeof comment.rating === 'number' ? Number(comment.rating) : null))
                            .filter((value): value is number => typeof value === 'number' && !Number.isNaN(value) && value > 0);
                          const ratingCount = ratingValues.length;
                          const avgRating = ratingCount > 0 ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingCount : null;
                          return (
                            <Card
                              key={eventItem._id}
                              sx={{
                                borderRadius: 3,
                                border: (theme) => `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.08 : 0.3)}`,
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'light'
                                    ? alpha(theme.palette.background.paper, 0.98)
                                    : alpha(theme.palette.background.paper, 0.93),
                                color: 'text.primary',
                                boxShadow: (theme) => theme.shadows[1],
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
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
                                  display: 'flex',
                                  flexDirection: 'column',
                                  height: '100%',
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
                                    height: 170,
                                    position: 'relative',
                                    overflow: 'hidden',
                                    borderTopLeftRadius: 12,
                                    borderTopRightRadius: 12,
                                    backgroundImage: `url(${mediaImage})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                  }}
                                />
                                <CardContent
                                  sx={{
                                    flexGrow: 1,
                                    width: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 1.25,
                                    p: 2.5,
                                  }}
                                >
                                  <Chip
                                    label={eventItem.eventType.toUpperCase()}
                                    size="small"
                                    sx={{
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
                                      alignSelf: 'flex-start',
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
                                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minHeight: 28 }}>
                                    {avgRating ? (
                                      <>
                                        <Rating value={avgRating} readOnly size="small" precision={0.1} />
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                          {avgRating.toFixed(1)}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                          ({ratingCount})
                                        </Typography>
                                      </>
                                    ) : (
                                      <Typography variant="caption" color="text.secondary">
                                        No Ratings
                                      </Typography>
                                    )}
                                  </Stack>
                                  <Stack direction="row" spacing={1} alignItems="center">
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
                                    sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                                    color="text.secondary"
                                  >
                                    {truncate(eventItem.description, 140)}
                                  </Typography>
                                </CardContent>
                              </CardActionArea>
                            </Card>
                          );
                        })}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      );
    },
    [carouselIndex, eventsLoading, formatDateRange, getEventImage, handleCarouselNav, navigate, truncate],
  );

  const canRegisterSelectedEvent = React.useMemo(() => {
    if (!selectedEvent || !requiresRegistration(selectedEvent.eventType)) {
      return false;
    }
    if (!selectedEvent.registrationDeadline) {
      return true;
    }
    const deadline = new Date(selectedEvent.registrationDeadline).getTime();
    return Number.isFinite(deadline) ? deadline > Date.now() : true;
  }, [requiresRegistration, selectedEvent]);

  const activeRegistrationFeedback =
    selectedEvent && registrationFeedback?.eventId === selectedEvent._id ? registrationFeedback : null;
  const isRegisteringSelectedEvent = selectedEvent && registeringEventId === selectedEvent._id;
  const pendingPaymentForSelected = selectedEvent && pendingPayment?.eventId === selectedEvent._id;
  const alreadyRegisteredSelectedEvent = React.useMemo(
    () => (selectedEvent ? registeredEvents.has(normalizeEventKey(selectedEvent.eventName)) : false),
    [normalizeEventKey, registeredEvents, selectedEvent],
  );
  const registrationDeadlinePassed = React.useMemo(() => {
    if (!selectedEvent?.registrationDeadline) {
      return false;
    }
    const timestamp = new Date(selectedEvent.registrationDeadline).getTime();
    return Number.isFinite(timestamp) && timestamp < Date.now();
  }, [selectedEvent]);
  React.useEffect(() => {
    let cancelled = false;

    const resolveParticipantName = async (entry: ProfessorParticipantEntry): Promise<string | null> => {
      if (!entry) return null;
      if (typeof entry === 'string') {
        const trimmed = entry.trim();
        if (!trimmed) return null;
        if (isLikelyObjectId(trimmed)) {
          try {
            const profile = await getUserById(trimmed);
            const label = formatUserDisplayName(profile as UserProfile, '');
            return label || profile?.email?.trim() || trimmed;
          } catch {
            return trimmed;
          }
        }
        return trimmed;
      }
      const inlineLabel = formatUserDisplayName(entry as UserProfile, '');
      if (inlineLabel) return inlineLabel;
      const candidateId = typeof entry._id === 'string' ? entry._id : undefined;
      if (candidateId && isLikelyObjectId(candidateId)) {
        try {
          const profile = await getUserById(candidateId);
          const label = formatUserDisplayName(profile as UserProfile, '');
          return label || profile?.email?.trim() || candidateId;
        } catch {
          return candidateId;
        }
      }
      return entry.email?.trim() || null;
    };

    const hydrateRoster = async () => {
      if (!selectedEvent || selectedEvent.eventType !== 'workshop') {
        if (!cancelled) setProfessorRoster([]);
        return;
      }
      const participants = (selectedEvent as Event & { professorParticipants?: ProfessorParticipantEntry[] }).professorParticipants;
      if (!participants || participants.length === 0) {
        if (!cancelled) setProfessorRoster([]);
        return;
      }

      const names = await Promise.all(participants.map((participant) => resolveParticipantName(participant)));
      if (cancelled) return;
      const uniqueNames = names
        .filter((name): name is string => Boolean(name))
        .filter((name, index, array) => array.indexOf(name) === index);
      setProfessorRoster(uniqueNames);
    };

    hydrateRoster();

    return () => {
      cancelled = true;
    };
  }, [selectedEvent]);
  const hostDisplayName = React.useMemo(
    () => formatUserDisplayName((selectedEvent?.ownerId as UserProfile | undefined) ?? null),
    [selectedEvent],
  );

  return (
    <Box sx={{ bgcolor: (theme) => theme.palette.background.default, minHeight: '100vh' }}>
      <PageContainer>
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
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <Stack
              spacing={3}
              sx={{
                p: { xs: 3, md: 6 },
                maxWidth: 700,
                width: '100%',
                alignItems: 'center',
              }}
            >
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 800,
                  background: 'linear-gradient(45deg, #FFFFFF 30%, #E0E0E0 90%)',
                  backgroundClip: 'text',
                  textFillColor: 'transparent',
                  textShadow: '0px 4px 20px rgba(0,0,0,0.25)',
                  letterSpacing: -0.5,
                }}
              >
                Experience It All. Get Rewarded.
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.95, fontWeight: 400, lineHeight: 1.6, maxWidth: 600 }}>
                Your campus life just got an upgrade. Earn points on every adventure, from workshops to weekend trips, and unlock exclusive perks from the brands you love.
              </Typography>

              <Button
                variant="contained"
                color="inherit"
                onClick={() => navigate('/loyalty-partners')}
                disableElevation
                sx={{
                  px: 3.5,
                  py: 1.25,
                  fontSize: '1rem',
                  fontWeight: 600,
                  borderRadius: 999,
                  border: (theme) => `1px solid ${alpha(theme.palette.common.black, 0.1)}`,
                  bgcolor: (theme) => theme.palette.common.white,
                  color: (theme) => theme.palette.common.black,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 12px 28px rgba(0,0,0,0.3)',
                    bgcolor: (theme) => theme.palette.common.white,
                  },
                }}
              >
                Start Earning Rewards
              </Button>
            </Stack>
          </Box>

          {/* AWG Management Section for Professors */}
          <AWGManagement />

          <Box
            sx={{
              mt: 3,
              display: 'grid',
              gap: { xs: 1.5, md: 2 },
              gridTemplateColumns: {
                xs: 'repeat(auto-fit, minmax(220px, 1fr))',
                md: 'repeat(5, minmax(0, 1fr))',
              },
              width: '100%',
              maxWidth: '100%',
              mx: 'auto',
              px: { xs: 0.5, sm: 1 },
            }}
          >
            {quickExploreCategories.map((category) => (
              <Card
                key={category.label}
                sx={{
                  borderRadius: 3,
                  position: 'relative',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  minHeight: 180,
                  boxShadow: (theme) => theme.shadows[2],
                  bgcolor: 'transparent',
                  p: 0,
                  '&:hover .quick-card-bg': {
                    transform: 'scale(1.06)',
                  },
                }}
                onClick={() => navigate(`/events?eventType=${category.eventType}`)}
              >
                <Box
                  className="quick-card-bg"
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage: `url(${category.image})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    transition: 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.65) 100%)',
                  }}
                />
                <Box
                  sx={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    height: '100%',
                    width: '100%',
                    p: 2,
                    color: 'common.white',
                  }}
                >
                  <Typography variant="subtitle2" sx={{ letterSpacing: 0.5, opacity: 0.85 }}>
                    {category.subtitle}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {category.label}
                  </Typography>
                </Box>
              </Card>
            ))}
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
                setRegistrationFeedback(null);
                setRegisteringEventId(null);
                setPendingPayment(null);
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
                      Host: {hostDisplayName}
                    </Typography>
                    {selectedEvent.eventType === 'workshop' && professorRoster.length > 0 ? (
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          Professors participating
                        </Typography>
                        <Stack component="ul" spacing={0.5} sx={{ pl: 2, mt: 0.5, listStyle: 'disc', color: 'text.secondary' }}>
                          {professorRoster.map((name) => (
                            <Typography key={name} component="li" variant="body2" color="text.secondary">
                              {name}
                            </Typography>
                          ))}
                        </Stack>
                      </Box>
                    ) : null}
                    <Typography variant="body2" color="text.secondary">
                      Registration deadline:{' '}
                      {selectedEvent.registrationDeadline
                        ? formatDateRange(selectedEvent.registrationDeadline)
                        : 'Not announced'}
                    </Typography>
                  </Stack>
                  {!alreadyRegisteredSelectedEvent ? (
                    <Alert
                      severity={registrationDeadlinePassed ? 'error' : requiresRegistration(selectedEvent.eventType) ? 'warning' : 'success'}
                    >
                      {registrationDeadlinePassed
                        ? 'Registration deadline has passed for this experience.'
                        : requiresRegistration(selectedEvent.eventType)
                          ? 'Registration is required. Reserve your seat before the deadline to secure a spot.'
                          : 'No registration required. Drop by the venue during the scheduled time.'}
                    </Alert>
                  ) : null}
                  {alreadyRegisteredSelectedEvent ? (
                    <Alert severity="success">
                      You're already registered for this experience.
                    </Alert>
                  ) : null}
                </Stack>
                {activeRegistrationFeedback ? (
                  <Alert severity={activeRegistrationFeedback.type} sx={{ mt: 2 }}>
                    {activeRegistrationFeedback.message}
                  </Alert>
                ) : null}
              </DialogContent>
              <DialogActions>
                <Button
                  onClick={() => {
                    setSelectedEvent(null);
                    setRegistrationFeedback(null);
                    setRegisteringEventId(null);
                    setPendingPayment(null);
                    clearActiveFocus();
                  }}
                >
                  Close
                </Button>
                {selectedEvent && canRegisterSelectedEvent && !alreadyRegisteredSelectedEvent && 
                  !(selectedEvent.eventType === 'workshop' && currentUser && selectedEvent.ownerId._id === currentUser.id) ? (
                  <Button
                    variant="contained"
                    color="primary"
                    disabled={
                      Boolean(isRegisteringSelectedEvent) ||
                      Boolean(pendingPaymentForSelected) ||
                      activeRegistrationFeedback?.type === 'success' ||
                      registrationDeadlinePassed
                    }
                    onClick={handleRegisterSelectedEvent}
                  >
                    {registrationDeadlinePassed
                      ? 'Registration closed'
                      : activeRegistrationFeedback?.type === 'success'
                        ? 'Registered'
                        : isRegisteringSelectedEvent
                          ? 'Registering…'
                          : 'Register now'}
                  </Button>
                ) : null}
                <Button
                  variant="contained"
                  onClick={() => {
                    setSelectedEvent(null);
                    setRegistrationFeedback(null);
                    setRegisteringEventId(null);
                    setPendingPayment(null);
                    clearActiveFocus();
                    navigate(`/events?eventType=${selectedEvent.eventType}`);
                  }}
                >
                  View similar events
                </Button>
              </DialogActions>
            </Dialog>
          ) : null}

          {pendingPayment ? (
            <PaymentModal
              isOpen
              onClose={() => setPendingPayment(null)}
              eventId={pendingPayment.eventId}
              eventName={pendingPayment.eventName}
              amount={pendingPayment.amount}
              registrationData={pendingPayment.registrationData}
              onPaymentSuccess={() => {
                setRegistrationFeedback({
                  eventId: pendingPayment.eventId,
                  type: 'success',
                  message: `Payment successful! You're registered for ${pendingPayment.eventName}.`,
                });
                setRegisteredEvents((prev) => {
                  const next = new Set(prev);
                  const key = normalizeEventKey(pendingPayment.eventName);
                  if (key) {
                    next.add(key);
                  }
                  return next;
                });
                setPendingPayment(null);
              }}
            />
          ) : null}

        </Stack>
      </PageContainer>
    </Box>
  );
}