import { useState, useEffect } from 'react';
import { useTheme } from '@mui/material/styles';
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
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
        // Normalize response: backend may return Event[] or { favorites: Event[] }
        const normalizeResponse = (r: unknown): Event[] => {
          if (Array.isArray(r)) return r as Event[]
          const obj = r as { favorites?: Event[] } | null
          if (obj && Array.isArray(obj.favorites)) return obj.favorites
          return []
        }
        setFavorites(normalizeResponse(response));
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
        const normalizeResponse = (r: unknown): Event[] => {
          if (Array.isArray(r)) return r as Event[]
          const obj = r as { favorites?: Event[] } | null
          if (obj && Array.isArray(obj.favorites)) return obj.favorites
          return []
        }
        setFavorites(normalizeResponse(response));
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
      <Card
        sx={{
          mt: 3,
          borderRadius: 3,
          p: 2,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(16px)',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.6)' : 'rgba(255,255,255,0.6)',
          border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
          boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
          // overlay removed - user requested no gradient overlay on this card
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <h2 className="text-2xl font-bold mb-6 pb-3" style={{
            color: isDark ? '#c4b5fd' : '#7c3aed',
            borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
            textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
          }}>My Favorites</h2>
          <p className="text-center p-8 rounded-xl border border-dashed" style={{
            color: isDark ? '#9ca3af' : '#6b7280',
            backdropFilter: 'blur(10px)',
            background: 'rgba(167, 139, 250, 0.03)',
            borderColor: 'rgba(167, 139, 250, 0.2)',
          }}>Loading your favorite events...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card
        sx={{
          mt: 3,
          borderRadius: 3,
          p: 2,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(16px)',
          background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.35)' : 'rgba(255,255,255,0.35)',
          border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
          boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
          // overlay removed - user requested no gradient overlay on this card
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <h2 className="text-2xl font-bold mb-6 pb-3" style={{
            color: isDark ? '#c4b5fd' : '#7c3aed',
            borderBottom: `1px solid ${isDark ? '#271e37' : 'rgba(167, 139, 250, 0.2)'}`,
            textShadow: isDark ? '0 2px 10px rgba(167, 139, 250, 0.3)' : 'none',
          }}>My Favorites</h2>
          <p className="text-center p-8 rounded-xl border border-dashed" style={{
            color: isDark ? '#fca5a5' : '#dc2626',
            backdropFilter: 'blur(10px)',
            background: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)',
          }}>{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      sx={{
        mt: 3,
        borderRadius: 3,
        p: 2,
        position: 'relative',
        overflow: 'hidden',
        backdropFilter: 'blur(16px)',
        background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.6)' : 'rgba(255,255,255,0.6)',
        border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.2)' : 'rgba(167,139,250,0.3)'}`,
        boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
          // overlay removed - user requested no gradient overlay on this card
      }}
    >
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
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
      {(!Array.isArray(favorites) || favorites.length === 0) ? (
        <p className="text-center p-8 rounded-xl border border-dashed relative z-10" style={{
          color: isDark ? '#9ca3af' : '#6b7280',
          backdropFilter: 'blur(10px)',
          background: 'rgba(167, 139, 250, 0.03)',
          borderColor: 'rgba(167, 139, 250, 0.2)',
        }}>You haven't added any events to your favorites yet. Click the heart icon on an event to save it here!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.isArray(favorites) && favorites.map((event) => (
            <EventCard key={event._id} event={event} onFavoriteToggle={handleFavoriteToggle} />
          ))}
        </div>
      )}
      </CardContent>
    </Card>
  );
}
