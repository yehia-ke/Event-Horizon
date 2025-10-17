import { api } from './client'

export type Workshop = {
  _id: string;
  eventName: string;
  location: string;
  description: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  fullAgenda: string;
  faculty: string;
  budget: number;
  fundingSource: string;
  extraResources?: string;
  capacity: number;
  ownerId: string;
  type: 'workshop';
}

export async function getWorkshopsByProfessor(ownerId: string) {
  const res = await api<{ events: Workshop[] }>(`/api/events?eventType=workshop&ownerId=${encodeURIComponent(ownerId)}`)
  return res.events || []
}

export async function createWorkshop(workshopData: Omit<Workshop, '_id' | 'type'>) {
  return api('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...workshopData, type: 'workshop' })
  });
}

export async function updateWorkshop(workshopId: string, workshopData: Partial<Omit<Workshop, '_id' | 'type'>>) {
  console.log('Making update request to URL:', `/api/events/${workshopId}`);
  try {
    const response = await api<Workshop>(`/api/events/${workshopId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workshopData)
    });
    return response;
  } catch (error: any) {
    console.error('API error details:', {
      status: error.status,
      message: error.message,
      response: error.body
    });
    throw error;
  }
}
