import React from 'react'
import { Routes, Route } from 'react-router-dom'

// Pages
import Home from '../pages/Home/Home'
import Login from '../pages/Login/Login'
import Signup from '../pages/Signup/Signup'
import VerifyEmail from '../pages/VerifyEmail/VerifyEmail'
import AdminDashboard from '../pages/Admin/AdminDashboard'
import AdminHome from '../pages/Admin/AdminHome'
import StudentDashboard from '../pages/Student/StudentDashboard'
import StudentHome from '../pages/Student/StudentHome'
import StudentFavorites from '../pages/Student/StudentFavorites'
import StaffDashboard from '../pages/Staff/StaffDashboard'
import StaffHome from '../pages/Staff/StaffHome'
import ProfessorDashboard from '../pages/Professor/ProfessorDashboard'
import ProfessorHome from '../pages/Professor/ProfessorHome'
import TADashboard from '../pages/TA/TADashboard'
import TAHome from '../pages/TA/TAHome'
import EventOfficeDashboard from '../pages/EventsOffice/EventOfficeDashboard'
import EventsOfficeHome from '../pages/EventsOffice/EventsOfficeHome'
import SessionManagement from '../pages/EventsOffice/SessionManagement'
import Documents from '../pages/EventsOffice/Documents'
import TripsManagement from '../pages/EventsOffice/TripsManagement'
import VendorBazaarsList from '../pages/Vendor/VendorBazaarsList'
import VendorRequests from '../pages/VendorRequests/VendorRequests'
import MyConferences from '../pages/EventsOffice/MyConferences'
import VendorHome from '../pages/Vendor/VendorHome'
import VendorDashboard from '../pages/Vendor/VendorDashboard'
import VendorLoyalty from '../pages/Vendor/VendorLoyalty'
import Events from '../pages/Events/Events'
import Unauthorized from '../pages/Unauthorized/Unauthorized'
import NotFound from '../pages/NotFound/NotFound'
import WorkshopCreate from '../pages/Workshop/WorkshopCreate.tsx'
import CourtSchedule from '../pages/CourtSchedules/CourtSchedule'
import CourtDayAvailability from '../pages/CourtSchedules/CourtDayAvailability'
import CourtReserveByType from '../pages/CourtSchedules/CourtReserveByType'
import CreateBazaar from '../pages/Bazaar/CreateBazaar'
import CreateBazaarModalRoute from '../pages/Bazaar/CreateBazaarModalRoute'
import EditBazaar from '../pages/EditBazaar/editBazaar';
import VendorApplyPage from "../pages/Vendorapply/VendorApply";
import LoyaltyPartners from "../pages/LoyaltyPartners/LoyaltyPartners";
import LoyaltyProgramRequests from "../pages/LoyaltyProgramRequests/LoyaltyProgramRequests";
import AdminLoyaltyPartners from "../pages/Admin/AdminLoyaltyPartners";
import EventsOfficeLoyaltyPartners from "../pages/EventsOffice/EventsOfficeLoyaltyPartners";
import Polls from '../pages/EventsOffice/Polls'
import AWGRequestsManagement from '../pages/EventsOffice/AWGRequestsManagement'
import AWGEventsApproval from '../pages/EventsOffice/AWGEventsApproval'
import VendorPolls from '../pages/VendorPolls/VendorPolls'
import About from '../pages/About/About'
import Feedback from '../pages/Feedback/Feedback'
import AWGDashboard from '../pages/AWG/AWGDashboard'
import AWGHome from '../pages/AWG/AWGHome'
import ComplaintsPage from '../pages/Complaints/ComplaintsPage'
import EventComplaints from '../pages/EventsOffice/EventComplaints'
import AWGProfile from '../pages/AWGProfile/AWGProfile'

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

      {/* Vendor Nested Dashboard */}
      <Route path="/vendor" element={<ProtectedRoute allowedRoles={['vendor']}><VendorDashboard /></ProtectedRoute>}>
        <Route index element={<VendorHome />} />
        <Route path="bazaars" element={<VendorBazaarsList />} />
        <Route path="apply/:bazaarId" element={<VendorApplyPage />} />
        <Route path="requests" element={<VendorRequests />} />
        <Route path="loyalty" element={<VendorLoyalty />} />
      </Route>

      {/* Vendor Polls - also accessible to other users */}
      <Route path="/vendor-polls" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'admin']}><VendorPolls /></ProtectedRoute>} />

      {/* Protected Role-based Routes */}
      <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>}>
        <Route index element={<AdminHome />} />
        <Route path="vendor-requests" element={<VendorRequests />} />
        <Route path="loyalty-requests" element={<LoyaltyProgramRequests />} />
        <Route path="loyalty-partners" element={<AdminLoyaltyPartners />} />
        <Route path="documents" element={<Documents />} />
        <Route path="events" element={<Events />} />
      </Route>
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>}>
        <Route index element={<StudentHome />} />
        <Route path="favorites" element={<StudentFavorites />} />
      </Route>
      <Route path="/staff" element={<ProtectedRoute allowedRoles={['staff']}><StaffDashboard /></ProtectedRoute>}>
        <Route index element={<StaffHome />} />
        <Route path="favorites" element={<StudentFavorites />} />
      </Route>
      <Route path="/professor" element={<ProtectedRoute allowedRoles={['professor']}><ProfessorDashboard /></ProtectedRoute>}>
        <Route index element={<ProfessorHome />} />
        <Route path="favorites" element={<StudentFavorites />} />
      </Route>
      <Route path="/ta" element={<ProtectedRoute allowedRoles={['ta']}><TADashboard /></ProtectedRoute>}>
        <Route index element={<TAHome />} />
        <Route path="favorites" element={<StudentFavorites />} />
      </Route>
      
      {/* AWG Dashboard */}
      <Route path="/awg" element={<ProtectedRoute allowedRoles={['awg']}><AWGDashboard /></ProtectedRoute>}>
        <Route index element={<AWGHome />} />
      </Route>

      {/* Events Office Dashboard with nested routes */}
      <Route path="/events-office" element={<ProtectedRoute allowedRoles={['events_office']}><EventOfficeDashboard /></ProtectedRoute>}>
        <Route index element={<EventsOfficeHome />} />
        <Route path="vendor-requests" element={<VendorRequests />} />
        <Route path="loyalty-requests" element={<LoyaltyProgramRequests />} />
        <Route path="loyalty-partners" element={<EventsOfficeLoyaltyPartners />} />
        <Route path="awg-requests" element={<AWGRequestsManagement />} />
        <Route path="awg-events" element={<AWGEventsApproval />} />
        <Route path="sessions" element={<SessionManagement />} />
        <Route path="gym-schedule" element={<GymSchedule />} />
        <Route path="documents" element={<Documents />} />
        <Route path="polls" element={<Polls />} />
        <Route path="trips" element={<TripsManagement />} />
        <Route path="my-conferences" element={<MyConferences />} />
        <Route path="bazaars/new" element={<CreateBazaarModalRoute />} />
        <Route path="bazaars/edit/:id" element={<EditBazaar />} />
        <Route path="events" element={<Events />} />
        <Route path="complaints" element={<EventComplaints />} />
      </Route>

      {/* My Conferences - wrapped in dashboard for events_office */}
      <Route path="/my-conferences" element={<ProtectedRoute allowedRoles={['events_office']}><EventOfficeDashboard /></ProtectedRoute>}>
        <Route index element={<MyConferences />} />
      </Route>

      <Route
        path="/events"
        element={
          <ProtectedRoute
            allowedRoles={[
              'student',
              'staff',
              'professor',
              'ta',
              'admin',
              'events_office',
              'awg'
            ]}
          >
            <Events />
          </ProtectedRoute>
        }
      />

      {/* legacy standalone vendor route removed (now nested) */}
      <Route path="/workshops/create" element={<ProtectedRoute allowedRoles={['professor']}><WorkshopCreate /></ProtectedRoute>} />
      <Route path="/court-schedules" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'awg']}><CourtSchedule /></ProtectedRoute>} />
      <Route path="/courts/reserve/:type" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'awg']}><CourtReserveByType /></ProtectedRoute>} />
      <Route path="/courts/day/:date" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'awg']}><CourtDayAvailability /></ProtectedRoute>} />
      <Route path="/gym-schedule" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'awg']}><GymSchedule publicView /></ProtectedRoute>} />
      <Route path="/loyalty-partners" element={<ProtectedRoute allowedRoles={['student', 'staff', 'ta', 'professor', 'events_office', 'admin']}><LoyaltyPartners /></ProtectedRoute>} />
      <Route path="/awg-profile/:awgId" element={<ProtectedRoute allowedRoles={['student', 'staff', 'professor', 'ta', 'admin', 'events_office', 'awg']}><AWGProfile /></ProtectedRoute>} />
      <Route path="/about" element={<About />} />
      <Route path="/feedback" element={<Feedback />} />
      <Route path="/complaints/new" element={<ComplaintsPage />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes