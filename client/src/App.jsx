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
import WelcomeScreen from './WelcomeScreen.jsx';
import SignUpScreen from './SignUpScreen.jsx';
import SignIn from './SignIn.jsx';
import ForgotPassword from './ForgotPassword.jsx';
import ConfirmCode from './ConfirmCode.jsx';
import NewPassword from './NewPassword.jsx';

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
  const [authStep, setAuthStep] = useState('welcome');
  const [resetEmail, setResetEmail] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [activeModal, setActiveModal] = useState(null);
  const [assignmentData, setAssignmentData] = useState({});
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  if (authStep === 'welcome') {
    return (
      <WelcomeScreen
        onGetStarted={() => setAuthStep('signup')}
        onSignIn={() => setAuthStep('signin')}
      />
    );
  }

  if (authStep === 'signup') {
    return (
      <SignUpScreen
        onBackToWelcome={() => setAuthStep('welcome')}
        onSwitchToSignIn={() => setAuthStep('signin')}
        onSignUpSuccess={() => setAuthStep('app')}
      />
    );
  }

  if (authStep === 'signin') {
    return (
      <SignIn
        onBackToWelcome={() => setAuthStep('welcome')}
        onSwitchToSignUp={() => setAuthStep('signup')}
        onSignInSuccess={() => setAuthStep('app')}
        onForgotPassword={() => setAuthStep('forgot-password')}
      />
    );
  }

  if (authStep === 'forgot-password') {
    return (
      <ForgotPassword
        onBackToSignIn={() => setAuthStep('signin')}
        onCodeSent={({ email }) => {
          setResetEmail(email);
          setAuthStep('confirm-code');
        }}
      />
    );
  }

  if (authStep === 'confirm-code') {
    return (
      <ConfirmCode
        email={resetEmail}
        onBackToForgotPassword={() => setAuthStep('forgot-password')}
        onCodeConfirmed={() => setAuthStep('new-password')}
      />
    );
  }

  if (authStep === 'new-password') {
    return (
      <NewPassword
        email={resetEmail}
        onBackToConfirmCode={() => setAuthStep('confirm-code')}
        onPasswordResetSuccess={() => setAuthStep('signin')}
      />
    );
  }

  const selectedAssignment =
    assignments.find((item) => item.id === selectedAssignmentId) ?? null;

  const upcomingAssignments = assignments.filter((item) => !item.completed);

  const completedCount =
    45 + assignments.filter((item) => item.completed).length;

  const handleCloseCreateModal = () => {
    setActiveModal(null);
    setAssignmentData({});
    setEditingAssignmentId(null);
  };

  const handleStartEditAssignment = (assignment) => {
    const descriptionText = Array.isArray(assignment.description)
      ? assignment.description.join('\n\n')
      : assignment.description || '';

    setEditingAssignmentId(assignment.id);
    setSelectedAssignmentId(null);
    setAssignmentData({
      title: assignment.title || '',
      course: assignment.course || '',
      deadline: assignment.deadline || '',
      description:
        descriptionText === 'No description provided.' ? '' : descriptionText,
      priority: assignment.priority ?? null
    });
    setActiveModal('new-assignment');
  };

  const handleSaveAssignment = (data) => {
    const mergedData = { ...assignmentData, ...data };
    const nextPriority =
      mergedData.gradePercentage !== undefined &&
      mergedData.gradePercentage !== ''
        ? getPriorityFromGrade(mergedData.gradePercentage)
        : (mergedData.priority ?? null);

    const nextDeadline =
      mergedData.month || mergedData.date || mergedData.hours
        ? formatDeadline(mergedData)
        : mergedData.deadline || 'No due date';

    const nextDescription = mergedData.description
      ? [mergedData.description]
      : ['No description provided.'];

    if (editingAssignmentId !== null) {
      setAssignments((prev) =>
        prev.map((item) =>
          item.id === editingAssignmentId
            ? {
                ...item,
                title: mergedData.title ?? item.title,
                course: mergedData.course ?? item.course,
                deadline: nextDeadline,
                priority: nextPriority,
                description: nextDescription
              }
            : item
        )
      );
      setEditingAssignmentId(null);
      setAssignmentData({});
      setActiveModal(null);
      return;
    }

    const newAssignment = {
      id: Date.now(),
      title: mergedData.title,
      course: mergedData.course,
      deadline: nextDeadline,
      priority: nextPriority,
      completed: false,
      description: nextDescription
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

  const isEditing = editingAssignmentId !== null;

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
        onAddClick={() => {
          setEditingAssignmentId(null);
          setAssignmentData({});
          setActiveModal('new-assignment');
        }}
      />

      {activeModal === 'new-assignment' && (
        <NewAssignmentModal
          onClose={handleCloseCreateModal}
          initialData={assignmentData}
          headerTitle={isEditing ? 'Edit assignment' : undefined}
          onContinue={(data) => {
            setAssignmentData((prev) => ({ ...prev, ...data }));
            setActiveModal('assignment-details');
          }}
        />
      )}

      {activeModal === 'assignment-details' && (
        <AssignmentDetailsModal
          onClose={handleCloseCreateModal}
          onBack={() => setActiveModal('new-assignment')}
          assignmentData={assignmentData}
          headerTitle={isEditing ? 'Edit assignment' : undefined}
          onSubmit={handleSaveAssignment}
        />
      )}

      <AssignmentDetails
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignmentId(null)}
        onEdit={handleStartEditAssignment}
        onComplete={handleCompleteAssignment}
      />
    </div>
  );
}

export default App;