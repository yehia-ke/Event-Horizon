import { api } from './client';

// Define the shape of a Trip object for TypeScript
export interface Trip {
  _id?: string;
  eventName: string;
  location: string;
  price: number;
  description: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  capacity: number;
  eventType?: string;
}

// Define the shape of the response from the /events endpoint
interface EventsResponse {
  events: Trip[];
}

// api to for events
export const getEvents = () => api<EventsResponse>('/api/events');

// Create a new trip (eventType is set to 'trip' by default) api
export const createTrip = (tripData: Omit<Trip, '_id' | 'eventType'>) => 
  api<{ trip: Trip }>('/api/events/trips', { method: 'POST', body: JSON.stringify(tripData) });

// Update an existing trip by ID api
export const updateTrip = (id: string, tripData: Partial<Trip>) => 
  api<{ trip: Trip }>(`/api/events/trips/${id}`, { method: 'PUT', body: JSON.stringify(tripData) });
