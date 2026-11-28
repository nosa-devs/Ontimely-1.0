import './styles/index.css'
import './styles/variables.css'
import Header from './Header.jsx';
import StatsCard from './StatsCard.jsx';
import WeeklyChart from './WeeklyChart.jsx';
import UpcomingDeadlines from './UpcomingDeadlines.jsx';
import { useState } from 'react'
import MobileNavbar from './MobileNavbar.jsx';


function App() {
  const [count, setCount] = useState(0);
  const [activePage, setActivePage] = useState('home');
  return (
    <div className="app">
      <Header />
      <main>
        <div className="stats-container">
          <StatsCard title="Year" value={300} />
          <StatsCard title="Completed" value={45} />
          <StatsCard title="Pending" value={12} />
        </div>
        <WeeklyChart />
        <UpcomingDeadlines />
      </main>

      <MobileNavbar
        activePage={activePage}
        onNavigate={setActivePage}
      />
    </div>
  );
}

export default App;