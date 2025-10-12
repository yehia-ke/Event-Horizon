import { api } from './client'

export async function getCurrentUser() {
  const res = await api('/api/auth/me', { method: 'GET' })
  if (res && typeof res === 'object' && 'user' in res) {
    return (res as { user?: { id?: string; _id?: string } }).user
  }
  return null
}
