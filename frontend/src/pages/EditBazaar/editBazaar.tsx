import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios, { AxiosError } from "axios";

interface BazaarFormData {
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  description: string;
}

export default function EditBazaar() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<BazaarFormData>({
    name: "",
    location: "",
    startDate: "",
    endDate: "",
    registrationDeadline: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // ✅ Fetch existing bazaar data (use GET, not PUT)
  useEffect(() => {
    async function fetchBazaar() {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:4000/api/bazaars/${id}`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
          },
        });

        setFormData({
          name: res.data.eventName || "",
          location: res.data.location || "",
          startDate: res.data.startTime || "",
          endDate: res.data.endTime || "",
          registrationDeadline: res.data.registrationDeadline || "",
          description: res.data.description || "",
        });
      } catch (err) {
        console.error("Error fetching bazaar:", err);
        setMessage("⚠️ Failed to load bazaar details.");
      } finally {
        setLoading(false);
      }
    }
    fetchBazaar();
  }, [id]);

  // ✅ Handle field changes
  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  // ✅ Submit updated data
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setMessage("❌ You must be logged in as event staff to edit a bazaar.");
        return;
      }

      // Transform form data to match Event schema field names
      const updateData = {
        eventName: formData.name,
        startTime: formData.startDate,
        endTime: formData.endDate,
        location: formData.location,
        registrationDeadline: formData.registrationDeadline,
        description: formData.description,
      };

      console.log('Sending update data:', updateData);

      const res = await axios.put(
        `http://localhost:4000/api/bazaars/${id}`,
        updateData,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 200) {
        alert("✅ Bazaar updated successfully!");
        navigate("/events");
      } else {
        setMessage("⚠️ Unexpected server response. Try again.");
      }
    } catch (err) {
      const error = err as AxiosError;
      console.error("Error updating bazaar:", error.response?.data || error.message);

      if (error.response?.status === 403) {
        setMessage("🚫 You are not authorized to edit this bazaar.");
      } else if (error.response?.status === 401) {
        setMessage("❌ Invalid or expired session. Please log in again.");
      } else if (error.response?.status === 400) {
        setMessage("⚠️ This bazaar has already started and cannot be edited.");
      } else {
        setMessage("❌ Error updating bazaar. Please try again.");
      }
    }
  }

  if (loading) return <p className="text-white p-6">Loading...</p>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-3xl mx-auto bg-[#1a1629] bg-opacity-95 p-8 rounded-xl shadow-xl border border-[#271E37]">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6">Edit Bazaar</h1>

        {message && <p className="text-gray-300 mb-4">{message}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-300 mb-1">Name</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Location</label>
            <input
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-300 mb-1">Start Date & Time</label>
              <input
                type="datetime-local"
                name="startDate"
                value={formData.startDate ? new Date(formData.startDate).toISOString().slice(0, 16) : ""}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-1">End Date & Time</label>
              <input
                type="datetime-local"
                name="endDate"
                value={formData.endDate ? new Date(formData.endDate).toISOString().slice(0, 16) : ""}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Registration Deadline</label>
            <input
              type="datetime-local"
              name="registrationDeadline"
              value={formData.registrationDeadline ? new Date(formData.registrationDeadline).toISOString().slice(0, 16) : ""}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-1">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-2 rounded-md bg-[#271E37] text-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-[#a78bfa] hover:bg-[#8b6de2] text-white px-6 py-2 rounded-md transition"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
