import React, { useMemo, useState, useEffect, KeyboardEvent } from 'react';
import { useTheme } from '@mui/material/styles'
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
  const [cursorMonth, setCursorMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [focusedDate, setFocusedDate] = useState<string | undefined>(selectedDate);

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
    <DashboardCard className="mb-8" sx={{ p: 3 }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xl font-semibold" style={{ color: theme.palette.primary.main }}>Court Availability Calendar</h3>
        <div className="flex gap-2">
          <button onClick={handlePrev} className="px-3 py-1 rounded bg-[#271E37] text-white">‹</button>
          <div className="px-3 py-1 text-sm text-gray-200">{monthYearDisplay}</div>
          <button onClick={handleNext} className="px-3 py-1 rounded bg-[#271E37] text-white">›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(wk => (
          <div key={wk} className="text-xs text-gray-400">{wk}</div>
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
              className={`p-2 rounded-md text-left focus:outline-none ${isSelected ? 'ring-2' : ''}`}
              style={{
                background: inMonth ? (theme.palette.mode === 'dark' ? '#271E37' : 'rgba(255,255,255,0.85)') : 'transparent',
                color: inMonth ? (theme.palette.mode === 'dark' ? '#fff' : '#111827') : '#9ca3af'
              }}
              title={`${iso} - ${count} available slot(s)`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-medium ${inMonth ? 'text-white' : 'text-gray-500'}`}>{day.getDate()}</span>
                {count > 0 && (
                  <span className="inline-flex items-center justify-center bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">{count}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </DashboardCard>
  );
}
