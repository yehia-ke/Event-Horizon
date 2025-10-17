import { useState } from "react";
import { useNavigate } from "react-router-dom";

interface Attendee {
  name: string;
  email: string;
}

export default function VendorBoothApplyPage() {
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [boothSize, setBoothSize] = useState("2x2");
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [location, setLocation] = useState(""); // could integrate with a map component
  const [attendees, setAttendees] = useState<Attendee[]>([{ name: "", email: "" }]);
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAttendeeChange = (index: number, field: "name" | "email", value: string) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
  };

  const addAttendee = () => {
    if (attendees.length < 5) setAttendees([...attendees, { name: "", email: "" }]);
  };

  const removeAttendee = (index: number) => {
    setAttendees(attendees.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setMessage("❌ Please log in first.");
        setLoading(false);
        return;
      }

      const body = {
        eventType: "booth",
        companyName,
        contactPerson,
        contactEmail,
        contactPhone,
        businessDescription,
        boothSize,
        durationWeeks,
        location,
        attendees,
        specialRequirements,
        requestMessage: message,
      };

      const response = await fetch("http://localhost:5000/api/vendorParticipation", {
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
        setMessage("✅ Booth application submitted successfully!");
        setTimeout(() => navigate("/vendor/applications"), 1500);
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-3xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">
          📝 Apply for Booth
        </h1>

        {message && <p className="text-center mb-4 font-semibold text-green-400">{message}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label>Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            />
          </div>

          <div>
            <label>Contact Person</label>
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
              <label>Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
              />
            </div>

            <div>
              <label>Phone</label>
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
            <label>Business Description</label>
            <textarea
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              required
              rows={3}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            ></textarea>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label>Booth Size</label>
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
              <label>Duration (weeks)</label>
              <select
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
              >
                {[1,2,3,4].map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
          </div>

     
           <div>
  <label className="block mb-2">Booth Location</label>
  <div className="grid grid-cols-5 gap-2 mb-2">
    {Array.from({ length: 25 }).map((_, i) => {
      const row = Math.floor(i / 5) + 1;
      const col = (i % 5) + 1;
      const cellId = `R${row}C${col}`;
      return (
        <div
          key={cellId}
          onClick={() => setLocation(cellId)}
          className={`w-12 h-12 flex items-center justify-center border rounded cursor-pointer
            ${location === cellId ? "bg-green-500 text-white" : "bg-[#2a2440] text-gray-300"} 
            hover:bg-green-400 hover:text-white transition`}
        >
          {cellId}
        </div>
      );
    })}
  </div>
  {location && <p>Selected Location: <b>{location}</b></p>}
</div>

          <div>
            <label>Attendees (max 5)</label>
            {attendees.map((att, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Name"
                  value={att.name}
                  onChange={(e) => handleAttendeeChange(i, "name", e.target.value)}
                  className="flex-1 p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={att.email}
                  onChange={(e) => handleAttendeeChange(i, "email", e.target.value)}
                  className="flex-1 p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
                  required
                />
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removeAttendee(i)}
                    className="px-2 bg-red-500 rounded"
                  >
                    ❌
                  </button>
                )}
              </div>
            ))}
            {attendees.length < 5 && (
              <button type="button" onClick={addAttendee} className="px-3 py-1 bg-green-500 rounded">
                + Add Attendee
              </button>
            )}
          </div>

          <div>
            <label>Special Requirements (optional)</label>
            <textarea
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              rows={2}
              className="w-full p-2 rounded bg-[#2a2440] border border-[#3b2a5e]"
            ></textarea>
          </div>

          <div>
            <label>Message (optional)</label>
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
            {loading ? "Submitting..." : "Submit Booth Application"}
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
