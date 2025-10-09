import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { registerWithoutLogin } from '../../api/auth'
import Dropdown from '../../components/Dropdown/Dropdown'
import './App.css'

function Signup() {
  const navigate = useNavigate()
  const [role, setRole] = useState('student')
  // Roles that may be created from this public signup page
  const allowedRoles = ['student', 'staff', 'professor', 'ta', 'vendor']

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [gucId, setGucId] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    // Ensure role is allowed from this signup page
    if (!allowedRoles.includes(role)) {
      setError('Selected role cannot be created from this signup page')
      return
    }

    // client-side validation per role
    const missing = validateFields()
    if (missing) {
      setError(missing)
      return
    }

    try {
      setIsSubmitting(true)

      // build payload depending on selected role
      const payload: Record<string, unknown> = { email, password, role }
      if (role === 'vendor') {
        payload.companyName = companyName
        payload.firstName = firstName
        payload.lastName = lastName
      } else {
        // student, staff, professor, ta
        payload.firstName = firstName
        payload.lastName = lastName
        payload.gucId = gucId
      }

      await registerWithoutLogin(payload)
      
      // Handle different response scenarios - but always redirect to login
      let message: string
      
      // Different messages based on role, but always redirect to login
      const rolesNeedingApproval = ['staff', 'ta', 'professor']
      if (rolesNeedingApproval.includes(role)) {
        message = "You'll be sent a verification link once your account has been approved"
      } else {
        message = 'Account created successfully! Please log in to continue.'
      }
      
      // Always redirect to login page with appropriate message
      navigate('/login', { 
        state: { 
          message 
        } 
      })
    } catch (err: unknown) {
      // try to extract server body message if provided
      let bodyMessage: string | undefined
      if (typeof err === 'object' && err !== null && Object.prototype.hasOwnProperty.call(err, 'body')) {
        const maybeBody = (err as unknown as { body?: unknown }).body
        if (maybeBody && typeof maybeBody === 'object' && 'message' in maybeBody) {
          bodyMessage = (maybeBody as { message?: string }).message
        }
      }
      const message = bodyMessage || (err instanceof Error ? err.message : String(err))
      setError(message || 'Signup failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  function validateFields(): string | null {
    if (!email) return 'Email is required'
    if (!password || password.length < 6) return 'Password must be at least 6 characters'
    // role-specific validations
    if (role === 'vendor') {
      if (!companyName) return 'Company name is required'
      if (!firstName) return 'Vendor first name is required'
      if (!lastName) return 'Vendor last name is required'
    } else {
      // student, staff, professor, ta - specific email domain validation
      const emailLower = email.toLowerCase()
      if (role === 'student') {
        if (!emailLower.endsWith('@student.guc.edu.eg')) {
          return 'Student accounts must use @student.guc.edu.eg email'
        }
      } else if (['staff', 'professor', 'ta'].includes(role)) {
        if (!emailLower.endsWith('@guc.edu.eg')) {
          return 'Staff, Professor, and TA accounts must use @guc.edu.eg email'
        }
      }
      if (!firstName) return 'First name is required'
      if (!lastName) return 'Last name is required'
      if (!gucId) return 'GUC ID is required'
    }
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <form onSubmit={handleSubmit} className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
          <h2 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">Create Account</h2>
          
          {error && (
            <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-300">Role</span>
              <div className="mt-1">
                <Dropdown
                  ariaLabel="role"
                  value={role}
                  onChange={setRole}
                  options={allowedRoles.map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1).replace('_', ' ') }))}
                />
              </div>
            </label>

            {/* role-specific fields below */}
            {(role === 'student' || role === 'staff' || role === 'professor' || role === 'ta') && (
              <>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">First name</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your first name"
                    value={firstName} 
                    onChange={(e) => setFirstName(e.target.value)} 
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Last name</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your last name"
                    value={lastName} 
                    onChange={(e) => setLastName(e.target.value)} 
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">GUC ID</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your GUC ID"
                    value={gucId} 
                    onChange={(e) => setGucId(e.target.value)} 
                  />
                </label>
              </>
            )}

            {role === 'vendor' && (
              <>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Company name</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your company name"
                    value={companyName} 
                    onChange={(e) => setCompanyName(e.target.value)} 
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">First name</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your first name"
                    value={firstName} 
                    onChange={(e) => setFirstName(e.target.value)} 
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Last name</span>
                  <input 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your last name"
                    value={lastName} 
                    onChange={(e) => setLastName(e.target.value)} 
                  />
                </label>
              </>
            )}

            <label className="block">
              <span className="text-sm font-medium text-gray-300">Email</span>
              <input 
                type="email"
                className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                placeholder="Enter your email"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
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
              />
            </label>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting} 
            className="w-full mt-6 bg-[#a78bfa] hover:bg-[#9333ea] disabled:bg-gray-600 disabled:cursor-not-allowed text-[#271E37] font-semibold px-4 py-3 rounded-lg transition-colors duration-200"
          >
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
          
          <div className="mt-6 text-center">
            <span className="text-gray-400">Already have an account? </span>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-[#a78bfa] hover:text-[#9333ea] font-medium transition-colors"
            >
              Sign in
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Signup
