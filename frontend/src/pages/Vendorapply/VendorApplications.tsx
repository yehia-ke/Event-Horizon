import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import type { JwtPayload } from "jwt-decode";

// ✅ Extend JwtPayload to include vendor info
interface CustomJwtPayload extends JwtPayload {
  id: string;
  role: string;
}

// ✅ Application interface based on your backend vendorparticipation model
interface Application {
  _id: string;
  eventId: {
    _id: string;
    eventName?: string;
    location?: string;
    startTime?: string;
    endTime?: string;
  };
  eventType: string;
  companyName: string;
  contactPerson: string;
  status: string;
  createdAt: string;
}

export default function VendorApplications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // ✅ Filter state: "accepted" or "pendingOrRejected"
  const [filter, setFilter] = useState<"accepted" | "pendingOrRejected">("accepted");

  // 🔐 Ensure vendor access
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const decoded = jwtDecode<CustomJwtPayload>(token);
      if (decoded.role !== "vendor") {
        alert("🚫 Only vendors can access this page.");
        navigate("/");
        return;
      }
    } catch (err) {
      console.error("Token decode failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📦 Fetch vendor applications
  useEffect(() => {
    async function fetchApplications() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:4000/api/vendors/my-applications", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error("Failed to fetch applications");
        const data = await res.json();
        setApplications(data);
      } catch (err: unknown) {
        console.error(err);
        setError("❌ Failed to load applications");
      } finally {
        setLoading(false);
      }
    }

    fetchApplications();
  }, []);

  // ✅ Filtered applications based on current filter
  const filteredApplications = applications.filter((app) => {
    if (filter === "accepted") return app.status === "accepted";
    return app.status !== "accepted"; // pending or rejected
  });

  if (loading)
    return (
      <div className="flex justify-center items-center min-h-screen text-white">
        Loading applications...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">
            🗂️ My Bazaar Applications
          </h1>
          <button
            onClick={() => navigate("/vendor/home")}
            className="bg-[#3b2a5e] hover:bg-[#4c357d] text-white px-4 py-2 rounded-lg transition font-medium"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* ✅ Filter buttons */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setFilter("accepted")}
            className={`px-4 py-2 rounded-lg font-medium ${
              filter === "accepted" ? "bg-green-500 text-white" : "bg-gray-700"
            }`}
          >
            Accepted
          </button>
          <button
            onClick={() => setFilter("pendingOrRejected")}
            className={`px-4 py-2 rounded-lg font-medium ${
              filter === "pendingOrRejected" ? "bg-red-500 text-white" : "bg-gray-700"
            }`}
          >
            Pending / Rejected
          </button>
        </div>

        {error && (
          <p className="text-red-500 font-semibold text-center mb-6">{error}</p>
        )}

        {filteredApplications.length === 0 ? (
          <p className="text-center text-gray-400">
            No applications found for this filter.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredApplications.map((app) => (
              <div
                key={app._id}
                className="bg-[#1a1629] border border-[#3b2a5e] p-6 rounded-xl shadow-lg hover:shadow-[#a78bfa]/40 transition"
              >
                <h2 className="text-xl font-semibold text-[#a78bfa] mb-2">
                  {app.eventId?.eventName || "Unnamed Event"}
                </h2>
                <p className="text-sm text-gray-400 mb-2">
                  📍 {app.eventId?.location || "Unknown Location"}
                </p>
                <p className="text-gray-300">
                  🗓️{" "}
                  {app.eventId?.startTime
                    ? new Date(app.eventId.startTime).toLocaleDateString()
                    : "N/A"}{" "}
                  –{" "}
                  {app.eventId?.endTime
                    ? new Date(app.eventId.endTime).toLocaleDateString()
                    : "N/A"}
                </p>
                <p className="text-gray-400 mt-2">
                  🏢 {app.companyName} — 👤 {app.contactPerson}
                </p>
                <p
                  className={`font-semibold mt-3 ${
                    app.status === "accepted"
                      ? "text-green-400"
                      : app.status === "rejected"
                      ? "text-red-400"
                      : "text-yellow-400"
                  }`}
                >
                  Status: {app.status.toUpperCase()}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Submitted: {new Date(app.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
