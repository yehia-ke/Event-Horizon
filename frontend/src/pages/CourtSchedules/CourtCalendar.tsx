import React, { useMemo, useState, useEffect, KeyboardEvent, useRef } from 'react';
import { useTheme } from '@mui/material/styles'
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import DashboardCard from '../../components/DashboardCard/DashboardCard'
import { isoDateLocal } from '../../utils/date';

type Props = {
  courts: any[]; // CourtType[]; kept loose to avoid extra imports
  selectedDate?: string; // yyyy-mm-dd
  onSelectDate?: (date: string) => void;
  getTypeColor?: (type: string) => string;
  formatTypeLabel?: (type: string) => string;
  indicatorLimit?: number;
};

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export default function CourtCalendar({
  courts,
  selectedDate,
  onSelectDate,
  getTypeColor,
  formatTypeLabel,
  indicatorLimit = 5
}: Props) {
  const theme = useTheme()
  const isLight = theme.palette.mode === 'light';
  const [cursorMonth, setCursorMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [focusedDate, setFocusedDate] = useState<string | undefined>(selectedDate);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const monthInputRef = useRef<HTMLInputElement>(null);
  const todayStart = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);

  useEffect(() => {
    setFocusedDate(selectedDate || undefined);
    // When external selectedDate changes, shift calendar month to ensure date is visible
    if (selectedDate) {
      try {
        const parts = selectedDate.split('-');
        if (parts.length === 3) {
          const yr = parseInt(parts[0], 10);
          const mo = parseInt(parts[1], 10) - 1; // 0-based
          const dy = parseInt(parts[2], 10);
          const target = new Date(yr, mo, dy);
          // If different month/year, move cursorMonth
          if (cursorMonth.getFullYear() !== yr || cursorMonth.getMonth() !== mo) {
            setCursorMonth(startOfMonth(target));
          }
        }
      } catch (e) {
        // ignore parse errors
      }
    }
  }, [selectedDate]);

  const { availability, typeCounts } = useMemo(() => {
    const dayTotals: Record<string, number> = {};
    const dayTypeMap: Record<string, Record<string, number>> = {};
    if (!courts) {
      return { availability: dayTotals, typeCounts: dayTypeMap };
    }
    for (const court of courts) {
      const slots = court.availableSlots || [];
      const seen = new Set<number>();
      for (const slot of slots) {
        try {
          let dt: Date | null = null;
          if (typeof slot === 'string') dt = new Date(slot);
          else if (slot.startTime) dt = new Date(slot.startTime);
          else if (slot.time) dt = new Date(slot.time);
          if (!dt) continue;
          const ts = dt.getTime();
          if (seen.has(ts)) continue;
          seen.add(ts);
          const key = isoDateLocal(dt);
          const typeKey = (court.courtType || 'other').toLowerCase();
          dayTotals[key] = (dayTotals[key] || 0) + 1;
          if (!dayTypeMap[key]) {
            dayTypeMap[key] = {};
          }
          dayTypeMap[key][typeKey] = (dayTypeMap[key][typeKey] || 0) + 1;
        } catch (e) {
          // ignore parse errors
        }
      }
    }
    return { availability: dayTotals, typeCounts: dayTypeMap };
  }, [courts]);

  const monthStart = startOfMonth(cursorMonth);
  const monthYearDisplay = cursorMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  // build grid days including previous/next month filler so grid starts on Sunday
  const days = useMemo(() => {
    const arr: Date[] = [];
    const firstDay = new Date(monthStart);
    const startWeekDay = firstDay.getDay(); // 0..6
    // days from prev month
    for (let i = startWeekDay - 1; i >= 0; i--) {
      const d = new Date(monthStart);
      d.setDate(1 - i - 1);
      arr.push(d);
    }
    // days of month
    const month = monthStart.getMonth();
    let d = new Date(monthStart);
    while (d.getMonth() === month) {
      arr.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    // fill to complete weeks (42 cells max)
    while (arr.length % 7 !== 0) {
      arr.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return arr;
  }, [monthStart]);

  function handlePrev() {
    setCursorMonth(prev => addMonths(prev, -1));
  }
  function handleNext() {
    setCursorMonth(prev => addMonths(prev, 1));
  }

  function handleMonthChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value; // format: yyyy-mm
    if (!value) return;
    const [year, month] = value.split('-').map(Number);
    if (year && month) {
      setCursorMonth(new Date(year, month - 1, 1));
      setShowMonthPicker(false);
    }
  }

  function handleMonthDisplayClick() {
    setShowMonthPicker(true);
    // Focus the input after it renders
    setTimeout(() => {
      monthInputRef.current?.showPicker?.();
    }, 0);
  }

  const monthInputValue = `${cursorMonth.getFullYear()}-${String(cursorMonth.getMonth() + 1).padStart(2, '0')}`;

  function selectDate(d: Date) {
    const iso = isoDateLocal(d);
    setFocusedDate(iso);
    onSelectDate?.(iso);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const key = e.key;
    if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      selectDate(day);
      return;
    }
    // basic arrow navigation within calendar
    if (key === 'ArrowLeft') {
      e.preventDefault();
      const prev = new Date(day); prev.setDate(day.getDate() - 1); selectDate(prev);
    }
    if (key === 'ArrowRight') {
      e.preventDefault();
      const next = new Date(day); next.setDate(day.getDate() + 1); selectDate(next);
    }
    if (key === 'ArrowUp') {
      e.preventDefault();
      const up = new Date(day); up.setDate(day.getDate() - 7); selectDate(up);
    }
    if (key === 'ArrowDown') {
      e.preventDefault();
      const down = new Date(day); down.setDate(day.getDate() + 7); selectDate(down);
    }
  }

  return (
    <DashboardCard
      className="mb-6"
      sx={{
        p: 4,
        background: 'linear-gradient(135deg, rgba(76, 57, 124, 0.08) 0%, rgba(69, 72, 161, 0.08) 100%)',
        border: '1px solid rgba(107, 89, 170, 0.25)',
        borderRadius: 4,
        boxShadow: '0 8px 32px rgba(67, 59, 130, 0.12)'
      }}
    >
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 48,
                height: 48,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
                boxShadow: '0 4px 12px rgba(76, 74, 122, 0.2)'
              }}
            >
              <CalendarTodayIcon sx={{ fontSize: 24, color: '#fff' }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : theme.palette.primary.main }}>
              📅 Court Availability
            </Typography>
          </Stack>
        <div className="flex gap-2 items-center">
          <button 
            onClick={handlePrev} 
            className="px-4 py-2 rounded-lg text-white font-bold transition-all duration-300 hover:scale-110 shadow-lg"
            style={{
              background: isLight
                ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
              boxShadow: isLight
                ? '0 6px 16px rgba(34, 197, 94, 0.3)'
                : '0 4px 12px rgba(76, 74, 122, 0.2)'
            }}
          >
            ‹
          </button>
          {showMonthPicker ? (
            <TextField
              inputRef={monthInputRef}
              type="month"
              value={monthInputValue}
              onChange={handleMonthChange}
              onBlur={() => setShowMonthPicker(false)}
              size="small"
              autoFocus
              sx={{
                minWidth: '140px',
                '& .MuiInputBase-root': {
                  bgcolor: 'transparent',
                  color: isLight ? '#047857' : '#a78bfa',
                  height: '32px',
                  fontSize: '0.875rem'
                },
                '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
                '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' }
              }}
            />
          ) : (
            <button 
              onClick={handleMonthDisplayClick}
              className="px-5 py-2 text-base font-bold rounded-lg cursor-pointer transition-all duration-300 hover:scale-105 shadow-md" 
              style={{ 
                background: isLight
                  ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(16, 185, 129, 0.12) 100%)'
                  : 'linear-gradient(135deg, rgba(76, 74, 122, 0.12) 0%, rgba(90, 64, 114, 0.12) 100%)',
                color: isLight ? '#047857' : 'rgba(255,255,255,0.85)',
                border: isLight ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(107, 89, 170, 0.3)',
                minWidth: '180px',
                textAlign: 'center'
              }}
            >
              {monthYearDisplay}
            </button>
          )}
          <button 
            onClick={handleNext} 
            className="px-4 py-2 rounded-lg text-white font-bold transition-all duration-300 hover:scale-110 shadow-lg"
            style={{
              background: isLight
                ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)',
              boxShadow: isLight
                ? '0 6px 16px rgba(34, 197, 94, 0.3)'
                : '0 4px 12px rgba(76, 74, 122, 0.2)'
            }}
          >
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center mt-4 mb-2">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(wk => (
          <div key={wk} className="text-sm font-bold" style={{ 
            color: theme.palette.mode === 'dark' ? 'rgba(139, 116, 184, 0.8)' : theme.palette.primary.main,
            padding: '8px 0'
          }}>
            {wk}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2 mt-2">
        {days.map((day, idx) => {
          const iso = isoDateLocal(day);
          const count = availability[iso] || 0;
          const typeEntries = Object.entries(typeCounts[iso] || {}).sort((a, b) => b[1] - a[1]);
          const inMonth = day.getMonth() === cursorMonth.getMonth();
          const isSelected = focusedDate === iso;
          const isPast = day.getTime() < todayStart.getTime();
          const hasSlots = count > 0;
          const isOutsideMonth = !inMonth;
          const tooltipDetails = typeEntries
            .map(([type, typeCount]) => `${formatTypeLabel?.(type) ?? type} (${typeCount})`)
            .join(', ');
          const tooltipSuffix = isPast
            ? ' (past date)'
            : (!hasSlots && !isOutsideMonth ? ' (no courts)' : '');
          return (
            <button
              key={idx}
              onClick={() => { if (!isPast) selectDate(day); }}
              onKeyDown={isPast ? undefined : (e) => onKeyDown(e as any, day)}
              aria-pressed={isSelected}
              aria-disabled={isPast}
              disabled={isPast}
              className={`p-3 rounded-xl text-left focus:outline-none transition-all duration-300 ${isSelected ? 'ring-2 ring-offset-2' : ''}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                background: isSelected
                  ? (isLight
                    ? 'linear-gradient(135deg, #34d399 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)')
                  : isPast
                    ? (isLight
                      ? 'linear-gradient(135deg, #e2e8f0 0%, #cbd5f5 100%)'
                      : 'linear-gradient(135deg, rgba(94, 106, 134, 0.45) 0%, rgba(71, 85, 105, 0.45) 100%)')
                    : isOutsideMonth
                      ? (isLight
                        ? 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)'
                        : 'linear-gradient(135deg, rgba(100,116,139,0.15) 0%, rgba(71,85,105,0.15) 100%)')
                      : hasSlots
                        ? (theme.palette.mode === 'dark'
                          ? 'linear-gradient(135deg, rgba(29, 25, 43, 0.6) 0%, rgba(41, 32, 62, 0.4) 100%)'
                          : 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)')
                        : (isLight
                          ? 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)'
                          : 'linear-gradient(135deg, rgba(59, 45, 92, 0.35) 0%, rgba(67, 56, 99, 0.3) 100%)'),
                color: isSelected
                  ? '#fff'
                  : (isPast
                    ? (isLight ? '#475569' : 'rgba(226,232,240,0.9)')
                    : isOutsideMonth
                      ? (isLight ? '#94a3b8' : 'rgba(203,213,225,0.9)')
                      : hasSlots
                        ? (isLight ? '#065f46' : 'rgba(255,255,255,0.85)')
                        : (isLight ? '#312e81' : 'rgba(226,232,240,0.9)')),
                border: isSelected
                  ? (isLight ? '1px solid rgba(34, 197, 94, 0.5)' : '1px solid rgba(107, 89, 170, 0.5)')
                  : isPast
                    ? (isLight ? '1px solid rgba(148,163,184,0.5)' : '1px solid rgba(100,116,139,0.4)')
                    : isOutsideMonth
                      ? (isLight ? '1px dashed rgba(148,163,184,0.5)' : '1px dashed rgba(100,116,139,0.4)')
                    : inMonth
                    ? (isLight ? '1px solid rgba(34, 197, 94, 0.18)' : '1px solid rgba(107, 89, 170, 0.15)')
                    : 'none',
                transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                boxShadow: isSelected
                  ? (isLight ? '0 10px 20px rgba(34, 197, 94, 0.25)' : '0 8px 16px rgba(76, 74, 122, 0.25)')
                  : hasSlots && !isPast
                    ? (isLight ? '0 4px 12px rgba(21, 128, 61, 0.15)' : '0 2px 8px rgba(21, 128, 61, 0.15)')
                    : 'none',
                cursor: isPast ? 'not-allowed' : 'pointer',
                opacity: isPast ? 0.85 : 1,
                fontWeight: isSelected || count > 0 ? '700' : '500',
                position: 'relative'
              }}
              title={tooltipDetails ? `${iso} - ${tooltipDetails}${tooltipSuffix}` : `${iso} - ${count} available slot(s)${tooltipSuffix}`}
            >
              <span style={{ fontSize: '1rem', fontWeight: 700 }}>{day.getDate()}</span>
              {hasSlots && !isPast && (
                <span 
                  className="inline-flex items-center justify-center text-white text-xs px-2 py-1 rounded-full font-bold shadow-lg"
                  style={{
                    background: isLight
                      ? 'linear-gradient(135deg, #16a34a 0%, #047857 100%)'
                      : 'linear-gradient(135deg, #15803d 0%, #166534 100%)',
                    boxShadow: isLight
                      ? '0 4px 12px rgba(21, 128, 61, 0.2)'
                      : '0 2px 8px rgba(21, 128, 61, 0.25)',
                    minWidth: '24px',
                    position: 'absolute',
                    top: 8,
                    right: 8
                  }}
                >
                  {count}
                </span>
              )}
              {typeEntries.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {typeEntries.slice(0, indicatorLimit).map(([type, typeCount]) => (
                    <span
                      key={type}
                      className="inline-flex"
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '999px',
                        background: getTypeColor?.(type) || '#2563eb',
                        border: '2px solid rgba(255,255,255,0.7)',
                        boxShadow: '0 0 6px rgba(0,0,0,0.15)'
                      }}
                      title={`${formatTypeLabel?.(type) ?? type} - ${typeCount} slot${typeCount > 1 ? 's' : ''}`}
                    />
                  ))}
                  {typeEntries.length > indicatorLimit && (
                    <span
                      className="text-[0.65rem] font-semibold"
                      style={{ color: isSelected ? '#fff' : (isLight ? '#047857' : 'rgba(255,255,255,0.7)') }}
                    >
                      +{typeEntries.length - indicatorLimit}
                    </span>
                  )}
                </div>
              )}
              {isPast && (
                <span
                  className="text-[0.65rem] font-semibold"
                  style={{
                    marginTop: typeEntries.length ? 6 : 12,
                    color: isLight ? '#475569' : 'rgba(226,232,240,0.85)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em'
                  }}
                >
                  Past
                </span>
              )}
              {!isPast && !hasSlots && !isOutsideMonth && (
                <span
                  className="text-[0.65rem] font-semibold"
                  style={{
                    marginTop: 10,
                    color: isLight ? '#4338ca' : 'rgba(226,232,240,0.85)',
                    letterSpacing: '0.05em'
                  }}
                >
                  No courts
                </span>
              )}
            </button>
          );
        })}
      </div>
    </DashboardCard>
  );
}
