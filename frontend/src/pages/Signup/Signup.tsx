import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { register } from '../../api/auth'
import Dropdown from '../../components/Dropdown/Dropdown'
import './App.css'

function Signup() {
  const navigate = useNavigate()
  const [role, setRole] = useState('student')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [gucId, setGucId] = useState('')
  const [adminName, setAdminName] = useState('')
  const [eventName, setEventName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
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

      if (role === 'admin') {
        // Admins have adminName
        payload.adminName = adminName
      } else if (role === 'events_office') {
        payload.eventName = eventName
      } else if (role === 'vendor') {
        payload.companyName = companyName
        payload.firstName = firstName
        payload.lastName = lastName
      } else {
        // student, staff, professor, ta
        payload.firstName = firstName
        payload.lastName = lastName
        payload.gucId = gucId
      }

      await register(payload)
      navigate('/')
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
    if (role === 'admin') {
      if (!adminName) return 'Admin display name is required'
    } else if (role === 'events_office') {
      if (!eventName) return 'Event office name is required'
    } else if (role === 'vendor') {
      if (!companyName) return 'Company name is required'
      if (!firstName) return 'Vendor first name is required'
      if (!lastName) return 'Vendor last name is required'
    } else {
      // student, staff, professor, ta
      if (!firstName) return 'First name is required'
      if (!lastName) return 'Last name is required'
      if (!gucId) return 'GUC ID is required'
    }
    return null
  }

  return (
    <div className="pt-28 flex items-center justify-center min-h-screen">
      <form onSubmit={handleSubmit} className="signup-form">
        <h2 className="text-2xl font-bold mb-4">Create account</h2>
        {error && <div className="error">{error}</div>}

        <label className="block mb-2">
          <span className="text-sm text-gray-300">Role</span>
          <div className="mt-1">
            {/* Dropdown component */}
            <Dropdown
              ariaLabel="role"
              value={role}
              onChange={setRole}
              options={[
                { value: 'student', label: 'Student' },
                { value: 'staff', label: 'Staff' },
                { value: 'professor', label: 'Professor' },
                { value: 'ta', label: 'TA' },
                { value: 'admin', label: 'Admin' },
                { value: 'events_office', label: 'Events Office' },
                { value: 'vendor', label: 'Vendor' },
              ]}
            />
          </div>
        </label>

        {/* role-specific fields below */}

        {/* conditional fields */}
        {(role === 'student' || role === 'staff' || role === 'professor' || role === 'ta') && (
          <>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">First name</span>
              <input className="mt-1 block w-full rounded-md p-2" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </label>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">Last name</span>
              <input className="mt-1 block w-full rounded-md p-2" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </label>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">GUC ID</span>
              <input className="mt-1 block w-full rounded-md p-2" value={gucId} onChange={(e) => setGucId(e.target.value)} />
            </label>
          </>
        )}

        {role === 'admin' && (
          <label className="block mb-2">
            <span className="text-sm text-gray-300">Admin display name</span>
            <input className="mt-1 block w-full rounded-md p-2" value={adminName} onChange={(e) => setAdminName(e.target.value)} />
          </label>
        )}

        {role === 'events_office' && (
          <label className="block mb-2">
            <span className="text-sm text-gray-300">Event office name</span>
            <input className="mt-1 block w-full rounded-md p-2" value={eventName} onChange={(e) => setEventName(e.target.value)} />
          </label>
        )}

        {role === 'vendor' && (
          <>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">Company name</span>
              <input className="mt-1 block w-full rounded-md p-2" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </label>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">First name</span>
              <input className="mt-1 block w-full rounded-md p-2" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </label>
            <label className="block mb-2">
              <span className="text-sm text-gray-300">Last name</span>
              <input className="mt-1 block w-full rounded-md p-2" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </label>
          </>
        )}

        <label className="block mb-2">
          <span className="text-sm text-gray-300">Email</span>
          <input className="mt-1 block w-full rounded-md p-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label className="block mb-4">
          <span className="text-sm text-gray-300">Password</span>
          <input type="password" className="mt-1 block w-full rounded-md p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>

        <button type="submit" disabled={isSubmitting} className="w-full bg-[#a78bfa] text-[#271E37] font-medium px-4 py-2 rounded-lg">
          {isSubmitting ? 'Signing up…' : 'Sign up'}
        </button>
      </form>
    </div>
  )
}

export default Signup
