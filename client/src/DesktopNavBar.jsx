import { useEffect } from 'react';
import {
  HouseIcon,
  ListChecksIcon,
  CalendarBlankIcon,
  GearIcon,
  SignOutIcon,
  XIcon
} from '@phosphor-icons/react';

function DesktopNavBar({
  isOpen,
  onClose,
  activePage,
  onNavigate,
  onLogout
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (page) => {
    onNavigate?.(page);
    onClose?.();
  };

  return (
    <div
      className="desktop-nav-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <aside
        className="desktop-nav-drawer"
        aria-label="Desktop navigation"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="desktop-nav-primary">
          <div className="desktop-nav-top">
            <span className="desktop-nav-brand">Ontimely</span>
            <button
              type="button"
              className="desktop-nav-close"
              aria-label="Close navigation menu"
              onClick={onClose}
            >
              <XIcon size={18} />
            </button>
          </div>

          <nav className="desktop-nav-links">
            <button
              type="button"
              className={`desktop-nav-item ${activePage === 'home' ? 'is-active' : ''}`}
              onClick={() => handleSelect('home')}
            >
              <HouseIcon size={18} />
              <span>Home</span>
            </button>

            <button
              type="button"
              className={`desktop-nav-item ${activePage === 'assignments' ? 'is-active' : ''}`}
              onClick={() => handleSelect('assignments')}
            >
              <ListChecksIcon size={18} />
              <span>Assignments</span>
            </button>

            <button
              type="button"
              className={`desktop-nav-item ${activePage === 'calendar' ? 'is-active' : ''}`}
              onClick={() => handleSelect('calendar')}
            >
              <CalendarBlankIcon size={18} />
              <span>Calendar</span>
            </button>
          </nav>
        </div>

        <div className="desktop-nav-footer">
          <button
            type="button"
            className={`desktop-nav-item ${activePage === 'settings' ? 'is-active' : ''}`}
            onClick={() => handleSelect('settings')}
          >
            <GearIcon size={18} />
            <span>Settings</span>
          </button>

          <button
            type="button"
            className="desktop-nav-item is-logout"
            onClick={() => {
              onClose?.();
              onLogout?.();
            }}
          >
            <SignOutIcon size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}

export default DesktopNavBar;