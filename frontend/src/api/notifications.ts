import { api } from './client'

export interface Notification {
  _id: string
  user: string
  event?: string
  vendorRequest?: string | {
    _id: string
    companyName: string
    eventType: string
    status: string
  }
  loyaltyProgramId?: string | {
    _id: string
    companyName: string
    discountRate: number
    promoCode: string
    status: string
  }
  eventName?: string
  eventType?: string
  eventStartTime?: string
  message: string
  type: 'event_reminder_1day' | 'event_reminder_1hour' | 'vendor_request_pending' | 'vendor_request_approved' | 'vendor_request_rejected' | 'loyalty_program_pending' | 'loyalty_program_approved' | 'loyalty_program_rejected' | 'new_loyalty_partner' | 'new_event_created'
  isRead: boolean
  createdAt: string
}

export async function getMyNotifications(isRead?: boolean) {
  const params = new URLSearchParams()
  if (isRead !== undefined) {
    params.append('isRead', String(isRead))
  }
  const url = `/api/notifications/my-notifications${params.toString() ? '?' + params.toString() : ''}`
  return api<{ notifications: Notification[] }>(url, { method: 'GET' })
}

export async function getUnreadCount() {
  return api<{ count: number }>('/api/notifications/unread-count', { method: 'GET' })
}

export async function getVendorRequestNotifications(isRead?: boolean) {
  const params = new URLSearchParams()
  if (isRead !== undefined) {
    params.append('isRead', String(isRead))
  }
  const url = `/api/notifications/vendor-requests${params.toString() ? '?' + params.toString() : ''}`
  return api<{ notifications: Notification[] }>(url, { method: 'GET' })
}

export async function getUnreadVendorRequestCount() {
  return api<{ count: number }>('/api/notifications/vendor-requests/unread-count', { method: 'GET' })
}

export async function getLoyaltyProgramNotifications(isRead?: boolean) {
  const params = new URLSearchParams()
  if (isRead !== undefined) {
    params.append('isRead', String(isRead))
  }
  const url = `/api/notifications/loyalty-programs${params.toString() ? '?' + params.toString() : ''}`
  return api<{ notifications: Notification[] }>(url, { method: 'GET' })
}

export async function getUnreadLoyaltyProgramCount() {
  return api<{ count: number }>('/api/notifications/loyalty-programs/unread-count', { method: 'GET' })
}

export async function markNotificationAsRead(notificationId: string) {
  return api(`/api/notifications/${notificationId}/read`, { method: 'PUT' })
}

export async function markAllNotificationsAsRead() {
  return api('/api/notifications/mark-all-read', { method: 'PUT' })
}

export async function deleteNotification(notificationId: string) {
  return api(`/api/notifications/${notificationId}`, { method: 'DELETE' })
}
