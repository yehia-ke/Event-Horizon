import { useState, useEffect } from 'react';
import { getFavorites } from '../../api/favorites';
import type { Event } from '../../api/events';
import EventCard from '../EventCard/EventCard';

export default function MyFavorites() {
  const [favorites, setFavorites] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        setLoading(true);
        const response = await getFavorites();
        // API returns an object with a `favorites` array; fall back to array if API changes
        const list = Array.isArray((response as any)?.favorites)
          ? (response as any).favorites
          : Array.isArray(response as any)
          ? (response as any)
          : [];
        setFavorites(list as Event[]);
        setError(null);
      } catch (err) {
        setError('Failed to load your favorite events. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, []);

  const handleFavoriteToggle = () => {
    // Refetch favorites when a favorite is toggled
    const fetchFavorites = async () => {
      try {
        const response = await getFavorites();
        const list = Array.isArray((response as any)?.favorites)
          ? (response as any).favorites
          : Array.isArray(response as any)
          ? (response as any)
          : [];
        setFavorites(list as Event[]);
      } catch (err) {
        console.error('Failed to refetch favorites', err);
      }
    };
    fetchFavorites();
  };

  if (loading) {
    return (
      <div className="mt-8 bg-[#110e1f] border border-[#271e37] rounded-xl p-6 shadow-2xl">
        <h2 className="text-2xl font-bold text-[#c4b5fd] mb-6 pb-3 border-b border-[#271e37]">My Favorites</h2>
        <p className="text-center text-gray-400 p-8 bg-[#1a1629] rounded-lg border border-dashed border-[#271e37]">Loading your favorite events...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 bg-[#110e1f] border border-[#271e37] rounded-xl p-6 shadow-2xl">
        <h2 className="text-2xl font-bold text-[#c4b5fd] mb-6 pb-3 border-b border-[#271e37]">My Favorites</h2>
        <p className="text-center text-red-300 p-8 bg-red-500/10 rounded-lg border border-dashed border-red-500/20">{error}</p>
      </div>
    );
  }

  return (
    <div className="mt-8 bg-[#110e1f] border border-[#271e37] rounded-xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#271e37]">
        <h2 className="text-2xl font-bold text-[#c4b5fd]">My Favorites</h2>
        <span className="px-3 py-1 text-sm rounded-full bg-[#271e37] text-[#c4b5fd] border border-[#3b2a5e]">{favorites.length} saved</span>
      </div>
      {favorites.length === 0 ? (
        <p className="text-center text-gray-400 p-8 bg-[#1a1629] rounded-lg border border-dashed border-[#271e37]">You haven't added any events to your favorites yet. Click the heart icon on an event to save it here!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {favorites.map((event) => (
            <EventCard key={event._id} event={event} onFavoriteToggle={handleFavoriteToggle} />
          ))}
        </div>
      )}
    </div>
  );
}
