import React, { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../../api/client'

type Props = { children: React.ReactElement }

export default function RequireAdmin({ children }: Props) {
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res: unknown = await api('/api/auth/me', { method: 'GET' })
        if (!mounted) return
        let role: string | undefined
        if (res && typeof res === 'object' && 'user' in res) {
          const u = (res as { user?: unknown }).user
          if (u && typeof u === 'object' && 'role' in u) role = (u as { role?: unknown }).role as string | undefined
        }
        setIsAdmin(role === 'admin')
      } catch {
        if (!mounted) return
        setIsAdmin(false)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  if (loading) return <div>Checking permissions…</div>
  if (!isAdmin) return <Navigate to="/login" replace />
  return children
}
