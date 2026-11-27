import './styles/index.css'
import './styles/variables.css'
import Header from './Header.jsx';
import { useState } from 'react'


function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="app">
      <Header />
    </div>
  );
}

export default App;