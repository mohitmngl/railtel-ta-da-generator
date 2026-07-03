import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, '..', 'data', 'tada.db'));

const employees = [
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

const stations = ['KOTA', 'INDERGARH', 'INDERGARH-GKB', 'KAPREN', 'GHAT KA VARANA', 'SWAIMADHOPUR', 'GURLA', 'SRINAGAR', 'RAVTA ROAD', 'DHARNAODA', 'RANTHAMBHORE', 'JAIPUR', 'AJMER', 'UDAIPUR', 'JODHPUR'];
const workPurposes = ['VSS WORK', 'VSS HANDOVER WITH SSE/TELE/CTO', 'FIBCOM ONE WAY FAILURE', 'BATTERY BANK-CLUSTER WORK', 'T1 POWER SUPPLY FAILURE', 'CAMERA FAILURE', 'MATERIAL MEASUREMENT VSS', 'T2 RING DOWN IDG-LKE FAILURE', 'T3 UPS BATTERY REPLACEMENT', 'DGM SIR VISIT - INSPECTION', 'POWER FEEDER MAINTENANCE', 'SIGNAL REPEATER WORK'];

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pad(n) { return String(n).padStart(2, '0'); }

const insertEmp = db.prepare(`
  INSERT OR REPLACE INTO employees (id, full_name, emp_code, designation, place_of_posting, date_of_joining, date_of_birth, mobile)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const emp of employees) {
  insertEmp.run(emp.id, emp.fullName, emp.empCode, emp.designation, emp.placeOfPosting, emp.dateOfJoining, emp.dateOfBirth, emp.mobile);
}
console.log(`Inserted ${employees.length} employees`);

// Generate movements for June 2026 (previous month) and July 2026 (current month)
const months = [
  { label: '2026-06', days: 30 },
  { label: '2026-07', days: 31 },
];

// Movement type distribution per employee per month:
// ~3-5 entries, mixing all 6 types realistically
const movementTypeDistribution = [
  { type: 'travel', weight: 4, travelModes: ['BY CAR', 'BIKE', 'TRAIN'], distanceRange: [20, 300], amountRange: [200, 1200], needTimes: true },
  { type: 'local travel', weight: 2, travelModes: ['LOCAL CONV,', 'BIKE', 'BUS'], distanceRange: [3, 25], amountRange: [50, 250], needTimes: true },
  { type: 'hq', weight: 2, travelModes: ['BY CAR'], distanceRange: [0, 0], amountRange: [0, 0], needTimes: true },
  { type: 'nh', weight: 1, travelModes: ['BY CAR'], distanceRange: [0, 0], amountRange: [0, 0], needTimes: false },
  { type: 'leave', weight: 1, travelModes: ['BY CAR'], distanceRange: [0, 0], amountRange: [0, 0], needTimes: false },
  { type: 'complementary_rest', weight: 1, travelModes: ['BY CAR'], distanceRange: [0, 0], amountRange: [0, 0], needTimes: false },
];

function pickMovementType() {
  const totalWeight = movementTypeDistribution.reduce((s, m) => s + m.weight, 0);
  let r = Math.random() * totalWeight;
  for (const mt of movementTypeDistribution) {
    r -= mt.weight;
    if (r <= 0) return mt;
  }
  return movementTypeDistribution[0];
}

function generateMovementsForMonth(monthLabel, daysInMonth) {
  const movements = [];
  const usedDates = new Set();

  for (const emp of employees) {
    const numMovements = randInt(3, 5);
    const empUsedDates = new Set();

    for (let i = 0; i < numMovements; i++) {
      let day;
      let attempts = 0;
      do {
        day = randInt(1, daysInMonth);
        attempts++;
      } while (empUsedDates.has(day) && attempts < 20);
      empUsedDates.add(day);

      const dateStr = `${monthLabel}-${pad(day)}`;
      const dow = new Date(dateStr + 'T00:00:00').getDay();
      const mtConfig = pickMovementType();
      const mType = mtConfig.type;
      const mode = rand(mtConfig.travelModes);

      let depTime = '09:00', retTime = '18:00', hoursOutsideHQ = 9;
      let fromStation = emp.placeOfPosting, toStation = emp.placeOfPosting;
      let dist = 0, amount = 0, conveyanceClaimed = 0, holidayFlag = 0;
      let remarks = '';

      if (mType === 'travel') {
        depTime = `${pad(randInt(5, 9))}:${pad(randInt(0, 59))}`;
        retTime = `${pad(randInt(15, 22))}:${pad(randInt(0, 59))}`;
        hoursOutsideHQ = randInt(6, 14);
        fromStation = rand(stations);
        do { toStation = rand(stations); } while (toStation === fromStation);
        dist = randInt(mtConfig.distanceRange[0], mtConfig.distanceRange[1]);
        amount = randInt(mtConfig.amountRange[0], mtConfig.amountRange[1]);
        conveyanceClaimed = Math.random() > 0.3 ? 1 : 0;
        remarks = `DUTY TRAVEL: ${fromStation} TO ${toStation} - ${rand(workPurposes)}`;
      } else if (mType === 'local travel') {
        depTime = `${pad(randInt(7, 10))}:${pad(randInt(0, 59))}`;
        retTime = `${pad(randInt(14, 19))}:${pad(randInt(0, 59))}`;
        hoursOutsideHQ = randInt(3, 8);
        fromStation = emp.placeOfPosting;
        toStation = rand(stations.filter(s => s !== emp.placeOfPosting)) || emp.placeOfPosting;
        dist = randInt(mtConfig.distanceRange[0], mtConfig.distanceRange[1]);
        amount = randInt(mtConfig.amountRange[0], mtConfig.amountRange[1]);
        conveyanceClaimed = Math.random() > 0.4 ? 1 : 0;
        remarks = `LOCAL DUTY: ${fromStation} TO ${toStation} - ${rand(workPurposes)}`;
      } else if (mType === 'hq') {
        depTime = `${pad(randInt(8, 10))}:${pad(randInt(0, 59))}`;
        retTime = `${pad(randInt(16, 19))}:${pad(randInt(0, 59))}`;
        hoursOutsideHQ = randInt(6, 9);
        fromStation = emp.placeOfPosting;
        toStation = emp.placeOfPosting;
        remarks = `HQ WORK AT ${emp.placeOfPosting} - ${rand(workPurposes)}`;
      } else if (mType === 'nh') {
        holidayFlag = 1;
        remarks = 'NATIONAL HOLIDAY';
      } else if (mType === 'leave') {
        holidayFlag = 1;
        remarks = 'LEAVE - CASUAL LEAVE';
      } else if (mType === 'complementary_rest') {
        remarks = 'COMPLEMENTARY REST AFTER TRAVEL';
      }

      movements.push({
        id: `mov-${emp.id}-${monthLabel}-${day}-${i}`,
        employeeId: emp.id,
        month: monthLabel,
        date: dateStr,
        dayOfWeek: dow,
        travelMode: mode,
        movementType: mType,
        departureTime: depTime,
        returnTime: retTime,
        distanceKm: dist,
        amountSpent: amount,
        hotelAmount: 0,
        conveyanceClaimed,
        useCalculatedHours: 1,
        hoursOutsideHQ: hoursOutsideHQ,
        holiday: holidayFlag,
        remarks,
        submittedAt: new Date().toISOString(),
        status: 'submitted',
      });
    }
  }
  return movements;
}

const insertMov = db.prepare(`
  INSERT OR REPLACE INTO movements
    (id, employee_id, month, date, day_of_week, travel_mode, movement_type, departure_time, return_time,
     distance_km, amount_spent, hotel_amount, conveyance_claimed, use_calculated_hours,
     hours_outside_hq, holiday, remarks, submitted_at, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

let totalMovements = 0;
// Clear stale data from previous months
db.prepare('DELETE FROM movements WHERE month NOT IN (?, ?)').run('2026-06', '2026-07');
for (const m of months) {
  // Clear existing movements for this month before inserting
  db.prepare('DELETE FROM movements WHERE month = ?').run(m.label);
  const movs = generateMovementsForMonth(m.label, m.days);
  for (const mov of movs) {
    insertMov.run(
      mov.id, mov.employeeId, mov.month, mov.date, mov.dayOfWeek,
      mov.travelMode, mov.movementType, mov.departureTime, mov.returnTime,
      mov.distanceKm, mov.amountSpent, mov.hotelAmount,
      mov.conveyanceClaimed ? 1 : 0, mov.useCalculatedHours ? 1 : 0,
      mov.hoursOutsideHQ || 0, mov.holiday ? 1 : 0,
      mov.remarks, mov.submittedAt, mov.status
    );
  }
  console.log(`Inserted ${movs.length} movements for ${m.label}`);
  totalMovements += movs.length;
}

console.log(`\nSeed complete!`);
console.log(`Total employees: ${employees.length}`);
console.log(`Total movements: ${totalMovements}`);

// Print type breakdown
const typeBreakdown = db.prepare('SELECT movement_type, COUNT(*) as cnt FROM movements GROUP BY movement_type ORDER BY cnt DESC').all();
console.log('Movement type breakdown:', JSON.stringify(typeBreakdown, null, 2));

db.close();
