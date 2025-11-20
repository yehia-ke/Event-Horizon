import { api } from './client'

export async function getAllVendorRequests() {
  return api('/api/vendor-applications', { method: 'GET' })
}

export async function getVendorRequestsByEvent(eventId: string) {
  return api(`/api/vendor-applications/event/${eventId}`, { method: 'GET' })
}

export async function approveVendorRequest(requestId: string, responseMessage?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = { method: 'POST' }
  if (responseMessage) {
    options.body = { responseMessage }
  }
  return api(`/api/vendor-applications/${requestId}/approve`, options)
}

export async function rejectVendorRequest(requestId: string, responseMessage?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = { method: 'POST' }
  if (responseMessage) {
    options.body = { responseMessage }
  }
  return api(`/api/vendor-applications/${requestId}/reject`, options)
}

export async function updateVendorRequestStatus(
  requestId: string, 
  status: 'pending' | 'accepted' | 'rejected', 
  responseMessage?: string
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = { 
    method: 'PUT',
    body: { status, responseMessage }
  }
  return api(`/api/vendor-applications/${requestId}/status`, options)
}

export async function getMyVendorApplications() {
  return api('/api/vendors/applications', { method: 'GET' })
}