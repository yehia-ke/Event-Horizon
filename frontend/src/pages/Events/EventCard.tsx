import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Chip from '@mui/material/Chip';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import EditIcon from '@mui/icons-material/Edit';
import ArchiveIcon from '@mui/icons-material/Archive';
import DeleteIcon from '@mui/icons-material/Delete';
import GroupsIcon from '@mui/icons-material/Groups';
import IconButton from '@mui/material/IconButton';
import type { Event } from '../../api/events';

// Event type images
const eventImages = {
  workshop: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=80',
  trip: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
  bazaar: 'https://images.unsplash.com/photo-1515169273894-7e876dcf13da?auto=format&fit=crop&w=1200&q=80',
  seminar: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=1200&q=80',
  studySession: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1200&q=80',
  sport: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
  social: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80',
};

interface EventCardProps {
  event: Event;
  avgRating?: number | null;
  ratingCount?: number;
  onClick?: () => void;
  isFavorited?: boolean;
  onToggleFavorite?: (e: React.MouseEvent) => void;
  canEdit?: boolean;
  onEdit?: (e: React.MouseEvent) => void;
  showStatusBadge?: boolean;
  canArchive?: boolean;
  onArchive?: (e: React.MouseEvent) => void;
  canDelete?: boolean;
  onDelete?: (e: React.MouseEvent) => void;
  onViewAWGProfile?: (e: React.MouseEvent) => void;
}

export default function EventCard({ event, avgRating, ratingCount = 0, onClick, isFavorited = false, onToggleFavorite, canEdit = false, onEdit, showStatusBadge = false, canArchive = false, onArchive, canDelete = false, onDelete, onViewAWGProfile }: EventCardProps) {

  const getEventImage = (eventType: string): string => {
    const normalizedType = eventType.toLowerCase().replace(/\s+/g, '');
    return eventImages[normalizedType as keyof typeof eventImages] || eventImages.conference;
  };

  const formatDateRange = (startTime?: string | Date, endTime?: string | Date): string => {
    if (!startTime) return 'Date TBA';
    const start = new Date(startTime);
    if (!endTime) {
      return start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    const end = new Date(endTime);
    const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
    const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
    const startDay = start.getDate();
    const endDay = end.getDate();
    if (start.toDateString() === end.toDateString()) {
      return `${startMonth} ${startDay}`;
    }
    if (startMonth === endMonth) {
      return `${startMonth} ${startDay}-${endDay}`;
    }
    return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
  };

  const truncate = (text: string | undefined, maxLength: number): string => {
    if (!text) return '';
    return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    }
  };

  const mediaImage = getEventImage(event.eventType);

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 3,
        border: (theme) => `1px solid ${theme.palette.divider}`,
        transition: 'all 120ms ease-in-out',
        '&:hover': {
          boxShadow: (theme) =>
            theme.palette.mode === 'light'
              ? '0 4px 12px rgba(0,0,0,0.08)'
              : '0 4px 12px rgba(255,255,255,0.08)',
          transform: 'translateY(-2px)',
          borderColor: (theme) =>
            theme.palette.mode === 'light'
              ? alpha(theme.palette.primary.main, 0.4)
              : alpha(theme.palette.primary.light, 0.4),
          bgcolor: (theme) =>
            theme.palette.mode === 'light'
              ? alpha(theme.palette.primary.main, 0.18)
              : alpha(theme.palette.primary.main, 0.32),
        },
        '&:focus-within': {
          borderColor: (theme) => theme.palette.primary.main,
          boxShadow: (theme) => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.24)}`,
        },
      }}
    >
      <CardActionArea
        onClick={handleCardClick}
        sx={{
          alignItems: 'stretch',
          borderRadius: 3,
          outline: 'none',
          transition: 'background-color 120ms ease',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          '&:hover': {
            backgroundColor: 'transparent',
          },
          '& .MuiCardActionArea-focusHighlight': {
            opacity: 0,
          },
          '&.Mui-focusVisible': {
            boxShadow: (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.4)}`,
            borderRadius: 3,
          },
        }}
      >
        <CardMedia
          component="div"
          sx={{
            height: 170,
            position: 'relative',
            overflow: 'hidden',
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
            backgroundImage: `url(${mediaImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {canEdit && onEdit && (
            <IconButton
              onClick={onEdit}
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                padding: 0,
                bgcolor: (theme) => alpha(theme.palette.background.paper, 0.9),
                '&:hover': {
                  transform: 'scale(1.15)',
                  bgcolor: (theme) => theme.palette.background.paper,
                },
                transition: 'transform 0.2s ease',
              }}
              size="small"
              disableRipple
              disableFocusRipple
              disableTouchRipple
            >
              <EditIcon sx={{ color: 'primary.main', fontSize: 20 }} />
            </IconButton>
          )}
          {canArchive && onArchive && (
            <IconButton
              onClick={onArchive}
              sx={{
                position: 'absolute',
                top: 8,
                left: canEdit ? 44 : 8,
                padding: 0,
                bgcolor: (theme) => alpha(theme.palette.background.paper, 0.9),
                '&:hover': {
                  transform: 'scale(1.15)',
                  bgcolor: (theme) => theme.palette.background.paper,
                },
                transition: 'transform 0.2s ease',
              }}
              size="small"
              disableRipple
              disableFocusRipple
              disableTouchRipple
            >
              <ArchiveIcon sx={{ color: 'warning.main', fontSize: 20 }} />
            </IconButton>
          )}
          {canDelete && onDelete && (
            <IconButton
              onClick={onDelete}
              sx={{
                position: 'absolute',
                top: 8,
                left: canEdit && canArchive ? 80 : canEdit || canArchive ? 44 : 8,
                padding: 0,
                bgcolor: (theme) => alpha(theme.palette.background.paper, 0.9),
                '&:hover': {
                  transform: 'scale(1.15)',
                  bgcolor: (theme) => theme.palette.background.paper,
                },
                transition: 'transform 0.2s ease',
              }}
              size="small"
              disableRipple
              disableFocusRipple
              disableTouchRipple
            >
              <DeleteIcon sx={{ color: 'error.main', fontSize: 20 }} />
            </IconButton>
          )}
          {onToggleFavorite && (
            <IconButton
              onClick={onToggleFavorite}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                padding: 0,
                bgcolor: 'transparent',
                '&:hover': {
                  transform: 'scale(1.15)',
                  bgcolor: 'transparent',
                },
                transition: 'transform 0.2s ease',
              }}
              disableRipple
              disableFocusRipple
              disableTouchRipple
            >
              {isFavorited ? (
                <FavoriteIcon sx={{ color: '#EF4444', fontSize: 28, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }} />
              ) : (
                <FavoriteBorderIcon sx={{ color: 'white', fontSize: 28, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }} />
              )}
            </IconButton>
          )}
        </CardMedia>
        <CardContent
          sx={{
            flexGrow: 1,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
            p: 2.5,
          }}
        >
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Chip
              label={event.eventType.toUpperCase()}
              size="small"
              sx={{
                fontWeight: 600,
                letterSpacing: 0.5,
                bgcolor: (theme) =>
                  theme.palette.mode === 'light'
                    ? alpha(theme.palette.primary.main, 0.12)
                    : alpha(theme.palette.primary.light, 0.35),
                color: (theme) =>
                  theme.palette.mode === 'light'
                    ? theme.palette.primary.main
                    : theme.palette.primary.contrastText,
                border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
              }}
            />
            {showStatusBadge && 'status' in event && (
              <Chip
                label={
                  (event as any).editRequested
                    ? 'Requested Edits'
                    : (event as any).status === 'approved'
                    ? 'Approved'
                    : (event as any).status === 'rejected'
                    ? 'Rejected'
                    : (event as any).status === 'published'
                    ? 'Published'
                    : 'Pending'
                }
                size="small"
                sx={{
                  fontWeight: 600,
                  bgcolor: (theme) =>
                    (event as any).status === 'rejected'
                      ? alpha(theme.palette.error.main, 0.12)
                      : (event as any).editRequested
                      ? alpha(theme.palette.warning.main, 0.12)
                      : (event as any).status === 'published' || (event as any).status === 'approved'
                      ? alpha(theme.palette.success.main, 0.12)
                      : alpha(theme.palette.info.main, 0.12),
                  color: (theme) =>
                    (event as any).status === 'rejected'
                      ? theme.palette.error.main
                      : (event as any).editRequested
                      ? theme.palette.warning.main
                      : (event as any).status === 'published' || (event as any).status === 'approved'
                      ? theme.palette.success.main
                      : theme.palette.info.main,
                  border: (theme) =>
                    (event as any).status === 'rejected'
                      ? `1px solid ${alpha(theme.palette.error.main, 0.25)}`
                      : (event as any).editRequested
                      ? `1px solid ${alpha(theme.palette.warning.main, 0.25)}`
                      : (event as any).status === 'published' || (event as any).status === 'approved'
                      ? `1px solid ${alpha(theme.palette.success.main, 0.25)}`
                      : `1px solid ${alpha(theme.palette.info.main, 0.25)}`,
                }}
              />
            )}
          </Stack>
          <Typography
            variant="h6"
            sx={{ fontWeight: 600 }}
            noWrap
            title={event.eventName}
          >
            {event.eventName}
          </Typography>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minHeight: 28 }}>
            {avgRating ? (
              <>
                <Rating value={avgRating} readOnly size="small" precision={0.1} />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {avgRating.toFixed(1)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ({ratingCount})
                </Typography>
              </>
            ) : (
              <Typography variant="caption" color="text.secondary">
                No Ratings
              </Typography>
            )}
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <PlaceRoundedIcon fontSize="small" color="action" />
            <Typography variant="body2" color="text.secondary" noWrap title={event.location}>
              {event.location || 'Venue TBA'}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <CalendarMonthRoundedIcon fontSize="small" color="action" />
            <Typography variant="body2" color="text.secondary">
              {formatDateRange(event.startTime, event.endTime)}
            </Typography>
          </Stack>
          <Typography
            variant="body2"
            sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
            color="text.secondary"
          >
            {truncate(event.description, 140)}
          </Typography>
          {event.eventType === 'awg_event' && onViewAWGProfile && (
            <Button
              onClick={onViewAWGProfile}
              variant="contained"
              size="small"
              startIcon={<GroupsIcon />}
              sx={{
                mt: 1.5,
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.875rem',
                py: 1,
                px: 2.5,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                '& .MuiButton-startIcon': {
                  marginRight: '8px',
                  marginLeft: 0
                },
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)',
                  transform: 'translateY(-2px)',
                }
              }}
            >
              Check out {(event as any).awgName || 'Club'}
            </Button>
          )}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
