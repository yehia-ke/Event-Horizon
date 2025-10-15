import { useNavigate } from "react-router-dom";
import { logout } from "../../api/auth";

export default function VendorHome() {
  const navigate = useNavigate();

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

          <div className="flex gap-4">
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
          </div>
        </div>
      </div>
    </div>
  );
}
