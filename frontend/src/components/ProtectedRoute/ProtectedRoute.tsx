import { Navigate } from 'react-router-dom';

type Props = {
  children: React.ReactElement;
  allowedRoles: string[];
};

// Function to get user info from JWT in localStorage
function getCurrentUserInfo() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      id: payload.id || payload._id || null,
      role: payload.role || payload.userType || null,
      isAuthenticated: true,
    };
  } catch {
    return null;
  }
}

export default function ProtectedRoute({ children, allowedRoles }: Props) {
  const currentUserInfo = getCurrentUserInfo();

  if (!currentUserInfo?.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (currentUserInfo.role && !allowedRoles.includes(currentUserInfo.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}