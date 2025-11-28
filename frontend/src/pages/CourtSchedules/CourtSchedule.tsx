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
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Fade from '@mui/material/Fade';
import SportsTennisIcon from '@mui/icons-material/SportsTennis';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CourtCalendar from '../../components/CourtCalendar/CourtCalendar';
import DashboardLayout from '../Student/components/DashboardLayout';
import { isoDateLocal, formatDateUTC } from '../../utils/date';
import CourtService from '../../api/court';
import type { CourtType } from '../../api/court';

interface CourtSlot {
  courtId: string;
  courtType: string;
  slot: string;
  isReserved: boolean;
  reservedBy?: string;
}

export default function CourtSchedule() {
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reservingSlot, setReservingSlot] = useState<string | null>(null);
  const [cancelingSlot, setCancelingSlot] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [myReservations, setMyReservations] = useState<any[]>([]);

  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const navigate = useNavigate();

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

  const fetchCourts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await CourtService.getAllCourts();
      setCourts(data || []);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load courts');
      setCourts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReservations = useCallback(async (date: string) => {
    if (!date) return;
    try {
      const reservations = await CourtService.getReservations(date);
      setMyReservations(reservations || []);
    } catch (err) {
      console.error(err);
      setMyReservations([]);
    }
  }, []);

  useEffect(() => {
    fetchCourts();
  }, [fetchCourts]);

  useEffect(() => {
    if (selectedDate) {
      fetchReservations(selectedDate);
    }
  }, [selectedDate, fetchReservations]);

  // Helper function to get court type emoji
  function getCourtTypeEmoji(type: string): string {
    const t = (type || '').toLowerCase();
    switch (t) {
      case 'tennis': return '🎾';
      case 'basketball': return '🏀';
      case 'volleyball': return '🏐';
      case 'badminton': return '🏸';
      case 'table_tennis':
      case 'table-tennis':
      case 'pingpong':
      case 'ping_pong': return '🏓';
      case 'squash': return '🥅';
      case 'football':
      case 'soccer': return '⚽';
      default: return '🏟️';
    }
  }

  // Helper function to get court type color
  function getCourtTypeColor(type: string): string {
    const t = (type || '').toLowerCase();
    switch (t) {
      case 'tennis': return '#16a34a';
      case 'basketball': return '#ea580c';
      case 'volleyball': return '#2563eb';
      case 'badminton': return '#a21caf';
      case 'table_tennis':
      case 'table-tennis':
      case 'pingpong':
      case 'ping_pong': return '#0ea5e9';
      case 'squash': return '#b91c1c';
      case 'football':
      case 'soccer': return '#15803d';
      default: return '#4b5563';
    }
  }

  // Format court type for display
  function formatCourtType(type: string): string {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  // Get unique court types
  const uniqueCourtTypes = useMemo(() => {
    const typeMap = new Map<string, CourtType>();
    courts.forEach(court => {
      const normalizedType = (court.courtType || '').toLowerCase();
      if (!typeMap.has(normalizedType)) {
        typeMap.set(normalizedType, court);
      }
    });
    return Array.from(typeMap.values());
  }, [courts]);

  // Get available slots for selected date
  const availableSlots = useMemo(() => {
    if (!selectedDate) return [];
    const slots: CourtSlot[] = [];
    
    courts.forEach(court => {
      (court.availableSlots || []).forEach((slot: any) => {
        try {
          const slotDate = typeof slot === 'string' ? slot : (slot.startTime || slot.time);
          if (!slotDate) return;
          
          const dt = new Date(slotDate);
          if (isoDateLocal(dt) === selectedDate) {
            const reservation = myReservations.find(r => 
              r.courtId === court._id && 
              (r.slot === slotDate || new Date(r.slot).getTime() === dt.getTime())
            );
            
            slots.push({
              courtId: court._id,
              courtType: court.courtType,
              slot: slotDate,
              isReserved: !!reservation,
              reservedBy: reservation?.userId
            });
          }
        } catch (e) {
          // ignore parse errors
        }
      });
    });
    
    return slots.sort((a, b) => new Date(a.slot).getTime() - new Date(b.slot).getTime());
  }, [courts, selectedDate, myReservations]);

  // Group available slots by court type for the selected day (one card per sport)
  const groupedByType = useMemo(() => {
    if (!selectedDate) return [] as { type: string; count: number; earliest?: Date }[];
    const map = new Map<string, { type: string; count: number; earliest?: Date }>();
    courts.forEach(court => {
      const t = (court.courtType || '').toLowerCase();
      const daySlots: Date[] = (court.availableSlots || []).map((s: any) => {
        try {
          const dt = new Date(typeof s === 'string' ? s : (s.startTime || s.time));
          return dt;
        } catch { return null as unknown as Date; }
      }).filter(Boolean).filter((dt: Date) => isoDateLocal(dt) === selectedDate);
      if (daySlots.length === 0) return;
      const existing = map.get(t) || { type: t, count: 0, earliest: undefined };
      existing.count += daySlots.length;
      const earliest = daySlots.sort((a, b) => a.getTime() - b.getTime())[0];
      if (!existing.earliest || (earliest && earliest < existing.earliest)) existing.earliest = earliest;
      map.set(t, existing);
    });
    return Array.from(map.values()).sort((a, b) => a.type.localeCompare(b.type));
  }, [courts, selectedDate]);

  // Reserve a court slot
  async function handleReserveSlot(courtId: string, slot: string) {
    setReservingSlot(`${courtId}-${slot}`);
    try {
      await CourtService.reserveCourt({ courtId, slot });
      await fetchCourts();
      if (selectedDate) await fetchReservations(selectedDate);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to reserve court');
    } finally {
      setReservingSlot(null);
    }
  }

  // Cancel a reservation
  async function handleCancelReservation(courtId: string, slot: string) {
    if (!confirm('Are you sure you want to cancel this reservation?')) return;
    
    setCancelingSlot(`${courtId}-${slot}`);
    try {
      await CourtService.cancelReservation({ courtId, slot });
      await fetchCourts();
      if (selectedDate) await fetchReservations(selectedDate);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to cancel reservation');
    } finally {
      setCancelingSlot(null);
    }
  }

  // Check if user has reserved this slot
  function isSlotReservedByUser(slot: CourtSlot): boolean {
    if (!currentUserId) return false;
    return slot.isReserved && slot.reservedBy === currentUserId;
  }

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

  return (
    <DashboardLayout>
      <Box
        sx={{
          bgcolor: isLight ? lightPalette.background : 'background.default',
          minHeight: '100vh',
          py: 4
        }}
      >
        <Container maxWidth="xl">
          {/* Header with gradient background */}
          <Box
            sx={{
              background: isLight
                ? `linear-gradient(135deg, ${lightPalette.surface} 0%, ${lightPalette.surfaceAlt} 100%)`
                : 'linear-gradient(135deg, rgba(76, 57, 124, 0.08) 0%, rgba(69, 72, 161, 0.08) 100%)',
              borderRadius: 4,
              p: 4,
              mb: 4,
              border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)',
              boxShadow: isLight ? lightPalette.shadowSm : '0 8px 32px rgba(67, 59, 130, 0.08)'
            }}
          >
            <Stack direction="row" alignItems="center" spacing={3}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 80,
                  height: 80,
                  borderRadius: 3,
                  background: isLight
                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)`
                    : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
                  boxShadow: isLight ? lightPalette.shadowMd : '0 8px 24px rgba(76, 74, 122, 0.25)',
                  transform: 'rotate(-5deg)',
                  transition: 'transform 0.3s ease',
                  '&:hover': {
                    transform: 'rotate(0deg) scale(1.05)'
                  }
                }}
              >
                <SportsTennisIcon sx={{ fontSize: 48, color: isLight ? lightPalette.icon : '#fff', transform: 'rotate(5deg)' }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography
                  variant="h2"
                  component="h1"
                  sx={{
                    fontWeight: 800,
                    color: isLight ? lightPalette.heading : undefined,
                    background: isLight
                      ? undefined
                      : 'linear-gradient(135deg, #8b7eb8 0%, #9b86bd 100%)',
                    WebkitBackgroundClip: isLight ? undefined : 'text',
                    WebkitTextFillColor: isLight ? undefined : 'transparent',
                    mb: 1,
                    letterSpacing: '-0.02em'
                  }}
                >
                  Court Schedules
                </Typography>
                <Typography
                  variant="h6"
                  sx={{ color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)', fontWeight: 400 }}
                >
                  🎾 Find courts, check availability, reserve your play time
                </Typography>
              </Box>
            </Stack>
          </Box>

          {/* All Court Types Section */}
          <Card
            sx={{
              background: isLight
                ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                : 'linear-gradient(135deg, rgba(76, 57, 124, 0.06) 0%, rgba(69, 72, 161, 0.06) 100%)',
              border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)',
              borderRadius: 4,
              mb: 3,
              boxShadow: isLight ? lightPalette.shadowSm : '0 8px 32px rgba(67, 59, 130, 0.1)'
            }}
          >
            <CardContent sx={{ p: 4 }}>
              <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    background: isLight
                      ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)`
                      : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
                    boxShadow: isLight ? lightPalette.shadowSm : '0 4px 12px rgba(76, 74, 122, 0.3)'
                  }}
                >
                  <SportsTennisIcon sx={{ fontSize: 26, color: isLight ? lightPalette.icon : '#fff' }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ color: isLight ? lightPalette.heading : '#fff', fontWeight: 700, mb: 0.5 }}>
                    All Court Types
                  </Typography>
                  <Typography variant="body2" sx={{ color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.6)' }}>
                    {uniqueCourtTypes.length} court type{uniqueCourtTypes.length !== 1 ? 's' : ''} available
                  </Typography>
                </Box>
              </Stack>
              {uniqueCourtTypes.length === 0 ? (
                <Box
                  sx={{
                    textAlign: 'center',
                    py: 6,
                    background: isLight
                      ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)`
                      : 'linear-gradient(135deg, rgba(20, 18, 45, 0.4) 0%, rgba(54, 44, 98, 0.2) 100%)',
                    borderRadius: 3,
                    border: isLight ? `1px dashed ${lightPalette.border}` : '1px dashed rgba(107, 89, 170, 0.3)'
                  }}
                >
                  <SportsTennisIcon sx={{ fontSize: 48, color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.3)', mb: 2 }} />
                  <Typography sx={{ color: isLight ? lightPalette.body : 'rgba(255,255,255,0.7)', fontWeight: 500 }}>
                    No court types found.
                  </Typography>
                </Box>
              ) : (
                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: {
                      xs: 'repeat(1, minmax(0,1fr))',
                      sm: `repeat(${Math.min(uniqueCourtTypes.length, 2)}, minmax(0,1fr))`,
                      md: `repeat(${Math.min(uniqueCourtTypes.length, 3)}, minmax(0,1fr))`,
                      lg: `repeat(${uniqueCourtTypes.length}, minmax(0,1fr))`
                    },
                    alignItems: 'stretch',
                    justifyItems: 'stretch'
                  }}
                >
                  {uniqueCourtTypes.map((court) => {
                    const normalizedType = (court.courtType || '').toLowerCase();
                    const hasSlotsForSelectedDate = !!(selectedDate && courts.some(c =>
                      (c.courtType || '').toLowerCase() === normalizedType &&
                      (c.availableSlots || []).some((slot: any) => {
                        try {
                          const slotDate = typeof slot === 'string' ? slot : (slot.startTime || slot.time);
                          if (!slotDate) return false;
                          return isoDateLocal(new Date(slotDate)) === selectedDate;
                        } catch {
                          return false;
                        }
                      })
                    ));

                    return (
                      <Box
                        key={normalizedType}
                        sx={{
                          position: 'relative',
                          background: isLight
                            ? hasSlotsForSelectedDate
                              ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                              : `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.cardMuted} 100%)`
                            : hasSlotsForSelectedDate
                              ? `linear-gradient(135deg, ${getCourtTypeColor(normalizedType)}dd 0%, ${getCourtTypeColor(normalizedType)}aa 100%)`
                              : 'linear-gradient(135deg, rgba(76, 74, 122, 0.2) 0%, rgba(90, 64, 114, 0.2) 100%)',
                          border: isLight
                            ? hasSlotsForSelectedDate
                              ? '1px solid rgba(37,99,235,0.35)'
                              : `1px solid ${lightPalette.border}`
                            : hasSlotsForSelectedDate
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
                          cursor: hasSlotsForSelectedDate ? 'pointer' : 'default',
                          boxShadow: isLight ? (hasSlotsForSelectedDate ? lightPalette.shadowMd : lightPalette.shadowSm) : 'none',
                          '&:hover': {
                            boxShadow: isLight
                              ? lightPalette.shadowMd
                              : hasSlotsForSelectedDate
                                ? '0 8px 24px rgba(76, 74, 122, 0.3)'
                                : 'none',
                            transform: 'translateY(-2px)',
                            borderColor: isLight ? '#d1d5db' : hasSlotsForSelectedDate ? 'rgba(139, 126, 184, 0.7)' : 'rgba(107, 89, 170, 0.3)'
                          }
                        }}
                      >
                        {hasSlotsForSelectedDate && (
                          <Box
                            sx={{
                              position: 'absolute',
                              top: 8,
                              right: 8,
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              background: isLight
                                ? `linear-gradient(135deg, ${lightPalette.success} 0%, #22c55e 100%)`
                                : 'linear-gradient(135deg, #15803d 0%, #166534 100%)',
                              boxShadow: isLight ? '0 0 8px rgba(34, 197, 94, 0.35)' : '0 0 8px rgba(21, 128, 61, 0.6)'
                            }}
                          />
                        )}
                        <Box sx={{ fontSize: '2rem', mb: 1 }}>{getCourtTypeEmoji(normalizedType)}</Box>
                        <Typography
                          sx={{
                            color: isLight ? (hasSlotsForSelectedDate ? lightPalette.heading : lightPalette.body) : hasSlotsForSelectedDate ? '#fff' : 'rgba(255,255,255,0.6)',
                            fontWeight: hasSlotsForSelectedDate ? 700 : 600,
                            fontSize: '0.95rem',
                            textTransform: 'capitalize',
                            letterSpacing: '0.5px'
                          }}
                        >
                          {formatCourtType(normalizedType)}
                        </Typography>
                        {hasSlotsForSelectedDate && (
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

          {/* Calendar Section */}
          <Box sx={{ mb: 3 }}>
            <CourtCalendar
              courts={courts}
              selectedDate={selectedDate || undefined}
              onSelectDate={(d) => {
                setSelectedDate(d);
              }}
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
                  onClick={() => fetchCourts()}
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

          {/* Court Slots Grid */}
          {loading && !error ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CircularProgress size={60} sx={{ color: isLight ? lightPalette.accent : '#a78bfa' }} />
              <Typography sx={{ mt: 3, color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)' }}>
                Loading courts...
              </Typography>
            </Box>
          ) : !selectedDate ? (
            <Fade in timeout={600}>
              <Card
                sx={{
                  background: isLight
                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                    : 'linear-gradient(135deg, rgba(76, 57, 124, 0.06) 0%, rgba(69, 72, 161, 0.06) 100%)',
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
                        background: isLight
                          ? `linear-gradient(135deg, ${lightPalette.surface} 0%, ${lightPalette.card} 100%)`
                          : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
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
                        📅 Pick Your Play Date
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
                        Select a date from the calendar above to discover available court slots and reserve your time
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Fade>
          ) : groupedByType.length === 0 ? (
            <Fade in timeout={600}>
              <Card
                sx={{
                  background: isLight
                    ? 'linear-gradient(135deg, #fff5f5 0%, #ffe4e6 100%)'
                    : 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(249, 115, 22, 0.1) 100%)',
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
                        background: isLight
                          ? 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)'
                          : 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(249, 115, 22, 0.2) 100%)',
                        border: isLight ? '3px dashed #fca5a5' : '3px dashed rgba(239, 68, 68, 0.4)'
                      }}
                    >
                      <SportsTennisIcon sx={{ fontSize: 72, color: isLight ? '#ef4444' : '#f87171' }} />
                    </Box>
                    <Stack alignItems="center" spacing={2}>
                      <Typography variant="h4" sx={{ color: isLight ? lightPalette.danger : '#fff', fontWeight: 700, textAlign: 'center' }}>
                        😴 No Courts Available
                      </Typography>
                      <Typography
                        variant="body1"
                        sx={{
                          color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)',
                          textAlign: 'center',
                          fontSize: '1.05rem'
                        }}
                      >
                        No court slots available for {selectedDate}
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
              {groupedByType.map(({ type, count, earliest }) => {
                const earliestTime = earliest ? new Date(earliest) : null;
                const color = getCourtTypeColor(type);
                const cardKey = `${type}-${selectedDate}`;
                return (
                  <Grid size={{ xs: 12, md: 6, lg: 4 }} key={cardKey}>
                    <Fade in timeout={400}>
                      <Card
                        sx={{
                          background: isLight
                            ? 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(241,245,249,0.75) 100%)'
                            : 'linear-gradient(135deg, rgba(20, 18, 45, 0.9) 0%, rgba(54, 44, 98, 0.15) 100%)',
                          border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.25)',
                          borderRadius: 3,
                          '&:hover': {
                            borderColor: isLight ? lightPalette.borderStrong : 'rgba(107, 89, 170, 0.5)',
                            transform: 'translateY(-8px) scale(1.02)',
                            boxShadow: isLight ? lightPalette.shadowLg : '0 16px 48px rgba(67, 59, 130, 0.2)',
                            '& .court-type-badge': { transform: 'scale(1.05)' }
                          },
                          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          position: 'relative'
                        }}
                      >
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            width: '200px',
                            height: '200px',
                            background: isLight
                              ? 'radial-gradient(circle, rgba(148,163,184,0.25) 0%, transparent 70%)'
                              : `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
                            pointerEvents: 'none',
                            zIndex: 0
                          }}
                        />
                        <Box
                          className="court-type-badge"
                          sx={{
                            background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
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
                            <Box sx={{ fontSize: '1.5rem' }}>{getCourtTypeEmoji(type)}</Box>
                            <Typography variant="h6" sx={{ color: 'white', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'capitalize' }}>
                              {formatCourtType(type)}
                            </Typography>
                          </Stack>
                        </Box>
                        <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1, p: 3 }}>
                          <Stack spacing={2.5}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 2, background: isLight ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)` : 'linear-gradient(135deg, rgba(167, 139, 250, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)', border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(167, 139, 250, 0.3)'} }>
                                <CalendarTodayIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : '#a78bfa' }} />
                              </Box>
                              <Typography sx={{ color: isLight ? lightPalette.body : '#fff', fontWeight: 500, fontSize: '0.95rem' }}>
                                {selectedDate}
                                {earliestTime ? ` • first slot ${earliestTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                              </Typography>
                            </Stack>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 2, background: isLight ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)` : 'linear-gradient(135deg, rgba(107, 89, 170, 0.12) 0%, rgba(99, 72, 166, 0.12) 100%)', border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)'} }>
                                <EventAvailableIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : '#a78bfa' }} />
                              </Box>
                              <Chip label={`${count} slot${count === 1 ? '' : 's'} today`} size="small" sx={{ background: isLight ? lightPalette.cardMuted : 'linear-gradient(135deg, #15803d 0%, #166534 100%)', color: isLight ? lightPalette.heading : 'white', fontWeight: 700, px: 1.5, py: 0.5, fontSize: '0.875rem', boxShadow: isLight ? lightPalette.shadowSm : '0 2px 8px rgba(0,0,0,0.2)', border: isLight ? `1px solid ${lightPalette.border}` : undefined }} />
                            </Stack>
                            <Box sx={{ pt: 2 }}>
                              <Button
                                fullWidth
                                variant="contained"
                                onClick={() => navigate(`/courts/reserve/${type}?date=${selectedDate}`)}
                                sx={{
                                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                  border: '1px solid rgba(59,130,246,0.4)',
                                  textTransform: 'none',
                                  fontWeight: 700,
                                  py: 1.5,
                                  fontSize: '1rem',
                                  borderRadius: 2,
                                  boxShadow: '0 4px 16px rgba(59,130,246,0.35)'
                                }}
                              >
                                View and Reserve
                              </Button>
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
    </DashboardLayout>
  );
}
