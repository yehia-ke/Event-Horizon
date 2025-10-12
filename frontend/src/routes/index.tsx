import React from 'react'
import { Routes, Route } from 'react-router-dom'

// Pages
import Home from '../pages/Home/Home'
import Login from '../pages/Login/Login'
import Signup from '../pages/Signup/Signup'
import VerifyEmail from '../pages/VerifyEmail/VerifyEmail'
import AdminDashboard from '../pages/Admin/Dashboard'
import StudentHome from '../pages/Student/StudentHome'
import StaffHome from '../pages/Staff/StaffHome'
import ProfessorHome from '../pages/Professor/ProfessorHome'
import TAHome from '../pages/TA/TAHome'
import EventsOfficeHome from '../pages/EventsOffice/EventsOfficeHome'
import VendorHome from '../pages/Vendor/VendorHome'
import Unauthorized from '../pages/Unauthorized/Unauthorized'
import NotFound from '../pages/NotFound/NotFound'
import CourtSchedule from '../pages/CourtSchedules/CourtSchedule'


// Components
import RequireAdmin from '../components/RequireAdmin/RequireAdmin'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute'
import AuthGuard from '../components/AuthGuard/AuthGuard'
import RoleBasedRedirect from '../components/RoleBasedRedirect/RoleBasedRedirect'
import GymSchedule from '../pages/GymSchedule/GymSchedule'

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AuthGuard><Login /></AuthGuard>} />
      <Route path="/signup" element={<AuthGuard><Signup /></AuthGuard>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/dashboard" element={<RoleBasedRedirect />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      
      {/* Protected Role-based Routes */}
      <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentHome /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute allowedRoles={['staff']}><StaffHome /></ProtectedRoute>} />
      <Route path="/professor" element={<ProtectedRoute allowedRoles={['professor']}><ProfessorHome /></ProtectedRoute>} />
      <Route path="/ta" element={<ProtectedRoute allowedRoles={['ta']}><TAHome /></ProtectedRoute>} />
      <Route path="/events-office" element={<ProtectedRoute allowedRoles={['events_office']}><EventsOfficeHome /></ProtectedRoute>} />
      <Route path="/vendor" element={<ProtectedRoute allowedRoles={['vendor']}><VendorHome /></ProtectedRoute>} />
      <Route path="/court-schedules" element={<ProtectedRoute allowedRoles={['student']}><CourtSchedule /></ProtectedRoute>} />
      <Route path="/gym-schedule" element={<ProtectedRoute allowedRoles={['student','staff','ta','professor','events_office']}><GymSchedule /></ProtectedRoute>}></Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes
