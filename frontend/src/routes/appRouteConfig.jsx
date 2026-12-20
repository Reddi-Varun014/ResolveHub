import { Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from '../context/AuthProvider.jsx';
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

export const appRoutes = [{
  element: (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  ),
  children: [
    {
      element: <GuestOnlyRoute />,
      children: [
        {
          element: <AuthLayout />,
          children: [
            { path: 'login', element: <LoginPage /> },
            { path: 'register', element: <RegisterPage /> },
          ],
        },
      ],
    },
    {
      element: <ProtectedRoute />,
      children: [
        {
          element: <AppLayout />,
          children: [
            { index: true, element: <Navigate replace to="/dashboard" /> },
            { path: 'dashboard', element: <DashboardPage /> },
            { path: 'tickets', element: <TicketsPage /> },
            { path: 'tickets/new', element: <NewTicketPage /> },
            { path: 'tickets/:id/edit', element: <EditTicketPage /> },
            { path: 'tickets/:id', element: <TicketDetailPage /> },
          ],
        },
      ],
    },
    {
      element: <AppLayout />,
      children: [{ path: '*', element: <NotFoundPage /> }],
    },
  ],
}];
