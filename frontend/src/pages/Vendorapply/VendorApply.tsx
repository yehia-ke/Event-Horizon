// src/pages/Vendor/VendorApplyPage.tsx
import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";

export default function VendorApplyPage() {
  const { bazaarId } = useParams(); // The event (bazaar) ID from the URL
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [boothSize, setBoothSize] = useState("2x2");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  setLoading(true);

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("❌ Please log in first.");
      setLoading(false);
      return;
    }

    if (!bazaarId) {
      setMessage("❌ Bazaar ID missing.");
      setLoading(false);
      return;
    }

    // Construct request body
    const body = {
      eventId: bazaarId,
      eventType: "bazaar",
      companyName,
      contactPerson,
      contactEmail,
      contactPhone,
      businessDescription,
      boothSize,
      specialRequirements,
      requestMessage: message,
    };

    const response = await fetch(`http://localhost:5000/api/vendors/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage("❌ " + (data.message || "Application failed."));
    } else {
      setMessage("✅ Application submitted successfully!");
      setTimeout(() => navigate("/vendor/applications"), 1500);
    }
  } catch (error) {
    console.error(error);
    setMessage("❌ Something went wrong.");
  } finally {
    setLoading(false);
  }
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-2xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">
          📝 Apply as Vendor
        </h1>

        {message && (
          <p className="text-center mb-4 font-semibold text-green-400">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-2">Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            />
          </div>

          <div>
            <label className="block mb-2">Contact Person</label>
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              required
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2">Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
              />
            </div>

            <div>
              <label className="block mb-2">Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                required
                className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
              />
            </div>
          </div>

          <div>
            <label className="block mb-2">Business Description</label>
            <textarea
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              required
              rows={3}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            ></textarea>
          </div>

          <div>
            <label className="block mb-2">Booth Size</label>
            <select
              value={boothSize}
              onChange={(e) => setBoothSize(e.target.value)}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            >
              <option value="2x2">2x2</option>
              <option value="4x4">4x4</option>
            </select>
          </div>

          <div>
            <label className="block mb-2">Special Requirements (optional)</label>
            <textarea
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              rows={2}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            ></textarea>
          </div>

          <div>
            <label className="block mb-2">Message (optional)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg w-full font-semibold transition"
          >
            {loading ? "Submitting..." : "Submit Application"}
          </button>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full mt-3 text-gray-400 hover:underline"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
