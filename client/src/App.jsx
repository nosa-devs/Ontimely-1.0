import './styles/index.css'
import './styles/variables.css'
import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import UpcomingDeadlines from './UpcomingDeadlines.jsx';
import { useState } from 'react'


function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="app">
      <Header />
      <div className="stats-container">
        <StatsCard title="Year" value={300} />
        <StatsCard title="Completed" value={45} />
        <StatsCard title="Pending" value={12} />
      </div>
      <WeeklyChart /> 
      <UpcomingDeadlines />

    </div>
  );
}

export default App;