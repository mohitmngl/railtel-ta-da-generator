import { useState, useEffect, use } from 'react';
import './App.css';
import Dashboard from './screens/Dashboard';
import Employees from './screens/Employees';
import MovementEntry from './screens/MovementEntry';
import RateConfig from './screens/RateConfig';
import Reports from './screens/Reports';
import { initStorage, getPreference, savePreference } from './data/storage';

const storageReady = initStorage();

function App() {
  const [screen, setScreen] = useState('dashboard');
  const [ready, setReady] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  use(storageReady);

  useEffect(() => {
    storageReady.then(() => {
      setReady(true);
      getPreference('selectedEmployeeId').then(id => {
        if (id) setSelectedEmployeeId(id);
      });
    });
  }, []);

  if (!ready) {
    return (
      <div className="app-layout">
        <main className="main-content">
          <div style={{ textAlign: 'center', padding: '4rem' }}>
            <h2>Loading...</h2>
          </div>
        </main>
      </div>
    );
  }

  const navigate = (page) => setScreen(page);

  const selectEmployee = async (id) => {
    setSelectedEmployeeId(id);
    try { await savePreference('selectedEmployeeId', id); } catch {}
  };

  const renderScreen = () => {
    switch (screen) {
      case 'dashboard': return <Dashboard onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />;
      case 'employees': return <Employees selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />;
      case 'movements': return <MovementEntry onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />;
      case 'rates': return <RateConfig />;
      case 'reports': return <Reports onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />;
      default: return <Dashboard onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />;
    }
  };

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">🚆</div>
          <div className="brand-text">
            <strong>RailTel</strong>
            <span>TA/DA Generator</span>
          </div>
        </div>
        <div className="nav-links">
          <button className={`nav-link ${screen === 'dashboard' ? 'active' : ''}`} onClick={() => navigate('dashboard')}>
            <span className="nav-link-icon">🏠</span> Dashboard
          </button>
          <button className={`nav-link ${screen === 'employees' ? 'active' : ''}`} onClick={() => navigate('employees')}>
            <span className="nav-link-icon">👥</span> Employees
          </button>
          <button className={`nav-link ${screen === 'movements' ? 'active' : ''}`} onClick={() => navigate('movements')}>
            <span className="nav-link-icon">📋</span> Movement Entry
          </button>
          <button className={`nav-link ${screen === 'reports' ? 'active' : ''}`} onClick={() => navigate('reports')}>
            <span className="nav-link-icon">📊</span> Reports
          </button>
          <button className={`nav-link ${screen === 'rates' ? 'active' : ''}`} onClick={() => navigate('rates')}>
            <span className="nav-link-icon">⚙️</span> Rate Config
          </button>
        </div>
      </nav>
      <main className="main-content">
        {renderScreen()}
      </main>
    </div>
  );
}

export default App;
