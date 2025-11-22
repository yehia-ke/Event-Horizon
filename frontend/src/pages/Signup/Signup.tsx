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
  const [contactPhone, setContactPhone] = useState('')
  const [businessDescription, setBusinessDescription] = useState('')
  const [taxCard, setTaxCard] = useState<File | null>(null)
  const [logo, setLogo] = useState<File | null>(null)
  const [taxCardPreview, setTaxCardPreview] = useState<string>('')
  const [logoPreview, setLogoPreview] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleTaxCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setTaxCard(file)
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          setTaxCardPreview(reader.result as string)
        }
        reader.readAsDataURL(file)
      } else {
        setTaxCardPreview('')
      }
    }
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setLogo(file)
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          setLogoPreview(reader.result as string)
        }
        reader.readAsDataURL(file)
      } else {
        setLogoPreview('')
      }
    }
  }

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

      // For vendors, use FormData to support file uploads
      if (role === 'vendor') {
        const formData = new FormData()
        formData.append('email', email)
        formData.append('password', password)
        formData.append('role', role)
        formData.append('companyName', companyName)
        formData.append('firstName', firstName)
        formData.append('lastName', lastName)
        if (contactPhone) formData.append('contactPhone', contactPhone)
        if (businessDescription) formData.append('businessDescription', businessDescription)
        if (taxCard) formData.append('taxCard', taxCard)
        if (logo) formData.append('logo', logo)

        await registerWithoutLogin(formData)
      } else {
        // For other roles, use JSON payload
        const payload: Record<string, unknown> = { email, password, role }
        payload.firstName = firstName
        payload.lastName = lastName
        payload.gucId = gucId

        const response = await registerWithoutLogin(payload) as { message?: string; requiresVerification?: boolean }
        
        // Handle student verification response
        if (response && response.requiresVerification) {
          navigate('/login', { 
            state: { 
              message: response.message || 'Registration successful! Please check your email to verify your account.'
            } 
          })
          return
        }
      }
      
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
      if (!taxCard) return 'Tax card is required to prove company validity'
      if (!logo) return 'Company logo is required'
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
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Contact Phone (optional)</span>
                  <input 
                    type="tel"
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Enter your contact phone"
                    value={contactPhone} 
                    onChange={(e) => setContactPhone(e.target.value)} 
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Business Description (optional)</span>
                  <textarea 
                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors" 
                    placeholder="Describe your business"
                    rows={3}
                    value={businessDescription} 
                    onChange={(e) => setBusinessDescription(e.target.value)} 
                  />
                </label>
                
                {/* Tax Card Upload */}
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Tax Card * (Proof of Company Validity)</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleTaxCardChange}
                    required
                    className="mt-1 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#a78bfa] file:text-[#271E37] hover:file:bg-[#9333ea] cursor-pointer"
                  />
                  {taxCardPreview && (
                    <div className="mt-2">
                      <img src={taxCardPreview} alt="Tax Card Preview" className="max-w-xs rounded border border-gray-600" />
                    </div>
                  )}
                  {taxCard && !taxCardPreview && (
                    <p className="mt-2 text-sm text-gray-400">
                      Selected: {taxCard.name}
                    </p>
                  )}
                </label>

                {/* Logo Upload */}
                <label className="block">
                  <span className="text-sm font-medium text-gray-300">Company Logo * (Image Only)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    required
                    className="mt-1 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#a78bfa] file:text-[#271E37] hover:file:bg-[#9333ea] cursor-pointer"
                  />
                  {logoPreview && (
                    <div className="mt-2">
                      <img src={logoPreview} alt="Logo Preview" className="max-w-xs rounded border border-gray-600" />
                    </div>
                  )}
                  {logo && !logoPreview && (
                    <p className="mt-2 text-sm text-gray-400">
                      Selected: {logo.name}
                    </p>
                  )}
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
