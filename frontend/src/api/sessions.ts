import { api } from './client'

// Types
export interface Session {
  _id: string
  startDate: string
  duration: number
  sessionType: 'yoga' | 'pilates' | 'zumba' | 'cross_circuit' | 'aerobics' | 'kickboxing'
  maxParticipants: number
  participants: Array<{
    _id: string
    firstName?: string
    lastName?: string
    email: string
    gucId?: string
  }>
  createdAt: string
  updatedAt: string
}

export interface CreateSessionData {
  startDate: string
  duration: number
  sessionType: string
  maxParticipants: number
}

export interface UpdateSessionData {
  startDate?: string
  duration?: number
  sessionType?: string
  maxParticipants?: number
}

// Get all sessions
export async function getAllSessions() {
  return api('/api/sessions', { method: 'GET' })
}

// Get session by ID
export async function getSessionById(sessionId: string) {
  return api(`/api/sessions/${sessionId}`, { method: 'GET' })
}

// Create new session (Events Office only)
export async function createSession(sessionData: CreateSessionData) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api('/api/sessions', {
    method: 'POST',
    body: sessionData as any
  })
}

// Update session (Events Office only)
export async function updateSession(sessionId: string, sessionData: UpdateSessionData) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api(`/api/sessions/${sessionId}`, {
    method: 'PUT',
    body: sessionData as any
  })
}

// Delete session (Events Office only)
export async function deleteSession(sessionId: string) {
  return api(`/api/sessions/${sessionId}`, { method: 'DELETE' })
}

// Join session (Students)
export async function joinSession(sessionId: string) {
  return api(`/api/sessions/${sessionId}/join`, { method: 'POST' })
}

// Leave session (Students/Events Office)
export async function leaveSession(sessionId: string, userId?: string) {
  const body = userId ? { userId } : {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api(`/api/sessions/${sessionId}/leave`, {
    method: 'POST',
    body: body as any
  })
}

// Get current user's sessions
export async function getUserSessions() {
  return api('/api/sessions/my-sessions', { method: 'GET' })
}