const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:4000'

type ReqOptions = RequestInit & { body?: unknown }

export async function api<T = unknown>(path: string, options: ReqOptions = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  const headers: Record<string, string> = {
    'Accept': 'application/json',
  }

  // Only set default Content-Type if not already provided
  const hasContentType = options.headers && Object.keys(options.headers).some(
    key => key.toLowerCase() === 'content-type'
  )
  if (!hasContentType) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) headers['Authorization'] = `Bearer ${token}`

  const init: RequestInit = {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  }

  // Don't stringify FormData - send it as-is
  if (options.body && typeof options.body !== 'string' && !(options.body instanceof FormData)) {
    init.body = JSON.stringify(options.body)
  } else if (options.body) {
    init.body = options.body as BodyInit
  }

  const res = await fetch(`${API_BASE}${path}`, init)
  // debug: log request
  try {
    console.debug('[api] request]', init.method || 'GET', `${API_BASE}${path}`)
  } catch (err) {
    // ignore logging errors
    void err
  }

  const text = await res.text()
  let data: unknown = undefined
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    // not json
    data = text
  }

  // debug: log response status and body
  try {
    console.debug('[api] response]', res.status, data)
  } catch (err) {
    void err
  }

  if (!res.ok) {
    const errorData = data as { message?: string; error?: string }
    // Prefer the detailed error message over the generic message
    const message = errorData?.error || errorData?.message || res.statusText || 'Request failed'
    const err = new Error(String(message))
    ;(err as unknown as { status?: number }).status = res.status
    ;(err as unknown as { body?: unknown }).body = data
    console.error('[api] error]', res.status, data)
    throw err
  }

  return data as T
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}
