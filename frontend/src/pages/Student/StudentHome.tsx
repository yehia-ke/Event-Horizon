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
import InputAdornment from '@mui/material/InputAdornment';
import Rating from '@mui/material/Rating';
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
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import PageContainer from './components/PageContainer';
import PaymentModal from '../../components/PaymentModal/PaymentModal';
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
    };

const fallbackHostName = 'Student Life Office';
const objectIdRegex = /^[a-f\d]{24}$/i;

const isLikelyObjectId = (value: string) => objectIdRegex.test(value);

function formatUserDisplayName(owner?: UserProfile | null, fallback: string = fallbackHostName): string {
  if (!owner) return fallback;
  const explicitName = owner.name?.trim();
  if (explicitName) return explicitName;
  const derived = [owner.firstName, owner.lastName]
    .filter(Boolean)
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
    .trim();
  if (derived) return derived;
  if (owner.username?.trim()) return owner.username.trim();
  if (owner.email?.trim()) return owner.email.trim();
  return fallback;
}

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
  const [carouselIndex, setCarouselIndex] = React.useState<Record<DisplayEventType, number>>({
    trip: 0,
    workshop: 0,
    bazaar: 0,
    booth: 0,
  });
  const [currentUser, setCurrentUser] = React.useState<CurrentUser | null>(null);
  const [registeringEventId, setRegisteringEventId] = React.useState<string | null>(null);
  const [registrationFeedback, setRegistrationFeedback] = React.useState<
    { eventId: string; type: 'success' | 'error'; message: string } | null
  >(null);
  const [pendingPayment, setPendingPayment] = React.useState<
    | {
        eventId: string;
        eventName: string;
        amount: number;
        registrationData: {
          name: string;
          email: string;
          studentOrStaffId: string;
        };
      }
    | null
  >(null);
  const [registeredEvents, setRegisteredEvents] = React.useState<Set<string>>(() => new Set());
  const [professorRoster, setProfessorRoster] = React.useState<string[]>([]);
  const normalizeEventKey = React.useCallback((value?: string) => (value ? value.trim().toLowerCase() : ''), []);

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

  React.useEffect(() => {
    let isMounted = true;
    const fetchProfile = async () => {
      try {
        const userProfile = await getCurrentUser();
        if (isMounted) {
          setCurrentUser(userProfile);
        }
      } catch (error) {
        console.error('Failed to load current user', error);
      }
    };
    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    const fetchRegistrations = async () => {
      try {
        const registrations = await getUserRegistrations();
        if (!isMounted) {
          return;
        }
        if (Array.isArray(registrations)) {
          const formatted = registrations
            .map((registration) =>
              normalizeEventKey(
                typeof registration === 'object' && registration !== null
                  ? (registration as { eventName?: string }).eventName
                  : undefined,
              ),
            )
            .filter((key): key is string => Boolean(key));
          setRegisteredEvents(new Set(formatted));
        }
      } catch (error) {
        console.error('Failed to load registrations for student home', error);
      }
    };
    fetchRegistrations();
    return () => {
      isMounted = false;
    };
  }, [normalizeEventKey]);

  const resolveRegistrationFields = React.useCallback(async () => {
    let userProfile = currentUser;
    if (!userProfile) {
      try {
        userProfile = await getCurrentUser();
        setCurrentUser(userProfile);
      } catch (error) {
        console.error('Failed to fetch current user before registering', error);
        throw new Error('We could not verify your profile. Please refresh the page and try again.');
      }
    }

    if (!userProfile) {
      throw new Error('Please sign in to register for events.');
    }

    const derivedName = [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ').trim();
    const name = (userProfile.name ?? derivedName ?? '').trim();
    const email = (userProfile.email ?? '').trim();
    const rawId = userProfile.gucId ?? userProfile.studentOrStaffId ?? userProfile.id ?? userProfile._id;
    const studentOrStaffId =
      typeof rawId === 'string' ? rawId.trim() : rawId ? String(rawId).trim() : '';

    if (!name || !email || !studentOrStaffId) {
      throw new Error('Your profile is missing a name, email, or GUC ID. Please update it before registering.');
    }

    return { name, email, studentOrStaffId };
  }, [currentUser]);

  const requiresRegistration = React.useCallback(
    (eventType: Event['eventType']) => eventType === 'trip' || eventType === 'workshop',
    [],
  );

  const getEventPrice = React.useCallback((event?: Event | null) => {
    if (!event) return null;
    if ('price' in event) {
      const rawPrice = (event as { price?: number | string }).price;
      if (typeof rawPrice === 'number') {
        return Number.isFinite(rawPrice) ? rawPrice : null;
      }
      if (typeof rawPrice === 'string') {
        const parsed = Number(rawPrice);
        return Number.isFinite(parsed) ? parsed : null;
      }
    }
    return null;
  }, []);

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
      setRegistrationFeedback({
        eventId: selectedEvent?._id ?? 'unknown',
        type: 'error',
        message: error instanceof Error ? error.message : 'Registration failed. Please try again.',
      });
    } finally {
      setRegisteringEventId(null);
    }
  }, [getEventPrice, normalizeEventKey, resolveRegistrationFields, requiresRegistration, selectedEvent]);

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

  const handleCarouselNav = React.useCallback(
    (eventType: DisplayEventType, direction: 'prev' | 'next', totalPages: number) => {
      if (totalPages <= 1) return;
      setCarouselIndex((prev) => {
        const current = prev[eventType] ?? 0;
        const delta = direction === 'next' ? 1 : -1;
        const next = Math.max(0, Math.min(current + delta, totalPages - 1));
        if (next === current) return prev;
        return { ...prev, [eventType]: next };
      });
    },
    [],
  );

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
              maxWidth: 640,
              width: '100%',
              alignItems: 'center',
            }}
          >
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              Stay curious. See what GUC students are booking next.
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.92 }}>
              Browse trending retreats, food adventures, and community-run events tailored for your calendar.
            </Typography>

            <Box
              component="form"
              onSubmit={handleSearch}
              sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}
            >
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
                color="inherit"
                disableElevation
                sx={{
                  px: 4,
                  borderRadius: 999,
                  border: (theme) => `1px solid ${alpha(theme.palette.common.black, 0.18)}`,
                  bgcolor: (theme) => alpha(theme.palette.common.white, 0.98),
                  color: (theme) => theme.palette.common.black,
                  boxShadow: 'none',
                  '&:hover': {
                    bgcolor: (theme) => theme.palette.common.white,
                    color: (theme) => theme.palette.common.black,
                    boxShadow: 'none',
                  },
                }}
              >
                Explore
              </Button>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ textAlign: 'center' }}>
          <Stack spacing={1} alignItems="center">
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Quick explore
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
              Jump straight into the experience type you are hunting for—each card opens the full list of upcoming options.
            </Typography>
          </Stack>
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
              {selectedEvent && canRegisterSelectedEvent && !alreadyRegisteredSelectedEvent ? (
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