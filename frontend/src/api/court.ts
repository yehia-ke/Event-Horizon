import { api } from './client';

export interface CourtType {
  _id: string;
  courtType: string;
  availableSlots: string[];
  // Add other fields as needed
}

export interface CourtResponse {
  courts: CourtType[];
}

export interface SingleCourtResponse {
  court: CourtType;
}

// Service for interacting with the backend court API
class CourtService {
  // Get all courts from backend
  async getAllCourts() {
    try {
      // GET /courts
      const response = await api<CourtResponse>('/api/courts');
      return response.courts;
    } catch (error) {
      console.error("Failed to get courts:", error);
      throw error;
    }
  }

  // Get one specific court
  async getCourtById(id: string) {
    try {
      // GET /courts/:id
      const response = await api<SingleCourtResponse>(`/api/courts/${id}`);
      return response.court;
    } catch (error) {
      console.error("Failed to get court:", error);
      throw error;
    }
  }

  // Get available courts by courtType, date, and optional time
  async getAvailableCourts(params: { courtType?: string; date: string; time?: string }) {
    try {
      // Build query string only with defined values
      const entries: [string, string][] = [];
      if (params.courtType && params.courtType.trim()) entries.push(['courtType', params.courtType.trim()]);
      if (params.date) entries.push(['date', params.date]);
      if (params.time && params.time.trim()) entries.push(['time', params.time.trim()]);
      const query = new URLSearchParams(entries).toString();
      const response = await api<CourtResponse>(`/api/courts/available?${query}`);
      return response.courts;
    } catch (error) {
      console.error("Failed to get available courts:", error);
      throw error;
    }
  }

  async reserveCourt(params: { courtId: string; slot: string }) {
    try {
      const response = await api<{ message: string; reservation: any; court: { _id: string; availableSlots: string[] } }>(`/api/courts/reserve`, {
        method: 'POST',
        body: JSON.stringify(params)
      });
      return response;
    } catch (error) {
      console.error('Failed to reserve court:', error);
      throw error;
    }
  }

  async getReservations(date: string) {
    try {
      const response = await api<{ reservations: any[] }>(`/api/courts/reservations?date=${date}`);
      return response.reservations;
    } catch (error) {
      console.error('Failed to get court reservations:', error);
      throw error;
    }
  }

  async cancelReservation(params: { reservationId?: string; courtId?: string; slot?: string }) {
    try {
      const response = await api<{ message: string; court?: { _id: string; availableSlots: string[] } }>(`/api/courts/reserve`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      return response;
    } catch (error) {
      console.error('Failed to cancel reservation:', error);
      throw error;
    }
  }
}

export default new CourtService();