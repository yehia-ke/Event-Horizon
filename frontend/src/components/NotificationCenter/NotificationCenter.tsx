import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyNotifications, getUnreadCount, getVendorRequestNotifications, getUnreadVendorRequestCount, getLoyaltyProgramNotifications, getUnreadLoyaltyProgramCount, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification, type Notification } from '../../api/notifications'

export default function NotificationCenter() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [vendorRequestCount, setVendorRequestCount] = useState(0)
  const [loyaltyProgramCount, setLoyaltyProgramCount] = useState(0)
  const [showDropdown, setShowDropdown] = useState(false)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread' | 'vendor_requests' | 'loyalty_programs'>('all')
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null)

  // Debug: Log whenever unread counts change
  useEffect(() => {
    console.log('🔔 Notification counts updated:', {
      unreadCount,
      vendorRequestCount,
      loyaltyProgramCount,
      total: unreadCount + vendorRequestCount + loyaltyProgramCount
    })
  }, [unreadCount, vendorRequestCount, loyaltyProgramCount])

  useEffect(() => {
    // Get user role from localStorage or context
    const user = localStorage.getItem('user')
    if (user) {
      try {
        const userData = JSON.parse(user)
        setCurrentUserRole(userData.role)
        console.log('👤 User role loaded:', userData.role)
      } catch (e) {
        console.error('Error parsing user data:', e)
      }
    }
    
    // Initial load
    console.log('🔄 NotificationCenter mounted - loading initial data')
    loadUnreadCount()
  }, [])

  useEffect(() => {
    loadNotifications()
    loadUnreadCount()
    
    // Poll for new notifications every 15 seconds
    const interval = setInterval(() => {
      loadUnreadCount()
      if (showDropdown) {
        loadNotifications()
      }
    }, 15000)

    return () => clearInterval(interval)
  }, [filter, showDropdown])

  async function loadNotifications() {
    try {
      setLoading(true)
      
      if (filter === 'vendor_requests') {
        // Load vendor request notifications for admin/events_office
        const result = await getVendorRequestNotifications()
        setNotifications(result.notifications)
      } else if (filter === 'loyalty_programs') {
        // Load loyalty program notifications for admin/events_office
        const result = await getLoyaltyProgramNotifications()
        setNotifications(result.notifications)
      } else {
        // Load regular event notifications
        const isRead = filter === 'unread' ? false : undefined
        const result = await getMyNotifications(isRead)
        setNotifications(result.notifications)
      }
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  async function loadUnreadCount() {
    try {
      const result = await getUnreadCount()
      console.log('Unread count API response:', result)
      setUnreadCount(result.unreadCount || 0)
      
      // Also load vendor request count if user is admin or events_office
      if (currentUserRole === 'admin' || currentUserRole === 'events_office') {
        try {
          const vendorResult = await getUnreadVendorRequestCount()
          setVendorRequestCount(vendorResult.count || 0)
          
          const loyaltyResult = await getUnreadLoyaltyProgramCount()
          setLoyaltyProgramCount(loyaltyResult.count || 0)
        } catch (error) {
          console.error('Error loading vendor/loyalty request counts:', error)
        }
      }
    } catch (error) {
      console.error('Error loading unread count:', error)
    }
  }

      async function handleNotificationClick(notification: Notification) {
    try {
      console.log('🖱️ Notification clicked:', {
        id: notification._id,
        type: notification.type,
        isRead: notification.isRead,
        message: notification.message
      })
      
      // Mark as read when clicked
      if (!notification.isRead) {
        console.log('📝 Marking notification as read...')
        await markNotificationAsRead(notification._id)
        // Update local state immediately
        setNotifications(prev => 
          prev.map(n => n._id === notification._id ? { ...n, isRead: true } : n)
        )
        setUnreadCount(prev => Math.max(0, prev - 1))
        console.log('✅ Marked as read')
      } else {
        console.log('ℹ️ Notification already read')
      }
      
      // Navigate based on notification type
      const isEventNotification = notification.type.includes('event_reminder') || 
                                  notification.type === 'new_event_created' ||
                                  notification.type.includes('workshop')
      
      const isVendorNotification = notification.type.startsWith('vendor_request_')
      
      console.log('🔍 Should navigate?', {
        isEventNotification,
        isVendorNotification,
        type: notification.type
      })
      
      if (isEventNotification) {
        console.log('📍 Navigating to /events')
        setShowDropdown(false)
        navigate('/events')
      } else if (isVendorNotification) {
        console.log('📍 Navigating to vendor requests')
        setShowDropdown(false)
        // Navigate based on user role
        if (currentUserRole === 'admin') {
          navigate('/admin/vendor-requests')
        } else if (currentUserRole === 'events_office') {
          navigate('/events-office/vendor-requests')
        }
      } else {
        console.log('⏸️ Not navigating for this notification type')
      }
    } catch (error) {
      console.error('❌ Error handling notification click:', error)
    }
  }  async function handleDelete(notificationId: string) {
    try {
      await deleteNotification(notificationId)
      loadNotifications()
      loadUnreadCount()
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
  }

  function formatTimeAgo(dateString: string) {
    const date = new Date(dateString)
    const now = new Date()
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (seconds < 60) return 'just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 text-gray-300 hover:text-white transition-colors"
        aria-label="Notifications"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {(unreadCount + vendorRequestCount + loyaltyProgramCount) > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center min-w-[20px] h-5 px-2 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full border-2 border-[#1a1629] shadow-lg z-10">
            {(unreadCount + vendorRequestCount + loyaltyProgramCount) > 99 ? '99+' : (unreadCount + vendorRequestCount + loyaltyProgramCount)}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowDropdown(false)}
          />
          
          {/* Dropdown Content */}
          <div className="absolute right-0 mt-2 w-96 bg-[#1a1629] border border-[#271E37] rounded-lg shadow-xl z-20 max-h-[500px] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-[#271E37]">
              <h3 className="text-lg font-semibold text-[#a78bfa] mb-3">Notifications</h3>
              
              {/* Filter Tabs */}
              <div className="flex gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                    filter === 'all' 
                      ? 'bg-[#7c3aed] text-white' 
                      : 'bg-[#271E37] text-gray-400 hover:text-white'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilter('unread')}
                  className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                    filter === 'unread' 
                      ? 'bg-[#7c3aed] text-white' 
                      : 'bg-[#271E37] text-gray-400 hover:text-white'
                  }`}
                >
                  Unread {unreadCount > 0 && `(${unreadCount})`}
                </button>
                {(currentUserRole === 'admin' || currentUserRole === 'events_office') && (
                  <>
                    <button
                      onClick={() => setFilter('vendor_requests')}
                      className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                        filter === 'vendor_requests' 
                          ? 'bg-[#7c3aed] text-white' 
                          : 'bg-[#271E37] text-gray-400 hover:text-white'
                      }`}
                    >
                      Vendor Booths {vendorRequestCount > 0 && `(${vendorRequestCount})`}
                    </button>
                    <button
                      onClick={() => setFilter('loyalty_programs')}
                      className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                        filter === 'loyalty_programs' 
                          ? 'bg-[#7c3aed] text-white' 
                          : 'bg-[#271E37] text-gray-400 hover:text-white'
                      }`}
                    >
                      Loyalty Programs {loyaltyProgramCount > 0 && `(${loyaltyProgramCount})`}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-8 text-center text-gray-400">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto"></div>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <svg className="w-12 h-12 mx-auto mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p>No notifications</p>
                </div>
              ) : (
                <div className="divide-y divide-[#271E37]">
                  {notifications.map((notification) => (
                    <div
                      key={notification._id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`p-4 hover:bg-[#271E37] transition-colors cursor-pointer ${
                        !notification.isRead ? 'bg-[#271E37] bg-opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          {/* Type Badge */}
                          <div className="flex items-center gap-2 mb-1">
                            {notification.type === 'event_reminder_1day' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-900 text-blue-200">
                                1 Day Reminder
                              </span>
                            ) : notification.type === 'event_reminder_1hour' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-900 text-orange-200">
                                1 Hour Reminder
                              </span>
                            ) : notification.type === 'new_event_created' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-900 text-green-200">
                                🎉 New Event
                              </span>
                            ) : notification.type === 'vendor_request_pending' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-900 text-yellow-200">
                                🏪 Vendor Booth Request
                              </span>
                            ) : notification.type === 'vendor_request_approved' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-900 text-green-200">
                                ✓ Booth Approved
                              </span>
                            ) : notification.type === 'vendor_request_rejected' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-900 text-red-200">
                                ✗ Booth Rejected
                              </span>
                            ) : notification.type === 'loyalty_program_pending' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-900 text-yellow-200">
                                🎁 Loyalty Program Request
                              </span>
                            ) : notification.type === 'loyalty_program_approved' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-900 text-green-200">
                                ✓ Loyalty Approved
                              </span>
                            ) : notification.type === 'loyalty_program_rejected' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-900 text-red-200">
                                ✗ Loyalty Rejected
                              </span>
                            ) : notification.type === 'new_loyalty_partner' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-900 text-purple-200">
                                ✨ New Partner
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-900 text-gray-200">
                                Notification
                              </span>
                            )}
                            {!notification.isRead && (
                              <span className="inline-block w-2 h-2 bg-[#a78bfa] rounded-full"></span>
                            )}
                          </div>
                          
                          {/* Message */}
                          <p className="text-sm text-gray-300 mb-1">{notification.message}</p>
                          
                          {/* Event/Type Info */}
                          <p className="text-xs text-gray-500">
                            {notification.eventType || 'Notification'} • {formatTimeAgo(notification.createdAt)}
                          </p>

                          {/* View Vendor Request Button for vendor request notifications */}
                          {notification.type.startsWith('vendor_request_') && notification.vendorRequest && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setShowDropdown(false)
                                // Navigate to vendor requests page based on role
                                if (currentUserRole === 'admin') {
                                  navigate('/admin/vendor-requests')
                                } else if (currentUserRole === 'events_office') {
                                  navigate('/events-office/vendor-requests')
                                }
                              }}
                              className="mt-2 text-xs text-[#a78bfa] hover:text-[#8b5cf6] transition-colors"
                            >
                              View Vendor Booth Requests →
                            </button>
                          )}

                          {/* View Loyalty Partners Link for new_loyalty_partner notifications */}
                          {notification.type === 'new_loyalty_partner' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setShowDropdown(false)
                                navigate('/loyalty-partners')
                              }}
                              className="mt-2 text-xs text-[#a78bfa] hover:text-[#8b5cf6] transition-colors"
                            >
                              View All Partners →
                            </button>
                          )}

                          {/* View Loyalty Program Request for loyalty_program notifications (admin/events office) */}
                          {notification.type.startsWith('loyalty_program_') && notification.loyaltyProgramId && (currentUserRole === 'admin' || currentUserRole === 'events_office') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setShowDropdown(false)
                                // Navigate to loyalty program review page
                                if (currentUserRole === 'admin') {
                                  navigate('/admin/loyalty-requests')
                                } else if (currentUserRole === 'events_office') {
                                  navigate('/events-office/loyalty-requests')
                                }
                              }}
                              className="mt-2 text-xs text-[#a78bfa] hover:text-[#8b5cf6] transition-colors"
                            >
                              View Loyalty Requests →
                            </button>
                          )}
                        </div>

                        {/* Actions - Only delete button */}
                        <div className="flex gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(notification._id)
                            }}
                            className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
