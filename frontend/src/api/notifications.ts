import { api } from './client'

export interface Notification {
  _id: string
  user: string
  type: 'workshop_submitted' | 'workshop_approved' | 'workshop_rejected' | 'workshop_published' | 'edit_requested' | 'event_reminder_1day' | 'event_reminder_1hour' | 'vendor_request_pending' | 'vendor_request_approved' | 'vendor_request_rejected' | 'loyalty_program_pending' | 'loyalty_program_approved' | 'loyalty_program_rejected' | 'new_loyalty_partner' | 'new_event_created' | 'event_complaint_submitted' | 'event_complaint_resolved'
  title?: string
  message: string
  relatedId?: string
  relatedModel?: 'Event' | 'Workshop' | 'User' | 'EventComplaint'
  event?: string
  vendorRequest?: string
  loyaltyProgramId?: string
  eventComplaint?: string
  eventName?: string
  eventType?: string
  eventStartTime?: Date
  isRead: boolean
  read?: boolean // Deprecated, use isRead
  createdAt: string
  updatedAt: string
}

export interface NotificationsResponse {
  notifications: Notification[]
  unreadCount: number
}

export async function getNotifications(unreadOnly?: boolean): Promise<NotificationsResponse> {
  const query = unreadOnly ? '?unreadOnly=true' : ''
  return api(`/api/notifications${query}`)
}

export async function getUnreadCount(): Promise<{ unreadCount: number }> {
  return api('/api/notifications/unread-count')
}

export async function markNotificationAsRead(notificationId: string): Promise<{ notification: Notification }> {
  return api(`/api/notifications/${notificationId}/read`, {
    method: 'PUT'
  })
}

export async function markAllNotificationsAsRead(): Promise<{ message: string }> {
  return api('/api/notifications/mark-all-read', {
    method: 'PUT'
  })
}

export async function getMyNotifications(isRead?: boolean) {
  const params = new URLSearchParams()
  if (isRead !== undefined) {
    params.append('isRead', String(isRead))
  }
  const url = `/api/notifications/my-notifications${params.toString() ? '?' + params.toString() : ''}`
  return api<{ notifications: Notification[] }>(url, { method: 'GET' })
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

export async function deleteNotification(notificationId: string) {
  return api(`/api/notifications/${notificationId}`, { method: 'DELETE' })
}
