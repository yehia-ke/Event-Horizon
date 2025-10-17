import { useEffect, useState } from "react";
import axios from "axios";

interface VendorApp {
  _id: string;
  companyName: string;
  location: string;
  eventName: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  description?: string;
}

export default function ViewApplicants() {
  const [applications, setApplications] = useState<VendorApp[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchApps = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        if (!token) return console.error("No token found!");

        const res = await axios.get(
          "http://localhost:4000/api/vendorparticipation/all-applicants",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        // Map response to VendorApp interface - backend already formats the data correctly
        const formatted = res.data as VendorApp[];

        setApplications(formatted);
      } catch (err) {
        console.error("Error fetching applications:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchApps();
  }, []);

  const handleStatusChange = async (id: string, newStatus: "accepted" | "rejected") => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return console.error("No token found!");

      await axios.put(
        `http://localhost:4000/api/vendorparticipation/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setApplications((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: newStatus } : a))
      );
    } catch (err) {
      console.error("Error updating application status:", err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Vendor Applications</h1>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          {loading ? (
            <p className="text-gray-300">Loading...</p>
          ) : applications.length === 0 ? (
            <p className="text-gray-300">No applications found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-white">
                <thead>
                  <tr className="bg-[#271E37] border-b border-[#3b2a5e]">
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Company</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Event</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Location</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Type</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Status</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Start</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">End</th>
                    <th className="px-4 py-3 text-left text-[#a78bfa]">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a._id} className="border-b border-[#3b2a5e] hover:bg-[#271E37]/50">
                      <td className="px-4 py-3">{a.companyName}</td>
                      <td className="px-4 py-3">{a.eventName}</td>
                      <td className="px-4 py-3">{a.location}</td>
                      <td className="px-4 py-3">{a.type}</td>
                      <td className="px-4 py-3 font-semibold">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          a.status === 'accepted' ? 'bg-green-600 text-white' :
                          a.status === 'rejected' ? 'bg-red-600 text-white' :
                          'bg-yellow-600 text-white'
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">{a.startDate ? new Date(a.startDate).toLocaleDateString() : "-"}</td>
                      <td className="px-4 py-3">{a.endDate ? new Date(a.endDate).toLocaleDateString() : "-"}</td>
                      <td className="px-4 py-3 space-x-2">
                        <button
                          onClick={() => handleStatusChange(a._id, "accepted")}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded transition-colors duration-200"
                          disabled={a.status === "accepted"}
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleStatusChange(a._id, "rejected")}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition-colors duration-200"
                          disabled={a.status === "rejected"}
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
