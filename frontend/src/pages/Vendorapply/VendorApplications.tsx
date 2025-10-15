import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import type { JwtPayload } from "jwt-decode";

// ✅ Extend JwtPayload
interface CustomJwtPayload extends JwtPayload {
  id: string;
  role: string;
}

interface Application {
  bazaarId: string;
  bazaarName: string;
  location: string;
  startDate: string;
  endDate: string;
  status: string;
}

export default function VendorApplications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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
       const res = await fetch("http://localhost:5000/api/vendors/my-applications", {
  headers: { Authorization: `Bearer ${token}` },
});


        if (!res.ok) throw new Error("Failed to fetch applications");
        const data = await res.json();
        setApplications(data);
      } catch (err: any) {
        console.error(err);
        setError("❌ Failed to load applications");
      } finally {
        setLoading(false);
      }
    }
    fetchApplications();
  }, []);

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

        {error && (
          <p className="text-red-500 font-semibold text-center mb-6">{error}</p>
        )}

        {applications.length === 0 ? (
          <p className="text-center text-gray-400">
            You haven’t applied to any bazaars yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {applications.map((app) => (
              <div
                key={app.bazaarId}
                className="bg-[#1a1629] border border-[#3b2a5e] p-6 rounded-xl shadow-lg hover:shadow-[#a78bfa]/40 transition"
              >
                <h2 className="text-xl font-semibold text-[#a78bfa] mb-2">
                  {app.bazaarName}
                </h2>
                <p className="text-sm text-gray-400 mb-2">
                  📍 {app.location}
                </p>
                <p className="text-gray-300">
                  🗓️ {new Date(app.startDate).toLocaleDateString()} –{" "}
                  {new Date(app.endDate).toLocaleDateString()}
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
