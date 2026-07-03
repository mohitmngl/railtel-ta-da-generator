import { apiClient } from '../utils/api';

// In-memory cache — populated on init, kept in sync on writes
const cache = {
  rateConfig: null,
  employees: null,
  movements: null,
  monthlyClaims: null,
  preferences: {},
  initialized: false,
};

const DEFAULTS = {
  rateConfig: { fullDailyDARate: 265, perKmBikeRate: 5, conveyancePerTrip: 50, mobileMonthly: 349, birthdayAnnual: 0, nhphPerDay: 265, hotelCeiling: 2000, effectiveFrom: '2026-04-01' },
};

// ========== Init ==========
export async function initStorage() {
  if (cache.initialized) return;
  try {
    const [rateConfig, employees, movements, monthlyClaims, preferences] = await Promise.all([
      apiClient.getRateConfig(),
      apiClient.getEmployees(),
      apiClient.getMovements(),
      apiClient.getMonthlyClaims(),
      apiClient.getPreferences(),
    ]);
    cache.rateConfig = rateConfig;
    cache.employees = employees;
    cache.movements = movements;
    cache.monthlyClaims = monthlyClaims;
    cache.preferences = preferences || {};
    cache.initialized = true;
  } catch (err) {
    console.error('Failed to init storage from server, using defaults:', err);
    cache.rateConfig = { ...DEFAULTS.rateConfig };
    cache.employees = [];
    cache.movements = [];
    cache.monthlyClaims = [];
    cache.preferences = {};
    cache.initialized = true;
  }
}

// ========== Helpers ==========
function bgSync(endpoint, method, body) {
  fetch(`/api${endpoint}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(err => console.error('Background sync failed:', err));
}

// ========== Rate Config ==========
export function getRateConfig() {
  return cache.rateConfig ? { ...cache.rateConfig } : { ...DEFAULTS.rateConfig };
}

export async function saveRateConfig(config) {
  cache.rateConfig = { ...config };
  bgSync('/rate-config', 'PUT', config);
}

// ========== Employees ==========
export function getEmployees() {
  return cache.employees ? [...cache.employees] : [];
}

export function getEmployeeById(id) {
  return cache.employees ? cache.employees.find(e => e.id === id) || null : null;
}

export async function saveEmployee(emp) {
  if (emp.id) {
    cache.employees = cache.employees.map(e => e.id === emp.id ? { ...e, ...emp } : e);
    bgSync(`/employees/${emp.id}`, 'PUT', emp);
    return emp;
  }
  const newEmp = { ...emp, id: Date.now().toString() + Math.random().toString(36).slice(2, 8) };
  cache.employees = [...(cache.employees || []), newEmp];
  bgSync('/employees', 'POST', newEmp);
  return newEmp;
}

export async function deleteEmployee(id) {
  cache.employees = (cache.employees || []).filter(e => e.id !== id);
  bgSync(`/employees/${id}`, 'DELETE', {});
}

// ========== Movements ==========
export function getMovements(month) {
  const all = cache.movements || [];
  if (month) return all.filter(m => m.month === month);
  return all;
}

export async function saveMovement(mov) {
  if (mov.id) {
    cache.movements = (cache.movements || []).map(m => m.id === mov.id ? { ...m, ...mov } : m);
    bgSync(`/movements/${mov.id}`, 'PUT', mov);
    return mov;
  }
  const newMov = { ...mov, id: Date.now().toString() + Math.random().toString(36).slice(2, 8) };
  cache.movements = [...(cache.movements || []), newMov];
  bgSync('/movements', 'POST', newMov);
  return newMov;
}

export async function deleteMovement(id) {
  cache.movements = (cache.movements || []).filter(m => m.id !== id);
  bgSync(`/movements/${id}`, 'DELETE', {});
}

// ========== Monthly Claims ==========
export function getMonthlyClaims(month) {
  const all = cache.monthlyClaims || [];
  if (month) return all.filter(c => c.month === month);
  return all;
}

export async function saveMonthlyClaim(claim) {
  const newClaim = claim.id ? { ...claim } : { ...claim, id: Date.now().toString() + Math.random().toString(36).slice(2, 8) };
  if (claim.id) {
    cache.monthlyClaims = (cache.monthlyClaims || []).map(c => c.id === claim.id ? newClaim : c);
  } else {
    cache.monthlyClaims = [...(cache.monthlyClaims || []), newClaim];
  }
  bgSync('/claims', 'POST', newClaim);
  return newClaim;
}

// ========== Preferences ==========
export async function getPreference(key) {
  return cache.preferences[key] || null;
}

export async function savePreference(key, value) {
  cache.preferences[key] = value;
  bgSync('/preferences', 'PUT', { key, value });
}

// ========== Backup (now also async) ==========
export async function exportAllData() {
  return JSON.stringify({
    rateConfig: getRateConfig(),
    employees: getEmployees(),
    movements: getMovements(),
    monthlyClaims: getMonthlyClaims(),
  }, null, 2);
}

export async function importAllData(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    if (data.rateConfig) cache.rateConfig = data.rateConfig;
    if (data.employees) {
      cache.employees = data.employees.map(e => ({ ...e, id: e.id || Date.now().toString() + Math.random().toString(36).slice(2, 8) }));
    }
    if (data.movements) {
      cache.movements = data.movements.map(m => ({ ...m, id: m.id || Date.now().toString() + Math.random().toString(36).slice(2, 8) }));
    }
    if (data.monthlyClaims) {
      cache.monthlyClaims = data.monthlyClaims.map(c => ({ ...c, id: c.id || Date.now().toString() + Math.random().toString(36).slice(2, 8) }));
    }
    for (const emp of cache.employees || []) bgSync('/employees', 'POST', emp);
    for (const mov of cache.movements || []) bgSync('/movements', 'POST', mov);
    for (const c of cache.monthlyClaims || []) bgSync('/claims', 'POST', c);
    if (cache.rateConfig) bgSync('/rate-config', 'PUT', cache.rateConfig);
    return true;
  } catch {
    return false;
  }
}

// Legacy sync wrapper — no-op, new schema already has all fields
export function migrateMovements() { }
