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

export default function VendorBazaarsList() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState<Bazaar[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // 🔐 Check user role on mount - Only allow vendors
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const decoded = jwtDecode<CustomJwtPayload>(token);
      if (decoded.role !== "vendor") {
        alert("🚫 You are not authorized to access this page.");
        navigate("/unauthorized");
        return;
      }
    } catch (err) {
      console.error("Token decoding failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📦 Fetch upcoming bazaars
  useEffect(() => {
    async function fetchBazaars() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:4000/api/bazaars", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch bazaars");
        const data = await res.json();
        
        // Filter for upcoming bazaars only
        const upcomingBazaars = data.filter((bazaar: Bazaar) => 
          new Date(bazaar.startTime) >= new Date()
        );
        
        setBazaars(upcomingBazaars);
      } catch (err: unknown) {
        console.error(err);
        setError("❌ Failed to load bazaars");
      } finally {
        setLoading(false);
      }
    }
    fetchBazaars();
  }, []);

  // 📝 Navigate to vendor application page
  function handleApply(bazaarId: string) {
    navigate(`/vendor/apply/${bazaarId}`);
  }

  // 🏠 Navigate back to vendor dashboard
  function handleBackToDashboard() {
    navigate('/vendor');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">
            🛍️ Upcoming Bazaars
          </h1>
          <button
            onClick={handleBackToDashboard}
            className="bg-[#4f46e5] hover:bg-[#4338ca] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            ← Back to Dashboard
          </button>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          {loading ? (
            <div className="text-center text-gray-300">
              <p>Loading bazaars...</p>
            </div>
          ) : error ? (
            <p className="text-red-500 font-semibold text-center mb-6">{error}</p>
          ) : bazaars.length === 0 ? (
            <div className="text-center text-gray-400">
              <p>No upcoming bazaars found.</p>
              <p className="text-sm mt-2">Check back later for new opportunities!</p>
            </div>
          ) : (
            <>
              <p className="text-gray-300 mb-6">
                Discover upcoming bazaars and apply to showcase your products. Click on any bazaar to submit your application.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {bazaars.map((bazaar) => (
                  <div
                    key={bazaar._id}
                    className="bg-[#271E37] border border-[#3b2a5e] p-6 rounded-xl shadow-lg hover:shadow-[#a78bfa]/40 transition-all duration-300 hover:border-[#a78bfa]/50"
                  >
                    <h2 className="text-xl font-semibold text-[#a78bfa] mb-3">
                      {bazaar.eventName}
                    </h2>
                    <p className="text-gray-300 mb-4 text-sm line-clamp-3">
                      {bazaar.description}
                    </p>
                    
                    <div className="space-y-2 mb-4">
                      <p className="text-sm text-gray-400 flex items-center">
                        <span className="text-[#a78bfa] mr-2">📍</span>
                        <strong>Location:</strong> <span className="ml-1">{bazaar.location}</span>
                      </p>
                      <p className="text-sm text-gray-400 flex items-center">
                        <span className="text-[#a78bfa] mr-2">🕓</span>
                        <strong>Start:</strong> 
                        <span className="ml-1">{new Date(bazaar.startTime).toLocaleDateString()}</span>
                      </p>
                      <p className="text-sm text-gray-400 flex items-center">
                        <span className="text-[#a78bfa] mr-2">🕓</span>
                        <strong>End:</strong> 
                        <span className="ml-1">{new Date(bazaar.endTime).toLocaleDateString()}</span>
                      </p>
                      <p className="text-sm text-gray-400 flex items-center">
                        <span className="text-[#a78bfa] mr-2">⏰</span>
                        <strong>Application Deadline:</strong>
                        <span className="ml-1 text-yellow-400">
                          {new Date(bazaar.registrationDeadline).toLocaleDateString()}
                        </span>
                      </p>
                    </div>

                    {/* Application Status Check */}
                    {new Date(bazaar.registrationDeadline) < new Date() ? (
                      <div className="text-center">
                        <span className="inline-block px-4 py-2 bg-red-600/20 text-red-400 rounded-lg text-sm font-medium">
                          Application Deadline Passed
                        </span>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleApply(bazaar._id)}
                        className="w-full bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
                      >
                        📝 Apply Now
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}