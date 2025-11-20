import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

interface TokenPayload {
  id: string;
  role: string;
  exp: number;
}

export default function CreateBazaarPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [excludedUserTypes, setExcludedUserTypes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // 🔒 Only allow "events_office" role
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const decoded = jwtDecode<TokenPayload>(token);
      if (decoded.role !== "events_office") {
        alert("🚫 You are not authorized to access this page.");
        navigate("/");
      }
    } catch (err) {
      console.error("Token decoding failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📝 Handle form submit
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const token = localStorage.getItem("token");
    if (!token) {
      setError("You must be logged in.");
      return;
    }

    try {
      // Extract user ID from token
      const decoded = jwtDecode<TokenPayload>(token);
      
      const response = await fetch("http://localhost:4000/api/bazaars", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          startDate,
          endDate,
          location,
          description,
          registrationDeadline,
          ownerId: decoded.id,
          excludedUserTypes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Error creating bazaar");
      }

      setSuccess("✅ Bazaar created successfully!");
      setTimeout(() => navigate("/events-office"), 1200);
    } catch (err: unknown) {
      console.error(err);
      setError("❌ Error creating bazaar. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-3xl mx-auto bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">
          🛍️ Create New Bazaar
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Bazaar Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-300 mb-1">Start Date & Time</label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-1">End Date & Time</label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
                required
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
            required
          />

          <textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
            rows={3}
          />

          <div>
            <label className="block text-gray-300 mb-1">Registration Deadline</label>
            <input
              type="datetime-local"
              value={registrationDeadline}
              onChange={(e) => setRegistrationDeadline(e.target.value)}
              className="w-full p-3 rounded-lg bg-[#271E37] text-white border border-[#3b2a5e] focus:ring-2 focus:ring-[#a78bfa]"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2">Exclude User Types (they won't see this bazaar)</label>
            <div className="flex flex-wrap gap-3 mb-2">
              {['student','staff','professor','ta','vendor','events_office','admin'].map(role => (
                <label key={role} className="inline-flex items-center gap-2 bg-[#1a1629] px-3 py-2 rounded-md border border-[#271E37]">
                  <input type="checkbox" checked={excludedUserTypes.includes(role)} onChange={() => {
                    setExcludedUserTypes(prev => prev.includes(role) ? prev.filter(r=>r!==role) : [...prev, role])
                  }} />
                  <span className="text-gray-300 text-sm">{role}</span>
                </label>
              ))}
            </div>
            <p className="text-gray-400 text-sm">Selected roles will not see this bazaar in the events listings.</p>
          </div>

          {error && <p className="text-red-500 font-medium">{error}</p>}
          {success && <p className="text-green-500 font-medium">{success}</p>}

          <div className="flex justify-between mt-6">
            <button
              type="button"
              onClick={() => navigate("/events-office")}
              className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
            >
              ⬅ Back to Dashboard
            </button>

            <button
              type="submit"
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
            >
              ➕ Create Bazaar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
