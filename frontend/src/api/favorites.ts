import { api } from './client';
import type { Event } from './events';

// Get all favorite events for the current user
export const getFavorites = async (): Promise<Event[]> => {
  // The backend returns the full event objects
  const response = await api<Event[]>('/api/favorites', { method: 'GET' });
  return response;
};

// Add an event to favorites
export const addFavorite = async (eventId: string): Promise<void> => {
  await api('/api/favorites', {
    method: 'POST',
    body: JSON.stringify({ eventId }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

// Remove an event from favorites
export const removeFavorite = async (eventId: string): Promise<void> => {
  await api(`/api/favorites/${eventId}`, { method: 'DELETE' });
};
