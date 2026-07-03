import { useState, useMemo } from 'react';
import { getEmployees, getMonthlyClaims, getRateConfig, deleteEmployee, exportAllData, importAllData, getMovements } from '../data/storage';

export default function Dashboard({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [importError, setImportError] = useState('');
  const employees = getEmployees();
  const claims = getMonthlyClaims();
  const rateConfig = getRateConfig();

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthClaims = claims.filter(c => c.month === currentMonth);
  const approvedThisMonth = monthClaims.filter(c => c.status === 'approved').length;
  const totalProcessed = monthClaims.reduce((s, c) => s + (c.totals?.grandTotal || 0), 0);

  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [year, setYear] = useState(parseInt(currentMonth.split('-')[0]));

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, parseInt(selectedMonth.split('-')[1]) - 1, 1).getDay();
    const daysInMonth = new Date(year, parseInt(selectedMonth.split('-')[1]), 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [selectedMonth, year]);

  // Build a lookup: date string -> Set of employeeIds with movements on that date
  const movementsByDate = useMemo(() => {
    const allMov = getMovements();
    const lookup = {};
    allMov.forEach(m => {
      if (m.month === selectedMonth && m.date) {
        if (!lookup[m.date]) lookup[m.date] = new Set();
        lookup[m.date].add(m.employeeId);
      }
    });
    return lookup;
  }, [selectedMonth, refreshKey]);

  const handleExport = () => {
    const data = exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tada_backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importAllData(ev.target.result);
      if (ok) { setImportError(''); setRefreshKey(k => k + 1); }
      else setImportError('Invalid backup file');
    };
    reader.readAsText(file);
  };

  return (
    <div className="screen">
      <div className="screen-header">
        <h1>RailTel TA/DA Report Generator</h1>
        <div className="header-actions">
          <button className="btn btn-outline" onClick={handleExport}>Export Backup</button>
          <label className="btn btn-outline">
            Import Backup
            <input type="file" accept=".json" hidden onChange={handleImport} />
          </label>
          {importError && <span className="error-text">{importError}</span>}
        </div>
      </div>

      {employees.length > 0 && (
        <div className="form-card" style={{ marginBottom: 20, padding: '14px 20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: 0.3 }}>Selected Employee</span>
            <select value={selectedEmployeeId} onChange={e => onSelectEmployee(e.target.value)} style={{ flex: 1, maxWidth: 400 }}>
              <option value="">-- Select Employee --</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.fullName} ({e.empCode}) — {e.designation}, {e.placeOfPosting}</option>)}
            </select>
            {selectedEmployeeId && (() => {
              const sel = employees.find(em => em.id === selectedEmployeeId);
              return sel ? <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>{sel.dateOfJoining} | DOB: {sel.dateOfBirth}</span> : null;
            })()}
          </label>
        </div>
      )}

      <div className="nav-cards">
        <div className="nav-card" onClick={() => onNavigate('employees')}>
          <div className="nav-icon">👥</div>
          <div className="nav-label">Employees</div>
          <div className="nav-count">{employees.length} active</div>
        </div>
        <div className="nav-card" onClick={() => onNavigate('movements')}>
          <div className="nav-icon">📋</div>
          <div className="nav-label">Movement Entry</div>
          <div className="nav-count">Submit claims</div>
        </div>
        <div className="nav-card" onClick={() => onNavigate('reports')}>
          <div className="nav-icon">📊</div>
          <div className="nav-label">Reports</div>
          <div className="nav-count">{approvedThisMonth} approved</div>
        </div>
        <div className="nav-card" onClick={() => onNavigate('rates')}>
          <div className="nav-icon">⚙️</div>
          <div className="nav-label">Rate Config</div>
          <div className="nav-count">₹{rateConfig.fullDailyDARate}/day</div>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{employees.length}</div>
          <div className="stat-label">Active Employees</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{approvedThisMonth}</div>
          <div className="stat-label">Approved This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">₹{totalProcessed.toLocaleString('en-IN')}</div>
          <div className="stat-label">Processed This Month</div>
        </div>
      </div>

      <div className="calendar-section">
        <h3>Monthly Overview — {monthNames[parseInt(selectedMonth.split('-')[1]) - 1]} {year}</h3>
        <div className="calendar-legend">
          <span className="legend-item"><span className="legend-box draft"></span> Draft</span>
          <span className="legend-item"><span className="legend-box submitted"></span> Submitted</span>
          <span className="legend-item"><span className="legend-box reviewed"></span> Reviewed</span>
          <span className="legend-item"><span className="legend-box approved"></span> Approved</span>
          <span className="legend-item"><span className="legend-box rejected"></span> Rejected</span>
        </div>
        <div className="calendar-grid">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
            <div key={d} className="cal-header">{d}</div>
          ))}
          {calendarDays.map((day, i) => {
            if (!day) return <div key={`e${i}`} className="cal-cell empty"></div>;
            const dateStr = `${year}-${String(parseInt(selectedMonth.split('-')[1])).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const empIds = movementsByDate[dateStr];
            const dayClaims = empIds ? monthClaims.filter(c => empIds.has(c.employeeId)) : [];
            const status = dayClaims.length > 0 ? dayClaims[0].status : 'draft';
            return (
              <div key={`d${i}`} className={`cal-cell ${status}`} title={dayClaims.length > 0 ? `${dayClaims.length} claim(s)` : 'No entries'}>
                {day}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
