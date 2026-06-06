import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import AppLayout from '../components/layout/AppLayout';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import VendorsPage from '../pages/vendors/VendorsPage';
import RFQCreatePage from '../pages/rfqs/RFQCreatePage';
import RFQListPage from '../pages/rfqs/RFQListPage';
import RFQDetailPage from '../pages/rfqs/RFQDetailPage';
import QuotationComparisonPage from '../pages/rfqs/QuotationComparisonPage';
import QuotationSubmitPage from '../pages/quotations/QuotationSubmitPage';
import ApprovalsListPage from '../pages/approvals/ApprovalsListPage';
import ApprovalDetailPage from '../pages/approvals/ApprovalDetailPage';
import PODetailPage from '../pages/purchase-orders/PODetailPage';
import ActivityLogsPage from '../pages/activity/ActivityLogsPage';
import ReportsPage from '../pages/reports/ReportsPage';
import { ErrorBoundary } from '../components/error/ErrorBoundary';
import MyQuotationsPage from '../pages/vendor-portal/MyQuotationsPage';
import MyPOsPage from '../pages/vendor-portal/MyPOsPage';
import UsersPage from '../pages/admin/UsersPage';

const ProtectedRoute = ({ requiredRoles }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  if (requiredRoles && user && !requiredRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <ErrorBoundary>
      <AppLayout><Outlet /></AppLayout>
    </ErrorBoundary>
  );
};

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'vendors', element: <VendorsPage /> },
      { path: 'rfqs', element: <RFQListPage /> },
      { path: 'rfqs/:id', element: <RFQDetailPage /> },
      { path: 'rfqs/:id/compare', element: <QuotationComparisonPage /> },
      { path: 'rfqs/create', element: <RFQCreatePage /> },
      { path: 'quotations/submit/:id', element: <QuotationSubmitPage /> },
      { path: 'approvals', element: <ApprovalsListPage /> },
      { path: 'approvals/:id', element: <ApprovalDetailPage /> },
      { path: 'approvals/action/:id', element: <ApprovalDetailPage /> },
      { path: 'purchase-orders/:id', element: <PODetailPage /> },
      { path: 'activity', element: <ActivityLogsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'my-quotations', element: <MyQuotationsPage /> },
      { path: 'my-pos', element: <MyPOsPage /> },
      { path: 'admin/users', element: <UsersPage />, requiredRoles: ['admin'] },
    ]
  }
]);

