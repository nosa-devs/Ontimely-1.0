import { useState } from 'react';
import {
  ClockCountdownIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  SlidersHorizontalIcon
} from '@phosphor-icons/react';
import FiltersModal from './FiltersModal.jsx';

function normalizeCourse(value = '') {
  return value.replace(/\s+/g, '').toLowerCase();
}

function Assignments({ assignments = [], onSelectAssignment }) {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [modalFilters, setModalFilters] = useState({
    priority: '',
    course: ''
  });

  const hasActiveModalFilters = Boolean(
    modalFilters.priority || modalFilters.course
  );

  const filteredAssignments = assignments.filter((item) => {
    if (statusFilter === 'pending' && item.completed) return false;
    if (statusFilter === 'completed' && !item.completed) return false;
    if (modalFilters.priority && item.priority !== modalFilters.priority) {
      return false;
    }
    if (
      modalFilters.course &&
      normalizeCourse(item.course) !== normalizeCourse(modalFilters.course)
    ) {
      return false;
    }
    return true;
  });

  return (
    <section className="assignments-section">
      <div className="detail-header">
        <h2>Assignments</h2>

        <button
          type="button"
          className={`btn icon icon-md ${hasActiveModalFilters ? 'btn-primary' : 'btn-secondary'}`}
          aria-label="Filter assignments"
          onClick={() => setIsFiltersOpen(true)}
        >
          <SlidersHorizontalIcon size={16} />
        </button>
      </div>

      <div className="modal-actions">
        {['all', 'pending', 'completed'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`btn btn-sm ${statusFilter === tab ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStatusFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="assignments">
        {filteredAssignments.length === 0 ? (
          <p>No matching assignments.</p>
        ) : (
          filteredAssignments.map((assignment) => (
            <div
              className="assignment-card"
              key={assignment.id}
              id={`assignment-${assignment.id}`}
            >
              <div className="assignment-left">
                <h3 className="assignment-title">{assignment.title}</h3>

                <div className="assignment-deadline">
                  <ClockCountdownIcon size={16} />
                  <p>
                    {assignment.course} · {assignment.deadline}
                  </p>
                </div>
              </div>

              <div className="assignment-right">
                <button
                  type="button"
                  className="btn btn-secondary icon icon-md"
                  aria-label={`View details for ${assignment.title}`}
                  onClick={() => onSelectAssignment?.(assignment.id)}
                >
                  {assignment.completed ? (
                    <CheckCircleIcon size={16} />
                  ) : (
                    <ArrowRightIcon size={16} />
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <FiltersModal
        isOpen={isFiltersOpen}
        onClose={() => setIsFiltersOpen(false)}
        filters={modalFilters}
        onApply={setModalFilters}
        onReset={setModalFilters}
      />
    </section>
  );
}

export default Assignments;