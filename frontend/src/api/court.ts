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
  async getAvailableCourts(params: { courtType: string; date: string; time?: string }) {
    try {
      // Build query string for GET request
      const query = new URLSearchParams(params as Record<string, string>).toString();
      const response = await api<CourtResponse>(`/api/courts/available?${query}`);
      return response.courts;
    } catch (error) {
      console.error("Failed to get available courts:", error);
      throw error;
    }
  }
}

export default new CourtService();