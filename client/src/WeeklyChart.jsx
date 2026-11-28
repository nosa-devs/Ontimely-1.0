
function WeeklyChart() {
    const data = [
        { day: 'M', value: 5 },
        { day: 'T', value: 3 },
        { day: 'W', value: 8 },
        { day: 'Th', value: 4 },
        { day: 'F', value: 6 },
        { day: 'Sa', value: 2 },
        { day: 'S', value: 7 }
    ];

    const maxAssignments = Math.max(
        ...data.map(item => item.value)
    );

    return (
        <section className="chart-container">
            <h2 className="chart-title">Your week so far</h2>

            <div className="weekly-chart">
                <div className="chart-bars">
                    {data.map((item) => {
                        const percentage = maxAssignments
                            ? (item.value / maxAssignments) * 100
                            : 0;

                        return (
                            <div className="chart-column" key={item.day}>
                                <div className="bar-container">
                                    <div className="chart-bar" style={{ height: `${percentage}%` }}/>
                                </div>
                                <p className="chart-label">{item.day}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export default WeeklyChart;
