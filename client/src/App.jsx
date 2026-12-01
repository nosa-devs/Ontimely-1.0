import { useCallback, useEffect, useState } from 'react';

import './styles/variables.css';
import './styles/index.css';
import './styles/modal.css';

import { useAuth } from './context/AuthContext.jsx';
import { supabase } from './lib/supabase';
import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import UpcomingDeadlines from './UpcomingDeadlines.jsx';
import Assignments from './Assignments.jsx';
import Calendar from './Calendar.jsx';
import MobileNavbar from './MobileNavbar.jsx';
import Settings from './Settings.jsx';
import NewAssignmentModal from './NewAssignmentModal.jsx';
import AssignmentDetailsModal from './AssignmentDetailsModal.jsx';
import AssignmentDetails from './AssignmentDetails.jsx';
import WelcomeScreen from './WelcomeScreen.jsx';
import SignUpScreen from './SignUpScreen.jsx';
import SignIn from './SignIn.jsx';
import ForgotPassword from './ForgotPassword.jsx';
import ConfirmCode from './ConfirmCode.jsx';
import NewPassword from './NewPassword.jsx';

const MONTH_INDEX = {
  January: 0,
  February: 1,
  March: 2,
  April: 3,
  May: 4,
  June: 5,
  July: 6,
  August: 7,
  September: 8,
  October: 9,
  November: 10,
  December: 11,
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11
};

function buildDueAtIso(data) {
  const now = new Date();
  const year = data.year ? Number(data.year) : now.getFullYear();
  const monthIdx =
    data.month && MONTH_INDEX[data.month] !== undefined
      ? MONTH_INDEX[data.month]
      : now.getMonth();
  const day = data.date ? Number(data.date) : now.getDate();

  let hours24 = 23;
  let minutes = 59;

  if (data.hours !== undefined && data.hours !== '') {
    let h = Number(data.hours);
    const period = (data.period || 'AM').toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    hours24 = Math.min(Math.max(h, 0), 23);
    minutes =
      data.minutes !== undefined && data.minutes !== ''
        ? Math.min(Math.max(Number(data.minutes), 0), 59)
        : 0;
  }

  const parsedDate = new Date(year, monthIdx, day, hours24, minutes, 0, 0);
  if (Number.isNaN(parsedDate.getTime())) {
    return now.toISOString();
  }
  return parsedDate.toISOString();
}

function formatDueAtDisplay(dueAt) {
  if (!dueAt) return 'No due date';
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return String(dueAt);

  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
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
    const joined = description.join('\n\n').trim();
    return joined ? [joined] : ['No description provided.'];
  }
  if (typeof description === 'string' && description.trim()) {
    return [description.trim()];
  }
  return ['No description provided.'];
}

export async function fetchUserCourses(userId) {
  if (!userId) return { data: [], error: null };

  const { data, error } = await supabase
    .from('courses')
    .select('id, user_id, title, semester, year_of_study, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Failed to fetch courses:', error.message);
    return { data: [], error };
  }

  return { data: Array.isArray(data) ? data : [], error: null };
}

function App() {
  const { session, user, loading, signOut } = useAuth();

  const [authStep, setAuthStep] = useState('welcome');
  const [authNotice, setAuthNotice] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [activeModal, setActiveModal] = useState(null);
  const [assignmentData, setAssignmentData] = useState({});
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const fetchCourses = useCallback(async () => {
    if (!user?.id) {
      setCourses([]);
      setCoursesLoading(false);
      return [];
    }

    setCoursesLoading(true);
    const { data } = await fetchUserCourses(user.id);
    setCourses(data);
    setCoursesLoading(false);
    return data;
  }, [user?.id]);

  const fetchAssignments = useCallback(
    async (courseList = []) => {
      if (!user?.id) {
        setAssignments([]);
        return;
      }

      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .eq('user_id', user.id)
        .order('due_at', { ascending: true });

      if (error) {
        console.error('Failed to fetch assignments:', error.message);
        return;
      }

      const courseMap = new Map(courseList.map((c) => [String(c.id), c.title]));

      if (Array.isArray(data)) {
        setAssignments(
          data.map((row) => ({
            ...row,
            course:
              courseMap.get(String(row.course_id)) || row.course || 'Course',
            deadline: formatDueAtDisplay(row.due_at),
            description: normalizeDescription(row.description)
          }))
        );
      }
    },
    [user?.id]
  );

  useEffect(() => {
    if (loading) return;

    if (session && user) {
      setAuthNotice('');
      setAuthStep('app');
      fetchCourses().then((loadedCourses) => {
        fetchAssignments(loadedCourses);
      });
      return;
    }

    setAssignments([]);
    setCourses([]);

    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      const params = new URLSearchParams(hash);
      if (params.get('error') || params.get('error_code')) {
        const rawDesc = params.get('error_description');
        const message = rawDesc
          ? decodeURIComponent(rawDesc.replace(/\+/g, ' '))
          : 'Verification link expired or invalid. Please sign up again.';

        setAuthNotice(message);
        setAuthStep('signup');
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        );
        return;
      }
    }

    if (
      authStep !== 'forgot-password' &&
      authStep !== 'confirm-code' &&
      authStep !== 'new-password' &&
      authStep !== 'signin' &&
      authStep !== 'signup'
    ) {
      setAuthStep('welcome');
    }
  }, [loading, session, user, authStep, fetchCourses, fetchAssignments]);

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
          initialError={authNotice}
          onBackToWelcome={() => {
            setAuthNotice('');
            setAuthStep('welcome');
          }}
          onSwitchToSignIn={() => {
            setAuthNotice('');
            setAuthStep('signin');
          }}
          onSignUpSuccess={() => {
            setAuthNotice('');
            setAuthStep('app');
          }}
        />
      );
    }

    if (authStep === 'signin') {
      return (
        <SignIn
          onBackToWelcome={() => {
            setAuthNotice('');
            setAuthStep('welcome');
          }}
          onSwitchToSignUp={() => {
            setAuthNotice('');
            setAuthStep('signup');
          }}
          onSignInSuccess={() => {
            setAuthNotice('');
            setAuthStep('app');
          }}
          onForgotPassword={() => {
            setAuthNotice('');
            setAuthStep('forgot-password');
          }}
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
        onGetStarted={() => {
          setAuthNotice('');
          setAuthStep('signup');
        }}
        onSignIn={() => {
          setAuthNotice('');
          setAuthStep('signin');
        }}
      />
    );
  }

  if (activePage === 'settings') {
    return (
      <Settings
        onBack={() => setActivePage('home')}
        onOpenProfile={() => setActivePage('home')}
        onOpenCourses={() => setActivePage('assignments')}
        onOpenSession={() => setActivePage('calendar')}
        onLogOut={async () => {
          await signOut?.();
          setActivePage('home');
        }}
      />
    );
  }

  const selectedAssignment =
    assignments.find(
      (item) => String(item.id) === String(selectedAssignmentId)
    ) ?? null;

  const upcomingAssignments = assignments.filter((item) => !item.completed);
  const completedCount = assignments.filter((item) => item.completed).length;

  const handleCloseCreateModal = () => {
    setActiveModal(null);
    setAssignmentData({});
    setEditingAssignmentId(null);
  };

  const handleStartEditAssignment = (assignment) => {
    const descriptionText = Array.isArray(assignment.description)
      ? assignment.description.join('\n\n')
      : assignment.description || '';

    const dueDateObj = assignment.due_at ? new Date(assignment.due_at) : null;
    const hasValidDate = dueDateObj && !Number.isNaN(dueDateObj.getTime());

    setEditingAssignmentId(assignment.id);
    setSelectedAssignmentId(null);
    setAssignmentData({
      title: assignment.title || '',
      course_id: assignment.course_id || '',
      course: assignment.course || '',
      due_at: assignment.due_at || '',
      deadline: assignment.deadline || '',
      month: hasValidDate
        ? dueDateObj.toLocaleString('en-US', { month: 'long' })
        : '',
      date: hasValidDate ? String(dueDateObj.getDate()) : '',
      description:
        descriptionText === 'No description provided.' ? '' : descriptionText,
      priority: assignment.priority ?? null
    });
    setActiveModal('new-assignment');
  };

  const handleSaveAssignment = async (data) => {
    if (!user?.id) return;

    const mergedData = { ...assignmentData, ...data };
    let resolvedCourseId = mergedData.course_id || courses[0]?.id;
    let courseTitle =
      courses.find((c) => String(c.id) === String(resolvedCourseId))?.title ||
      (typeof mergedData.course === 'string' && mergedData.course.trim()) ||
      'General Course';

    if (!resolvedCourseId) {
      const { data: createdCourse, error: courseError } = await supabase
        .from('courses')
        .insert({
          user_id: user.id,
          title: courseTitle
        })
        .select()
        .single();

      if (courseError || !createdCourse) {
        console.error('Failed to auto-create course:', courseError?.message);
        return;
      }

      resolvedCourseId = createdCourse.id;
      courseTitle = createdCourse.title;
      setCourses((prev) => [...prev, createdCourse]);
    }

    const nextPriority =
      mergedData.gradePercentage !== undefined &&
      mergedData.gradePercentage !== ''
        ? getPriorityFromGrade(mergedData.gradePercentage)
        : (mergedData.priority ?? null);

    const nextDueAt =
      mergedData.month ||
      mergedData.date ||
      (mergedData.hours !== undefined && mergedData.hours !== '')
        ? buildDueAtIso(mergedData)
        : mergedData.due_at || new Date().toISOString();

    const nextDescription =
      typeof mergedData.description === 'string'
        ? mergedData.description.trim()
        : Array.isArray(mergedData.description)
          ? mergedData.description.join('\n\n').trim()
          : '';

    if (editingAssignmentId !== null) {
      const updates = {
        course_id: resolvedCourseId,
        title: (mergedData.title ?? '').trim(),
        due_at: nextDueAt,
        priority: nextPriority,
        description: nextDescription,
        updated_at: new Date().toISOString()
      };

      const { data: updatedRow, error } = await supabase
        .from('assignments')
        .update(updates)
        .eq('id', editingAssignmentId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Failed to update assignment:', error.message);
        return;
      }

      const nextItem = updatedRow
        ? {
            ...updatedRow,
            course: courseTitle,
            deadline: formatDueAtDisplay(updatedRow.due_at),
            description: normalizeDescription(updatedRow.description)
          }
        : {
            id: editingAssignmentId,
            ...updates,
            course: courseTitle,
            deadline: formatDueAtDisplay(updates.due_at),
            description: normalizeDescription(updates.description)
          };

      setAssignments((prev) =>
        prev.map((item) =>
          String(item.id) === String(editingAssignmentId)
            ? { ...item, ...nextItem }
            : item
        )
      );

      setEditingAssignmentId(null);
      setAssignmentData({});
      setActiveModal(null);
      return;
    }

    const payload = {
      user_id: user.id,
      course_id: resolvedCourseId,
      title: (mergedData.title ?? '').trim(),
      due_at: nextDueAt,
      priority: nextPriority,
      completed: false,
      description: nextDescription
    };

    const { data: insertedRow, error } = await supabase
      .from('assignments')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('Failed to create assignment:', error.message);
      return;
    }

    if (insertedRow) {
      const created = {
        ...insertedRow,
        course: courseTitle,
        deadline: formatDueAtDisplay(insertedRow.due_at),
        description: normalizeDescription(insertedRow.description)
      };
      setAssignments((prev) => [created, ...prev]);
    }

    setAssignmentData({});
    setActiveModal(null);
  };

  const handleCompleteAssignment = async (id) => {
    if (!id || !user?.id) return;

    const completedAt = new Date().toISOString();
    const { error } = await supabase
      .from('assignments')
      .update({
        completed: true,
        completed_at: completedAt,
        updated_at: completedAt
      })
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to complete assignment:', error.message);
      return;
    }

    setAssignments((prev) =>
      prev.map((item) =>
        String(item.id) === String(id)
          ? { ...item, completed: true, completed_at: completedAt }
          : item
      )
    );
    setSelectedAssignmentId(null);
  };

  const handleDeleteAssignment = async (id) => {
    if (!id || !user?.id) return;

    const { error } = await supabase
      .from('assignments')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to delete assignment:', error.message);
      return;
    }

    setAssignments((prev) =>
      prev.filter((item) => String(item.id) !== String(id))
    );

    if (String(selectedAssignmentId) === String(id)) {
      setSelectedAssignmentId(null);
    }
  };

  const isEditing = editingAssignmentId !== null;

  return (
    <div className="app">
      <Header
        user={user}
        onSignOut={signOut}
        onOpenSettings={() => setActivePage('settings')}
      />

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
            courses={courses}
            coursesLoading={coursesLoading}
            onRefreshCourses={fetchCourses}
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
          courses={courses}
          coursesLoading={coursesLoading}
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
        onDelete={handleDeleteAssignment}
      />
    </div>
  );
}

export default App;