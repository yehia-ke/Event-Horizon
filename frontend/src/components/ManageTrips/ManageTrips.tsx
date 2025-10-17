import React, { useEffect, useState } from 'react';
import { getEvents, createTrip, updateTrip } from '../../api/events';
import type { Trip } from '../../api/events';


export function ManageTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [formData, setFormData] = useState<Partial<Trip>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const response = await getEvents();
        setTrips(response.events);
      } catch (error) {
        console.error("Error fetching trips:", error);
        setMessage("Failed to load trips ❌");
      }
    };
    fetchTrips();
  }, []);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateTrip(editingId, formData as Trip);
        setMessage("✅ Trip updated successfully");
      } else {
        await createTrip(formData as Trip);
        setMessage("✅ Trip created successfully");
      }
      setEditingId(null);
      setFormData({});
      const refreshed = await getEvents();
      setTrips(refreshed.events);
    } catch (error: any) {
    console.error("Error saving trip:", error);

    // Check if the backend sent a custom message (like your 'Cannot edit...' one)
    const errorMessage =
      error.response?.data?.message || // for axios-like responses
      error.message || // if your api() helper throws new Error(message)
      "❌ Failed to save trip";

    setMessage(errorMessage);
  }
  };

  return (
    <div className="mt-10 space-y-6">
      <h3 className="text-xl font-semibold text-[#a78bfa]">Trip Management</h3>

      <form onSubmit={handleSubmit} className="space-y-4 bg-[#241b38] p-4 rounded-xl border border-[#3b2f52]">
        <input type="text" placeholder="Event Name"
          value={formData.eventName || ""}
          onChange={(e) => setFormData({ ...formData, eventName: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="text" placeholder="Location"
          value={formData.location || ""}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="number" placeholder="Price"
          value={formData.price || ""}
          onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <textarea placeholder="Description"
          value={formData.description || ""}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="datetime-local" placeholder="Start Time"
          value={formData.startTime || ""}
          onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="datetime-local" placeholder="End Time"
          value={formData.endTime || ""}
          onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="datetime-local" placeholder="Registration Deadline"
          value={formData.registrationDeadline || ""}
          onChange={(e) => setFormData({ ...formData, registrationDeadline: e.target.value })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />
        <input type="number" placeholder="Capacity"
          value={formData.capacity || ""}
          onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
          className="w-full bg-[#1a1629] border border-[#3b2f52] rounded-lg p-2 text-gray-200"
        />

        <button
          type="submit"
          className="bg-[#a78bfa] text-[#1a1629] font-medium px-4 py-2 rounded-lg hover:bg-[#b69efa] transition-colors duration-200"
        >
          {editingId ? "Update Trip" : "Create Trip"}
        </button>
      </form>

      {message && (
        <p className="text-sm text-gray-200 bg-[#2e2541] border border-[#3b2f52] rounded-lg p-2">
          {message}
        </p>
      )}

      <div className="space-y-4">
        {trips.map((trip) => (
          <div
            key={trip._id}
            className="bg-[#1a1629] border border-[#3b2f52] p-4 rounded-lg hover:border-[#a78bfa] transition"
          >
            <h4 className="text-lg font-semibold text-[#a78bfa]">{trip.eventName}</h4>
            <p className="text-gray-300">{trip.location}</p>
            <p className="text-gray-400">Price: ${trip.price}</p>
            <p className="text-gray-400 text-sm">
              From: {new Date(trip.startTime).toLocaleString()} — To: {new Date(trip.endTime).toLocaleString()}
            </p>
            <button
              onClick={() => {
                setEditingId(trip._id || null);
                setFormData(trip);
              }}
              className="mt-2 text-sm bg-[#a78bfa] text-[#1a1629] px-3 py-1 rounded-md"
            >
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
