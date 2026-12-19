import { NavLink } from 'react-router-dom';
import { useAppContext } from '../../hooks/useAppContext.js';
import { primaryNavigation } from '../../utils/navigation.js';

export function PrimaryNav() {
  const { closeMobileNavigation } = useAppContext();

  return (
    <nav aria-label="Primary navigation" className="space-y-1.5">
      {primaryNavigation.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={closeMobileNavigation}
          className={({ isActive }) =>
            `nav-link ${isActive ? 'nav-link-active' : 'nav-link-idle'}`
          }
        >
          <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
