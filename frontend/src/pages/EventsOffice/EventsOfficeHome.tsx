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
        
        {/* Navigation Menu */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-4 border border-[#271E37] mb-8">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-[#a78bfa]">Quick Access:</h3>
            <button
              onClick={() => navigate('/events-office/events')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Event Management</span>
            </button>
            <button
              onClick={() => navigate('/events-office/vendor-requests')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <span>Vendor Requests</span>
            </button>
            <button
              onClick={() => navigate('/events-office/sessions')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Gym Sessions</span>
            </button>
          </div>
        </div>
        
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
