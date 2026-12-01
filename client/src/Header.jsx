import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ListIcon,
  GearSixIcon,
  XIcon
} from '@phosphor-icons/react';

function Header({
  user,
  avatarUrl,
  onOpenSettings,
  onOpenFullProfile,
  onOpenDesktopNav
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);

  const resolvedAvatar =
    avatarUrl ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.avatarUrl ||
    user?.user_metadata?.picture ||
    '';

  const displayName =
    user?.user_metadata?.name?.trim() ||
    user?.email?.split('@')[0] ||
    'Dex';

  const email = user?.email || '';
  const initial = (displayName || 'D').slice(0, 1).toUpperCase();

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedAvatar]);

  useEffect(() => {
    if (!overlayOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOverlayOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [overlayOpen]);

  const overlayNode = overlayOpen ? (
    <div
      className="profile-overlay-backdrop"
      onClick={() => setOverlayOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Profile preview"
    >
      <div
        className="profile-overlay-square"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="profile-overlay-close"
          aria-label="Close profile overlay"
          onClick={() => setOverlayOpen(false)}
        >
          <XIcon size={16} />
        </button>

        <div className="profile-overlay-avatar">
          {resolvedAvatar && !imgFailed ? (
            <img
              src={resolvedAvatar}
              alt={displayName}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span>{initial}</span>
          )}
        </div>

        <p className="profile-overlay-name">{displayName}</p>
        {email && <p className="profile-overlay-email">{email}</p>}

        {onOpenFullProfile && (
          <button
            type="button"
            className="profile-overlay-edit-btn"
            onClick={() => {
              setOverlayOpen(false);
              onOpenFullProfile();
            }}
          >
            Edit Profile
          </button>
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      <header className="header">
        <div className="header-left">
          <button
            type="button"
            className="header-avatar-btn"
            aria-label="Open profile overlay"
            onClick={() => setOverlayOpen((prev) => !prev)}
          >
            {resolvedAvatar && !imgFailed ? (
              <img
                src={resolvedAvatar}
                alt="Profile"
                className="header-avatar"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span
                className="header-avatar header-avatar-fallback"
                aria-label="Profile"
              >
                {initial}
              </span>
            )}
          </button>
          <h2>Hi, {displayName}</h2>
        </div>

        <div className="header-right">
          <button
            type="button"
            className="header-button btn btn-outline icon icon-md"
            aria-label="Settings"
            onClick={onOpenSettings}
          >
            <GearSixIcon size={20} />
          </button>

          <button
            type="button"
            className="header-button btn btn-outline icon icon-md desktop-menu-btn"
            aria-label="Open navigation menu"
            onClick={onOpenDesktopNav}
          >
            <ListIcon size={20} />
          </button>
        </div>
      </header>

      {overlayNode && createPortal(overlayNode, document.body)}
    </>
  );
}

export default Header;