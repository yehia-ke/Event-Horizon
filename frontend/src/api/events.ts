import { api } from './client'

export async function getAllEvents() {
  return api('/api/events', { method: 'GET' })
}

export async function approveWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/approve`, { method: 'POST' })
}

export async function publishWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/publish`, { method: 'POST' })
}

export async function rejectWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/reject`, { method: 'POST' })
}

export async function makePendingWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/make-pending`, { method: 'POST' })
}

export async function unpublishWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/unpublish`, { method: 'POST' })
}

export async function requestWorkshopEdit(eventId: string) {
  return api(`/api/events/${eventId}/request-edit`, { method: 'POST' })
}

export async function deleteEvent(eventId: string) {
  return api(`/api/events/${eventId}`, { method: 'DELETE' })
}

export async function registerForEvent(registrationData: {
  name: string;
  email: string;
  studentOrStaffId: string;
  eventName: string;
  eventType: 'workshop' | 'trip';
}) {
  return api('/api/events/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registrationData)
  })
}

export async function getUserRegistrations() {
  return api('/api/events/my-registrations', { method: 'GET' })
}