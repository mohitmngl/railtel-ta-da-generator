import { useState, useMemo, useEffect, useCallback } from 'react';
import { getEmployees, getMonthlyClaims, getMovements, getRateConfig } from '../data/storage';
import { calculateMonthTotals } from '../data/rateEngine';
import { exportExcel } from '../utils/exportExcel';
import { exportWord } from '../utils/exportWord';
import { apiClient, downloadBlob } from '../utils/api';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

const SEED_EMPLOYEES = [
  { id: 'emp-001', fullName: 'Vijay Dangi', empCode: 'VD-101', designation: 'Field Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2018-04-01', dateOfBirth: '1985-06-15', mobile: '349' },
  { id: 'emp-002', fullName: 'Aman Singh', empCode: 'AS-102', designation: 'Junior Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2020-07-15', dateOfBirth: '1992-03-20', mobile: '349' },
  { id: 'emp-003', fullName: 'Rohit Meena', empCode: 'RM-103', designation: 'Field Engineer', placeOfPosting: 'JODHPUR', dateOfJoining: '2019-01-10', dateOfBirth: '1988-11-05', mobile: '' },
  { id: 'emp-004', fullName: 'Sunil Kumawat', empCode: 'SK-104', designation: 'Assistant Manager', placeOfPosting: 'JAIPUR', dateOfJoining: '2016-09-01', dateOfBirth: '1983-12-10', mobile: '349' },
  { id: 'emp-005', fullName: 'Deepak Sharma', empCode: 'DS-105', designation: 'Field Engineer', placeOfPosting: 'UDAIPUR', dateOfJoining: '2021-03-20', dateOfBirth: '1994-07-25', mobile: '' },
  { id: 'emp-006', fullName: 'Nitesh Saini', empCode: 'NS-106', designation: 'Junior Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2022-01-05', dateOfBirth: '1996-09-12', mobile: '349' },
  { id: 'emp-007', fullName: 'Mukesh Kumar', empCode: 'MK-107', designation: 'Field Engineer', placeOfPosting: 'JAIPUR', dateOfJoining: '2017-11-15', dateOfBirth: '1986-04-30', mobile: '' },
  { id: 'emp-008', fullName: 'Rahul Verma', empCode: 'RV-108', designation: 'Assistant Engineer', placeOfPosting: 'AJMER', dateOfJoining: '2020-05-10', dateOfBirth: '1991-08-18', mobile: '349' },
  { id: 'emp-009', fullName: 'Ankit Yadav', empCode: 'AY-109', designation: 'Field Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2023-06-01', dateOfBirth: '1997-01-22', mobile: '' },
  { id: 'emp-010', fullName: 'Priyanshu Sharma', empCode: 'PS-110', designation: 'Junior Engineer', placeOfPosting: 'JODHPUR', dateOfJoining: '2023-09-15', dateOfBirth: '1998-05-14', mobile: '349' },
];

const REPORT_CARDS = [
  { id: 'ta', label: 'TA / Contingent Bill', icon: '\u{1F4CA}', color: '#1a73e8', fileType: '.xlsx', description: 'Travel allowance and contingent bill with journey details, distances, and payments.' },
  { id: 'da', label: 'DA Journal', icon: '\u{1F4CB}', color: '#0d904f', fileType: '.xlsx', description: 'Daily allowance journal with outbound and return journey sheets.' },
  { id: 'attendance', label: 'Attendance Report', icon: '\u{1F4C5}', color: '#e8890c', fileType: '.xlsx', description: 'Employee-wise attendance summary with days present, leave, and attendance percentage.' },
  { id: 'covering', label: 'Covering Letter', icon: '\u{1F4E7}', color: '#7B1FA2', fileType: '.docx', description: 'Formal covering letter for TA/DA bill submission with totals and certification.' },
];

export default function Reports({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [batchMode, setBatchMode] = useState('approved');
  const [seedStatus, setSeedStatus] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewContent, setPreviewContent] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [previewTabs, setPreviewTabs] = useState([]);
  const [activePreviewTab, setActivePreviewTab] = useState(0);

  const claims = useMemo(() => getMonthlyClaims(selectedMonth), [selectedMonth]);
  const approvedClaims = useMemo(() => claims.filter(c => c.status === 'approved'), [claims]);
  const allClaims = useMemo(() => claims, [claims]);
  const displayClaims = batchMode === 'approved' ? approvedClaims : allClaims;

  const movementEmployees = useMemo(() => {
    const movs = getMovements(selectedMonth);
    const empIds = new Set(movs.map(m => m.employeeId));
    const result = [];
    empIds.forEach(eid => {
      const existing = displayClaims.find(c => c.employeeId === eid);
      if (!existing) {
        const emp = getEmployees().find(e => e.id === eid);
        if (emp) {
          result.push({
            id: 'mov-' + eid,
            employeeId: eid,
            status: 'draft',
            totals: null,
            emp,
          });
        }
      }
    });
    return result;
  }, [selectedMonth, displayClaims]);

  const allEntries = useMemo(() => {
    const map = new Map();
    displayClaims.forEach(c => {
      const emp = getEmployees().find(e => e.id === c.employeeId);
      map.set(c.employeeId, { id: c.id, employeeId: c.employeeId, status: c.status, totals: c.totals, emp });
    });
    movementEmployees.forEach(e => { if (!map.has(e.employeeId)) map.set(e.employeeId, e); });
    return Array.from(map.values());
  }, [displayClaims, movementEmployees]);

  const selectedEntry = allEntries.find(e => e.employeeId === selectedEmpId) || allEntries[0] || null;
  const employee = selectedEntry ? selectedEntry.emp : null;
  const selectedClaimForTotals = selectedEntry ? (displayClaims.find(c => c.employeeId === selectedEntry.employeeId) || null) : null;
  const rateConfig = useMemo(() => getRateConfig(), [selectedEntry]);

  const totals = useMemo(() => {
    if (!selectedEntry) return null;
    if (selectedClaimForTotals?.totals) return selectedClaimForTotals.totals;
    const t = calculateMonthTotals(selectedEntry.employeeId, selectedMonth, rateConfig);
    return t;
  }, [selectedEntry, selectedMonth, rateConfig, selectedClaimForTotals]);

  useEffect(() => {
    if (displayClaims.length > 0 && !selectedEmpId) {
      setSelectedEmpId(displayClaims[0].employeeId);
    }
  }, [displayClaims.length]);

  useEffect(() => {
    if (selectedEmployeeId && selectedEmployeeId !== selectedEmpId) {
      setSelectedEmpId(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  const handleSeedData = useCallback(async () => {
    setSeedLoading(true);
    setSeedStatus('Seeding data...');
    try {
      const existingEmps = getEmployees();
      if (existingEmps.length >= 5) {
        setSeedStatus(`Already has ${existingEmps.length} employees. Skipping seed.`);
        setSeedLoading(false);
        return;
      }
      await apiClient.seedData(SEED_EMPLOYEES, []);
      setSeedStatus(`Seeded ${SEED_EMPLOYEES.length} employees! Refresh to see them.`);
    } catch (err) {
      setSeedStatus('Error seeding: ' + err.message);
    }
    setSeedLoading(false);
  }, []);

  const downloadReport = useCallback(async (reportId) => {
    if (!selectedEmpId) { setReportStatus('Select an employee first'); return; }
    setReportLoading(true);
    setReportStatus('');
    try {
      const emp = getEmployees().find(e => e.id === selectedEmpId);
      const empCode = emp?.empCode || selectedEmpId;
      let blob, filename;
      switch (reportId) {
        case 'ta':
          blob = await apiClient.downloadTAContingent(selectedEmpId, selectedMonth);
          filename = `TA_Contingent_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'da':
          blob = await apiClient.downloadDAJournal(selectedEmpId, selectedMonth);
          filename = `DA_Journal_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'attendance':
          blob = await apiClient.downloadAttendance(selectedEmpId, selectedMonth);
          filename = `Attendance_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'covering':
          blob = await apiClient.downloadCoveringLetter(selectedEmpId, selectedMonth);
          filename = `Covering_Letter_${empCode}_${selectedMonth}.docx`;
          break;
        default:
          throw new Error('Unknown report type');
      }
      downloadBlob(blob, filename);
      setReportStatus(`${REPORT_CARDS.find(c => c.id === reportId)?.label || 'Report'} downloaded!`);
    } catch (err) {
      setReportStatus('Error: ' + err.message);
    }
    setReportLoading(false);
  }, [selectedEmpId, selectedMonth]);

  const previewReport = useCallback(async (reportId) => {
    if (!selectedEmpId) { setReportStatus('Select an employee first'); return; }
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewError('');
    setPreviewContent(null);
    setPreviewTabs([]);
    setActivePreviewTab(0);

    const card = REPORT_CARDS.find(c => c.id === reportId);
    const emp = getEmployees().find(e => e.id === selectedEmpId);
    setPreviewTitle(`${card?.label || 'Report'} - ${emp?.fullName || ''} - ${selectedMonth}`);

    try {
      if (reportId === 'covering') {
        // DOCX: use mammoth
        const blob = await apiClient.previewCoveringLetter(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setPreviewContent({ type: 'html', html: result.value });
      } else if (reportId === 'da') {
        // Excel with 2 sheets: parse both and render as tabs
        const blob = await apiClient.previewDAJournal(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const sheets = wb.SheetNames.map(name => ({
          name,
          html: XLSX.utils.sheet_to_html(wb.Sheets[name], { id: `preview-sheet-${name.replace(/\s+/g, '-')}` }),
        }));
        setPreviewTabs(sheets);
        setActivePreviewTab(0);
        setPreviewContent({ type: 'tabs', sheets });
      } else {
        // Excel single sheet (TA, Attendance)
        const blob = reportId === 'ta'
          ? await apiClient.previewTAContingent(selectedEmpId, selectedMonth)
          : await apiClient.previewAttendance(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        const html = XLSX.utils.sheet_to_html(wb.Sheets[sheetName], { id: 'preview-sheet' });
        setPreviewContent({ type: 'html', html });
      }
    } catch (err) {
      setPreviewError('Failed to load preview: ' + err.message);
      setPreviewContent(null);
    }
    setPreviewLoading(false);
  }, [selectedEmpId, selectedMonth]);

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setPreviewContent(null);
    setPreviewError('');
    setPreviewTabs([]);
  }, []);

  return (
    <div className="screen">
      <h2>Reports & Export</h2>

      <div className="form-row">
        <label>
          <span>Select Month</span>
          <input type="month" value={selectedMonth} onChange={e => { setSelectedMonth(e.target.value); setSelectedEmpId(''); }} />
        </label>
        <label>
          <span>Batch Filter</span>
          <select value={batchMode} onChange={e => setBatchMode(e.target.value)}>
            <option value="approved">Approved only</option>
            <option value="all">All submissions</option>
          </select>
        </label>
      </div>

      {getEmployees().length < 5 && (
        <div className="seed-section" style={{ marginBottom: 16, padding: 12, background: '#f0f8ff', borderRadius: 8 }}>
          <p>No employee data found. Click below to load mock employees for testing.</p>
          <button className="btn btn-outline" onClick={handleSeedData} disabled={seedLoading}>
            {seedLoading ? 'Seeding...' : 'Load Mock Employees'}
          </button>
          {seedStatus && <p style={{ marginTop: 8, color: seedStatus.includes('Error') ? 'red' : 'green' }}>{seedStatus}</p>}
        </div>
      )}

      <div className="reports-layout">
        <div className="emp-selector">
          <h4>Employees ({allEntries.length})</h4>
          <div className="emp-list">
            {allEntries.map(entry => (
              <div
                key={entry.id}
                className={`emp-item ${selectedEntry?.id === entry.id ? 'active' : ''}`}
                onClick={() => { setSelectedEmpId(entry.employeeId); if (onSelectEmployee) onSelectEmployee(entry.employeeId); }}
              >
                <strong>{entry.emp.fullName}</strong>
                <span className={`badge badge-${entry.status}`}>{entry.status}</span>
                <span>Rs.{entry.totals?.grandTotal || 0}</span>
              </div>
            ))}
            {allEntries.length === 0 && <p className="empty-row">No claims found for this month.</p>}
          </div>
        </div>

        {employee && totals && (
          <div className="report-preview">
            <div className="info-bar">
              <strong>{employee.fullName}</strong> | {employee.designation} | {employee.placeOfPosting} |
              DOJ: {employee.dateOfJoining} | DOB: {employee.dateOfBirth}
            </div>

            <div className="report-summary">
              <h4>Claim Summary</h4>
              <table className="data-table compact">
                <tbody>
                  <tr><td>TA + DA</td><td>Rs.{totals.taTotal + totals.daTotal}</td></tr>
                  <tr><td>Conveyance</td><td>Rs.{totals.conveyanceTotal}</td></tr>
                  <tr><td>Mobile</td><td>Rs.{totals.mobileTotal}</td></tr>
                  <tr><td>Hotel</td><td>Rs.{totals.hotelTotal}</td></tr>
                  <tr><td>Birthday</td><td>Rs.{totals.birthdayTotal}</td></tr>
                  <tr><td>NH/PH</td><td>Rs.{totals.nhphTotal}</td></tr>
                  <tr className="total-row"><td>TOTAL</td><td>Rs.{totals.grandTotal}</td></tr>
                  <tr><td colSpan="2" className="words-cell">{totals.amountInWords.toUpperCase()}</td></tr>
                </tbody>
              </table>
            </div>

            {/* Four Report Cards */}
            <div className="report-cards-grid">
              {REPORT_CARDS.map(card => (
                <div key={card.id} className="report-card" style={{ borderTopColor: card.color }}>
                  <div className="report-card-header" style={{ background: card.color }}>
                    <span className="report-card-icon">{card.icon}</span>
                    <h4>{card.label}</h4>
                  </div>
                  <div className="report-card-body">
                    <p className="report-card-desc">{card.description}</p>
                    <div className="report-card-meta">
                      <span className="report-card-emp">{employee.fullName} ({employee.empCode})</span>
                      <span className="report-card-month">{selectedMonth}</span>
                    </div>
                    <div className="report-card-actions">
                      <button
                        className="btn btn-outline report-card-btn-preview"
                        onClick={() => previewReport(card.id)}
                        disabled={reportLoading || previewLoading}
                      >
                        Preview
                      </button>
                      <button
                        className="btn btn-primary report-card-btn"
                        onClick={() => downloadReport(card.id)}
                        disabled={reportLoading || previewLoading}
                        style={{ background: card.color }}
                      >
                        Download {card.fileType}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {reportStatus && (
              <p style={{ marginTop: 10, fontSize: 13, color: reportStatus.includes('Error') ? 'red' : 'green' }}>
                {reportStatus}
              </p>
            )}

            {/* Legacy Exports */}
            <div className="export-btns" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => exportExcel(employee, selectedMonth, totals, rateConfig)}>Download Excel (.xlsx)</button>
              <button className="btn btn-primary" onClick={() => exportWord(employee, selectedMonth, totals, rateConfig)}>Download Word (.docx)</button>
            </div>

            {batchMode === 'approved' && allEntries.filter(e => e.status === 'approved').length > 1 && (
              <div className="batch-section">
                <h4>Batch Export</h4>
                <p>Generate reports for all {allEntries.filter(e => e.status === 'approved').length} approved employees.</p>
                <button className="btn btn-outline" onClick={() => {
                  allEntries.forEach(entry => {
                    const emp = entry.emp;
                    if (!emp) return;
                    const claim = displayClaims.find(c => c.employeeId === entry.employeeId);
                    const t = claim?.totals || calculateMonthTotals(entry.employeeId, selectedMonth, rateConfig);
                    exportExcel(emp, selectedMonth, t, rateConfig);
                    setTimeout(() => exportWord(emp, selectedMonth, t, rateConfig), 500);
                  });
                }}>Export All as Excel + Word</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="preview-overlay" onClick={closePreview}>
          <div className="preview-modal" onClick={e => e.stopPropagation()}>
            <div className="preview-modal-header">
              <h3>{previewTitle}</h3>
              <button className="preview-close-btn" onClick={closePreview} aria-label="Close preview">&times;</button>
            </div>
            <div className="preview-modal-body">
              {previewLoading && (
                <div className="preview-loading">
                  <div className="preview-spinner"></div>
                  <p>Loading preview...</p>
                </div>
              )}
              {previewError && !previewLoading && (
                <div className="preview-error">
                  <p>{previewError}</p>
                  <button className="btn btn-outline" onClick={() => previewReport(REPORT_CARDS.find(c => c.id === previewTabs.length > 0 ? 'da' : 'ta')?.id || 'ta')}>
                    Retry
                  </button>
                </div>
              )}
              {!previewLoading && !previewError && previewContent && (
                <div className="preview-content">
                  {previewContent.type === 'tabs' && previewTabs.length > 0 && (
                    <div className="preview-tabs-container">
                      <div className="preview-tabs-header">
                        {previewTabs.map((sheet, idx) => (
                          <button
                            key={sheet.name}
                            className={`preview-tab-btn ${idx === activePreviewTab ? 'active' : ''}`}
                            onClick={() => setActivePreviewTab(idx)}
                          >
                            {sheet.name}
                          </button>
                        ))}
                      </div>
                      <div className="preview-tab-content">
                        <div
                          className="preview-table-wrap"
                          dangerouslySetInnerHTML={{ __html: previewTabs[activePreviewTab]?.html || '' }}
                        />
                      </div>
                    </div>
                  )}
                  {previewContent.type === 'html' && (
                    <div className="preview-table-wrap" dangerouslySetInnerHTML={{ __html: previewContent.html }} />
                  )}
                </div>
              )}
              {!previewLoading && !previewError && !previewContent && (
                <div className="preview-empty">No preview available.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
