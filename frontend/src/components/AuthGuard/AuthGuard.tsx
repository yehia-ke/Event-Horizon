import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../../api/client'

type Props = { 
  children: React.ReactElement 
}

export default function AuthGuard({ children }: Props) {
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        await api('/api/auth/me', { method: 'GET' })
        if (!mounted) return
        setIsAuthenticated(true)
      } catch {
        if (!mounted) return
        setIsAuthenticated(false)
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
          <p className="mt-2 text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    // If user is authenticated, redirect to their role-based home
    return <Navigate to="/dashboard" replace />
  }

  return children
}