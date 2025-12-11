// AWG API functions

export interface AWGRequest {
  _id: string;
  academicAdvisor: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    gucId?: string;
  };
  awgName: string;
  visionMission?: string;
  awgEmail: string;
  status: 'pending' | 'accepted' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAWGRequestPayload {
  awgName: string;
  visionMission?: string;
  awgEmail: string;
  password: string;
}

export interface UpdateAWGRequestStatusPayload {
  status: 'accepted' | 'rejected';
  rejectionReason?: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Professor: Create AWG registration request
export async function createAWGRequest(payload: CreateAWGRequestPayload): Promise<{ message: string; request: AWGRequest }> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/awg/request`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create AWG request');
  }

  return response.json();
}

// Professor: Get their AWG requests
export async function getMyAWGRequests(): Promise<{ requests: AWGRequest[] }> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/awg/my-requests`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch AWG requests');
  }

  return response.json();
}

// Events Office: Get all AWG requests
export async function getAllAWGRequests(status?: 'pending' | 'accepted' | 'rejected'): Promise<{ requests: AWGRequest[] }> {
  const token = localStorage.getItem('token');
  const url = new URL(`${API_URL}/awg/requests`);
  if (status) {
    url.searchParams.append('status', status);
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch AWG requests');
  }

  return response.json();
}

// Events Office: Get specific AWG request
export async function getAWGRequestById(id: string): Promise<{ request: AWGRequest }> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/awg/request/${id}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch AWG request');
  }

  return response.json();
}

// Events Office: Update AWG request status (accept/reject)
export async function updateAWGRequestStatus(
  id: string,
  payload: UpdateAWGRequestStatusPayload
): Promise<{ message: string; request: AWGRequest }> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/awg/request/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update AWG request status');
  }

  return response.json();
}

// Professor: Delete their pending AWG request
export async function deleteAWGRequest(id: string): Promise<{ message: string }> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/awg/request/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to delete AWG request');
  }

  return response.json();
}
