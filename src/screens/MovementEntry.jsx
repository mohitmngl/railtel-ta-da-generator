import { useState, useEffect, useMemo, useRef } from 'react';
import { getEmployees, getMovements, saveMovement, deleteMovement, getMonthlyClaims, saveMonthlyClaim, migrateMovements, getRateConfig } from '../data/storage';
import { calcHoursOutside, getDABracket, calculateMonthTotals, calculateTravelAmount } from '../data/rateEngine';

const TODAY = new Date().toISOString().slice(0, 10);

export default function MovementEntry({ selectedEmployeeId, onSelectEmployee }) {
  const [employees] = useState(getEmployees());
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState({
    id: '', date: TODAY, departureTime: '08:00', returnTime: '17:00',
    hoursOutsideHQ: 0, useCalculatedHours: true, distanceKm: 0,
    travelMode: 'bus', movementType: 'travel', amountSpent: 0,
    conveyanceClaimed: false, hotelAmount: 0, holiday: false, remarks: '',
  });
  const [errors, setErrors] = useState({});
  const [submitMsg, setSubmitMsg] = useState('');
  const formRef = useRef(null);

  const rateConfig = useMemo(() => getRateConfig(), [currentMonth, movements]);

  useEffect(() => { migrateMovements(); }, []);

  useEffect(() => {
    if (selectedEmployeeId && selectedEmployeeId !== selectedEmpId) {
      setSelectedEmpId(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  useEffect(() => {
    if (selectedEmpId) {
      setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
    }
  }, [selectedEmpId, currentMonth]);

  useEffect(() => {
    if (form.departureTime && form.returnTime && form.useCalculatedHours) {
      const hours = calcHoursOutside(form.departureTime, form.returnTime);
      setForm(f => ({ ...f, hoursOutsideHQ: hours }));
    }
  }, [form.departureTime, form.returnTime, form.useCalculatedHours]);

  const validate = () => {
    const errs = {};
    if (!form.date) errs.date = 'Date is required';
    if (!form.departureTime) errs.departureTime = 'Departure time is required';
    if (!form.returnTime) errs.returnTime = 'Return time is required';
    if (form.amountSpent < 0) errs.amountSpent = 'Amount cannot be negative';
    if (form.hotelAmount < 0) errs.hotelAmount = 'Amount cannot be negative';
    if (form.useCalculatedHours && form.hoursOutsideHQ > 24) errs.hoursOutsideHQ = 'Hours cannot exceed 24';
    return errs;
  };

  const handleSubmitDay = (e) => {
    e.preventDefault();
    setSubmitMsg('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    saveMovement({
      ...form,
      employeeId: selectedEmpId,
      month: currentMonth,
      hoursOutsideHQ: form.useCalculatedHours ? calcHoursOutside(form.departureTime, form.returnTime) : form.hoursOutsideHQ,
      id: form.id || undefined,
    });
    resetForm();
    setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
    setSubmitMsg('Day added successfully!');
    setTimeout(() => setSubmitMsg(''), 3000);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetForm = () => {
    setForm({
      id: '', date: TODAY, departureTime: '08:00', returnTime: '17:00',
      hoursOutsideHQ: 0, useCalculatedHours: true, distanceKm: 0,
      travelMode: 'bus', movementType: 'travel', amountSpent: 0,
      conveyanceClaimed: false, hotelAmount: 0, holiday: false, remarks: '',
    });
    setErrors({});
  };

  const handleEdit = (m) => {
    setForm({
      ...m,
      hoursOutsideHQ: m.hoursOutsideHQ ?? calcHoursOutside(m.departureTime, m.returnTime),
      movementType: m.movementType || 'travel',
    });
    setSubmitMsg('');
    setErrors({});
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this movement entry?')) {
      deleteMovement(id);
      setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
      setSubmitMsg('Entry deleted.');
      setTimeout(() => setSubmitMsg(''), 3000);
    }
  };

  const handleSubmitMonth = () => {
    if (!selectedEmpId) return;
    const emp = getEmployees().find(e => e.id === selectedEmpId);
    if (!emp) return;
    const totals = calculateMonthTotals(selectedEmpId, currentMonth, rateConfig);
    const existing = getMonthlyClaims(currentMonth).find(c => c.employeeId === selectedEmpId);
    const claim = {
      id: existing?.id,
      employeeId: selectedEmpId,
      month: currentMonth,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      finalizedMovements: movements.map(m => m.id),
      totals,
    };
    saveMonthlyClaim(claim);
    setSubmitMsg('Month saved successfully!');
    setTimeout(() => setSubmitMsg(''), 4000);
  };

  const totals = useMemo(() => {
    if (!selectedEmpId) return null;
    return calculateMonthTotals(selectedEmpId, currentMonth, rateConfig);
  }, [selectedEmpId, currentMonth, movements, rateConfig]);

  const emp = employees.find(e => e.id === selectedEmpId);

  const fieldClass = (field) => `form-field ${errors[field] ? 'has-error' : ''}`;

  return (
    <div className="screen">
      <h2>Movement Entry</h2>
      <p className="subtitle">Record your daily travel details. Fill in the form below and click <strong>Add Day</strong> after each movement.</p>

      <div className="form-row">
        <label>
          <span>Employee <span className="required">*</span></span>
          <select value={selectedEmpId} onChange={e => { const val = e.target.value; setSelectedEmpId(val); if (onSelectEmployee) onSelectEmployee(val); resetForm(); setSubmitMsg(''); }}>
            <option value="">-- Select Employee --</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.fullName} ({e.empCode})</option>)}
          </select>
        </label>
        <label>
          <span>Month <span className="required">*</span></span>
          <input type="month" value={currentMonth} onChange={e => { setCurrentMonth(e.target.value); setSubmitMsg(''); }} />
        </label>
      </div>

      {emp && (
        <div className="info-bar">
          <strong>{emp.fullName}</strong> &nbsp;|&nbsp; {emp.designation} &nbsp;|&nbsp; Posting: {emp.placeOfPosting} &nbsp;|&nbsp; DOJ: {emp.dateOfJoining} &nbsp;|&nbsp; DOB: {emp.dateOfBirth}
        </div>
      )}

      {submitMsg && (
        <div className={`alert ${submitMsg.includes('successfully') || submitMsg.includes('added') || submitMsg.includes('saved') ? 'alert-success' : 'alert-info'}`} role="status" aria-live="polite">
          {submitMsg.includes('successfully') || submitMsg.includes('added') || submitMsg.includes('saved') ? '\u2713 ' : '\u2139\uFE0F '}
          {submitMsg}
        </div>
      )}

      {selectedEmpId && (
        <form ref={formRef} className="form-card" onSubmit={handleSubmitDay} noValidate>
          <h3>{form.id ? 'Edit Day' : 'Add Movement Day'}</h3>

          <div className="form-section">
            <div className="form-section-title">Travel Details</div>
            <div className="form-grid">
              <div className={fieldClass('date')}>
                <label htmlFor="mov-date">Date <span className="required">*</span></label>
                <input id="mov-date" type="date" required value={form.date} onChange={e => { setForm({ ...form, date: e.target.value }); setErrors(prev => ({ ...prev, date: '' })); }} />
                {errors.date && <span className="field-error" role="alert">{errors.date}</span>}
              </div>
              <div className={fieldClass('departureTime')}>
                <label htmlFor="mov-dep">Departure from HQ <span className="required">*</span></label>
                <input id="mov-dep" type="time" required value={form.departureTime} onChange={e => { setForm({ ...form, departureTime: e.target.value }); setErrors(prev => ({ ...prev, departureTime: '' })); }} />
                {errors.departureTime && <span className="field-error" role="alert">{errors.departureTime}</span>}
              </div>
              <div className={fieldClass('returnTime')}>
                <label htmlFor="mov-ret">Return to HQ <span className="required">*</span></label>
                <input id="mov-ret" type="time" required value={form.returnTime} onChange={e => { setForm({ ...form, returnTime: e.target.value }); setErrors(prev => ({ ...prev, returnTime: '' })); }} />
                {errors.returnTime && <span className="field-error" role="alert">{errors.returnTime}</span>}
              </div>
              <div className={fieldClass('hoursOutsideHQ')}>
                <label htmlFor="mov-hours">Hours Outside HQ</label>
                <input id="mov-hours" type="number" step="0.25" min="0" max="24" value={form.hoursOutsideHQ} disabled={form.useCalculatedHours} onChange={e => setForm({ ...form, hoursOutsideHQ: parseFloat(e.target.value) || 0 })} />
                {errors.hoursOutsideHQ && <span className="field-error" role="alert">{errors.hoursOutsideHQ}</span>}
                <div className="checkbox-label">
                  <input type="checkbox" id="mov-auto" checked={form.useCalculatedHours} onChange={e => setForm({ ...form, useCalculatedHours: e.target.checked })} />
                  <label htmlFor="mov-auto" className="checkbox-text">Auto-calculate from timestamps</label>
                </div>
              </div>
              <div className={fieldClass('travelMode')}>
                <label htmlFor="mov-mode">Travel Mode <span className="required">*</span></label>
                <select id="mov-mode" required value={form.travelMode} onChange={e => setForm({ ...form, travelMode: e.target.value })}>
                  <option value="bus">Bus</option>
                  <option value="bike">Bike</option>
                  <option value="local_conveyance">Local Conveyance</option>
                  <option value="train">Train</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className={fieldClass('movementType')}>
                <label htmlFor="mov-type">Movement Type</label>
                <select id="mov-type" value={form.movementType} onChange={e => setForm({ ...form, movementType: e.target.value })}>
                  <option value="travel">Travel (On Duty)</option>
                  <option value="local travel">Local Travel</option>
                  <option value="hq">HQ (Stationary)</option>
                  <option value="nh">National Holiday</option>
                  <option value="leave">Leave</option>
                  <option value="complementary rest">Complementary Rest</option>
                </select>
                <span className="field-hint">Type of duty for this movement entry</span>
              </div>
              <div className={fieldClass('amountSpent')}>
                <label htmlFor="mov-amount">Amount Spent (&#x20B9;) <span className="required">*</span></label>
                <input id="mov-amount" type="number" step="0.5" min="0" required value={form.amountSpent} onChange={e => { setForm({ ...form, amountSpent: parseFloat(e.target.value) || 0 }); setErrors(prev => ({ ...prev, amountSpent: '' })); }} />
                {errors.amountSpent && <span className="field-error" role="alert">{errors.amountSpent}</span>}
                <span className="field-hint">Total fare / travel expense for this trip (bus, train, local, etc.)</span>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Accommodation &amp; Other</div>
            <div className="form-grid">
              <div className={fieldClass('hotelAmount')}>
                <label htmlFor="mov-hotel">Hotel Amount (&#x20B9;) <span className="optional-tag">Optional</span></label>
                <input id="mov-hotel" type="number" step="0.5" min="0" value={form.hotelAmount} onChange={e => { setForm({ ...form, hotelAmount: parseFloat(e.target.value) || 0 }); setErrors(prev => ({ ...prev, hotelAmount: '' })); }} placeholder="0" />
                {errors.hotelAmount && <span className="field-error" role="alert">{errors.hotelAmount}</span>}
                <span className="field-hint">Enter actual hotel bill amount. Leave as 0 if not claimed.</span>
              </div>
              <div className="checkbox-label">
                <input type="checkbox" id="mov-conv" checked={form.conveyanceClaimed} onChange={e => setForm({ ...form, conveyanceClaimed: e.target.checked })} />
                <label htmlFor="mov-conv" className="checkbox-text">Conveyance claimed (&#x20B9;{rateConfig.conveyancePerTrip || 50}/trip)</label>
              </div>
              <div className="checkbox-label">
                <input type="checkbox" id="mov-holiday" checked={form.holiday} onChange={e => setForm({ ...form, holiday: e.target.checked })} />
                <label htmlFor="mov-holiday" className="checkbox-text">National / Public Holiday</label>
              </div>
              <label className="full-width">
                <span>Remarks</span>
                <input value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} placeholder="Optional notes" />
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-lg">{form.id ? 'Update Day' : 'Add Day'}</button>
            {form.id && <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel Edit</button>}
          </div>
        </form>
      )}

      {selectedEmpId && (
        <>
          <div className="table-card">
            <h3>Movement Entries &mdash; {currentMonth} ({movements.length} days)</h3>
            {movements.length === 0 && <div className="empty-state"><p>No entries yet. Add your first movement day above.</p></div>}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th><th>Departure</th><th>Return</th><th>Hours Out</th><th>Mode</th><th>Spent (&#x20B9;)</th><th>DA (&#x20B9;)</th><th>TA (&#x20B9;)</th><th>Conv</th><th>Hotel (&#x20B9;)</th><th>Holiday</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map(m => {
                    const hours = m.useCalculatedHours ? calcHoursOutside(m.departureTime, m.returnTime) : m.hoursOutsideHQ;
                    const da = getDABracket(hours, rateConfig.fullDailyDARate || 265).amount;
                    const ta = calculateTravelAmount(m.travelMode, m.distanceKm, m.amountSpent, rateConfig);
                    return (
                      <tr key={m.id}>
                        <td>{m.date}</td>
                        <td>{m.departureTime}</td>
                        <td>{m.returnTime}</td>
                        <td>{hours.toFixed(2)} {!m.useCalculatedHours && <span className="override-badge">override</span>}</td>
                        <td><span className="badge badge-mode">{m.travelMode || 'bus'}</span></td>
                        <td className="currency">{'\u20B9'}{m.amountSpent || 0}</td>
                        <td className="currency">{'\u20B9'}{da}</td>
                        <td className="currency">{'\u20B9'}{ta}</td>
                        <td>{m.conveyanceClaimed ? <span className="currency">{'\u20B9'}{(rateConfig.conveyancePerTrip || 50)}</span> : <span className="muted">--</span>}</td>
                        <td className="currency">{'\u20B9'}{m.hotelAmount || 0}</td>
                        <td>{m.holiday ? <span className="badge badge-holiday">Yes</span> : <span className="muted">--</span>}</td>
                        <td className="actions-cell">
                          <button className="btn btn-sm" onClick={() => handleEdit(m)} aria-label={`Edit entry on ${m.date}`}>Edit</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(m.id)} aria-label={`Delete entry on ${m.date}`}>Del</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {totals && (
            <div className="summary-card">
              <h3>Month Summary</h3>
              <div className="summary-grid">
                <div className="summary-item"><span>TA + DA</span><strong>{'\u20B9'}{totals.taTotal + totals.daTotal}</strong></div>
                <div className="summary-item"><span>Conveyance</span><strong>{'\u20B9'}{totals.conveyanceTotal}</strong></div>
                <div className="summary-item"><span>Mobile</span><strong>{'\u20B9'}{totals.mobileTotal}</strong></div>
                <div className="summary-item"><span>Hotel</span><strong>{'\u20B9'}{totals.hotelTotal}</strong></div>
                <div className="summary-item"><span>Birthday</span><strong>{'\u20B9'}{totals.birthdayTotal}</strong></div>
                <div className="summary-item"><span>NH / PH</span><strong>{'\u20B9'}{totals.nhphTotal}</strong></div>
                <div className="summary-item total"><span>TOTAL</span><strong>{'\u20B9'}{totals.grandTotal.toLocaleString('en-IN')}</strong></div>
                <div className="summary-item words"><span>In Words</span><strong>{totals.amountInWords.toUpperCase()}</strong></div>
              </div>
              <button className="btn btn-primary btn-lg" onClick={handleSubmitMonth} type="button">Save Month</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
