import { api } from './client'

export type CurrentUser = {
  _id?: string
  id?: string
  name?: string
  firstName?: string
  lastName?: string
  email?: string
  gucId?: string
  studentOrStaffId?: string
  role?: string
  department?: string
  companyName?: string
  wallet?: number
  createdAt?: string
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const res = await api('/api/auth/me', { method: 'GET' })
  if (res && typeof res === 'object' && 'user' in res) {
    return (res as { user?: CurrentUser }).user || null
  }
  return null
}

export async function updateUserProfile(updates: Record<string, string>): Promise<CurrentUser> {
  const res = await api('/api/auth/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  })
  if (res && typeof res === 'object' && 'user' in res) {
    return (res as { user: CurrentUser }).user
  }
  throw new Error('Failed to update profile')
}
