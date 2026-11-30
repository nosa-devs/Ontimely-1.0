import { useCallback, useEffect, useState } from 'react';

import './styles/variables.css';
import './styles/index.css';
import './styles/modal.css';

import { useAuth } from './context/AuthContext.jsx';
import { supabase } from './lib/supabase';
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

function normalizeDescription(description) {
  if (Array.isArray(description)) {
    return description.length > 0 ? description : ['No description provided.'];
  }
  if (typeof description === 'string' && description.trim()) {
    return [description];
  }
  return ['No description provided.'];
}

function App() {
  const { session, user, loading, signOut } = useAuth();

  const [authStep, setAuthStep] = useState('welcome');
  const [resetEmail, setResetEmail] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [activeModal, setActiveModal] = useState(null);
  const [assignmentData, setAssignmentData] = useState({});
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const fetchAssignments = useCallback(async () => {
    if (!user?.id) return;

    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('user_id', user.id)
      .order('id', { ascending: false });

    if (!error && Array.isArray(data)) {
      setAssignments(
        data.map((row) => ({
          ...row,
          description: normalizeDescription(row.description)
        }))
      );
    }
  }, [user?.id]);

  useEffect(() => {
    if (loading) return;

    if (session && user) {
      setAuthStep('app');
      fetchAssignments();
    } else if (
      authStep !== 'forgot-password' &&
      authStep !== 'confirm-code' &&
      authStep !== 'new-password' &&
      authStep !== 'signin' &&
      authStep !== 'signup'
    ) {
      setAuthStep('welcome');
    }
  }, [loading, session, user, authStep, fetchAssignments]);

  if (loading) {
    return (
      <div className="app auth-app">
        <div className="auth-top">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!session || !user) {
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

    return (
      <WelcomeScreen
        onGetStarted={() => setAuthStep('signup')}
        onSignIn={() => setAuthStep('signin')}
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

  const handleSaveAssignment = async (data) => {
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
      const updates = {
        title: mergedData.title ?? '',
        course: mergedData.course ?? '',
        deadline: nextDeadline,
        priority: nextPriority,
        description: nextDescription
      };

      const { data: updatedRow, error } = await supabase
        .from('assignments')
        .update(updates)
        .eq('id', editingAssignmentId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (!error) {
        const nextItem = updatedRow
          ? { ...updatedRow, description: normalizeDescription(updatedRow.description) }
          : { id: editingAssignmentId, ...updates };

        setAssignments((prev) =>
          prev.map((item) =>
            item.id === editingAssignmentId ? { ...item, ...nextItem } : item
          )
        );
      }

      setEditingAssignmentId(null);
      setAssignmentData({});
      setActiveModal(null);
      return;
    }

    const payload = {
      user_id: user.id,
      title: mergedData.title,
      course: mergedData.course,
      deadline: nextDeadline,
      priority: nextPriority,
      completed: false,
      description: nextDescription
    };

    const { data: insertedRow, error } = await supabase
      .from('assignments')
      .insert(payload)
      .select()
      .single();

    if (!error) {
      const created = insertedRow
        ? { ...insertedRow, description: normalizeDescription(insertedRow.description) }
        : { id: Date.now(), ...payload };

      setAssignments((prev) => [created, ...prev]);
    }

    setAssignmentData({});
    setActiveModal(null);
  };

  const handleCompleteAssignment = async (id) => {
    const { error } = await supabase
      .from('assignments')
      .update({ completed: true })
      .eq('id', id)
      .eq('user_id', user.id);

    if (!error) {
      setAssignments((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, completed: true } : item
        )
      );
    }

    setSelectedAssignmentId(null);
  };

  const isEditing = editingAssignmentId !== null;

  return (
    <div className="app">
      <Header user={user} onSignOut={signOut} />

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