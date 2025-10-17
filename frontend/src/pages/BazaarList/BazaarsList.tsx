import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import type { JwtPayload } from "jwt-decode";

// 👇 Extend default JwtPayload
interface CustomJwtPayload extends JwtPayload {
  id: string;
  email: string;
  role: string;
}

interface Bazaar {
  _id: string;
  eventName: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  eventType: string;
}

export default function BazaarList() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState<Bazaar[]>([]);
  const [role, setRole] = useState<string>("");
  const [error, setError] = useState("");

  // 🔐 Check user role on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const decoded = jwtDecode<CustomJwtPayload>(token);
      if (decoded.role !== "events_office" && decoded.role !== "vendor") {
        alert("🚫 You are not authorized to access this page.");
        navigate("/");
        return;
      }
      setRole(decoded.role);
    } catch (err) {
      console.error("Token decoding failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📦 Fetch bazaars
  useEffect(() => {
    async function fetchBazaars() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:4000/api/bazaars", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch bazaars");
        const data = await res.json();
        setBazaars(data);
      } catch (err: unknown) {
        console.error(err);
        setError("❌ Failed to load bazaars");
      }
    }
    fetchBazaars();
  }, []);

  // 📝 Vendor Application Page Navigation
  function handleApply(bazaarId: string) {
    navigate(`/vendor/apply/${bazaarId}`);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-8 text-center">
          🛍️ Bazaar List
        </h1>

        {error && (
          <p className="text-red-500 font-semibold text-center mb-6">{error}</p>
        )}

        {bazaars.length === 0 ? (
          <p className="text-center text-gray-400">No bazaars found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bazaars.map((bazaar) => (
              <div
                key={bazaar._id}
                className="bg-[#1a1629] border border-[#3b2a5e] p-6 rounded-xl shadow-lg hover:shadow-[#a78bfa]/40 transition"
              >
                <h2 className="text-2xl font-semibold text-[#a78bfa] mb-2">
                  {bazaar.eventName}
                </h2>
                <p className="text-gray-300 mb-3">{bazaar.description}</p>
                <p className="text-sm text-gray-400">
                  📍 <strong>Location:</strong> {bazaar.location}
                </p>
                <p className="text-sm text-gray-400">
                  🕓 <strong>Start:</strong>{" "}
                  {new Date(bazaar.startTime).toLocaleString()}
                </p>
                <p className="text-sm text-gray-400">
                  🕓 <strong>End:</strong>{" "}
                  {new Date(bazaar.endTime).toLocaleString()}
                </p>
                <p className="text-sm text-gray-400 mb-4">
                  ⏰ <strong>Registration Deadline:</strong>{" "}
                  {new Date(bazaar.registrationDeadline).toLocaleString()}
                </p>

                {/* 🎯 Conditional Buttons */}
                {role === "events_office" ? (
                  <button
                    onClick={() => navigate(`/bazaars/edit/${bazaar._id}`)}
                    className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-2 rounded-lg transition"
                  >
                    ✏️ Edit Bazaar
                  </button>
                ) : role === "vendor" ? (
                  <button
                    onClick={() => handleApply(bazaar._id)}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition"
                  >
                    📝 Apply
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
