import { api } from './client';

export interface EventComplaint {
  _id: string;
  event: {
    _id: string;
    eventName: string;
    eventType: string;
    startTime: Date;
    location?: string;
  };
  user: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    role: string;
  };
  complaintText: string;
  category: 'logistics' | 'content' | 'behavior' | 'safety' | 'accessibility' | 'other';
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  priority: 'low' | 'medium' | 'high';
  resolution?: {
    text: string;
    resolvedBy: {
      _id: string;
      firstName?: string;
      lastName?: string;
      email: string;
    };
    resolvedAt: Date;
  };
  eventName: string;
  eventType: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitComplaintRequest {
  complaintText: string;
  category?: 'logistics' | 'content' | 'behavior' | 'safety' | 'accessibility' | 'other';
}

export interface UpdateComplaintRequest {
  status?: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  priority?: 'low' | 'medium' | 'high';
  resolutionText?: string;
}

/**
 * Submit a complaint about an event
 */
export async function submitEventComplaint(eventId: string, data: SubmitComplaintRequest) {
  return api<{ message: string; complaint: EventComplaint }>(
    `/api/events/${eventId}/complaints`,
    {
      method: 'POST',
      body: JSON.stringify(data)
    }
  );
}

/**
 * Get all complaints (Events Office only)
 */
export async function getAllComplaints(filters?: { 
  status?: string; 
  eventId?: string;
  priority?: string;
}) {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.eventId) params.append('eventId', filters.eventId);
  if (filters?.priority) params.append('priority', filters.priority);
  
  const query = params.toString() ? `?${params.toString()}` : '';
  return api<{ complaints: EventComplaint[]; total: number }>(
    `/api/complaints${query}`
  );
}

/**
 * Get single complaint details
 */
export async function getComplaintById(complaintId: string) {
  return api<{ complaint: EventComplaint }>(
    `/api/complaints/${complaintId}`
  );
}

/**
 * Update complaint status/priority/resolution (Events Office only)
 */
export async function updateComplaintStatus(
  complaintId: string, 
  data: UpdateComplaintRequest
) {
  return api<{ message: string; complaint: EventComplaint }>(
    `/api/complaints/${complaintId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data)
    }
  );
}

/**
 * Get user's own complaints
 */
export async function getMyComplaints() {
  return api<{ complaints: EventComplaint[]; total: number }>(
    '/api/my-complaints'
  );
}

/**
 * Delete a complaint
 */
export async function deleteComplaint(complaintId: string) {
  return api<{ message: string }>(
    `/api/complaints/${complaintId}`,
    {
      method: 'DELETE'
    }
  );
}
