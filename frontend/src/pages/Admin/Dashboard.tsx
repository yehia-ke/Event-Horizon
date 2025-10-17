import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listSignupRequestsByStatus, approveSignupRequest, rejectSignupRequest } from '../../api/signupRequests'
import { getAllUsers, createAdminUser, deleteUser, toggleUserStatus } from '../../api/users'
import { getCurrentUser, logout } from '../../api/auth'

type SignupRequest = {
  _id: string
  email: string
  role: string
  createdAt: string
  status: string
  data?: Record<string, unknown>
  verificationToken?: string
  verificationLink?: string
  verificationSentAt?: string
  verifiedAt?: string
}

type User = {
  _id: string
  id?: string  // from /me endpoint
  email: string
  role: string
  createdAt: string
  status?: 'active' | 'blocked'
  firstName?: string
  lastName?: string
  gucId?: string
  adminName?: string
  eventName?: string
  companyName?: string
  fullName?: string
  displayName?: string
}

type CreateUserForm = {
  role: 'admin' | 'events_office'
  email: string
  password: string
  adminName: string
  eventName: string
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)

  // Signup Requests State
  const [pendingRequests, setPendingRequests] = useState<SignupRequest[]>([])
  const [approvedRequests, setApprovedRequests] = useState<SignupRequest[]>([])
  const [requestsLoading, setRequestsLoading] = useState<boolean>(false)
  const [requestsError, setRequestsError] = useState<string | null>(null)

  // Users Management State
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState<boolean>(false)
  const [usersError, setUsersError] = useState<string | null>(null)
  const [userFilter, setUserFilter] = useState<string>('all')
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false)
  const [createFormError, setCreateFormError] = useState<string | null>(null)
  const [createFormLoading, setCreateFormLoading] = useState<boolean>(false)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())
  const [createForm, setCreateForm] = useState<CreateUserForm>({
    role: 'admin',
    email: '',
    password: '',
    adminName: '',
    eventName: ''
  })

  useEffect(() => {
    loadCurrentUser()
    loadRequests()
    loadUsers()
  }, [])

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return

    const refreshInterval = setInterval(() => {
      loadRequests()
      loadUsers()
      setLastRefresh(new Date())
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(refreshInterval)
  }, [autoRefresh])

  async function loadCurrentUser() {
    try {
      const res: unknown = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object') {
          console.log('Current user loaded:', userData)
          setCurrentUser(userData as User)
        }
      }
    } catch (err) {
      console.error('Failed to load current user:', err)
    }
  }

  async function loadRequests() {
    setRequestsLoading(true)
    setRequestsError(null)
    try {
      // Load both pending and approved requests
      const [pendingRes, approvedRes] = await Promise.all([
        listSignupRequestsByStatus('pending'),
        listSignupRequestsByStatus('approved')
      ])
      
      const pendingData = pendingRes && typeof pendingRes === 'object' && 'requests' in pendingRes 
        ? (pendingRes as { requests?: unknown }).requests : []
      const approvedData = approvedRes && typeof approvedRes === 'object' && 'requests' in approvedRes 
        ? (approvedRes as { requests?: unknown }).requests : []
      
      setPendingRequests(Array.isArray(pendingData) ? pendingData as SignupRequest[] : [])
      setApprovedRequests(Array.isArray(approvedData) ? approvedData as SignupRequest[] : [])
      setLastRefresh(new Date())
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setRequestsLoading(false)
    }
  }

  async function loadUsers() {
    setUsersLoading(true)
    setUsersError(null)
    try {
      const res: unknown = await getAllUsers()
      let data: unknown = []
      if (res && typeof res === 'object' && 'users' in res) {
        data = (res as { users?: unknown }).users
      }
      // Load all users now, not just admin/events_office
      setUsers(Array.isArray(data) ? (data as User[]) : [])
      setLastRefresh(new Date())
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setUsersLoading(false)
    }
  }

  async function handleRefresh() {
    setLastRefresh(new Date())
    await Promise.all([loadRequests(), loadUsers()])
  }

  async function handleApprove(id: string) {
    try {
      await approveSignupRequest(id)
      // Move from pending to approved
      const request = pendingRequests.find(r => r._id === id)
      if (request) {
        setPendingRequests(prev => prev.filter(r => r._id !== id))
        // Reload approved requests to get the updated data with verification link
        const approvedRes = await listSignupRequestsByStatus('approved')
        const approvedData = approvedRes && typeof approvedRes === 'object' && 'requests' in approvedRes 
          ? (approvedRes as { requests?: unknown }).requests : []
        setApprovedRequests(Array.isArray(approvedData) ? approvedData as SignupRequest[] : [])
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleReject(id: string) {
    try {
      await rejectSignupRequest(id)
      setPendingRequests(prev => prev.filter(r => r._id !== id))
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleCreateUser() {
    setCreateFormError(null) // Clear any previous errors
    setCreateFormLoading(true)
    
    try {
      // Email validation
      const emailLower = createForm.email.toLowerCase()
      if (!emailLower.endsWith('@guc.edu.eg')) {
        setCreateFormError('Admin and Events Office accounts must use @guc.edu.eg email')
        return
      }

      const userData = {
        role: createForm.role,
        email: createForm.email,
        password: createForm.password,
        ...(createForm.role === 'admin' && { adminName: createForm.adminName }),
        ...(createForm.role === 'events_office' && { eventName: createForm.eventName })
      }
      
      await createAdminUser(userData)
      
      // Reset form and close modal
      setCreateForm({
        role: 'admin',
        email: '',
        password: '',
        adminName: '',
        eventName: ''
      })
      setCreateFormError(null)
      setShowCreateForm(false)
      
      // Reload users
      loadUsers()
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setCreateFormError(typeof msg === 'string' ? msg : String(msg))
    } finally {
      setCreateFormLoading(false)
    }
  }

  async function handleDeleteUser(userId: string) {
    // Prevent deleting current user
    console.log('Attempting to delete user:', userId)
    console.log('Current user:', currentUser)
    console.log('Current user ID check:', currentUser?.id)
    console.log('Current user _ID check:', currentUser?._id)
    
    if (currentUser && (userId === currentUser.id || userId === currentUser._id)) {
      alert('You cannot delete your own account!')
      return
    }
    
    if (!confirm('Are you sure you want to delete this user?')) return
    
    try {
      await deleteUser(userId)
      setUsers(prev => prev.filter(u => u._id !== userId))
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  async function handleToggleUserStatus(userId: string) {
    // Prevent changing your own status
    if (currentUser && (userId === currentUser.id || userId === currentUser._id)) {
      alert('You cannot change your own account status!')
      return
    }

    try {
      const response = await toggleUserStatus(userId)
      
      // Check if response has the expected structure
      if (response && typeof response === 'object' && 'user' in response) {
        const userResponse = response as { user: User; message?: string }
        
        // Update the user in the list with the new status
        setUsers(prev => prev.map(u => 
          u._id === userId ? { ...u, status: userResponse.user.status } : u
        ))
        
        // Show success message
        if (userResponse.message) {
          console.log('Status update:', userResponse.message)
        }
      } else {
        console.error('Unexpected response format:', response)
        setUsersError('Unexpected response from server')
      }
    } catch (err: unknown) {
      console.error('Toggle status error:', err)
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setUsersError(typeof msg === 'string' ? msg : String(msg))
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      alert('Link copied to clipboard!')
    }).catch(() => {
      alert('Failed to copy link')
    })
  }

  // Filter users based on selected filter
  const filteredUsers = users.filter(user => {
    if (userFilter === 'all') return true
    return user.role === userFilter
  })

  // Get unique user roles for filter options
  const availableRoles = ['all', ...Array.from(new Set(users.map(user => user.role)))]

  function handleOpenCreateForm() {
    setCreateFormError(null)
    setCreateFormLoading(false)
    setShowCreateForm(true)
  }

  function handleCloseCreateForm() {
    setCreateFormError(null)
    setCreateFormLoading(false)
    setShowCreateForm(false)
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            {/* Auto-refresh controls */}
            <div className="flex items-center gap-2 bg-[#1a1629] bg-opacity-95 px-3 py-2 rounded-lg border border-[#271E37]">
              <button
                onClick={handleRefresh}
                className="flex items-center gap-1 text-[#a78bfa] hover:text-white transition-colors duration-200"
                title="Refresh now"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="text-sm">Refresh</span>
              </button>
              <div className="h-4 w-px bg-[#271E37]"></div>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="form-checkbox h-3 w-3 text-[#a78bfa] bg-transparent border-[#271E37] rounded focus:ring-[#a78bfa] focus:ring-1"
                />
                <span>Auto-refresh</span>
              </label>
              {lastRefresh && (
                <>
                  <div className="h-4 w-px bg-[#271E37]"></div>
                  <span className="text-xs text-gray-400">
                    Last: {lastRefresh.toLocaleTimeString()}
                  </span>
                </>
              )}
            </div>
            {currentUser && (
              <span className="text-gray-300">Welcome, {currentUser.email}</span>
            )}
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-4 border border-[#271E37] mb-8">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-[#a78bfa]">Quick Access:</h3>
            <button
              onClick={() => navigate('/admin/events')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Event Administration</span>
            </button>
            <button
              onClick={() => navigate('/admin/vendor-requests')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <span>Vendor Requests</span>
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Signup Requests Container */}
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">Signup Requests</h2>
            
            {requestsError && (
              <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
                {requestsError}
              </div>
            )}
            
            {requestsLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
                <p className="mt-2 text-gray-300">Loading requests...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Pending Requests */}
                <div>
                  <h3 className="text-lg font-medium text-gray-200 mb-4">
                    Pending Requests ({pendingRequests.length})
                  </h3>
                  {pendingRequests.length === 0 ? (
                    <p className="text-gray-400 italic">No pending requests</p>
                  ) : (
                    <div className="space-y-3">
                      {pendingRequests.map((request) => (
                        <div key={request._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="font-medium text-white">{request.email}</div>
                              <div className="text-sm text-gray-300 capitalize">{request.role}</div>
                              <div className="text-xs text-gray-400">
                                {new Date(request.createdAt).toLocaleString()}
                              </div>
                              {request.data && (
                                <div className="mt-2 text-sm text-gray-300">
                                  {Object.entries(request.data).map(([k, v]) => (
                                    <div key={k}><strong className="text-gray-200">{k}:</strong> {String(v)}</div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2 ml-4">
                              <button 
                                className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors" 
                                onClick={() => handleApprove(request._id)}
                              >
                                Approve
                              </button>
                              <button 
                                className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors" 
                                onClick={() => handleReject(request._id)}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Approved Requests */}
                <div>
                  <h3 className="text-lg font-medium text-gray-200 mb-4">
                    Approved (Awaiting Verification) ({approvedRequests.length})
                  </h3>
                  {approvedRequests.length === 0 ? (
                    <p className="text-gray-400 italic">No approved requests awaiting verification</p>
                  ) : (
                    <div className="space-y-3">
                      {approvedRequests.map((request) => (
                        <div key={request._id} className="bg-[#271E37] bg-opacity-80 border border-blue-500 border-opacity-50 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="font-medium text-white">{request.email}</div>
                              <div className="text-sm text-gray-300 capitalize">{request.role}</div>
                              <div className="text-xs text-gray-400">
                                Approved: {request.verificationSentAt ? new Date(request.verificationSentAt).toLocaleString() : 'N/A'}
                              </div>
                              {request.verificationLink && (
                                <div className="mt-3 p-3 bg-[#1a1629] bg-opacity-80 rounded border border-gray-600">
                                  <div className="text-sm font-medium mb-2 text-gray-200">Verification Link:</div>
                                  <div className="text-xs break-all text-[#a78bfa] mb-2">
                                    {request.verificationLink}
                                  </div>
                                  <button 
                                    className="text-sm px-3 py-1 bg-[#a78bfa] text-[#271E37] font-medium rounded hover:bg-purple-400 transition-colors"
                                    onClick={() => copyToClipboard(request.verificationLink!)}
                                  >
                                    Copy Link
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Management Container */}
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-[#a78bfa]">User Management</h2>
              <button 
                className="bg-[#a78bfa] text-[#271E37] font-medium px-4 py-2 rounded-lg hover:bg-purple-400 transition-colors"
                onClick={handleOpenCreateForm}
              >
                Create New User
              </button>
            </div>
            
            {/* Filter Dropdown */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Filter by User Type:
              </label>
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="w-48 rounded-lg p-2.5 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors text-sm"
              >
                {availableRoles.map(role => (
                  <option key={role} value={role} className="bg-[#271E37] text-white">
                    {role === 'all' ? 'All Users' : role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            
            {usersError && (
              <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800">
                {usersError}
              </div>
            )}
            
            {usersLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
                <p className="mt-2 text-gray-300">Loading users...</p>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-medium text-gray-200 mb-4">
                  {userFilter === 'all' ? 'All Users' : userFilter.charAt(0).toUpperCase() + userFilter.slice(1).replace('_', ' ')} ({filteredUsers.length})
                </h3>
                {filteredUsers.length === 0 ? (
                  <p className="text-gray-400 italic">
                    {userFilter === 'all' ? 'No users found' : `No ${userFilter.replace('_', ' ')} users found`}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredUsers.map((user) => (
                      <div key={user._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-medium text-white">{user.email}</div>
                            <div className="text-sm text-gray-300 capitalize">{user.role.replace('_', ' ')}</div>
                            {['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role) && (
                              <div className={`text-xs font-medium ${(user.status || 'active') === 'active' ? 'text-green-400' : 'text-red-400'}`}>
                                Status: {user.status || 'active'}
                              </div>
                            )}
                            <div className="text-xs text-gray-400">
                              Created: {new Date(user.createdAt).toLocaleString()}
                            </div>
                            {user.displayName && (
                              <div className="text-sm text-gray-300"><strong className="text-gray-200">Name:</strong> {user.displayName}</div>
                            )}
                            {user.firstName && user.lastName && (
                              <div className="text-sm text-gray-300"><strong className="text-gray-200">Full Name:</strong> {user.firstName} {user.lastName}</div>
                            )}
                            {user.gucId && (
                              <div className="text-sm text-gray-300"><strong className="text-gray-200">GUC ID:</strong> {user.gucId}</div>
                            )}
                            {user.companyName && (
                              <div className="text-sm text-gray-300"><strong className="text-gray-200">Company:</strong> {user.companyName}</div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 ml-4">
                            {/* Status Toggle Button - for roles that should have status (admin cannot be blocked) */}
                            {['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role) && 
                             !(currentUser && (user._id === currentUser.id || user._id === currentUser._id)) && (
                              <button 
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                  (user.status || 'active') === 'active' 
                                    ? 'bg-yellow-600 hover:bg-yellow-700 text-white' 
                                    : 'bg-green-600 hover:bg-green-700 text-white'
                                }`}
                                onClick={() => handleToggleUserStatus(user._id)}
                              >
                                {(user.status || 'active') === 'active' ? 'Block' : 'Activate'}
                              </button>
                            )}
                            
                            {/* Delete Button - only for admin/events_office */}
                            {['admin', 'events_office'].includes(user.role) && (
                              currentUser && (user._id === currentUser.id || user._id === currentUser._id) ? (
                                <button 
                                  className="bg-gray-500 text-gray-300 px-3 py-1 rounded text-sm cursor-not-allowed" 
                                  disabled
                                  title="Cannot delete your own account"
                                >
                                  Delete (You)
                                </button>
                              ) : (
                                <button 
                                  className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors" 
                                  onClick={() => handleDeleteUser(user._id)}
                                >
                                  Delete
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Create User Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50" onClick={handleCloseCreateForm}>
            <div className="bg-[#1a1629] p-6 rounded-xl max-w-md w-full mx-4 border border-[#271E37] shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-4 text-[#a78bfa]">Create New User</h3>
              
              {createFormError && (
                <div className="text-red-400 mb-4 p-3 bg-red-900 bg-opacity-30 rounded-lg border border-red-800 text-sm">
                  {createFormError}
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-300">Role</label>
                  <select 
                    className="w-full border border-gray-600 rounded-lg px-3 py-2 bg-[#271E37] bg-opacity-60 text-white"
                    value={createForm.role}
                    onChange={(e) => setCreateForm({...createForm, role: e.target.value as 'admin' | 'events_office'})}
                  >
                    <option value="admin">Admin</option>
                    <option value="events_office">Events Office</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-300">Email</label>
                  <input 
                    type="email" 
                    className="w-full border border-gray-600 rounded-lg px-3 py-2 bg-[#271E37] bg-opacity-60 text-white placeholder-gray-400"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                    placeholder="user@example.com"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-300">Password</label>
                  <input 
                    type="password" 
                    className="w-full border border-gray-600 rounded-lg px-3 py-2 bg-[#271E37] bg-opacity-60 text-white placeholder-gray-400"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({...createForm, password: e.target.value})}
                    placeholder="Password (min 6 characters)"
                  />
                </div>
                
                {createForm.role === 'admin' && (
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-300">Admin Name</label>
                    <input 
                      type="text" 
                      className="w-full border border-gray-600 rounded-lg px-3 py-2 bg-[#271E37] bg-opacity-60 text-white placeholder-gray-400"
                      value={createForm.adminName}
                      onChange={(e) => setCreateForm({...createForm, adminName: e.target.value})}
                      placeholder="Admin display name"
                    />
                  </div>
                )}
                
                {createForm.role === 'events_office' && (
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-300">Event Name</label>
                    <input 
                      type="text" 
                      className="w-full border border-gray-600 rounded-lg px-3 py-2 bg-[#271E37] bg-opacity-60 text-white placeholder-gray-400"
                      value={createForm.eventName}
                      onChange={(e) => setCreateForm({...createForm, eventName: e.target.value})}
                      placeholder="Event office name"
                    />
                  </div>
                )}
              </div>
              
              <div className="flex gap-2 mt-6">
                <button 
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    createFormLoading 
                      ? 'bg-gray-600 text-gray-300 cursor-not-allowed' 
                      : 'bg-[#a78bfa] text-[#271E37] hover:bg-purple-400'
                  }`}
                  onClick={handleCreateUser}
                  disabled={createFormLoading}
                >
                  {createFormLoading ? 'Creating...' : 'Create User'}
                </button>
                <button 
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                  onClick={handleCloseCreateForm}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}