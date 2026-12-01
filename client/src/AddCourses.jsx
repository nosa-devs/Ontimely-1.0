import { useState } from 'react';
import { TrashIcon } from '@phosphor-icons/react';

function AddCourses({
  initialCourses = [],
  onContinue,
  onSkip,
  saving = false,
  error = ''
}) {
  const [rows, setRows] = useState(() =>
    initialCourses.length > 0
      ? initialCourses.map((course, index) => ({
          id: course.id || `course-row-${index}`,
          title: course.title || '',
          lecturer: course.lecturers ?? course.lecturer ?? ''
        }))
      : [
          { id: 'course-row-1', title: '', lecturer: '' },
          { id: 'course-row-2', title: '', lecturer: '' }
        ]
  );

  const handleRowChange = (id, field, value) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `course-row-${Date.now()}`, title: '', lecturer: '' }
    ]);
  };

  const handleRemoveRow = (id) => {
    setRows((prev) => {
      if (prev.length === 1) {
        return [{ id: `course-row-${Date.now()}`, title: '', lecturer: '' }];
      }
      return prev.filter((row) => row.id !== id);
    });
  };

  const cleanedCourses = rows
    .map((row) => ({
      title: row.title.trim(),
      lecturer: row.lecturer.trim()
    }))
    .filter((row) => row.title.length > 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    onContinue?.(cleanedCourses);
  };

  return (
    <div className="app auth-app onboarding-app">
      <form className="onboarding-container" onSubmit={handleSubmit}>
        <div className="onboarding-header">
          <h2>Add Your Courses</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onSkip?.()}
            disabled={saving}
          >
            Skip
          </button>
        </div>

        <div className="onboarding-course-list">
          {rows.map((row) => (
            <div className="onboarding-course-row" key={row.id}>
              <input
                type="text"
                placeholder="Course"
                value={row.title}
                onChange={(e) => handleRowChange(row.id, 'title', e.target.value)}
              />

              <input
                type="text"
                placeholder="Lecturer"
                value={row.lecturer}
                onChange={(e) =>
                  handleRowChange(row.id, 'lecturer', e.target.value)
                }
              />

              <button
                type="button"
                className="btn btn-secondary icon icon-md"
                onClick={() => handleRemoveRow(row.id)}
                aria-label="Remove course"
              >
                <TrashIcon size={16} />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="onboarding-add-btn"
          onClick={handleAddRow}
        >
          <span>+</span> Add Course
        </button>

        {error && <p className="auth-error">{error}</p>}

        <button
          type="submit"
          className="btn btn-primary btn-md onboarding-continue-btn"
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </form>
    </div>
  );
}

export default AddCourses;