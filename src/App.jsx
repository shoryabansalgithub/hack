import './App.css';
import Navbar from './components/Navbar.jsx';
import HeroHeader from './components/HeroHeader.jsx';

function App() {
  return (
    <div className="min-h-screen bg-emerald-900 text-white">
      <Navbar />
      <HeroHeader />
    </div>
  );
}

export default App;
