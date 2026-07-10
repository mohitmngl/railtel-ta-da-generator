import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db } from './db.js';
import ExcelJS from 'exceljs';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
         Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
         ShadingType, VerticalAlign, PageNumber, PageBreak } from 'docx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ========== Structured Logging ==========
const LOG_DIR = path.join(__dirname, '..', 'logs');
const CRASH_LOG = path.join(LOG_DIR, 'backend-crash.log');

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
}
ensureLogDir();

function logToFile(tag, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    tag,
    message,
    ...meta,
  };
  const line = JSON.stringify(entry) + '\n';
  try { fs.appendFileSync(CRASH_LOG, line); } catch (e) { /* swallow log write errors */ }
}

function logRequest(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const entry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      status: res.statusCode,
      latencyMs: ms,
      query: req.query,
      hasBody: !!req.body && Object.keys(req.body).length > 0,
    };
    // Log all requests for crash correlation; also write errors to crash log
    console.log('[HTTP]', JSON.stringify(entry));
    if (res.statusCode >= 500) {
      logToFile('HTTP_ERROR', 'Server error response', entry);
    }
    if (ms > 5000) {
      logToFile('SLOW_REQUEST', 'Request exceeded 5s threshold', entry);
    }
  });
  next();
}

// Prevent the server from silently crashing
process.on('uncaughtException', (err) => {
  const meta = {
    stack: err.stack,
    message: err.message,
  };
  console.error('[FATAL] Uncaught exception:', err);
  logToFile('UNCAUGHT_EXCEPTION', err.message, meta);
  // Give logs time to flush before exiting
  setTimeout(() => process.exit(1), 100);
});
process.on('unhandledRejection', (reason) => {
  const meta = {
    reason: reason instanceof Error ? { message: reason.message, stack: reason.stack } : String(reason),
  };
  console.error('[FATAL] Unhandled rejection:', reason);
  logToFile('UNHANDLED_REJECTION', String(reason), meta);
  setTimeout(() => process.exit(1), 100);
});

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Enhanced request logging + global error handler
app.use(logRequest);

// Global async error handler (catches errors from async route handlers)
app.use((err, req, res, next) => {
  const meta = {
    method: req.method,
    path: req.path,
    query: req.query,
    stack: err.stack,
    message: err.message,
  };
  console.error('[Route Error]', err);
  logToFile('ROUTE_ERROR', err.message, meta);
  res.status(500).json({ error: err.message || 'Internal server error' });
})

// Health check - log for uptime monitoring
app.get('/api/health', (req, res) => {
  logToFile('HEALTH_CHECK', 'Health endpoint hit', { timestamp: new Date().toISOString() });
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Serve static files from Vite build
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// ========== Rate Config ==========
const DEFAULTS = {
  fullDailyDARate: 265, perKmBikeRate: 5, conveyancePerTrip: 50,
  mobileMonthly: 349, birthdayAnnual: 0, nhphPerDay: 265,
  hotelCeiling: 2000, effectiveFrom: '2026-04-01',
  daPercentages: { travel: 100, local_travel: 100, hq: 0, nh: 70, leave: 0, complementary_rest: 0 },
};

function validateRateConfig(body) {
  const errors = [];
  const numFields = [
    ['fullDailyDARate', 'Full Daily DA Rate', 0, 10000],
    ['perKmBikeRate', 'Per-Km Bike Rate', 0, 100],
    ['conveyancePerTrip', 'Conveyance Per Trip', 0, 5000],
    ['mobileMonthly', 'Mobile Monthly', 0, 10000],
    ['birthdayAnnual', 'Birthday Annual', 0, 50000],
    ['nhphPerDay', 'NH/PH Per Day', 0, 10000],
    ['hotelCeiling', 'Hotel Ceiling', 0, 50000],
  ];
  for (const [key, label, min, max] of numFields) {
    const val = Number(body[key]);
    if (isNaN(val) || val < min) errors.push(`${label} must be >= ${min}`);
    else if (val > max) errors.push(`${label} must be <= ${max}`);
  }
  if (body.daPercentages) {
    const allowedKeys = ['travel', 'local_travel', 'hq', 'nh', 'leave', 'complementary_rest'];
    for (const key of Object.keys(body.daPercentages)) {
      if (!allowedKeys.includes(key)) errors.push(`Unknown DA% key: ${key}`);
      const val = Number(body.daPercentages[key]);
      if (isNaN(val) || val < 0 || val > 100) errors.push(`DA% for ${key} must be 0-100`);
    }
  }
  return errors;
}

app.get('/api/rate-config', (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM rate_config WHERE id = 1').get();
    let daPercentages = {};
    try { daPercentages = JSON.parse(row.da_percentages || '{}'); } catch (e) { daPercentages = DEFAULTS.daPercentages; }
    res.json({
      fullDailyDARate: row.full_daily_da_rate,
      perKmBikeRate: row.per_km_bike_rate,
      conveyancePerTrip: row.conveyance_per_trip,
      mobileMonthly: row.mobile_monthly,
      birthdayAnnual: row.birthday_annual,
      nhphPerDay: row.nhph_per_day,
      hotelCeiling: row.hotel_ceiling,
      effectiveFrom: row.effective_from,
      daPercentages,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/rate-config', (req, res) => {
  try {
    const errors = validateRateConfig(req.body);
    if (errors.length > 0) return res.status(400).json({ error: 'Validation failed', details: errors });

    const { fullDailyDARate, perKmBikeRate, conveyancePerTrip, mobileMonthly, birthdayAnnual, nhphPerDay, hotelCeiling, effectiveFrom, daPercentages } = req.body;
    const daPctJson = JSON.stringify(daPercentages || DEFAULTS.daPercentages);

    db.prepare(`
      UPDATE rate_config SET
        full_daily_da_rate = COALESCE(?, full_daily_da_rate),
        per_km_bike_rate = COALESCE(?, per_km_bike_rate),
        conveyance_per_trip = COALESCE(?, conveyance_per_trip),
        mobile_monthly = COALESCE(?, mobile_monthly),
        birthday_annual = COALESCE(?, birthday_annual),
        nhph_per_day = COALESCE(?, nhph_per_day),
        hotel_ceiling = COALESCE(?, hotel_ceiling),
        effective_from = COALESCE(?, effective_from),
        da_percentages = ?,
        updated_at = datetime('now')
      WHERE id = 1
    `).run(fullDailyDARate, perKmBikeRate, conveyancePerTrip, mobileMonthly, birthdayAnnual, nhphPerDay, hotelCeiling, effectiveFrom, daPctJson);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Employees ==========
app.get('/api/employees', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM employees ORDER BY full_name').all();
    res.json(rows.map(r => ({
      id: r.id,
      fullName: r.full_name,
      empCode: r.emp_code,
      designation: r.designation,
      placeOfPosting: r.place_of_posting,
      dateOfJoining: r.date_of_joining,
      dateOfBirth: r.date_of_birth,
      mobile: r.mobile,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/employees', (req, res) => {
  try {
    const emp = req.body;
    const id = emp.id || Date.now().toString();
    db.prepare(`
      INSERT OR REPLACE INTO employees (id, full_name, emp_code, designation, place_of_posting, date_of_joining, date_of_birth, mobile)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, emp.fullName, emp.empCode, emp.designation, emp.placeOfPosting, emp.dateOfJoining, emp.dateOfBirth, emp.mobile || '');
    res.json({ id, ...emp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/employees/:id', (req, res) => {
  try {
    const emp = req.body;
    db.prepare(`
      UPDATE employees SET
        full_name = ?, emp_code = ?, designation = ?, place_of_posting = ?,
        date_of_joining = ?, date_of_birth = ?, mobile = ?
      WHERE id = ?
    `).run(emp.fullName, emp.empCode, emp.designation, emp.placeOfPosting, emp.dateOfJoining, emp.dateOfBirth, emp.mobile || '', req.params.id);
    res.json({ id: req.params.id, ...emp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/employees/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM employees WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Movements ==========
app.get('/api/movements', (req, res) => {
  try {
    const { month, employeeId } = req.query;
    let query = 'SELECT * FROM movements';
    const params = [];
    if (month) { query += ' WHERE month = ?'; params.push(month); }
    if (employeeId) { query += (month ? ' AND' : ' WHERE') + ' employee_id = ?'; params.push(employeeId); }
    query += ' ORDER BY date, id';
    const rows = db.prepare(query).all(...params);
    res.json(rows.map(r => ({
      id: r.id,
      employeeId: r.employee_id,
      month: r.month,
      date: r.date,
      dayOfWeek: r.day_of_week,
      travelMode: r.travel_mode,
      movementType: r.movement_type,
      departureTime: r.departure_time,
      returnTime: r.return_time,
      distanceKm: r.distance_km,
      amountSpent: r.amount_spent,
      hotelAmount: r.hotel_amount,
      conveyanceClaimed: !!r.conveyance_claimed,
      useCalculatedHours: !!r.use_calculated_hours,
      hoursOutsideHQ: r.hours_outside_hq,
      holiday: !!r.holiday,
      remarks: r.remarks,
      submittedAt: r.submitted_at,
      status: r.status,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/movements', (req, res) => {
  try {
    const m = req.body;
    const id = m.id || Date.now().toString() + Math.random().toString(36).slice(2, 8);
    db.prepare(`
      INSERT OR REPLACE INTO movements
        (id, employee_id, month, date, day_of_week, travel_mode, movement_type, departure_time, return_time,
         distance_km, amount_spent, hotel_amount, conveyance_claimed, use_calculated_hours,
         hours_outside_hq, holiday, remarks, submitted_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, m.employeeId, m.month, m.date, m.dayOfWeek,
      m.travelMode || 'bus', m.movementType || 'travel', m.departureTime, m.returnTime,
      m.distanceKm || 0, m.amountSpent || 0, m.hotelAmount || 0,
      m.conveyanceClaimed ? 1 : 0, m.useCalculatedHours ? 1 : 0,
      m.hoursOutsideHQ || 0, m.holiday ? 1 : 0,
      m.remarks || 'DUTY', m.submittedAt, m.status || 'draft'
    );
    res.json({ id, ...m });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/movements/:id', (req, res) => {
  try {
    const m = req.body;
    db.prepare(`
      UPDATE movements SET
        employee_id = ?, month = ?, date = ?, day_of_week = ?,
        travel_mode = ?, movement_type = ?, departure_time = ?, return_time = ?,
        distance_km = ?, amount_spent = ?, hotel_amount = ?,
        conveyance_claimed = ?, use_calculated_hours = ?, hours_outside_hq = ?,
        holiday = ?, remarks = ?, submitted_at = ?, status = ?
      WHERE id = ?
    `).run(
      m.employeeId, m.month, m.date, m.dayOfWeek,
      m.travelMode, m.movementType || 'travel', m.departureTime, m.returnTime,
      m.distanceKm, m.amountSpent, m.hotelAmount,
      m.conveyanceClaimed ? 1 : 0, m.useCalculatedHours ? 1 : 0, m.hoursOutsideHQ,
      m.holiday ? 1 : 0, m.remarks, m.submittedAt, m.status,
      req.params.id
    );
    res.json({ id: req.params.id, ...m });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/movements/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM movements WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Monthly Claims ==========
app.get('/api/claims', (req, res) => {
  try {
    const { month } = req.query;
    let query = 'SELECT * FROM monthly_claims';
    if (month) query += ' WHERE month = ?';
    query += ' ORDER BY created_at DESC';
    const params = month ? [month] : [];
    const rows = db.prepare(query).all(...params).map(r => ({
      ...r,
      totals: r.totals ? JSON.parse(r.totals) : null,
    }));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/claims', (req, res) => {
  try {
    const claim = req.body;
    const id = claim.id || Date.now().toString() + Math.random().toString(36).slice(2, 8);
    db.prepare(`
      INSERT OR REPLACE INTO monthly_claims (id, employee_id, month, status, totals, submitted_at, reviewed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, claim.employeeId, claim.month, claim.status,
      claim.totals ? JSON.stringify(claim.totals) : null,
      claim.submittedAt, claim.reviewedAt
    );
    res.json({ id, ...claim });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Seed Data ==========
app.post('/api/seed', (req, res) => {
  try {
    const { employees, movements: movs } = req.body;

    // Clear stale movement data from months not in the new seed
    if (movs && movs.length > 0) {
      const seedMonths = [...new Set(movs.map(m => m.month))];
      const placeholders = seedMonths.map(() => '?').join(',');
      db.prepare(`DELETE FROM movements WHERE month NOT IN (${placeholders})`).run(...seedMonths);
    }

    if (employees && employees.length > 0) {
      const insert = db.prepare(`
        INSERT OR REPLACE INTO employees (id, full_name, emp_code, designation, place_of_posting, date_of_joining, date_of_birth, mobile)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const emp of employees) {
        insert.run(emp.id, emp.fullName, emp.empCode, emp.designation, emp.placeOfPosting, emp.dateOfJoining, emp.dateOfBirth, emp.mobile || '');
      }
    }

    if (movs && movs.length > 0) {
      const insertMov = db.prepare(`
        INSERT OR REPLACE INTO movements (id, employee_id, month, date, day_of_week, travel_mode, movement_type, departure_time, return_time, distance_km, amount_spent, hotel_amount, conveyance_claimed, use_calculated_hours, hours_outside_hq, holiday, remarks, submitted_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const m of movs) {
        insertMov.run(
          m.id, m.employeeId, m.month, m.date, m.dayOfWeek,
          m.travelMode || 'bus', m.movementType || 'travel', m.departureTime, m.returnTime,
          m.distanceKm || 0, m.amountSpent || 0, m.hotelAmount || 0,
          m.conveyanceClaimed ? 1 : 0, m.useCalculatedHours ? 1 : 0,
          m.hoursOutsideHQ || 0, m.holiday ? 1 : 0,
          m.remarks || 'DUTY', m.submittedAt, m.status || 'submitted'
        );
      }
    }

    res.json({ success: true, employeesAdded: employees?.length || 0, movementsAdded: movs?.length || 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== Report Generation ==========

function getEmpMovements(employeeId, month) {
  return db.prepare('SELECT * FROM movements WHERE employee_id = ? AND month = ? ORDER BY date, id').all(employeeId, month);
}

function getEmployee(employeeId) {
  const r = db.prepare('SELECT * FROM employees WHERE id = ?').get(employeeId);
  if (!r) return null;
  return { id: r.id, fullName: r.full_name, empCode: r.emp_code, designation: r.designation, placeOfPosting: r.place_of_posting, dateOfJoining: r.date_of_joining, dateOfBirth: r.date_of_birth, mobile: r.mobile };
}

function getRateConfigFromDB() {
  const row = db.prepare('SELECT * FROM rate_config WHERE id = 1').get();
  return {
    fullDailyDARate: row.full_daily_da_rate,
    perKmBikeRate: row.per_km_bike_rate,
    conveyancePerTrip: row.conveyance_per_trip,
    mobileMonthly: row.mobile_monthly,
    birthdayAnnual: row.birthday_annual,
    nhphPerDay: row.nhph_per_day,
    hotelCeiling: row.hotel_ceiling,
    effectiveFrom: row.effective_from,
  };
}

function calcHoursOutside(departureTime, returnTime) {
  const [dh, dm] = departureTime.split(':').map(Number);
  const [rh, rm] = returnTime.split(':').map(Number);
  const dep = dh * 60 + dm;
  const ret = rh * 60 + rm;
  let diff = ret - dep;
  if (diff < 0) diff += 24 * 60;
  return Math.round((diff / 60) * 100) / 100;
}

function getDABracket(hours, fullDailyRate) {
  if (hours < 3) return { percent: 30, label: '< 3 hours', amount: Math.round(fullDailyRate * 0.30) };
  if (hours <= 12) return { percent: 70, label: '3 - 12 hours', amount: Math.round(fullDailyRate * 0.70) };
  return { percent: 100, label: '> 12 hours', amount: fullDailyRate };
}

// TA/Contingent Bill Report (Att 2 format: 7 columns, paired rows, footer totals)
app.get('/api/reports/ta-contingent', async (req, res) => {
  try {
    const { employeeId, month } = req.query;
    if (!employeeId || !month) return res.status(400).json({ error: 'employeeId and month required' });

    const emp = getEmployee(employeeId);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const movements = getEmpMovements(employeeId, month);
    const rateConfig = getRateConfigFromDB();

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('TA Contingent Bill');

    ws.columns = [
      { width: 6 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 14 }, { width: 12 }
    ];

    // Row 1: Company header (merged A:G in template uses D:I; we adapt to A:G for 7-col layout)
    ws.mergeCells('A1:G1');
    const h1 = ws.getCell('A1');
    h1.value = 'Railtel Corporation of India Ltd. Mahalaxmi Mumbai';
    h1.font = { name: 'Arial', size: 14, bold: true };
    h1.alignment = { horizontal: 'center', vertical: 'center' };

    // Row 2: Title
    ws.mergeCells('F2:G2');
    const h2 = ws.getCell('F2');
    h2.value = 'TA/Contigent Bill';
    h2.font = { name: 'Arial', size: 12, bold: true };
    h2.alignment = { horizontal: 'center', vertical: 'center' };

    // Row 3: Month
    const monthLabel = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    ws.getCell('A3').value = 'MONTH-  ' + monthLabel.toUpperCase();
    ws.getCell('A3').font = { name: 'Arial', size: 10, bold: true };

    // Row 4: Name + HQ
    ws.getCell('A4').value = 'NAME- ' + emp.fullName.toUpperCase();
    ws.getCell('A4').font = { name: 'Arial', size: 10, bold: true };
    ws.getCell('A5').value = 'HQ:- ' + (emp.placeOfPosting || '').toUpperCase();
    ws.getCell('A5').font = { name: 'Arial', size: 10, bold: true };

    // Row 6: Header row (Sr.no, Date, From, To, Distance, Ticket no, Pay)
    const headers = ['Sr.no', 'Date', 'From', 'To', 'Distance', 'Ticket no', 'Pay'];
    const headerRow = ws.addRow(headers);
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 10, bold: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    });
    headerRow.height = 20;

    // Compute pay per movement and group by date for paired rows
    const dayGroups = {};
    for (const m of movements) {
      const hours = m.useCalculated_hours ? calcHoursOutside(m.departure_time, m.return_time) : m.hours_outside_hq;
      const daBracket = getDABracket(hours, rateConfig.fullDailyDARate);
      const ta = Math.round(m.amount_spent || 0);
      const conveyance = m.conveyance_claimed ? rateConfig.conveyancePerTrip : 0;
      const dayPay = daBracket.amount + ta + conveyance;
      const fromStation = m.remarks && m.remarks.includes('FROM:') ? m.remarks.split('FROM:')[1].split(' ')[0] : (emp.placeOfPosting || 'HQ');
      const toStation = m.remarks && m.remarks.includes('TO:') ? m.remarks.split('TO:')[1].split(' ')[0] : 'DUTY';
      const dateFormatted = new Date(m.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      if (!dayGroups[m.date]) dayGroups[m.date] = [];
      dayGroups[m.date].push({ date: dateFormatted, from: fromStation, to: toStation, distance: m.distance_km || 0, ticketNo: m.travel_mode || 'BY CAR', pay: dayPay });
    }

    // Sort dates and emit paired rows (outbound + return per date entry)
    const sortedDates = Object.keys(dayGroups).sort();
    let srNo = 1;
    const allPayRows = [];
    for (const dateKey of sortedDates) {
      const entries = dayGroups[dateKey];
      // Pair entries: entry 0 = outbound, entry 1 = return (if exists)
      const pairs = [];
      for (let i = 0; i < entries.length; i += 2) {
        pairs.push({ out: entries[i], ret: entries[i + 1] || null });
      }
      for (const pair of pairs) {
        // Outbound row
        ws.addRow([srNo, pair.out.date, pair.out.from, pair.out.to, pair.out.distance, pair.out.ticketNo, pair.out.pay]);
        allPayRows.push(pair.out.pay);
        srNo++;
        // Return row (if exists)
        if (pair.ret) {
          ws.addRow([srNo, pair.ret.date, pair.ret.from, pair.ret.to, pair.ret.distance, pair.ret.ticketNo, pair.ret.pay]);
          allPayRows.push(pair.ret.pay);
          srNo++;
        }
      }
    }

    // Style all data rows (rows 7 onwards)
    for (let r = 7; r <= ws.lastRow.number; r++) {
      const row = ws.getRow(r);
      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Arial', size: 10 };
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        cell.alignment = { horizontal: colNum === 1 ? 'center' : (colNum === 7 ? 'right' : 'left'), vertical: 'center' };
      });
    }

    // Total row (footer area)
    const totalStart = ws.lastRow.number + 2;
    ws.mergeCells(`A${totalStart}:B${totalStart}`);
    ws.getCell(`A${totalStart}`).value = 'TOTAL';
    ws.getCell(`A${totalStart}`).font = { name: 'Arial', size: 10, bold: true };
    ws.getCell(`A${totalStart}`).alignment = { horizontal: 'right', vertical: 'center' };

    const grandTotal = allPayRows.reduce((s, p) => s + p, 0);
    ws.mergeCells(`G${totalStart}:G${totalStart}`);
    const totalCell = ws.getCell(`G${totalStart}`);
    totalCell.value = grandTotal;
    totalCell.font = { name: 'Arial', size: 10, bold: true };
    totalCell.alignment = { horizontal: 'right', vertical: 'center' };

    // Style total row
    for (const c of ['A', 'B', 'G']) {
      const cell = ws.getCell(`${c}${totalStart}`);
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    }

    // Certification text
    const certStart = totalStart + 2;
    ws.mergeCells(`A${certStart}:G${certStart}`);
    ws.getCell(`A${certStart}`).value = 'I certify that the TA/DA claimed above is correct and the journeys were performed on Railtel business.';
    ws.getCell(`A${certStart}`).font = { name: 'Arial', size: 10, italic: true };

    ws.views = [{ state: 'frozen', ySplit: 7 }];

    const shouldDownload = req.query.download === 'true';
    const disposition = shouldDownload ? 'attachment' : 'inline';
    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `${disposition}; filename="TA_Contingent_${emp.empCode || employeeId}_${month}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('TA report error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DA Journal Report (Att 3 format: single sheet, 11 columns, interleaved outbound/return)
app.get('/api/reports/da-journal', async (req, res) => {
  try {
    const { employeeId, month } = req.query;
    if (!employeeId || !month) return res.status(400).json({ error: 'employeeId and month required' });

    const emp = getEmployee(employeeId);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const movements = getEmpMovements(employeeId, month);
    const rateConfig = getRateConfigFromDB();

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('DA Journal');

    // 11 columns: Sr.no, DATE, TRAIN NO, Time (Left), Time (Arrived), Station (From), Station (To), KMS, Day/Night %, Rate, Object to Journey
    ws.columns = [
      { width: 6 }, { width: 16 }, { width: 14 }, { width: 10 }, { width: 12 },
      { width: 14 }, { width: 14 }, { width: 18 }, { width: 10 }, { width: 8 }, { width: 24 }
    ];

    const monthLabel = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const empName = emp.fullName.toUpperCase();

    // Row 1: Company header
    ws.mergeCells('A1:K1');
    const h1 = ws.getCell('A1');
    h1.value = 'Railtel Corporation of India Ltd.';
    h1.font = { name: 'Arial', size: 13, bold: true };
    h1.alignment = { horizontal: 'center', vertical: 'center' };

    // Row 2: Title
    ws.mergeCells('A2:K2');
    const h2 = ws.getCell('A2');
    h2.value = 'Traveling Allowance Journal';
    h2.font = { name: 'Arial', size: 12, bold: true };
    h2.alignment = { horizontal: 'center', vertical: 'center' };

    // Row 4: Division/Dist. + HQ
    ws.mergeCells('A4:K4');
    const r4 = ws.getCell('A4');
    r4.value = `Division/Dist. ${emp.placeOfPosting || 'KOTA'}...Headquarter at..${emp.placeOfPosting || 'KOTA'}.`;
    r4.font = { name: 'Arial', size: 10 };
    r4.alignment = { horizontal: 'left', vertical: 'center' };

    // Row 5: Employee + month header
    ws.mergeCells('A5:K5');
    const r5 = ws.getCell('A5');
    r5.value = `Journal of Duties Performed by MR.....${empName} ...for which allowance for. .${monthLabel}. is Claimed`;
    r5.font = { name: 'Arial', size: 10, bold: true };
    r5.alignment = { horizontal: 'left', vertical: 'center' };

    // Row 6: Designation + Pay
    ws.mergeCells('A6:F6');
    const r6a = ws.getCell('A6');
    r6a.value = `DESIGNATION:-..${(emp.designation || 'FIELD ENGINEER').toUpperCase()}`;
    r6a.font = { name: 'Arial', size: 10, bold: true };
    r6a.alignment = { horizontal: 'left', vertical: 'center' };
    ws.mergeCells('G6:K6');
    const r6b = ws.getCell('G6');
    r6b.value = 'Pay:-…....................................';
    r6b.font = { name: 'Arial', size: 10 };
    r6b.alignment = { horizontal: 'left', vertical: 'center' };

    // Row 8: Primary header row
    const hRow1 = ws.addRow(['Sr.no', 'DATE', 'TRAIN NO', 'Time', 'Time', 'Station', 'Station', 'KMS', 'Day/Night', 'Rate', 'Object to Journey']);
    hRow1.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 10, bold: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    });
    hRow1.height = 20;

    // Row 9: Sub-header row
    const hRow2 = ws.addRow(['Sr.no', 'DATE', 'TRAIN NO', 'Left', 'Arrived', 'From', 'To', '', '%', '', 'Object to Journey']);
    hRow2.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 9, bold: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      cell.alignment = { horizontal: 'center', vertical: 'center' };
    });

    // Sort movements by date
    const sortedMovements = [...movements].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    // Pair movements by date: outbound = even index, return = odd index within same date
    const dateGroups = {};
    for (const m of sortedMovements) {
      if (!dateGroups[m.date]) dateGroups[m.date] = [];
      dateGroups[m.date].push(m);
    }

    let srNo = 1;
    const allDataRows = [];
    const sortedDateKeys = Object.keys(dateGroups).sort();
    for (const dateKey of sortedDateKeys) {
      const entries = dateGroups[dateKey];
      // Pair: entry[0] = outbound, entry[1] = return
      for (let i = 0; i < entries.length; i += 2) {
        const outM = entries[i];
        const retM = entries[i + 1] || null;

        const outHours = outM.useCalculated_hours ? calcHoursOutside(outM.departure_time, outM.return_time) : outM.hours_outside_hq;
        const outBracket = getDABracket(outHours, rateConfig.fullDailyDARate);
        const outDate = new Date(outM.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        const outDep = outM.departure_time || '';
        const outRet = outM.return_time || '';

        // Outbound row
        const outRow = ws.addRow([
          srNo, outDate, outM.travel_mode || 'BY CAR', outDep, outRet,
          emp.placeOfPosting || 'KOTA', 'DUTY SITE',
          outM.distance_km || 0, outBracket.percent, outBracket.amount,
          outM.remarks || 'DUTY'
        ]);
        allDataRows.push(outRow);
        srNo++;

        // Return row
        if (retM) {
          const retHours = retM.useCalculated_hours ? calcHoursOutside(retM.departure_time, retM.return_time) : retM.hours_outside_hq;
          const retBracket = getDABracket(retHours, rateConfig.fullDailyDARate);
          const retDate = new Date(retM.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
          const retDep = retM.departure_time || '';
          const retRet = retM.return_time || '';

          const retRow = ws.addRow([
            srNo, retDate, retM.travel_mode || 'BY CAR', retDep, retRet,
            'DUTY SITE', emp.placeOfPosting || 'KOTA',
            retM.distance_km || 0, retBracket.percent, retBracket.amount,
            retM.remarks || 'DUTY'
          ]);
          allDataRows.push(retRow);
          srNo++;
        }
      }
    }

    // Style all data rows
    for (const row of allDataRows) {
      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Arial', size: 10 };
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        cell.alignment = { horizontal: 'center', vertical: 'center' };
      });
    }

    // Totals block (last 3 rows) - merged Sr.no, Date, Train, Time columns
    const lastDataRow = ws.lastRow.number;
    const totalBlockStart = lastDataRow + 1;

    // "TOTAL" label in column F (Station From), merged across F:H
    ws.mergeCells(`F${totalBlockStart}:H${totalBlockStart}`);
    const totLabel = ws.getCell(`F${totalBlockStart}`);
    totLabel.value = 'TOTAL';
    totLabel.font = { name: 'Arial', size: 10, bold: true };
    totLabel.alignment = { horizontal: 'right', vertical: 'center' };

    // Total value in column K (merged K:K for 3 rows, same value repeated)
    const totalRate = allDataRows.reduce((s, row) => s + (Number(row.getCell(10).value) || 0), 0);
    for (let i = 0; i < 3; i++) {
      const tr = totalBlockStart + i;
      ws.mergeCells(`A${tr}:E${tr}`);
      ws.mergeCells(`I${tr}:J${tr}`);
      const kCell = ws.getCell(`K${tr}`);
      kCell.value = totalRate;
      kCell.font = { name: 'Arial', size: 10, bold: true };
      kCell.alignment = { horizontal: 'center', vertical: 'center' };
      for (const c of ['A', 'F', 'I', 'K']) {
        const cell = ws.getCell(`${c}${tr}`);
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      }
    }

    // Certification text
    const certStart = totalBlockStart + 5;
    ws.mergeCells(`A${certStart}:K${certStart}`);
    ws.getCell(`A${certStart}`).value = 'I hereby cerfuly that the above mentioned shri…' + empName + ' was absent on duty from this headquarters station during the paned charged for in this bill';
    ws.getCell(`A${certStart}`).font = { name: 'Arial', size: 10 };

    ws.views = [{ state: 'frozen', ySplit: 9 }];

    const shouldDownload = req.query.download === 'true';
    const disposition = shouldDownload ? 'attachment' : 'inline';
    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `${disposition}; filename="DA_Journal_${emp.empCode || employeeId}_${month}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('DA Journal error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Attendance Report (Att 1 format: daily rows, 5 columns)
app.get('/api/reports/attendance', async (req, res) => {
  try {
    const { employeeId, month } = req.query;
    if (!employeeId || !month) return res.status(400).json({ error: 'employeeId and month required' });

    const emp = getEmployee(employeeId);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const movements = getEmpMovements(employeeId, month);
    const [year, mon] = month.split('-').map(Number);
    const totalDaysInMonth = new Date(year, mon, 0).getDate();

    // Build a lookup: date -> movement (for Station/Location and Work Report)
    const movementMap = {};
    for (const m of movements) {
      if (!movementMap[m.date]) movementMap[m.date] = [];
      movementMap[m.date].push(m);
    }

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Attendance');

    ws.columns = [
      { width: 6 }, { width: 14 }, { width: 14 }, { width: 20 }, { width: 30 }
    ];

    // Row 1: Title (merged A:E)
    ws.mergeCells('A1:E1');
    const h1 = ws.getCell('A1');
    h1.value = 'ATTENDANCE REPORT';
    h1.font = { name: 'Arial', size: 14, bold: true };
    h1.alignment = { horizontal: 'center', vertical: 'center' };

    // Row 3: Month (merged B:D)
    const monthLabel = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    ws.mergeCells('B3:D3');
    const r3 = ws.getCell('B3');
    r3.value = 'Month: ' + monthLabel;
    r3.font = { name: 'Arial', size: 10, bold: true };

    // Row 4: Name (merged B:D)
    ws.mergeCells('B4:D4');
    const r4 = ws.getCell('B4');
    r4.value = 'Name:-' + emp.fullName;
    r4.font = { name: 'Arial', size: 10 };

    // Row 5: HQ (merged B:D)
    ws.mergeCells('B5:D5');
    const r5 = ws.getCell('B5');
    r5.value = 'HQ:-' + (emp.placeOfPosting || '');
    r5.font = { name: 'Arial', size: 10 };

    // Row 7: Headers (Sr.no, DATE, DAY, Station/Location, Work Report/Objective of journey)
    const headers = ['Sr. no.', 'DATE', 'DAY', 'Station/Location', 'Work Report/Objective of journey'];
    const headerRow = ws.addRow(headers);
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 10, bold: true };
      cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    });
    headerRow.height = 20;

    // Rows 8-38: One row per day of month (max 31)
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const dateStr = `${month}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(dateStr + 'T00:00:00');
      const dayName = dayNames[dateObj.getDay()];
      const dateFormatted = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

      const movs = movementMap[dateStr] || [];
      const station = movs.length > 0 ? (movs[0].remarks || '') : '';
      const workReport = movs.length > 0 ? (movs[0].remarks || '') : '';

      const row = ws.addRow([day, dateFormatted, dayName, station, workReport]);
      row.eachCell((cell) => {
        cell.font = { name: 'Arial', size: 10 };
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        cell.alignment = { horizontal: 'center', vertical: 'center' };
      });
    }

    ws.views = [{ state: 'frozen', ySplit: 8 }];

    const shouldDownload = req.query.download === 'true';
    const disposition = shouldDownload ? 'attachment' : 'inline';
    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `${disposition}; filename="Attendance_${emp.empCode || employeeId}_${month}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('Attendance report error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Covering Letter (Word document) — matches reference template format
app.get('/api/reports/covering-letter', async (req, res) => {
  try {
    const { employeeId, month } = req.query;
    if (!employeeId || !month) return res.status(400).json({ error: 'employeeId and month required' });

    const emp = getEmployee(employeeId);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const movements = getEmpMovements(employeeId, month);
    const rateConfig = getRateConfigFromDB();

    // Compute totals from movements
    let totalTA = 0, totalDA = 0, totalConveyance = 0, totalHotel = 0, totalNHPH = 0;
    let tourDays = 0;
    const nhphEntries = [];
    for (const m of movements) {
      const hours = m.useCalculated_hours ? calcHoursOutside(m.departure_time, m.return_time) : m.hours_outside_hq;
      const daBracket = getDABracket(hours, rateConfig.fullDailyDARate);
      const ta = Math.round(m.amount_spent || 0);
      const conveyance = m.conveyance_claimed ? rateConfig.conveyancePerTrip : 0;
      const hotel = m.hotel_amount || 0;
      totalTA += ta;
      totalDA += daBracket.amount;
      totalConveyance += conveyance;
      totalHotel += hotel;
      tourDays++;
      if (m.holiday) {
        const dateObj = new Date(m.date + 'T00:00:00');
        const dateStr = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }).toUpperCase();
        nhphEntries.push(`${rateConfig.nhphPerDay}RS [${dateStr}] ${(m.remarks || 'NH/PH').toUpperCase()}`);
        totalNHPH += rateConfig.nhphPerDay;
      }
    }

    const mobileTotal = (emp.mobile && Number(emp.mobile) > 0) ? Number(emp.mobile) : 0;
    const birthdayTotal = 0;
    const taDaTotal = totalTA + totalDA;
    const grandTotal = taDaTotal + totalConveyance + mobileTotal + totalHotel + birthdayTotal + totalNHPH;

    function numberToWords(num) {
      if (num === 0) return 'Zero';
      if (num < 0) return 'Minus ' + numberToWords(Math.abs(num));
      const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
      const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
      function convertChunk(n) {
        let words = '';
        if (n >= 100) { words += ONES[Math.floor(n / 100)] + ' Hundred '; n %= 100; }
        if (n >= 20) { words += TENS[Math.floor(n / 10)] + ' '; n %= 10; }
        if (n > 0) { words += ONES[n] + ' '; }
        return words;
      }
      let words = '';
      if (num >= 10000000) { words += convertChunk(Math.floor(num / 10000000)) + 'Crore '; num %= 10000000; }
      if (num >= 100000) { words += convertChunk(Math.floor(num / 100000)) + 'Lakh '; num %= 100000; }
      if (num >= 1000) { words += convertChunk(Math.floor(num / 1000)) + 'Thousand '; num %= 1000; }
      if (num > 0) { words += convertChunk(num); }
      return words.trim();
    }

    const monthLabel = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

    const border = { style: BorderStyle.SINGLE, size: 1, color: '999999' };
    const borders = { top: border, bottom: border, left: border, right: border };
    const noBorder = { style: BorderStyle.NONE, size: 0 };
    const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };
    const cellMargins = { top: 60, bottom: 60, left: 100, right: 100 };

    function para(text, opts = {}) {
      const { bold, size, align, spaceBefore, spaceAfter, font, color } = { size: 20, align: AlignmentType.LEFT, font: 'Arial', ...opts };
      return new Paragraph({ alignment: align, spacing: { before: spaceBefore || 0, after: spaceAfter || 0 }, children: [new TextRun({ text, bold: bold || false, size, font, color })] });
    }
    function boldPara(text, opts = {}) { return para(text, { bold: true, ...opts }); }

    // Header with logo
    function buildHeader() {
      const logoPath = path.join(__dirname, 'railtel_logo.jpeg');
      let headerChildren = [];
      if (fs.existsSync(logoPath)) {
        const logoData = fs.readFileSync(logoPath);
        headerChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 100 }, children: [new ImageRun({ type: 'jpeg', data: logoData, transformation: { width: 120, height: 90 }, altText: { title: 'RailTel Logo', description: 'RailTel Corporation of India Ltd logo', name: 'railtel_logo' } })] }));
      }
      headerChildren.push(
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children: [new TextRun({ text: 'रेलटेल', font: 'Arial', size: 28, bold: true, color: '000000' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children: [new TextRun({ text: 'RAILTEL', font: 'Arial', size: 28, bold: true, color: '000000' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children: [new TextRun({ text: 'A Government of India Undertaking', font: 'Arial', size: 18, color: '008CBA' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '008CBA', space: 1 } }, children: [] })
      );
      return new Header({ children: headerChildren });
    }

    function buildFooter() {
      return new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 0 }, border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC', space: 1 } }, children: [new TextRun({ text: `Generated by RailTel TA/DA Management System | Branch: branch-1-report-generation | Page `, font: 'Arial', size: 16, color: '888888' })] })] });
    }

    // Info block
    function buildInfoBlock() {
      const row = (label, value) => {
        const labelCell = new TableCell({ borders: noBorders, width: { size: 2400, type: WidthType.DXA }, margins: cellMargins, children: [boldPara(label, { size: 20 })] });
        const valueCell = new TableCell({ borders: noBorders, width: { size: 6960, type: WidthType.DXA }, margins: cellMargins, children: [para(value, { size: 20 })] });
        return new TableRow({ children: [labelCell, valueCell] });
      };
      return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: [2400, 6960], rows: [
        row('AGENCY NAME :', 'T&M SERVICES CONSULTING PVT LTD'),
        row('EMPLOYEE NAME :', emp.fullName.toUpperCase()),
        row('DESIGNATION:', (emp.designation || '').toUpperCase()),
        row('PLACE OF POSTING:', (emp.placeOfPosting || '').toUpperCase()),
        row('DATE OF JOINING IN RAILTEL :', emp.dateOfJoining || ''),
        row('DATE OF BIRTH :', emp.dateOfBirth || ''),
      ]});
    }

    // Claims statement
    function buildClaimsStatement() {
      return new Paragraph({ spacing: { before: 200, after: 200 }, children: [
        new TextRun({ text: `Claims for reimbursement of TA, DA, Conveyance etc for the month of `, font: 'Arial', size: 21 }),
        new TextRun({ text: monthLabel, font: 'Arial', size: 21, bold: true }),
        new TextRun({ text: ` are attached for release for payment. The claims at a glance are as under :`, font: 'Arial', size: 21 })
      ]});
    }

    // NH/PH note
    function buildNHNote() {
      return new Paragraph({ spacing: { before: 100, after: 200 }, children: [
        new TextRun({ text: `NH/PH is allowed @ Rs. ${rateConfig.nhphPerDay}/- for working on National Holidays and on Public Holidays (PH as circulated by RailTel for the year 2026)`, font: 'Arial', size: 20, italics: true, color: '444444' })
      ]});
    }

    // Certification text
    function buildCertification() {
      return new Paragraph({ spacing: { before: 200, after: 100 }, children: [
        new TextRun({ text: 'It is Certified that TADA claims movement ', font: 'Arial', size: 21 }),
        new TextRun({ text: 'All the above claims are as per ', font: 'Arial', size: 21, bold: true }),
        new TextRun({ text: 'have been verified as per the Mobi app recording. ', font: 'Arial', size: 21 }),
        new TextRun({ text: 'Movement recorded in Mobi app System', font: 'Arial', size: 21, bold: true })
      ]});
    }

    // Summary table — matches reference template format
    function buildSummaryTable() {
      const nhphText = nhphEntries.length > 0 ? nhphEntries.join(' + ') : '-';
      const row = (label, amount) => {
        const labelCell = new TableCell({ borders, width: { size: 5850, type: WidthType.DXA }, margins: cellMargins, children: [para(label, { size: 20 })] });
        const amountCell = new TableCell({ borders, width: { size: 3510, type: WidthType.DXA }, margins: cellMargins, verticalAlign: VerticalAlign.CENTER, children: [para(amount || '-', { size: 20, align: AlignmentType.RIGHT })] });
        return new TableRow({ children: [labelCell, amountCell] });
      };
      const totalRow = (label, amount) => new TableRow({ children: [
        new TableCell({ borders, width: { size: 5850, type: WidthType.DXA }, margins: cellMargins, shading: { fill: 'E8F0F8', type: ShadingType.CLEAR }, children: [boldPara(label, { size: 22 })] }),
        new TableCell({ borders, width: { size: 3510, type: WidthType.DXA }, margins: cellMargins, shading: { fill: 'E8F0F8', type: ShadingType.CLEAR }, verticalAlign: VerticalAlign.CENTER, children: [boldPara(amount, { size: 22, align: AlignmentType.RIGHT })] })
      ]});

      return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: [5850, 3510], rows: [
        row('TA DA', taDaTotal.toLocaleString('en-IN')),
        row('Conveyance (including travelling expenses, road mileage etc.)', totalConveyance.toLocaleString('en-IN')),
        row('Mobile', mobileTotal.toLocaleString('en-IN')),
        row('Hotel', totalHotel.toLocaleString('en-IN')),
        row('Birthday', birthdayTotal.toLocaleString('en-IN')),
        row('NH/PH (indicate the dates)', nhphText),
        totalRow('TOTAL AMOUNT', grandTotal.toLocaleString('en-IN')),
        totalRow('IN WORDS', numberToWords(grandTotal).toUpperCase() + ' RUPEES ONLY'),
      ]});
    }

    // Signature block — 4 columns matching reference template
    function buildSignatureBlock() {
      const emptyCell = () => new TableCell({ borders: noBorders, width: { size: 2340, type: WidthType.DXA }, margins: { top: 100, bottom: 20, left: 100, right: 100 }, children: [] });
      const labelCell = (text) => new TableCell({ borders: noBorders, width: { size: 2340, type: WidthType.DXA }, margins: { top: 100, bottom: 20, left: 100, right: 100 }, children: [para(text, { size: 20, bold: true })] });
      const sigCell = () => new TableCell({ borders: noBorders, width: { size: 2340, type: WidthType.DXA }, margins: { top: 100, bottom: 20, left: 100, right: 100 }, children: [new Paragraph({ spacing: { before: 0, after: 0 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000', space: 1 } }, children: [] })] });

      return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 2340, 2340, 2340], rows: [
        [labelCell('Checked and verified'), labelCell('Outsource'), labelCell("Employee's"), labelCell('Controlling officer')].map(c => new TableRow({ children: [c] }))[0],
        [labelCell(''), labelCell(''), labelCell('Name'), labelCell('Signature & Date')].map(c => new TableRow({ children: [c] }))[0],
        new TableRow({ children: [sigCell(), sigCell(), sigCell(), sigCell()] }),
        [emptyCell(), emptyCell(), labelCell('sign & Date'), emptyCell()].map(c => new TableRow({ children: [c] }))[0],
      ]});
    }

    // Build document matching reference template
    const doc = new Document({
      styles: { default: { document: { run: { font: 'Arial', size: 21 } } } },
      sections: [{
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1200, right: 1440, bottom: 1440, left: 1440 } } },
        headers: { default: buildHeader() },
        footers: { default: buildFooter() },
        children: [
          new Paragraph({ spacing: { before: 200, after: 100 }, children: [] }),
          buildInfoBlock(),
          new Paragraph({ spacing: { before: 100, after: 100 }, children: [] }),
          buildClaimsStatement(),
          new Paragraph({ spacing: { before: 100, after: 100 }, children: [] }),
          buildNHNote(),
          new Paragraph({ spacing: { before: 100, after: 100 }, children: [] }),
          buildCertification(),
          new Paragraph({ spacing: { before: 200, after: 100 }, children: [] }),
          buildSummaryTable(),
          new Paragraph({ spacing: { before: 300, after: 200 }, children: [] }),
          buildSignatureBlock(),
          new Paragraph({ spacing: { before: 200, after: 0 }, children: [] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 200, after: 0 }, children: [new TextRun({ text: emp.fullName.toUpperCase(), font: 'Arial', size: 21, bold: true })] }),
        ]
      }]
    });

    const shouldDownload = req.query.download === 'true';
    const disposition = shouldDownload ? 'attachment' : 'inline';
    const buffer = await Packer.toBuffer(doc);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `${disposition}; filename="Covering_Letter_${emp.empCode || employeeId}_${month}.docx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('Covering letter error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ========== Preferences ==========
app.get('/api/preferences', (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM preferences').all();
    const prefs = {};
    rows.forEach(r => { prefs[r.key] = r.value; });
    res.json(prefs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/preferences', (req, res) => {
  try {
    const { key, value } = req.body;
    db.prepare(`
      INSERT OR REPLACE INTO preferences (key, value, updated_at) VALUES (?, ?, datetime('now'))
    `).run(key, value);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Receive frontend crash reports and persist them to the crash log
app.post('/api/frontend-crash-report', (req, res) => {
  const report = req.body;
  logToFile('FRONTEND_CRASH', report.message || 'Frontend crash', {
    stack: report.stack,
    componentStack: report.componentStack,
    url: report.url,
    tag: report.tag,
    timestamp: report.timestamp,
  });
  console.error('[Frontend Crash Report]', report);
  res.json({ received: true });
});

// SPA fallback
app.use((req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).json({ error: 'Frontend not built. Run npm run build first.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TADA server running on http://localhost:${PORT}`);
});
