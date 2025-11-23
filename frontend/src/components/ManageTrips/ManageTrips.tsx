import React, { useEffect, useState } from 'react';
import { updateTrip, createEvent } from '../../api/events';
import type { Trip } from '../../api/events';
import { getAllUsers, type User } from '../../api/users';

type ManageTripsProps = {
  isOpen: boolean
  onClose: () => void
  selectedTrip?: Trip | null
}

export function ManageTrips({ isOpen, onClose, selectedTrip }: ManageTripsProps) {
  const [formData, setFormData] = useState<Partial<Trip>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  useEffect(() => {
    if (!isOpen) return
    // helper to format ISO date/Date into `yyyy-MM-ddTHH:mm` for <input type="datetime-local">
    const fmt = (d?: string | Date | null) => {
      if (!d) return undefined
      const date = typeof d === 'string' ? new Date(d) : d
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) return undefined
      const pad = (n: number) => n.toString().padStart(2, '0')
      const yyyy = date.getFullYear()
      const mm = pad(date.getMonth() + 1)
      const dd = pad(date.getDate())
      const hh = pad(date.getHours())
      const min = pad(date.getMinutes())
      return `${yyyy}-${mm}-${dd}T${hh}:${min}`
    }

    // If parent provided a selectedTrip, fill the form for editing (format dates for inputs)
    if (selectedTrip) {
      setEditingId(selectedTrip._id)
      setFormData({
        ...selectedTrip,
        startTime: fmt(selectedTrip.startTime),
        endTime: fmt(selectedTrip.endTime),
        registrationDeadline: fmt(selectedTrip.registrationDeadline)
      })
    } else {
      setEditingId(null)
      setFormData({})
    }
  }, [isOpen, selectedTrip])

  function toggleExcludedRole(role: string) {
    setFormData(prev => {
      const arr = (prev.excludedUserTypes as string[]) || []
      const exists = arr.includes(role)
      return { ...prev, excludedUserTypes: exists ? arr.filter(r => r !== role) : [...arr, role] }
    })
  }

  function toggleAllowedUser(userId: string) {
    setFormData(prev => {
      const arr = (prev.allowedUserIds as string[]) || []
      const exists = arr.includes(userId)
      return { ...prev, allowedUserIds: exists ? arr.filter(id => id !== userId) : [...arr, userId] }
    })
  }

  useEffect(() => {
    if (!isOpen) return
    // Fetch users for the selector
    let mounted = true;
    async function loadUsers() {
      setUsersLoading(true);
      try {
        const res: any = await getAllUsers();
        if (!mounted) return;
        if (res && typeof res === 'object' && 'users' in res) {
          setUsers(Array.isArray(res.users) ? res.users : []);
        } else {
          setUsers([]);
        }
      } catch (err) {
        console.error('Failed to load users for allowedUserIds selector', err);
        setUsers([]);
      } finally {
        setUsersLoading(false);
      }
    }
    loadUsers();
    return () => { mounted = false }
  }, [isOpen]);




  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // client-side validation
    const validationErrors: Record<string, string> = {};
    const name = (formData.eventName || '').toString().trim();
    const location = (formData.location || '').toString().trim();
    const description = (formData.description || '').toString().trim();
    const price = Number(formData.price ?? 0); // Default to 0 (free) if not provided
    const capacity = Number(formData.capacity ?? NaN);
    const start = formData.startTime ? new Date(formData.startTime) : null;
    const end = formData.endTime ? new Date(formData.endTime) : null;
    const deadline = formData.registrationDeadline ? new Date(formData.registrationDeadline) : null;

    if (!name) validationErrors.eventName = 'Event name is required';
    if (!location) validationErrors.location = 'Location is required';
    if (!description) validationErrors.description = 'Description is required';
    if (!formData.startTime) validationErrors.startTime = 'Start time is required';
    if (!formData.endTime) validationErrors.endTime = 'End time is required';
    if (!formData.registrationDeadline) validationErrors.registrationDeadline = 'Registration deadline is required';
    // Price is optional - can be 0 for free trips
    if (Number.isNaN(price)) validationErrors.price = 'Price must be a valid number';
    else if (price < 0) validationErrors.price = 'Price cannot be negative';
    if (Number.isNaN(capacity)) validationErrors.capacity = 'Capacity is required and must be a number';
    else if (!Number.isInteger(capacity) || capacity <= 0) validationErrors.capacity = 'Capacity must be a positive integer';
    if (start && end && start >= end) validationErrors.endTime = 'End time must be after start time';
    if (deadline && start && deadline >= start) validationErrors.registrationDeadline = 'Registration deadline must be before start time';

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setMessage('Please fix the highlighted fields');
      return;
    }

    try {
      // Ensure backend-required discriminator field is present
      const payload: Partial<Trip> = { ...formData, eventType: 'trip' };

      if (editingId) {
        // log payload for debugging
  console.log('ManageTrips - update payload:', payload);
        await updateTrip(editingId, payload as Partial<Trip>);
        setMessage("✅ Trip updated successfully");
      } else {
        // createEvent will add its own `type` field. strip eventType from the cast so types align
  const createPayload = { ...payload } as unknown as Omit<Trip, '_id' | 'eventType'>;
  console.log('ManageTrips - create payload:', createPayload);
  await createEvent(createPayload);
        setMessage("✅ Trip created successfully");
      }
      setEditingId(null);
      setErrors({});
      // close modal and let parent refresh the trip list
      onClose()
    } catch (error: unknown) {
      console.error("Error saving trip:", error);

      let errorMessage = "❌ Failed to save trip"
      if (typeof error === 'object' && error !== null) {
        const err = error as Record<string, unknown>
        const body = err.body as Record<string, unknown> | undefined
        if (body && typeof body.message === 'string') {
          errorMessage = body.message
        } else if (typeof err.message === 'string') {
          errorMessage = err.message
        }
      } else if (typeof error === 'string') {
        errorMessage = error
      }

      setMessage(errorMessage)
    }
  };

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-50" onClick={onClose}></div>
      <div className="relative w-full max-w-3xl bg-[#1a1629] rounded-xl p-6 border border-[#271E37] shadow-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-[#a78bfa]">Trip Management</h3>
          <button onClick={onClose} className="text-gray-300 hover:text-white">Close</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="event-name" className="text-xs text-gray-400">Event Name</label>
          <input id="event-name" type="text" placeholder="Event Name"
            value={formData.eventName || ""}
            onChange={(e) => { setFormData({ ...formData, eventName: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.eventName; return c; }); }}
            aria-invalid={!!errors.eventName}
            className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.eventName ? 'border-red-500' : 'border-[#3b2f52]'}`}
          />
          {errors.eventName && <p className="text-xs text-red-400">{errors.eventName}</p>}
          <label htmlFor="location" className="text-xs text-gray-400">Location</label>
          <input id="location" type="text" placeholder="Location"
            value={formData.location || ""}
            onChange={(e) => { setFormData({ ...formData, location: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.location; return c; }); }}
            aria-invalid={!!errors.location}
            className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.location ? 'border-red-500' : 'border-[#3b2f52]'}`}
          />
          {errors.location && <p className="text-xs text-red-400">{errors.location}</p>}
          <label htmlFor="price" className="text-xs text-gray-400">Price (USD) - Max $999,999.99</label>
          <input id="price" type="number" placeholder="Price" min="0" max="999999.99" step="0.01"
            value={formData.price ?? ""}
            onChange={(e) => { setFormData({ ...formData, price: e.target.value === '' ? undefined : Number(e.target.value) }); setErrors(prev => { const c = { ...prev }; delete c.price; return c; }); }}
            aria-invalid={!!errors.price}
            className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.price ? 'border-red-500' : 'border-[#3b2f52]'}`}
          />
          {errors.price && <p className="text-xs text-red-400">{errors.price}</p>}
          <label htmlFor="description" className="text-xs text-gray-400">Description</label>
          <textarea placeholder="Description"
            id="description"
            value={formData.description || ""}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            aria-invalid={!!errors.description}
            className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.description ? 'border-red-500' : 'border-[#3b2f52]'}`}
          />
          {errors.description && <p className="text-xs text-red-400">{errors.description}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label htmlFor="start-time" className="text-xs text-gray-400">Start Time</label>
            <input id="start-time" type="datetime-local" placeholder="Start Time"
              value={formData.startTime || ""}
              onChange={(e) => { setFormData({ ...formData, startTime: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.startTime; delete c.endTime; delete c.registrationDeadline; return c; }); }}
              aria-invalid={!!errors.startTime}
              className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.startTime ? 'border-red-500' : 'border-[#3b2f52]'}`}
            />
            {errors.startTime && <p className="text-xs text-red-400">{errors.startTime}</p>}
            <label htmlFor="end-time" className="text-xs text-gray-400">End Time</label>
            <input id="end-time" type="datetime-local" placeholder="End Time"
              value={formData.endTime || ""}
              onChange={(e) => { setFormData({ ...formData, endTime: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.endTime; return c; }); }}
              aria-invalid={!!errors.endTime}
              className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.endTime ? 'border-red-500' : 'border-[#3b2f52]'}`}
            />
            {errors.endTime && <p className="text-xs text-red-400">{errors.endTime}</p>}
            <label htmlFor="registration-deadline" className="text-xs text-gray-400">Registration Deadline</label>
            <input id="registration-deadline" type="datetime-local" placeholder="Registration Deadline"
              value={formData.registrationDeadline || ""}
              onChange={(e) => { setFormData({ ...formData, registrationDeadline: e.target.value }); setErrors(prev => { const c = { ...prev }; delete c.registrationDeadline; return c; }); }}
              aria-invalid={!!errors.registrationDeadline}
              className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.registrationDeadline ? 'border-red-500' : 'border-[#3b2f52]'}`}
            />
            {errors.registrationDeadline && <p className="text-xs text-red-400">{errors.registrationDeadline}</p>}
          </div>
          <label htmlFor="capacity" className="text-xs text-gray-400">Capacity</label>
          <input id="capacity" type="number" placeholder="Capacity"
            value={formData.capacity ?? ""}
            onChange={(e) => { setFormData({ ...formData, capacity: e.target.value === '' ? undefined : Number(e.target.value) }); setErrors(prev => { const c = { ...prev }; delete c.capacity; return c; }); }}
            aria-invalid={!!errors.capacity}
            className={`w-full bg-[#1a1629] border rounded-lg p-2 text-gray-200 ${errors.capacity ? 'border-red-500' : 'border-[#3b2f52]'}`}
          />
          {errors.capacity && <p className="text-xs text-red-400">{errors.capacity}</p>}
          <div>
            <label className="block text-gray-300 mb-2">Exclude User Types (they won't see this trip)</label>
            <div className="flex flex-wrap gap-3 mb-2">
              {['student','staff','professor','ta','vendor','events_office','admin'].map(role => (
                <label key={role} className="inline-flex items-center gap-2 bg-[#1a1629] px-3 py-2 rounded-md border border-[#271E37]">
                  <input type="checkbox" checked={((formData.excludedUserTypes as string[])||[]).includes(role)} onChange={() => toggleExcludedRole(role)} />
                  <span className="text-gray-300 text-sm">{role}</span>
                </label>
              ))}
            </div>
            <p className="text-gray-400 text-sm">Selected roles will not see this trip in the events listings.</p>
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
                }).slice(0, 100)).map(u => (
                  <label key={u._id} className="flex items-center gap-2 p-1 hover:bg-[#1a1629] rounded">
                    <input type="checkbox" checked={((formData.allowedUserIds as string[])||[]).includes(u._id)} onChange={() => toggleAllowedUser(u._id)} />
                    <span className="text-gray-300 text-sm">{u.email} {u.name ? `(${u.name})` : ''}</span>
                  </label>
                ))
              )}
            </div>
            <p className="text-gray-400 text-sm mt-1">If you select users here, only those users (plus admins/events_office and the owner) will see this trip.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="bg-[#a78bfa] text-[#1a1629] font-medium px-4 py-2 rounded-lg hover:bg-[#b69efa] transition-colors duration-200"
            >
              {editingId ? "Update Trip" : "Create Trip"}
            </button>
            <button type="button" onClick={() => { setEditingId(null); setFormData({}); }} className="px-3 py-2 text-sm text-gray-300">Reset</button>
          </div>
        </form>

        {message && (
          <div className="mt-4">
            <h4 className="text-md font-semibold text-gray-200">Feedback</h4>
            <p className="text-sm text-gray-200 bg-[#2e2541] border border-[#3b2f52] rounded-lg p-2 mt-2">
              {message}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
