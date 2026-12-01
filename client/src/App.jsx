import { useCallback, useEffect, useState } from 'react';
import { PlusIcon } from '@phosphor-icons/react';

import './styles/variables.css';
import './styles/index.css';
import './styles/modal.css';

import { useAuth } from './context/AuthContext.jsx';
import {
  getLocalAssignments,
  getLocalCourses,
  getLocalProfile,
  getLocalSessionMeta,
  saveLocalAssignments,
  saveLocalCourses,
  saveLocalProfile,
  saveLocalSessionMeta
} from './lib/localstore.js';
import {
  completeAssignment,
  createAssignment,
  createCourses,
  deleteAssignment,
  deleteCourse,
  loadAssignments,
  loadCourses,
  saveProfile,
  updateAssignment,
  updateCourse
} from './lib/repository.js';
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

function hydrateAssignments(rows, courseList = []) {
  const courseMap = new Map(courseList.map((c) => [String(c.id), c.title]));
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    ...row,
    course: courseMap.get(String(row.course_id)) || row.course || 'Course',
    deadline: formatDueAtDisplay(row.due_at),
    description: normalizeDescription(row.description)
  }));
}

function App() {
  const {
    session,
    user,
    loading,
    offlineMode,
    setOfflineMode,
    enterOfflineMode,
    signOut,
    updateUserLocally
  } = useAuth();

  const [localProfile, setLocalProfile] = useState(() => getLocalProfile());
  const [localSessionMeta, setLocalSessionMeta] = useState(() =>
    getLocalSessionMeta()
  );

  const [authStep, setAuthStep] = useState('welcome');
  const [authNotice, setAuthNotice] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetDevCode, setResetDevCode] = useState('');
  const [resetToken, setResetToken] = useState('');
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
  const [assignments, setAssignments] = useState(() =>
    hydrateAssignments(getLocalAssignments(), getLocalCourses())
  );
  const [courses, setCourses] = useState(() => getLocalCourses());
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const activeUser = user;
  const userId = activeUser?.id;
  const currentYearMeta =
    activeUser?.user_metadata?.current_year || localSessionMeta.current_year;
  const currentSemesterMeta =
    activeUser?.user_metadata?.current_semester ||
    localSessionMeta.current_semester;

  const updateAssignmentsState = useCallback((updater) => {
    setAssignments((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalAssignments(next);
      return next;
    });
  }, []);

  const updateCoursesState = useCallback((updater) => {
    setCourses((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalCourses(next);
      return next;
    });
  }, []);

  const handleNavigate = useCallback((page) => {
    setSelectedAssignmentId(null);
    setActivePage(page);
  }, []);

  const handleLogout = useCallback(async () => {
    setIsDesktopNavOpen(false);
    setSelectedAssignmentId(null);
    await signOut();
    setAuthStep('welcome');
    setActivePage('home');
  }, [signOut]);

  const handleOpenNewAssignment = useCallback(() => {
    setEditingAssignmentId(null);
    setAssignmentData({});
    setActiveModal('new-assignment');
  }, []);

  const fetchCourses = useCallback(async () => {
    setCoursesLoading(true);
    const { data } = await loadCourses({ offlineOnly: offlineMode || !userId });
    setCourses(data);
    setCoursesLoading(false);
    return data;
  }, [userId, offlineMode]);

  const fetchAssignments = useCallback(
    async (courseList = []) => {
      const { data } = await loadAssignments({
        offlineOnly: offlineMode || !userId
      });
      const hydrated = hydrateAssignments(data, courseList);
      saveLocalAssignments(hydrated);
      setAssignments(hydrated);
    },
    [userId, offlineMode]
  );

  useEffect(() => {
    if (offlineMode) {
      setAuthNotice('');
      setAuthStep('app');
      const localCourses = getLocalCourses();
      const localRows = getLocalAssignments();
      setCourses(localCourses);
      setAssignments(hydrateAssignments(localRows, localCourses));
      setOnboardingChecked(true);
      return;
    }

    if (loading) return;

    if (session && userId) {
      setAuthNotice('');
      setAuthStep('app');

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

    setIsNewSignUp(false);
    setShowAddCourses(false);
    setShowCurrentSession(false);
    setSkippedCourseOnboarding(false);
    setOnboardingChecked(false);
    setIsDesktopNavOpen(false);
    setActivePage('home');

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
    offlineMode,
    loading,
    session,
    userId,
    onboardingChecked,
    skippedCourseOnboarding,
    fetchCourses,
    fetchAssignments
  ]);

  if (!offlineMode && loading) {
    return (
      <div className="app auth-app">
        <div className="auth-top">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!offlineMode && (!session || !userId)) {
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
          onCodeSent={({ email, devCode }) => {
            setResetEmail(email);
            setResetDevCode(devCode || '');
            setAuthStep('confirm-code');
          }}
        />
      );
    }

    if (authStep === 'confirm-code') {
      return (
        <ConfirmCode
          email={resetEmail}
          devCode={resetDevCode}
          onBackToForgotPassword={() => setAuthStep('forgot-password')}
          onCodeConfirmed={({ resetToken: nextResetToken }) => {
            setResetToken(nextResetToken || '');
            setAuthStep('new-password');
          }}
        />
      );
    }

    if (authStep === 'new-password') {
      return (
        <NewPassword
          email={resetEmail}
          resetToken={resetToken}
          onBackToConfirmCode={() => setAuthStep('confirm-code')}
          onPasswordResetSuccess={() => {
            setResetToken('');
            setResetDevCode('');
            setAuthStep('signin');
          }}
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
        onContinueOffline={() => {
          enterOfflineMode();
          setAuthStep('app');
        }}
      />
    );
  }

  const handleSaveOnboardingCourses = async (courseList) => {
    setSavingCourses(true);
    setCoursesError('');

    if (courseList.length > 0) {
      const prepared = courseList.map((item) => ({
        title: (item.title || '').trim(),
        lecturers: (item.lecturers ?? item.lecturer ?? '').trim(),
        semester: currentSemesterMeta || null,
        year_of_study: currentYearMeta ? String(currentYearMeta) : null
      }));

      const res = await createCourses({
        courses: prepared,
        userId,
        offlineOnly: offlineMode || !userId
      });

      if (res.error) {
        setSavingCourses(false);
        setCoursesError(res.error);
        return;
      }

      if (Array.isArray(res.courses)) {
        updateCoursesState((prev) => [...prev, ...res.courses]);
      }
    }

    setSavingCourses(false);
    setShowAddCourses(false);
    setIsNewSignUp(false);
    setShowCurrentSession(true);
  };

  const handleSaveCurrentSession = async ({ year, semester }) => {
    const nextYear = year || '100';
    const nextSemester = semester || 'First';

    setSavingSession(true);
    setSessionError('');

    const nextMeta = {
      current_year: nextYear,
      current_semester: nextSemester
    };
    setLocalSessionMeta(nextMeta);
    saveLocalSessionMeta(nextMeta);

    const res = await saveProfile({
      updates: {
        year_of_study: nextYear,
        current_semester: nextSemester
      },
      offlineOnly: offlineMode || !userId
    });

    setSavingSession(false);

    if (res.error) {
      setSessionError(res.error);
      return;
    }

    updateUserLocally({
      year_of_study: nextYear,
      current_semester: nextSemester
    });
    setShowCurrentSession(false);
  };

  const handleSaveProfile = async ({ name: nextName, avatarUrl }) => {
    const trimmedName = (nextName || '').trim();
    const updatedLocal = {
      ...localProfile,
      ...(trimmedName ? { name: trimmedName } : {}),
      ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {})
    };

    setLocalProfile(updatedLocal);
    saveLocalProfile(updatedLocal);

    const res = await saveProfile({
      updates: {
        ...(trimmedName ? { name: trimmedName } : {}),
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {})
      },
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      return { error: res.error };
    }

    updateUserLocally({
      ...(trimmedName ? { name: trimmedName } : {}),
      ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {})
    });
    return { ok: true };
  };

  const handleAddCourse = async ({ title, lecturers, lecturer }) => {
    const res = await createCourses({
      courses: [
        {
          title: (title || '').trim() || `Course${courses.length + 1}`,
          lecturers: (lecturers ?? lecturer ?? '').trim(),
          semester: currentSemesterMeta || null,
          year_of_study: currentYearMeta ? String(currentYearMeta) : null
        }
      ],
      userId,
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to add course:', res.error);
      return;
    }

    if (Array.isArray(res.courses) && res.courses.length > 0) {
      updateCoursesState((prev) => [...prev, ...res.courses]);
    }
  };

  const handleUpdateCourse = async (courseId, { title, lecturers, lecturer }) => {
    if (!courseId) return;

    const nextTitle = (title || '').trim();
    const nextLecturers = (lecturers ?? lecturer ?? '').trim();

    const res = await updateCourse({
      id: courseId,
      updates: { title: nextTitle, lecturers: nextLecturers },
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to update course:', res.error);
      return;
    }

    updateCoursesState((prev) =>
      prev.map((item) =>
        String(item.id) === String(courseId)
          ? res.course || {
              ...item,
              title: nextTitle,
              lecturers: nextLecturers,
              lecturer: nextLecturers
            }
          : item
      )
    );
  };

  const handleDeleteCourse = async (courseId) => {
    if (!courseId) return;

    const res = await deleteCourse({
      id: courseId,
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to delete course:', res.error);
      return;
    }

    updateCoursesState((prev) =>
      prev.filter((item) => String(item.id) !== String(courseId))
    );
    updateAssignmentsState((prev) =>
      prev.filter((item) => String(item.course_id) !== String(courseId))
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
        user={activeUser}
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
        offlineMode={offlineMode}
        onToggleOfflineMode={setOfflineMode}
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
    const mergedData = { ...assignmentData, ...data };
    const matchedCourse =
      courses.find((c) => String(c.id) === String(mergedData.course_id)) ||
      courses.find(
        (c) =>
          mergedData.course &&
          c.title?.toLowerCase() === mergedData.course.trim().toLowerCase()
      ) ||
      courses[0];

    let resolvedCourseId = matchedCourse?.id || '';
    let courseTitle =
      matchedCourse?.title ||
      (typeof mergedData.course === 'string' && mergedData.course.trim()) ||
      'General Course';

    if (!resolvedCourseId) {
      const createdRes = await createCourses({
        courses: [
          {
            title: courseTitle,
            lecturers: '',
            semester: currentSemesterMeta || null,
            year_of_study: currentYearMeta ? String(currentYearMeta) : null
          }
        ],
        userId,
        offlineOnly: offlineMode || !userId
      });

      if (createdRes.error || !createdRes.courses?.[0]) {
        console.error('Failed to auto-create course:', createdRes.error);
        return;
      }

      const createdCourse = createdRes.courses[0];
      resolvedCourseId = createdCourse.id;
      courseTitle = createdCourse.title;
      updateCoursesState((prev) => [...prev, createdCourse]);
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
        description: nextDescription
      };

      const res = await updateAssignment({
        id: editingAssignmentId,
        updates,
        offlineOnly: offlineMode || !userId
      });

      if (res.error) {
        console.error('Failed to update assignment:', res.error);
        return;
      }

      const row = res.assignment || { id: editingAssignmentId, ...updates };
      const hydrated = {
        ...row,
        course: courseTitle,
        deadline: formatDueAtDisplay(row.due_at),
        description: normalizeDescription(row.description)
      };

      updateAssignmentsState((prev) =>
        prev.map((item) =>
          String(item.id) === String(editingAssignmentId)
            ? { ...item, ...hydrated }
            : item
        )
      );

      setEditingAssignmentId(null);
      setAssignmentData({});
      setActiveModal(null);
      return;
    }

    const res = await createAssignment({
      payload: {
        user_id: userId,
        course_id: resolvedCourseId,
        title: (mergedData.title ?? '').trim(),
        due_at: nextDueAt,
        priority: nextPriority,
        completed: false,
        description: nextDescription
      },
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to create assignment:', res.error);
      return;
    }

    if (res.assignment) {
      const created = {
        ...res.assignment,
        course: courseTitle,
        deadline: formatDueAtDisplay(res.assignment.due_at),
        description: normalizeDescription(res.assignment.description)
      };
      updateAssignmentsState((prev) => [created, ...prev]);
    }

    setAssignmentData({});
    setActiveModal(null);
  };

  const handleCompleteAssignment = async (id) => {
    if (!id) return;

    const completedAt = new Date().toISOString();
    const res = await completeAssignment({
      id,
      completedAt,
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to complete assignment:', res.error);
      return;
    }

    updateAssignmentsState((prev) =>
      prev.map((item) =>
        String(item.id) === String(id)
          ? {
              ...item,
              completed: true,
              completed_at: completedAt,
              updated_at: completedAt
            }
          : item
      )
    );
    setSelectedAssignmentId(null);
  };

  const handleDeleteAssignment = async (id) => {
    if (!id) return;

    const res = await deleteAssignment({
      id,
      offlineOnly: offlineMode || !userId
    });

    if (res.error) {
      console.error('Failed to delete assignment:', res.error);
      return;
    }

    updateAssignmentsState((prev) =>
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
        user={activeUser}
        onSignOut={handleLogout}
        onOpenSettings={() => handleNavigate('settings')}
        onOpenFullProfile={() => handleNavigate('profile')}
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
                <StatsCard title="Year" value={currentYearMeta || 300} />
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
