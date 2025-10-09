import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../../api/client'

export default function RoleBasedRedirect() {
  const [loading, setLoading] = useState(true)
  const [redirectPath, setRedirectPath] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res: unknown = await api('/api/auth/me', { method: 'GET' })
        if (!mounted) return
        
        let role: string | undefined
        if (res && typeof res === 'object' && 'user' in res) {
          const u = (res as { user?: unknown }).user
          if (u && typeof u === 'object' && 'role' in u) {
            role = (u as { role?: unknown }).role as string | undefined
          }
        }
        
        // Route based on role
        switch (role) {
          case 'admin':
            setRedirectPath('/admin')
            break
          case 'student':
            setRedirectPath('/student')
            break
          case 'staff':
            setRedirectPath('/staff')
            break
          case 'professor':
            setRedirectPath('/professor')
            break
          case 'ta':
            setRedirectPath('/ta')
            break
          case 'events_office':
            setRedirectPath('/events-office')
            break
          case 'vendor':
            setRedirectPath('/vendor')
            break
          default:
            setRedirectPath('/login')
            break
        }
      } catch {
        if (!mounted) return
        setRedirectPath('/login')
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
          <p className="mt-2 text-gray-300">Redirecting...</p>
        </div>
      </div>
    )
  }

  if (redirectPath) {
    return <Navigate to={redirectPath} replace />
  }

  return <Navigate to="/login" replace />
}