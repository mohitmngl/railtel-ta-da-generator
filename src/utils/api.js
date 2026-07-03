const API_BASE = '/api';

async function api(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };
  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(url, config);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function apiBlob(endpoint) {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.blob();
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const apiClient = {
  // Rate Config
  getRateConfig: () => api('/rate-config'),
  saveRateConfig: (config) => api('/rate-config', { method: 'PUT', body: config }),

  // Employees
  getEmployees: () => api('/employees'),
  saveEmployee: (emp) => api('/employees', { method: 'POST', body: emp }),
  updateEmployee: (id, emp) => api(`/employees/${id}`, { method: 'PUT', body: emp }),
  deleteEmployee: (id) => api(`/employees/${id}`, { method: 'DELETE' }),

  // Movements
  getMovements: (month, employeeId) => {
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    if (employeeId) params.set('employeeId', employeeId);
    const qs = params.toString();
    return api(`/movements${qs ? '?' + qs : ''}`);
  },
  saveMovement: (m) => api('/movements', { method: 'POST', body: m }),
  updateMovement: (id, m) => api(`/movements/${id}`, { method: 'PUT', body: m }),
  deleteMovement: (id) => api(`/movements/${id}`, { method: 'DELETE' }),

  // Monthly Claims
  getMonthlyClaims: (month) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return api(`/claims${qs}`);
  },
  saveMonthlyClaim: (claim) => api('/claims', { method: 'POST', body: claim }),

  // Seed Data
  seedData: (employees, movements) => api('/seed', { method: 'POST', body: { employees, movements } }),

  // Reports - download (force attachment)
  downloadTAContingent: (employeeId, month) => apiBlob(`/reports/ta-contingent?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}&download=true`),
  downloadDAJournal: (employeeId, month) => apiBlob(`/reports/da-journal?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}&download=true`),
  downloadAttendance: (employeeId, month) => apiBlob(`/reports/attendance?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}&download=true`),
  downloadCoveringLetter: (employeeId, month) => apiBlob(`/reports/covering-letter?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}&download=true`),

  // Reports - preview (inline fetch for modal display)
  previewTAContingent: (employeeId, month) => fetch(`/api/reports/ta-contingent?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`).then(r => { if (!r.ok) throw new Error('Failed to load report'); return r.blob(); }),
  previewDAJournal: (employeeId, month) => fetch(`/api/reports/da-journal?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`).then(r => { if (!r.ok) throw new Error('Failed to load report'); return r.blob(); }),
  previewAttendance: (employeeId, month) => fetch(`/api/reports/attendance?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`).then(r => { if (!r.ok) throw new Error('Failed to load report'); return r.blob(); }),
  previewCoveringLetter: (employeeId, month) => fetch(`/api/reports/covering-letter?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`).then(r => { if (!r.ok) throw new Error('Failed to load report'); return r.blob(); }),

  // Preferences
  getPreferences: () => api('/preferences'),
  savePreference: (key, value) => api('/preferences', { method: 'PUT', body: { key, value } }),
};
