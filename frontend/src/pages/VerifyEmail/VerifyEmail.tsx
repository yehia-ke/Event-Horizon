import { useEffect, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { api } from '../../api/client'

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState<string>('')
  const [countdown, setCountdown] = useState<number>(3)
  const token = searchParams.get('token')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('No verification token provided')
      return
    }

    // Call the verification endpoint
    async function verifyToken(token: string) {
      try {
        const data = await api(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
          method: 'GET',
        }) as { message?: string }
        
        setStatus('success')
        setMessage(data.message || 'Email verified successfully! Your account has been created.')
        
        // Start countdown for automatic redirect
        let timeLeft = 3
        setCountdown(timeLeft)
        
        const countdownInterval = setInterval(() => {
          timeLeft -= 1
          setCountdown(timeLeft)
          
          if (timeLeft <= 0) {
            clearInterval(countdownInterval)
            navigate('/login')
          }
        }, 1000)
        
      } catch (err: unknown) {
        setStatus('error')
        if (err && typeof err === 'object' && 'message' in err) {
          setMessage((err as { message: string }).message)
        } else {
          setMessage('An error occurred while verifying your email')
        }
        console.error('Verification error:', err)
      }
    }
    
    verifyToken(token)
  }, [token, navigate])

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[#a78bfa]">
            Email Verification
          </h2>
        </div>
        
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
          {status === 'loading' && (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a78bfa] mx-auto mb-6"></div>
              <h3 className="text-xl font-semibold text-white mb-4">Verifying Your Email</h3>
              <p className="text-gray-300">Please wait while we verify your email address...</p>
            </div>
          )}
          
          {status === 'success' && (
            <div className="text-center">
              <div className="text-green-400 text-5xl mb-6">✓</div>
              <h3 className="text-xl font-semibold text-white mb-4">Verification Successful!</h3>
              <p className="text-gray-300 mb-6">{message}</p>
              <div className="bg-[#271E37] bg-opacity-60 border border-[#a78bfa] rounded-lg p-4 mb-6">
                <p className="text-[#a78bfa] text-sm mb-3">
                  Redirecting to login page in {countdown} second{countdown !== 1 ? 's' : ''}...
                </p>
                <div className="w-full bg-[#271E37] rounded-full h-2">
                  <div 
                    className="bg-[#a78bfa] h-2 rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${((3 - countdown) / 3) * 100}%` }}
                  ></div>
                </div>
              </div>
              <Link 
                to="/login" 
                className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-semibold rounded-lg text-[#271E37] bg-[#a78bfa] hover:bg-[#9333ea] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#a78bfa] transition-colors"
              >
                Go to Login Now
              </Link>
            </div>
          )}
          
          {status === 'error' && (
            <div className="text-center">
              <div className="text-red-400 text-5xl mb-6">✗</div>
              <h3 className="text-xl font-semibold text-white mb-4">Verification Failed</h3>
              <p className="text-gray-300 mb-6">{message}</p>
              <div className="space-y-3">
                <Link 
                  to="/signup" 
                  className="block w-full text-center px-6 py-3 border border-transparent text-sm font-semibold rounded-lg text-[#271E37] bg-[#a78bfa] hover:bg-[#9333ea] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#a78bfa] transition-colors"
                >
                  Try Signing Up Again
                </Link>
                <Link 
                  to="/" 
                  className="block w-full text-center px-6 py-3 border border-gray-600 text-sm font-semibold rounded-lg text-gray-300 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
                >
                  Go to Home
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}