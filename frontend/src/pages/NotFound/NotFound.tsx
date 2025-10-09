import React from 'react'
import { Link } from 'react-router-dom'

const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37] text-center">
          <div className="mb-8">
            <h1 className="text-6xl font-bold text-[#a78bfa] mb-4">404</h1>
            <h2 className="text-2xl font-semibold text-white mb-4">Page Not Found</h2>
            <p className="text-gray-300 mb-8">
              Sorry, the page you are looking for doesn't exist or has been moved.
            </p>
          </div>
          
          <div className="space-y-4">
            <Link 
              to="/" 
              className="block w-full text-center px-6 py-3 border border-transparent text-sm font-semibold rounded-lg text-[#271E37] bg-[#a78bfa] hover:bg-[#9333ea] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#a78bfa] transition-colors"
            >
              Go to Home
            </Link>
            <button 
              onClick={() => window.history.back()}
              className="block w-full text-center px-6 py-3 border border-gray-600 text-sm font-semibold rounded-lg text-gray-300 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
