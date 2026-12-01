import { useEffect, useMemo, useState } from 'react';
import { XIcon, CaretDownIcon } from '@phosphor-icons/react';

const PRIORITIES = [
  { value: 'low', label: 'Low', variant: 'success' },
  { value: 'medium', label: 'Medium', variant: 'accent' },
  { value: 'high', label: 'High', variant: 'primary' }
];

function FiltersModal({
  isOpen,
  onClose,
  filters,
  courses = [],
  onApply,
  onReset
}) {
  const [draftFilters, setDraftFilters] = useState({
    priority: filters?.priority || '',
    course: filters?.course || ''
  });

  const courseOptions = useMemo(() => {
    const titles = Array.from(
      new Set(
        courses
          .map((c) => (typeof c === 'string' ? c : c?.title || ''))
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
    return [
      { value: '', label: 'All Courses' },
      ...titles.map((title) => ({ value: title, label: title }))
    ];
  }, [courses]);

  useEffect(() => {
    if (isOpen) {
      setDraftFilters({
        priority: filters?.priority || '',
        course: filters?.course || ''
      });
    }
  }, [isOpen, filters]);

  if (!isOpen) return null;

  const togglePriority = (value) => {
    setDraftFilters((prev) => ({
      ...prev,
      priority: prev.priority === value ? '' : value
    }));
  };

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
      className="new-assignment-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      onClick={onClose}
    >
      <div
        className="new-assignment-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Filters</h2>
          <button
            type="button"
            className="modal-close"
            aria-label="Close filters"
            onClick={onClose}
          >
            <XIcon size={24} />
          </button>
        </div>

        <form className="assignment-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <span className="detail-label">Priority</span>

            <div className="priority-segments">
              {PRIORITIES.map((item) => {
                const isSelected = draftFilters.priority === item.value;
                const tone = isSelected ? '500' : '100';

                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${item.label} priority`}
                    className={`filter-priority-bar ${isSelected ? 'is-selected' : 'is-unselected'}`}
                    style={{ backgroundColor: `var(--${item.variant}-${tone})` }}
                    onClick={() => togglePriority(item.value)}
                  />
                );
              })}
            </div>

            <div className="priority-bounds">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="filter-course" className="detail-label">
              Course
            </label>
            <div className="select-wrapper">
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
                {courseOptions.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <CaretDownIcon size={16} aria-hidden="true" />
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost btn-md"
              onClick={handleReset}
            >
              Reset
            </button>
            <button type="submit" className="btn btn-primary btn-md">
              Complete
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default FiltersModal;
