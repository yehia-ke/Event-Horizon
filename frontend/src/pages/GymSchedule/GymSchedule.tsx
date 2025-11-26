import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom'
import GymCalendar from '../../components/GymCalendar/GymCalendar';
import { isoDateLocal } from '../../utils/date';
import { getAllSessions } from '../../api/sessions';
import Button from '@mui/material/Button'
import { useTheme } from '@mui/material/styles'
import DashboardCard from '../../components/DashboardCard/DashboardCard'
import DashboardLayout from '../Student/components/DashboardLayout'

interface Session {
  _id: string;
  startDate: string;
  duration: number;
  sessionType: string;
  participants: Array<{ _id: string; firstName?: string; lastName?: string; email?: string }>;
  maxParticipants: number;
}

const GymSchedule: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [leavingSessionId, setLeavingSessionId] = useState<string | null>(null);
  const navigate = useNavigate()
  const theme = useTheme()

  // Get current user ID from JWT
  function getCurrentUserId() {
    const token = localStorage.getItem('token')
    if (!token) return null
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.id || payload._id || null
    } catch {
      return null
    }
  }

  const currentUserId = getCurrentUserId();

  // Get dashboard path based on user type
  function getDashboardPath(): string {
    const token = localStorage.getItem('token')
    if (!token) return '/dashboard'
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      const userType = payload.role || payload.userType
      switch (userType) {
        case 'student': return '/student'
        case 'staff': return '/staff'
        case 'professor': return '/professor'
        case 'ta': return '/ta'
        case 'events_office': return '/events-office'
        case 'admin': return '/admin'
        default: return '/dashboard'
      }
    } catch {
      return '/dashboard'
    }
  }

  // Fetch sessions
  const fetchSessions = useCallback(async (monthParam?: string) => {
    const target = monthParam ?? month
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/sessions?month=${target}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!response.ok) {
        const text = await response.text().catch(() => null)
        throw new Error(text || 'Failed to fetch sessions')
      }
      const data: unknown = await response.json();
      let sessionsData: Session[] = []
      if (Array.isArray(data)) {
        sessionsData = data as Session[];
      } else if (data && typeof data === 'object' && 'sessions' in data) {
        if (Array.isArray((data as any).sessions)) sessionsData = (data as any).sessions as Session[];
      }
      
      // Filter sessions by selected month
      try {
        const [yearStr, monthStr] = (target ?? month).split('-')
        const year = Number(yearStr)
        const mon = Number(monthStr) - 1
        const monthStart = new Date(year, mon, 1, 0, 0, 0, 0)
        const nextMonthStart = new Date(year, mon + 1, 1, 0, 0, 0, 0)
        const filtered = sessionsData.filter(s => {
          const sd = new Date(s.startDate)
          return sd >= monthStart && sd < nextMonthStart
        })
        setSessions(filtered)
      } catch {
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

  // Format session type for display
  function formatSessionType(type: string): string {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  // Get session type color
  function getSessionTypeColor(type: string): string {
    const map: Record<string, string> = {
      yoga: '#7c3aed',
      pilates: '#ec4899',
      zumba: '#f97316',
      cross_circuit: '#ef4444',
      aerobics: '#3b82f6',
      kickboxing: '#10b981'
    }
    return map[type] || '#6b7280' // gray-500
  }

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: theme.palette.primary.main }}>🏋️ Gym Schedule</h1>
          <Button onClick={() => navigate(getDashboardPath())} variant="contained" color="primary" size="medium" className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </Button>
        </div>

        {/* Month Selector */}
        <DashboardCard sx={{ p: 2, mb: 6 }}>
          <div className="flex items-center gap-4">
            <label className="text-gray-300 font-medium">Select Month:</label>
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              className="px-4 py-2 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa] focus:outline-none"
            />
            <button
              onClick={() => fetchSessions()}
              disabled={loading}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </DashboardCard>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span><strong>Error:</strong> {error}</span>
              </div>
              <button 
                onClick={() => fetchSessions()} 
                disabled={loading}
                className="bg-red-700 hover:bg-red-600 text-white px-3 py-1 rounded transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Sessions Grid */}
        {loading && !error ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a78bfa] mx-auto"></div>
            <p className="mt-4 text-gray-300">Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-[#1a1629] rounded-xl p-12 text-center border border-[#271E37]">
            <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-gray-400 text-lg">No gym sessions available for this month</p>
            <p className="text-gray-500 mt-2">Check back later or select a different month</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map(session => {
              const isRegistered = isUserRegistered(session);
              const availableSpots = getAvailableSpots(session);
              const isFull = availableSpots === 0;
              const isPast = new Date(session.startDate) <= new Date();
              
              return (
                <div
                  key={session._id}
                  className="bg-[#1a1629] rounded-xl border border-[#271E37] overflow-hidden hover:border-[#a78bfa] transition-all duration-200 shadow-xl hover:shadow-2xl hover:-translate-y-1"
                >
                  {/* Session Type Badge */}
                  <div style={{ background: getSessionTypeColor(session.sessionType) }} className="px-4 py-3">
                    <h3 className="text-white font-bold text-lg">
                      {formatSessionType(session.sessionType)}
                    </h3>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Date & Time */}
                    <div className="flex items-center gap-2 text-gray-300">
                      <svg className="w-5 h-5 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{new Date(session.startDate).toLocaleString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</span>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center gap-2 text-gray-300">
                      <svg className="w-5 h-5 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{session.duration} hour{session.duration !== 1 ? 's' : ''}</span>
                    </div>

                    {/* Capacity */}
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-[#a78bfa]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className={`${isFull ? 'text-red-400' : availableSpots <= 5 ? 'text-yellow-400' : 'text-green-400'}`}>
                        {availableSpots} / {session.maxParticipants} spots available
                      </span>
                    </div>

                    {/* Action Button */}
                    <div className="pt-3">
                      {isPast ? (
                        <div className="text-center py-2 text-gray-500 text-sm">
                          Session Completed
                        </div>
                      ) : isRegistered ? (
                        <button
                          onClick={() => handleLeaveSession(session._id)}
                          disabled={leavingSessionId === session._id}
                          className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
                        >
                          {leavingSessionId === session._id ? 'Leaving...' : '✓ Registered - Click to Leave'}
                        </button>
                      ) : isFull ? (
                        <div className="w-full bg-gray-700 text-gray-400 px-4 py-2 rounded-lg text-center font-medium">
                          Session Full
                        </div>
                      ) : (
                        <button
                          onClick={() => handleJoinSession(session._id)}
                          disabled={joiningSessionId === session._id}
                          className="w-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
                        >
                          {joiningSessionId === session._id ? 'Joining...' : 'Join Session'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default GymSchedule;
