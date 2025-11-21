import { api, setToken } from './client'

export async function register(data: Record<string, unknown>) {
  const res = await api('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }) as { token?: string; [key: string]: unknown }

  if (res && res.token) setToken(res.token)
  return res
}

export async function registerWithoutLogin(data: Record<string, unknown> | FormData) {
  const options: RequestInit = {
    method: 'POST',
  }

  // If data is FormData, don't set Content-Type (browser will set it with boundary)
  if (data instanceof FormData) {
    options.body = data
  } else {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(data)
  }

  const res = await api('/api/auth/register', options) as { token?: string; message?: string; [key: string]: unknown }

  // Don't set the token - user needs to login manually
  return res
}

export async function login(data: { email: string; password: string }) {
  const res = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }) as { token?: string; user?: unknown; [key: string]: unknown }

  if (res && res.token) setToken(res.token)
  return res
}

export function logout() {
  setToken(null)
}

export async function getCurrentUser() {
  return api('/api/auth/me', {
    method: 'GET',
  })
}
