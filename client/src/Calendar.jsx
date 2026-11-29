import { useState } from 'react';
import { ClockCountdownIcon, ArrowRightIcon, CheckCircleIcon } from '@phosphor-icons/react';

const WEEKDAYS = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'S'];
// November 2026 starts on Sunday (index 6 in a Monday-first week) and has 30 days
const START_OFFSET = 6;
const DAYS_IN_MONTH = 30;
const MONTH_LABEL = 'November 2026';

function extractNovDay(deadline = '') {
  const normalized = deadline.trim();
  if (/^today\b/i.test(normalized)) return 29;
  if (/^tomorrow\b/i.test(normalized)) return 30;

  const match = normalized.match(/(?:nov(?:ember)?\s+(\d{1,2})|(\d{1,2})\s+nov(?:ember)?)/i);
  const day = Number(match?.[1] || match?.[2]);
  return day >= 1 && day <= DAYS_IN_MONTH ? day : null;
}

function Calendar({ assignments = [], onSelectAssignment }) {
  const [selectedDay, setSelectedDay] = useState(29);

  const dueDays = new Set(
    assignments.map((item) => extractNovDay(item.deadline)).filter(Boolean)
  );

  const assignmentsForDay = assignments.filter(
    (item) => extractNovDay(item.deadline) === selectedDay
  );

  const cells = [
    ...Array(START_OFFSET).fill(null),
    ...Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1)
  ];

  return (
    <section className="assignments-section">
      <div className="detail-header">
        <h2>{MONTH_LABEL}</h2>
      </div>

      <div className="calendar-card">
        <div className="calendar-weekdays">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((day, idx) => {
            if (!day) {
              return <div key={`blank-${idx}`} className="calendar-cell empty" aria-hidden="true" />;
            }

            const isSelected = day === selectedDay;
            const hasDue = dueDays.has(day);

            return (
              <button
                key={day}
                type="button"
                className={`calendar-cell ${isSelected ? 'selected' : ''} ${hasDue ? 'has-due' : ''}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedDay(day)}
              >
                <span>{day}</span>
                {hasDue && <span className="due-dot" />}
              </button>
            );
          })}
        </div>
      </div>

      <h2>Due Nov {selectedDay}</h2>

      <div className="assignments">
        {assignmentsForDay.length === 0 ? (
          <p>Nothing due on Nov {selectedDay}.</p>
        ) : (
          assignmentsForDay.map((assignment) => (
            <div
              className="assignment-card"
              key={assignment.id}
              id={`calendar-assignment-${assignment.id}`}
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
    </section>
  );
}

export default Calendar;