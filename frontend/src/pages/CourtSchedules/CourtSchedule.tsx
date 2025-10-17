import { useEffect, useState } from "react";
import CourtService from "../../api/court";
import type { CourtType } from "../../api/court";
import { useNavigate } from 'react-router-dom'

export default function CourtSchedule() {
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [availableCourts, setAvailableCourts] = useState<CourtType[]>([]);
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const navigate = useNavigate()

  // Fetch all courts
  useEffect(() => {
    CourtService.getAllCourts()
      .then(setCourts)
      .catch(() => setCourts([]));
  }, []);

  // Fetch available courts
  function fetchAvailableCourts(e: React.FormEvent) {
    e.preventDefault();
    CourtService.getAvailableCourts({ courtType: type, date, time: time || undefined })
      .then(setAvailableCourts)
      .catch(() => setAvailableCourts([]));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-8">Court Schedules</h1>
        <button
              onClick={() => navigate('/dashboard')}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Back to dashboard
            </button>
        
        {/* All Courts Section */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-8">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-4">All Courts</h2>
          <ul className="text-gray-300">
            {courts.length === 0 && <li>No courts found.</li>}
            {courts.map((court) => (
          <li key={court._id} className="mb-4">
            <div className="font-bold text-[#a78bfa] capitalize">
              {court.courtType} Court
            </div>
            <div className="text-gray-300 text-sm">
              Available Slots:
              {court.availableSlots && court.availableSlots.length > 0 ? (
                <ul className="ml-4 list-disc">
                  {court.availableSlots.map((slot, idx) => (
                    <li key={idx}>
                      {new Date(slot).toLocaleString(undefined, {
                        weekday: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "numeric",
                        month: "short"
                      })}
                    </li>
                  ))}
                </ul>
              ) : (
                <span> None</span>
              )}
            </div>
          </li>
        ))}
          </ul>
        </div>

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
                        // slot is a simple datetime string
                        return (
                          <li key={index}>
                            {new Date(slot).toLocaleString(undefined, {
                              hour: "2-digit",
                              minute: "2-digit",
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                            })}
                          </li>
                        );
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
    </div>
  );
}