import { useCallback, useEffect, useMemo, useState } from "react";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid2";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Fade from "@mui/material/Fade";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import SportsTennisIcon from "@mui/icons-material/SportsTennis";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PeopleIcon from "@mui/icons-material/People";
import CourtCalendar from "./CourtCalendar";
import DashboardLayout from "../Student/components/DashboardLayout";
import { isoDateLocal } from "../../utils/date";
import CourtService from "../../api/court";
import type { CourtType } from "../../api/court";

type CourtSlot = string | { startTime?: string | null; time?: string | null };
type SlotDetail = { courtId: string; slot: string; type: string };
type ActiveReservation = { courtId: string; slot: string; type: string };
type ReservationFeedback = { courtType: string; type: "success" | "error"; message: string };

const lightPalette = {
  background: "#ffffff",
  surface: "#f7f9fc",
  surfaceAlt: "#eff4fb",
  card: "#ffffff",
  cardMuted: "#f1f5f9",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  heading: "#0f172a",
  subheading: "#1e293b",
  body: "#334155",
  muted: "#64748b",
  icon: "#1d4ed8",
  accent: "#2563eb",
  accentSoft: "#3b82f6",
  success: "#16a34a",
  warning: "#d97706",
  danger: "#dc2626",
  shadowXs: "0 1px 3px rgba(15,23,42,0.06)",
  shadowSm: "0 2px 8px rgba(15,23,42,0.08)",
  shadowMd: "0 12px 32px rgba(15,23,42,0.12)",
  shadowLg: "0 18px 48px rgba(15,23,42,0.18)"
};

function getCourtTypeEmoji(type: string): string {
  const t = (type || "").toLowerCase();
  switch (t) {
    case "tennis": return "🎾";
    case "basketball": return "🏀";
    case "volleyball": return "🏐";
    case "badminton": return "🏸";
    case "table_tennis":
    case "table-tennis":
    case "pingpong":
    case "ping_pong": return "🏓";
    case "squash": return "🥅";
    case "football":
    case "soccer": return "⚽";
    default: return "🏟️";
  }
}

function getCourtTypeColor(type: string): string {
  const t = (type || "").toLowerCase();
  switch (t) {
    case "tennis": return "#0ea5e9";
    case "basketball": return "#ea580c";
    case "volleyball": return "#2563eb";
    case "badminton": return "#a21caf";
    case "table_tennis":
    case "table-tennis":
    case "pingpong":
    case "ping_pong": return "#0ea5e9";
    case "squash": return "#b91c1c";
    case "football":
    case "soccer": return "#15803d";
    default: return "#4b5563";
  }
}

function formatCourtType(type: string): string {
  return type
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function resolveSlotValue(slot: CourtSlot): string | null {
  if (typeof slot === "string") return slot;
  return slot?.startTime || slot?.time || null;
}

function formatSlotLabel(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) return value;
  return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function CourtSchedule() {
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [reservingSlot, setReservingSlot] = useState<ActiveReservation | null>(null);
  const [reservationFeedback, setReservationFeedback] = useState<ReservationFeedback | null>(null);

  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const fontFamily = theme.typography?.fontFamily ?? "Inter, sans-serif";

  const fetchCourts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await CourtService.getAllCourts();
      setCourts(data || []);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to load courts");
      setCourts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourts();
  }, [fetchCourts]);

  const uniqueCourtTypes = useMemo(() => {
    const typeMap = new Map<string, CourtType>();
    courts.forEach(court => {
      const normalizedType = (court.courtType || "").toLowerCase();
      if (!typeMap.has(normalizedType)) {
        typeMap.set(normalizedType, court);
      }
    });
    return Array.from(typeMap.values());
  }, [courts]);

  const courtTypeKeys = useMemo(() => {
    const set = new Set<string>();
    courts.forEach(court => {
      if (court.courtType) {
        set.add((court.courtType || "").toLowerCase());
      }
    });
    return Array.from(set.values()).sort();
  }, [courts]);

  const groupedByType = useMemo(() => {
    if (!selectedDate) return [] as { type: string; count: number; earliest?: Date }[];
    const map = new Map<string, { type: string; count: number; earliest?: Date }>();

    courts.forEach(court => {
      const t = (court.courtType || "").toLowerCase();
      const slots = ((court.availableSlots ?? []) as CourtSlot[]);
      const daySlots = slots
        .map((slot) => {
          const slotValue = resolveSlotValue(slot);
          if (!slotValue) return null;
          const parsed = new Date(slotValue);
          return Number.isNaN(parsed.valueOf()) ? null : parsed;
        })
        .filter((dt): dt is Date => {
          if (!dt) return false;
          return isoDateLocal(dt) === selectedDate;
        });

      if (daySlots.length === 0) return;

      const existing = map.get(t) || { type: t, count: 0, earliest: undefined };
      existing.count += daySlots.length;

      const earliest = daySlots.sort((a, b) => a.getTime() - b.getTime())[0];
      if (!existing.earliest || (earliest && earliest < existing.earliest)) {
        existing.earliest = earliest;
      }

      map.set(t, existing);
    });

    return Array.from(map.values()).sort((a, b) => a.type.localeCompare(b.type));
  }, [courts, selectedDate]);

  const slotsByType = useMemo(() => {
    if (!selectedDate) return new Map<string, SlotDetail[]>();
    const map = new Map<string, SlotDetail[]>();
    courts.forEach(court => {
      const typeKey = (court.courtType || "").toLowerCase();
      const slots = (court.availableSlots ?? []) as CourtSlot[];
      slots.forEach(slot => {
        const slotValue = resolveSlotValue(slot);
        if (!slotValue) return;
        const parsed = new Date(slotValue);
        if (Number.isNaN(parsed.valueOf())) return;
        if (isoDateLocal(parsed) !== selectedDate) return;
        const list = map.get(typeKey) || [];
        list.push({ courtId: court._id, slot: slotValue, type: typeKey });
        map.set(typeKey, list);
      });
    });
    return map;
  }, [courts, selectedDate]);

  const activeSlots = useMemo(() => {
    if (!activeType) return [] as SlotDetail[];
    const slots = slotsByType.get(activeType) ?? [];
    return [...slots].sort((a, b) => new Date(a.slot).getTime() - new Date(b.slot).getTime());
  }, [activeType, slotsByType]);

  const selectedDayLabel = useMemo(() => {
    if (!selectedDate) return null;
    const displayDate = new Date(`${selectedDate}T00:00:00`);
    if (Number.isNaN(displayDate.valueOf())) return null;
    return displayDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  }, [selectedDate]);

  const handleOpenSlotDialog = (type: string) => {
    setReservationFeedback(null);
    setActiveType(type);
  };

  const handleCloseSlotDialog = () => {
    setActiveType(null);
    setReservationFeedback(null);
  };

  const handleReserveSlot = async (slotDetail: SlotDetail) => {
    setReservingSlot(slotDetail);
    setReservationFeedback(null);
    try {
      await CourtService.reserveCourt({ courtId: slotDetail.courtId, slot: slotDetail.slot });
      setReservationFeedback({
        courtType: slotDetail.type,
        type: "success",
        message: `Reserved slot at ${formatSlotLabel(slotDetail.slot)}`
      });
      await fetchCourts();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to reserve slot";
      setReservationFeedback({ courtType: slotDetail.type, type: "error", message });
    } finally {
      setReservingSlot(null);
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ bgcolor: isLight ? lightPalette.background : "background.default", minHeight: "100vh", py: 4 }}>
        <Container maxWidth="xl">
          <Card
            sx={{
              background: isLight
                ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                : "linear-gradient(135deg, rgba(76, 57, 124, 0.06) 0%, rgba(69, 72, 161, 0.06) 100%)",
              border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(107, 89, 170, 0.2)",
              borderRadius: 4,
              mb: 3,
              boxShadow: isLight ? lightPalette.shadowSm : "0 8px 32px rgba(67, 59, 130, 0.1)"
            }}
          >
            <CardContent sx={{ p: 4 }}>
              <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    background: isLight
                      ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)`
                      : "linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)",
                    boxShadow: isLight ? lightPalette.shadowSm : "0 4px 12px rgba(76, 74, 122, 0.3)"
                  }}
                >
                  <SportsTennisIcon sx={{ fontSize: 26, color: isLight ? lightPalette.icon : "#fff" }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ color: isLight ? lightPalette.heading : "#fff", fontWeight: 700, mb: 0.5 }}>
                    All Court Types
                  </Typography>
                  <Typography variant="body2" sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.6)" }}>
                    {uniqueCourtTypes.length} court type{uniqueCourtTypes.length !== 1 ? "s" : ""} available
                  </Typography>
                </Box>
              </Stack>

              {uniqueCourtTypes.length === 0 ? (
                <Box
                  sx={{
                    textAlign: "center",
                    py: 6,
                    background: isLight
                      ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)`
                      : "linear-gradient(135deg, rgba(20, 18, 45, 0.4) 0%, rgba(54, 44, 98, 0.2) 100%)",
                    borderRadius: 3,
                    border: isLight ? `1px dashed ${lightPalette.border}` : "1px dashed rgba(107, 89, 170, 0.3)"
                  }}
                >
                  <SportsTennisIcon sx={{ fontSize: 48, color: isLight ? lightPalette.muted : "rgba(255,255,255,0.3)", mb: 2 }} />
                  <Typography sx={{ color: isLight ? lightPalette.body : "rgba(255,255,255,0.7)", fontWeight: 500 }}>
                    No court types found.
                  </Typography>
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "grid",
                    gap: 2,
                    gridTemplateColumns: {
                      xs: "repeat(1, minmax(0, 1fr))",
                      sm: `repeat(${Math.min(uniqueCourtTypes.length, 2)}, minmax(0, 1fr))`,
                      md: `repeat(${Math.min(uniqueCourtTypes.length, 3)}, minmax(0, 1fr))`,
                      lg: `repeat(${uniqueCourtTypes.length}, minmax(0, 1fr))`
                    },
                    alignItems: "stretch",
                    justifyItems: "stretch"
                  }}
                >
                  {uniqueCourtTypes.map((court) => {
                    const normalizedType = (court.courtType || "").toLowerCase();
                    const hasSlotsForSelectedDate = Boolean(selectedDate && courts.some(c => {
                      if ((c.courtType || "").toLowerCase() !== normalizedType) return false;
                      const slots = ((c.availableSlots ?? []) as CourtSlot[]);
                      return slots.some((slot) => {
                        const slotValue = resolveSlotValue(slot);
                        if (!slotValue) return false;
                        const parsed = new Date(slotValue);
                        return !Number.isNaN(parsed.valueOf()) && isoDateLocal(parsed) === selectedDate;
                      });
                    }));

                    return (
                      <Box
                        key={normalizedType}
                        sx={{
                          position: "relative",
                          background: isLight
                            ? hasSlotsForSelectedDate
                              ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                              : `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.cardMuted} 100%)`
                            : hasSlotsForSelectedDate
                              ? `linear-gradient(135deg, ${getCourtTypeColor(normalizedType)}dd 0%, ${getCourtTypeColor(normalizedType)}aa 100%)`
                              : "linear-gradient(135deg, rgba(76, 74, 122, 0.2) 0%, rgba(90, 64, 114, 0.2) 100%)",
                          border: isLight
                            ? hasSlotsForSelectedDate
                              ? "1px solid rgba(37,99,235,0.35)"
                              : `1px solid ${lightPalette.border}`
                            : hasSlotsForSelectedDate
                              ? "2px solid rgba(139, 126, 184, 0.5)"
                              : "1px solid rgba(107, 89, 170, 0.3)",
                          borderRadius: 3,
                          p: 3,
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                          alignItems: "center",
                          textAlign: "center",
                          transition: "all 0.25s ease",
                          cursor: hasSlotsForSelectedDate ? "pointer" : "default",
                          boxShadow: isLight ? (hasSlotsForSelectedDate ? lightPalette.shadowMd : lightPalette.shadowSm) : "none",
                          '&:hover': {
                            boxShadow: isLight
                              ? lightPalette.shadowMd
                              : hasSlotsForSelectedDate
                                ? "0 8px 24px rgba(76, 74, 122, 0.3)"
                                : "none",
                            transform: "translateY(-2px)",
                            borderColor: isLight ? "#d1d5db" : hasSlotsForSelectedDate ? "rgba(139, 126, 184, 0.7)" : "rgba(107, 89, 170, 0.3)"
                          }
                        }}
                      >
                        {hasSlotsForSelectedDate && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: 8,
                              right: 8,
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              background: isLight
                                ? `linear-gradient(135deg, ${lightPalette.success} 0%, #22c55e 100%)`
                                : "linear-gradient(135deg, #15803d 0%, #166534 100%)",
                              boxShadow: isLight ? "0 0 8px rgba(34, 197, 94, 0.35)" : "0 0 8px rgba(21, 128, 61, 0.6)"
                            }}
                          />
                        )}
                        <Box sx={{ fontSize: "2rem", mb: 1 }}>{getCourtTypeEmoji(normalizedType)}</Box>
                        <Typography
                          sx={{
                            color: isLight ? (hasSlotsForSelectedDate ? lightPalette.heading : lightPalette.body) : hasSlotsForSelectedDate ? "#fff" : "rgba(255,255,255,0.6)",
                            fontWeight: hasSlotsForSelectedDate ? 700 : 600,
                            fontSize: "0.95rem",
                            textTransform: "capitalize",
                            letterSpacing: "0.5px"
                          }}
                        >
                          {formatCourtType(normalizedType)}
                        </Typography>
                        {hasSlotsForSelectedDate && (
                          <Typography sx={{ color: isLight ? lightPalette.accent : "rgba(255,255,255,0.8)", fontSize: "0.72rem", mt: 0.5, fontWeight: 600 }}>
                            Available Today
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Box>
              )}
            </CardContent>
          </Card>

          {courtTypeKeys.length > 0 && (
            <Card
              sx={{
                mb: 2,
                borderRadius: 3,
                py: 1.5,
                px: 2,
                border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(255,255,255,0.12)",
                background: isLight ? lightPalette.card : "rgba(35,29,52,0.7)"
              }}
            >
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ xs: "flex-start", sm: "center" }}>
                <Typography variant="subtitle2" sx={{ color: isLight ? lightPalette.subheading : "rgba(255,255,255,0.8)", fontWeight: 700 }}>
                  Court legend
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
                  {courtTypeKeys.map(type => (
                    <Stack key={type} direction="row" spacing={0.75} alignItems="center">
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          background: getCourtTypeColor(type),
                          border: "2px solid rgba(255,255,255,0.2)"
                        }}
                      />
                      <Typography variant="caption" sx={{ color: isLight ? lightPalette.body : "rgba(255,255,255,0.85)", fontWeight: 600 }}>
                        {formatCourtType(type)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>
              </Stack>
            </Card>
          )}

          <Box sx={{ mb: 3 }}>
            <CourtCalendar
              courts={courts}
              selectedDate={selectedDate || undefined}
              onSelectDate={setSelectedDate}
              getTypeColor={getCourtTypeColor}
              formatTypeLabel={formatCourtType}
              indicatorLimit={5}
            />
          </Box>

          {error && (
            <Alert
              severity="error"
              onClose={() => setError(null)}
              action={
                <Button color="inherit" size="small" onClick={() => fetchCourts()} disabled={loading}>
                  Retry
                </Button>
              }
              sx={{ mb: 3 }}
            >
              <strong>Error:</strong> {error}
            </Alert>
          )}

          {loading && !error ? (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <CircularProgress size={60} sx={{ color: isLight ? lightPalette.accent : "#a78bfa" }} />
              <Typography sx={{ mt: 3, color: isLight ? lightPalette.muted : "rgba(255,255,255,0.7)" }}>
                Loading courts...
              </Typography>
            </Box>
          ) : !selectedDate ? (
            <Fade in timeout={600}>
              <Card
                sx={{
                  background: isLight
                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                    : "linear-gradient(135deg, rgba(76, 57, 124, 0.06) 0%, rgba(69, 72, 161, 0.06) 100%)",
                  border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(107, 89, 170, 0.2)",
                  borderRadius: 4,
                  py: 10,
                  boxShadow: isLight ? lightPalette.shadowMd : "0 8px 32px rgba(67, 59, 130, 0.1)"
                }}
              >
                <CardContent>
                  <Stack alignItems="center" spacing={4}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 140,
                        height: 140,
                        borderRadius: "50%",
                        background: isLight
                          ? `linear-gradient(135deg, ${lightPalette.surface} 0%, ${lightPalette.card} 100%)`
                          : "linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)",
                        boxShadow: isLight ? lightPalette.shadowMd : "0 12px 40px rgba(76, 74, 122, 0.2)",
                        animation: "pulse 2s ease-in-out infinite",
                        '@keyframes pulse': {
                          "0%, 100%": { transform: "scale(1)" },
                          "50%": { transform: "scale(1.05)" }
                        }
                      }}
                    >
                      <CalendarTodayIcon sx={{ fontSize: 72, color: isLight ? lightPalette.icon : "#fff" }} />
                    </Box>
                    <Stack alignItems="center" spacing={2}>
                      <Typography variant="h4" sx={{ color: isLight ? lightPalette.heading : "#fff", fontWeight: 700, textAlign: "center" }}>
                        📅 Pick Your Play Date
                      </Typography>
                      <Typography
                        variant="body1"
                        sx={{
                          color: isLight ? lightPalette.muted : "rgba(255,255,255,0.7)",
                          textAlign: "center",
                          maxWidth: 500,
                          fontSize: "1.05rem"
                        }}
                      >
                        Select a date from the calendar above to discover available court slots and reserve your time
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Fade>
          ) : groupedByType.length === 0 ? (
            <Fade in timeout={600}>
              <Card
                sx={{
                  background: isLight
                    ? "linear-gradient(135deg, #fff5f5 0%, #ffe4e6 100%)"
                    : "linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(249, 115, 22, 0.1) 100%)",
                  border: isLight ? "2px solid #fecaca" : "2px solid rgba(239, 68, 68, 0.3)",
                  borderRadius: 4,
                  py: 10,
                  boxShadow: isLight ? "0 12px 32px rgba(251, 113, 133, 0.25)" : "0 8px 32px rgba(239, 68, 68, 0.15)"
                }}
              >
                <CardContent>
                  <Stack alignItems="center" spacing={4}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 140,
                        height: 140,
                        borderRadius: "50%",
                        background: isLight
                          ? "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)"
                          : "linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(249, 115, 22, 0.2) 100%)",
                        border: isLight ? "3px dashed #fca5a5" : "3px dashed rgba(239, 68, 68, 0.4)"
                      }}
                    >
                      <SportsTennisIcon sx={{ fontSize: 72, color: isLight ? "#ef4444" : "#f87171" }} />
                    </Box>
                    <Stack alignItems="center" spacing={2}>
                      <Typography variant="h4" sx={{ color: isLight ? lightPalette.danger : "#fff", fontWeight: 700, textAlign: "center" }}>
                        😴 No Courts Available
                      </Typography>
                      <Typography variant="body1" sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.7)", textAlign: "center", fontSize: "1.05rem" }}>
                        No court slots available for {selectedDate}
                      </Typography>
                      <Typography sx={{ color: isLight ? "#ef4444" : "rgba(255,255,255,0.5)", textAlign: "center", fontSize: "0.95rem" }}>
                        Try selecting another date or check back later
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Fade>
          ) : (
            <Grid container spacing={3}>
              {groupedByType.map(({ type, count, earliest }) => {
                const earliestTime = earliest ? new Date(earliest) : null;
                const color = getCourtTypeColor(type);
                const cardKey = `${type}-${selectedDate}`;
                const displayDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : null;
                const dateLabel = displayDate && !Number.isNaN(displayDate.valueOf())
                  ? displayDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
                  : selectedDate;
                const earliestTimeLabel = earliestTime
                  ? earliestTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : null;

                return (
                  <Grid size={{ xs: 12, md: 6, lg: 4 }} key={cardKey}>
                    <Fade in timeout={400}>
                      <Card
                        sx={{
                          background: isLight
                            ? "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(241,245,249,0.75) 100%)"
                            : "linear-gradient(135deg, rgba(20, 18, 45, 0.9) 0%, rgba(54, 44, 98, 0.15) 100%)",
                          border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(107, 89, 170, 0.25)",
                          borderRadius: 3,
                          '&:hover': {
                            borderColor: isLight ? lightPalette.borderStrong : "rgba(107, 89, 170, 0.5)",
                            transform: "translateY(-8px) scale(1.02)",
                            boxShadow: isLight ? lightPalette.shadowLg : "0 16px 48px rgba(67, 59, 130, 0.2)",
                            '& .court-type-badge': { transform: "scale(1.05)" }
                          },
                          transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          overflow: "hidden",
                          position: "relative"
                        }}
                      >
                        <Box
                          sx={{
                            position: "absolute",
                            top: 0,
                            right: 0,
                            width: 200,
                            height: 200,
                            background: isLight
                              ? "radial-gradient(circle, rgba(148,163,184,0.25) 0%, transparent 70%)"
                              : `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
                            pointerEvents: "none",
                            zIndex: 0
                          }}
                        />
                        <Box
                          className="court-type-badge"
                          sx={{
                            background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
                            px: 3,
                            py: 2.5,
                            position: "relative",
                            zIndex: 1,
                            borderRadius: 3,
                            transition: "transform 0.3s ease",
                            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)"
                          }}
                        >
                          <Stack direction="row" alignItems="center" spacing={1.5}>
                            <Box sx={{ fontSize: "1.5rem" }}>{getCourtTypeEmoji(type)}</Box>
                            <Typography variant="h6" sx={{ color: "white", fontWeight: 700, letterSpacing: "0.5px", textTransform: "capitalize" }}>
                              {formatCourtType(type)}
                            </Typography>
                          </Stack>
                        </Box>
                        <CardContent sx={{ flexGrow: 1, position: "relative", zIndex: 1, p: 3 }}>
                          <Stack spacing={2.5}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 36,
                                  height: 36,
                                  borderRadius: 2,
                                  background: isLight
                                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                                    : "linear-gradient(135deg, rgba(167, 139, 250, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)",
                                  border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(167, 139, 250, 0.3)"
                                }}
                              >
                                <CalendarTodayIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : "#a78bfa" }} />
                              </Box>
                              <Box>
                                <Typography sx={{ color: isLight ? lightPalette.body : "#fff", fontWeight: 600, fontSize: "0.95rem" }}>
                                  {dateLabel}
                                </Typography>
                                <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.6)", fontSize: "0.8rem", fontWeight: 500 }}>
                                  Selected play date
                                </Typography>
                              </Box>
                            </Stack>

                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 36,
                                  height: 36,
                                  borderRadius: 2,
                                  background: isLight
                                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                                    : "linear-gradient(135deg, rgba(107, 89, 170, 0.12) 0%, rgba(99, 72, 166, 0.12) 100%)",
                                  border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(107, 89, 170, 0.2)"
                                }}
                              >
                                <AccessTimeIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : "#a78bfa" }} />
                              </Box>
                              <Box>
                                <Typography sx={{ color: isLight ? lightPalette.accent : "#a78bfa", fontWeight: 700, fontSize: "0.95rem" }}>
                                  {earliestTimeLabel ? `Next slot at ${earliestTimeLabel}` : "No slots scheduled today"}
                                </Typography>
                                {earliestTimeLabel && (
                                  <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.65)", fontSize: "0.8rem", fontWeight: 500 }}>
                                    Earliest available start
                                  </Typography>
                                )}
                              </Box>
                            </Stack>

                            <Stack direction="row" spacing={1.5} alignItems="flex-start">
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 36,
                                  height: 36,
                                  borderRadius: 2,
                                  background: isLight
                                    ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
                                    : "linear-gradient(135deg, rgba(107, 89, 170, 0.12) 0%, rgba(99, 72, 166, 0.12) 100%)",
                                  border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(107, 89, 170, 0.2)"
                                }}
                              >
                                <PeopleIcon sx={{ fontSize: 18, color: isLight ? lightPalette.icon : "#a78bfa" }} />
                              </Box>
                              <Box sx={{ flex: 1 }}>
                                <Typography sx={{ color: isLight ? lightPalette.body : "rgba(255,255,255,0.9)", fontWeight: 700, fontSize: "0.95rem" }}>
                                  Free Slots Available: {count}
                                </Typography>
                                <Typography sx={{ mt: 0.5, color: isLight ? lightPalette.muted : "rgba(255,255,255,0.65)", fontWeight: 500, fontSize: "0.85rem" }}>
                                  View full schedule to pick your perfect time
                                </Typography>
                              </Box>
                            </Stack>

                            <Box sx={{ pt: 2 }}>
                              <Button
                                fullWidth
                                variant="contained"
                                onClick={() => handleOpenSlotDialog(type)}
                                startIcon={<Box component="span" sx={{ fontSize: "1.2rem" }}>🎟️</Box>}
                                sx={{
                                  background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                                  border: "1px solid rgba(59,130,246,0.4)",
                                  textTransform: "none",
                                  fontWeight: 700,
                                  py: 1.5,
                                  fontSize: "1rem",
                                  borderRadius: 2,
                                  boxShadow: "0 4px 16px rgba(59,130,246,0.35)"
                                }}
                              >
                                View & Reserve
                              </Button>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Fade>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Container>
      </Box>

      <Dialog
        open={Boolean(activeType)}
        onClose={handleCloseSlotDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            fontFamily,
            borderRadius: 4,
            background: isLight
              ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surface} 100%)`
              : "linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(30,41,59,0.95) 100%)",
            border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(148,163,184,0.2)",
            boxShadow: isLight ? lightPalette.shadowLg : "0 20px 60px rgba(15,23,42,0.45)"
          }
        }}
      >
        <DialogTitle sx={{ pb: 1.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, display: "flex", alignItems: "center", gap: 1 }}>
            <Box component="span" sx={{ fontSize: "1.8rem" }}>
              {activeType ? getCourtTypeEmoji(activeType) : "🎾"}
            </Box>
            {activeType ? formatCourtType(activeType) : "Court Slots"}
          </Typography>
          <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.65)", mt: 0.5 }}>
            {selectedDayLabel ? `Availability for ${selectedDayLabel}` : "Pick a date on the calendar to view slots."}
          </Typography>
        </DialogTitle>
        <DialogContent dividers sx={{
          background: isLight ? `linear-gradient(135deg, ${lightPalette.card} 0%, ${lightPalette.surfaceAlt} 100%)` : "transparent",
          borderTop: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(148,163,184,0.12)",
          p: 3
        }}>
          {reservationFeedback && reservationFeedback.courtType === activeType && (
            <Alert
              severity={reservationFeedback.type}
              sx={{ mb: 2 }}
              onClose={() => setReservationFeedback(null)}
            >
              {reservationFeedback.message}
            </Alert>
          )}

          {!activeType ? (
            <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.65)", fontWeight: 500 }}>
              Select a court type to view reservation slots.
            </Typography>
          ) : !selectedDate ? (
            <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.7)", fontWeight: 500 }}>
              Choose a date on the calendar first.
            </Typography>
          ) : activeSlots.length === 0 ? (
            <Typography sx={{ color: isLight ? lightPalette.muted : "rgba(255,255,255,0.7)", fontWeight: 500 }}>
              No reserve-able slots remain for {selectedDayLabel}.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {activeSlots.map((slotDetail) => {
                const isSubmitting = reservingSlot?.courtId === slotDetail.courtId && reservingSlot?.slot === slotDetail.slot;
                return (
                  <Box
                    key={`${slotDetail.courtId}-${slotDetail.slot}`}
                    sx={{
                      display: "flex",
                      alignItems: { xs: "stretch", sm: "center" },
                      flexDirection: { xs: "column", sm: "row" },
                      gap: 1.5,
                      border: isLight ? `1px solid ${lightPalette.border}` : "1px solid rgba(148,163,184,0.25)",
                      borderRadius: 3,
                      p: 1.75,
                      background: isLight ? "#fff" : "rgba(15,23,42,0.6)",
                      boxShadow: isLight ? lightPalette.shadowXs : "0 10px 30px rgba(15,23,42,0.35)"
                    }}
                  >
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 800, color: isLight ? lightPalette.heading : "#fff", fontSize: "1.05rem" }}>
                        {formatSlotLabel(slotDetail.slot)}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      onClick={() => handleReserveSlot(slotDetail)}
                      disabled={isSubmitting}
                      sx={{
                        minWidth: 160,
                        borderColor: isLight ? lightPalette.accent : "rgba(167,139,250,0.6)",
                        color: isLight ? lightPalette.accent : "#c4b5fd",
                        fontWeight: 700,
                        textTransform: "none"
                      }}
                    >
                      {isSubmitting ? "Reserving..." : "Reserve Slot"}
                    </Button>
                  </Box>
                );
              })}
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

export default CourtSchedule;
