import { api } from './client';

export interface LoyaltyProgramData {
  discountRate: number;
  promoCode: string;
  termsAndConditions: string;
  brandLogo?: string;
  brandDescription?: string;
  contactEmail: string;
  contactPhone?: string;
  website?: string;
  category?: string;
}

export interface LoyaltyProgram extends LoyaltyProgramData {
  _id: string;
  vendorId: string;
  companyName: string;
  status: 'pending' | 'active' | 'rejected' | 'cancelled';
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Apply to GUC Loyalty Program
export async function applyToLoyaltyProgram(data: LoyaltyProgramData) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api('/api/loyalty-program/apply', {
    method: 'POST',
    body: data
  } as any);
}

// Get vendor's loyalty program
export async function getMyLoyaltyProgram() {
  return api('/api/loyalty-program/my-program', {
    method: 'GET'
  });
}

// Update loyalty program
export async function updateLoyaltyProgram(data: Partial<LoyaltyProgramData>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api('/api/loyalty-program/update', {
    method: 'PUT',
    body: data
  } as any);
}

// Cancel loyalty program
export async function cancelLoyaltyProgram() {
  return api('/api/loyalty-program/cancel', {
    method: 'DELETE'
  });
}

// Get all active loyalty programs (public)
export async function getAllActiveLoyaltyPrograms(category?: string, search?: string) {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (search) params.append('search', search);
  
  const queryString = params.toString();
  const url = `/api/loyalty-program/active${queryString ? `?${queryString}` : ''}`;
  
  return api(url, {
    method: 'GET'
  });
}

// Get all pending loyalty programs (admin/events office only)
export async function getPendingLoyaltyPrograms() {
  return api('/api/loyalty-program/pending', {
    method: 'GET'
  });
}

// Approve loyalty program (admin/events office only)
export async function approveLoyaltyProgram(id: string) {
  return api(`/api/loyalty-program/${id}/approve`, {
    method: 'POST'
  });
}

// Reject loyalty program (admin/events office only)
export async function rejectLoyaltyProgram(id: string, reason: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api(`/api/loyalty-program/${id}/reject`, {
    method: 'POST',
    body: { reason }
  } as any);
}
