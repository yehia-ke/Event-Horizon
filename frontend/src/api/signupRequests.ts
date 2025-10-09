import { api } from './client'

export async function listSignupRequests() {
  return api('/api/signup-requests', { method: 'GET' })
}

export async function listSignupRequestsByStatus(status: string) {
  return api(`/api/signup-requests?status=${encodeURIComponent(status)}`, { method: 'GET' })
}

export async function approveSignupRequest(id: string) {
  return api(`/api/signup-requests/${id}/approve`, { method: 'POST' })
}

export async function rejectSignupRequest(id: string) {
  return api(`/api/signup-requests/${id}/reject`, { method: 'POST' })
}

export async function createSignupRequest(payload: Record<string, unknown>) {
  return api('/api/signup-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
}
