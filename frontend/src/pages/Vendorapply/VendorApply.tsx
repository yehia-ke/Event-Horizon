// src/pages/Vendor/VendorApplyPage.tsx
import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";

export default function VendorApplyPage() {
  const { bazaarId } = useParams(); // The event (bazaar) ID from the URL
  const navigate = useNavigate();

  const [boothSize, setBoothSize] = useState("2x2");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [attendees, setAttendees] = useState<Array<{ name: string; email: string; idDocument?: File | null }>>([
    { name: "", email: "", idDocument: null }
  ]);

  const addAttendee = () => {
    if (attendees.length < 5) {
      setAttendees([...attendees, { name: "", email: "", idDocument: null }]);
    }
  };

  const removeAttendee = (index: number) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter((_, i) => i !== index));
    }
  };

  const updateAttendee = (index: number, field: "name" | "email", value: string) => {
    const updatedAttendees = [...attendees];
    updatedAttendees[index][field] = value;
    setAttendees(updatedAttendees);
  };

  const handleFileChange = (index: number, file: File | null) => {
    const updatedAttendees = [...attendees];
    updatedAttendees[index].idDocument = file;
    setAttendees(updatedAttendees);
  };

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

    // ✅ Validate that all attendees have uploaded ID documents
    const missingIds = attendees.filter(att => !att.idDocument);
    if (missingIds.length > 0) {
      setMessage(`❌ All attendees must upload ID documents. Missing IDs for ${missingIds.length} attendee${missingIds.length > 1 ? 's' : ''}.`);
      setLoading(false);
      return;
    }

    // Construct request body (without ID documents)
    const body = {
      eventId: bazaarId,
      eventType: "bazaar",
      boothSize,
      specialRequirements,
      requestMessage: message,
      attendees: attendees.map(att => ({ name: att.name, email: att.email })),
    };

    const response = await fetch('http://localhost:4000/api/vendors/apply', {
      method: "POST",
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to submit application');
    }

    const applicationData = await response.json();
    const applicationId = applicationData._id;

    // Upload ID documents for each attendee who has one
    for (let i = 0; i < attendees.length; i++) {
      const attendee = attendees[i];
      if (attendee.idDocument) {
        const formData = new FormData();
        formData.append('idDocument', attendee.idDocument);
        formData.append('attendeeIndex', i.toString());

        const uploadResponse = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/attendee-id`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData,
        });

        if (!uploadResponse.ok) {
          console.error(`Failed to upload ID for attendee ${i + 1}`);
        }
      }
    }

    setMessage("✅ Application submitted successfully!");
    setTimeout(() => navigate("/vendor"), 1500);
  } catch (error) {
    console.error(error);
    // Handle specific error messages from the backend
    if (error instanceof Error && error.message) {
      setMessage(`❌ ${error.message}`);
    } else {
      setMessage("❌ Something went wrong.");
    }
  } finally {
    setLoading(false);
  }
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-2xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">
          📝 Apply to Join Bazaar
        </h1>
        <p className="text-gray-300 text-center mb-6">
          Required: Attendees list and booth size. Your vendor information will be automatically included.
        </p>

        {message && (
          <p className="text-center mb-4 font-semibold text-green-400">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block mb-2">Booth Size *</label>
            <select
              value={boothSize}
              onChange={(e) => setBoothSize(e.target.value)}
              required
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

          {/* Attendees Section */}
          <div>
            <label className="block mb-2">Attendees * (Max 5 people)</label>
            <p className="text-xs text-gray-400 mb-3">Provide name, email, and upload ID documents for each attendee. <span className="text-red-400 font-semibold">ID documents are REQUIRED before payment.</span></p>
            {attendees.map((attendee, index) => (
              <div key={index} className="mb-4 p-4 bg-[#2a2440] rounded-lg border border-[#3b2a5e]">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-sm font-medium">Attendee {index + 1}</h4>
                  {attendees.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAttendee(index)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={attendee.name}
                      onChange={(e) => updateAttendee(index, "name", e.target.value)}
                      required
                      className="w-full p-2 rounded bg-[#1a1629] border border-[#3b2a5e]"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={attendee.email}
                      onChange={(e) => updateAttendee(index, "email", e.target.value)}
                      required
                      className="w-full p-2 rounded bg-[#1a1629] border border-[#3b2a5e]"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-xs text-gray-400">ID Document <span className="text-red-400">*</span> (Required before payment)</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => handleFileChange(index, e.target.files?.[0] || null)}
                      className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#a78bfa] file:text-white hover:file:bg-[#8b5cf6] file:cursor-pointer"
                    />
                    <p className="text-xs text-gray-500 mt-1">Accepted formats: JPG, PNG, PDF (Max 5MB)</p>
                    {attendee.idDocument && (
                      <p className="text-xs text-green-400 mt-1">✓ {attendee.idDocument.name}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {attendees.length < 5 && (
              <button
                type="button"
                onClick={addAttendee}
                className="bg-[#3b2a5e] hover:bg-[#4c357d] text-white px-4 py-2 rounded-lg transition"
              >
                + Add Another Attendee
              </button>
            )}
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
