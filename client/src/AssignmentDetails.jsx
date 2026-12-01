import { useState } from 'react';
import { ClockCountdownIcon, TrashIcon, XIcon } from '@phosphor-icons/react';

const PRIORITY_ITEMS = [
  { value: 'low', label: 'Low', variant: 'success' },
  { value: 'medium', label: 'Medium', variant: 'accent' },
  { value: 'high', label: 'High', variant: 'primary' }
];

function AssignmentDetails({
  assignment,
  onClose,
  onEdit,
  onComplete,
  onDelete
}) {
  const [deleting, setDeleting] = useState(false);

  if (!assignment) return null;

  const currentPriority = assignment.priority
    ? String(assignment.priority).trim().toLowerCase()
    : '';
  const hasPriority = PRIORITY_ITEMS.some((item) => item.value === currentPriority);

  const paragraphs = Array.isArray(assignment.description)
    ? assignment.description
    : assignment.description
      ? [assignment.description]
      : ['No description provided.'];

  const handleDeleteClick = async () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    try {
      await onDelete(assignment.id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="new-assignment-overlay" onClick={onClose}>
      <section
        className="new-assignment-modal detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail-header-stack">
          <div className="detail-title-row">
            <h2 id="detail-modal-title" style={{ textAlign: 'left' }}>
              {assignment.title}
            </h2>

            <button
              type="button"
              className="modal-close"
              aria-label="Close details"
              onClick={onClose}
            >
              <XIcon size={22} />
            </button>
          </div>

          <div className="detail-meta-row">
            <span className="btn btn-sm btn-ghost">
              <ClockCountdownIcon size={14} />
              <span>{assignment.deadline}</span>
            </span>

            <button
              type="button"
              className="btn btn-sm icon icon-md btn-secondary"
              aria-label="Delete assignment"
              disabled={deleting}
              onClick={handleDeleteClick}
            >
              <TrashIcon size={16} />
            </button>
          </div>
        </div>

        {hasPriority && (
          <div className="detail-section">
            <span className="detail-label">Priority</span>

            <div className="priority-segments" aria-hidden="true">
              {PRIORITY_ITEMS.map((item) => {
                const isSelected = item.value === currentPriority;
                const tone = isSelected ? '500' : '100';

                return (
                  <div
                    key={item.value}
                    className="priority-segment"
                    style={{ backgroundColor: `var(--${item.variant}-${tone})` }}
                  />
                );
              })}
            </div>

            <div className="priority-bounds">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>
        )}

        <div className="detail-section">
          <span className="detail-label">Description</span>

          <div className="detail-description-card">
            {paragraphs.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        </div>

        <div className="detail-footer-actions">
          <button
            type="button"
            className="btn btn-md"
            onClick={() => onEdit?.(assignment)}
          >
            Edit
          </button>

          <button
            type="button"
            className="btn btn-primary btn-md detail-complete-btn"
            onClick={() => onComplete?.(assignment.id)}
          >
            {assignment.completed ? 'Completed' : 'Complete'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default AssignmentDetails;