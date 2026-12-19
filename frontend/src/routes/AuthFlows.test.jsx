import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '../context/AppProvider.jsx';
import { AuthProvider } from '../context/AuthProvider.jsx';
import { getCurrentUser, login, logout, register } from '../services/auth.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Header } from '../components/layout/Header.jsx';
import { GuestOnlyRoute } from './GuestOnlyRoute.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

vi.mock('../services/auth.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const user = { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com' };

function ProtectedPage() {
  const location = useLocation();

  return (
    <>
      <Header />
      <p data-testid="protected-content">
        {location.pathname}{location.search}
      </p>
    </>
  );
}

function renderFlows(initialEntries) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProvider>
        <AuthProvider>
          <Routes>
            <Route element={<GuestOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<ProtectedPage />} />
              <Route path="/tickets" element={<ProtectedPage />} />
              <Route path="/tickets/:id" element={<ProtectedPage />} />
              <Route path="/tickets/:id/edit" element={<ProtectedPage />} />
            </Route>
            <Route path="*" element={<p>Not found</p>} />
          </Routes>
        </AuthProvider>
      </AppProvider>
    </MemoryRouter>,
  );
}

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('authentication routes and forms', () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockRejectedValue({ response: { status: 401 } });
    login.mockReset();
    register.mockReset();
    logout.mockReset();
  });

  it('redirects protected routes to login without rendering protected content', async () => {
    renderFlows(['/tickets?status=Open']);

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
  });

  it('restores a session and redirects guests away from login safely', async () => {
    getCurrentUser.mockResolvedValue(user);
    renderFlows([{ pathname: '/login', state: { from: '/tickets?status=Open' } }]);

    expect(await screen.findByTestId('protected-content')).toHaveTextContent('/tickets?status=Open');
  });

  it('logs in and returns to the original internal destination', async () => {
    const userActions = userEvent.setup();
    login.mockResolvedValue(user);
    renderFlows(['/tickets?status=Open']);

    await screen.findByRole('heading', { name: 'Welcome back' });
    await userActions.type(screen.getByLabelText('Email'), ' ADA@EXAMPLE.COM ');
    await userActions.type(screen.getByLabelText('Password'), 'password123');
    await userActions.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByTestId('protected-content')).toHaveTextContent('/tickets?status=Open');
    expect(login).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'password123',
    });
  });

  it('shows invalid credentials and network failures without authenticating', async () => {
    const userActions = userEvent.setup();
    login
      .mockRejectedValueOnce({ response: { status: 401 } })
      .mockRejectedValueOnce(new Error('offline'));
    renderFlows(['/login']);

    await screen.findByRole('heading', { name: 'Welcome back' });
    await userActions.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userActions.type(screen.getByLabelText('Password'), 'password123');
    await userActions.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    await userActions.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach ResolveHub');
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('blocks duplicate login submissions while the request is pending', async () => {
    const request = deferred();
    const userActions = userEvent.setup();
    login.mockReturnValue(request.promise);
    renderFlows(['/login']);

    await screen.findByRole('heading', { name: 'Welcome back' });
    await userActions.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userActions.type(screen.getByLabelText('Password'), 'password123');
    const form = screen.getByRole('button', { name: 'Sign in' }).closest('form');
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(login).toHaveBeenCalledOnce();
    request.resolve(user);
    expect(await screen.findByTestId('protected-content')).toBeInTheDocument();
  });

  it('validates fields before sending a login request', async () => {
    const userActions = userEvent.setup();
    renderFlows(['/login']);

    await screen.findByRole('heading', { name: 'Welcome back' });
    await userActions.type(screen.getByLabelText('Email'), 'invalid');
    await userActions.type(screen.getByLabelText('Password'), 'short');
    await userActions.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password must be between 8 and 128 characters.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('registers with normalized identity fields and never sends confirmPassword', async () => {
    const userActions = userEvent.setup();
    register.mockResolvedValue(user);
    renderFlows(['/register']);

    await screen.findByRole('heading', { name: 'Create your account' });
    await userActions.type(screen.getByLabelText('Name'), '  Ada Lovelace  ');
    await userActions.type(screen.getByLabelText('Email'), ' ADA@EXAMPLE.COM ');
    await userActions.type(screen.getByLabelText('Password'), 'password123');
    await userActions.type(screen.getByLabelText('Confirm password'), 'password123');
    await userActions.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByTestId('protected-content')).toHaveTextContent('/dashboard');
    expect(register).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });
  });

  it('prevents a mismatched confirmation and reports duplicate registrations', async () => {
    const userActions = userEvent.setup();
    register.mockRejectedValueOnce({ response: { status: 409 } });
    renderFlows(['/register']);

    await screen.findByRole('heading', { name: 'Create your account' });
    await userActions.type(screen.getByLabelText('Name'), 'Ada');
    await userActions.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userActions.type(screen.getByLabelText('Password'), 'password123');
    await userActions.type(screen.getByLabelText('Confirm password'), 'different123');
    await userActions.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();

    await userActions.clear(screen.getByLabelText('Confirm password'));
    await userActions.type(screen.getByLabelText('Confirm password'), 'password123');
    await userActions.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
  });

  it('shows the signed-in user and redirects only after logout succeeds', async () => {
    const userActions = userEvent.setup();
    getCurrentUser.mockResolvedValue(user);
    logout.mockResolvedValue({});
    renderFlows(['/dashboard']);

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    await userActions.click(screen.getByRole('button', { name: 'Sign out, Ada Lovelace' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
  });

  it('keeps the session active and allows retry when logout fails', async () => {
    const userActions = userEvent.setup();
    getCurrentUser.mockResolvedValue(user);
    logout.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({});
    renderFlows(['/dashboard']);

    expect(await screen.findByTestId('protected-content')).toBeInTheDocument();
    const signOutButton = screen.getByRole('button', { name: 'Sign out, Ada Lovelace' });
    await userActions.click(signOutButton);

    await waitFor(() => expect(signOutButton).toBeEnabled());
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    await userActions.click(signOutButton);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(2);
  });
});
