import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import ScrollToTop from './lib/ScrollToTop';
import MainLayout from './layouts/MainLayout';
const Home = lazy(() => import('./pages/Home'));
import LandingPage from './pages/LandingPage';
const Features = lazy(() => import('./pages/Features'));
const Pricing = lazy(() => import('./pages/Pricing'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Contact = lazy(() => import('./pages/Contact'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const PatientRegister = lazy(() => import('./pages/PatientRegister'));
const DoctorProfile = lazy(() => import('./pages/DoctorProfile'));
const Browse = lazy(() => import('./pages/Browse'));
const ClinicProfile = lazy(() => import('./pages/ClinicProfile'));

/* Platform */
import PlatformLayout from './platform/PlatformLayout';
const PlatformLogin = lazy(() => import('./platform/pages/PlatformLogin'));
const Dashboard = lazy(() => import('./platform/pages/Dashboard'));
const Tenants = lazy(() => import('./platform/pages/Tenants'));
const TenantCreate = lazy(() => import('./platform/pages/TenantCreate'));
const PlatformMyProfile = lazy(() => import('./platform/pages/MyProfile'));
const TenantDetail = lazy(() => import('./platform/pages/TenantDetail'));
const Plans = lazy(() => import('./platform/pages/Plans'));
const Promotions = lazy(() => import('./platform/pages/Promotions'));
const FeatureFlags = lazy(() => import('./platform/pages/FeatureFlags'));
const PlatformUsers = lazy(() => import('./platform/pages/PlatformUsers'));
const RevenueAnalytics = lazy(() => import('./platform/pages/RevenueAnalytics'));
const SubscriptionAnalytics = lazy(() => import('./platform/pages/SubscriptionAnalytics'));
const CustomPlanBuilder = lazy(() => import('./platform/pages/CustomPlanBuilder'));
const IntegrationSettings = lazy(() => import('./platform/pages/IntegrationSettings'));
const PlatformAnalytics = lazy(() => import('./platform/pages/PlatformAnalytics'));
const SystemMonitoring = lazy(() => import('./platform/pages/SystemMonitoring'));
const DentalScanAnalytics = lazy(() => import('./platform/pages/DentalScanAnalytics'));
const JobPortalAnalytics = lazy(() => import('./platform/pages/JobPortalAnalytics'));
const ContactMessages = lazy(() => import('./platform/pages/ContactMessages'));

import PlatformProtectedRoute from './platform/ProtectedRoute';
import { PlatformAuthProvider } from './platform/AuthContext';

/* Tenant */
import TenantLayout from './tenant/TenantLayout';
const TenantLogin = lazy(() => import('./tenant/pages/TenantLogin'));
const ClinicDashboard = lazy(() => import('./tenant/pages/Dashboard'));
const BranchManagement = lazy(() => import('./tenant/pages/BranchManagement'));
const DepartmentManagement = lazy(() => import('./tenant/pages/DepartmentManagement'));
const RoleMaster = lazy(() => import('./tenant/pages/RoleMaster'));
const DoctorManagement = lazy(() => import('./tenant/pages/DoctorManagement'));
const StaffManagement = lazy(() => import('./tenant/pages/StaffManagement'));
const PatientManagement = lazy(() => import('./tenant/pages/PatientManagement'));
const Appointments = lazy(() => import('./tenant/pages/Appointments'));
const QueueManagement = lazy(() => import('./tenant/pages/QueueManagement'));
const Billing = lazy(() => import('./tenant/pages/Billing'));
const Payroll = lazy(() => import('./tenant/pages/Payroll'));

const Notifications = lazy(() => import('./tenant/pages/Notifications'));
const Reports = lazy(() => import('./tenant/pages/Reports'));
const InsuranceManagement = lazy(() => import('./tenant/pages/InsuranceManagement'));
const DoctorDashboard = lazy(() => import('./tenant/pages/DoctorDashboard'));
const DoctorAppointments = lazy(() => import('./tenant/pages/DoctorAppointments'));
const DoctorPatients = lazy(() => import('./tenant/pages/DoctorPatients'));
const DoctorNotifications = lazy(() => import('./tenant/pages/DoctorNotifications'));
const DoctorVirtualCare = lazy(() => import('./tenant/pages/DoctorVirtualCare'));
const DoctorSchedule = lazy(() => import('./tenant/pages/DoctorSchedule'));
const DoctorConsultation = lazy(() => import('./tenant/pages/DoctorConsultation'));
const DoctorConsultations = lazy(() => import('./tenant/pages/DoctorConsultations'));
const ConsultationDetail = lazy(() => import('./tenant/pages/ConsultationDetail'));
const DoctorCareTaskList = lazy(() => import('./tenant/pages/DoctorCareTaskList'));
const DoctorEmergency = lazy(() => import('./tenant/pages/DoctorEmergency'));
const CareReminderManager = lazy(() => import('./tenant/pages/CareReminderManager'));
const TenantRevenueAnalytics = lazy(() => import('./tenant/pages/RevenueAnalytics'));
const Telemedicine = lazy(() => import('./tenant/pages/Telemedicine'));
const VideoCall = lazy(() => import('./tenant/pages/VideoCall'));
const AnalyticsDashboard = lazy(() => import('./tenant/pages/AnalyticsDashboard'));
const ComplianceDashboard = lazy(() => import('./tenant/pages/ComplianceDashboard'));
const InventoryManagement = lazy(() => import('./tenant/pages/InventoryManagement'));
const BranchMonitor = lazy(() => import('./tenant/pages/BranchMonitor'));
const ClinicQRCode = lazy(() => import('./tenant/pages/QRCode'));
const MyProfile = lazy(() => import('./tenant/pages/MyProfile'));
const ClinicSettings = lazy(() => import('./tenant/pages/ClinicSettings'));
const Subscription = lazy(() => import('./tenant/pages/Subscription'));
const BookingPolicySettings = lazy(() => import('./tenant/pages/BookingPolicySettings'));
const JobPortalDashboard = lazy(() => import('./tenant/pages/JobPortalDashboard'));
const CreateJobPosting = lazy(() => import('./tenant/pages/CreateJobPosting'));
const ApplicantsTable = lazy(() => import('./tenant/pages/ApplicantsTable'));
const BulkUploads = lazy(() => import('./tenant/pages/BulkUploads'));
const PurchaseOrders = lazy(() => import('./tenant/pages/PurchaseOrders'));

const ReceptionistDashboard = lazy(() => import('./tenant/pages/ReceptionistDashboard'));
const ReceptionistAppointments = lazy(() => import('./tenant/pages/ReceptionistAppointments'));
const ReceptionistPatients = lazy(() => import('./tenant/pages/ReceptionistPatients'));
const ReceptionistQueue = lazy(() => import('./tenant/pages/ReceptionistQueue'));
const ReceptionistBilling = lazy(() => import('./tenant/pages/ReceptionistBilling'));
const ReceptionistNotifications = lazy(() => import('./tenant/pages/ReceptionistNotifications'));

const SupportDashboard = lazy(() => import('./tenant/pages/SupportDashboard'));
const SupportAppointments = lazy(() => import('./tenant/pages/SupportAppointments'));
const SupportNotifications = lazy(() => import('./tenant/pages/SupportNotifications'));

const BillingOfficerDashboard = lazy(() => import('./tenant/pages/BillingOfficerDashboard'));
const BillingOfficerInvoices = lazy(() => import('./tenant/pages/BillingOfficerInvoices'));
const BillingOfficerPayments = lazy(() => import('./tenant/pages/BillingOfficerPayments'));
const BillingOfficerInsurance = lazy(() => import('./tenant/pages/BillingOfficerInsurance'));
const BillingOfficerNotifications = lazy(() => import('./tenant/pages/BillingOfficerNotifications'));
const BillingOfficerCreditNotes = lazy(() => import('./tenant/pages/BillingOfficerCreditNotes'));

const AccountantDashboard = lazy(() => import('./tenant/pages/AccountantDashboard'));
const AccountantInvoices = lazy(() => import('./tenant/pages/AccountantInvoices'));
const AccountantReports = lazy(() => import('./tenant/pages/AccountantReports'));
const AccountantNotifications = lazy(() => import('./tenant/pages/AccountantNotifications'));

const HRDashboard = lazy(() => import('./tenant/pages/HRDashboard'));
const HRStaff = lazy(() => import('./tenant/pages/HRStaff'));
const HRPayroll = lazy(() => import('./tenant/pages/HRPayroll'));
const HRNotifications = lazy(() => import('./tenant/pages/HRNotifications'));

const ITDashboard = lazy(() => import('./tenant/pages/ITDashboard'));
const ITSettings = lazy(() => import('./tenant/pages/ITSettings'));

const ITNotifications = lazy(() => import('./tenant/pages/ITNotifications'));

const HolidayCalendar = lazy(() => import('./tenant/pages/HolidayCalendar'));
const TeamCalendar = lazy(() => import('./tenant/pages/TeamCalendar'));
const LeaveManagement = lazy(() => import('./tenant/pages/LeaveManagement'));
const DoctorAvailability = lazy(() => import('./tenant/pages/DoctorAvailability'));
import TenantProtectedRoute from './tenant/TenantProtectedRoute';
import PermissionRoute from './tenant/PermissionRoute';
import { TenantAuthProvider, useTenantAuth } from './tenant/TenantAuthContext';

/* Patient */
import PatientLayout from './patient/PatientLayout';
const PatientDashboard = lazy(() => import('./patient/pages/PatientDashboard'));
const PatientAppointments = lazy(() => import('./patient/pages/PatientAppointments'));
const PatientHealth = lazy(() => import('./patient/pages/PatientHealth'));
const PatientPayments = lazy(() => import('./patient/pages/PatientPayments'));
const PatientEmergency = lazy(() => import('./patient/pages/PatientEmergency'));
const PatientVideoCall = lazy(() => import('./patient/pages/PatientVideoCall'));
const PatientNotifications = lazy(() => import('./patient/pages/PatientNotifications'));
const PatientShareRecords = lazy(() => import('./patient/pages/PatientShareRecords'));
const PatientConsents = lazy(() => import('./patient/pages/PatientConsents'));
const PatientReviews = lazy(() => import('./patient/pages/PatientReviews'));
const PatientActivityLog = lazy(() => import('./patient/pages/PatientActivityLog'));
const PatientProfile = lazy(() => import('./patient/pages/PatientProfile'));
const PatientDependents = lazy(() => import('./patient/pages/PatientDependents'));
const PatientConsultationDetail = lazy(() => import('./patient/pages/PatientConsultationDetail'));
const SharedRecordView = lazy(() => import('./patient/pages/SharedRecordView'));
const PatientLogin = lazy(() => import('./patient/pages/PatientLogin'));
import { PatientAuthProvider } from './patient/PatientAuthContext';

/* Public Career Portal */
const Careers = lazy(() => import('./pages/Careers'));
const JobDetail = lazy(() => import('./pages/JobDetail'));

const ROLE_DASHBOARDS = {
  doctor: '/clinic/doctor-dashboard',
  receptionist: '/clinic/receptionist-dashboard',
  support_staff: '/clinic/support-dashboard',
  billing_officer: '/clinic/billing-officer-dashboard',
  accountant: '/clinic/accountant-dashboard',
  hr_payroll_manager: '/clinic/hr-dashboard',
  it_support: '/clinic/it-dashboard',
};

function ClinicIndex() {
  const { user } = useTenantAuth();
  const dest = ROLE_DASHBOARDS[user?.role];
  if (dest) return <Navigate to={dest} replace />;
  return <ClinicDashboard />;
}

/** Shown while a route's code-split chunk downloads. */
function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div
        className="w-8 h-8 rounded-full border-2 border-neutral-200 border-t-neutral-500 animate-spin"
        role="status"
        aria-label="Loading page"
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* Every navigation starts at the top — window and portal scroll shells */}
      <ScrollToTop />
      {/* Every page below is code-split, so the router needs a boundary to render
          while a route's chunk downloads. */}
      <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Landing page — fully standalone, no MainLayout */}
        <Route index element={<LandingPage />} />

        {/* Marketing */}
        <Route element={<MainLayout />}>
          <Route path="browse" element={<Browse />} />
          <Route path="clinics/:slug" element={<ClinicProfile />} />
          <Route path="features" element={<Features />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="about" element={<AboutUs />} />
          <Route path="contact" element={<Contact />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:slug" element={<BlogPost />} />
          {/* Career Portal — public job board */}
          <Route path="careers" element={<Careers />} />
          <Route path="careers/:slug" element={<JobDetail />} />
        </Route>

        {/* Auth pages */}
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Patient login (email-first flow) */}
        <Route path="patient/login" element={<PatientLogin />} />

        {/* Patient registration (from chatbot doctor discovery funnel) */}
        <Route path="patient/register" element={<PatientRegister />} />

        {/* Doctor profile + booking (public view, auth required for booking) */}
        <Route path="clinics/:slug/doctors/:doctorId" element={<DoctorProfile />} />
        <Route path="clinic/:slug/doctor/:doctorId" element={<DoctorProfile />} />

        {/* PLATFORM — All routes wrapped in single auth provider */}
        <Route path="platform" element={<PlatformAuthProvider><Outlet /></PlatformAuthProvider>}>
          {/* Public login route */}
          <Route path="login" element={<PlatformLogin />} />

          {/* Protected platform routes */}
          <Route element={<PlatformProtectedRoute><PlatformLayout /></PlatformProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="profile" element={<PlatformMyProfile />} />
            <Route path="tenants" element={<Tenants />} />
            {/* Must precede tenants/:slug, or "new" is read as a tenant slug. */}
            <Route path="tenants/new" element={<TenantCreate />} />
            <Route path="tenants/:slug" element={<TenantDetail />} />
            <Route path="plans" element={<Plans />} />
            <Route path="promotions" element={<Promotions />} />
            <Route path="feature-flags" element={<FeatureFlags />} />
            <Route path="revenue" element={<RevenueAnalytics />} />
            <Route path="subscription-analytics" element={<SubscriptionAnalytics />} />
            <Route path="custom-plan-builder" element={<CustomPlanBuilder />} />
            <Route path="users" element={<PlatformUsers />} />
            <Route path="tenants/:slug/integrations" element={<IntegrationSettings />} />
            <Route path="analytics" element={<PlatformAnalytics />} />
            <Route path="dental-scan-analytics" element={<DentalScanAnalytics />} />
            <Route path="job-portal" element={<JobPortalAnalytics />} />
            <Route path="monitoring" element={<SystemMonitoring />} />
            <Route path="contact-messages" element={<ContactMessages />} />
          </Route>
        </Route>

        {/* TENANT — All clinic routes wrapped in single auth provider */}
        <Route path="clinic" element={<TenantAuthProvider><Outlet /></TenantAuthProvider>}>
          {/* Public login route */}
          <Route path="login" element={<TenantLogin />} />

          {/* Protected clinic routes */}
          <Route element={<TenantProtectedRoute><TenantLayout /></TenantProtectedRoute>}>
            <Route index element={<ClinicIndex />} />
            <Route path="branches" element={<PermissionRoute requiredPermissions={['branch:read']}><BranchManagement /></PermissionRoute>} />
            <Route path="holidays" element={<PermissionRoute requiredPermissions={['holiday:read']}><HolidayCalendar /></PermissionRoute>} />
            <Route path="team-calendar" element={<PermissionRoute requiredPermissions={['appointment:read']}><TeamCalendar /></PermissionRoute>} />
            <Route path="leave-management" element={<PermissionRoute requiredPermissions={['user:read']}><LeaveManagement /></PermissionRoute>} />
            <Route path="departments" element={<PermissionRoute requiredPermissions={['department:read']}><DepartmentManagement /></PermissionRoute>} />
            <Route path="roles" element={<PermissionRoute requiredPermissions={['user:read']}><RoleMaster /></PermissionRoute>} />
            <Route path="doctors" element={<PermissionRoute requiredPermissions={['user:read']}><DoctorManagement /></PermissionRoute>} />
            <Route path="staff" element={<PermissionRoute requiredPermissions={['user:read']}><StaffManagement /></PermissionRoute>} />
            <Route path="patients" element={<PermissionRoute requiredPermissions={['patient:read']}><PatientManagement /></PermissionRoute>} />
            <Route path="bulk-uploads" element={<PermissionRoute requiredPermissions={['user:create']}><BulkUploads /></PermissionRoute>} />
            <Route path="appointments" element={<PermissionRoute requiredPermissions={['appointment:read']}><Appointments /></PermissionRoute>} />
            <Route path="doctor-availability" element={<PermissionRoute requiredPermissions={['appointment:read']}><DoctorAvailability /></PermissionRoute>} />
            <Route path="queue" element={<PermissionRoute requiredPermissions={['queue:read']}><QueueManagement /></PermissionRoute>} />
            <Route path="inventory" element={<PermissionRoute requiredPermissions={['inventory:read']}><InventoryManagement /></PermissionRoute>} />
            <Route path="purchase-orders" element={<PermissionRoute requiredPermissions={['purchaseOrder:read']}><PurchaseOrders /></PermissionRoute>} />
            <Route path="billing" element={<PermissionRoute requiredPermissions={['invoice:read']}><Billing /></PermissionRoute>} />
            <Route path="insurance" element={<PermissionRoute requiredPermissions={['insurance:read']}><InsuranceManagement /></PermissionRoute>} />
            <Route path="payroll" element={<PermissionRoute requiredPermissions={['payroll:read']}><Payroll /></PermissionRoute>} />

            <Route path="notifications" element={<Notifications />} />
            <Route path="reports" element={<PermissionRoute requiredPermissions={['report:generate']}><Reports /></PermissionRoute>} />
            <Route path="receptionist-dashboard" element={<ReceptionistDashboard />} />
            <Route path="receptionist-appointments" element={<ReceptionistAppointments />} />
            <Route path="receptionist-patients" element={<ReceptionistPatients />} />
            <Route path="receptionist-queue" element={<ReceptionistQueue />} />
            <Route path="receptionist-billing" element={<ReceptionistBilling />} />
            <Route path="receptionist-notifications" element={<ReceptionistNotifications />} />
            <Route path="support-dashboard" element={<SupportDashboard />} />
            <Route path="support-appointments" element={<SupportAppointments />} />
            <Route path="support-notifications" element={<SupportNotifications />} />
            <Route path="billing-officer-dashboard" element={<BillingOfficerDashboard />} />
            <Route path="billing-officer-invoices" element={<BillingOfficerInvoices />} />
            <Route path="billing-officer-payments" element={<BillingOfficerPayments />} />
            <Route path="billing-officer-insurance" element={<BillingOfficerInsurance />} />
            <Route path="billing-officer-credit-notes" element={<BillingOfficerCreditNotes />} />
            <Route path="billing-officer-notifications" element={<BillingOfficerNotifications />} />
            <Route path="accountant-dashboard" element={<AccountantDashboard />} />
            <Route path="accountant-invoices" element={<AccountantInvoices />} />
            <Route path="accountant-reports" element={<AccountantReports />} />
            <Route path="accountant-notifications" element={<AccountantNotifications />} />
            <Route path="hr-dashboard" element={<HRDashboard />} />
            <Route path="hr-staff" element={<HRStaff />} />
            <Route path="hr-payroll" element={<HRPayroll />} />
            <Route path="hr-notifications" element={<HRNotifications />} />
            <Route path="it-dashboard" element={<ITDashboard />} />
            <Route path="it-settings" element={<ITSettings />} />

            <Route path="it-notifications" element={<ITNotifications />} />
            <Route path="doctor-dashboard" element={<DoctorDashboard />} />
            <Route path="doctor-appointments" element={<DoctorAppointments />} />
            <Route path="doctor-patients" element={<DoctorPatients />} />
            <Route path="doctor-notifications" element={<DoctorNotifications />} />
            <Route path="doctor-virtual-care" element={<DoctorVirtualCare />} />
            <Route path="doctor-care-tasks" element={<DoctorCareTaskList />} />
            <Route path="doctor-schedule" element={<DoctorSchedule />} />
            <Route path="doctor-emergency" element={<PermissionRoute requiredPermissions={['emergency:read']}><DoctorEmergency /></PermissionRoute>} />
            <Route path="doctor-consultation/:appointmentId" element={<DoctorConsultation />} />
            <Route path="care-reminders/:patientId" element={<CareReminderManager />} />
            <Route path="consultations" element={<PermissionRoute requiredPermissions={['record:read']}><DoctorConsultations /></PermissionRoute>} />
            <Route path="consultation/:appointmentId" element={<DoctorConsultation />} />
            <Route path="consultation-detail/:appointmentId" element={<PermissionRoute requiredPermissions={['record:read']}><ConsultationDetail /></PermissionRoute>} />
            <Route path="revenue" element={<PermissionRoute requiredPermissions={['revenueReport:view']}><TenantRevenueAnalytics /></PermissionRoute>} />
            <Route path="telemedicine" element={<PermissionRoute requiredPermissions={['telemedicine:read']}><Telemedicine /></PermissionRoute>} />
            <Route path="telemedicine/:id" element={<VideoCall />} />
            <Route path="compliance" element={<PermissionRoute requiredPermissions={['careCompliance:read']}><ComplianceDashboard /></PermissionRoute>} />
            <Route path="analytics" element={<PermissionRoute requiredPermissions={['clinicAnalytics:view']}><AnalyticsDashboard /></PermissionRoute>} />
            <Route path="branch-monitor" element={<PermissionRoute requiredPermissions={['branch:read']}><BranchMonitor /></PermissionRoute>} />
            <Route path="qr-code" element={<ClinicQRCode />} />
            <Route path="profile" element={<MyProfile />} />
            <Route path="settings" element={<PermissionRoute requiredPermissions={['clinic:update']}><ClinicSettings /></PermissionRoute>} />
            <Route path="subscription" element={<PermissionRoute requiredPermissions={['subscription:read']}><Subscription /></PermissionRoute>} />
            <Route path="booking-policy" element={<PermissionRoute requiredPermissions={['clinic:update']}><BookingPolicySettings /></PermissionRoute>} />
            {/* Job Portal */}
            <Route path="jobs" element={<PermissionRoute requiredPermissions={['job:read']}><JobPortalDashboard /></PermissionRoute>} />
            <Route path="jobs/new" element={<PermissionRoute requiredPermissions={['job:create']}><CreateJobPosting /></PermissionRoute>} />
            <Route path="jobs/:id/edit" element={<PermissionRoute requiredPermissions={['job:update']}><CreateJobPosting /></PermissionRoute>} />
            <Route path="jobs/:jobId/applicants" element={<PermissionRoute requiredPermissions={['application:read']}><ApplicantsTable /></PermissionRoute>} />
          </Route>
        </Route>

        {/* PATIENT PORTAL — requires patient auth (same localStorage tokens as chatbot funnel) */}
        <Route path="patient" element={<TenantAuthProvider><PatientAuthProvider><PatientLayout /></PatientAuthProvider></TenantAuthProvider>}>
          <Route index element={<PatientDashboard />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="health" element={<PatientHealth />} />
          <Route path="payments" element={<PatientPayments />} />
          <Route path="emergency" element={<PatientEmergency />} />
          <Route path="share-records" element={<PatientShareRecords />} />
          <Route path="consents" element={<PatientConsents />} />
          <Route path="reviews" element={<PatientReviews />} />
          <Route path="activity-log" element={<PatientActivityLog />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="dependents" element={<PatientDependents />} />
          <Route path="notifications" element={<PatientNotifications />} />
          <Route path="video/:appointmentId" element={<PatientVideoCall />} />
          <Route path="consultation/:appointmentId" element={<PatientConsultationDetail />} />
        </Route>

        {/* Public shared record */}
        <Route path="shared/:token" element={<SharedRecordView />} />

      </Routes>
        </Suspense>
    </BrowserRouter>
  );
}