import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { login as apiLogin } from '../../api/auth'
import './App.css'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    // Check if there's a success message from signup
    if (location.state && typeof location.state === 'object' && 'message' in location.state) {
      const message = (location.state as { message?: unknown }).message
      if (typeof message === 'string') {
        setSuccessMessage(message)
        // Clear the message from location state
        window.history.replaceState({}, '', location.pathname)
      }
    }
  }, [location])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const res = await apiLogin({ email, password })
      if (res && res.token) {
        localStorage.setItem('token', res.token)
        navigate('/dashboard')
      } else {
        throw new Error('Login failed: No token received')
      }
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'message' in err ? (err as { message?: unknown }).message : String(err)
      setError(typeof msg === 'string' ? msg : String(msg) || 'Login failed')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <form onSubmit={handleSubmit} className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
          <h2 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">Welcome Back</h2>
          
          {successMessage && (
            <div className="text-green-400 mb-4 p-3 bg-green-900 bg-opacity-30 rounded-lg border border-green-800">
              {successMessage}
            </div>
          )}
          
          {error && (
            <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-300">Email</span>
              <input 
                type="email"
                className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                placeholder="Enter your email"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required
              />
            </label>
            
            <label className="block">
              <span className="text-sm font-medium text-gray-300">Password</span>
              <input 
                type="password" 
                className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                placeholder="Enter your password"
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
          </div>
          
          <button 
            type="submit" 
            className="w-full mt-6 bg-[#a78bfa] hover:bg-[#9333ea] text-[#271E37] font-semibold px-4 py-3 rounded-lg transition-colors duration-200"
          >
            Sign In
          </button>
          
          <div className="mt-6 text-center">
            <span className="text-gray-400">Don't have an account? </span>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="text-[#a78bfa] hover:text-[#9333ea] font-medium transition-colors"
            >
              Sign up
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Login
