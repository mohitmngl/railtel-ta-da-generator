import { useState, useEffect } from 'react';
import { getEmployees, saveEmployee, deleteEmployee } from '../data/storage';

export default function Employees({ selectedEmployeeId, onSelectEmployee }) {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    empCode: '', fullName: '', designation: '', placeOfPosting: '',
    dateOfJoining: '', dateOfBirth: '', category: 'field_engineer', active: true,
    mobile: '',
  });

  const load = () => setList(getEmployees());
  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm({ empCode: '', fullName: '', designation: '', placeOfPosting: '', dateOfJoining: '', dateOfBirth: '', category: 'field_engineer', active: true, mobile: '' });
    setEditing(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveEmployee({ ...form, id: editing?.id });
    resetForm();
    load();
  };

  const handleEdit = (emp) => {
    setEditing(emp);
    setForm({ ...emp });
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this employee?')) {
      deleteEmployee(id);
      load();
    }
  };

  const categories = [
    { value: 'field_engineer', label: 'Field Engineer' },
    { value: 'splicer', label: 'Splicer' },
    { value: 'helper', label: 'Helper' },
    { value: 'patroller', label: 'Patroller' },
  ];

  return (
    <div className="screen">
      <h2>Employee Management</h2>

      <form className="form-card" onSubmit={handleSubmit}>
        <h3>{editing ? 'Edit Employee' : 'Add New Employee'}</h3>
        <div className="form-grid">
          <label>
            <span>Employee Code *</span>
            <input required value={form.empCode} onChange={e => setForm({ ...form, empCode: e.target.value })} placeholder="e.g. FE/RCIL/KOTA" />
          </label>
          <label>
            <span>Full Name *</span>
            <input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Full name" />
          </label>
          <label>
            <span>Designation *</span>
            <input required value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} placeholder="Designation" />
          </label>
          <label>
            <span>Place of Posting *</span>
            <input required value={form.placeOfPosting} onChange={e => setForm({ ...form, placeOfPosting: e.target.value })} placeholder="e.g. GGC" />
          </label>
          <label>
            <span>Date of Joining *</span>
            <input type="date" required value={form.dateOfJoining} onChange={e => setForm({ ...form, dateOfJoining: e.target.value })} />
          </label>
          <label>
            <span>Date of Birth *</span>
            <input type="date" required value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} />
          </label>
          <label>
            <span>Mobile Monthly (₹) <span className="optional-tag">Optional</span></span>
            <input type="number" value={form.mobile || ''} onChange={e => setForm({ ...form, mobile: e.target.value })} placeholder="Leave blank to use default rate" />
            <span className="field-hint">Per-employee mobile allowance. If not set, the default rate from Rate Config will be used.</span>
          </label>
          <label>
            <span>Category</span>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
            <span>Active</span>
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add Employee'}</button>
          {editing && <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      <div className="table-card">
        <h3>Employee List ({list.length})</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th><th>Name</th><th>Designation</th><th>Category</th><th>Posting</th><th>DOJ</th><th>Mobile (₹)</th><th>Active</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map(emp => (
              <tr key={emp.id} className={emp.id === selectedEmployeeId ? 'selected-row' : ''}>
                <td>{emp.empCode}</td>
                <td><strong>{emp.fullName}</strong></td>
                <td>{emp.designation}</td>
                <td><span className="badge">{categories.find(c => c.value === emp.category)?.label || emp.category}</span></td>
                <td>{emp.placeOfPosting}</td>
                <td>{emp.dateOfJoining}</td>
                <td>{emp.mobile ? `₹${Number(emp.mobile).toLocaleString('en-IN')}` : '--'}</td>
                <td>{emp.active ? 'Yes' : 'No'}</td>
                <td className="actions-cell">
                  <button className="btn btn-sm" onClick={() => onSelectEmployee(emp.id)}>{emp.id === selectedEmployeeId ? 'Selected' : 'Select'}</button>
                  <button className="btn btn-sm" onClick={() => handleEdit(emp)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(emp.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="9" className="empty-row">No employees added yet. Add your first employee above.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
