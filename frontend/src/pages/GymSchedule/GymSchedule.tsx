import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom'
import GymCalendar from '../../components/GymCalendar/GymCalendar';
import { isoDateLocal } from '../../utils/date';
import { getAllSessions } from '../../api/sessions';

interface Session {
  _id: string;
  startDate: string;
  duration: number;
  sessionType: string;
  participants: string[];
  maxParticipants: number;
}

const GymSchedule: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0,7));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate()

  

  // Extracted fetch function so it can be called from Retry and other places
  const fetchSessions = useCallback(async (monthParam?: string) => {
    const target = monthParam ?? month
    setLoading(true);
    setError(null);
    try {
      const data: any = await getAllSessions();
      // backend returns an array of sessions; some deployments may return { sessions: [] }
      let sessionsData: Session[] = [];
      if (Array.isArray(data)) {
        sessionsData = data as Session[];
      } else if (data && typeof data === 'object' && 'sessions' in data) {
        if (Array.isArray((data as any).sessions)) sessionsData = (data as any).sessions as Session[];
      }
      // Filter sessions client-side by the selected month (backend currently returns all sessions)
      try {
        const [yearStr, monthStr] = (target ?? month).split('-')
        const year = Number(yearStr)
        const mon = Number(monthStr) - 1 // JS months 0-based
        const monthStart = new Date(year, mon, 1, 0, 0, 0, 0)
        const nextMonthStart = new Date(year, mon + 1, 1, 0, 0, 0, 0)
        const filtered = sessionsData.filter(s => {
          const sd = new Date(s.startDate)
          return sd >= monthStart && sd < nextMonthStart
        })
        setSessions(filtered)
      } catch {
        // if parsing fails, fallback to showing all
        setSessions(sessionsData)
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [month]);

  // call initially and when month changes
  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Gym Schedule - {month}</h1>
      <button
        onClick={() => navigate('/dashboard')}
        className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
      >
        Back to dashboard
      </button>

      {/* Calendar */}
      <div className="mt-4">
        <GymCalendar
          sessions={sessions}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            // Open a modal with sessions for this date if any
            const hasAny = sessions.some(s => isoDateLocal(new Date(s.startDate)) === d);
            if (hasAny) setShowModal(true);
          }}
        />
      </div>
      {/* Month selector */}
      <div className="mb-4">
        <label className="mr-2 font-medium">Select month:</label>
        <input
          type="month"
          value={month}
          onChange={e => setMonth(e.target.value)}
          className="border rounded px-2 py-1"
        />
      </div>

      {/* Session table for the selected month */}
      {loading && (
        <div className="mb-4 text-center text-gray-300">Loading sessions…</div>
      )}
      {error && (
        <div className="mb-4 p-3 bg-red-700 text-white rounded">
          <div className="flex items-center justify-between">
            <div>
              <strong>Error:</strong> {error}
            </div>
                  <div>
                    <button onClick={() => fetchSessions()} disabled={loading} className="ml-2 bg-white text-red-700 px-3 py-1 rounded">Retry</button>
                  </div>
          </div>
        </div>
      )}
      <table className="w-full border-collapse shadow-sm">
        <thead>
          <tr className="bg-blue-900 text-white">
            <th className="border px-4 py-2 text-left">Session Type</th>
            <th className="border px-4 py-2 text-left">Date & Time</th>
            <th className="border px-4 py-2 text-left">Duration (h)</th>
            <th className="border px-4 py-2 text-left">Max Participants</th>
          </tr>
        </thead>
        <tbody>
          {sessions.length === 0 && (
            <tr>
              <td colSpan={4} className="border px-4 py-2 text-center">No sessions available this month</td>
            </tr>
          )}
          {sessions.map(s => (
            <tr key={s._id} className="hover:bg-gray-600">
              <td className="border px-4 py-2">{s.sessionType}</td>
              <td className="border px-4 py-2">{new Date(s.startDate).toLocaleString()}</td>
              <td className="border px-4 py-2">{s.duration}</td>
              <td className="border px-4 py-2">{s.maxParticipants - s.participants.length}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Session Details Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setShowModal(false)} />
          <div className="relative z-10 w-full max-w-2xl mx-4 bg-[#1a1629] border border-[#271E37] rounded-xl shadow-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold text-[#a78bfa]">Sessions on {selectedDate}</h2>
              <button onClick={() => setShowModal(false)} className="px-3 py-1 rounded bg-[#271E37] text-white">Close</button>
            </div>
            <div className="space-y-3 max-h-[60vh] overflow-auto pr-1">
              {sessions.filter(s => isoDateLocal(new Date(s.startDate)) === selectedDate).map(s => (
                <div key={s._id} className="bg-[#0f0c18] border border-[#271E37] rounded-lg p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <div className="text-xs text-gray-400">Session Type</div>
                      <div className="text-[#a78bfa] font-medium capitalize">{s.sessionType}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Date & Time</div>
                      <div className="text-gray-200">{new Date(s.startDate).toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Duration (h)</div>
                      <div className="text-gray-200">{s.duration}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Max Participants</div>
                      <div className="text-gray-200">{s.maxParticipants}</div>
                    </div>
                  </div>
                </div>
              ))}
              {sessions.filter(s => isoDateLocal(new Date(s.startDate)) === selectedDate).length === 0 && (
                <div className="text-gray-300">No sessions for this day.</div>
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => { setShowModal(false); navigate(`/gym-schedule/day/${selectedDate}`) }}
                className="px-4 py-2 rounded bg-[#7c3aed] hover:bg-[#6d28d9] text-white"
              >
                Open Day View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GymSchedule;
