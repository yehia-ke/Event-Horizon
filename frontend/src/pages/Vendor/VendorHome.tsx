import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../api/auth";
import { getMyVendorApplications } from "../../api/vendorApplications";
import { 
  getMyLoyaltyProgram, 
  applyToLoyaltyProgram, 
  cancelLoyaltyProgram,
  getAllActiveLoyaltyPrograms
} from "../../api/loyaltyProgram";
import type { LoyaltyProgram } from "../../api/loyaltyProgram";
import VendorBoothApply  from "../../pages/Vendorapply/VendorBoothApply";
import VendorPaymentModal from "../../components/VendorPaymentModal/VendorPaymentModal";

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
  status: 'pending' | 'accepted' | 'rejected';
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [selectedAppForIDUpload, setSelectedAppForIDUpload] = useState<VendorApplication | null>(null);
  const [selectedAppForPayment, setSelectedAppForPayment] = useState<VendorApplication | null>(null);
  const [uploadingID, setUploadingID] = useState<boolean>(false);
  const [uploadMessage, setUploadMessage] = useState<string>('');
  
  // Loyalty Program States
  const [hasLoyaltyProgram, setHasLoyaltyProgram] = useState(false);
  const [loyaltyProgram, setLoyaltyProgram] = useState<LoyaltyProgram | null>(null);
  const [showLoyaltyForm, setShowLoyaltyForm] = useState(false);
  const [showBrandsBrowser, setShowBrandsBrowser] = useState(false);
  const [activeBrands, setActiveBrands] = useState<LoyaltyProgram[]>([]);
  const [loyaltyFormData, setLoyaltyFormData] = useState({
    discountRate: 10,
    promoCode: '',
    termsAndConditions: '',
    brandLogo: '',
    brandDescription: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    category: 'Other'
  });
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [loyaltyError, setLoyaltyError] = useState('');

  useEffect(() => {
    loadApplications();
    loadLoyaltyProgram();
    loadActiveBrands();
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

  async function loadLoyaltyProgram() {
    try {
      const result = await getMyLoyaltyProgram() as { hasProgram: boolean; program: LoyaltyProgram | null };
      setHasLoyaltyProgram(result.hasProgram);
      setLoyaltyProgram(result.program);
      
      // Pre-fill form with existing data if program exists
      if (result.program) {
        setLoyaltyFormData({
          discountRate: result.program.discountRate,
          promoCode: result.program.promoCode,
          termsAndConditions: result.program.termsAndConditions,
          brandLogo: result.program.brandLogo || '',
          brandDescription: result.program.brandDescription || '',
          contactEmail: result.program.contactEmail,
          contactPhone: result.program.contactPhone || '',
          website: result.program.website || '',
          category: result.program.category || 'Other'
        });
      }
    } catch (error) {
      console.error('Error loading loyalty program:', error);
    }
  }

  async function loadActiveBrands() {
    try {
      const result = await getAllActiveLoyaltyPrograms();
      if (Array.isArray(result)) {
        setActiveBrands(result);
      }
    } catch (error) {
      console.error('Error loading active brands:', error);
    }
  }

  async function handleLoyaltySubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoyaltyLoading(true);
    setLoyaltyError('');

    try {
      await applyToLoyaltyProgram(loyaltyFormData);
      await loadLoyaltyProgram();
      setShowLoyaltyForm(false);
      alert('Successfully applied to GUC Loyalty Program!');
    } catch (error: unknown) {
      const errorMessage = error && typeof error === 'object' && 'message' in error 
        ? String((error as { message: unknown }).message)
        : 'Failed to apply to loyalty program';
      setLoyaltyError(errorMessage);
    } finally {
      setLoyaltyLoading(false);
    }
  }

  async function handleCancelLoyalty() {
    if (!confirm('Are you sure you want to cancel your participation in the GUC Loyalty Program?')) {
      return;
    }

    setLoyaltyLoading(true);
    try {
      await cancelLoyaltyProgram();
      await loadLoyaltyProgram();
      alert('Successfully cancelled loyalty program participation');
    } catch (error: unknown) {
      const errorMessage = error && typeof error === 'object' && 'message' in error 
        ? String((error as { message: unknown }).message)
        : 'Failed to cancel loyalty program';
      alert(errorMessage);
    } finally {
      setLoyaltyLoading(false);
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

  const handlePayNow = async (application: VendorApplication) => {
    // Open payment modal with application data
    setSelectedAppForPayment(application);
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

            <button
              onClick={() => setShowBrandsBrowser(true)}
              className="bg-[#f59e0b] hover:bg-[#d97706] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              🏆 Browse GUC Loyalty Brands
            </button>
          </div>
        </div>

        {/* GUC Loyalty Program Section */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37] mt-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-semibold text-[#f59e0b] mb-2">GUC Loyalty Program</h2>
              <p className="text-gray-400 text-sm">Offer exclusive discounts to GUC students and staff</p>
            </div>
            {!hasLoyaltyProgram && !showLoyaltyForm && (
              <button
                onClick={() => setShowLoyaltyForm(true)}
                className="bg-[#f59e0b] hover:bg-[#d97706] text-white px-6 py-3 rounded-lg font-medium transition"
              >
                ✨ Apply to Join
              </button>
            )}
          </div>

          {/* Current Loyalty Program Display */}
          {hasLoyaltyProgram && loyaltyProgram && (
            <div className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">{loyaltyProgram.companyName}</h3>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    loyaltyProgram.status === 'active' ? 'bg-green-100 text-green-800' :
                    loyaltyProgram.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    loyaltyProgram.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {loyaltyProgram.status === 'active' ? '✓ Active' :
                     loyaltyProgram.status === 'pending' ? '⏳ Pending Approval' :
                     loyaltyProgram.status === 'rejected' ? '✗ Rejected' :
                     loyaltyProgram.status}
                  </span>
                </div>
                <button
                  onClick={handleCancelLoyalty}
                  disabled={loyaltyLoading}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50"
                >
                  Cancel {loyaltyProgram.status === 'pending' ? 'Application' : 'Participation'}
                </button>
              </div>

              {/* Show rejection reason if rejected */}
              {loyaltyProgram.status === 'rejected' && loyaltyProgram.rejectionReason && (
                <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 mb-4">
                  <p className="text-red-300 font-semibold mb-2">Rejection Reason:</p>
                  <p className="text-red-200">{loyaltyProgram.rejectionReason}</p>
                </div>
              )}

              {/* Show pending message if pending */}
              {loyaltyProgram.status === 'pending' && (
                <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4 mb-4">
                  <p className="text-yellow-200">
                    ⏳ Your application is pending review by admin. You'll be notified once it's approved or if changes are needed.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <p className="text-gray-400 text-sm mb-1">Discount Rate</p>
                  <p className="text-white font-semibold text-lg">{loyaltyProgram.discountRate}% OFF</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Promo Code</p>
                  <p className="text-[#f59e0b] font-semibold text-lg">{loyaltyProgram.promoCode}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Category</p>
                  <p className="text-white">{loyaltyProgram.category}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Contact Email</p>
                  <p className="text-white">{loyaltyProgram.contactEmail}</p>
                </div>
              </div>

              {loyaltyProgram.brandDescription && (
                <div className="mt-4">
                  <p className="text-gray-400 text-sm mb-1">Brand Description</p>
                  <p className="text-white text-sm">{loyaltyProgram.brandDescription}</p>
                </div>
              )}

              <div className="mt-4">
                <p className="text-gray-400 text-sm mb-1">Terms and Conditions</p>
                <p className="text-white text-sm bg-[#1a1629] p-3 rounded">{loyaltyProgram.termsAndConditions}</p>
              </div>

              {loyaltyProgram.website && (
                <div className="mt-4">
                  <p className="text-gray-400 text-sm mb-1">Website</p>
                  <a href={loyaltyProgram.website} target="_blank" rel="noopener noreferrer" className="text-[#a78bfa] hover:text-[#8b5cf6]">
                    {loyaltyProgram.website}
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Loyalty Program Application Form */}
          {showLoyaltyForm && !hasLoyaltyProgram && (
            <form onSubmit={handleLoyaltySubmit} className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Join GUC Loyalty Program</h3>
              
              {loyaltyError && (
                <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-200 px-4 py-3 rounded mb-4">
                  {loyaltyError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Discount Rate * (1-100%)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={loyaltyFormData.discountRate}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, discountRate: parseInt(e.target.value)})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Promo Code * (3-20 characters)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={20}
                    value={loyaltyFormData.promoCode}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, promoCode: e.target.value.toUpperCase()})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none uppercase"
                    placeholder="GUCSPECIAL"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={loyaltyFormData.contactEmail}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, contactEmail: e.target.value})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    value={loyaltyFormData.category}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, category: e.target.value})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  >
                    <option value="Food & Beverage">Food & Beverage</option>
                    <option value="Fashion & Apparel">Fashion & Apparel</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Health & Beauty">Health & Beauty</option>
                    <option value="Education">Education</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Travel">Travel</option>
                    <option value="Services">Services</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={loyaltyFormData.contactPhone}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, contactPhone: e.target.value})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Website
                  </label>
                  <input
                    type="url"
                    value={loyaltyFormData.website}
                    onChange={(e) => setLoyaltyFormData({...loyaltyFormData, website: e.target.value})}
                    className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Brand Description
                </label>
                <textarea
                  value={loyaltyFormData.brandDescription}
                  onChange={(e) => setLoyaltyFormData({...loyaltyFormData, brandDescription: e.target.value})}
                  rows={3}
                  className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  placeholder="Tell students and staff about your brand..."
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Terms and Conditions * (Minimum 10 characters)
                </label>
                <textarea
                  required
                  minLength={10}
                  value={loyaltyFormData.termsAndConditions}
                  onChange={(e) => setLoyaltyFormData({...loyaltyFormData, termsAndConditions: e.target.value})}
                  rows={4}
                  className="w-full p-3 rounded-lg bg-[#1a1629] border border-[#3b2a5e] text-white focus:border-[#f59e0b] focus:outline-none"
                  placeholder="e.g., Valid for GUC students and staff with valid ID. Not combinable with other offers..."
                />
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="submit"
                  disabled={loyaltyLoading}
                  className="bg-[#f59e0b] hover:bg-[#d97706] text-white px-6 py-3 rounded-lg font-medium transition disabled:opacity-50 flex-1"
                >
                  {loyaltyLoading ? 'Submitting...' : 'Submit Application'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLoyaltyForm(false);
                    setLoyaltyError('');
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {!hasLoyaltyProgram && !showLoyaltyForm && (
            <div className="text-center py-8">
              <p className="text-gray-400 mb-4">You are not currently participating in the GUC Loyalty Program</p>
              <p className="text-gray-500 text-sm">Join now to offer exclusive discounts to GUC students and staff!</p>
            </div>
          )}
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
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'accepted' | 'rejected')}
                className="bg-[#2a2440] border border-[#3b2a5e] text-white rounded-lg px-3 py-2 focus:border-[#a78bfa] focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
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
                          <div className="flex-1">
                            {app.paymentStatus === 'paid' ? (
                              <div className="bg-[#16a34a] text-white px-4 py-2 rounded-lg text-sm font-medium">
                                ✅ Payment Completed
                              </div>
                            ) : (
                              <>
                                {(() => {
                                  // Check if all attendees have uploaded IDs
                                  const missingIds = app.attendees?.filter(a => !a.idDocument?.filename) || [];
                                  const allIdsUploaded = app.attendees && app.attendees.length > 0 && missingIds.length === 0;
                                  
                                  return (
                                    <>
                                      <button
                                        onClick={() => handlePayNow(app)}
                                        disabled={!allIdsUploaded}
                                        className={`px-4 py-2 rounded-lg transition-colors duration-200 text-sm font-medium ${
                                          allIdsUploaded 
                                            ? 'bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer' 
                                            : 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-60'
                                        }`}
                                        title={!allIdsUploaded ? 'All attendees must upload ID documents before payment' : ''}
                                      >
                                        💳 Pay Participation Fee
                                      </button>
                                      {!allIdsUploaded && missingIds.length > 0 && (
                                        <p className="text-xs text-red-400 mt-1">
                                          ⚠️ Required: Upload IDs for {missingIds.length} attendee{missingIds.length > 1 ? 's' : ''} before payment
                                        </p>
                                      )}
                                    </>
                                  );
                                })()}
                              </>
                            )}
                            {app.paymentStatus === 'pending' && app.feeAmount && (
                              <p className="text-xs text-gray-400 mt-1">Fee: ${app.feeAmount} • Due: {app.paymentDeadline ? new Date(app.paymentDeadline).toLocaleDateString() : '3 days'}</p>
                            )}
                            {app.paymentStatus === 'paid' && app.paymentReceipt && (
                              <p className="text-xs text-gray-400 mt-1">Paid: ${app.paymentReceipt.amount} • Tx: {app.paymentReceipt.transactionId}</p>
                            )}
                          </div>
                        )}

                        {/* Cancel button: only if not paid */}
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
                                alert('Application cancelled successfully');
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
            <p className="text-gray-400 text-sm mb-4">
              Upload identification documents for each attendee. <span className="text-red-400 font-semibold">⚠️ REQUIRED</span> for the entire duration of the {selectedAppForIDUpload.eventType}.
            </p>
            
            {/* Status Summary */}
            {(() => {
              const totalAttendees = selectedAppForIDUpload.attendees?.length || 0;
              const uploadedCount = selectedAppForIDUpload.attendees?.filter(a => a.idDocument?.filename).length || 0;
              const missingCount = totalAttendees - uploadedCount;
              
              return (
                <div className={`mb-6 p-4 rounded-lg border ${
                  missingCount === 0 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : 'bg-yellow-500/10 border-yellow-500/30'
                }`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-semibold ${missingCount === 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                        {missingCount === 0 ? '✅ All IDs Uploaded' : `⚠️ ${missingCount} ID${missingCount > 1 ? 's' : ''} Required`}
                      </p>
                      <p className="text-gray-400 text-sm mt-1">
                        {uploadedCount} of {totalAttendees} attendees have uploaded IDs
                      </p>
                    </div>
                    {missingCount > 0 && (
                      <div className="text-yellow-400 text-sm font-medium bg-yellow-500/20 px-3 py-1 rounded">
                        Payment Blocked
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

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
                <div key={index} className={`rounded-lg p-4 border-2 ${
                  attendee.idDocument 
                    ? 'bg-[#2a2440] border-green-500/30' 
                    : 'bg-[#2a2440] border-yellow-500/50'
                }`}>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="text-white font-medium">{attendee.name}</h4>
                      <p className="text-gray-400 text-sm">{attendee.email}</p>
                    </div>
                    {attendee.idDocument ? (
                      <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs font-medium border border-green-500/30">
                        ✓ Uploaded
                      </span>
                    ) : (
                      <span className="bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-xs font-medium border border-yellow-500/30 animate-pulse">
                        ⚠️ Required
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
        <VendorPaymentModal
          isOpen={true}
          onClose={() => setSelectedAppForPayment(null)}
          applicationId={selectedAppForPayment._id}
          eventName={selectedAppForPayment.bazaarName || 'Vendor Application'}
          amount={selectedAppForPayment.feeAmount || 0}
          eventType={selectedAppForPayment.eventType}
          onPaymentSuccess={() => {
            setSelectedAppForPayment(null);
            loadApplications();
          }}
        />
      )}

      {/* Brands Browser Modal */}
      {showBrandsBrowser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
          <div className="relative w-full max-w-5xl mx-auto bg-[#1a1629] border border-[#3b2a5e] rounded-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowBrandsBrowser(false)}
              className="absolute top-4 right-4 text-white text-2xl font-bold hover:text-gray-300 z-50"
            >
              ×
            </button>
            
            <h2 className="text-2xl font-bold text-[#f59e0b] mb-4">GUC Loyalty Program Brands</h2>
            <p className="text-gray-400 mb-6">Discover all vendors participating in the GUC Loyalty Program</p>

            {activeBrands.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-400">No active brands at the moment</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeBrands.map((brand) => (
                  <div
                    key={brand._id}
                    className="bg-[#2a2440] border border-[#3b2a5e] rounded-lg p-4 hover:bg-[#2f2947] transition"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-1">{brand.companyName}</h3>
                        <span className="inline-block bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs font-medium">
                          {brand.category}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-[#f59e0b] font-bold text-xl">{brand.discountRate}% OFF</p>
                        <p className="text-gray-400 text-xs">Use code: <span className="text-white font-mono">{brand.promoCode}</span></p>
                      </div>
                    </div>

                    {brand.brandDescription && (
                      <p className="text-gray-300 text-sm mb-3">{brand.brandDescription}</p>
                    )}

                    <div className="border-t border-[#3b2a5e] pt-3 mt-3">
                      <p className="text-gray-400 text-xs mb-2">Terms & Conditions:</p>
                      <p className="text-gray-300 text-xs line-clamp-2">{brand.termsAndConditions}</p>
                    </div>

                    <div className="flex gap-4 mt-3 text-xs">
                      {brand.contactEmail && (
                        <a href={`mailto:${brand.contactEmail}`} className="text-[#a78bfa] hover:text-[#8b5cf6]">
                          📧 {brand.contactEmail}
                        </a>
                      )}
                      {brand.website && (
                        <a href={brand.website} target="_blank" rel="noopener noreferrer" className="text-[#a78bfa] hover:text-[#8b5cf6]">
                          🌐 Website
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
