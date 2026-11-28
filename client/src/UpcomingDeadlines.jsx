
import { ClockCountdownIcon, ArrowRightIcon } from '@phosphor-icons/react';

function UpcomingDeadlines() {
    const assignments = [
        {
            id: 1,
            title: 'Research Methodology Essay',
            deadline: 'Today, 11:59 PM'
        },
        {
            id: 2,
            title: 'Introduction to Psychology',
            deadline: 'Tomorrow, 10:00 AM'
        },
        {
            id: 3,
            title: 'Web Development Project',
            deadline: '30 Nov, 11:59 PM'
        }
    ];

    return (
        <section className="assignments-section">
            <h2>Upcoming deadlines</h2>

            <div className="assignments">
                {assignments.map((assignment) => (
                    <div className="assignment-card" key={assignment.id}>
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
                            <button className="btn btn-secondary icon icon-md">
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
