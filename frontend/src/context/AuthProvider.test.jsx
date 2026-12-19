import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthProvider.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';

vi.mock('../services/auth.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

import {
  getCurrentUser,
  login,
  logout,
} from '../services/auth.js';

const restoredUser = { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com' };

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function AuthProbe() {
  const auth = useAuth();

  return (
    <div>
      <output data-testid="auth-status">{auth.status}</output>
      <output data-testid="auth-user">{auth.user?.name ?? ''}</output>
      <button onClick={() => auth.retrySession()} type="button">Retry</button>
      <button onClick={() => auth.login({ email: 'ada@example.com', password: 'password' })} type="button">
        Sign in
      </button>
      <button onClick={() => auth.logout().catch(() => {})} type="button">Sign out</button>
      <button onClick={() => api.get('/tickets').catch(() => {})} type="button">
        Fetch protected data
      </button>
    </div>
  );
}

function renderProvider({ strict = false } = {}) {
  const content = <AuthProvider><AuthProbe /></AuthProvider>;
  return render(strict ? <StrictMode>{content}</StrictMode> : content);
}

describe('AuthProvider', () => {
  beforeEach(() => {
    getCurrentUser.mockReset();
    login.mockReset();
    logout.mockReset();
  });

  it('gates content while checking and restores the cookie session', async () => {
    const request = deferred();
    getCurrentUser.mockReturnValue(request.promise);
    renderProvider();

    expect(screen.getByTestId('auth-status')).toHaveTextContent('loading');
    request.resolve(restoredUser);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('auth-user')).toHaveTextContent('Ada Lovelace');
  });

  it('distinguishes an unauthenticated session from an unavailable service and retries', async () => {
    getCurrentUser
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(restoredUser);
    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('unavailable');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(getCurrentUser).toHaveBeenCalledTimes(2);
  });

  it('ignores a stale initialization response after a newer login', async () => {
    const sessionRequest = deferred();
    const loginRequest = deferred();
    getCurrentUser.mockReturnValue(sessionRequest.promise);
    login.mockReturnValue(loginRequest.promise);
    renderProvider();

    await waitFor(() => expect(getCurrentUser).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(login).toHaveBeenCalledOnce());
    loginRequest.resolve(restoredUser);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    sessionRequest.resolve({ ...restoredUser, name: 'Stale user' });
    await waitFor(() => {
      expect(screen.getByTestId('auth-user')).toHaveTextContent('Ada Lovelace');
    });
  });

  it('does not duplicate session verification in StrictMode', async () => {
    getCurrentUser.mockResolvedValue(restoredUser);
    renderProvider({ strict: true });

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(getCurrentUser).toHaveBeenCalledOnce();
  });

  it('aborts a pending session request when the provider unmounts', async () => {
    const request = deferred();
    let signal;
    getCurrentUser.mockImplementation(({ signal: requestSignal }) => {
      signal = requestSignal;
      return request.promise;
    });
    const view = renderProvider();

    await waitFor(() => expect(getCurrentUser).toHaveBeenCalledOnce());
    view.unmount();
    expect(signal.aborted).toBe(true);
    request.resolve(restoredUser);
  });

  it('clears state only after logout succeeds and retains it after failure', async () => {
    getCurrentUser.mockResolvedValue(restoredUser);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));

    logout.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({});
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated'));
  });

  it('invalidates an authenticated session after a protected API 401', async () => {
    const originalAdapter = api.defaults.adapter;
    getCurrentUser.mockResolvedValue(restoredUser);
    api.defaults.adapter = (config) => Promise.reject({
      config,
      response: { config, status: 401 },
    });

    try {
      renderProvider();
      await waitFor(() => {
        expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
      });
      fireEvent.click(screen.getByRole('button', { name: 'Fetch protected data' }));
      await waitFor(() => {
        expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
      });
    } finally {
      api.defaults.adapter = originalAdapter;
    }
  });

  it.each([403, 429, 500])(
    'does not invalidate the session after an authenticated API %s response',
    async (status) => {
      const originalAdapter = api.defaults.adapter;
      getCurrentUser.mockResolvedValue(restoredUser);
      api.defaults.adapter = (config) => Promise.reject({
        config,
        response: { config, status },
      });

      try {
        renderProvider();
        await waitFor(() => {
          expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
        });
        fireEvent.click(screen.getByRole('button', { name: 'Fetch protected data' }));
        await waitFor(() => {
          expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
        });
      } finally {
        api.defaults.adapter = originalAdapter;
      }
    },
  );
});
