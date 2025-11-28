import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Fade from '@mui/material/Fade';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CourtCalendar from '../../components/CourtCalendar/CourtCalendar';
import DashboardLayout from '../Student/components/DashboardLayout';
import CourtService, { CourtType } from '../../api/court';
import { isoDateLocal } from '../../utils/date';

function emojiFor(type: string) {
  const t = (type || '').toLowerCase();
  switch (t) {
    case 'tennis': return '🎾';
    case 'basketball': return '🏀';
    case 'football':
    case 'soccer': return '⚽';
    case 'volleyball': return '🏐';
    case 'badminton': return '🏸';
    case 'table_tennis':
    case 'table-tennis':
    case 'pingpong':
    case 'ping_pong': return '🏓';
    case 'squash': return '🥅';
    default: return '🏟️';
  }
}

export default function CourtReserveByType() {
  const { type = '' } = useParams<{ type: string }>();
  const location = useLocation();
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const navigate = useNavigate();

  const [courts, setCourts] = useState<CourtType[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [reservingKey, setReservingKey] = useState<string | null>(null);
  const [reservations, setReservations] = useState<any[]>([]);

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
      setCourts((data || []).filter(c => (c.courtType || '').toLowerCase() === type.toLowerCase()));
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load courts');
      setCourts([]);
    } finally {
      setLoading(false);
    }
  }, [type]);

  const fetchReservations = useCallback(async (date: string) => {
    try {
      const res = await CourtService.getReservations(date);
      setReservations(res || []);
    } catch (e) {
      setReservations([]);
    }
  }, []);

  useEffect(() => { fetchCourts(); }, [fetchCourts]);
  useEffect(() => { if (selectedDate) fetchReservations(selectedDate); }, [selectedDate, fetchReservations]);

  // Initialize selected date from query string (?date=yyyy-mm-dd)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const d = params.get('date');
    if (d) setSelectedDate(d);
  }, [location.search]);

  const slots = useMemo(() => {
    if (!selectedDate) return [] as { court: CourtType; slot: string; reservedBy?: string }[];
    const out: { court: CourtType; slot: string; reservedBy?: string }[] = [];
    const reserved = new Map<string, string | undefined>();
    for (const r of reservations) {
      const cid = typeof r.court === 'string' ? r.court : r.court?._id;
      if (!cid) continue;
      reserved.set(`${cid}-${new Date(r.slot).getTime()}`, r.user?._id || r.user);
    }
    for (const c of courts) {
      for (const s of c.availableSlots || []) {
        try {
          if (isoDateLocal(new Date(s)) !== selectedDate) continue;
          const key = `${c._id}-${new Date(s).getTime()}`;
          out.push({ court: c, slot: s, reservedBy: reserved.get(key) });
        } catch {}
      }
    }
    return out.sort((a,b) => new Date(a.slot).getTime() - new Date(b.slot).getTime());
  }, [courts, reservations, selectedDate]);

  async function reserve(courtId: string, slot: string) {
    setReservingKey(`${courtId}-${slot}`);
    try {
      await CourtService.reserveCourt({ courtId, slot });
      await fetchCourts();
      if (selectedDate) await fetchReservations(selectedDate);
    } catch (e:any) {
      setError(e?.message || 'Failed to reserve');
    } finally {
      setReservingKey(null);
    }
  }

  async function unreserve(courtId: string, slot: string) {
    setReservingKey(`${courtId}-${slot}`);
    try {
      await CourtService.cancelReservation({ courtId, slot });
      await fetchCourts();
      if (selectedDate) await fetchReservations(selectedDate);
    } catch (e:any) {
      setError(e?.message || 'Failed to cancel');
    } finally {
      setReservingKey(null);
    }
  }

  const lightPalette = {
    background: '#ffffff',
    surface: '#f7f9fc',
    surfaceAlt: '#eff4fb',
    card: '#ffffff',
    border: '#e2e8f0',
    heading: '#0f172a',
    muted: '#64748b',
    icon: '#1d4ed8',
    accent: '#2563eb',
    shadowSm: '0 2px 8px rgba(15,23,42,0.08)',
    shadowMd: '0 12px 32px rgba(15,23,42,0.12)'
  };

  return (
    <DashboardLayout>
      <Box sx={{ bgcolor: isLight ? lightPalette.background : 'background.default', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="xl">
          <Box sx={{
            background: isLight
              ? `linear-gradient(135deg, ${lightPalette.surface} 0%, ${lightPalette.surfaceAlt} 100%)`
              : 'linear-gradient(135deg, rgba(76, 57, 124, 0.08) 0%, rgba(69, 72, 161, 0.08) 100%)',
            borderRadius: 4,
            p: 4,
            mb: 4,
            border: isLight ? `1px solid ${lightPalette.border}` : '1px solid rgba(107, 89, 170, 0.2)',
            boxShadow: isLight ? lightPalette.shadowSm : '0 8px 32px rgba(67, 59, 130, 0.08)'
          }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box sx={{ fontSize: 48 }}>{emojiFor(type)}</Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3" sx={{ fontWeight: 800, color: isLight ? lightPalette.heading : undefined }}>Reserve {type} court</Typography>
                <Typography sx={{ color: isLight ? lightPalette.muted : 'rgba(255,255,255,0.7)' }}>Pick a date and reserve a slot</Typography>
              </Box>
              <Button variant="outlined" onClick={() => navigate(-1)}>Back</Button>
            </Stack>
          </Box>

          <Box sx={{ mb: 3 }}>
            <CourtCalendar
              courts={courts}
              selectedDate={selectedDate || undefined}
              onSelectDate={(d) => setSelectedDate(d)}
            />
          </Box>

          {error && (
            <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>
          )}

          {loading ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CircularProgress />
              <Typography sx={{ mt: 2 }}>Loading...</Typography>
            </Box>
          ) : !selectedDate ? (
            <Fade in timeout={400}>
              <Card sx={{ p: 4 }}>
                <CardContent>
                  <Stack alignItems="center" spacing={2}>
                    <CalendarTodayIcon />
                    <Typography>Select a date from the calendar above.</Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Fade>
          ) : slots.length === 0 ? (
            <Fade in timeout={400}>
              <Card sx={{ p: 4 }}>
                <CardContent>
                  <Stack alignItems="center" spacing={2}>
                    <Typography>No slots available for {selectedDate}.</Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Fade>
          ) : (
            <Box sx={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
              {slots.map(({ court, slot }) => {
                const key = `${court._id}-${new Date(slot).getTime()}`;
                const isPast = new Date(slot) <= new Date();
                const reservedBy = reservations.find(r => (r.court?._id || r.court) === court._id && new Date(r.slot).getTime() === new Date(slot).getTime())?.user;
                const isMine = reservedBy && (reservedBy._id || reservedBy) === currentUserId;
                const isReserved = !!reservedBy;
                return (
                  <Card key={key} sx={{ p: 2 }}>
                    <CardContent>
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <CalendarTodayIcon fontSize="small" />
                          <Typography>{new Date(slot).toLocaleString()}</Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <AccessTimeIcon fontSize="small" />
                          <Typography>1 hour slot</Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <EventAvailableIcon fontSize="small" />
                          <Typography>{isReserved ? (isMine ? 'Reserved by you' : 'Reserved') : 'Available'}</Typography>
                        </Stack>
                        <Box sx={{ pt: 1 }}>
                          {isPast ? (
                            <Button fullWidth disabled>Expired</Button>
                          ) : isReserved ? (
                            isMine ? (
                              <Button fullWidth variant="contained" color="error" disabled={reservingKey === key} onClick={() => unreserve(court._id, slot)}>
                                {reservingKey === key ? 'Cancelling...' : 'Cancel Reservation'}
                              </Button>
                            ) : (
                              <Button fullWidth disabled>Unavailable</Button>
                            )
                          ) : (
                            <Button fullWidth variant="contained" disabled={reservingKey === key} onClick={() => reserve(court._id, slot)}>
                              {reservingKey === key ? 'Reserving...' : 'Reserve'}
                            </Button>
                          )}
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          )}
        </Container>
      </Box>
    </DashboardLayout>
  );
}
