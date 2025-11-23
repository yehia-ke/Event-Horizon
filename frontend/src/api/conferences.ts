import { api } from './client'

// Conference is a discriminator type of Event
// All conferences are stored in the 'events' collection in MongoDB
// with eventType: 'conference'

export interface Conference {
  _id: string
  eventType: 'conference'
  ownerId: {
    _id: string
    name: string
    email: string
  }
  eventName: string
  description: string
  startTime: string
  endTime: string
  registrationDeadline: string
  fullAgenda: string
  websiteLink: string
  budget: number
  fundingSource: 'external' | 'GUC'
  extraResources?: string
  excludedUserTypes?: string[]
  allowedUserIds?: string[]
  capacity: number
  participants: string[]
  createdAt: string
  updatedAt: string
}

export interface CreateConferenceData {
  eventName: string
  startTime: string
  endTime: string
  description: string
  fullAgenda: string
  websiteLink: string
  budget: number
  fundingSource: 'external' | 'GUC'
  extraResources?: string
  excludedUserTypes?: string[]
  allowedUserIds?: string[]
  registrationDeadline: string
  capacity: number
}

export interface UpdateConferenceData {
  eventName?: string
  startTime?: string
  endTime?: string
  description?: string
  fullAgenda?: string
  websiteLink?: string
  budget?: number
  fundingSource?: 'external' | 'GUC'
  extraResources?: string
  excludedUserTypes?: string[]
  allowedUserIds?: string[]
  registrationDeadline?: string
  capacity?: number
}

interface ConferenceResponse {
  success: boolean
  message: string
  conference: Conference
}

interface ConferencesResponse {
  success: boolean
  conferences: Conference[]
}

export async function createConference(data: CreateConferenceData): Promise<Conference> {
  try {
    const response = await api<ConferenceResponse>('/api/conferences', {
      method: 'POST',
      body: data as unknown as BodyInit
    })
    return response.conference
  } catch (error) {
    console.error('Error creating conference:', error)
    throw error
  }
}

export async function getAllConferences(): Promise<Conference[]> {
  try {
    // Returns only conferences created by the logged-in user
    const response = await api<ConferencesResponse>('/api/conferences')
    return response.conferences
  } catch (error) {
    console.error('Error fetching conferences:', error)
    throw error
  }
}

export async function getConferenceById(conferenceId: string): Promise<Conference> {
  try {
    const response = await api<ConferenceResponse>(`/api/conferences/${conferenceId}`)
    return response.conference
  } catch (error) {
    console.error('Error fetching conference:', error)
    throw error
  }
}

export async function updateConference(conferenceId: string, data: UpdateConferenceData): Promise<Conference> {
  try {
    const response = await api<ConferenceResponse>(`/api/conferences/${conferenceId}`, {
      method: 'PUT',
      body: data as unknown as BodyInit
    })
    return response.conference
  } catch (error) {
    console.error('Error updating conference:', error)
    throw error
  }
}

export async function deleteConference(conferenceId: string): Promise<void> {
  try {
    await api<{ success: boolean; message: string }>(`/api/conferences/${conferenceId}`, {
      method: 'DELETE'
    })
  } catch (error) {
    console.error('Error deleting conference:', error)
    throw error
  }
}
