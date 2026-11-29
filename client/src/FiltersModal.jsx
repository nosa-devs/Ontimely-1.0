import { useEffect, useState } from 'react';
import { XIcon } from '@phosphor-icons/react';

const PRIORITIES = [
  { value: '', label: 'All Priorities' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

const COURSES = [
  { value: '', label: 'All Courses' },
  { value: 'MAT101', label: 'MAT101' },
  { value: 'PSY101', label: 'PSY101' },
  { value: 'CSC101', label: 'CSC101' }
];

function FiltersModal({ isOpen, onClose, filters, onApply, onReset }) {
  const [draftFilters, setDraftFilters] = useState({
    priority: filters?.priority || '',
    course: filters?.course || ''
  });

  useEffect(() => {
    if (isOpen) {
      setDraftFilters({
        priority: filters?.priority || '',
        course: filters?.course || ''
      });
    }
  }, [isOpen, filters]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onApply?.(draftFilters);
    onClose?.();
  };

  const handleReset = () => {
    const cleared = { priority: '', course: '' };
    setDraftFilters(cleared);
    onReset?.(cleared);
    onClose?.();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Filter assignments"
      onClick={onClose}
    >
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>Filter Assignments</h3>
          <button
            type="button"
            className="btn btn-secondary icon icon-sm"
            aria-label="Close filters"
            onClick={onClose}
          >
            <XIcon size={16} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="filter-priority">Priority</label>
            <select
              id="filter-priority"
              value={draftFilters.priority}
              onChange={(event) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  priority: event.target.value
                }))
              }
            >
              {PRIORITIES.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-course">Course</label>
            <select
              id="filter-course"
              value={draftFilters.course}
              onChange={(event) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  course: event.target.value
                }))
              }
            >
              {COURSES.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost btn-secondary"
              onClick={handleReset}
            >
              Reset
            </button>
            <button type="submit" className="btn btn-primary">
              Apply Filters
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default FiltersModal;