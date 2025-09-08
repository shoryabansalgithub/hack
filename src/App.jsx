import './App.css';
import Navbar from './components/Navbar.jsx';
import HeroHeader from './components/HeroHeader.jsx';

function App() {
  return (
    <div className="min-h-screen bg-emerald-900 text-white p-8">
      <h1 className="text-4xl font-bold mb-4">🌱 FarmaSense Loading Test</h1>
      <p className="mb-8">If you see this, React is working!</p>
      <Navbar />
      <HeroHeader />
    </div>
  );
}

export default App;
