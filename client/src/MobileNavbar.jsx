import {
    HouseIcon,
    CheckSquareOffsetIcon,
    HourglassIcon,
    PlusIcon
} from '@phosphor-icons/react';

function MobileNavbar({ activePage = 'home', onNavigate, onAddClick }) {
    const navItems = [
        { id: 'home', label: 'Home', icon: HouseIcon },
        { id: 'assignments', label: 'Assignments', icon: CheckSquareOffsetIcon },
        { id: 'calendar', label: 'Calendar', icon: HourglassIcon }
    ];

    return (
        <nav className="mobile-navbar">
            <div className="mobile-nav-items">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;

                    return (
                        <button
                            type="button"
                            className={`mobile-nav-item ${isActive ? 'btn-secondary' : ''}`}
                            key={item.id}
                            onClick={() => onNavigate?.(item.id)}
                        >
                            <Icon size={24} weight={isActive ? 'fill' : 'regular'} />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>

            <button
                type="button"
                className="btn btn-primary icon icon-xl"
                onClick={onAddClick}
            >
                <PlusIcon size={24} />
            </button>
        </nav>
    );
}

export default MobileNavbar;