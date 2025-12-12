import { api } from './client'

export async function approveWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/approve`, { method: 'POST' })
}

export async function publishWorkshop(eventId: string) {
  return api(`/api/events/${eventId}/publish`, { method: 'POST' })
}

export async function rejectWorkshop(eventId: string, reason?: string) {
  return api(`/api/events/${eventId}/reject`, { 
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason })
  })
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

export async function archiveEvent(eventId: string) {
  return api(`/api/events/${eventId}/archive`, { method: 'PATCH' })
}

export async function updateEventRestrictions(eventId: string, excludedUserTypes: string[]) {
  return api(`/api/events/${eventId}/restrictions`, { 
    method: 'PATCH',
    body: JSON.stringify({ excludedUserTypes }),
    headers: { 'Content-Type': 'application/json' }
  })
}

export async function generateEventQRCode(eventId: string) {
  return api(`/api/events/${eventId}/qr-code`, { method: 'GET' })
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
  excludedUserTypes?: string[]
  allowedUserIds?: string[]
  createdAt: string
  updatedAt: string
  archived?: boolean
  comments?: Array<{
    _id: string
    user?: { _id?: string; firstName?: string; lastName?: string; name?: string; email?: string }
    rating?: number
    text?: string
    createdAt?: string
    updatedAt?: string
  }>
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
  certificatesSent?: boolean
}

export interface Trip extends BaseEvent {
  eventType: 'trip'
  price: number
  capacity: number
  participants: string[]
  excludedUserTypes?: string[]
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

export async function getAllEvents(params?: { 
  q?: string; 
  professorName?: string; 
  eventType?: Event['eventType'];
  location?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'date:asc' | 'date:desc';
  archived?: boolean;
}): Promise<Event[]> {
  try {
    const query = new URLSearchParams()
    if (params?.q) query.set('q', params.q)
    if (params?.professorName) query.set('professorName', params.professorName)
    if (params?.eventType) query.set('eventType', params.eventType)
    if (params?.location) query.set('location', params.location)
    if (params?.startDate) query.set('startDate', params.startDate)
    if (params?.endDate) query.set('endDate', params.endDate)
    if (params?.sortBy) query.set('sortBy', params.sortBy)
    if (typeof params?.archived === 'boolean') query.set('archived', String(params.archived))
    const response = await api<GetEventsResponse>(`/api/events?${query.toString()}`, { method: 'GET' })
    return response.events
  } catch (error) {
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

export async function createEvent(eventData: {
  eventType: 'trip' | 'workshop' | 'bazaar' | 'booth' | 'conference' | 'awg_event';
  eventName: string;
  description: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  location?: string;
  capacity?: number;
  [key: string]: unknown;
}) {
  return api('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(eventData)
  });
}
  
export async function registerForEvent(registrationData: {
  name: string;
  email: string;
  studentOrStaffId: string;
  eventName: string;
  eventType: 'workshop' | 'trip' | 'awg_event';
  eventId?: string;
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

export async function cancelRegistration(registrationId: string) {
  return api(`/api/events/registrations/${registrationId}/cancel`, {
    method: 'DELETE'
  })
}

export async function getEventAttendeesCount(eventId: string) {
  try {
    return api<{ eventId: string; eventName: string; eventType: string; registrationCount: number; participantsCount: number; uniqueAttendees: number }>(`/api/events/${eventId}/attendees-count`, { method: 'GET' })
  } catch (error) {
    console.error('Error fetching attendees count:', error)
    throw error
  }
}

export async function getEventComments(eventId: string) {
  try {
    const response = await api<{ comments: any[] }>(`/api/events/${eventId}/comments`)
    return response.comments
  } catch (error) {
    console.error('Error fetching event comments:', error)
    throw error
  }
}

export async function postEventComment(eventId: string, payload: { rating?: number; text?: string }) {
  try {
    const response = await api(`/api/events/${eventId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    return response
  } catch (error) {
    console.error('Error posting comment:', error)
    throw error
  }
}

export async function deleteEventComment(eventId: string, commentId: string) {
  try {
    const response = await api(`/api/events/${eventId}/comments/${commentId}`, { method: 'DELETE' })
    return response
  } catch (error) {
    console.error('Error deleting comment:', error)
    throw error
  }
}

export async function sendWorkshopCertificates(workshopId: string) {
  try {
    const response = await api(`/api/events/${workshopId}/send-certificates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return response
  } catch (error) {
    console.error('Error sending certificates:', error)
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

export interface WorkshopParticipant {
  _id: string;
  name: string;
  email: string;
  role: string;
  gucId: string;
  registeredAt?: string;
}

export async function getWorkshopParticipants(eventId: string) {
  try {
    return api<{ 
      eventId: string; 
      eventName: string; 
      capacity: number; 
      currentParticipants: number; 
      remainingSpots: number; 
      participants: WorkshopParticipant[] 
    }>(`/api/events/${eventId}/participants`, { method: 'GET' })
  } catch (error) {
    console.error('Error fetching workshop participants:', error)
    throw error
  }
}

export async function getBazaarQRCode(bazaarId: string): Promise<{ qrDataUrl: string; targetUrl?: string }> {
  try {
    const response = await api<{ success: boolean; qrDataUrl: string; targetUrl?: string }>(`/api/bazaars/${bazaarId}/qr`, { method: 'POST' })
    return { qrDataUrl: response.qrDataUrl, targetUrl: response.targetUrl }
  } catch (error) {
    console.error('Error fetching bazaar QR code:', error)
    throw error
  }
}

// Workshop CRUD operations for Professors
export interface CreateWorkshopData {
  workshopName: string
  location: string
  startDate: string
  endDate: string
  shortDescription: string
  fullAgenda: string
  facultyResponsible: string
  professorParticipants: string[]
  requiredBudget: number
  fundingSource: string
  extraResources?: string
  capacity: number
  registrationDeadline: string
  price?: number
  ownerId: string
}

export interface UpdateWorkshopData {
  eventName?: string
  location?: string
  startTime?: string
  endTime?: string
  description?: string
  fullAgenda?: string
  faculty?: string
  professorParticipants?: string[]
  budget?: number
  fundingSource?: string
  extraResources?: string
  capacity?: number
  registrationDeadline?: string
  price?: number
}

export async function createWorkshop(data: CreateWorkshopData) {
  try {
    return api<Workshop>('/api/events', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  } catch (error) {
    console.error('Error creating workshop:', error)
    throw error
  }
}

export async function updateWorkshop(workshopId: string, data: UpdateWorkshopData) {
  try {
    return api<Workshop>(`/api/events/workshops/${workshopId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  } catch (error) {
    console.error('Error updating workshop:', error)
    throw error
  }
}

export async function getMyWorkshops(professorId: string) {
  try {
    return api<Workshop[]>(`/api/users/professors/${professorId}/workshops`, {
      method: 'GET'
    })
  } catch (error) {
    console.error('Error fetching my workshops:', error)
    throw error
  }
}