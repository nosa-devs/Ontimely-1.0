import { useState } from 'react';
import {
  ClockCountdownIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CaretDownIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import FiltersModal from './FiltersModal.jsx';
import './styles/modal.css';
import './styles/index.css';
function normalizeCourse(value = '') {
  return value.replace(/\s+/g, '').toLowerCase();
}

function normalizePriority(value = '') {
  return value.trim().toLowerCase();
}

function Assignments({ assignments = [], courses = [], onSelectAssignment }) {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [searchQuery, setSearchQuery] = useState('');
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

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      const matchesTitle = (item.title || '').toLowerCase().includes(query);
      const matchesCourse = (item.course || '').toLowerCase().includes(query);
      if (!matchesTitle && !matchesCourse) return false;
    }

    if (
      modalFilters.priority &&
      normalizePriority(item.priority) !== normalizePriority(modalFilters.priority)
    ) {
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
      <div className="search-bar form-input">
        <MagnifyingGlassIcon size={16} aria-hidden="true" />

        <input
          type="search"
          className="search-input"
          placeholder="Search assignments"
          aria-label="Search assignments"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <button
          type="button"
          className={`filter-trigger ${hasActiveModalFilters ? 'is-active' : ''}`}
          aria-label="Filter assignments"
          onClick={() => setIsFiltersOpen(true)}
        >
          <span>Filters</span>
          <CaretDownIcon size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="modal-actions">
        {['all', 'pending', 'completed'].map((tab) => {
          const isActive = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              className={`btn btn-sm ${isActive ? 'btn-secondary' : 'btn-outline'}`}
              style={{ fontWeight: isActive ? 700 : 400 }}
              onClick={() => setStatusFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          );
        })}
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
        courses={courses}
        onApply={setModalFilters}
        onReset={setModalFilters}
      />
    </section>
  );
}

export default Assignments;