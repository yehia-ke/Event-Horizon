import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../api/auth";
import { getMyVendorApplications } from "../../api/vendorApplications";
import VendorBoothApply  from "../../pages/Vendorapply/VendorBoothApply";

type VendorApplication = {
  _id: string;
  eventId?: string;
  bazaarName: string;
  location: string;
  startDate: string | null;
  endDate: string | null;
  eventType: 'bazaar' | 'booth';
  boothSize?: string;
  requestedSize?: string;
  durationWeeks?: number;
  boothLocation?: string;
  companyName?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  businessDescription?: string;
  specialRequirements?: string;
  requestMessage?: string;
  responseMessage?: string;
  attendees?: Array<{ 
    name: string; 
    email: string;
    idDocument?: {
      filename: string;
      originalName: string;
      uploadedAt: string;
    };
  }>;
  feeAmount?: number;
  paymentDeadline?: string;
  paymentStatus?: 'none' | 'pending' | 'paid' | 'overdue';
  paymentReceipt?: { amount: number; method?: string; transactionId?: string; paidAt?: string };
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: string;
  updatedAt: string;
  reviewedBy?: { email: string; role: string; adminName?: string };
  reviewedAt?: string;
}

export default function VendorHome() {
  const navigate = useNavigate();
  const [showBoothModal, setShowBoothModal] = useState(false);
  const [applications, setApplications] = useState<VendorApplication[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [eventTypeFilter, setEventTypeFilter] = useState<'all' | 'bazaar' | 'booth'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected' | 'cancelled'>('all');
  const [selectedAppForIDUpload, setSelectedAppForIDUpload] = useState<VendorApplication | null>(null);
  const [selectedAppForPayment, setSelectedAppForPayment] = useState<VendorApplication | null>(null);
  const [paying, setPaying] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('card');
  const [uploadingID, setUploadingID] = useState<boolean>(false);
  const [uploadMessage, setUploadMessage] = useState<string>('');

  useEffect(() => {
    loadApplications();
    
    // Check for payment success/cancel in URL
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    const sessionId = params.get('session_id');
    
    if (paymentStatus === 'success' && sessionId) {
      // Payment successful - show message and reload
      alert('✅ Payment successful! Receipt and QR codes have been sent to your email.');
      // Clear URL params
      window.history.replaceState({}, '', '/vendor');
      loadApplications();
    } else if (paymentStatus === 'cancelled') {
      alert('Payment was cancelled. You can try again from your applications.');
      window.history.replaceState({}, '', '/vendor');
    }
  }, []);

  async function loadApplications() {
    setApplicationsLoading(true);
    try {
      const result = await getMyVendorApplications();
      if (Array.isArray(result)) {
        setApplications(result);
      }
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setApplicationsLoading(false);
    }
  }

  const filteredApplications = applications.filter(app => {
    const eventTypeMatch = eventTypeFilter === 'all' || app.eventType === eventTypeFilter;
    const statusMatch = statusFilter === 'all' || app.status === statusFilter;
    return eventTypeMatch && statusMatch;
  });

  const clearFilters = () => {
    setEventTypeFilter('all');
    setStatusFilter('all');
  };

  const handleUploadID = async (applicationId: string, attendeeIndex: number, file: File) => {
    setUploadingID(true);
    setUploadMessage('');
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setUploadMessage("❌ Please log in first.");
        return;
      }

      const formData = new FormData();
      formData.append('idDocument', file);
      formData.append('attendeeIndex', attendeeIndex.toString());

      const response = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/attendee-id`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload ID');
      }

      setUploadMessage("✅ ID uploaded successfully!");
      
      // Refresh applications to show updated IDs
      await loadApplications();
      
      // Close modal after a delay
      setTimeout(() => {
        setSelectedAppForIDUpload(null);
        setUploadMessage('');
      }, 2000);
    } catch (error) {
      console.error("Error uploading ID:", error);
      if (error instanceof Error) {
        setUploadMessage(`❌ ${error.message}`);
      } else {
        setUploadMessage("❌ Failed to upload ID");
      }
    } finally {
      setUploadingID(false);
    }
  };

  const handlePayNow = async (applicationId: string) => {
    setPaying(true);
    setPaymentMessage('');
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setPaymentMessage('❌ Please log in first');
        return;
      }

      // Create Stripe checkout session
      const res = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Payment failed');
      }

      const data = await res.json();
      
      // Redirect to Stripe checkout
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (err) {
      console.error('Payment error', err);
      if (err instanceof Error) setPaymentMessage(`❌ ${err.message}`);
      else setPaymentMessage('❌ Payment failed');
      setPaying(false);
    }
  };

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">
            Vendor Dashboard
          </h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Logout
          </button>
        </div>

        {/* Welcome Card */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-4">
            Welcome, Vendor!
          </h2>
          <p className="text-gray-300 mb-6">
            This is your vendor dashboard. Here you can manage your company
            profile, view event opportunities, and access vendor-specific
            features.
          </p>

          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => navigate("/vendor/bazaars")}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              🛍️ View Available Bazaars
            </button>

            <button
              onClick={() => setShowBoothModal(true)}
              className="bg-[#16a34a] hover:bg-[#15803d] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              🏠 Apply for Booth
            </button>
          </div>
        </div>

        {/* My Applications Section */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mt-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-[#a78bfa]">My Applications</h2>
            <button
              onClick={loadApplications}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              🔄 Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Event Type</label>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value as 'all' | 'bazaar' | 'booth')}
                className="bg-[#2a2440] border border-[#3b2a5e] text-white rounded-lg px-3 py-2 focus:border-[#a78bfa] focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="bazaar">Bazaar</option>
                <option value="booth">Booth</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'accepted' | 'rejected' | 'cancelled')}
                className="bg-[#2a2440] border border-[#3b2a5e] text-white rounded-lg px-3 py-2 focus:border-[#a78bfa] focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            
            {(eventTypeFilter !== 'all' || statusFilter !== 'all') && (
              <button
                onClick={clearFilters}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 self-end"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Applications List */}
          {applicationsLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-300">Loading applications...</p>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-300">
                {applications.length === 0 ? "No applications found." : "No applications match the selected filters."}
              </p>
              {applications.length > 0 && (eventTypeFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  onClick={clearFilters}
                  className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-4 py-2 rounded-lg transition-colors duration-200 mt-4"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApplications.map((app) => (
                <div
                  key={app._id}
                  className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-6 hover:bg-[#2f2947] transition"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">
                        {app.bazaarName}
                      </h3>
                      <p className="text-gray-400 text-sm">
                        📍 {app.location} • {app.eventType.charAt(0).toUpperCase() + app.eventType.slice(1)}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        app.status === 'accepted'
                          ? 'bg-green-100 text-green-800'
                          : app.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : app.status === 'cancelled'
                          ? 'bg-gray-300 text-gray-700'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-300 space-y-2">
                    {app.startDate && (
                      <p>
                        📅 {new Date(app.startDate).toLocaleDateString()} - {" "}
                        {app.endDate ? new Date(app.endDate).toLocaleDateString() : 'TBD'}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap gap-4">
                      {(app.boothSize || app.requestedSize) && (
                        <p>📏 Size: {app.boothSize || app.requestedSize}</p>
                      )}
                      {app.durationWeeks && (
                        <p>⏱️ Duration: {app.durationWeeks} weeks</p>
                      )}
                      {app.boothLocation && app.eventType === 'booth' && (
                        <p>📍 Booth Location: {app.boothLocation}</p>
                      )}
                      {app.attendees && app.attendees.length > 0 && (
                        <p>👥 Attendees: {app.attendees.length}</p>
                      )}
                    </div>
                    
                    {app.specialRequirements && (
                      <p className="text-xs text-gray-400">
                        💡 Special Requirements: {app.specialRequirements}
                      </p>
                    )}
                    
                    {app.responseMessage && (
                      <div className="mt-2 p-2 bg-[#1a1629] rounded border border-[#3b2a5e]">
                        <p className="text-xs text-gray-400 mb-1">Response from Events Office:</p>
                        <p className="text-sm text-gray-300">{app.responseMessage}</p>
                      </div>
                    )}
                    
                    <p className="text-xs text-gray-500">
                      📋 Applied: {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                    {/* Actions for Pending/Accepted Applications */}
                    {(app.status === 'pending' || app.status === 'accepted') && (
                      <div className="mt-4 pt-4 border-t border-[#3b2a5e] flex flex-wrap gap-3">
                        {app.attendees && app.attendees.length > 0 && app.status === 'accepted' && (
                          <button
                            onClick={() => setSelectedAppForIDUpload(app)}
                            className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium"
                          >
                            📄 Manage Attendee IDs
                          </button>
                        )}

                        {/* Payment button: show fee if available */}
                        {app.status === 'accepted' && (
                          <div>
                            <button
                              onClick={() => setSelectedAppForPayment(app)}
                              className="bg-[#16a34a] hover:bg-[#15803d] text-white px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium"
                            >
                              � {app.paymentStatus === 'paid' ? 'View Receipt' : 'Pay Participation Fee'}
                            </button>
                            {app.paymentStatus === 'pending' && app.feeAmount && (
                              <p className="text-xs text-gray-400 mt-1">Fee: {app.feeAmount} • Due: {app.paymentDeadline ? new Date(app.paymentDeadline).toLocaleDateString() : '3 days'}</p>
                            )}
                            {app.paymentStatus === 'paid' && app.paymentReceipt && (
                              <p className="text-xs text-gray-400 mt-1">Paid: {app.paymentReceipt.amount} • Tx: {app.paymentReceipt.transactionId}</p>
                            )}
                          </div>
                        )}

                        {/* Cancel button: only if not paid and not cancelled */}
                        {(app.paymentStatus !== 'paid') && (['pending','accepted'].includes(app.status)) && (
                          <button
                            onClick={async () => {
                              const token = localStorage.getItem('token');
                              if (!token) {
                                alert('Please log in first');
                                return;
                              }
                              if (!window.confirm('Are you sure you want to cancel this application? This cannot be undone.')) return;
                              try {
                                const res = await fetch(`http://localhost:4000/api/vendors/applications/${app._id}/cancel`, {
                                  method: 'POST',
                                  headers: {
                                    'Authorization': `Bearer ${token}`,
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({ responseMessage: 'Cancelled by vendor' })
                                });
                                if (!res.ok) {
                                  const err = await res.json();
                                  throw new Error(err.message || 'Cancel failed');
                                }
                                await loadApplications();
                                alert('Application cancelled');
                              } catch (err) {
                                alert('Cancel failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
                              }
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium"
                          >
                            ❌ Cancel Application
                          </button>
                        )}
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booth Application Modal */}
      {showBoothModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
          <div className="relative w-full max-w-2xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowBoothModal(false)}
              className="absolute top-2 right-2 text-white text-2xl font-bold z-50"
            >
              ×
            </button>
            <VendorBoothApply 
              onSuccess={() => {
                setShowBoothModal(false);
                loadApplications(); // Refresh the applications list
              }} 
            />
          </div>
        </div>
      )}

      {/* ID Upload Modal */}
      {selectedAppForIDUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
          <div className="relative w-full max-w-3xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setSelectedAppForIDUpload(null);
                setUploadMessage('');
              }}
              className="absolute top-4 right-4 text-white text-2xl font-bold hover:text-gray-300 transition"
            >
              ×
            </button>
            
            <h2 className="text-2xl font-bold text-[#a78bfa] mb-4">
              Manage Attendee IDs
            </h2>
            <p className="text-gray-300 mb-2">
              <strong>{selectedAppForIDUpload.bazaarName}</strong>
            </p>
            <p className="text-gray-400 text-sm mb-6">
              Upload identification documents for each attendee. This is required for the entire duration of the {selectedAppForIDUpload.eventType}.
            </p>

            {uploadMessage && (
              <div className={`mb-4 p-3 rounded-lg text-center font-medium ${
                uploadMessage.includes('✅') 
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
              }`}>
                {uploadMessage}
              </div>
            )}

            <div className="space-y-4">
              {selectedAppForIDUpload.attendees?.map((attendee, index) => (
                <div key={index} className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="text-white font-medium">{attendee.name}</h4>
                      <p className="text-gray-400 text-sm">{attendee.email}</p>
                    </div>
                    {attendee.idDocument && (
                      <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs font-medium">
                        ✓ Uploaded
                      </span>
                    )}
                  </div>

                  {attendee.idDocument ? (
                    <div className="bg-[#1a1629] rounded-lg p-3 border border-[#3b2a5e]">
                      <p className="text-gray-300 text-sm mb-1">
                        <strong>File:</strong> {attendee.idDocument.originalName}
                      </p>
                      <p className="text-gray-400 text-xs">
                        Uploaded: {new Date(attendee.idDocument.uploadedAt).toLocaleDateString()}
                      </p>
                      <label className="block mt-3">
                        <span className="text-gray-400 text-xs mb-2 block">Replace ID:</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleUploadID(selectedAppForIDUpload._id, index, file);
                            }
                          }}
                          disabled={uploadingID}
                          className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#a78bfa] file:text-white hover:file:bg-[#8b5cf6] file:cursor-pointer disabled:opacity-50"
                        />
                      </label>
                    </div>
                  ) : (
                    <div>
                      <label className="block">
                        <span className="text-gray-400 text-sm mb-2 block">Upload ID Document *</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleUploadID(selectedAppForIDUpload._id, index, file);
                            }
                          }}
                          disabled={uploadingID}
                          className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#a78bfa] file:text-white hover:file:bg-[#8b5cf6] file:cursor-pointer disabled:opacity-50"
                        />
                        <p className="text-xs text-gray-500 mt-1">Accepted formats: JPG, PNG, PDF (Max 5MB)</p>
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => {
                  setSelectedAppForIDUpload(null);
                  setUploadMessage('');
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors duration-200 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {selectedAppForPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
          <div className="relative w-full max-w-md mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl">
            <button
              onClick={() => {
                setSelectedAppForPayment(null);
                setPaymentMessage('');
              }}
              className="absolute top-4 right-4 text-white text-2xl font-bold hover:text-gray-300 transition"
            >
              ×
            </button>

            <h2 className="text-2xl font-bold text-[#a78bfa] mb-3">Pay Participation Fee</h2>
            <p className="text-gray-300 mb-4">Event: <strong>{selectedAppForPayment.bazaarName}</strong></p>
            <p className="text-gray-400 mb-2">Fee: <strong>{selectedAppForPayment.feeAmount ?? 'TBD'}</strong></p>
            <p className="text-gray-400 mb-4">Deadline: <strong>{selectedAppForPayment.paymentDeadline ? new Date(selectedAppForPayment.paymentDeadline).toLocaleString() : '3 days from acceptance'}</strong></p>

            {paymentMessage && (
              <div className={`mb-4 p-3 rounded-lg text-center font-medium ${paymentMessage.includes('✅') ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
                {paymentMessage}
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm text-gray-300 mb-2">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="bg-[#2a2440] border border-[#3b2a5e] text-white rounded-lg px-3 py-2 w-full">
                <option value="card">Card (mock)</option>
                <option value="bank">Bank Transfer (mock)</option>
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={() => { setSelectedAppForPayment(null); setPaymentMessage(''); }} className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Cancel</button>
              <button onClick={() => handlePayNow(selectedAppForPayment._id)} disabled={paying} className="bg-[#16a34a] hover:bg-[#15803d] text-white px-4 py-2 rounded-lg">
                {paying ? 'Processing...' : selectedAppForPayment.paymentStatus === 'paid' ? 'Re-send Receipt' : 'Pay Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
