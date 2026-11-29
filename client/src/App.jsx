import { useState } from 'react';

import './styles/variables.css';
import './styles/index.css';
import './styles/modal.css';

import { initialAssignments } from './data/assignments.js';
import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import UpcomingDeadlines from './UpcomingDeadlines.jsx';
import Assignments from './Assignments.jsx';
import Calendar from './Calendar.jsx';
import MobileNavbar from './MobileNavbar.jsx';
import NewAssignmentModal from './NewAssignmentModal.jsx';
import AssignmentDetailsModal from './AssignmentDetailsModal.jsx';
import AssignmentDetails from './AssignmentDetails.jsx';

const MONTH_ABBR = {
  January: 'Jan',
  February: 'Feb',
  March: 'Mar',
  April: 'Apr',
  May: 'May',
  June: 'Jun',
  July: 'Jul',
  August: 'Aug',
  September: 'Sep',
  October: 'Oct',
  November: 'Nov',
  December: 'Dec'
};

function formatDeadline(data) {
  const month = MONTH_ABBR[data.month] || data.month;
  const datePart = month && data.date ? `${month} ${data.date}` : 'No due date';

  if (!data.hours) return datePart;

  const mins = String(data.minutes || '0').padStart(2, '0');
  const period = (data.period || 'AM').toLowerCase();
  return `${datePart}, ${data.hours}:${mins}${period}`;
}

function getPriorityFromGrade(gradePercentage) {
  if (
    gradePercentage === '' ||
    gradePercentage === null ||
    gradePercentage === undefined
  ) {
    return null;
  }

  const grade = Number(gradePercentage);
  if (!Number.isFinite(grade) || grade < 0) return null;
  if (grade >= 25) return 'high';
  if (grade >= 15) return 'medium';
  return 'low';
}

function App() {
  const [activePage, setActivePage] = useState('home');
  const [activeModal, setActiveModal] = useState(null);
  const [assignmentData, setAssignmentData] = useState({});
  const [assignments, setAssignments] = useState(initialAssignments);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const selectedAssignment =
    assignments.find((item) => item.id === selectedAssignmentId) ?? null;

  const upcomingAssignments = assignments.filter((item) => !item.completed);

  const completedCount =
    45 + assignments.filter((item) => item.completed).length;

  const handleCloseCreateModal = () => {
    setActiveModal(null);
    setAssignmentData({});
  };

  const handleCreateAssignment = (data) => {
    const newAssignment = {
      id: Date.now(),
      title: data.title,
      course: data.course,
      deadline: formatDeadline(data),
      priority: getPriorityFromGrade(data.gradePercentage),
      completed: false,
      description: data.description
        ? [data.description]
        : ['No description provided.']
    };

    setAssignments((prev) => [newAssignment, ...prev]);
    setAssignmentData({});
    setActiveModal(null);
  };

  const handleCompleteAssignment = (id) => {
    setAssignments((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: true } : item
      )
    );
    setSelectedAssignmentId(null);
  };

  return (
    <div className="app">
      <Header />

      <main>
        {activePage === 'home' && (
          <>
            <div className="stats-container">
              <StatsCard title="Year" value={300} />
              <StatsCard title="Completed" value={completedCount} />
              <StatsCard title="Pending" value={upcomingAssignments.length} />
            </div>

            <WeeklyChart />

            <UpcomingDeadlines
              assignments={upcomingAssignments}
              onSelectAssignment={setSelectedAssignmentId}
            />
          </>
        )}

        {activePage === 'assignments' && (
          <Assignments
            assignments={assignments}
            onSelectAssignment={setSelectedAssignmentId}
          />
        )}

        {activePage === 'calendar' && (
          <Calendar
            assignments={assignments}
            onSelectAssignment={setSelectedAssignmentId}
          />
        )}
      </main>

      <MobileNavbar
        activePage={activePage}
        onNavigate={setActivePage}
        onAddClick={() => setActiveModal('new-assignment')}
      />

      {activeModal === 'new-assignment' && (
        <NewAssignmentModal
          onClose={handleCloseCreateModal}
          onContinue={(data) => {
            setAssignmentData(data);
            setActiveModal('assignment-details');
          }}
        />
      )}

      {activeModal === 'assignment-details' && (
        <AssignmentDetailsModal
          onClose={handleCloseCreateModal}
          onBack={() => setActiveModal('new-assignment')}
          assignmentData={assignmentData}
          onSubmit={handleCreateAssignment}
        />
      )}

      <AssignmentDetails
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignmentId(null)}
        onComplete={handleCompleteAssignment}
      />
    </div>
  );
}

export default App;