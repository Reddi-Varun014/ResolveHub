import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './AuthContext.jsx';
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from '../services/auth.js';
import { api } from '../services/api.js';
import { installSession401Handler } from '../services/session401Handler.js';

const initialState = {
  status: 'loading',
  user: null,
};

function isRequestCanceled(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'AbortError';
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(initialState);
  const authStateRef = useRef(initialState);
  const operationRef = useRef(0);
  const sessionEpochRef = useRef(0);

  const updateAuthState = useCallback((nextState) => {
    authStateRef.current = nextState;
    setAuthState(nextState);
  }, []);

  const verifySession = useCallback(async ({ signal } = {}) => {
    const operation = ++operationRef.current;
    updateAuthState({ status: 'loading', user: null });

    try {
      const user = await getCurrentUser({ signal });
      if (operation !== operationRef.current) {
        return false;
      }

      sessionEpochRef.current += 1;
      updateAuthState({ status: 'authenticated', user });
      return true;
    } catch (error) {
      if (isRequestCanceled(error) || operation !== operationRef.current) {
        return false;
      }

      if (error.response?.status === 401) {
        sessionEpochRef.current += 1;
        updateAuthState({ status: 'unauthenticated', user: null });
      } else {
        updateAuthState({ status: 'unavailable', user: null });
      }
      return false;
    }
  }, [updateAuthState]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        void verifySession({ signal: controller.signal });
      }
    });

    return () => {
      controller.abort();
      operationRef.current += 1;
    };
  }, [verifySession]);

  const completeAuthentication = useCallback(async (request) => {
    const operation = ++operationRef.current;
    const user = await request();

    if (operation !== operationRef.current) {
      return false;
    }

    sessionEpochRef.current += 1;
    updateAuthState({ status: 'authenticated', user });
    return true;
  }, [updateAuthState]);

  const login = useCallback(
    (credentials) => completeAuthentication(() => loginRequest(credentials)),
    [completeAuthentication],
  );
  const register = useCallback(
    (credentials) => completeAuthentication(() => registerRequest(credentials)),
    [completeAuthentication],
  );

  const logout = useCallback(async () => {
    const operation = ++operationRef.current;
    await logoutRequest();

    if (operation !== operationRef.current) {
      return false;
    }

    sessionEpochRef.current += 1;
    updateAuthState({ status: 'unauthenticated', user: null });
    return true;
  }, [updateAuthState]);

  const handleSessionExpired = useCallback((requestEpoch) => {
    if (
      requestEpoch !== sessionEpochRef.current
      || authStateRef.current.status !== 'authenticated'
    ) {
      return;
    }

    sessionEpochRef.current += 1;
    operationRef.current += 1;
    updateAuthState({ status: 'unauthenticated', user: null });
    toast.error('Your session expired. Please sign in again.');
  }, [updateAuthState]);

  useEffect(
    () => installSession401Handler(api, {
      getSessionEpoch: () => sessionEpochRef.current,
      onSessionExpired: handleSessionExpired,
    }),
    [handleSessionExpired],
  );

  const value = useMemo(() => ({
    ...authState,
    isAuthenticated: authState.status === 'authenticated',
    login,
    register,
    logout,
    retrySession: () => verifySession(),
  }), [authState, login, logout, register, verifySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
