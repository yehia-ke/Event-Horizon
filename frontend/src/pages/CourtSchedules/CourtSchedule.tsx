import { useEffect, useState } from "react";
import CourtService from "../../api/court";
import type { CourtType } from "../../api/court";
import { useNavigate } from 'react-router-dom'
import CourtCalendar from "../../components/CourtCalendar/CourtCalendar";
import { formatDateUTC, isoDateLocal } from '../../utils/date';
import DashboardLayout from '../Student/components/DashboardLayout'

export default function CourtSchedule() {
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [availableCourts, setAvailableCourts] = useState<CourtType[]>([]);
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const navigate = useNavigate()

  function getDashboardPath(): string {
    const token = localStorage.getItem('token')
    if (!token) return '/dashboard'
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      const userType = payload.role || payload.userType
      switch (userType) {
        case 'student': return '/student'
        case 'staff': return '/staff'
        case 'professor': return '/professor'
        case 'ta': return '/ta'
        case 'events_office': return '/events-office'
        case 'admin': return '/admin'
        default: return '/dashboard'
      }
    } catch {
      return '/dashboard'
    }
  }

  // Fetch all courts
  useEffect(() => {
    CourtService.getAllCourts()
      .then(setCourts)
      .catch(() => setCourts([]));
  }, []);

  // Refresh courts when page/tab regains focus (helps after navigating back from day view)
  useEffect(() => {
    function onFocus() {
      CourtService.getAllCourts()
        .then(setCourts)
        .catch(() => {/* ignore */});
    }
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Listen for reservation changes with full updated court slots and refresh availableCourts if filters active
  useEffect(() => {
    function handler(e: any) {
      try {
        const { court } = e?.detail || {};
        if (!court || !court._id) return;
        setCourts(prev => prev.map(c => c._id === court._id ? { ...c, availableSlots: court.availableSlots || [] } : c));
        // If user has selected a date (either by calendar or form) keep Available Courts list in sync
        if (date) {
          CourtService.getAvailableCourts({ courtType: type || undefined, date, time: time || undefined })
            .then(setAvailableCourts)
            .catch(() => {/* ignore */});
        }
      } catch (err) {
        // ignore
      }
    }
    window.addEventListener('courtReservationChanged', handler as EventListener);
    return () => window.removeEventListener('courtReservationChanged', handler as EventListener);
  }, [date, type, time]);

  // Fetch available courts
  function fetchAvailableCourts(e: React.FormEvent) {
    e.preventDefault();
    searchAvailableCourts();
  }

  // Generic search helper used by form submit or calendar selection
  function searchAvailableCourts(dateOverride?: string) {
    const targetDate = dateOverride ?? date;
    CourtService.getAvailableCourts({ courtType: type, date: targetDate, time: time || undefined })
      .then(setAvailableCourts)
      .catch(() => setAvailableCourts([]));
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-8">Court Schedules</h1>
        <button
              onClick={() => navigate(getDashboardPath())}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Back to dashboard
            </button>
        
        {/* All Courts Section (simplified: only court names) */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-8">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-4">All Courts</h2>
          {courts.length === 0 ? (
            <p className="text-gray-300">No courts found.</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {courts.map((court) => (
                <span
                  key={court._id}
                  className="px-4 py-2 bg-[#271E37] rounded-lg text-[#a78bfa] font-semibold capitalize border border-[#a78bfa]"
                >
                  {court.courtType} Court
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Calendar Section */}
        <CourtCalendar courts={courts} selectedDate={date} onSelectDate={(d) => {
          setDate(d);
          // Always refresh Available Courts for selected date (with current filters)
          CourtService.getAvailableCourts({ courtType: type || undefined, date: d, time: time || undefined })
            .then(setAvailableCourts)
            .catch(() => setAvailableCourts([]));
          // Navigate to day view if there is at least one slot for this date
          const hasSlots = courts.some(c => (c.availableSlots||[]).some(s => d === isoDateLocal(s)));
          if (hasSlots) {
            navigate(`/courts/day/${d}`);
          }
        }} />

        {/* Available Courts Section */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-4">Find Available Courts</h2>
          <form onSubmit={fetchAvailableCourts} className="mb-6 flex flex-col gap-4">
            <input
              type="text"
              placeholder="Court Type (e.g. Tennis)"
              value={type}
              onChange={e => setType(e.target.value)}
              className="px-4 py-2 rounded-lg bg-[#271E37] text-white border border-[#a78bfa]"
              required
            />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="px-4 py-2 rounded-lg bg-[#271E37] text-white border border-[#a78bfa]"
              required
            />
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              className="px-4 py-2 rounded-lg bg-[#271E37] text-white border border-[#a78bfa]"
              placeholder="Time (optional)"
            />
            <button
              type="submit"
              className="bg-[#a78bfa] hover:bg-[#7c5fd3] text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
            >
              Search
            </button>
          </form>
          <ul className="text-gray-300">
          {availableCourts.length === 0 && <li>No available courts found.</li>}
          {availableCourts.map((court) => (
            <li key={court._id} className="mb-4">
              <span className="font-bold text-[#a78bfa]">{court.courtType}</span>
              <br />
              {court.availableSlots && court.availableSlots.length > 0 ? (
                <>
                  <small className="text-green-400">
                    Available slots: {court.availableSlots.length}
                  </small>
                  <ul className="ml-4 mt-1 list-disc text-sm text-gray-400">
                    {court.availableSlots.map((slot: any, index: number) => {
                      if (typeof slot === "string") {
                        return <li key={index}>{formatDateUTC(slot)}</li>;
                      } else {
                        // slot is an object { startTime, endTime }
                        return (
                          <li key={index}>
                            {slot.startTime && slot.endTime
                              ? `${slot.startTime} - ${slot.endTime}`
                              : slot.time || "Time not specified"}
                          </li>
                        );
                      }
                    })}
                  </ul>
                </>
              ) : (
                <small className="text-red-400">No available slots listed.</small>
              )}
            </li>
          ))}
        </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}