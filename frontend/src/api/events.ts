import { api } from './client'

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

export async function unrequestWorkshopEdit(eventId: string) {
  return api(`/api/events/${eventId}/unrequest-edit`, { method: 'POST' })
}

export async function deleteEvent(eventId: string) {
  return api(`/api/events/${eventId}`, { method: 'DELETE' })
}

export interface BaseEvent {
  _id: string
  eventType: 'workshop' | 'trip' | 'bazaar' | 'booth' | 'conference'
  ownerId: {
    _id: string
    name: string
    email: string
    role: string
  }
  location: string
  eventName: string
  description: string
  startTime: string
  endTime: string
  registrationDeadline: string
  createdAt: string
  updatedAt: string
}

export interface Workshop extends BaseEvent {
  eventType: 'workshop'
  fullAgenda: string
  faculty: string
  budget: number
  status: 'pending' | 'approved' | 'rejected' | 'published' | 'edit_requested'
  fundingSource: string
  extraResources?: string
  capacity: number
  participants: string[]
  professorParticipants: string[]
}

export interface Trip extends BaseEvent {
  eventType: 'trip'
  price: number
  capacity: number
  participants: string[]
}

export interface Bazaar extends BaseEvent {
  eventType: 'bazaar'
  companies: Array<{
    vendorParticipants: string
    boothSize: '2x2' | '4x4'
  }>
}

export interface Booth extends BaseEvent {
  eventType: 'booth'
  vendorParticipants: string[]
  size: '2x2' | '4x4'
}

export interface Conference extends BaseEvent {
  eventType: 'conference'
  fullAgenda: string
  websiteLink: string
  budget: number
  fundingSource: string
  extraResources?: string
  capacity: number
  participants: string[]
  professorParticipants: string[]
}

export type Event = Workshop | Trip | Bazaar | Booth | Conference

interface GetEventsResponse {
  events: Event[]
}

interface RegisterEventResponse {
  success: boolean
  message: string
}

// export async function registerForEvent(eventId: string): Promise<RegisterEventResponse> {
//   try {
//     const response = await api<RegisterEventResponse>(`/api/events/${eventId}/register`, {
//       method: 'POST'
//     })
//     return response
//   } catch (error) {
//     console.error('Error registering for event:', error)
//     throw error
//   }
// }

export async function unregisterForEvent(eventId: string): Promise<RegisterEventResponse> {
  try {
    const response = await api<RegisterEventResponse>(`/api/events/${eventId}/unregister`, {
      method: 'POST'
    })
    return response
  } catch (error) {
    console.error('Error unregistering for event:', error)
    throw error
  }
}

export async function getAllEvents(): Promise<Event[]> {
  try {
    const response = await api<GetEventsResponse>('/api/events')
    return response.events
  } catch (error) {
    console.error('Error fetching events:', error)
    throw error
  }
}

// Update an existing trip by ID api
export const updateTrip = (id: string, tripData: Partial<Trip>) => 
  api<{ trip: Trip }>(`/api/events/trips/${id}`, { 
    method: 'PUT', 
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tripData) 
  });

export async function createEvent(eventData: Omit<Trip, '_id' | 'eventType'>) {
  return api('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...eventData, eventType: 'trip' })
  });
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

export async function getEventAttendeesCount(eventId: string) {
  try {
    return api<{ eventId: string; eventName: string; eventType: string; registrationCount: number; participantsCount: number; uniqueAttendees: number }>(`/api/events/${eventId}/attendees-count`, { method: 'GET' })
  } catch (error) {
    console.error('Error fetching attendees count:', error)
    throw error
  }
}

export interface RegisteredUser {
  name: string;
  email: string;
  role: string;
  gucId: string;
}

export async function getRegisteredUsersForExport(eventId: string) {
  try {
    return api<{ eventId: string; eventName: string; eventType: string; users: RegisteredUser[] }>(`/api/events/${eventId}/registered-users`, { method: 'GET' })
  } catch (error) {
    console.error('Error fetching registered users:', error)
    throw error
  }
}