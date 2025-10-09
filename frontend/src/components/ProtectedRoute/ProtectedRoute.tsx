import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../../api/client'

type Props = { 
  children: React.ReactElement 
  allowedRoles: string[]
}

export default function ProtectedRoute({ children, allowedRoles }: Props) {
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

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
        
        if (role) {
          setUserRole(role)
          setIsAuthenticated(true)
        } else {
          setIsAuthenticated(false)
        }
      } catch {
        if (!mounted) return
        setIsAuthenticated(false)
        setUserRole(null)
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
          <p className="mt-2 text-gray-300">Checking permissions...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (userRole && !allowedRoles.includes(userRole)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}