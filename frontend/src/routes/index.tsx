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
import CreateBazaar from '../pages/Bazaar/CreateBazaar'
import BazaarsList from '../pages/BazaarList/BazaarsList'
import EditBazaar from '../pages/EditBazaar/editBazaar';
import VendorApplyPage from "../pages/Vendorapply/VendorApply";
import VendorApplications from "../pages/Vendorapply/VendorApplications";
import ViewApplicants from "../pages/EventsOffice/ViewApplicants";






// Components
import RequireAdmin from '../components/RequireAdmin/RequireAdmin'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute'
import AuthGuard from '../components/AuthGuard/AuthGuard'
import RoleBasedRedirect from '../components/RoleBasedRedirect/RoleBasedRedirect'

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AuthGuard><Login /></AuthGuard>} />
      <Route path="/signup" element={<AuthGuard><Signup /></AuthGuard>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/dashboard" element={<RoleBasedRedirect />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="/bazaars/new" element={<CreateBazaar />} />
      <Route path="/bazaars" element={<BazaarsList />} />
      <Route path="/bazaars/edit/:id" element={<EditBazaar />} />
      <Route path="/vendor/apply/:bazaarId" element={<VendorApplyPage />} />
      <Route path="/vendor/applications" element={<VendorApplications />} />
      <Route path="/eventoffice/applicants" element={<ViewApplicants />} />




      
      {/* Protected Role-based Routes */}
      <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentHome /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute allowedRoles={['staff']}><StaffHome /></ProtectedRoute>} />
      <Route path="/professor" element={<ProtectedRoute allowedRoles={['professor']}><ProfessorHome /></ProtectedRoute>} />
      <Route path="/ta" element={<ProtectedRoute allowedRoles={['ta']}><TAHome /></ProtectedRoute>} />
      <Route path="/events-office" element={<ProtectedRoute allowedRoles={['events_office']}><EventsOfficeHome /></ProtectedRoute>} />
      <Route path="/vendor" element={<ProtectedRoute allowedRoles={['vendor']}><VendorHome /></ProtectedRoute>} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes
