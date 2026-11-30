import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookBookmarkIcon,
  CalendarBlankIcon,
  SignOutIcon,
  UserIcon
} from '@phosphor-icons/react';

function Settings({
  onBack,
  onOpenProfile,
  onOpenCourses,
  onOpenSession,
  onLogOut
}) {
  const items = [
    {
      key: 'profile',
      label: 'Profile',
      Icon: UserIcon,
      onClick: onOpenProfile
    },
    {
      key: 'courses',
      label: 'Courses',
      Icon: BookBookmarkIcon,
      onClick: onOpenCourses
    },
    {
      key: 'session',
      label: 'Session',
      Icon: CalendarBlankIcon,
      onClick: onOpenSession
    },
    {
      key: 'logout',
      label: 'Log Out',
      Icon: SignOutIcon,
      onClick: onLogOut
    }
  ];

  return (
    <div className="app settings-app">
      <div className="settings-header">
        <button
          type="button"
          className="btn btn-ghost icon icon-sm"
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowLeftIcon size={20} />
        </button>
        <h2>Settings</h2>
      </div>

      <div className="settings-list">
        {items.map(({ key, label, Icon, onClick }) => (
          <button
            key={key}
            type="button"
            className="settings-row"
            onClick={onClick}
          >
            <span className="settings-row-left">
              <Icon size={18} />
              <span>{label}</span>
            </span>

            <span className="settings-row-arrow" aria-hidden="true">
              <ArrowRightIcon size={16} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default Settings;