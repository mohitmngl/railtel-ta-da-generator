import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(import.meta.dirname, '..', 'data', 'tada.db');

const dataDir = path.join(import.meta.dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    emp_code TEXT,
    designation TEXT,
    place_of_posting TEXT,
    date_of_joining TEXT,
    date_of_birth TEXT,
    mobile TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS movements (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    month TEXT NOT NULL,
    date TEXT NOT NULL,
    day_of_week INTEGER,
    travel_mode TEXT DEFAULT 'bus',
    movement_type TEXT DEFAULT 'travel',
    departure_time TEXT DEFAULT '09:00',
    return_time TEXT DEFAULT '18:00',
    distance_km REAL DEFAULT 0,
    amount_spent REAL DEFAULT 0,
    hotel_amount REAL DEFAULT 0,
    conveyance_claimed INTEGER DEFAULT 0,
    use_calculated_hours INTEGER DEFAULT 1,
    hours_outside_hq REAL DEFAULT 9,
    holiday INTEGER DEFAULT 0,
    remarks TEXT DEFAULT 'DUTY',
    submitted_at TEXT,
    status TEXT DEFAULT 'draft',
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS rate_config (
    id INTEGER PRIMARY KEY DEFAULT 1,
    full_daily_da_rate REAL DEFAULT 265,
    per_km_bike_rate REAL DEFAULT 5,
    conveyance_per_trip REAL DEFAULT 50,
    mobile_monthly REAL DEFAULT 349,
    birthday_annual REAL DEFAULT 0,
    nhph_per_day REAL DEFAULT 265,
    hotel_ceiling REAL DEFAULT 2000,
    effective_from TEXT DEFAULT '2026-04-01',
    da_percentages TEXT DEFAULT '{"travel":100,"local_travel":100,"hq":0,"nh":70,"leave":0,"complementary_rest":0}',
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS monthly_claims (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    month TEXT NOT NULL,
    status TEXT DEFAULT 'draft',
    totals TEXT,
    submitted_at TEXT,
    reviewed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS preferences (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_movements_emp_month ON movements(employee_id, month);
  CREATE INDEX IF NOT EXISTS idx_claims_month ON monthly_claims(month);
`);

// Migration: add movement_type column if it doesn't exist (for existing DBs)
try {
  const cols = db.prepare("PRAGMA table_info(movements)").all();
  const hasType = cols.some(c => c.name === 'movement_type');
  if (!hasType) {
    db.exec("ALTER TABLE movements ADD COLUMN movement_type TEXT DEFAULT 'travel'");
  }
} catch (e) {
  console.log('Migration check:', e.message);
}

// Migration: add da_percentages column if it doesn't exist
try {
  const rcCols = db.prepare("PRAGMA table_info(rate_config)").all();
  const hasDP = rcCols.some(c => c.name === 'da_percentages');
  if (!hasDP) {
    db.exec("ALTER TABLE rate_config ADD COLUMN da_percentages TEXT DEFAULT '{\"travel\":100,\"local_travel\":100,\"hq\":0,\"nh\":70,\"leave\":0,\"complementary_rest\":0}'");
  }
} catch (e) {
  console.log('Migration da_percentages:', e.message);
}

const rateRow = db.prepare('SELECT * FROM rate_config WHERE id = 1').get();
if (!rateRow) {
  db.prepare(`
    INSERT INTO rate_config (id, full_daily_da_rate, per_km_bike_rate, conveyance_per_trip, mobile_monthly, birthday_annual, nhph_per_day, hotel_ceiling, effective_from, da_percentages)
    VALUES (1, 265, 5, 50, 349, 0, 265, 2000, '2026-04-01', '{"travel":100,"local_travel":100,"hq":0,"nh":70,"leave":0,"complementary_rest":0}')
  `).run();
}

export { db };
