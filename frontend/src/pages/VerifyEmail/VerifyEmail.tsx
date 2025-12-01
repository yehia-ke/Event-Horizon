import { useEffect, useState, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import CircularProgress from '@mui/material/CircularProgress'
import { alpha } from '@mui/material/styles'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import ErrorIcon from '@mui/icons-material/Error'
import EmailIcon from '@mui/icons-material/Email'
import LoginIcon from '@mui/icons-material/Login'
import HomeIcon from '@mui/icons-material/Home'
import HowToRegIcon from '@mui/icons-material/HowToReg'
import { api } from '../../api/client'

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState<string>('')
  const [countdown, setCountdown] = useState<number>(3)
  const token = searchParams.get('token')
  const verificationAttempted = useRef(false)

  useEffect(() => {
    // Prevent double verification in React 18 Strict Mode
    if (verificationAttempted.current) {
      return
    }
    verificationAttempted.current = true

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
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#05070a' : '#f5f5f5'),
        backgroundImage: (theme) =>
          theme.palette.mode === 'dark'
            ? 'radial-gradient(ellipse at top, rgba(139, 92, 246, 0.15), transparent 50%), radial-gradient(ellipse at bottom, rgba(59, 130, 246, 0.1), transparent 50%)'
            : 'radial-gradient(ellipse at top, rgba(139, 92, 246, 0.08), transparent 50%), radial-gradient(ellipse at bottom, rgba(59, 130, 246, 0.05), transparent 50%)',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: (theme) =>
            theme.palette.mode === 'dark'
              ? 'linear-gradient(45deg, transparent 30%, rgba(139, 92, 246, 0.02) 50%, transparent 70%)'
              : 'linear-gradient(45deg, transparent 30%, rgba(139, 92, 246, 0.01) 50%, transparent 70%)',
          animation: 'shimmer 3s ease-in-out infinite',
        },
        '@keyframes shimmer': {
          '0%, 100%': {
            transform: 'translateX(-100%)',
          },
          '50%': {
            transform: 'translateX(100%)',
          },
        },
      }}
    >
      <Container maxWidth="sm">
        <Card
          sx={{
            borderRadius: 4,
            boxShadow: (theme) =>
              theme.palette.mode === 'dark'
                ? `0 20px 60px ${alpha('#000', 0.4)}`
                : `0 20px 60px ${alpha(theme.palette.primary.main, 0.15)}`,
            border: (theme) =>
              `1px solid ${alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.2 : 0.1)}`,
            bgcolor: (theme) =>
              theme.palette.mode === 'dark'
                ? alpha(theme.palette.background.paper, 0.8)
                : alpha(theme.palette.background.paper, 0.95),
            backdropFilter: 'blur(20px)',
            position: 'relative',
            overflow: 'visible',
          }}
        >
          <CardContent sx={{ p: { xs: 4, sm: 5 } }}>
            <Stack spacing={4} alignItems="center" textAlign="center">
              {status === 'loading' && (
                <>
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      borderRadius: '50%',
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: (theme) => `3px solid ${alpha(theme.palette.primary.main, 0.3)}`,
                    }}
                  >
                    <EmailIcon sx={{ fontSize: 48, color: 'primary.main' }} />
                  </Box>
                  <Box sx={{ width: '100%' }}>
                    <Typography variant="h4" fontWeight="bold" gutterBottom>
                      Verifying Your Email
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Please wait while we verify your email address...
                    </Typography>
                  </Box>
                  <CircularProgress size={48} thickness={4} />
                </>
              )}

              {status === 'success' && (
                <>
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      borderRadius: '50%',
                      bgcolor: (theme) => alpha(theme.palette.success.main, 0.1),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: (theme) => `3px solid ${alpha(theme.palette.success.main, 0.3)}`,
                      animation: 'successPulse 2s ease-in-out infinite',
                      '@keyframes successPulse': {
                        '0%, 100%': {
                          transform: 'scale(1)',
                          boxShadow: `0 0 0 0 ${alpha('#10b981', 0.4)}`,
                        },
                        '50%': {
                          transform: 'scale(1.05)',
                          boxShadow: `0 0 0 10px ${alpha('#10b981', 0)}`,
                        },
                      },
                    }}
                  >
                    <CheckCircleIcon sx={{ fontSize: 56, color: 'success.main' }} />
                  </Box>
                  <Box sx={{ width: '100%' }}>
                    <Typography variant="h4" fontWeight="bold" gutterBottom>
                      Verification Successful!
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                      {message}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: '100%',
                      p: 3,
                      borderRadius: 2,
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.05),
                      border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
                    }}
                  >
                    <Typography variant="body2" color="primary" sx={{ mb: 2 }}>
                      Redirecting to login page in {countdown} second{countdown !== 1 ? 's' : ''}...
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={((3 - countdown) / 3) * 100}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                      }}
                    />
                  </Box>
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    startIcon={<LoginIcon />}
                    onClick={() => navigate('/login')}
                    sx={{
                      py: 1.5,
                      borderRadius: 2,
                      textTransform: 'none',
                      fontSize: '1rem',
                      fontWeight: 600,
                    }}
                  >
                    Go to Login Now
                  </Button>
                </>
              )}

              {status === 'error' && (
                <>
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      borderRadius: '50%',
                      bgcolor: (theme) => alpha(theme.palette.error.main, 0.1),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: (theme) => `3px solid ${alpha(theme.palette.error.main, 0.3)}`,
                      animation: 'errorPulse 2s ease-in-out infinite',
                      '@keyframes errorPulse': {
                        '0%, 100%': {
                          transform: 'scale(1)',
                          boxShadow: `0 0 0 0 ${alpha('#ef4444', 0.4)}`,
                        },
                        '50%': {
                          transform: 'scale(1.05)',
                          boxShadow: `0 0 0 10px ${alpha('#ef4444', 0)}`,
                        },
                      },
                    }}
                  >
                    <ErrorIcon sx={{ fontSize: 56, color: 'error.main' }} />
                  </Box>
                  <Box sx={{ width: '100%' }}>
                    <Typography variant="h4" fontWeight="bold" gutterBottom>
                      Verification Failed
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                      {message}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                      This verification link may have expired or already been used.
                    </Typography>
                  </Box>
                  <Stack spacing={2} sx={{ width: '100%' }}>
                    <Button
                      fullWidth
                      variant="contained"
                      size="large"
                      startIcon={<HowToRegIcon />}
                      onClick={() => navigate('/signup')}
                      sx={{
                        py: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontSize: '1rem',
                        fontWeight: 600,
                      }}
                    >
                      Try Signing Up Again
                    </Button>
                    <Button
                      fullWidth
                      variant="outlined"
                      size="large"
                      startIcon={<HomeIcon />}
                      onClick={() => navigate('/')}
                      sx={{
                        py: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontSize: '1rem',
                        fontWeight: 600,
                      }}
                    >
                      Go to Home
                    </Button>
                  </Stack>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}