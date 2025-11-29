import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import { getAllSessions, createSession, updateSession, deleteSession } from '../../api/sessions'
import type { Session, CreateSessionData, UpdateSessionData } from '../../api/sessions'
import PageContainer from './components/PageContainer'

interface User {
  id: string
  email: string
  role: string
  emailVerified: boolean
}

export default function SessionManagement() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  
  // Sessions State
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState<boolean>(false)
  const [sessionsError, setSessionsError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())
  
  // Form State
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false)
  const [editingSession, setEditingSession] = useState<Session | null>(null)
  const [formData, setFormData] = useState<CreateSessionData>({
    startDate: '',
    duration: 1,
    sessionType: 'yoga',
    maxParticipants: 20
  })
  const [formLoading, setFormLoading] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  const sessionTypes = [
    { value: 'yoga', label: 'Yoga' },
    { value: 'pilates', label: 'Pilates' },
    { value: 'zumba', label: 'Zumba' },
    { value: 'cross_circuit', label: 'Cross Circuit' },
    { value: 'aerobics', label: 'Aerobics' },
    { value: 'kickboxing', label: 'Kickboxing' }
  ]

  useEffect(() => {
    loadCurrentUser()
    loadSessions()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return

    const refreshInterval = setInterval(() => {
      loadSessions()
      setLastRefresh(new Date())
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(refreshInterval)
  }, [autoRefresh])

  async function loadCurrentUser() {
    try {
      const res = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object' && 'role' in userData) {
          setCurrentUser(userData as User)
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load user:', err)
      navigate('/login')
    }
  }

  async function loadSessions() {
    setSessionsLoading(true)
    setSessionsError(null)
    
    try {
      const response = await getAllSessions()
      if (Array.isArray(response)) {
        setSessions(response)
      } else {
        setSessions([])
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setSessionsError(typeof msg === 'string' ? msg : 'Failed to load sessions')
      setSessions([])
    } finally {
      setSessionsLoading(false)
    }
  }

  async function handleRefresh() {
    await loadSessions()
    setLastRefresh(new Date())
  }

  function handleLogout() {
    localStorage.removeItem('token')
    navigate('/login')
  }

  function resetForm() {
    setFormData({
      startDate: '',
      duration: 1,
      sessionType: 'yoga',
      maxParticipants: 20
    })
    setShowCreateForm(false)
    setEditingSession(null)
  }

  function startEdit(session: Session) {
    setEditingSession(session)
    setFormData({
      startDate: new Date(session.startDate).toISOString().slice(0, 16),
      duration: session.duration,
      sessionType: session.sessionType,
      maxParticipants: session.maxParticipants
    })
    setShowCreateForm(true)
  }

  // Helper to check if two time ranges overlap
  function rangesOverlap(startA: number, endA: number, startB: number, endB: number) {
    return startA < endB && startB < endA
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormLoading(true)
    setFormError(null)

    try {
      // Pre-check for overlapping sessions
      const newStart = new Date(formData.startDate).getTime()
      const newEnd = newStart + Math.round(formData.duration * 60 * 60 * 1000)
      const conflict = sessions.some(s => {
        // ignore the session we're editing
        if (editingSession && s._id === editingSession._id) return false
        const sStart = new Date(s.startDate).getTime()
        const sEnd = sStart + Math.round(s.duration * 60 * 60 * 1000)
        return rangesOverlap(newStart, newEnd, sStart, sEnd)
      })
      if (conflict) {
        setFormError('This session conflicts with an existing session. Please choose a different time or duration.')
        setFormLoading(false)
        return
      }
      if (editingSession) {
        // Update existing session (only allowed fields)
        const updateData: UpdateSessionData = {
          startDate: formData.startDate,
          duration: formData.duration
        }
        await updateSession(editingSession._id, updateData)
        alert('Session updated successfully!')
      } else {
        // Create new session
        await createSession(formData)
        alert('Session created successfully!')
      }
      
      resetForm()
      loadSessions()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to ${editingSession ? 'update' : 'create'} session: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(sessionId: string) {
    if (!confirm('Are you sure you want to delete this session? This action cannot be undone.')) {
      return
    }

    try {
      await deleteSession(sessionId)
      alert('Session deleted successfully!')
      loadSessions()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      alert(`Failed to delete session: ${typeof msg === 'string' ? msg : 'Unknown error'}`)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function getSessionTypeLabel(type: string) {
    const sessionType = sessionTypes.find(t => t.value === type)
    return sessionType ? sessionType.label : type
  }

  if (!currentUser) {
    return (
      <PageContainer title="Gym Session Management" breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Sessions' }]}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
            <p className="text-gray-300 mt-4">Loading...</p>
          </div>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer title="Gym Session Management" breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Sessions' }] }>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Gym Session Management</h1>
            <p className="text-gray-400">Manage gym sessions and participants</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-6 text-left">
          <button
            onClick={() => navigate('/events-office')}
            className="text-[#a78bfa] hover:text-white transition-colors text-sm"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* Controls */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-lg p-4 mb-6 border border-[#271E37]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-[#a78bfa] hover:bg-[#9333ea] text-white px-4 py-2 rounded-lg transition-colors text-sm"
              >
                Create New Session
              </button>
            </div>

            <div className="flex items-center gap-4">
              {/* Auto-refresh controls */}
              <div className="flex items-center gap-2 bg-[#1a1629] bg-opacity-95 px-3 py-2 rounded-lg border border-[#271E37]">
                <button
                  onClick={handleRefresh}
                  disabled={sessionsLoading}
                  className="text-[#a78bfa] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Refresh Now"
                >
                  <svg className={`w-4 h-4 ${sessionsLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="rounded border-gray-600 bg-[#1a1629] text-[#a78bfa] focus:ring-[#a78bfa] focus:ring-offset-0"
                  />
                  <span className="text-white text-sm">Auto-refresh</span>
                </label>
                <span className="text-gray-400 text-xs">
                  Last: {lastRefresh.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Create/Edit Form */}
        {showCreateForm && (
          <div className="bg-[#1a1629] bg-opacity-95 rounded-lg border border-[#271E37] p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              {editingSession ? 'Edit Session' : 'Create New Session'}
            </h2>
            
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formError && (
                <div className="md:col-span-2 bg-red-700 text-white p-3 rounded mb-2">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full bg-[#271E37] border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
              </div>

              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Duration (hours) *
                </label>
                <input
                  type="number"
                  min="0.5"
                  max="8"
                  step="0.5"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseFloat(e.target.value) })}
                  className="w-full bg-[#271E37] border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
              </div>

              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Session Type *
                </label>
                <select
                  value={formData.sessionType}
                  onChange={(e) => setFormData({ ...formData, sessionType: e.target.value })}
                  className="w-full bg-[#271E37] border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                >
                  {sessionTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Max Participants *
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.maxParticipants}
                  onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
                  className="w-full bg-[#271E37] border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
              </div>

              <div className="md:col-span-2 flex gap-4 justify-end">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="bg-[#a78bfa] hover:bg-[#9333ea] text-white px-6 py-2 rounded-lg transition-colors disabled:opacity-50"
                >
                  {formLoading ? 'Saving...' : editingSession ? 'Update Session' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Sessions List */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-lg border border-[#271E37] p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-white">All Sessions</h2>
            <span className="text-gray-400 text-sm">
              {sessions.length} session{sessions.length !== 1 ? 's' : ''} found
            </span>
          </div>
          
          {sessionsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
              <p className="text-gray-300 mt-4">Loading sessions...</p>
            </div>
          ) : sessionsError ? (
            <div className="text-center py-8">
              <p className="text-red-400 mb-4">{sessionsError}</p>
              <button
                onClick={loadSessions}
                className="bg-[#a78bfa] hover:bg-[#9333ea] text-white px-4 py-2 rounded-lg transition-colors"
              >
                Retry
              </button>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No sessions found. Create your first session!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div key={session._id} className="bg-[#271E37] bg-opacity-60 rounded-lg p-4 border border-gray-600">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-2">
                        <h3 className="text-lg font-semibold text-white">
                          {getSessionTypeLabel(session.sessionType)}
                        </h3>
                        <span className="bg-[#a78bfa] bg-opacity-20 text-white px-2 py-1 rounded-full text-xs">
                          {session.participants.length}/{session.maxParticipants} participants
                        </span>
                      </div>
                      
                      <div className="text-gray-300 space-y-1">
                        <p><strong>Date:</strong> {formatDate(session.startDate)}</p>
                        <p><strong>Duration:</strong> {session.duration} hour{session.duration !== 1 ? 's' : ''}</p>
                        {session.participants.length > 0 && (
                          <p><strong>Participants:</strong> {session.participants.map(p => `${p.firstName || ''} ${p.lastName || ''} (${p.email})`).join(', ')}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => startEdit(session)}
                        className="text-blue-400 hover:text-blue-300 hover:bg-blue-900 hover:bg-opacity-30 transition-colors px-3 py-1 rounded-lg border border-blue-800 border-opacity-30 text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(session._id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-900 hover:bg-opacity-30 transition-colors px-3 py-1 rounded-lg border border-red-800 border-opacity-30 text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  )
}