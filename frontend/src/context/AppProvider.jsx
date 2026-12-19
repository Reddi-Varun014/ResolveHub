import { useState } from 'react';
import { AppContext } from './AppContext.jsx';

export function AppProvider({ children }) {
  const [isMobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  const value = {
    isMobileNavigationOpen,
    openMobileNavigation: () => setMobileNavigationOpen(true),
    closeMobileNavigation: () => setMobileNavigationOpen(false),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
