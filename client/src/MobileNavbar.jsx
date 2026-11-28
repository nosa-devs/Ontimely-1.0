
import {
    HouseIcon,
    CheckSquareOffsetIcon,
    HourglassIcon,
    PlusIcon
} from '@phosphor-icons/react';

function MobileNavbar() {
    const navItems = [
        { label: 'Home', icon: HouseIcon },
        { label: 'Assignments', icon: CheckSquareOffsetIcon },
        { label: 'Calendar', icon: HourglassIcon }
    ];

    return (
        <nav className="mobile-navbar">
            <div className="mobile-nav-items">
                {navItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <button className="mobile-nav-item" key={item.label}>
                            <Icon size={24} weight="regular" />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>

            <button className="btn btn-primary icon icon-xl">
                <PlusIcon size={24} />
            </button>
        </nav>
    );
}

export default MobileNavbar;
