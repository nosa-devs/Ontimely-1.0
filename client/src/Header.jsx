import { GearSixIcon, BellSimpleIcon } from '@phosphor-icons/react';

function Header({ user, onOpenSettings }) {
  const displayName =
    user?.user_metadata?.name?.trim() ||
    user?.email?.split('@')[0] ||
    'Dex';

  return (
    <header className="header">
      <div className="header-left">
        <img
          src="/profile.png"
          alt="Profile"
          className="header-avatar"
        />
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
          className="header-button btn btn-outline icon icon-md"
          aria-label="Notifications"
        >
          <BellSimpleIcon size={20} />
        </button>
      </div>
    </header>
  );
}

export default Header;