import { useEffect, useState } from "react";
import CourtService from "../../api/court";
import type { CourtType } from "../../api/court";

export default function CourtSchedule() {
  const [courts, setCourts] = useState<CourtType[]>([]);
  const [availableCourts, setAvailableCourts] = useState<CourtType[]>([]);
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  // Fetch all courts
  useEffect(() => {
    CourtService.getAllCourts()
      .then(setCourts)
      .catch(() => setCourts([]));
  }, []);

  // Fetch available courts
  function fetchAvailableCourts(e: React.FormEvent) {
    e.preventDefault();
    CourtService.getAvailableCourts({ type, date, time: time || undefined })
      .then(setAvailableCourts)
      .catch(() => setAvailableCourts([]));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-8">Court Schedules</h1>
        
        {/* All Courts Section */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mb-8">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-4">All Courts</h2>
          <ul className="text-gray-300">
            {courts.length === 0 && <li>No courts found.</li>}
            {courts.map((court) => (
              <li key={court._id}>
                <span className="font-bold">{court.name}</span> ({court.type})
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
              <li key={court._id}>
                <span className="font-bold">{court.name}</span> ({court.type})
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}