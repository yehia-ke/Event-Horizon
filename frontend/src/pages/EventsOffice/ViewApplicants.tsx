import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { api } from '../../api/client'

// Typed Vendor Application shape used by the page
interface VendorApp {
  _id: string
  companyName?: string
  eventType?: string
  eventId?: { eventName?: string; location?: string; startTime?: string; endTime?: string }
  boothSize?: string
  requestedSize?: string
  durationWeeks?: number
  location?: string
  contactPerson?: string
  contactEmail?: string
  contactPhone?: string
  attendees?: { name: string; email?: string }[]
  specialRequirements?: string
  requestMessage?: string
  businessDescription?: string
  responseMessage?: string
  reviewedBy?: { email?: string; role?: string; adminName?: string }
  reviewedAt?: string
  createdAt?: string
  updatedAt?: string
  status?: string
}

export default function ViewApplicants() {
  const [applications, setApplications] = useState<VendorApp[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchApps = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        if (!token) return console.error("No token found!");

        const res = await axios.get(
          "http://localhost:4000/api/vendorapplications/all-applicants",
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
        `http://localhost:4000/api/vendorapplications/${id}/status`,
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
          <div className="flex space-x-3">
            <button
              onClick={async () => {
                try {
                  setCreating(true);
                  // Create polls by auto-grouping pending booth applications
                  await api('/api/polls/create-from-apps', { method: 'POST' });
                  // After creation, redirect to polls view
                  navigate('/events-office/polls');
                } catch (err) {
                  console.error('Error creating polls:', err);
                  alert('Error creating polls: ' + (err as Error).message);
                } finally {
                  setCreating(false);
                }
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create Polls'}
            </button>

            <button
              onClick={() => navigate('/events-office/polls')}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded"
            >
              View Polls
            </button>
          </div>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          {loading ? (
            <p className="text-gray-300">Loading...</p>
          ) : applications.length === 0 ? (
            <p className="text-gray-300">No applications found.</p>
          ) : (
            <div className="space-y-4">
              {applications.map((a) => (
                <div key={a._id} className="bg-[#271E37] bg-opacity-60 rounded-lg p-6 border border-[#3b2a5e]">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-[#a78bfa] mb-2">
                        {a.companyName || 'Unknown Company'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        {/* Basic Application Info */}
                        <div>
                          <p className="text-gray-400">Application Type:</p>
                          <p className="text-white font-medium">{a.eventType}</p>
                        </div>
                        
                        {/* Event Information */}
                        {a.eventId && (
                          <>
                            <div>
                              <p className="text-gray-400">Event:</p>
                              <p className="text-white font-medium">{a.eventId.eventName}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Event Location:</p>
                              <p className="text-white font-medium">{a.eventId.location}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Event Start:</p>
                              <p className="text-white font-medium">
                                {new Date(a.eventId.startTime).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-400">Event End:</p>
                              <p className="text-white font-medium">
                                {new Date(a.eventId.endTime).toLocaleDateString()}
                              </p>
                            </div>
                          </>
                        )}
                        
                        {/* Booth Details */}
                        {a.eventType === 'bazaar' && a.boothSize && (
                          <div>
                            <p className="text-gray-400">Booth Size:</p>
                            <p className="text-white font-medium">{a.boothSize}</p>
                          </div>
                        )}
                        
                        {a.eventType === 'booth' && (
                          <>
                            {a.requestedSize && (
                              <div>
                                <p className="text-gray-400">Requested Size:</p>
                                <p className="text-white font-medium">{a.requestedSize}</p>
                              </div>
                            )}
                            {a.durationWeeks && (
                              <div>
                                <p className="text-gray-400">Duration:</p>
                                <p className="text-white font-medium">{a.durationWeeks} weeks</p>
                              </div>
                            )}
                            {a.location && (
                              <div>
                                <p className="text-gray-400">Booth Location:</p>
                                <p className="text-white font-medium">{a.location}</p>
                              </div>
                            )}
                          </>
                        )}
                        
                        {/* Contact Information */}
                        <div>
                          <p className="text-gray-400">Contact Person:</p>
                          <p className="text-white font-medium">{a.contactPerson || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Contact Email:</p>
                          <p className="text-white font-medium">{a.contactEmail || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Contact Phone:</p>
                          <p className="text-white font-medium">{a.contactPhone || 'N/A'}</p>
                        </div>
                        
                        {/* Application Date */}
                        <div>
                          <p className="text-gray-400">Applied:</p>
                          <p className="text-white font-medium">
                            {new Date(a.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      {/* Attendees */}
                      {a.attendees && a.attendees.length > 0 && (
                        <div className="mt-4">
                          <p className="text-gray-400 mb-2">Attendees ({a.attendees.length}):</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {a.attendees.map((attendee, index) => (
                              <div key={index} className="bg-[#1a1629] p-2 rounded text-sm">
                                <p className="text-white font-medium">{attendee.name}</p>
                                <p className="text-gray-400">{attendee.email}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Special Requirements & Messages */}
                      {a.specialRequirements && (
                        <div className="mt-4">
                          <p className="text-gray-400">Special Requirements:</p>
                          <p className="text-white bg-[#1a1629] p-2 rounded mt-1">{a.specialRequirements}</p>
                        </div>
                      )}
                      
                      {a.requestMessage && (
                        <div className="mt-4">
                          <p className="text-gray-400">Request Message:</p>
                          <p className="text-white bg-[#1a1629] p-2 rounded mt-1">{a.requestMessage}</p>
                        </div>
                      )}
                      
                      {/* Business Description */}
                      {a.businessDescription && (
                        <div className="mt-4">
                          <p className="text-gray-400">Business Description:</p>
                          <p className="text-white bg-[#1a1629] p-2 rounded mt-1">{a.businessDescription}</p>
                        </div>
                      )}
                      
                      {/* Admin Response */}
                      {a.responseMessage && (
                        <div className="mt-4">
                          <p className="text-gray-400">Admin Response:</p>
                          <p className="text-white bg-[#1a1629] p-2 rounded mt-1">{a.responseMessage}</p>
                        </div>
                      )}
                      
                      {a.reviewedBy && a.reviewedAt && (
                        <div className="mt-4 text-sm text-gray-400">
                          Reviewed by {a.reviewedBy.adminName || a.reviewedBy.email} on{' '}
                          {new Date(a.reviewedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    
                    {/* Status and Actions */}
                    <div className="flex flex-col items-end space-y-3 ml-6">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        a.status === 'accepted' ? 'bg-green-600 text-white' :
                        a.status === 'rejected' ? 'bg-red-600 text-white' :
                        'bg-yellow-600 text-white'
                      }`}>
                        {a.status.toUpperCase()}
                      </span>
                      
                      <div className="space-y-2">
                        <button
                          onClick={() => handleStatusChange(a._id, "accepted")}
                          className="block w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded transition-colors duration-200 disabled:opacity-50"
                          disabled={a.status === "accepted"}
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleStatusChange(a._id, "rejected")}
                          className="block w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors duration-200 disabled:opacity-50"
                          disabled={a.status === "rejected"}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
