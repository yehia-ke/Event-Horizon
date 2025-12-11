import { Navigate } from 'react-router-dom';

// Function to get user info from JWT in localStorage
function getCurrentUserInfo() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      role: payload.role || payload.userType || null,
    };
  } catch {
    return null;
  }
}

export default function RoleBasedRedirect() {
  const currentUserInfo = getCurrentUserInfo();

  if (!currentUserInfo) {
    return <Navigate to="/login" replace />;
  }

  switch (currentUserInfo.role) {
    case 'admin':
      return <Navigate to="/admin" replace />;
    case 'student':
      return <Navigate to="/student" replace />;
    case 'staff':
      return <Navigate to="/staff" replace />;
    case 'professor':
      return <Navigate to="/professor" replace />;
    case 'ta':
      return <Navigate to="/ta" replace />;
    case 'events_office':
      return <Navigate to="/events-office" replace />;
    case 'vendor':
      return <Navigate to="/vendor" replace />;
    case 'awg':
      return <Navigate to="/awg" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
}