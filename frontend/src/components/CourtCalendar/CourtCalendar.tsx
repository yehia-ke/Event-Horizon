import React, { useMemo, useState, useEffect, KeyboardEvent, useRef } from 'react';
import { useTheme } from '@mui/material/styles'
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import DashboardCard from '../DashboardCard/DashboardCard'
import { isoDateLocal } from '../../utils/date';

type Props = {
  courts: any[]; // CourtType[]; kept loose to avoid extra imports
  selectedDate?: string; // yyyy-mm-dd
  onSelectDate?: (date: string) => void;
};

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export default function CourtCalendar({ courts, selectedDate, onSelectDate }: Props) {
  const theme = useTheme()
  const isLight = theme.palette.mode === 'light';
  const [cursorMonth, setCursorMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [focusedDate, setFocusedDate] = useState<string | undefined>(selectedDate);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const monthInputRef = useRef<HTMLInputElement>(null);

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

  // map yyyy-mm-dd -> count of available slots (use LOCAL date keys to avoid day shift)
  const availability = useMemo(() => {
    const map: Record<string, number> = {};
    if (!courts) return map;
    for (const court of courts) {
      const slots = court.availableSlots || [];
      // dedupe slots per court by timestamp to avoid counting duplicate identical slots twice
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
          map[key] = (map[key] || 0) + 1;
        } catch (e) {
          // ignore parse errors
        }
      }
    }
    return map;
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
          const inMonth = day.getMonth() === cursorMonth.getMonth();
          const isSelected = focusedDate === iso;
          return (
            <button
              key={idx}
              onClick={() => selectDate(day)}
              onKeyDown={(e) => onKeyDown(e as any, day)}
              aria-pressed={isSelected}
              className={`p-3 rounded-xl text-left focus:outline-none transition-all duration-300 ${isSelected ? 'ring-2 ring-offset-2' : ''}`}
              style={{
                background: isSelected 
                  ? (isLight
                    ? 'linear-gradient(135deg, #34d399 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #4c4a7a 0%, #5a4072 100%)')
                  : inMonth 
                  ? (theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg, rgba(29, 25, 43, 0.6) 0%, rgba(41, 32, 62, 0.4) 100%)'
                    : 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)')
                  : 'transparent',
                color: isSelected
                  ? '#fff'
                  : (inMonth
                    ? (isLight ? '#065f46' : 'rgba(255,255,255,0.85)')
                    : '#6b7280'),
                border: isSelected
                  ? (isLight ? '1px solid rgba(34, 197, 94, 0.5)' : '1px solid rgba(107, 89, 170, 0.5)')
                  : inMonth
                    ? (isLight ? '1px solid rgba(34, 197, 94, 0.18)' : '1px solid rgba(107, 89, 170, 0.15)')
                    : 'none',
                transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                boxShadow: isSelected
                  ? (isLight ? '0 10px 20px rgba(34, 197, 94, 0.25)' : '0 8px 16px rgba(76, 74, 122, 0.25)')
                  : count > 0
                    ? (isLight ? '0 4px 12px rgba(21, 128, 61, 0.15)' : '0 2px 8px rgba(21, 128, 61, 0.15)')
                    : 'none',
                cursor: 'pointer',
                fontWeight: isSelected || count > 0 ? '700' : '500'
              }}
              title={`${iso} - ${count} available slot(s)`}
            >
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '1rem' }}>{day.getDate()}</span>
                {count > 0 && (
                  <span 
                    className="inline-flex items-center justify-center text-white text-xs px-2 py-1 rounded-full font-bold shadow-lg"
                    style={{
                      background: isLight
                        ? 'linear-gradient(135deg, #16a34a 0%, #047857 100%)'
                        : 'linear-gradient(135deg, #15803d 0%, #166534 100%)',
                      boxShadow: isLight
                        ? '0 4px 12px rgba(21, 128, 61, 0.2)'
                        : '0 2px 8px rgba(21, 128, 61, 0.25)',
                      minWidth: '24px'
                    }}
                  >
                    {count}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </DashboardCard>
  );
}
