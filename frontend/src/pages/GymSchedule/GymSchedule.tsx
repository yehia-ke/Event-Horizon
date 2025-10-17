import React, { useEffect, useState } from 'react';

interface Session {
  _id: string;
  startDate: string;
  duration: number;
  sessionType: string;
  participants: any[];
  maxParticipants: number;
}

const GymSchedule: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [month, setMonth] = useState('2025-10');

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const response = await fetch(`/api/sessions?month=${month}`);
        if (!response.ok) throw new Error('Failed to fetch sessions');
        const data = await response.json();
        setSessions(data.sessions);
      } catch (error) {
        console.error(error);
      }
    };

    fetchSessions();
  }, [month]);

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Gym Schedule - {month}</h1>

      {/* Month selector */}
      <div className="mb-4">
        <label className="mr-2 font-medium">Select month:</label>
        <input 
          type="month" 
          value={month} 
          onChange={e => setMonth(e.target.value)}
          className="border rounded px-2 py-1"
        />
      </div>

      {/* Session table */}
      <table className="w-full border-collapse shadow-sm">
        <thead>
          <tr className="bg-blue-900 text-white">
            <th className="border px-4 py-2 text-left">Session Type</th>
            <th className="border px-4 py-2 text-left">Date & Time</th>
            <th className="border px-4 py-2 text-left">Duration (h)</th>
            <th className="border px-4 py-2 text-left">Spots Left</th>
          </tr>
        </thead>
        <tbody>
          {sessions.length === 0 && (
            <tr>
              <td colSpan={4} className="border px-4 py-2 text-center">No sessions available this month</td>
            </tr>
          )}
          {sessions.map(s => (
            <tr key={s._id} className="hover:bg-gray-600">
              <td className="border px-4 py-2">{s.sessionType}</td>
              <td className="border px-4 py-2">{new Date(s.startDate).toLocaleString()}</td>
              <td className="border px-4 py-2">{s.duration}</td>
              <td className="border px-4 py-2">{s.maxParticipants - s.participants.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default GymSchedule;
