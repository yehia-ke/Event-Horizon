import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../api/auth";
import VendorBoothApply  from "../../pages/Vendorapply/VendorBoothApply";

export default function VendorHome() {
  const navigate = useNavigate();
  const [showBoothModal, setShowBoothModal] = useState(false);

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
              onClick={() => navigate("/bazaars")}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              🛍️ View Available Bazaars
            </button>

            <button
              onClick={() => navigate("/vendor/applications")}
              className="bg-[#3b2a5e] hover:bg-[#4c357d] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              📄 My Applications
            </button>

            <button
              onClick={() => setShowBoothModal(true)}
              className="bg-[#16a34a] hover:bg-[#15803d] text-white px-6 py-3 rounded-lg font-medium transition"
            >
              🏠 Apply for Booth
            </button>
          </div>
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
            <VendorBoothApply />
          </div>
        </div>
      )}
    </div>
  );
}
