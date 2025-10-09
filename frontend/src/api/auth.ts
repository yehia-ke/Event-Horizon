import { api, setToken } from './client'

export async function register(data: Record<string, unknown>) {
  const res = (await api('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })) as any

  if (res && res.token) setToken(res.token)
  return res
}

export async function login(data: { email: string; password: string }) {
  const res = (await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })) as any

  if (res && res.token) setToken(res.token)
  return res
}

export function logout() {
  setToken(null)
}
