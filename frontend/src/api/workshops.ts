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
  professorParticipants?: string[];
  status?: 'pending' | 'approved' | 'rejected' | 'published';
  editRequested?: boolean;
}

export async function getWorkshopsByProfessor(professorId: string) {
  const res = await api<{ workshops: Workshop[] }>(`/api/users/professors/${encodeURIComponent(professorId)}/workshops`)
  return res.workshops || []
}

export async function createWorkshop(workshopData: Omit<Workshop, '_id' | 'type'>) {
  return api('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...workshopData, type: 'workshop' })
  });
}

export async function updateWorkshop(workshopId: string, workshopData: Partial<Omit<Workshop, '_id' | 'type'>>) {
  console.log('Making update request to URL:', `/api/events/workshops/${workshopId}`);
  try {
    const response = await api<Workshop>(`/api/events/workshops/${workshopId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workshopData)
    });
    return response;
  } catch (error: unknown) {
    const err = error as { status?: number; message?: string; body?: unknown }
    console.error('API error details:', {
      status: err.status,
      message: err.message,
      response: err.body
    });
    throw error;
  }
}
