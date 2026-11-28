import { GearSixIcon, BellSimpleIcon } from '@phosphor-icons/react';
function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <img
          src="/profile.png"
          alt="Profile"
          className="header-avatar"
        />
        <h2>Hi, Dex</h2>
      </div>

      <div className="header-right">
        <button className="header-button btn btn-outline icon icon-md">
          <GearSixIcon size={20} />
        </button>

        <button className="header-button btn btn-outline icon icon-md">
          <BellSimpleIcon size={20} />
        </button>
      </div>
    </header>
  );
}

export default Header;