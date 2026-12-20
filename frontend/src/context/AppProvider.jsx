import { useCallback, useMemo, useRef, useState } from 'react';
import { AppContext } from './AppContext.jsx';

export function AppProvider({ children }) {
  const [isMobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [shouldRestoreMenuFocus, setShouldRestoreMenuFocus] = useState(false);
  const mobileMenuTriggerRef = useRef(null);

  const registerMobileMenuTrigger = useCallback((trigger) => {
    mobileMenuTriggerRef.current = trigger;
  }, []);
  const openMobileNavigation = useCallback((trigger) => {
    if (trigger) mobileMenuTriggerRef.current = trigger;
    setShouldRestoreMenuFocus(false);
    setMobileNavigationOpen(true);
  }, []);
  const closeMobileNavigation = useCallback(({ restoreFocus = true } = {}) => {
    setMobileNavigationOpen(false);
    setShouldRestoreMenuFocus(restoreFocus);
  }, []);
  const restoreMobileMenuFocus = useCallback(() => {
    if (mobileMenuTriggerRef.current?.isConnected) {
      mobileMenuTriggerRef.current.focus();
    }
    setShouldRestoreMenuFocus(false);
  }, []);
  const value = useMemo(() => ({
    isMobileNavigationOpen,
    registerMobileMenuTrigger,
    openMobileNavigation,
    closeMobileNavigation,
    shouldRestoreMenuFocus,
    restoreMobileMenuFocus,
  }), [
    closeMobileNavigation,
    isMobileNavigationOpen,
    openMobileNavigation,
    registerMobileMenuTrigger,
    restoreMobileMenuFocus,
    shouldRestoreMenuFocus,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
