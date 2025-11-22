import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, updateUserProfile } from '../../api/user'

interface UserProfile {
  _id: string
  email: string
  role: string
  firstName?: string
  lastName?: string
  name?: string
  gucId?: string
  studentOrStaffId?: string
  department?: string
  companyName?: string
  wallet?: number
  createdAt?: string
}

export default function Profile() {
  const navigate = useNavigate()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form fields
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [department, setDepartment] = useState('')
  const [gucId, setGucId] = useState('')

  useEffect(() => {
    fetchUserProfile()
  }, [])

  const fetchUserProfile = async () => {
    try {
      setLoading(true)
      const userData = await getCurrentUser()
      
      if (!userData) {
        setError('Failed to load profile')
        return
      }
      
      setUser(userData as UserProfile)
      
      // Initialize form fields
      setFirstName(userData.firstName || '')
      setLastName(userData.lastName || '')
      setDepartment(userData.department || '')
      setGucId(userData.gucId || userData.studentOrStaffId || '')
    } catch (err) {
      setError('Failed to load profile')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)

      const updates: Record<string, string> = {}
      if (firstName) updates.firstName = firstName
      if (lastName) updates.lastName = lastName
      if (department) updates.department = department
      if (gucId && (user?.role === 'student' || user?.role === 'staff' || user?.role === 'ta' || user?.role === 'professor')) {
        updates.gucId = gucId
      }

      await updateUserProfile(updates)
      
      setSuccess('Profile updated successfully!')
      setEditing(false)
      
      // Refresh user data
      await fetchUserProfile()
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'message' in err) {
        setError((err as { message: string }).message)
      } else {
        setError('Failed to update profile')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    // Reset form to original values
    setFirstName(user?.firstName || '')
    setLastName(user?.lastName || '')
    setDepartment(user?.department || '')
    setGucId(user?.gucId || user?.studentOrStaffId || '')
    setEditing(false)
    setError(null)
    setSuccess(null)
  }

  const getDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    if (user?.name) return user.name
    if (user?.companyName) return user.companyName
    return user?.email || 'User'
  }

  const getRoleName = (role: string) => {
    const roleMap: Record<string, string> = {
      student: 'Student',
      staff: 'Staff',
      professor: 'Professor',
      ta: 'Teaching Assistant',
      admin: 'Administrator',
      events_office: 'Events Office',
      vendor: 'Vendor'
    }
    return roleMap[role] || role
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center">
        <div className="text-[#a78bfa] text-xl">Loading profile...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center">
        <div className="text-red-400 text-xl">Failed to load profile</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">My Profile</h1>
          <button
            onClick={() => navigate(-1)}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            Back
          </button>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-6 p-4 bg-green-600 bg-opacity-20 border border-green-500 rounded-lg text-green-400">
            {success}
          </div>
        )}
        {error && (
          <div className="mb-6 p-4 bg-red-600 bg-opacity-20 border border-red-500 rounded-lg text-red-400">
            {error}
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
          {/* Profile Header */}
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-[#271E37]">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#7c3aed] to-[#a78bfa] flex items-center justify-center text-white text-3xl font-bold">
                {getDisplayName().charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">{getDisplayName()}</h2>
                <p className="text-[#a78bfa] text-lg">{getRoleName(user.role)}</p>
              </div>
            </div>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
              >
                Edit Profile
              </button>
            )}
          </div>

          {/* Profile Information */}
          <div className="space-y-6">
            {/* Email (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white cursor-not-allowed opacity-60"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            {/* Role (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Role</label>
              <input
                type="text"
                value={getRoleName(user.role)}
                disabled
                className="w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white cursor-not-allowed opacity-60"
              />
            </div>

            {/* First Name */}
            {user.role !== 'vendor' && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={!editing}
                  className={`w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white focus:outline-none focus:border-[#7c3aed] transition-colors ${
                    !editing ? 'cursor-not-allowed opacity-60' : ''
                  }`}
                  placeholder="Enter your first name"
                />
              </div>
            )}

            {/* Last Name */}
            {user.role !== 'vendor' && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={!editing}
                  className={`w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white focus:outline-none focus:border-[#7c3aed] transition-colors ${
                    !editing ? 'cursor-not-allowed opacity-60' : ''
                  }`}
                  placeholder="Enter your last name"
                />
              </div>
            )}

            {/* GUC ID */}
            {(user.role === 'student' || user.role === 'staff' || user.role === 'ta' || user.role === 'professor') && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">GUC ID</label>
                <input
                  type="text"
                  value={gucId}
                  onChange={(e) => setGucId(e.target.value)}
                  disabled={!editing}
                  className={`w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white focus:outline-none focus:border-[#7c3aed] transition-colors ${
                    !editing ? 'cursor-not-allowed opacity-60' : ''
                  }`}
                  placeholder="Enter your GUC ID"
                />
              </div>
            )}

            {/* Department */}
            {(user.role === 'staff' || user.role === 'professor' || user.role === 'ta') && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  disabled={!editing}
                  className={`w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white focus:outline-none focus:border-[#7c3aed] transition-colors ${
                    !editing ? 'cursor-not-allowed opacity-60' : ''
                  }`}
                  placeholder="Enter your department"
                />
              </div>
            )}

            {/* Company Name (Vendor only, read-only) */}
            {user.role === 'vendor' && user.companyName && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Company Name</label>
                <input
                  type="text"
                  value={user.companyName}
                  disabled
                  className="w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white cursor-not-allowed opacity-60"
                />
              </div>
            )}

            {/* Wallet (if applicable) */}
            {typeof user.wallet === 'number' && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Wallet Balance</label>
                <div className="w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white opacity-60">
                  <span className="text-2xl font-bold text-green-400">${user.wallet.toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* Member Since */}
            {user.createdAt && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Member Since</label>
                <input
                  type="text"
                  value={new Date(user.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                  disabled
                  className="w-full px-4 py-3 bg-[#271E37] border border-[#3f3556] rounded-lg text-white cursor-not-allowed opacity-60"
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {editing && (
            <div className="flex gap-4 mt-8 pt-6 border-t border-[#271E37]">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
