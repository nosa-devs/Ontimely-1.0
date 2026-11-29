import { ClockCountdownIcon, ArrowRightIcon } from '@phosphor-icons/react';

function UpcomingDeadlines({ assignments = [], onSelectAssignment }) {
  return (
    <section className="assignments-section">
      <h2>Upcoming deadlines</h2>

      <div className="assignments">
        {assignments.map((assignment) => (
          <div
            className="assignment-card"
            key={assignment.id}
            id={`assignment-${assignment.id}`}
          >
            <div className="assignment-left">
              <h3 className="assignment-title">
                {assignment.title}
              </h3>

              <div className="assignment-deadline">
                <ClockCountdownIcon size={16} />
                <p>{assignment.deadline}</p>
              </div>
            </div>

            <div className="assignment-right">
              <button
                type="button"
                className="btn btn-secondary icon icon-md"
                aria-label={`View details for ${assignment.title}`}
                onClick={() => onSelectAssignment?.(assignment.id)}
              >
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default UpcomingDeadlines;