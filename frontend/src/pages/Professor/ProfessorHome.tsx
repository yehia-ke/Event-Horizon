import { useNavigate } from 'react-router-dom'
import { logout } from '../../api/auth'
import EventRegistration from '../../components/EventRegistration/EventRegistration'

export default function ProfessorHome() {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Professor Dashboard</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Logout
          </button>
        </div>
        
        <EventRegistration userRole="professor" />
      </div>
    </div>
  )
}