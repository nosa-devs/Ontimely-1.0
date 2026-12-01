import { useMemo, useState } from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockCountdownIcon,
  CheckCircleIcon
} from '@phosphor-icons/react';

const WEEKDAYS = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'S'];

const PRIORITY_RANK = {
  low: 1,
  medium: 2,
  high: 3
};

function getAssignmentYearMonthDay(item) {
  if (item?.due_at) {
    const parsed = new Date(item.due_at);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        year: parsed.getFullYear(),
        month: parsed.getMonth(),
        day: parsed.getDate()
      };
    }
  }

  const normalized = String(item?.deadline || '').trim();
  if (!normalized) return null;

  const match = normalized.match(
    /(?:nov(?:ember)?\s+(\d{1,2})|(\d{1,2})\s+nov(?:ember)?)/i
  );
  const day = Number(match?.[1] || match?.[2]);
  if (day >= 1 && day <= 30) {
    return { year: 2026, month: 10, day };
  }

  return null;
}

function getDayPriorityClass(dayItems) {
  const pendingItems = dayItems.filter((item) => !item.completed);
  if (pendingItems.length === 0) return '';

  let highest = null;
  let highestScore = 0;

  for (const item of pendingItems) {
    const p = String(item.priority || '').toLowerCase();
    const score = PRIORITY_RANK[p] || 0;
    if (score > highestScore) {
      highestScore = score;
      highest = p;
    }
  }

  if (highest === 'high') return 'priority-high';
  if (highest === 'medium') return 'priority-medium';
  if (highest === 'low') return 'priority-low';
  return 'has-pending';
}

function Calendar({ assignments = [], onSelectAssignment }) {
  const [viewDate, setViewDate] = useState(() => new Date(2026, 10, 1));
  const [selectedDay, setSelectedDay] = useState(29);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthLabel = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  const monthShortLabel = viewDate.toLocaleDateString('en-US', {
    month: 'short'
  });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first offset: Mon=0 ... Sun=6
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  const itemsByDay = useMemo(() => {
    const map = new Map();
    for (const item of assignments) {
      const parsed = getAssignmentYearMonthDay(item);
      if (!parsed) continue;
      if (parsed.year !== year || parsed.month !== month) continue;

      const existing = map.get(parsed.day) || [];
      existing.push(item);
      map.set(parsed.day, existing);
    }
    return map;
  }, [assignments, year, month]);

  const safeSelectedDay = Math.min(selectedDay, daysInMonth);
  const assignmentsForDay = itemsByDay.get(safeSelectedDay) || [];

  const cells = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];

  const handleShiftMonth = (delta) => {
    const nextMonthDate = new Date(year, month + delta, 1);
    const maxDay = new Date(
      nextMonthDate.getFullYear(),
      nextMonthDate.getMonth() + 1,
      0
    ).getDate();
    setViewDate(nextMonthDate);
    setSelectedDay((prev) => Math.min(prev, maxDay));
  };

  return (
    <section className="assignments-section">
      <div className="calendar-card">
        <div className="calendar-topbar">
          <button
            type="button"
            className="calendar-nav-btn"
            aria-label="Previous month"
            onClick={() => handleShiftMonth(-1)}
          >
            <ArrowLeftIcon size={16} />
          </button>

          <h2 className="calendar-month-title">{monthLabel}</h2>

          <button
            type="button"
            className="calendar-nav-btn"
            aria-label="Next month"
            onClick={() => handleShiftMonth(1)}
          >
            <ArrowRightIcon size={16} />
          </button>
        </div>

        <div className="calendar-weekdays">
          {WEEKDAYS.map((day, idx) => (
            <span key={`${day}-${idx}`} className="calendar-weekday">
              {day}
            </span>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((day, idx) => {
            if (!day) {
              return (
                <div
                  key={`blank-${idx}`}
                  className="calendar-cell empty"
                  aria-hidden="true"
                />
              );
            }

            const dayItems = itemsByDay.get(day) || [];
            const priorityClass = getDayPriorityClass(dayItems);
            const isSelected = day === safeSelectedDay;

            return (
              <button
                key={day}
                type="button"
                className={[
                  'calendar-cell',
                  priorityClass,
                  isSelected ? 'selected' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={isSelected}
                onClick={() => setSelectedDay(day)}
              >
                <span>{day}</span>
              </button>
            );
          })}
        </div>
      </div>

      <h2>
        Due {monthShortLabel} {safeSelectedDay}
      </h2>

      <div className="assignments">
        {assignmentsForDay.length === 0 ? (
          <p>
            Nothing due on {monthShortLabel} {safeSelectedDay}.
          </p>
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