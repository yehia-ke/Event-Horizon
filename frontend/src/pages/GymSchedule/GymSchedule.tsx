import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom'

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
  const [month, setMonth] = useState('2025-10');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate()

  

  // Extracted fetch function so it can be called from Retry and other places
  const fetchSessions = useCallback(async (monthParam?: string) => {
    const target = monthParam ?? month
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/sessions?month=${target}`);
      if (!response.ok) {
        const text = await response.text().catch(() => null)
        throw new Error(text || 'Failed to fetch sessions')
      }
      const data: unknown = await response.json();
      // backend returns an array of sessions; some clients may return { sessions: [] }
      let sessionsData: Session[] = []
      if (Array.isArray(data)) {
        sessionsData = data as Session[]
      } else if (data && typeof data === 'object' && 'sessions' in data) {
        const d = data as { sessions?: unknown }
        if (Array.isArray(d.sessions)) sessionsData = d.sessions as Session[]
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

      {/* Session table */}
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
    </div>
  );
};

export default GymSchedule;
