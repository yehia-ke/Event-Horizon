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
          "http://localhost:5000/api/vendorparticipation/all-applicants",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        // Map response to VendorApp interface
        const formatted = res.data.map((a: any) => ({
          _id: a._id,
          companyName: a.companyName,
          eventName: a.eventId?.name || "Unnamed Event",
          location: a.eventId?.location || "Unknown Location",
          type: a.eventType,
          status: a.status,
          startDate: a.eventId?.startDate,
          endDate: a.eventId?.endDate,
          description: a.businessDescription,
        }));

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
        `http://localhost:5000/api/vendorparticipation/${id}/status`,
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
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Vendor Applications</h2>

      {loading ? (
        <p>Loading...</p>
      ) : applications.length === 0 ? (
        <p>No applications found.</p>
      ) : (
        <table className="min-w-full border">
          <thead>
            <tr className="bg-gray-200">
              <th>Company</th>
              <th>Event</th>
              <th>Location</th>
              <th>Type</th>
              <th>Status</th>
              <th>Start</th>
              <th>End</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((a) => (
              <tr key={a._id} className="border-t">
                <td>{a.companyName}</td>
                <td>{a.eventName}</td>
                <td>{a.location}</td>
                <td>{a.type}</td>
                <td className="font-semibold">{a.status}</td>
                <td>{a.startDate ? new Date(a.startDate).toLocaleDateString() : "-"}</td>
                <td>{a.endDate ? new Date(a.endDate).toLocaleDateString() : "-"}</td>
                <td className="space-x-2">
                  <button
                    onClick={() => handleStatusChange(a._id, "accepted")}
                    className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                    disabled={a.status === "accepted"}
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleStatusChange(a._id, "rejected")}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    disabled={a.status === "rejected"}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
