import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getAllConferences,
  createConference,
  updateConference,
  deleteConference,
  type Conference,
  type CreateConferenceData,
  type UpdateConferenceData
} from '../../api/conferences'
import { getAllUsers, type User } from '../../api/users'

export default function MyConferences() {
  const navigate = useNavigate()
  const [conferences, setConferences] = useState<Conference[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingConference, setEditingConference] = useState<Conference | null>(null)
  const [formData, setFormData] = useState<CreateConferenceData>({
    eventName: '',
    startTime: '',
    endTime: '',
    description: '',
    fullAgenda: '',
    websiteLink: '',
    budget: 0,
    fundingSource: 'GUC',
    extraResources: '',
    excludedUserTypes: [],
    allowedUserIds: [],
    registrationDeadline: '',
    capacity: 0
  })
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [userSearch, setUserSearch] = useState('')

  useEffect(() => {
    fetchConferences()
  }, [])

  async function fetchConferences() {
    try {
      setLoading(true)
      const data = await getAllConferences()
      setConferences(data)
      setError(null)
    } catch (err) {
      setError('Failed to load conferences')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function resetForm() {
    setFormData({
      eventName: '',
      startTime: '',
      endTime: '',
      description: '',
      fullAgenda: '',
      websiteLink: '',
      budget: 0,
      fundingSource: 'GUC',
      extraResources: '',
      registrationDeadline: '',
      capacity: 0
    })
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'budget' ? parseFloat(value) || 0 : value
    }))
  }

  function toggleExcludedRole(role: string) {
    setFormData(prev => {
      const arr = prev.excludedUserTypes || []
      const exists = arr.includes(role)
      return {
        ...prev,
        excludedUserTypes: exists ? arr.filter(r => r !== role) : [...arr, role]
      }
    })
  }

  async function handleCreateConference(e: React.FormEvent) {
    e.preventDefault()
    
    // Validate registration deadline is before start time
    const deadline = new Date(formData.registrationDeadline)
    const startTime = new Date(formData.startTime)
    
    if (deadline >= startTime) {
      alert('Registration deadline must be before the event start time')
      return
    }
    
    try {
      await createConference(formData as CreateConferenceData)
      setShowCreateModal(false)
      resetForm()
      fetchConferences()
    } catch (err) {
      console.error('Error creating conference:', err)
      alert('Failed to create conference')
    }
  }

  // Load users for allowedUserIds selector when creating/editing
  useEffect(() => {
    let mounted = true
    async function loadUsers() {
      setUsersLoading(true)
      try {
        const res: any = await getAllUsers()
        if (!mounted) return
        if (res && typeof res === 'object' && 'users' in res) setUsers(Array.isArray(res.users) ? res.users : [])
        else setUsers([])
      } catch (err) {
        console.error('Failed to load users for conferences picker', err)
        setUsers([])
      } finally {
        setUsersLoading(false)
      }
    }
    if (showCreateModal || showEditModal) loadUsers()
    return () => { mounted = false }
  }, [showCreateModal, showEditModal])

  async function handleUpdateConference(e: React.FormEvent) {
    e.preventDefault()
    if (!editingConference) return

    // Validate registration deadline is before start time (using final values)
    const finalDeadline = formData.registrationDeadline || editingConference.registrationDeadline
    const finalStartTime = formData.startTime || editingConference.startTime
    
    const deadline = new Date(finalDeadline)
    const startTime = new Date(finalStartTime)
    
    if (deadline >= startTime) {
      alert('Registration deadline must be before the event start time')
      return
    }

    try {
        const updateData: UpdateConferenceData = {}
      
      // Only include changed fields
      if (formData.eventName !== editingConference.eventName) updateData.eventName = formData.eventName
      if (formData.startTime !== editingConference.startTime) updateData.startTime = formData.startTime
      if (formData.endTime !== editingConference.endTime) updateData.endTime = formData.endTime
      if (formData.description !== editingConference.description) updateData.description = formData.description
      if (formData.fullAgenda !== editingConference.fullAgenda) updateData.fullAgenda = formData.fullAgenda
      if (formData.websiteLink !== editingConference.websiteLink) updateData.websiteLink = formData.websiteLink
      if (formData.budget !== editingConference.budget) updateData.budget = formData.budget
      if (formData.fundingSource !== editingConference.fundingSource) updateData.fundingSource = formData.fundingSource
      if (formData.extraResources !== editingConference.extraResources) updateData.extraResources = formData.extraResources
      // handle excludedUserTypes changes
      if (JSON.stringify(formData.excludedUserTypes || []) !== JSON.stringify(editingConference.excludedUserTypes || [])) {
        updateData.excludedUserTypes = formData.excludedUserTypes || []
      }
      if (JSON.stringify((formData as any).allowedUserIds || []) !== JSON.stringify((editingConference as any).allowedUserIds || [])) {
        (updateData as any).allowedUserIds = (formData as any).allowedUserIds || []
      }
      if (formData.registrationDeadline !== editingConference.registrationDeadline) updateData.registrationDeadline = formData.registrationDeadline
      if (formData.capacity !== editingConference.capacity) updateData.capacity = formData.capacity

      await updateConference(editingConference._id, updateData)
      setShowEditModal(false)
      setEditingConference(null)
      resetForm()
      fetchConferences()
    } catch (err) {
      console.error('Error updating conference:', err)
      alert('Failed to update conference')
    }
  }

  function openEditModal(conference: Conference) {
    setEditingConference(conference)
    setFormData({
      eventName: conference.eventName,
      startTime: conference.startTime,
      endTime: conference.endTime,
      description: conference.description,
      fullAgenda: conference.fullAgenda,
      websiteLink: conference.websiteLink,
      budget: conference.budget,
      fundingSource: conference.fundingSource,
      extraResources: conference.extraResources || '',
      excludedUserTypes: conference.excludedUserTypes || [],
      registrationDeadline: conference.registrationDeadline,
      capacity: conference.capacity
    })
    setShowEditModal(true)
  }

  async function handleDeleteConference(conferenceId: string) {
    if (!confirm('Are you sure you want to delete this conference?')) return

    try {
      await deleteConference(conferenceId)
      fetchConferences()
    } catch (err) {
      console.error('Error deleting conference:', err)
      alert('Failed to delete conference')
    }
  }

  function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/events-office')}
              className="text-[#a78bfa] hover:text-[#c4b5fd] transition-colors duration-200"
            >
              ← Back
            </button>
            <h1 className="text-3xl font-bold text-[#a78bfa]">My Conferences</h1>
          </div>
          <button
            onClick={() => {
              resetForm()
              setShowCreateModal(true)
            }}
            className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            + Create Conference
          </button>
        </div>

        {loading && (
          <div className="text-center text-gray-300 py-12">
            Loading conferences...
          </div>
        )}

        {error && (
          <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-300 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {!loading && !error && conferences.length === 0 && (
          <div className="text-center text-gray-400 py-12">
            <p className="text-xl mb-4">You haven't created any conferences yet</p>
            <p>Create your first conference to get started!</p>
          </div>
        )}

        {!loading && conferences.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {conferences.map(conference => (
              <div
                key={conference._id}
                className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] hover:border-[#7c3aed] transition-all duration-200"
              >
                <h3 className="text-xl font-bold text-[#a78bfa] mb-2">{conference.eventName}</h3>
                <p className="text-gray-300 text-sm mb-4 line-clamp-2">{conference.description}</p>
                
                <div className="space-y-2 mb-4 text-sm">
                  <div className="text-gray-400">
                    <span className="font-semibold text-gray-300">Start:</span> {formatDateTime(conference.startTime)}
                  </div>
                  <div className="text-gray-400">
                    <span className="font-semibold text-gray-300">End:</span> {formatDateTime(conference.endTime)}
                  </div>
                  <div className="text-gray-400">
                    <span className="font-semibold text-gray-300">Capacity:</span> {conference.participants?.length || 0}/{conference.capacity} participants
                  </div>
                  <div className="text-gray-400">
                    <span className="font-semibold text-gray-300">Budget:</span> ${conference.budget.toLocaleString()}
                  </div>
                  <div className="text-gray-400">
                    <span className="font-semibold text-gray-300">Funding:</span> {conference.fundingSource}
                  </div>
                </div>

                <a
                  href={conference.websiteLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#7c3aed] hover:text-[#a78bfa] text-sm underline block mb-4"
                >
                  Visit Conference Website →
                </a>

                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(conference)}
                    className="flex-1 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteConference(conference._id)}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Conference Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-[#1a1629] rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#271E37]">
              <h2 className="text-2xl font-bold text-[#a78bfa] mb-6">Create New Conference</h2>
              
              <form onSubmit={handleCreateConference} className="space-y-4">
                <div>
                  <label className="block text-gray-300 mb-2">Conference Name *</label>
                  <input
                    type="text"
                    name="eventName"
                    value={formData.eventName}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 mb-2">Start Date & Time *</label>
                    <input
                      type="datetime-local"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">End Date & Time *</label>
                    <input
                      type="datetime-local"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Registration Deadline *</label>
                  <input
                    type="datetime-local"
                    name="registrationDeadline"
                    value={formData.registrationDeadline}
                    onChange={handleInputChange}
                    max={formData.startTime || undefined}
                    required
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                  <p className="text-gray-400 text-sm mt-1">Must be before event start time</p>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Short Description *</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={3}
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Full Agenda *</label>
                  <textarea
                    name="fullAgenda"
                    value={formData.fullAgenda}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Conference Website Link *</label>
                  <input
                    type="url"
                    name="websiteLink"
                    value={formData.websiteLink}
                    onChange={handleInputChange}
                    required
                    placeholder="https://example.com"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 mb-2">Required Budget *</label>
                    <input
                      type="number"
                      name="budget"
                      value={formData.budget}
                      onChange={handleInputChange}
                      required
                      min="0"
                      step="0.01"
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Source of Funding *</label>
                    <select
                      name="fundingSource"
                      value={formData.fundingSource}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    >
                      <option value="GUC">GUC</option>
                      <option value="external">External</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Capacity (Max Participants) *</label>
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    required
                    min="1"
                    placeholder="Maximum number of participants"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Extra Required Resources</label>
                  <textarea
                    name="extraResources"
                    value={formData.extraResources}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Optional: List any additional resources needed"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Exclude User Types (they won't see this conference)</label>
                  <div className="flex flex-wrap gap-3">
                    {['student','staff','professor','ta','vendor','events_office','admin'].map(role => (
                      <label key={role} className="inline-flex items-center gap-2 bg-[#1a1629] px-3 py-2 rounded-md border border-[#271E37]">
                        <input
                          type="checkbox"
                          checked={(formData.excludedUserTypes || []).includes(role)}
                          onChange={() => toggleExcludedRole(role)}
                        />
                        <span className="text-gray-300 text-sm">{role}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-gray-400 text-sm mt-1">Selected roles will not see this conference in the events listings.</p>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Restrict To Specific Users (whitelist)</label>
                  <input
                    type="text"
                    placeholder="Search users by email or name"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200 mb-2"
                  />
                  <div className="max-h-40 overflow-y-auto border border-[#3b2f52] rounded-md p-2 bg-[#121018]">
                    {usersLoading ? (
                      <p className="text-gray-400">Loading users...</p>
                    ) : (
                      (users.filter(u => {
                        const q = userSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (u.email || '').toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q);
                      }).slice(0, 200)).map(u => (
                        <label key={u._id} className="flex items-center gap-2 p-1 hover:bg-[#1a1629] rounded">
                          <input type="checkbox" checked={((formData as any).allowedUserIds || []).includes(u._id)} onChange={() => {
                            const arr = (formData as any).allowedUserIds || [];
                            const exists = arr.includes(u._id);
                            setFormData(prev => ({ ...(prev as any), allowedUserIds: exists ? arr.filter((id: string) => id !== u._id) : [...arr, u._id] }))
                          }} />
                          <span className="text-gray-300 text-sm">{u.email} {u.name ? `(${u.name})` : ''}</span>
                        </label>
                      ))
                    )}
                  </div>
                  <p className="text-gray-400 text-sm mt-1">If you select users here, only those users (plus admins/events_office and the owner) will see this conference.</p>
                </div>

                <div className="flex gap-4 mt-6">
                  <button
                    type="submit"
                    className="flex-1 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
                  >
                    Create Conference
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false)
                      resetForm()
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Conference Modal */}
        {showEditModal && editingConference && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-[#1a1629] rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#271E37]">
              <h2 className="text-2xl font-bold text-[#a78bfa] mb-6">Edit Conference</h2>
              
              <form onSubmit={handleUpdateConference} className="space-y-4">
                <div>
                  <label className="block text-gray-300 mb-2">Conference Name *</label>
                  <input
                    type="text"
                    name="eventName"
                    value={formData.eventName}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 mb-2">Start Date & Time *</label>
                    <input
                      type="datetime-local"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">End Date & Time *</label>
                    <input
                      type="datetime-local"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Registration Deadline *</label>
                  <input
                    type="datetime-local"
                    name="registrationDeadline"
                    value={formData.registrationDeadline}
                    onChange={handleInputChange}
                    max={formData.startTime || undefined}
                    required
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                  <p className="text-gray-400 text-sm mt-1">Must be before event start time</p>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Short Description *</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={3}
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Full Agenda *</label>
                  <textarea
                    name="fullAgenda"
                    value={formData.fullAgenda}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Conference Website Link *</label>
                  <input
                    type="url"
                    name="websiteLink"
                    value={formData.websiteLink}
                    onChange={handleInputChange}
                    required
                    placeholder="https://example.com"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 mb-2">Required Budget *</label>
                    <input
                      type="number"
                      name="budget"
                      value={formData.budget}
                      onChange={handleInputChange}
                      required
                      min="0"
                      step="0.01"
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Source of Funding *</label>
                    <select
                      name="fundingSource"
                      value={formData.fundingSource}
                      onChange={handleInputChange}
                      required
                      className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                    >
                      <option value="GUC">GUC</option>
                      <option value="external">External</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Capacity (Max Participants) *</label>
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    required
                    min="1"
                    placeholder="Maximum number of participants"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Extra Required Resources</label>
                  <textarea
                    name="extraResources"
                    value={formData.extraResources}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Optional: List any additional resources needed"
                    className="w-full bg-[#271E37] text-white px-4 py-2 rounded-lg border border-[#7c3aed] focus:outline-none focus:border-[#a78bfa]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-2">Exclude User Types (they won't see this conference)</label>
                  <div className="flex flex-wrap gap-3">
                    {['student','staff','professor','ta','vendor','events_office','admin'].map(role => (
                      <label key={role} className="inline-flex items-center gap-2 bg-[#1a1629] px-3 py-2 rounded-md border border-[#271E37]">
                        <input
                          type="checkbox"
                          checked={(formData.excludedUserTypes || []).includes(role)}
                          onChange={() => toggleExcludedRole(role)}
                        />
                        <span className="text-gray-300 text-sm">{role}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-gray-400 text-sm mt-1">Selected roles will not see this conference in the events listings.</p>
                </div>

                <div className="flex gap-4 mt-6">
                  <button
                    type="submit"
                    className="flex-1 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
                  >
                    Update Conference
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false)
                      setEditingConference(null)
                      resetForm()
                    }}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
