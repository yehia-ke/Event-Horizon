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
import SessionManagement from '../pages/EventsOffice/SessionManagement'
import EventAttendeesReport from '../pages/EventsOffice/EventAttendeesReport'
import VendorBazaarsList from '../pages/Vendor/VendorBazaarsList'
import VendorRequests from '../pages/VendorRequests/VendorRequests'
import MyConferences from '../pages/EventsOffice/MyConferences'
import VendorHome from '../pages/Vendor/VendorHome'
import Events from '../pages/Events/Events'
import Unauthorized from '../pages/Unauthorized/Unauthorized'
import NotFound from '../pages/NotFound/NotFound'
import WorkshopCreate from '../pages/Workshop/WorkshopCreate.tsx'
import CourtSchedule from '../pages/CourtSchedules/CourtSchedule'
import CreateBazaar from '../pages/Bazaar/CreateBazaar'
import EditBazaar from '../pages/EditBazaar/editBazaar';
import VendorApplyPage from "../pages/Vendorapply/VendorApply";
import ViewApplicants from "../pages/EventsOffice/ViewApplicants";
import Profile from '../pages/Profile/Profile'
import LoyaltyPartners from "../pages/LoyaltyPartners/LoyaltyPartners";
import LoyaltyProgramRequests from "../pages/LoyaltyProgramRequests/LoyaltyProgramRequests";
import SalesReport from "../pages/SalesReport/SalesReport";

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

      <Route path="/vendor/apply/:bazaarId" element={<VendorApplyPage />} />
      
      {/* Vendor Protected Routes */}
      <Route path="/vendor/bazaars" element={<ProtectedRoute allowedRoles={['vendor']}><VendorBazaarsList /></ProtectedRoute>} />
      
      {/* Events Office Protected Routes */}
      <Route path="/events-office/bazaars/new" element={<ProtectedRoute allowedRoles={['events_office']}><CreateBazaar /></ProtectedRoute>} />
      <Route path="/events-office/bazaars/edit/:id" element={<ProtectedRoute allowedRoles={['events_office']}><EditBazaar /></ProtectedRoute>} />
      <Route path="/events-office/applicants" element={<ProtectedRoute allowedRoles={['events_office']}><ViewApplicants /></ProtectedRoute>} />

      {/* Profile Route - accessible to all authenticated users */}
      <Route path="/profile" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'admin', 'events_office', 'vendor']}><Profile /></ProtectedRoute>} />

      
      {/* Protected Role-based Routes */}
      <Route path="/admin/vendor-requests" element={<RequireAdmin><VendorRequests /></RequireAdmin>} />
      <Route path="/admin/loyalty-requests" element={<RequireAdmin><LoyaltyProgramRequests /></RequireAdmin>} />
      <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentHome /></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute allowedRoles={['staff']}><StaffHome /></ProtectedRoute>} />
      <Route path="/professor" element={<ProtectedRoute allowedRoles={['professor']}><ProfessorHome /></ProtectedRoute>} />
      <Route path="/ta" element={<ProtectedRoute allowedRoles={['ta']}><TAHome /></ProtectedRoute>} />
      <Route path="/events-office/vendor-requests" element={<ProtectedRoute allowedRoles={['events_office']}><VendorRequests /></ProtectedRoute>} />
      <Route path="/events-office/loyalty-requests" element={<ProtectedRoute allowedRoles={['events_office']}><LoyaltyProgramRequests /></ProtectedRoute>} />
      <Route path="/events-office/sessions" element={<ProtectedRoute allowedRoles={['events_office']}><SessionManagement /></ProtectedRoute>} />
  <Route path="/events-office/reports/attendees" element={<ProtectedRoute allowedRoles={['events_office','admin']}><EventAttendeesReport /></ProtectedRoute>} />
  <Route path="/events-office/reports/sales" element={<ProtectedRoute allowedRoles={['events_office','admin']}><SalesReport /></ProtectedRoute>} />
  <Route path="/admin/reports/sales" element={<RequireAdmin><SalesReport /></RequireAdmin>} />
      <Route path="/events-office" element={<ProtectedRoute allowedRoles={['events_office']}><EventsOfficeHome /></ProtectedRoute>} />
      <Route path="/my-conferences" element={<ProtectedRoute allowedRoles={['events_office']}><MyConferences /></ProtectedRoute>} />
      <Route
        path="/events"
        element={
          <ProtectedRoute
            allowedRoles={[
              'student',
              'staff',
              'professor',
              'ta',
              'events_office',
              'admin'
            ]}
          >
            <Events />
          </ProtectedRoute>
        }
      />

      <Route path="/vendor" element={<ProtectedRoute allowedRoles={['vendor']}><VendorHome /></ProtectedRoute>} />
      <Route path="/workshops/create" element={<ProtectedRoute allowedRoles={['professor']}><WorkshopCreate /></ProtectedRoute>} />
      <Route path="/court-schedules" element={<ProtectedRoute allowedRoles={['student']}><CourtSchedule /></ProtectedRoute>} />
      <Route path="/gym-schedule" element={<ProtectedRoute allowedRoles={['student','staff','ta','professor','events_office']}><GymSchedule /></ProtectedRoute>}></Route>
      <Route path="/loyalty-partners" element={<ProtectedRoute allowedRoles={['student','staff','ta','professor','events_office','admin']}><LoyaltyPartners /></ProtectedRoute>}></Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes