import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  Users,
  Wrench,
  Laptop,
  BarChart3,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import SupportDashboard from './pages/support/SupportDashboard';
import TicketsPage from './pages/TicketsPage';
import EmployeesPage from './pages/EmployeesPage';
import SupportStaffPage from './pages/SupportStaffPage';
import AssetsPage from './pages/AssetsPage';
import MyAssetsPage from './pages/MyAssetsPage';
import ReportsPage from './pages/ReportsPage';
import AuditLogsPage from './pages/AuditLogsPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-ag-bg flex items-center justify-center text-sm text-ag-text-muted">
        Verifying session...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'it_support') return <Navigate to="/support" replace />;
  return <Navigate to="/employee" replace />;
}

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/tickets', label: 'All Tickets', icon: Ticket },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/support-staff', label: 'IT Support Staff', icon: Wrench },
  { to: '/admin/assets', label: 'IT Assets', icon: Laptop },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
];

const EMPLOYEE_NAV = [
  { to: '/employee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employee/tickets', label: 'My Tickets', icon: Ticket },
  { to: '/employee/assets', label: 'My Assets', icon: Laptop },
  { to: '/employee/profile', label: 'Profile', icon: UserCircle },
];

const SUPPORT_NAV = [
  { to: '/support', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/support/tickets', label: 'Ticket Queue', icon: Ticket },
  { to: '/support/assets', label: 'Asset Inventory', icon: Laptop },
  { to: '/support/reports', label: 'Reports', icon: BarChart3 },
  { to: '/support/profile', label: 'Profile', icon: UserCircle },
];

function PortalLayout({ title, breadcrumbs, navItems }) {
  return (
    <AppShell title={title} breadcrumbs={breadcrumbs} navItems={navItems}>
      <Outlet />
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RoleRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Administrator Portal */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<PortalLayout title="Administrator Workspace" breadcrumbs={['Admin']} navItems={ADMIN_NAV} />}>
                <Route index element={<AdminDashboard />} />
                <Route path="tickets" element={<TicketsPage />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="support-staff" element={<SupportStaffPage />} />
                <Route path="assets" element={<AssetsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
              </Route>
            </Route>

            {/* Employee Portal */}
            <Route element={<ProtectedRoute allowedRoles={['employee', 'admin', 'it_support']} />}>
              <Route path="/employee" element={<PortalLayout title="Employee Self-Service" breadcrumbs={['Employee']} navItems={EMPLOYEE_NAV} />}>
                <Route index element={<EmployeeDashboard />} />
                <Route path="tickets" element={<TicketsPage />} />
                <Route path="assets" element={<MyAssetsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* IT Support Portal */}
            <Route element={<ProtectedRoute allowedRoles={['it_support', 'admin']} />}>
              <Route path="/support" element={<PortalLayout title="IT Support Desk" breadcrumbs={['IT Support']} navItems={SUPPORT_NAV} />}>
                <Route index element={<SupportDashboard />} />
                <Route path="tickets" element={<TicketsPage />} />
                <Route path="assets" element={<AssetsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
