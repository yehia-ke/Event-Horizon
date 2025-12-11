import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Fade from '@mui/material/Fade';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PeopleIcon from '@mui/icons-material/People';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GymCalendar from './GymCalendar';
import DashboardLayout from '../Student/components/DashboardLayout';
import PageContainer from '../EventsOffice/components/PageContainer';
import { isoDateLocal } from '../../utils/date';
import { getAllSessions } from '../../api/sessions';

interface Session {
  _id: string;
  startDate: string;
  duration: number;
  sessionType: string;
  participants: Array<{ _id: string; firstName?: string; lastName?: string; email?: string }>;
  maxParticipants: number;
}

// API responses sometimes return a bare array or wrap it in { sessions }; normalize to one shape.
function normalizeSessions(payload: unknown): Session[] {
  if (Array.isArray(payload)) {
    return payload as Session[];
  }
  if (payload && typeof payload === 'object') {
    const maybeSessions = (payload as { sessions?: unknown }).sessions;
    if (Array.isArray(maybeSessions)) {
      return maybeSessions as Session[];
    }
  }
  return [];
}

interface GymScheduleProps {
  publicView?: boolean;
}

const GymSchedule: React.FC<GymScheduleProps> = ({ publicView = false }) => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [leavingSessionId, setLeavingSessionId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCurrentUserId(payload?.id || payload?._id || null);
    } catch {
      setCurrentUserId(null);
    }
  }, []);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAllSessions();
      const parsedSessions = normalizeSessions(response);
      setSessions(parsedSessions);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const filteredSessions = useMemo(() => {
    if (!selectedDate) return [];
    return sessions.filter(session => {
      try {
        return isoDateLocal(new Date(session.startDate)) === selectedDate;
      } catch {
        return false;
      }
    });
  }, [sessions, selectedDate]);

  // Get unique session types for All Sessions section
  const uniqueSessionTypes = useMemo(() => {
    const sessionTypeMap = new Map<string, Session>();
    sessions.forEach(session => {
      if (!sessionTypeMap.has(session.sessionType)) {
        sessionTypeMap.set(session.sessionType, session);
      }
    });
    return Array.from(sessionTypeMap.values());
  }, [sessions]);

  // Helper function to get session type emoji
  function getSessionTypeEmoji(type: string): string {
    switch (type) {
      case 'yoga': return '🧘';
      case 'pilates': return '🤸';
      case 'zumba': return '💃';
      case 'cross_circuit': return '🏃';
      case 'aerobics': return '🕺';
      case 'kickboxing': return '🥊';
      default: return '💪';
    }
  }

  // Helper function to get session type color
  function getSessionTypeColor(type: string): string {
    const t = (type || '').toLowerCase();
    switch (t) {
      case 'yoga': return '#6b21a8';
      case 'pilates': return '#f97316';
      case 'zumba': return '#eab308';
      case 'cross_circuit': return '#dc2626';
      case 'aerobics': return '#1d4ed8';
      case 'kickboxing': return '#15803d';
      default: return '#4b5563';
    }
  }


  // Join session
  async function handleJoinSession(sessionId: string) {
    setJoiningSessionId(sessionId);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/sessions/${sessionId}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to join session');
      }

      await fetchSessions(); // Refresh sessions
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to join session');
    } finally {
      setJoiningSessionId(null);
    }
  }

  // Leave session
  async function handleLeaveSession(sessionId: string) {
    if (!confirm('Are you sure you want to leave this session?')) return;

    setLeavingSessionId(sessionId);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/sessions/${sessionId}/leave`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to leave session');
      }

      await fetchSessions(); // Refresh sessions
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to leave session');
    } finally {
      setLeavingSessionId(null);
    }
  }

  // Check if user is registered for a session
  function isUserRegistered(session: Session): boolean {
    if (!currentUserId) return false;
    return session.participants.some(p => p._id === currentUserId);
  }

  // Get available spots
  function getAvailableSpots(session: Session): number {
    return session.maxParticipants - session.participants.length;
  }

  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const lightPalette = {
    background: '#ffffff',
    surface: '#f7f9fc',
    surfaceAlt: '#eff4fb',
    card: '#ffffff',
    cardMuted: '#f1f5f9',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    heading: '#0f172a',
    subheading: '#1e293b',
    body: '#334155',
    muted: '#64748b',
    icon: '#1d4ed8',
    accent: '#2563eb',
    accentSoft: '#3b82f6',
    success: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626',
    shadowXs: '0 1px 3px rgba(15,23,42,0.06)',
    shadowSm: '0 2px 8px rgba(15,23,42,0.08)',
    shadowMd: '0 12px 32px rgba(15,23,42,0.12)',
    shadowLg: '0 18px 48px rgba(15,23,42,0.18)'
  };

  // Format session type for display
  function formatSessionType(type: string): string {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  // Distinct session types for legend chips
  const sessionTypeKeys = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach(s => {
      if (s.sessionType) {
        set.add(s.sessionType);
      }
    });
    return Array.from(set.values()).sort();
  }, [sessions]);

  const content = (
    <Box
      sx={{
        bgcolor: isLight ? lightPalette.background : 'background.default',
        minHeight: '100vh',
        py: 4
      }}
    >
      <Container maxWidth="xl">
        <Card
          sx={{
            backgroundColor: isLight
              ? lightPalette.card
              : 'rgba(76, 57, 124, 0.06)',
            border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)',
            borderRadius: 4,
            mb: 3,
            boxShadow: isLight ? lightPalette.shadowSm : '0 8px 32px rgba(67, 59, 130, 0.1)'
          }}
        >
          <CardContent sx={{ p: 1 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 4 }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    backgroundColor: isLight
                      ? lightPalette.card
                      : '#4c4a7a',
                    boxShadow: isLight ? lightPalette.shadowSm : '0 4px 12px rgba(76, 74, 122, 0.3)'
                  }}
                >
                  <FitnessCenterIcon sx={{ fontSize: 26, color: isLight ? lightPalette.icon : '#fff' }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ color: isLight ? lightPalette.heading : '#fff', fontWeight: 700, mb: 0.5 }}>
                    All Session Types
                  </Typography>
                  <Typography variant="body2" sx={{ color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.6)' }}>
                    {uniqueSessionTypes.length} session type{uniqueSessionTypes.length !== 1 ? 's' : ''} available
                  </Typography>
                </Box>
              </Stack>
              {!publicView && (
                <Button
                  variant="outlined"
                  startIcon={<ArrowBackIcon />}
                  onClick={() => navigate('/events-office/sessions')}
                  sx={{
                    borderColor: isLight ? lightPalette.border : 'rgba(107, 89, 170, 0.4)',
                    color: isLight ? lightPalette.text : '#fff',
                    '&:hover': {
                      borderColor: isLight ? lightPalette.primary : '#7c6bb6',
                      backgroundColor: isLight ? 'rgba(107, 89, 170, 0.04)' : 'rgba(107, 89, 170, 0.1)'
                    }
                  }}
                >
                  Back to Sessions
                </Button>
              )}
            </Stack>
            {uniqueSessionTypes.length === 0 ? (
              <Box
                sx={{
                  textAlign: 'center',
                  py: 6,
                  backgroundColor: isLight
                    ? lightPalette.card
                    : 'rgba(20, 18, 45, 0.4)',
                  borderRadius: 3,
                  border: isLight ? `1px dashed ${lightPalette.border}` : '1px dashed rgba(107, 89, 170, 0.3)'
                }}
              >
                <FitnessCenterIcon sx={{ fontSize: 48, color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.3)', mb: 2 }} />
                <Typography sx={{ color: isLight ? lightPalette.body : 'rgba(255,255,255,0.7)', fontWeight: 500 }}>
                  No session types found.
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: {
                    xs: 'repeat(1, minmax(0,1fr))',
                    sm: `repeat(${Math.min(uniqueSessionTypes.length, 2)}, minmax(0,1fr))`,
                    md: `repeat(${Math.min(uniqueSessionTypes.length, 3)}, minmax(0,1fr))`,
                    lg: `repeat(${uniqueSessionTypes.length}, minmax(0,1fr))`
                  },
                  alignItems: 'stretch',
                  justifyItems: 'stretch'
                }}
              >
                {uniqueSessionTypes.map((session) => {
                  const hasSessions =
                    selectedDate &&
                    sessions.some(
                      (s) => s.sessionType === session.sessionType && isoDateLocal(new Date(s.startDate)) === selectedDate
                    );

                  return (
                    <Box
                      key={session.sessionType}
                      sx={{
                        position: 'relative',
                        backgroundColor: isLight
                          ? hasSessions
                            ? lightPalette.card
                            : lightPalette.cardMuted
                          : hasSessions
                            ? getSessionTypeColor(session.sessionType)
                            : 'rgba(76, 74, 122, 0.2)',
                        border: isLight
                          ? hasSessions
                            ? '1px solid rgba(37,99,235,0.35)'
                            : `1px solid ${lightPalette.border}`
                          : hasSessions
                            ? '2px solid rgba(139, 126, 184, 0.5)'
                            : '1px solid rgba(107, 89, 170, 0.3)',
                        borderRadius: 3,
                        p: 3,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        textAlign: 'center',
                        transition: 'all 0.25s ease',
                        cursor: hasSessions ? 'pointer' : 'default',
                        boxShadow: isLight ? (hasSessions ? lightPalette.shadowMd : lightPalette.shadowSm) : 'none',
                        '&:hover': {
                          boxShadow: isLight
                            ? lightPalette.shadowMd
                            : hasSessions
                              ? '0 8px 24px rgba(76, 74, 122, 0.3)'
                              : 'none',
                          transform: 'translateY(-2px)',
                          borderColor: isLight ? '#d1d5db' : hasSessions ? 'rgba(139, 126, 184, 0.7)' : 'rgba(107, 89, 170, 0.3)'
                        }
                      }}
                    >
                      {hasSessions && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: isLight ? lightPalette.success : '#15803d',
                            boxShadow: isLight ? '0 0 8px rgba(34, 197, 94, 0.35)' : '0 0 8px rgba(21, 128, 61, 0.6)'
                          }}
                        />
                      )}
                      <Box sx={{ fontSize: '2rem', mb: 1 }}>{getSessionTypeEmoji(session.sessionType)}</Box>
                      <Typography
                        sx={{
                          color: isLight ? (hasSessions ? lightPalette.heading : lightPalette.body) : hasSessions ? '#fff' : 'rgba(255,255,255,0.6)',
                          fontWeight: hasSessions ? 700 : 600,
                          fontSize: '0.95rem',
                          textTransform: 'capitalize',
                          letterSpacing: '0.5px'
                        }}
                      >
                        {formatSessionType(session.sessionType)}
                      </Typography>
                      {hasSessions && (
                        <Typography sx={{ color: isLight ? lightPalette.accent : 'rgba(255,255,255,0.8)', fontSize: '0.72rem', mt: 0.5, fontWeight: 600 }}>
                          Available Today
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Box>
            )}
          </CardContent>
        </Card>

        {sessionTypeKeys.length > 0 && (
          <Card
            sx={{
              mb: 2,
              borderRadius: 3,
              py: 1.5,
              px: 2,
              border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(255,255,255,0.12)',
              background: isLight ? lightPalette.card : 'rgba(35,29,52,0.7)'
            }}
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', sm: 'center' }}>
              <Typography variant="subtitle2" sx={{ color: isLight ? lightPalette.subheading : 'rgba(255,255,255,0.8)', fontWeight: 700 }}>
                Session legend
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                {sessionTypeKeys.map(type => (
                  <Stack key={type} direction="row" spacing={0.75} alignItems="center">
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: getSessionTypeColor(type),
                        border: '2px solid rgba(255,255,255,0.2)'
                      }}
                    />
                    <Typography variant="caption" sx={{ color: isLight ? lightPalette.body : 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                      {formatSessionType(type)}
                    </Typography>
                  </Stack>
                ))}
              </Box>
            </Stack>
          </Card>
        )}
        {/* Calendar Section */}
        <Box sx={{ mb: 3 }}>
          <GymCalendar
            sessions={sessions}
            selectedDate={selectedDate || undefined}
            onSelectDate={(d) => {
              setSelectedDate(d);
            }}
            getTypeColor={getSessionTypeColor}
            formatTypeLabel={formatSessionType}
            indicatorLimit={5}
          />
        </Box>

        {/* Error Message */}
        {error && (
          <Alert
            severity="error"
            onClose={() => setError(null)}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => fetchSessions()}
                disabled={loading}
              >
                Retry
              </Button>
            }
            sx={{ mb: 3 }}
          >
            <strong>Error:</strong> {error}
          </Alert>
        )}

        {/* Sessions Grid */}
        {loading && !error ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <CircularProgress size={60} sx={{ color: isLight ? lightPalette.accent : '#a78bfa' }} />
            <Typography sx={{ mt: 3, color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)' }}>
              Loading sessions...
            </Typography>
          </Box>
        ) : !selectedDate ? (
          <Fade in timeout={600}>
            <Card
              sx={{
                backgroundColor: isLight
                  ? lightPalette.card
                  : 'rgba(76, 57, 124, 0.06)',
                border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)',
                borderRadius: 4,
                py: 10,
                boxShadow: isLight ? lightPalette.shadowMd : '0 8px 32px rgba(67, 59, 130, 0.1)'
              }}
            >
              <CardContent>
                <Stack alignItems="center" spacing={4}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 140,
                      height: 140,
                      borderRadius: '50%',
                      backgroundColor: isLight
                        ? lightPalette.surface
                        : '#4c4a7a',
                      boxShadow: isLight ? lightPalette.shadowMd : '0 12px 40px rgba(76, 74, 122, 0.2)',
                      animation: 'pulse 2s ease-in-out infinite',
                      '@keyframes pulse': {
                        '0%, 100%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.05)' }
                      }
                    }}
                  >
                    <CalendarTodayIcon sx={{ fontSize: 72, color: isLight ? lightPalette.icon : '#fff' }} />
                  </Box>
                  <Stack alignItems="center" spacing={2}>
                    <Typography
                      variant="h4"
                      sx={{
                        color: isLight ? lightPalette.heading : '#fff',
                        fontWeight: 700,
                        textAlign: 'center'
                      }}
                    >
                      📅 Pick Your Training Day
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)',
                        textAlign: 'center',
                        maxWidth: 500,
                        fontSize: '1.05rem'
                      }}
                    >
                      Select a date from the calendar above to discover available gym sessions and start your fitness journey
                    </Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Fade>
        ) : filteredSessions.length === 0 ? (
          <Fade in timeout={600}>
            <Card
              sx={{
                backgroundColor: isLight
                  ? '#fff5f5'
                  : 'rgba(239, 68, 68, 0.1)',
                border: isLight ? '2px solid #fecaca' : '2px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 4,
                py: 10,
                boxShadow: isLight ? '0 12px 32px rgba(251, 113, 133, 0.25)' : '0 8px 32px rgba(239, 68, 68, 0.15)'
              }}
            >
              <CardContent>
                <Stack alignItems="center" spacing={4}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 140,
                      height: 140,
                      borderRadius: '50%',
                      backgroundColor: isLight
                        ? '#fee2e2'
                        : 'rgba(239, 68, 68, 0.2)',
                      border: isLight ? '3px dashed #fca5a5' : '3px dashed rgba(239, 68, 68, 0.4)'
                    }}
                  >
                    <FitnessCenterIcon sx={{ fontSize: 72, color: isLight ? '#ef4444' : '#f87171' }} />
                  </Box>
                  <Stack alignItems="center" spacing={2}>
                    <Typography variant="h4" sx={{ color: isLight ? lightPalette.danger : '#fff', fontWeight: 700, textAlign: 'center' }}>
                      😴 Rest Day
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)',
                        textAlign: 'center',
                        fontSize: '1.05rem'
                      }}
                    >
                      No gym sessions scheduled for {selectedDate}
                    </Typography>
                    <Typography
                      sx={{
                        color: isLight ? '#ef4444' : 'rgba(255,255,255,0.5)',
                        textAlign: 'center',
                        fontSize: '0.95rem'
                      }}
                    >
                      Try selecting another date or check back later
                    </Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Fade>
        ) : (
          <Grid container spacing={3}>
            {filteredSessions.map(session => {
              const isRegistered = isUserRegistered(session);
              const availableSpots = getAvailableSpots(session);
              const isFull = availableSpots === 0;
              const isPast = new Date(session.startDate) <= new Date();
              const startDateObj = new Date(session.startDate);
              const durationHours = Number(session.duration) || 0;
              const endDateObj = new Date(startDateObj.getTime() + durationHours * 60 * 60 * 1000);
              const dateLabel = startDateObj.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              });
              const formatTimeLabel = (date: Date) =>
                date
                  .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                  .replace(/\s/g, '');
              const timeRangeLabel = `${formatTimeLabel(startDateObj)} - ${formatTimeLabel(endDateObj)}`;
              const sessionColor = getSessionTypeColor(session.sessionType);

              return (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} key={session._id}>
                  <Fade in timeout={400}>
                    <Card
                      sx={{
                        backgroundColor: isLight
                          ? 'rgba(255,255,255,0.92)'
                          : 'rgba(20, 18, 45, 0.9)',
                        border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.25)',
                        borderRadius: 3,
                        '&:hover': {
                          borderColor: isLight ? lightPalette.borderStrong : 'rgba(107, 89, 170, 0.5)',
                          transform: 'translateY(-8px) scale(1.02)',
                          boxShadow: isLight ? lightPalette.shadowLg : '0 16px 48px rgba(67, 59, 130, 0.2)',
                          '& .session-type-badge': {
                            transform: 'scale(1.05)'
                          }
                        },
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        position: 'relative'
                      }}
                    >

                      {/* Session Type Badge with Icon */}
                      <Box
                        className="session-type-badge"
                        sx={{
                          backgroundColor: sessionColor,
                          px: 3,
                          py: 2.5,
                          position: 'relative',
                          zIndex: 1,
                          borderRadius: 3,
                          transition: 'transform 0.3s ease',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                        }}
                      >
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                          <Box sx={{ fontSize: '1.5rem' }}>
                            {session.sessionType === 'yoga'
                              ? '🧘'
                              : session.sessionType === 'pilates'
                                ? '🤸'
                                : session.sessionType === 'zumba'
                                  ? '💃'
                                  : session.sessionType === 'cross_circuit'
                                    ? '🏃'
                                    : session.sessionType === 'aerobics'
                                      ? '🕺'
                                      : session.sessionType === 'kickboxing'
                                        ? '🥊'
                                        : '💪'}
                          </Box>
                          <Typography variant="h6" sx={{ color: 'white', fontWeight: 700, letterSpacing: '0.5px' }}>
                            {formatSessionType(session.sessionType)}
                          </Typography>
                        </Stack>
                      </Box>

                      <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1, p: 3 }}>
                        <Stack spacing={2.5}>
                          {/* Date & Time */}
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 36,
                                height: 36,
                                borderRadius: 2,
                                backgroundColor: isLight
                                  ? lightPalette.card
                                  : 'rgba(167, 139, 250, 0.2)',
                                border: isLight
                                  ? `1px solid ${lightPalette.border}`
                                  : '1px solid rgba(167, 139, 250, 0.3)'
                              }}
                            >
                              <CalendarTodayIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : '#a78bfa' }} />
                            </Box>
                            <Box>
                              <Typography sx={{ color: isLight ? lightPalette.body : '#fff', fontWeight: 600, fontSize: '0.95rem' }}>
                                {dateLabel}
                              </Typography>
                            </Box>
                          </Stack>

                          {/* Duration */}
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 36,
                                height: 36,
                                borderRadius: 2,
                                backgroundColor: isLight
                                  ? lightPalette.card
                                  : 'rgba(107, 89, 170, 0.12)',
                                border: isLight
                                  ? `1px solid ${lightPalette.border}`
                                  : '1px solid rgba(107, 89, 170, 0.2)'
                              }}
                            >
                              <AccessTimeIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : '#a78bfa' }} />
                            </Box>
                            <Typography sx={{ color: isLight ? lightPalette.accent : '#a78bfa', fontWeight: 700, fontSize: '0.95rem' }}>
                              {timeRangeLabel}
                            </Typography>
                          </Stack>

                          {/* Capacity */}
                          <Stack direction="row" spacing={1.5} alignItems="flex-start">
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 36,
                                height: 36,
                                borderRadius: 2,
                                backgroundColor: isLight
                                  ? lightPalette.card
                                  : 'rgba(107, 89, 170, 0.12)',
                                border: isLight
                                  ? `1px solid ${lightPalette.border}`
                                  : '1px solid rgba(107, 89, 170, 0.2)'
                              }}
                            >
                              <PeopleIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : '#a78bfa' }} />
                            </Box>
                            <Box sx={{ flex: 1 }}>
                              <Typography
                                sx={{
                                  color: isLight ? lightPalette.body : 'rgba(255,255,255,0.9)',
                                  fontWeight: 700,
                                  fontSize: '0.95rem'
                                }}
                              >
                                Free Slots Available: {availableSpots}
                              </Typography>
                              <Typography
                                sx={{
                                  mt: 0.5,
                                  color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.65)',
                                  fontWeight: 500,
                                  fontSize: '0.85rem'
                                }}
                              >
                                Capacity: {session.maxParticipants} participants
                              </Typography>
                            </Box>
                          </Stack>

                          {/* Action Button */}
                          <Box sx={{ pt: 2 }}>
                            {isPast ? (
                              <Box
                                sx={{
                                  textAlign: 'center',
                                  py: 2,
                                  px: 3,
                                  borderRadius: 2,
                                  background: isLight ? lightPalette.cardMuted : 'rgba(107, 114, 128, 0.2)',
                                  border: isLight ? `1px dashed ${lightPalette.borderStrong}` : '1px solid rgba(107, 114, 128, 0.3)'
                                }}
                              >
                                <Typography sx={{ color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
                                  ✔️ Session Completed
                                </Typography>
                              </Box>
                            ) : isRegistered ? (
                              <Button
                                fullWidth
                                variant="contained"
                                onClick={() => handleLeaveSession(session._id)}
                                disabled={leavingSessionId === session._id}
                                startIcon={<Box component="span" sx={{ fontSize: '1.2rem' }}>❌</Box>}
                                sx={{
                                  backgroundColor: '#2563eb',
                                  border: '1px solid rgba(59,130,246,0.4)',
                                  '&:disabled': {
                                    background: 'rgba(148, 163, 184, 0.4)',
                                    color: 'rgba(51,65,85,0.5)'
                                  },
                                  textTransform: 'none',
                                  fontWeight: 700,
                                  py: 1.5,
                                  fontSize: '1rem',
                                  borderRadius: 2,
                                  boxShadow: '0 4px 16px rgba(59,130,246,0.35)',
                                  transition: 'all 0.3s ease'
                                }}
                              >
                                {leavingSessionId === session._id ? 'Leaving...' : 'Registered - Leave Session'}
                              </Button>
                            ) : isFull ? (
                              <Button
                                fullWidth
                                variant="contained"
                                disabled
                                startIcon={<Box component="span" sx={{ fontSize: '1.2rem' }}>🚫</Box>}
                                sx={{
                                  bgcolor: 'rgba(75, 85, 99, 0.5)',
                                  color: 'rgba(255,255,255,0.4)',
                                  textTransform: 'none',
                                  fontWeight: 700,
                                  py: 1.5,
                                  fontSize: '1rem',
                                  borderRadius: 2,
                                  border: '1px solid rgba(75, 85, 99, 0.3)'
                                }}
                              >
                                Session Full
                              </Button>
                            ) : (
                              <Button
                                fullWidth
                                variant="contained"
                                onClick={() => handleJoinSession(session._id)}
                                disabled={joiningSessionId === session._id}
                                startIcon={<Box component="span" sx={{ fontSize: '1.2rem' }}>✨</Box>}
                                sx={{
                                  backgroundColor: '#2563eb',
                                  border: '1px solid rgba(59,130,246,0.4)',
                                  '&:disabled': {
                                    background: 'rgba(148, 163, 184, 0.4)',
                                    color: 'rgba(51,65,85,0.5)'
                                  },
                                  textTransform: 'none',
                                  fontWeight: 700,
                                  py: 1.5,
                                  fontSize: '1rem',
                                  borderRadius: 2,
                                  boxShadow: '0 4px 16px rgba(59,130,246,0.35)',
                                  transition: 'all 0.3s ease'
                                }}
                              >
                                {joiningSessionId === session._id ? 'Joining...' : 'Join This Session'}
                              </Button>
                            )}
                          </Box>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </Box>
  );

  if (publicView) {
    return <DashboardLayout>{content}</DashboardLayout>;
  }

  return content;
};

export default GymSchedule;
