import { api } from './client'

export interface Notification {
  _id: string
  userId: string
  type: 'workshop_submitted' | 'workshop_approved' | 'workshop_rejected' | 'workshop_published' | 'edit_requested'
  title: string
  message: string
  relatedId?: string
  relatedModel?: 'Event' | 'Workshop' | 'User'
  read: boolean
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
    method: 'PATCH'
  })
}

export async function markAllNotificationsAsRead(): Promise<{ message: string }> {
  return api('/api/notifications/read-all', {
    method: 'PATCH'
  })
}

export async function deleteNotification(notificationId: string): Promise<{ message: string }> {
  return api(`/api/notifications/${notificationId}`, {
    method: 'DELETE'
  })
}
