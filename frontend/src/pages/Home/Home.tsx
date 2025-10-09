import React from 'react'

const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629]">
      <div className="pt-28">
        <section id="home" className="min-h-[60vh] flex flex-col items-center justify-center px-6">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 text-[#a78bfa]">Event Horizon</h1>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
              Your gateway to university events, seamless registration, and community engagement.
            </p>
          </div>
        </section>
        
        <section id="about" className="min-h-[60vh] flex flex-col items-center justify-center px-6">
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37] max-w-4xl mx-auto">
            <h2 className="text-4xl font-bold mb-6 text-[#a78bfa] text-center">About Us</h2>
            <p className="text-lg text-gray-300 text-center leading-relaxed">
              Event Horizon is a comprehensive platform designed to streamline event management
              and registration for the university community. We connect students, faculty, and staff
              with exciting opportunities and experiences.
            </p>
          </div>
        </section>
        
        <section id="services" className="min-h-[60vh] flex flex-col items-center justify-center px-6">
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="text-4xl font-bold mb-8 text-[#a78bfa]">Our Services</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
                <h3 className="text-xl font-semibold text-[#a78bfa] mb-4">Event Registration</h3>
                <p className="text-gray-300">Easy and secure event registration for all university activities</p>
              </div>
              <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
                <h3 className="text-xl font-semibold text-[#a78bfa] mb-4">User Management</h3>
                <p className="text-gray-300">Comprehensive user management system for different roles</p>
              </div>
              <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
                <h3 className="text-xl font-semibold text-[#a78bfa] mb-4">Real-time Updates</h3>
                <p className="text-gray-300">Stay updated with real-time notifications and status changes</p>
              </div>
            </div>
          </div>
        </section>
        
        <section id="contact" className="min-h-[60vh] flex flex-col items-center justify-center px-6">
          <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37] max-w-4xl mx-auto">
            <h2 className="text-4xl font-bold mb-6 text-[#a78bfa] text-center">Contact Us</h2>
            <div className="text-center space-y-4">
              <p className="text-lg text-gray-300">
                <strong className="text-white">Email:</strong> info@eventhorizon.guc.edu.eg
              </p>
              <p className="text-lg text-gray-300">
                <strong className="text-white">Campus:</strong> German University in Cairo
              </p>
              <div className="flex justify-center space-x-6 mt-6">
                <a href="#" className="text-[#a78bfa] hover:text-[#9333ea] transition-colors font-medium">
                  Support Center
                </a>
                <a href="#" className="text-[#a78bfa] hover:text-[#9333ea] transition-colors font-medium">
                  Documentation
                </a>
                <a href="#" className="text-[#a78bfa] hover:text-[#9333ea] transition-colors font-medium">
                  Help Desk
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Home
