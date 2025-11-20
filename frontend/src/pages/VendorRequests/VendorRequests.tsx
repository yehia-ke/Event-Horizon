import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../../api/auth'
import { getAllVendorRequests, updateVendorRequestStatus } from '../../api/vendorApplications'

type User = {
  _id: string
  id?: string
  email: string
  role: string
  createdAt: string
  status?: 'active' | 'blocked'
  firstName?: string
  lastName?: string
  adminName?: string
  displayName?: string
}

type VendorRequest = {
  _id: string
  eventId: {
    _id: string
    eventName: string
    eventType: 'bazaar' | 'booth'
    location: string
    startTime: string
    endTime: string
    status: string
  } | null
  vendorId: {
    _id: string
    email: string
    vendorName?: string
    companyName?: string
  }
  eventType: 'bazaar' | 'booth'
  status: 'pending' | 'accepted' | 'rejected'
  boothSize?: string
  requestedSize?: string
  companyName: string
  contactPerson: string
  contactEmail: string
  contactPhone: string
  businessDescription: string
  requestMessage?: string
  responseMessage?: string
  reviewedBy?: {
    _id: string
    email: string
    role: string
    adminName?: string
  }
  reviewedAt?: string
  createdAt: string
  updatedAt: string
}

export default function VendorRequests() {
  const navigate = useNavigate()
  
  // Current User State
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  
  // Vendor Requests State
  const [vendorRequests, setVendorRequests] = useState<VendorRequest[]>([])
  const [requestsLoading, setRequestsLoading] = useState<boolean>(false)
  const [requestsError, setRequestsError] = useState<string | null>(null)
  const [processLoading, setProcessLoading] = useState<boolean>(false)
  const [processError, setProcessError] = useState<string | null>(null)
  const [processSuccess, setProcessSuccess] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all')
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())
  
  // Response modal state
  const [showResponseModal, setShowResponseModal] = useState<boolean>(false)
  const [modalRequest, setModalRequest] = useState<VendorRequest | null>(null)
  const [modalAction, setModalAction] = useState<'pending' | 'accepted' | 'rejected'>('accepted')
  const [responseMessage, setResponseMessage] = useState<string>('')

  useEffect(() => {
    loadCurrentUser()
    loadVendorRequests()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return

    const refreshInterval = setInterval(() => {
      loadVendorRequests()
      setLastRefresh(new Date())
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(refreshInterval)
  }, [autoRefresh])

  async function loadCurrentUser() {
    try {
      const res = await getCurrentUser()
      if (res && typeof res === 'object' && 'user' in res) {
        const userData = (res as { user?: unknown }).user
        if (userData && typeof userData === 'object') {
          setCurrentUser(userData as User)
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load current user:', err)
      navigate('/login')
    }
  }

  async function loadVendorRequests() {
    setRequestsLoading(true)
    setRequestsError(null)
    try {
      const requests = await getAllVendorRequests()
      if (Array.isArray(requests)) {
        setVendorRequests(requests)
      }
    } catch (err: unknown) {
      const msg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : String(err)
      setRequestsError(typeof msg === 'string' ? msg : 'Failed to load vendor requests')
    } finally {
      setRequestsLoading(false)
    }
  }

  async function handleLogout() {
    try {
      await logout()
      navigate('/login')
    } catch (err: unknown) {
      console.error('Logout failed:', err)
      navigate('/login')
    }
  }

  function handleRefresh() {
    loadVendorRequests()
    setLastRefresh(new Date())
  }

  function openResponseModal(request: VendorRequest, action: 'pending' | 'accepted' | 'rejected') {
    setModalRequest(request)
    setModalAction(action)
    setResponseMessage('')
    setShowResponseModal(true)
  }

  function closeResponseModal() {
    setShowResponseModal(false)
    setModalRequest(null)
    setResponseMessage('')
  }

  async function handleProcessRequest() {
    if (!modalRequest) return

    setProcessLoading(true)
    setProcessError(null)
    setProcessSuccess(null)
    try {
      await updateVendorRequestStatus(modalRequest._id, modalAction, responseMessage)

      const statusMessages: Record<string, string> = {
        pending: 'Vendor request set to pending successfully',
        accepted: 'Vendor request approved successfully',
        rejected: 'Vendor request rejected successfully',
      }

      const successMessage = statusMessages[modalAction]
      setProcessSuccess(successMessage)
      // refresh list and close modal after a short delay so user sees success
      setTimeout(() => {
        closeResponseModal()
        loadVendorRequests()
        setProcessSuccess(null)
      }, 900)
    } catch (err: unknown) {
      const bodyMsg = (err && typeof err === 'object' && 'message' in err) ? (err as { message?: unknown }).message : undefined
      const bodyErr = (err && typeof err === 'object' && 'body' in err) ? (err as { body?: unknown }).body : undefined
      const msg = typeof bodyMsg === 'string' ? bodyMsg : typeof bodyErr === 'string' ? bodyErr : String(err)
      setProcessError(msg || 'Failed to update request status')
    } finally {
      setProcessLoading(false)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending':
        return 'border-yellow-400 text-yellow-400 bg-yellow-900 bg-opacity-20'
      case 'accepted':
        return 'border-green-400 text-green-400 bg-green-900 bg-opacity-20'
      case 'rejected':
        return 'border-red-400 text-red-400 bg-red-900 bg-opacity-20'
      default:
        return 'border-gray-400 text-gray-400 bg-gray-900 bg-opacity-20'
    }
  }

  function getEventTypeColor(eventType: string) {
    switch (eventType) {
      case 'bazaar':
        return 'border-purple-400 text-white bg-purple-900 bg-opacity-40'
      case 'booth':
        return 'border-pink-400 text-white bg-pink-900 bg-opacity-40'
      default:
        return 'border-gray-400 text-white bg-gray-900 bg-opacity-40'
    }
  }

  // Filter requests based on selected filters
  const filteredRequests = vendorRequests.filter(request => {
    if (statusFilter !== 'all' && request.status !== statusFilter) return false
    if (eventTypeFilter !== 'all' && request.eventType !== eventTypeFilter) return false
    return true
  })

  // Get available statuses and event types for filter options
  const availableStatuses = ['all', ...Array.from(new Set(vendorRequests.map(request => request.status)))]
  const availableEventTypes = ['all', ...Array.from(new Set(vendorRequests.map(request => request.eventType)))]

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa]"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Vendor Participation Requests</h1>
            <p className="text-gray-300">
              Manage vendor participation requests for bazaar and booth events
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-white font-medium">{currentUser.email}</p>
              <p className="text-gray-400 text-sm capitalize">{currentUser.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-6">
          <button
            onClick={() => navigate(currentUser.role === 'admin' ? '/admin' : '/events-office')}
            className="text-[#a78bfa] hover:text-white transition-colors text-sm"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* Controls */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-lg p-4 mb-6 border border-[#271E37]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <label htmlFor="status-filter" className="text-white text-sm font-medium">
                  Status:
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-[#1a1629] border border-gray-600 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                >
                  {availableStatuses.map(status => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Event Type Filter */}
              <div className="flex items-center gap-2">
                <label htmlFor="event-type-filter" className="text-white text-sm font-medium">
                  Event Type:
                </label>
                <select
                  id="event-type-filter"
                  value={eventTypeFilter}
                  onChange={(e) => setEventTypeFilter(e.target.value)}
                  className="bg-[#1a1629] border border-gray-600 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                >
                  {availableEventTypes.map(type => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Auto-refresh controls */}
              <div className="flex items-center gap-2 bg-[#1a1629] bg-opacity-95 px-3 py-2 rounded-lg border border-[#271E37]">
                <button
                  onClick={handleRefresh}
                  disabled={requestsLoading}
                  className="text-[#a78bfa] hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Refresh Now"
                >
                  <svg className={`w-4 h-4 ${requestsLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="rounded border-gray-600 bg-[#1a1629] text-[#a78bfa] focus:ring-[#a78bfa] focus:ring-offset-0"
                  />
                  <span className="text-gray-300 text-xs">Auto-refresh</span>
                </label>
                <span className="text-xs text-gray-500">
                  Last: {lastRefresh.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        {requestsError && (
          <div className="bg-red-900 bg-opacity-50 border border-red-600 rounded-lg p-4 mb-6">
            <div className="flex items-start justify-between gap-4">
              <p className="text-red-200">Error: {requestsError}</p>
              <div className="flex-shrink-0">
                <button
                  onClick={handleRefresh}
                  className="text-sm px-3 py-1 bg-red-700 hover:bg-red-600 text-white rounded"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {requestsLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
            <p className="mt-2 text-gray-300">Loading vendor requests...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.length === 0 ? (
              <p className="text-gray-400 italic text-center py-8">
                {statusFilter === 'all' && eventTypeFilter === 'all' 
                  ? 'No vendor participation requests found' 
                  : `No ${statusFilter !== 'all' ? statusFilter + ' ' : ''}${eventTypeFilter !== 'all' ? eventTypeFilter + ' ' : ''}requests found`
                }
              </p>
            ) : (
              <div className="grid gap-4">
                {filteredRequests.map((request) => (
                  <div key={request._id} className="bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        {/* Header */}
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-white">{request.companyName}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full border ${getEventTypeColor(request.eventType)}`}>
                            {request.eventType}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(request.status)}`}>
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </div>

                        {/* Event Details */}
                        <div className="mb-3">
                          {request.eventId ? (
                            <>
                              <h4 className="text-md font-medium text-[#a78bfa] mb-1">Event: {request.eventId.eventName}</h4>
                              <div className="text-xs text-gray-400 space-y-1">
                                <div>📍 {request.eventId.location || 'Location not specified'}</div>
                                <div>📅 {formatDate(request.eventId.startTime)} - {formatDate(request.eventId.endTime)}</div>
                                <div>🏷️ Booth Size: {request.boothSize || request.requestedSize || 'Not specified'}</div>
                              </div>
                            </>
                          ) : (
                            <div className="text-sm text-red-400">⚠️ Event not found (may have been deleted)</div>
                          )}
                        </div>

                        {/* Vendor Details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <h5 className="font-medium text-gray-300 mb-1">Contact Information:</h5>
                            <div className="text-xs text-gray-400 space-y-1">
                              <div>👤 {request.contactPerson}</div>
                              <div>📧 {request.contactEmail}</div>
                              <div>📞 {request.contactPhone}</div>
                            </div>
                          </div>
                          <div>
                            <h5 className="font-medium text-gray-300 mb-1">Business Description:</h5>
                            <p className="text-xs text-gray-400">{request.businessDescription}</p>
                          </div>
                        </div>

                        {/* Messages */}
                        {request.requestMessage && (
                          <div className="mb-3">
                            <h5 className="font-medium text-gray-300 mb-1">Vendor Message:</h5>
                            <p className="text-xs text-gray-400 bg-[#1a1629] bg-opacity-50 p-2 rounded">{request.requestMessage}</p>
                          </div>
                        )}

                        {request.responseMessage && (
                          <div className="mb-3">
                            <h5 className="font-medium text-gray-300 mb-1">Response:</h5>
                            <p className="text-xs text-gray-400 bg-[#1a1629] bg-opacity-50 p-2 rounded">{request.responseMessage}</p>
                          </div>
                        )}

                        {/* Status Information */}
                        <div className="text-xs text-gray-500">
                          <div>Submitted: {formatDate(request.createdAt)}</div>
                          {request.reviewedBy && request.reviewedAt && (
                            <div>Reviewed by: {request.reviewedBy.email} on {formatDate(request.reviewedAt)}</div>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons - Show appropriate buttons based on current status */}
                      <div className="flex gap-2 ml-4">
                        {request.status !== 'accepted' && (
                          <button
                            onClick={() => openResponseModal(request, 'accepted')}
                            className="text-green-400 hover:text-green-300 hover:bg-green-900 hover:bg-opacity-30 transition-colors px-3 py-1 rounded-lg border border-green-800 border-opacity-30 text-xs"
                            title="Accept Request"
                          >
                            Accept
                          </button>
                        )}
                        {request.status !== 'rejected' && (
                          <button
                            onClick={() => openResponseModal(request, 'rejected')}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900 hover:bg-opacity-30 transition-colors px-3 py-1 rounded-lg border border-red-800 border-opacity-30 text-xs"
                            title="Reject Request"
                          >
                            Reject
                          </button>
                        )}
                        {request.status !== 'pending' && (
                          <button
                            onClick={() => openResponseModal(request, 'pending')}
                            className="text-yellow-400 hover:text-yellow-300 hover:bg-yellow-900 hover:bg-opacity-30 transition-colors px-3 py-1 rounded-lg border border-yellow-800 border-opacity-30 text-xs"
                            title="Set to Pending"
                          >
                            Make Pending
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Response Modal */}
        {showResponseModal && modalRequest && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#271E37] border border-gray-600 rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-white mb-4">
                {modalAction === 'accepted' ? 'Accept' : modalAction === 'rejected' ? 'Reject' : 'Set to Pending'} Vendor Request
              </h3>
              
              <div className="mb-4">
                <p className="text-gray-300 text-sm mb-2">
                  {modalAction === 'accepted' ? 'Accepting' : modalAction === 'rejected' ? 'Rejecting' : 'Setting to pending'} request from <strong>{modalRequest.companyName}</strong> 
                  {modalRequest.eventId ? (
                    <> for event <strong>{modalRequest.eventId.eventName}</strong></>
                  ) : (
                    <> for a deleted event</>
                  )}
                </p>
              </div>

              <div className="mb-4">
                <label htmlFor="response-message" className="block text-white text-sm font-medium mb-2">
                  Response Message (Optional):
                </label>
                <textarea
                  id="response-message"
                  value={responseMessage}
                  onChange={(e) => setResponseMessage(e.target.value)}
                  className="w-full bg-[#1a1629] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                  rows={3}
                  placeholder={`Enter a message to send to the vendor...`}
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={closeResponseModal}
                  disabled={processLoading}
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <div className="flex flex-col items-end">
                  {processError && (
                    <div className="text-xs text-red-300 mb-2">Error: {processError}</div>
                  )}
                  {processSuccess && (
                    <div className="text-xs text-green-300 mb-2">{processSuccess}</div>
                  )}
                  <button
                    onClick={handleProcessRequest}
                    disabled={processLoading}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                      modalAction === 'accepted'
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : modalAction === 'rejected'
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-yellow-600 hover:bg-yellow-700 text-white'
                    }`}
                  >
                    {processLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeOpacity="0.25"></circle>
                          <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round"></path>
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      <>{modalAction === 'accepted' ? 'Accept' : modalAction === 'rejected' ? 'Reject' : 'Set to Pending'} Request</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}