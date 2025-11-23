import { useNavigate } from 'react-router-dom'
import { logout } from '../../api/auth'
import MyFavorites from '../../components/MyFavorites/MyFavorites'
import NotificationCenter from '../../components/NotificationCenter/NotificationCenter'

export default function StudentHome() {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Student Dashboard</h1>
          <div className="flex gap-3 items-center">
            <NotificationCenter />
            <button
              onClick={() => navigate('/events')}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              View Events
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Profile
            </button>
            <button
              onClick={() => navigate('/vendor-polls')}
              className="bg-[#06b6d4] hover:bg-[#0891b2] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Vendor Vote
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
        
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">Welcome, Student!</h2>
          <p className="text-gray-300 mb-6">
            This is your student dashboard. Here you can view and register for events, 
            manage your registrations, and access student-specific features.
          </p>
          
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => navigate("/gym-schedule")} 
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              View Gym Schedule
            </button>
            
            <button
              onClick={() => navigate('/court-schedules')}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg transition-all duration-200 font-medium"
            >
              View Available Courts
            </button>
            
            <button
              onClick={() => navigate('/loyalty-partners')}
              className="bg-[#f59e0b] hover:bg-[#d97706] text-white px-6 py-3 rounded-lg transition-all duration-200 font-medium"
            >
              🎁 Loyalty Partners
            </button>
          </div>
        </div>
        
        <MyFavorites />

  {/* Registration is handled on the Events page via individual event cards */}
      </div>
    </div>
  )
}