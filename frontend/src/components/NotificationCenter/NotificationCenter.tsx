import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
// import MenuItem from '@mui/material/MenuItem' // no longer used
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import { getMyNotifications, getUnreadCount, getVendorRequestNotifications, getUnreadVendorRequestCount, getLoyaltyProgramNotifications, getUnreadLoyaltyProgramCount, markNotificationAsRead, deleteNotification, type Notification } from '../../api/notifications'
import { getCurrentUser } from '../../api/user'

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

  const loadNotifications = useCallback(async () => {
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
  }, [filter])

  const loadUnreadCount = useCallback(async () => {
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
  }, [currentUserRole])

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
    // Load role using authenticated API for reliability
    let mounted = true
    ;(async () => {
      try {
        const user = await getCurrentUser()
        if (mounted) {
          const role = user?.role ?? null
          setCurrentUserRole(role)
          console.log('👤 User role fetched:', role)
        }
      } catch (e) {
        console.error('Error fetching current user role:', e)
      } finally {
        // Initial unread count after attempting to resolve role
        console.log('🔄 NotificationCenter mounted - loading initial data')
        loadUnreadCount()
      }
    })()
    return () => { mounted = false }
  }, [loadUnreadCount])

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
  }, [filter, showDropdown, loadNotifications, loadUnreadCount])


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
        
        // If we're on the "unread" filter, remove the notification from the list
        if (filter === 'unread') {
          setNotifications(prev => prev.filter(n => n._id !== notification._id))
        } else {
          // Otherwise just update its read status
          setNotifications(prev => 
            prev.map(n => n._id === notification._id ? { ...n, isRead: true } : n)
          )
        }
        
        setUnreadCount(prev => Math.max(0, prev - 1))
        
        // Update vendor/loyalty counts if applicable
        if (notification.type.startsWith('vendor_request_')) {
          setVendorRequestCount(prev => Math.max(0, prev - 1))
        } else if (notification.type.startsWith('loyalty_program_')) {
          setLoyaltyProgramCount(prev => Math.max(0, prev - 1))
        }
        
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
        setShowDropdown(false)
        // Route events based on role context
        if (currentUserRole === 'admin') {
          console.log('📍 Navigating to admin events')
          navigate('/admin/events')
        } else if (currentUserRole === 'events_office') {
          console.log('📍 Navigating to events office events (SPA)')
          // Use SPA navigation to render within the dashboard layout frame
          navigate('/events-office/events')
        } else {
          console.log('📍 Navigating to /events')
          navigate('/events')
        }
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

  const theme = useTheme()

  // Helper to compute badge colors based on notification type
  const resolvePaletteColor = (pal: any) => {
    // prefer lighter main color for light mode, and darker for dark mode
    if (theme.palette.mode === 'dark') return pal.dark ?? pal.main
    return pal.main ?? pal.light ?? pal.dark
  }

  const getBadgeStyle = (type: string) => {
    switch (type) {
      case 'event_reminder_1day':
      case 'event_reminder_1hour': {
        const bg = resolvePaletteColor(theme.palette.info)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'new_event_created': {
        const bg = resolvePaletteColor(theme.palette.success)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'vendor_request_pending':
      case 'vendor_request_approved':
      case 'vendor_request_rejected': {
        const bg = resolvePaletteColor(theme.palette.warning)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'loyalty_program_pending':
      case 'loyalty_program_approved':
      case 'loyalty_program_rejected':
      case 'new_loyalty_partner': {
        const bg = resolvePaletteColor(theme.palette.secondary)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'workshop_approved': {
        const bg = resolvePaletteColor(theme.palette.success)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'workshop_rejected': {
        const bg = resolvePaletteColor(theme.palette.error)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'workshop_published': {
        const bg = resolvePaletteColor(theme.palette.primary)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      case 'workshop_certificates_sent': {
        const bg = resolvePaletteColor(theme.palette.success)
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
      default: {
        const bg = theme.palette.mode === 'dark' ? theme.palette.grey[900] : theme.palette.grey[700]
        return { background: bg, color: theme.palette.getContrastText(bg) }
      }
    }
  }

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <IconButton
        size="small"
        onClick={() => setShowDropdown(!showDropdown)}
        aria-label="Notifications"
        sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {(unreadCount + vendorRequestCount + loyaltyProgramCount) > 0 && (
          <span
            className="absolute top-0 right-0 inline-flex items-center justify-center min-w-[20px] h-5 px-2 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-lg z-10"
            style={{ background: theme.palette.error.main, color: theme.palette.common.white, borderColor: theme.palette.background.paper }}
          >
            {(unreadCount + vendorRequestCount + loyaltyProgramCount) > 99 ? '99+' : (unreadCount + vendorRequestCount + loyaltyProgramCount)}
          </span>
        )}
      </IconButton>

      {/* Dropdown */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowDropdown(false)}
          />
          
          {/* Dropdown Content */}
          <Paper
            elevation={0}
            sx={{
              position: 'absolute',
              right: 0,
              mt: 2,
              width: 380,
              maxHeight: 500,
              // ensure the Paper is a column flex container so inner part can scroll
              display: 'flex',
              flexDirection: 'column',
              zIndex: 1200,
              overflow: 'hidden',
              borderRadius: 2,
              backdropFilter: 'blur(12px)',
              background: theme.palette.mode === 'dark'
                ? 'rgba(25, 18, 38, 0.6)'
                : 'rgba(255, 255, 255, 0.85)',
              border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}`,
              boxShadow: theme.palette.mode === 'dark' ? '0 8px 32px rgba(0, 0, 0, 0.6)' : '0 8px 24px rgba(0, 0, 0, 0.08)',
            }}
          >
            {/* Header */}
            <div className="p-4" style={{ borderBottom: `1px solid ${theme.palette.divider}`, flex: 'none' }}>
              <Typography variant="h6" sx={{ color: 'primary.main', mb: 1 }}>{'Notifications'}</Typography>
              
              {/* Filter Tabs */}
              <div className="flex gap-2">
                <Button variant={filter === 'all' ? 'contained' : 'outlined'} size="small" onClick={() => setFilter('all')} sx={{ mr: 1, borderRadius: 2 }}>
                  All
                </Button>
                <Button variant={filter === 'unread' ? 'contained' : 'outlined'} size="small" onClick={() => setFilter('unread')} sx={{ mr: 1, borderRadius: 2 }}>
                  Unread {unreadCount > 0 && `(${unreadCount})`}
                </Button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="overflow-y-auto flex-1" style={{ flex: 1, minHeight: 0 }}>
              {loading ? (
                <div className="p-8 text-center" style={{ color: theme.palette.text.secondary }}>
                  <div className="animate-spin rounded-full h-8 w-8 mx-auto" style={{ borderBottom: `2px solid ${theme.palette.primary.main}` }}></div>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center" style={{ color: theme.palette.text.secondary }}>
                  <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: theme.palette.text.secondary }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p style={{ color: theme.palette.text.secondary }}>No notifications</p>
                </div>
              ) : (
                <div>
                  {notifications.map((notification) => (
                    <div
                      key={notification._id}
                      onClick={() => handleNotificationClick(notification)}
                      style={{
                        padding: '1rem',
                        cursor: 'pointer',
                        borderBottom: `1px solid ${theme.palette.divider}`,
                        background: !notification.isRead ? theme.palette.action.selected : 'transparent',
                        transition: 'background 0.2s',
                      }}
                      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; if (!notification.isRead) return; el.style.background = theme.palette.action.hover; }}
                      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; if (!notification.isRead) { el.style.background = theme.palette.action.selected; return; } el.style.background = 'transparent'; }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          {/* Type Badge */}
                          <div className="flex items-center gap-2 mb-1">
                            {notification.type === 'event_reminder_1day' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('event_reminder_1day') }}>
                                1 Day Reminder
                              </span>
                            ) : notification.type === 'event_reminder_1hour' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('event_reminder_1hour') }}>
                                1 Hour Reminder
                              </span>
                            ) : notification.type === 'new_event_created' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('new_event_created') }}>
                                🎉 New Event
                              </span>
                            ) : notification.type === 'vendor_request_pending' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('vendor_request_pending') }}>
                                🏪 Vendor Booth Request
                              </span>
                            ) : notification.type === 'vendor_request_approved' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('vendor_request_approved') }}>
                                ✓ Booth Approved
                              </span>
                            ) : notification.type === 'vendor_request_rejected' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('vendor_request_rejected') }}>
                                ✗ Booth Rejected
                              </span>
                            ) : notification.type === 'loyalty_program_pending' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('loyalty_program_pending') }}>
                                🎁 Loyalty Program Request
                              </span>
                            ) : notification.type === 'loyalty_program_approved' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('loyalty_program_approved') }}>
                                ✓ Loyalty Approved
                              </span>
                            ) : notification.type === 'loyalty_program_rejected' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('loyalty_program_rejected') }}>
                                ✗ Loyalty Rejected
                              </span>
                            ) : notification.type === 'new_loyalty_partner' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('new_loyalty_partner') }}>
                                ✨ New Partner
                              </span>
                            ) : notification.type === 'workshop_approved' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('workshop_approved') }}>
                                🎉 Workshop Approved
                              </span>
                            ) : notification.type === 'workshop_rejected' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('workshop_rejected') }}>
                                ❌ Workshop Rejected
                              </span>
                            ) : notification.type === 'workshop_published' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('workshop_published') }}>
                                🎊 Workshop Published
                              </span>
                            ) : notification.type === 'workshop_certificates_sent' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ ...getBadgeStyle('workshop_certificates_sent') }}>
                                🎓 Certificates Sent
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" style={{ background: theme.palette.grey[900], color: theme.palette.getContrastText(theme.palette.grey[900]) }}>
                                Notification
                              </span>
                            )}
                            {!notification.isRead && (
                              <span className="inline-block w-2 h-2 rounded-full" style={{ background: theme.palette.primary.main }}></span>
                            )}
                          </div>
                          
                          {/* Message */}
                          <p className="text-sm mb-1" style={{ color: theme.palette.text.primary }}>{notification.message}</p>
                          
                          {/* Event/Type Info */}
                          <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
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
                              className="mt-2 text-xs transition-colors"
                              style={{ color: theme.palette.primary.main }}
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
                              className="mt-2 text-xs transition-colors"
                              style={{ color: theme.palette.primary.main }}
                              onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.color = theme.palette.primary.dark }}
                              onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.color = theme.palette.primary.main }}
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
                              className="mt-2 text-xs transition-colors"
                              style={{ color: theme.palette.primary.main }}
                              onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.color = theme.palette.primary.dark }}
                              onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.color = theme.palette.primary.main }}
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
                            className="p-1 transition-colors"
                            style={{
                              color: theme.palette.text.secondary,
                              background: theme.palette.mode === 'dark' ? 'transparent' : theme.palette.action.hover,
                              borderRadius: 8,
                              border: `1px solid ${theme.palette.divider}`,
                              padding: '6px',
                            }}
                            onMouseOver={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.color = theme.palette.error.main
                              ;(e.currentTarget as HTMLButtonElement).style.background = theme.palette.mode === 'dark' ? theme.palette.action.hover : theme.palette.action.selected
                            }}
                            onMouseOut={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.color = theme.palette.text.secondary
                              ;(e.currentTarget as HTMLButtonElement).style.background = theme.palette.mode === 'dark' ? 'transparent' : theme.palette.action.hover
                            }}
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
          </Paper>
        </>
      )}
    </div>
  )
}
