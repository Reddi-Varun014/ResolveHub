import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import EditTicketPage from '../pages/EditTicketPage.jsx';
import { GuestOnlyRoute } from './GuestOnlyRoute.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import NewTicketPage from '../pages/NewTicketPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import TicketDetailPage from '../pages/TicketDetailPage.jsx';
import TicketsPage from '../pages/TicketsPage.jsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate replace to="/dashboard" />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="tickets" element={<TicketsPage />} />
          <Route path="tickets/new" element={<NewTicketPage />} />
          <Route path="tickets/:id/edit" element={<EditTicketPage />} />
          <Route path="tickets/:id" element={<TicketDetailPage />} />
        </Route>
      </Route>
      <Route element={<AppLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
