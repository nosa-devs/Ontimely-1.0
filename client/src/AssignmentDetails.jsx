import { ClockCountdownIcon } from '@phosphor-icons/react';

const PRIORITY_LEVELS = ['low', 'medium', 'high'];

function AssignmentDetails({ assignment, onClose, onComplete }) {
  if (!assignment) return null;

  const activeIndex = PRIORITY_LEVELS.indexOf(assignment.priority);
  const paragraphs = Array.isArray(assignment.description)
    ? assignment.description
    : assignment.description
      ? [assignment.description]
      : [];

  return (
    <div className="new-assignment-overlay" onClick={onClose}>
      <section
        className="new-assignment-modal detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail-header">
          <h2 id="detail-modal-title">{assignment.title}</h2>

          <span className="deadline-pill">
            <ClockCountdownIcon size={14} />
            <span>{assignment.deadline}</span>
          </span>
        </div>

        <div className="detail-section">
          <span className="detail-label">Priority</span>

          <div className="priority-segments" aria-hidden="true">
            {PRIORITY_LEVELS.map((level, index) => {
              const isActive = index <= activeIndex && activeIndex !== -1;
              return (
                <div
                  key={level}
                  className={`priority-segment ${isActive ? `is-${assignment.priority}` : ''}`}
                />
              );
            })}
          </div>

          <div className="priority-bounds">
            <span>Low</span>
            <span>High</span>
          </div>
        </div>

        <div className="detail-section">
          <span className="detail-label">Description</span>

          <div className="detail-description-card">
            {paragraphs.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-md detail-complete-btn"
          onClick={() => onComplete?.(assignment.id)}
        >
          {assignment.completed ? 'Completed' : 'Complete'}
        </button>
      </section>
    </div>
  );
}

export default AssignmentDetails;