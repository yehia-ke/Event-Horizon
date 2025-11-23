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
  totalAttendeeCount: number;  // Total registered (paid + unpaid)
  paidCount: number;            // How many actually paid
  revenue: number;              // Actual revenue from completed payments
  attendeeCount?: number;       // Deprecated, use totalAttendeeCount
}

export interface SalesReportSummary {
  totalEvents: number;
  totalRevenue: number;
  totalPaidAttendees?: number;        // People who actually paid
  totalRegisteredAttendees?: number;  // Total registrations (includes unpaid)
  totalAttendees?: number;            // Deprecated, use totalRegisteredAttendees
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
