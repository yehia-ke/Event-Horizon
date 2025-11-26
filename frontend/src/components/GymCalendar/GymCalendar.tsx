import React, { useMemo, useState, useEffect, KeyboardEvent } from 'react';
import { useTheme } from '@mui/material/styles'
import DashboardCard from '../DashboardCard/DashboardCard'
import { isoDateLocal } from '../../utils/date';

type GymSession = {
  _id: string;
  startDate: string; // ISO
};

type Props = {
  sessions: GymSession[];
  selectedDate?: string; // yyyy-mm-dd
  onSelectDate?: (date: string) => void;
};

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export default function GymCalendar({ sessions, selectedDate, onSelectDate }: Props) {
  const theme = useTheme()
  const [cursorMonth, setCursorMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [focusedDate, setFocusedDate] = useState<string | undefined>(selectedDate);

  useEffect(() => {
    setFocusedDate(selectedDate || undefined);
    // Shift month to ensure selected date is visible
    if (selectedDate) {
      try {
        const [y, m, d] = selectedDate.split('-').map((x) => parseInt(x, 10));
        if (y && m) {
          const target = new Date(y, m - 1, d || 1);
          if (cursorMonth.getFullYear() !== y || cursorMonth.getMonth() !== m - 1) {
            setCursorMonth(startOfMonth(target));
          }
        }
      } catch {}
    }
  }, [selectedDate]);

  // map yyyy-mm-dd -> number of sessions that start on that local day
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of sessions || []) {
      try {
        const dt = new Date(s.startDate);
        const key = isoDateLocal(dt);
        map[key] = (map[key] || 0) + 1;
      } catch {}
    }
    return map;
  }, [sessions]);

  const monthStart = startOfMonth(cursorMonth);
  const monthYearDisplay = cursorMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const days = useMemo(() => {
    const arr: Date[] = [];
    const firstDay = new Date(monthStart);
    const startWeekDay = firstDay.getDay();
    for (let i = startWeekDay - 1; i >= 0; i--) {
      const d = new Date(monthStart);
      d.setDate(1 - i - 1);
      arr.push(d);
    }
    const month = monthStart.getMonth();
    let d = new Date(monthStart);
    while (d.getMonth() === month) {
      arr.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    while (arr.length % 7 !== 0) {
      arr.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return arr;
  }, [monthStart]);

  function handlePrev() { setCursorMonth((prev) => addMonths(prev, -1)); }
  function handleNext() { setCursorMonth((prev) => addMonths(prev, 1)); }

  function selectDate(d: Date) {
    const iso = isoDateLocal(d);
    setFocusedDate(iso);
    onSelectDate?.(iso);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const key = e.key;
    if (key === 'Enter' || key === ' ') { e.preventDefault(); selectDate(day); return; }
    if (key === 'ArrowLeft') { e.preventDefault(); const prev = new Date(day); prev.setDate(day.getDate() - 1); selectDate(prev); }
    if (key === 'ArrowRight') { e.preventDefault(); const next = new Date(day); next.setDate(day.getDate() + 1); selectDate(next); }
    if (key === 'ArrowUp') { e.preventDefault(); const up = new Date(day); up.setDate(day.getDate() - 7); selectDate(up); }
    if (key === 'ArrowDown') { e.preventDefault(); const down = new Date(day); down.setDate(day.getDate() + 7); selectDate(down); }
  }

  return (
    <DashboardCard className="mb-6" sx={{ p: 3 }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xl font-semibold" style={{ color: theme.palette.primary.main }}>Gym Sessions Calendar</h3>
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
          const count = counts[iso] || 0;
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
              title={`${iso} - ${count} session(s)`}
            >
              <div className="flex items-center justify-between">
                <span className={`${inMonth ? 'text-white' : 'text-gray-500'} font-medium`}>{day.getDate()}</span>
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
