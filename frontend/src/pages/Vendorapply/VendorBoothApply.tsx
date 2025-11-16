import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/client";

interface Attendee {
  name: string;
  email: string;
}

interface VendorBoothApplyPageProps {
  onSuccess?: () => void;
}

export default function VendorBoothApplyPage({ onSuccess }: VendorBoothApplyPageProps) {
  const navigate = useNavigate();

  const [boothSize, setBoothSize] = useState("2x2");
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [location, setLocation] = useState("");
  const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([{ name: "", email: "" }]);
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate relative position (0-1 range)
    const relativeX = (x / rect.width * 100).toFixed(2);
    const relativeY = (y / rect.height * 100).toFixed(2);
    
    setClickPosition({ x, y });
    setLocation(`X${relativeX}Y${relativeY}`);
  };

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
        setStatusMessage("❌ Please log in first.");
        setLoading(false);
        return;
      }

      // Validate required fields
      if (!location) {
        setStatusMessage("❌ Please select a booth location.");
        setLoading(false);
        return;
      }

      if (attendees.some(att => !att.name || !att.email)) {
        setStatusMessage("❌ Please fill in all attendee details.");
        setLoading(false);
        return;
      }

      const body = {
        eventType: "booth",
        boothSize,
        durationWeeks,
        location,
        attendees,
        specialRequirements,
        requestMessage: requestMessage,
      };

      await api('/api/vendors/apply', {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      setStatusMessage("✅ Booth application submitted successfully!");
      
      // Call onSuccess callback if provided (for modal), otherwise navigate
      if (onSuccess) {
        setTimeout(() => onSuccess(), 1500);
      } else {
        setTimeout(() => navigate("/vendor"), 1500);
      }
    } catch (error) {
      console.error(error);
      if (error instanceof Error && error.message) {
        setStatusMessage(`❌ ${error.message}`);
      } else {
        setStatusMessage("❌ Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6 text-white">
      <div className="max-w-3xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl">
        <h1 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">
          🏠 Apply for Platform Booth
        </h1>
        
        <div className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-4 mb-6">
          <p className="text-gray-300 text-sm">
            <strong>Note:</strong> Your company information will be automatically included with this application. 
            Please fill in the booth-specific details below.
          </p>
        </div>

        {statusMessage && (
          <div className={`text-center mb-4 font-semibold p-3 rounded-lg ${
            statusMessage.includes("✅") 
              ? "bg-green-500/20 text-green-400 border border-green-500/30" 
              : "bg-red-500/20 text-red-400 border border-red-500/30"
          }`}>
            {statusMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-300">Booth Size *</label>
              <select
                value={boothSize}
                onChange={(e) => setBoothSize(e.target.value)}
                required
                className="w-full p-3 rounded-lg bg-[#2a2440] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
              >
                <option value="2x2">2x2 meters</option>
                <option value="4x4">4x4 meters</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-300">Duration *</label>
              <select
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                required
                className="w-full p-3 rounded-lg bg-[#2a2440] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
              >
                {[1,2,3,4].map(w => <option key={w} value={w}>{w} week{w > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>

     
          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Booth Location *</label>
            <p className="text-xs text-gray-400 mb-3">Click on the map to select your preferred booth location</p>
            <div className="bg-[#1a1629] border border-[#3b2a5e] rounded-lg p-4">
              <div 
                className="relative cursor-crosshair border-2 border-[#3b2a5e] rounded-lg overflow-hidden"
                onClick={handleMapClick}
                style={{ 
                  backgroundImage: 'url(/map-of-platform.png)',
                  backgroundSize: 'contain',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                  minHeight: '400px',
                  maxHeight: '600px',
                  aspectRatio: 'auto'
                }}
              >
                <img 
                  src="/map-of-platform.png" 
                  alt="Platform Map" 
                  className="w-full h-auto opacity-0 pointer-events-none"
                  style={{ minHeight: '400px' }}
                />
                
                {/* Marker for selected position */}
                {clickPosition && (
                  <div
                    className="absolute w-6 h-6 -ml-3 -mt-3 pointer-events-none"
                    style={{ 
                      left: `${clickPosition.x}px`, 
                      top: `${clickPosition.y}px` 
                    }}
                  >
                    <div className="relative w-full h-full">
                      <div className="absolute inset-0 bg-[#a78bfa] rounded-full animate-ping opacity-75"></div>
                      <div className="absolute inset-0 bg-[#a78bfa] rounded-full border-2 border-white"></div>
                    </div>
                  </div>
                )}
              </div>
              
              {location && (
                <div className="mt-3 p-3 bg-[#2a2440] rounded-lg border border-[#a78bfa]">
                  <p className="text-center text-[#a78bfa] font-medium">
                    ✅ Selected Location: <strong>{location}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLocation("");
                      setClickPosition(null);
                    }}
                    className="mt-2 w-full text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    Clear Selection
                  </button>
                </div>
              )}
              
              {!location && (
                <p className="mt-3 text-center text-gray-400 text-sm">
                  Click anywhere on the map to select your booth location
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Attendees * (Max 5 people)</label>
            {attendees.map((att, i) => (
              <div key={i} className="mb-4 p-4 bg-[#2a2440] rounded-lg border border-[#3b2a5e]">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-sm font-medium text-white">Attendee {i + 1}</h4>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => removeAttendee(i)}
                      className="text-red-400 hover:text-red-300 text-sm font-medium"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={att.name}
                    onChange={(e) => handleAttendeeChange(i, "name", e.target.value)}
                    required
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={att.email}
                    onChange={(e) => handleAttendeeChange(i, "email", e.target.value)}
                    required
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
                  />
                </div>
              </div>
            ))}
            {attendees.length < 5 && (
              <button
                type="button"
                onClick={addAttendee}
                className="bg-[#3b2a5e] hover:bg-[#4c357d] text-white px-4 py-2 rounded-lg transition font-medium"
              >
                + Add Another Attendee
              </button>
            )}
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Special Requirements (optional)</label>
            <textarea
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              rows={3}
              placeholder="Any special setup requirements, equipment needs, etc."
              className="w-full p-3 rounded-lg bg-[#2a2440] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
            ></textarea>
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-300">Message (optional)</label>
            <textarea
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              rows={3}
              placeholder="Additional message or information for the events office"
              className="w-full p-3 rounded-lg bg-[#2a2440] border border-[#3b2a5e] text-white focus:ring-2 focus:ring-[#a78bfa] focus:border-transparent"
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg w-full font-semibold transition"
          >
            {loading ? "Submitting..." : "Submit Booth Application"}
          </button>

          <button
            type="button"
            onClick={() => onSuccess ? onSuccess() : navigate(-1)}
            className="w-full mt-3 text-gray-400 hover:text-gray-300 underline transition"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
