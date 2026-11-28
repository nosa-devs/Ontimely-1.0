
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

    return (
        <section className="chart-container">
            <h2 className="chart-title">Your week so far</h2>
            <div className="weekly-chart">
                <div className="chart-bars">
                    {data.map((item) => (
                        <div className="chart-column" key={item.day}>
                            <div
                                className="chart-bar"
                                style={{ height: `${item.value * 20}px` }}
                            />
                            <p className="chart-label">{item.day}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default WeeklyChart;
