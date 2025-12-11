import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import axios, { AxiosError } from "axios";

const lightPalette = {
  pageBackground: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
  cardBackground: "rgba(255, 255, 255, 0.94)",
  cardBorder: "1px solid rgba(16, 185, 129, 0.22)",
  cardShadow: "0 28px 50px rgba(16, 185, 129, 0.16)",
  heading: "#047857",
  label: "#0f766e",
  text: "#1f2937",
  mutedText: "#4b5563",
  feedback: "#0f172a",
  inputBackground: "#ffffff",
  inputBorder: "1px solid rgba(16, 185, 129, 0.28)",
  inputShadow: "0 8px 24px rgba(16, 185, 129, 0.12)",
  buttonGradient: "linear-gradient(135deg, #34d399 0%, #059669 100%)",
  buttonHover: "linear-gradient(135deg, #22c55e 0%, #047857 100%)",
  buttonText: "#ffffff"
};

const darkPalette = {
  pageBackground: "linear-gradient(to bottom right, #271E37, #1a1629)",
  cardBackground: "#1a1629",
  cardBorder: "1px solid #271E37",
  cardShadow: "0 24px 45px rgba(24, 16, 40, 0.55)",
  heading: "#a78bfa",
  label: "#d1d5db",
  text: "#d1d5db",
  mutedText: "#9ca3af",
  feedback: "#e5e7eb",
  inputBackground: "#271E37",
  inputBorder: "1px solid #3b2f52",
  inputShadow: "none",
  buttonGradient: "linear-gradient(135deg, #a78bfa 0%, #8b6de2 100%)",
  buttonHover: "linear-gradient(135deg, #8b6de2 0%, #6d4dd6 100%)",
  buttonText: "#ffffff"
};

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
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const palette = isLight ? lightPalette : darkPalette;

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

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 transition-colors duration-300"
        style={{ background: palette.pageBackground }}
      >
        <p style={{ color: palette.text, fontWeight: 600 }}>Loading...</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen p-6 transition-colors duration-300"
      style={{ background: palette.pageBackground }}
    >
      <div
        className="max-w-3xl mx-auto rounded-2xl p-8 transition-all duration-300"
        style={{
          background: palette.cardBackground,
          border: palette.cardBorder,
          boxShadow: palette.cardShadow
        }}
      >
        <h1
          className="text-3xl font-bold mb-6"
          style={{ color: palette.heading }}
        >
          Edit Bazaar
        </h1>

        {message && (
          <p className="mb-4 text-sm font-medium" style={{ color: palette.feedback }}>
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
              Name
            </label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-lg transition-all duration-200"
              style={{
                background: palette.inputBackground,
                color: palette.text,
                border: palette.inputBorder,
                boxShadow: palette.inputShadow
              }}
              required
            />
          </div>

          <div>
            <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
              Location
            </label>
            <input
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-lg transition-all duration-200"
              style={{
                background: palette.inputBackground,
                color: palette.text,
                border: palette.inputBorder,
                boxShadow: palette.inputShadow
              }}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                name="startDate"
                value={formData.startDate ? new Date(formData.startDate).toISOString().slice(0, 16) : ""}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg transition-all duration-200"
                style={{
                  background: palette.inputBackground,
                  color: palette.text,
                  border: palette.inputBorder,
                  boxShadow: palette.inputShadow
                }}
                required
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
                End Date & Time
              </label>
              <input
                type="datetime-local"
                name="endDate"
                value={formData.endDate ? new Date(formData.endDate).toISOString().slice(0, 16) : ""}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg transition-all duration-200"
                style={{
                  background: palette.inputBackground,
                  color: palette.text,
                  border: palette.inputBorder,
                  boxShadow: palette.inputShadow
                }}
                required
              />
            </div>
          </div>

          <div>
            <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
              Registration Deadline
            </label>
            <input
              type="datetime-local"
              name="registrationDeadline"
              value={formData.registrationDeadline ? new Date(formData.registrationDeadline).toISOString().slice(0, 16) : ""}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-lg transition-all duration-200"
              style={{
                background: palette.inputBackground,
                color: palette.text,
                border: palette.inputBorder,
                boxShadow: palette.inputShadow
              }}
              required
            />
          </div>

          <div>
            <label className="block mb-1 text-sm font-semibold" style={{ color: palette.label }}>
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-3 rounded-lg transition-all duration-200"
              style={{
                background: palette.inputBackground,
                color: palette.text,
                border: palette.inputBorder,
                boxShadow: palette.inputShadow
              }}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 rounded-lg font-semibold tracking-wide transition-transform duration-200"
              style={{
                backgroundImage: palette.buttonGradient,
                color: palette.buttonText,
                boxShadow: isLight
                  ? "0 14px 28px rgba(16, 185, 129, 0.18)"
                  : "0 10px 24px rgba(67, 56, 202, 0.35)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundImage = palette.buttonHover;
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundImage = palette.buttonGradient;
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
