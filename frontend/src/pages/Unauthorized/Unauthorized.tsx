import { useNavigate } from 'react-router-dom'
import { logout } from '../../api/auth'

export default function Unauthorized() {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function goBack() {
    navigate(-1)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center p-6">
      <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37] max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-red-400 mb-4">Access Denied</h1>
        <p className="text-gray-300 mb-6">
          You don't have permission to access this page. Please contact your administrator if you believe this is an error.
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={goBack}
            className="bg-[#a78bfa] hover:bg-[#9333ea] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Go Back
          </button>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}