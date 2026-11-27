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
        <h1>Hi, Dex</h1>
      </div>

      <div className="header-right">
        <button className="header-button btn icon icon-md">
          <GearSixIcon size={24} />
        </button>

        <button className="header-button btn icon icon-md">
          <BellSimpleIcon size={24} />
        </button>
      </div>
    </header>
  );
}

export default Header;