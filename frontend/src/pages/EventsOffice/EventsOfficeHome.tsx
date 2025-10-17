import { useNavigate } from 'react-router-dom'
import { logout } from '../../api/auth'

export default function EventsOfficeHome() {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function handleCreateBazaar() {
    navigate('/events-office/bazaars/new')
  }

  // ✅ New function to view all bazaars
  function handleViewBazaars() {
    navigate('/events-office/bazaars')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Events Office Dashboard</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Logout
          </button>
        </div>

        {/* Main Content */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">Welcome, Events Office!</h2>
          <p className="text-gray-300 mb-6">
            This is your events office dashboard. Here you can create and manage events, 
            view registrations, and access event management features.
          </p>

          {/* Buttons Section */}
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handleCreateBazaar}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium"
            >
              ➕ Create Bazaar
            </button>

            {/* ✅ View Bazaars Button */}
            <button
              onClick={handleViewBazaars}
              className="bg-[#4f46e5] hover:bg-[#4338ca] text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium"
            >
              🛍️ View Bazaars
            </button>

            <button
  onClick={() => navigate("/events-office/applicants")}
  className="bg-[#9333ea] hover:bg-[#7e22ce] text-white px-6 py-3 rounded-lg font-medium transition"
>
  👥 View Applicants
</button>
          </div>
        </div>
      </div>
    </div>
  )
}
