import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAllSessions, joinSession, leaveSession, Session } from '../../api/sessions';
import { isoDateLocal } from '../../utils/date';
import { getCurrentUser } from '../../api/auth';

export default function GymDay() {
  const { date } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [meId, setMeId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        try {
          const me: any = await getCurrentUser();
          const id = me?.user?._id || me?.user?.id || null;
          setMeId(id);
        } catch {}
        const data: any = await getAllSessions();
        // data can be array or { sessions }
        const arr: Session[] = Array.isArray(data) ? data : (data?.sessions || []);
        setSessions(arr);
      } catch (e: any) {
        setError(e?.message || 'Failed to load sessions');
      }
    })();
  }, []);

  const todays = useMemo(() => {
    if (!date) return [] as Session[];
    return (sessions || []).filter(s => isoDateLocal(new Date(s.startDate)) === date)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [sessions, date]);

  const fmt = (dt: string) => new Date(dt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  const onJoin = async (id: string) => {
    try {
      setBusyId(id);
      await joinSession(id);
      // refresh minimal: bump participants client-side for UX
      setSessions(prev => prev.map(s => s._id === id ? { ...s, participants: [...s.participants, { _id: meId || 'me' } as any] } : s));
    } catch (e: any) {
      alert(e?.message || 'Failed to join');
    } finally {
      setBusyId(null);
    }
  };

  const onLeave = async (id: string) => {
    try {
      setBusyId(id);
      await leaveSession(id);
      setSessions(prev => prev.map(s => s._id === id ? { ...s, participants: s.participants.filter(p => (p as any)._id !== (meId || 'me')) } : s));
    } catch (e: any) {
      alert(e?.message || 'Failed to leave');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6">Gym Sessions for {date}</h1>
        <button onClick={() => navigate(-1)} className="mb-4 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg">Back</button>
        {error && <div className="mb-4 text-red-400 text-sm">{error}</div>}
        {todays.length === 0 && <div className="text-gray-300">No sessions scheduled for this day.</div>}
        <div className="space-y-3">
          {todays.map(s => {
            const count = s.participants?.length || 0;
            const full = count >= s.maxParticipants;
            const iAmIn = !!meId && (s.participants || []).some(p => (p as any)._id === meId);
            return (
              <div key={s._id} className="bg-[#1a1629] bg-opacity-95 border border-[#271E37] rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="text-[#a78bfa] font-semibold capitalize">{s.sessionType}</div>
                  <div className="text-sm text-gray-300">{fmt(s.startDate)} • {s.duration}h</div>
                  <div className="text-xs text-gray-400 mt-1">Attending: {count}/{s.maxParticipants}</div>
                </div>
                <div>
                  {!full && !iAmIn && (
                    <button disabled={busyId === s._id} onClick={() => onJoin(s._id)} className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-green-600 hover:bg-green-500 text-white">
                      {busyId === s._id ? 'Joining…' : 'Join'}
                    </button>
                  )}
                  {(full && !iAmIn) && (
                    <span className="px-4 py-2 rounded-lg text-sm font-medium text-gray-400">Full</span>
                  )}
                  {iAmIn && (
                    <button disabled={busyId === s._id} onClick={() => onLeave(s._id)} className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-red-600 hover:bg-red-500 text-white">
                      {busyId === s._id ? 'Leaving…' : 'Leave'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
