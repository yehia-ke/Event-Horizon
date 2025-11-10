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
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const res = await api('/api/auth/me', { method: 'GET' })
  if (res && typeof res === 'object' && 'user' in res) {
    return (res as { user?: CurrentUser }).user || null
  }
  return null
}
