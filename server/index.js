import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db } from './db.js';
import ExcelJS from 'exceljs';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
         Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
         ShadingType, PageNumber, PageBreak } from 'docx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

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

// Covering Letter (Word document)
app.get('/api/reports/covering-letter', async (req, res) => {
  try {
    const { employeeId, month } = req.query;
    if (!employeeId || !month) return res.status(400).json({ error: 'employeeId and month required' });

    const emp = getEmployee(employeeId);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const movements = getEmpMovements(employeeId, month);
    const rateConfig = getRateConfigFromDB();

    // Compute totals
    let totalTA = 0, totalDA = 0, totalConveyance = 0, totalMobile = 0, totalHotel = 0, totalBirthday = 0, totalNHPH = 0;
    let tourDays = 0;
    for (const m of movements) {
      const hours = m.useCalculated_hours ? calcHoursOutside(m.departure_time, m.return_time) : m.hours_outside_hq;
      const daBracket = getDABracket(hours, rateConfig.fullDailyDARate);
      const ta = Math.round(m.amount_spent || 0);
      const conveyance = m.conveyance_claimed ? rateConfig.conveyancePerTrip : 0;
      totalTA += ta;
      totalDA += daBracket.amount;
      totalConveyance += conveyance;
      tourDays++;
    }

    const grandTotal = totalTA + totalDA + totalConveyance + totalMobile + totalHotel + totalBirthday + totalNHPH;
    const monthLabel = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

    const border = { style: BorderStyle.SINGLE, size: 1, color: '999999' };
    const borders = { top: border, bottom: border, left: border, right: border };
    const noBorder = { style: BorderStyle.NONE, size: 0 };
    const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };

    function cell(text, opts = {}) {
      const { bold, align, width, shading } = opts;
      const cellOpts = {
        borders,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ alignment: align || AlignmentType.LEFT, children: [new TextRun({ text: String(text), font: 'Arial', size: 20, bold: !!bold })] })],
      };
      if (width) cellOpts.width = { size: width, type: WidthType.DXA };
      if (shading) cellOpts.shading = { fill: shading, type: ShadingType.CLEAR };
      return new TableCell(cellOpts);
    }

    const doc = new Document({
      styles: {
        default: { document: { run: { font: 'Arial', size: 22 } } },
      },
      sections: [{
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
          }
        },
        headers: {
          default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Railtel Corporation of India Ltd.', font: 'Arial', size: 24, bold: true })] })] })
        },
        footers: {
          default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Arial', size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 18 })] })] })
        },
        children: [
          // Date and subject
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Date: ' + today, font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 200 }, children: [new TextRun({ text: 'To,', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: 'The General Manager (HR)', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: 'Railtel Corporation of India Ltd.', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 200 }, children: [new TextRun({ text: 'Mahalaxmi, Mumbai - 400016', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 200 }, children: [new TextRun({ text: 'Sub: Submission of TA/DA Bill for the month of ' + monthLabel + '.', font: 'Arial', size: 22, bold: true })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 200 }, children: [new TextRun({ text: 'Dear Sir/Madam,', font: 'Arial', size: 22 })] }),

          // Body
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 120 }, children: [new TextRun({ text: 'I, ' + emp.fullName + ', ' + (emp.designation || 'Employee') + ' (Emp Code: ' + (emp.empCode || '-') + ') posted at ' + (emp.placeOfPosting || '-') + ', hereby submit my TA/DA bill for the month of ' + monthLabel + '.', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 120 }, children: [new TextRun({ text: 'The details of the bill are as follows:', font: 'Arial', size: 22 })] }),

          // Summary table
          new Table({
            width: { size: 9026, type: WidthType.DXA },
            columnWidths: [4000, 5026],
            rows: [
              new TableRow({ children: [
                new TableCell({ borders, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: 4000, type: WidthType.DXA }, shading: { fill: 'D5E8F0', type: ShadingType.CLEAR }, children: [new Paragraph({ children: [new TextRun({ text: 'Particulars', font: 'Arial', size: 20, bold: true })] })] }),
                new TableCell({ borders, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: 5026, type: WidthType.DXA }, shading: { fill: 'D5E8F0', type: ShadingType.CLEAR }, children: [new Paragraph({ children: [new TextRun({ text: 'Amount (Rs.)', font: 'Arial', size: 20, bold: true })] })] }),
              ] }),
              ...([
                ['Total TA Amount', totalTA],
                ['Total DA Amount', totalDA],
                ['Total Conveyance', totalConveyance],
                ['Total Mobile', totalMobile],
                ['Total Hotel', totalHotel],
                ['Total Birthday', totalBirthday],
                ['Total NH/PH', totalNHPH],
                ['Grand Total', grandTotal],
              ]).map(([label, val]) => new TableRow({ children: [
                new TableCell({ borders, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: 4000, type: WidthType.DXA }, children: [new Paragraph({ children: [new TextRun({ text: label, font: 'Arial', size: 20 })] })] }),
                new TableCell({ borders, margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: 5026, type: WidthType.DXA }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Rs. ' + val.toLocaleString('en-IN'), font: 'Arial', size: 20 })] })] }),
              ] })),
            ]
          }),

          new Paragraph({ spacing: { after: 120 }, children: [] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 120 }, children: [new TextRun({ text: 'Number of tour days: ' + tourDays, font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 120 }, children: [new TextRun({ text: 'I certify that the above TA/DA claim is correct and the journeys were performed on Railtel business. No other remuneration has been claimed for the same.', font: 'Arial', size: 22 })] }),
          new Paragraph({ spacing: { after: 300 }, children: [] }),

          // Signature block
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: 'Yours faithfully,', font: 'Arial', size: 22 })] }),
          new Paragraph({ spacing: { after: 300 }, children: [] }),
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: emp.fullName, font: 'Arial', size: 22, bold: true })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: emp.designation || '', font: 'Arial', size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: 'Emp Code: ' + (emp.empCode || '-'), font: 'Arial', size: 22 })] }),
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
