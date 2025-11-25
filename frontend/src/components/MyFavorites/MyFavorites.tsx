import { useState, useEffect } from 'react';
import { useTheme } from '@mui/material/styles';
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

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  if (loading) {
    return (
      <div className="mt-8 rounded-3xl p-6 relative overflow-hidden" style={{
        backdropFilter: 'blur(16px)',
        background: isDark ? 'rgba(30, 20, 50, 0.4)' : 'rgba(255, 255, 255, 0.4)',
        border: `1px solid ${isDark ? 'rgba(167, 139, 250, 0.2)' : 'rgba(167, 139, 250, 0.3)'}`,
        boxShadow: isDark ? '0 8px 32px rgba(0, 0, 0, 0.4)' : '0 8px 32px rgba(0, 0, 0, 0.1)',
      }}>
        <div className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none" style={{
          background: `radial-gradient(circle at 80% 20%, rgba(167, 139, 250, ${isDark ? '0.08' : '0.06'}), transparent 50%)`,
        }} />
        <h2 className="text-2xl font-bold mb-6 pb-3 relative z-10" style={{
          color: isDark ? '#c4b5fd' : '#7c3aed',
          borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
          textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
        }}>My Favorites</h2>
        <p className="text-center p-8 rounded-xl border border-dashed relative z-10" style={{
          color: isDark ? '#9ca3af' : '#6b7280',
          backdropFilter: 'blur(10px)',
          background: 'rgba(167, 139, 250, 0.03)',
          borderColor: 'rgba(167, 139, 250, 0.2)',
        }}>Loading your favorite events...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 rounded-3xl p-6 relative overflow-hidden" style={{
        backdropFilter: 'blur(16px)',
        background: isDark ? 'rgba(30, 20, 50, 0.4)' : 'rgba(255, 255, 255, 0.4)',
        border: `1px solid ${isDark ? 'rgba(167, 139, 250, 0.2)' : 'rgba(167, 139, 250, 0.3)'}`,
        boxShadow: isDark ? '0 8px 32px rgba(0, 0, 0, 0.4)' : '0 8px 32px rgba(0, 0, 0, 0.1)',
      }}>
        <div className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none" style={{
          background: `radial-gradient(circle at 80% 20%, rgba(167, 139, 250, ${isDark ? '0.08' : '0.06'}), transparent 50%)`,
        }} />
        <h2 className="text-2xl font-bold mb-6 pb-3 relative z-10" style={{
          color: isDark ? '#c4b5fd' : '#7c3aed',
          borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
          textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
        }}>My Favorites</h2>
        <p className="text-center p-8 rounded-xl border border-dashed relative z-10" style={{
          color: isDark ? '#fca5a5' : '#dc2626',
          backdropFilter: 'blur(10px)',
          background: 'rgba(239, 68, 68, 0.1)',
          borderColor: 'rgba(239, 68, 68, 0.3)',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)',
        }}>{error}</p>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-3xl p-6 relative overflow-hidden" style={{
      backdropFilter: 'blur(16px)',
      background: isDark ? 'rgba(30, 20, 50, 0.4)' : 'rgba(255, 255, 255, 0.4)',
      border: `1px solid ${isDark ? 'rgba(167, 139, 250, 0.2)' : 'rgba(167, 139, 250, 0.3)'}`,
      boxShadow: isDark ? '0 8px 32px rgba(0, 0, 0, 0.4)' : '0 8px 32px rgba(0, 0, 0, 0.1)',
    }}>
      <div className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none" style={{
        background: `radial-gradient(circle at 80% 20%, rgba(167, 139, 250, ${isDark ? '0.08' : '0.06'}), transparent 50%)`,
      }} />
      <div className="flex items-center justify-between mb-6 pb-3 relative z-10" style={{
        borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
      }}>
        <h2 className="text-2xl font-bold" style={{
          color: isDark ? '#c4b5fd' : '#7c3aed',
          textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
        }}>My Favorites</h2>
        <span className="px-3 py-1.5 text-sm rounded-full border transition-all" style={{
          color: isDark ? '#c4b5fd' : '#7c3aed',
          backdropFilter: 'blur(10px)',
          background: 'rgba(167, 139, 250, 0.1)',
          borderColor: 'rgba(167, 139, 250, 0.3)',
          boxShadow: '0 0 15px rgba(167, 139, 250, 0.2)',
        }}>{favorites.length} saved</span>
      </div>
      {favorites.length === 0 ? (
        <p className="text-center p-8 rounded-xl border border-dashed relative z-10" style={{
          color: isDark ? '#9ca3af' : '#6b7280',
          backdropFilter: 'blur(10px)',
          background: 'rgba(167, 139, 250, 0.03)',
          borderColor: 'rgba(167, 139, 250, 0.2)',
        }}>You haven't added any events to your favorites yet. Click the heart icon on an event to save it here!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          {favorites.map((event) => (
            <EventCard key={event._id} event={event} onFavoriteToggle={handleFavoriteToggle} />
          ))}
        </div>
      )}
    </div>
  );
}
