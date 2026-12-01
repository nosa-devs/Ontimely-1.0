import { useCallback, useEffect, useState } from 'react';
import { PlusIcon } from '@phosphor-icons/react';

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
import DesktopNavBar from './DesktopNavBar.jsx';
import Settings from './Settings.jsx';
import Profile from './Profile.jsx';
import CoursesSettings from './CoursesSettings.jsx';
import NewAssignmentModal from './NewAssignmentModal.jsx';
import AssignmentDetailsModal from './AssignmentDetailsModal.jsx';
import AssignmentDetails from './AssignmentDetails.jsx';
import WelcomeScreen from './WelcomeScreen.jsx';
import SignUpScreen from './SignUpScreen.jsx';
import SignIn from './SignIn.jsx';
import ForgotPassword from './ForgotPassword.jsx';
import ConfirmCode from './ConfirmCode.jsx';
import NewPassword from './NewPassword.jsx';
import AddCourses from './AddCourses.jsx';
import CurrentSession from './CurrentSession.jsx';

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
    .select('id, user_id, title, lecturers, semester, year_of_study, created_at')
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
  const [isNewSignUp, setIsNewSignUp] = useState(false);
  const [showAddCourses, setShowAddCourses] = useState(false);
  const [showCurrentSession, setShowCurrentSession] = useState(false);
  const [skippedCourseOnboarding, setSkippedCourseOnboarding] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [savingCourses, setSavingCourses] = useState(false);
  const [coursesError, setCoursesError] = useState('');
  const [savingSession, setSavingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [isDesktopNavOpen, setIsDesktopNavOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [assignmentData, setAssignmentData] = useState({});
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const userId = user?.id;
  const userEmail = user?.email;
  const metadataName = user?.user_metadata?.name;
  const currentYearMeta = user?.user_metadata?.current_year;
  const currentSemesterMeta = user?.user_metadata?.current_semester;

  const handleNavigate = useCallback((page) => {
    setSelectedAssignmentId(null);
    setActivePage(page);
  }, []);

  const handleLogout = useCallback(async () => {
    setIsDesktopNavOpen(false);
    setSelectedAssignmentId(null);
    await signOut?.();
    setActivePage('home');
  }, [signOut]);

  const handleOpenNewAssignment = useCallback(() => {
    setEditingAssignmentId(null);
    setAssignmentData({});
    setActiveModal('new-assignment');
  }, []);

  const fetchCourses = useCallback(async () => {
    if (!userId) {
      setCourses([]);
      setCoursesLoading(false);
      return [];
    }

    setCoursesLoading(true);
    const { data } = await fetchUserCourses(userId);
    setCourses(data);
    setCoursesLoading(false);
    return data;
  }, [userId]);

  const fetchAssignments = useCallback(
    async (courseList = []) => {
      if (!userId) {
        setAssignments([]);
        return;
      }

      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .eq('user_id', userId)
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
    [userId]
  );

  useEffect(() => {
    if (loading) return;

    if (session && userId) {
      setAuthNotice('');
      setAuthStep('app');

      if (userEmail) {
        const displayName =
          metadataName || userEmail.split('@')[0] || 'Student';
        supabase
          .from('profiles')
          .upsert({
            id: userId,
            name: displayName,
            email: userEmail
          })
          .then(({ error }) => {
            if (error) {
              console.error('Failed to sync profile:', error.message);
            }
          });
      }

      fetchCourses().then((loadedCourses) => {
        fetchAssignments(loadedCourses);
        if (
          !onboardingChecked &&
          loadedCourses.length === 0 &&
          !skippedCourseOnboarding
        ) {
          setShowAddCourses(true);
        }
        setOnboardingChecked(true);
      });
      return;
    }

    setAssignments([]);
    setCourses([]);
    setIsNewSignUp(false);
    setShowAddCourses(false);
    setShowCurrentSession(false);
    setSkippedCourseOnboarding(false);
    setOnboardingChecked(false);
    setIsDesktopNavOpen(false);
    setActivePage('home');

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

    setAuthStep((prev) =>
      prev === 'forgot-password' ||
      prev === 'confirm-code' ||
      prev === 'new-password' ||
      prev === 'signin' ||
      prev === 'signup'
        ? prev
        : 'welcome'
    );
  }, [
    loading,
    session,
    userId,
    userEmail,
    metadataName,
    onboardingChecked,
    skippedCourseOnboarding,
    fetchCourses,
    fetchAssignments
  ]);

  if (loading) {
    return (
      <div className="app auth-app">
        <div className="auth-top">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!session || !userId) {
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
            setCoursesError('');
            setIsNewSignUp(true);
            setShowAddCourses(true);
            setOnboardingChecked(true);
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

  const handleSaveOnboardingCourses = async (courseList) => {
    if (!userId) return;

    setSavingCourses(true);
    setCoursesError('');

    if (courseList.length > 0) {
      const rowsToInsert = courseList.map((item) => ({
        user_id: userId,
        title: item.title,
        lecturers: item.lecturers ?? item.lecturer ?? ''
      }));

      const { data: inserted, error } = await supabase
        .from('courses')
        .insert(rowsToInsert)
        .select();

      if (error) {
        setSavingCourses(false);
        console.error('Failed to save onboarding courses:', error.message);
        setCoursesError(error.message);
        return;
      }

      if (Array.isArray(inserted)) {
        setCourses((prev) => [...prev, ...inserted]);
      }
    }

    setSavingCourses(false);
    setShowAddCourses(false);
    setIsNewSignUp(false);
    setShowCurrentSession(true);
  };

  const handleSaveCurrentSession = async ({ year, semester }) => {
    if (!userId) return;

    setSavingSession(true);
    setSessionError('');

    const { error } = await supabase.auth.updateUser({
      data: {
        current_year: year || '100',
        current_semester: semester || 'First'
      }
    });

    setSavingSession(false);

    if (error) {
      console.error('Failed to save current session:', error.message);
      setSessionError(error.message);
      return;
    }

    setShowCurrentSession(false);
  };

  const handleSaveProfile = async ({ name: nextName, avatarUrl }) => {
    if (!userId) return { error: 'Not signed in' };

    const trimmedName = (nextName || '').trim();
    const updates = {
      ...(trimmedName ? { name: trimmedName } : {}),
      ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {})
    };

    const { error: authError } = await supabase.auth.updateUser({
      data: updates
    });

    if (authError) {
      console.error('Failed to update user metadata:', authError.message);
      return { error: authError.message };
    }

    if (userEmail && trimmedName) {
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: userId,
        name: trimmedName,
        email: userEmail
      });

      if (profileError) {
        console.error('Failed to sync profile:', profileError.message);
      }
    }

    return { ok: true };
  };

  const handleAddCourse = async ({ title, lecturers, lecturer }) => {
    if (!userId) return;

    const { data: created, error } = await supabase
      .from('courses')
      .insert({
        user_id: userId,
        title: (title || '').trim() || `Course${courses.length + 1}`,
        lecturers: (lecturers ?? lecturer ?? '').trim()
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to add course:', error.message);
      return;
    }

    if (created) {
      setCourses((prev) => [...prev, created]);
    }
  };

  const handleUpdateCourse = async (courseId, { title, lecturers, lecturer }) => {
    if (!userId || !courseId) return;

    const nextLecturers = (lecturers ?? lecturer ?? '').trim();
    const { data: updated, error } = await supabase
      .from('courses')
      .update({
        title: (title || '').trim(),
        lecturers: nextLecturers
      })
      .eq('id', courseId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update course:', error.message);
      return;
    }

    setCourses((prev) =>
      prev.map((item) =>
        String(item.id) === String(courseId)
          ? updated || { ...item, title, lecturers: nextLecturers }
          : item
      )
    );
  };

  const handleDeleteCourse = async (courseId) => {
    if (!userId || !courseId) return;

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete course:', error.message);
      return;
    }

    setCourses((prev) =>
      prev.filter((item) => String(item.id) !== String(courseId))
    );
  };

  if (showCurrentSession) {
    return (
      <CurrentSession
        initialYear={currentYearMeta || '100'}
        initialSemester={currentSemesterMeta || 'First'}
        saving={savingSession}
        error={sessionError}
        onBack={() => {
          setSessionError('');
          setShowCurrentSession(false);
          setIsNewSignUp(true);
          setShowAddCourses(true);
        }}
        onContinue={handleSaveCurrentSession}
        onSkip={() => {
          setSessionError('');
          setShowCurrentSession(false);
        }}
      />
    );
  }

  if (showAddCourses && (isNewSignUp || !skippedCourseOnboarding)) {
    return (
      <AddCourses
        initialCourses={courses}
        saving={savingCourses}
        error={coursesError}
        onContinue={handleSaveOnboardingCourses}
        onSkip={() => {
          setCoursesError('');
          setShowAddCourses(false);
          setIsNewSignUp(false);
          setSkippedCourseOnboarding(true);
          setShowCurrentSession(true);
        }}
      />
    );
  }

  if (activePage === 'profile') {
    return (
      <Profile
        user={user}
        onBack={() => handleNavigate('settings')}
        onSaveProfile={handleSaveProfile}
      />
    );
  }

  if (activePage === 'courses') {
    return (
      <CoursesSettings
        courses={courses}
        onBack={() => handleNavigate('settings')}
        onAddCourse={handleAddCourse}
        onUpdateCourse={handleUpdateCourse}
        onDeleteCourse={handleDeleteCourse}
      />
    );
  }

  if (activePage === 'settings') {
    return (
      <Settings
        onBack={() => handleNavigate('home')}
        onOpenProfile={() => handleNavigate('profile')}
        onOpenCourses={() => handleNavigate('courses')}
        onOpenSession={() => {
          setSessionError('');
          setShowCurrentSession(true);
        }}
        onLogOut={handleLogout}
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
    if (!userId) return;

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
          user_id: userId,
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
        .eq('user_id', userId)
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
      user_id: userId,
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
    if (!id || !userId) return;

    const completedAt = new Date().toISOString();
    const { error } = await supabase
      .from('assignments')
      .update({
        completed: true,
        completed_at: completedAt,
        updated_at: completedAt
      })
      .eq('id', id)
      .eq('user_id', userId);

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
    if (!id || !userId) return;

    const { error } = await supabase
      .from('assignments')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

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
        onSignOut={handleLogout}
        onOpenSettings={() => handleNavigate('settings')}
        onOpenDesktopNav={() => setIsDesktopNavOpen(true)}
      />

      <DesktopNavBar
        isOpen={isDesktopNavOpen}
        onClose={() => setIsDesktopNavOpen(false)}
        activePage={activePage}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      <main>
        {activePage === 'home' && (
          <>
            <div className="home-top-row">
              <div className="stats-container">
                <StatsCard
                  title="Year"
                  value={currentYearMeta || 300}
                />
                <StatsCard title="Completed" value={completedCount} />
                <StatsCard title="Pending" value={upcomingAssignments.length} />
              </div>

              <button
                type="button"
                className="desktop-add-assignment-btn"
                onClick={handleOpenNewAssignment}
              >
                <PlusIcon size={20} weight="bold" />
                <span>Add</span>
              </button>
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
        onNavigate={handleNavigate}
        onAddClick={handleOpenNewAssignment}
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