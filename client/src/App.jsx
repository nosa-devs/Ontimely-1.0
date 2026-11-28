
import { useState } from 'react';

import './styles/variables.css';
import './styles/index.css';
import './styles/modal.css';

import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import UpcomingDeadlines from './UpcomingDeadlines.jsx';
import MobileNavbar from './MobileNavbar.jsx';
import NewAssignmentModal from './NewAssignmentModal.jsx';
import AssignmentDetailsModal from './AssignmentDetailsModal.jsx';

function App() {
    const [activePage, setActivePage] = useState('home');
    const [activeModal, setActiveModal] = useState(null);
    const [assignmentData, setAssignmentData] = useState({});

    return (
        <div className="app">
            <Header />

            <main>
                <div className="stats-container">
                    <StatsCard title="Year" value={300} />
                    <StatsCard title="Completed" value={45} />
                    <StatsCard title="Pending" value={12} />
                </div>

                <WeeklyChart />
                <UpcomingDeadlines />
            </main>

            <MobileNavbar
                activePage={activePage}
                onNavigate={setActivePage}
                onAddClick={() => setActiveModal('new-assignment')}
            />

            {activeModal === 'new-assignment' && (
                <NewAssignmentModal
                    onClose={() => setActiveModal(null)}
                    onContinue={(data) => {
                        setAssignmentData(data);
                        setActiveModal('assignment-details');
                    }}
                />
            )}

            {activeModal === 'assignment-details' && (
                <AssignmentDetailsModal
                    onClose={() => setActiveModal(null)}
                    assignmentData={assignmentData}
                />
            )}
        </div>
    );
}

export default App;
