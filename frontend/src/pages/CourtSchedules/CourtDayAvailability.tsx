import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '@mui/material/Button'
import { useTheme } from '@mui/material/styles'
import CourtService, { CourtType } from '../../api/court';
import { isoDateLocal, formatDateUTC } from '../../utils/date';
import DashboardLayout from '../Student/components/DashboardLayout';

export default function CourtDayAvailability() {
  const { date } = useParams<{ date: string }>(); // yyyy-mm-dd
  const navigate = useNavigate();
  const theme = useTheme()
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [reserving, setReserving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    CourtService.getAllCourts().then(setCourts).catch(() => setCourts([]));
  }, []);

  useEffect(() => {
    if (date) {
      CourtService.getReservations(date).then(setReservations).catch(() => setReservations([]));
    }
  }, [date]);

  useEffect(() => {
    // fetch current user id
    import('../../api/auth').then(mod => mod.getCurrentUser()).then((res: any) => {
      const id = res?.user?._id || res?.user?.id || null;
      setCurrentUserId(id);
    }).catch(() => setCurrentUserId(null));
  }, []);

    const reservedMap = useMemo(() => {
    const map: Record<string, { reservationId: string; userId?: string }> = {};
    for (const r of reservations) {
      const cid = typeof r.court === 'string' ? r.court : (r.court?._id || '');
      if (!cid) continue;
      map[`${cid}-${new Date(r.slot).getTime()}`] = { reservationId: r._id, userId: r.user?._id || r.user };
    }
    return map;
  }, [reservations]);

  function reserve(courtId: string, slot: string) {
    setError(null); setSuccess(null); setReserving(`${courtId}:${slot}`);
    CourtService.reserveCourt({ courtId, slot })
      .then(r => {
        setSuccess('Reserved successfully');
        setReservations(prev => [...prev, r.reservation]);
        // broadcast updated court slots to calendar
        try { window.dispatchEvent(new CustomEvent('courtReservationChanged', { detail: { court: r.court } })); } catch(e){}
      })
      .catch(err => {
        setError(err?.message || 'Failed to reserve');
      })
      .finally(() => setReserving(null));
  }

  function unreserve(reservationId: string, courtId: string, slot: string) {
    setError(null); setSuccess(null); setReserving(`${courtId}:${slot}`);
    CourtService.cancelReservation({ reservationId, courtId, slot })
      .then(() => {
        setSuccess('Reservation cancelled');
        setReservations(prev => prev.filter(r => r._id !== reservationId));
        // fetch updated court slots
        CourtService.getCourtById(courtId).then(c => {
          try { window.dispatchEvent(new CustomEvent('courtReservationChanged', { detail: { court: { _id: c._id, availableSlots: c.availableSlots } } })); } catch(e){}
        }).catch(()=>{});
      })
      .catch(err => setError(err?.message || 'Failed to cancel'))
      .finally(() => setReserving(null));
  }

  // Build today's slot list including BOTH available slots and reserved slots (so user can unreserve).
  const slotsByCourtToday = useMemo(() => {
    if (!date) return [] as { court: CourtType; slot: string }[];
    const out: { court: CourtType; slot: string }[] = [];
    const seen = new Set<string>(); // key: courtId-timestamp

    // Include available (unreserved) slots
    for (const court of courts) {
      for (const slot of court.availableSlots || []) {
        const ts = new Date(slot).getTime();
        const key = `${court._id}-${ts}`;
        if (seen.has(key)) continue;
        if (isoDateLocal(slot) === date) {
          out.push({ court, slot });
          seen.add(key);
        }
      }
    }

    // Include reserved slots for this day (even if removed from availableSlots)
    for (const r of reservations) {
      const cid = typeof r.court === 'string' ? r.court : (r.court?._id || '');
      if (!cid || !r.slot) continue;
      if (isoDateLocal(r.slot) !== date) continue;
      const ts = new Date(r.slot).getTime();
      const key = `${cid}-${ts}`;
      if (seen.has(key)) continue; // already added as available
      const court = courts.find(c => c._id === cid);
      if (!court) continue; // court might not be loaded yet
      out.push({ court, slot: r.slot });
      seen.add(key);
    }

    return out.sort((a, b) => new Date(a.slot).getTime() - new Date(b.slot).getTime());
  }, [courts, date, reservations]);

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6" style={{ color: theme.palette.primary.main }}>Court Availability for {date}</h1>
        <Button onClick={() => navigate(-1)} variant="contained" color="primary" className="mb-4">Back</Button>
        {error && <div className="mb-4 text-red-400 text-sm">{error}</div>}
        {success && <div className="mb-4 text-green-400 text-sm">{success}</div>}
        {slotsByCourtToday.length === 0 && (
          <div className="text-gray-300">No slots listed for this day.</div>
        )}
        <div className="space-y-4">
          {slotsByCourtToday.map(({ court, slot }) => {
            const key = `${court._id}-${new Date(slot).getTime()}`;
            const reserved = reservedMap[key];
            const isReserved = !!reserved;
            const isOwner = reserved?.userId && currentUserId && reserved.userId === currentUserId;
            return (
              <div key={key} className="bg-[#1a1629] bg-opacity-95 border border-[#271E37] rounded-xl p-4 flex items-center justify-between shadow-xl hover:shadow-2xl transition-all duration-200">
                <div>
                  <div className="text-[#a78bfa] font-semibold capitalize">{court.courtType} Court</div>
                  <div className="text-sm text-gray-300">Slot: {formatDateUTC(slot)}</div>
                  {isReserved && !isOwner && <div className="text-xs text-red-400 mt-1">Already reserved</div>}
                  {isReserved && isOwner && <div className="text-xs text-green-400 mt-1">You reserved this slot</div>}
                </div>
                {!isReserved && (
                  <button
                    disabled={reserving === `${court._id}:${slot}`}
                    onClick={() => reserve(court._id, slot)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-green-600 hover:bg-green-500 text-white`}
                  >
                    {reserving === `${court._id}:${slot}` ? 'Reserving...' : 'Reserve'}
                  </button>
                )}
                {isReserved && isOwner && (
                  <button
                    disabled={reserving === `${court._id}:${slot}`}
                    onClick={() => unreserve(reserved.reservationId, court._id, slot)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-red-600 hover:bg-red-500 text-white`}
                  >
                    {reserving === `${court._id}:${slot}` ? 'Cancelling...' : 'Unreserve'}
                  </button>
                )}
                {isReserved && !isOwner && (
                  <div className="px-4 py-2 rounded-lg text-sm font-medium text-gray-400">Unavailable</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
