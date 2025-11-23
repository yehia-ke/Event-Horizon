import { api } from './client';

export interface SalesReportEvent {
  eventId: string;
  eventName: string;
  eventType: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  attendeeCount: number;
  revenue: number;
}

export interface SalesReportSummary {
  totalEvents: number;
  totalRevenue: number;
  totalAttendees: number;
  averageRevenuePerEvent: number;
}

export interface SalesReportResponse {
  success: boolean;
  summary: SalesReportSummary;
  events: SalesReportEvent[];
}

export interface SalesReportFilters {
  eventType?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'asc' | 'desc';
}

export async function getSalesReport(filters?: SalesReportFilters): Promise<SalesReportResponse> {
  const params = new URLSearchParams();
  
  if (filters?.eventType && filters.eventType !== 'all') {
    params.append('eventType', filters.eventType);
  }
  if (filters?.startDate) {
    params.append('startDate', filters.startDate);
  }
  if (filters?.endDate) {
    params.append('endDate', filters.endDate);
  }
  if (filters?.sortBy) {
    params.append('sortBy', filters.sortBy);
  }

  const queryString = params.toString();
  const url = queryString ? `/api/sales/report?${queryString}` : '/api/sales/report';
  
  return api<SalesReportResponse>(url, { method: 'GET' });
}
