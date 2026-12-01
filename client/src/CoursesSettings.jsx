import { useEffect, useState } from 'react';
import {
  ArrowLeftIcon,
  CaretDownIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';

function CoursesSettings({
  courses = [],
  onBack,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse
}) {
  const [sortOrder, setSortOrder] = useState('default');
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    const nextDrafts = {};
    courses.forEach((course) => {
      nextDrafts[course.id] = {
        title: course.title || '',
        lecturer: course.lecturers ?? course.lecturer ?? ''
      };
    });
    setDrafts(nextDrafts);
  }, [courses]);

  const sortedCourses = [...courses].sort((a, b) => {
    const titleA = (drafts[a.id]?.title ?? a.title ?? '').toLowerCase();
    const titleB = (drafts[b.id]?.title ?? b.title ?? '').toLowerCase();

    if (sortOrder === 'asc') return titleA.localeCompare(titleB);
    if (sortOrder === 'desc') return titleB.localeCompare(titleA);
    return 0;
  });

  const cycleSort = () => {
    setSortOrder((prev) =>
      prev === 'default' ? 'asc' : prev === 'asc' ? 'desc' : 'default'
    );
  };

  const handleFieldChange = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || { title: '', lecturer: '' }),
        [field]: value
      }
    }));
  };

  const handleFieldBlur = (course) => {
    const current = drafts[course.id];
    if (!current) return;

    const trimmedTitle = current.title.trim();
    const trimmedLecturer = current.lecturer.trim();

    if (
      trimmedTitle !== (course.title || '') ||
      trimmedLecturer !== (course.lecturers ?? course.lecturer ?? '')
    ) {
      onUpdateCourse?.(course.id, {
        title: trimmedTitle,
        lecturers: trimmedLecturer,
        lecturer: trimmedLecturer
      });
    }
  };

  return (
    <div className="app auth-app onboarding-app courses-section">
      <div className="onboarding-container">
        <div className="courses-settings-header">
          <div className="session-header-left">
            <button
              type="button"
              className="btn icon icon-md btn-ghost"
              onClick={() => onBack?.()}
              aria-label="Back to settings"
            >
              <ArrowLeftIcon size={20} />
            </button>
            <h2>Courses</h2>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm courses-sort-btn"
            onClick={cycleSort}
          >
            <span>
              {sortOrder === 'asc'
                ? 'Sort A–Z'
                : sortOrder === 'desc'
                  ? 'Sort Z–A'
                  : 'Sort'}
            </span>
            <CaretDownIcon size={14} />
          </button>
        </div>

        {sortedCourses.length === 0 ? (
          <div className="courses-empty-card">
            <p className="courses-empty-text">Nothing to see here</p>
          </div>
        ) : (
          <div className="onboarding-course-list">
            {sortedCourses.map((course, idx) => {
              const draft = drafts[course.id] || {
                title: course.title || '',
                lecturer: course.lecturers ?? course.lecturer ?? ''
              };

              return (
                <div className="onboarding-course-row" key={course.id}>
                  <input
                    type="text"
                    className="session-pill-select"
                    placeholder={`Course${idx + 1}`}
                    value={draft.title}
                    onChange={(e) =>
                      handleFieldChange(course.id, 'title', e.target.value)
                    }
                    onBlur={() => handleFieldBlur(course)}
                  />

                  <input
                    type="text"
                    className="session-pill-select"
                    placeholder={`Lecturer${idx + 1}`}
                    value={draft.lecturer}
                    onChange={(e) =>
                      handleFieldChange(course.id, 'lecturer', e.target.value)
                    }
                    onBlur={() => handleFieldBlur(course)}
                  />

                  <button
                    type="button"
                    className="btn btn-secondary icon icon-md"
                    onClick={() => onDeleteCourse?.(course.id)}
                    aria-label="Delete course"
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          className="courses-add-card-btn"
          onClick={() =>
            onAddCourse?.({
              title: `Course${courses.length + 1}`,
              lecturer: ''
            })
          }
        >
          <PlusIcon size={18} />
          <span>Add Course</span>
        </button>
      </div>
    </div>
  );
}

export default CoursesSettings;