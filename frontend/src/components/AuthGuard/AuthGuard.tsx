import { Navigate } from 'react-router-dom';

// Function to check if user is authenticated
function isAuthenticated() {
  const token = localStorage.getItem('token');
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // Check if token is expired
    if (payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      return false;
    }
    return true;
  } catch {
    localStorage.removeItem('token');
    return false;
  }
}

type Props = {
  children: React.ReactElement;
};

export default function AuthGuard({ children }: Props) {
  if (isAuthenticated()) {
    // If user is authenticated, redirect to their role-based home
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}