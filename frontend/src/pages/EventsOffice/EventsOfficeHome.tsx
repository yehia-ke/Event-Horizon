import { useNavigate } from 'react-router-dom';
import { logout } from '../../api/auth';
import { ManageTrips } from '../../components/ManageTrips/ManageTrips';
import { useState, useEffect } from 'react';
import { getAllEvents, type Trip, type Event } from '../../api/events';
import { Link } from 'react-router-dom'; // Import Link for navigation
import NotificationCenter from '../../components/NotificationCenter/NotificationCenter';

export default function EventsOfficeHome() {
  const navigate = useNavigate();
  const [showManageTrips, setShowManageTrips] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const fetchTrips = async () => {
    try {
      const response: Event[] = await getAllEvents();
      const onlyTrips = response.filter(
        (r): r is Trip => r.eventType === 'trip'
      );
      setTrips(onlyTrips);
    } catch (error) {
      console.error('Error fetching trips:', error);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">
            Events Office Dashboard
          </h1>
          <div className="flex gap-4 items-center">
            <NotificationCenter />
            <button
              onClick={() => navigate('/events')}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              View Events
            </button>
            <button
              onClick={() => navigate('/my-conferences')}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              My Conferences
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-4 border border-[#271E37] mb-8">
          <div className="flex items-center gap-4 flex-wrap">
            {' '}
            {/* Added flex-wrap for better responsiveness */}
            <h3 className="text-lg font-semibold text-[#a78bfa]">
              Quick Access:
            </h3>
            <button
              onClick={() => navigate('/events-office/vendor-requests')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
              <span>Vendor Requests</span>
            </button>
            <button
              onClick={() => navigate('/events-office/sessions')}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span>Gym Sessions</span>
            </button>
            <button
              onClick={() => {
                setSelectedTrip(null);
                setShowManageTrips(true);
              }}
              className="flex items-center gap-2 bg-[#271E37] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3"
                />
              </svg>
              <span>Create Trip</span>
            </button>
            <button
              onClick={() => navigate('/events-office/bazaars/new')}
              className="bg-[#a78bfa] hover:bg-[#8b5cf6] text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium"
            >
              ➕ Create Bazaar
            </button>

            {/* NEW BUTTON FOR ATTENDEES REPORT */}
            <Link
              to="/events-office/reports/attendees"
              className="flex items-center gap-2 bg-[#3a7ced] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#a78bfa]"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 17v2m-3-6v6m-3-2v2m9-2v2m-6-2v2m-6-2v2M9 13H3c-.552 0-1-.448-1-1s.448-1 1-1h6V7c0-1.105.895-2 2-2s2 .895 2 2v4h6c.552 0 1 .448 1 1s-.448 1-1 1h-6v6c0 1.105-.895 2-2 2s-2-.895-2-2v-6z"
                />
              </svg>
              <span>Attendees Report</span>
            </Link>
            
            {/* SALES REPORT BUTTON */}
            <Link
              to="/events-office/reports/sales"
              className="flex items-center gap-2 bg-green-600 bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-green-400"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>💰 Sales Report</span>
            </Link>
            {/* END SALES REPORT BUTTON */}
            
            <button
              onClick={() => navigate('/events-office/loyalty-requests')}
              className="flex items-center gap-2 bg-[#f59e0b] bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-gray-600 hover:border-[#f59e0b]"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                />
              </svg>
              <span>🎁 Loyalty Program Requests</span>
            </button>
          </div>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">
            Welcome, Events Office!
          </h2>
          <p className="text-gray-300 mb-6">
            This is your events office dashboard. Here you can create and manage
            events, view registrations, and access event management features.
          </p>

          <button
            onClick={() => navigate('/gym-schedule')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg mb-6 transition-colors duration-200 font-medium"
          >
            View Gym Schedule
          </button>

          {showManageTrips && (
            <ManageTrips
              isOpen={showManageTrips}
              selectedTrip={selectedTrip}
              onClose={() => {
                setShowManageTrips(false);
                setSelectedTrip(null);
                fetchTrips();
              }}
            />
          )}
        </div>
        <h4 className="text-md font-semibold text-gray-200 mt-6">Trips</h4>
        <div className="space-y-4 mt-2 max-h-[32rem] overflow-auto">
          {trips.map((trip) => (
            <div
              key={trip._id}
              className="bg-[#271E37] border border-[#3b2f52] p-3 rounded-lg hover:border-[#a78bfa] transition"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-lg font-semibold text-[#a78bfa]">
                    {trip.eventName}
                  </h4>
                  <p className="text-gray-300">{trip.location}</p>
                  <p className="text-gray-400 text-sm">
                    From:{' '}
                    {trip.startTime
                      ? new Date(trip.startTime).toLocaleString()
                      : 'N/A'}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="text-gray-400">Price: ${trip.price ?? 'N/A'}</p>
                  {(() => {
                    const start = trip.startTime
                      ? new Date(trip.startTime)
                      : null;
                    const isPast = start ? start.getTime() < Date.now() : false;
                    return (
                      <button
                        onClick={() => {
                          if (!isPast) {
                            setSelectedTrip(trip);
                            setShowManageTrips(true);
                          }
                        }}
                        className={`mt-2 text-sm px-3 py-1 rounded-md ${
                          isPast
                            ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                            : 'bg-[#a78bfa] text-[#1a1629]'
                        }`}
                        disabled={isPast}
                        title={isPast ? 'Cannot edit past trips' : 'Edit trip'}
                      >
                        Edit
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}