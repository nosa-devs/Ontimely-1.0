import './styles/index.css'
import './styles/variables.css'
import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import { useState } from 'react'

const assignmentData = [
  { day: 'Mon', total: 5, completed: 2, remaining: 3 },
  { day: 'Tue', total: 3, completed: 1, remaining: 2 },
  { day: 'Wed', total: 8, completed: 6, remaining: 2 },
  { day: 'Thu', total: 0, completed: 0, remaining: 0 },
  { day: 'Fri', total: 4, completed: 2, remaining: 2 },
  { day: 'Sat', total: 10, completed: 7, remaining: 3 },
  { day: 'Sun', total: 6, completed: 3, remaining: 3 }
];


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
      <WeeklyChart data={assignmentData} /> 

    </div>
  );
}

export default App;