# Premium Enterprise TA/DA System - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the existing RailTel TA/DA system into a premium, modern enterprise application with day-level daily entries, RailTel branding, and redesigned reports.

**Architecture:** Expand the existing day-level movements table to support explicit daily status types (Out of Station, HQ, Posting Location, NH, CR, Leave, Sunday Rest), redesign the UI with a modern design system using Tailwind CSS + shadcn/ui components, add RailTel branding (logo, colors, letterhead), and rebuild all reports with preview-first UX.

**Tech Stack:** React 19 + Vite 8 (existing), Tailwind CSS v4, shadcn/ui, Lucide icons, XLSX + Mammoth (existing), Express 5 + better-sqlite3 (existing)

---

## File Structure Map

```
railtel-tada/
├── server/
│   ├── db.js                    # MODIFY: Add daily_status enum support, new columns
│   ├── index.js                 # MODIFY: New endpoints, report redesign
│   └── seed.js                  # MODIFY: Seed daily status data
├── src/
│   ├── App.jsx                  # MODIFY: Update navigation, routing
│   ├── App.css                  # REPLACE: Tailwind-based styling
│   ├── index.css                # MODIFY: Tailwind directives + CSS variables
│   ├── main.jsx                 # MODIFY: Font imports, Tailwind setup
│   ├── components/
│   │   ├── ui/                  # NEW: shadcn/ui components
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── badge.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── toast.jsx
│   │   │   ├── calendar.jsx
│   │   │   ├── tabs.jsx
│   │   │   └── ...
│   │   ├── layout/
│   │   │   ├── sidebar.jsx      # NEW: Modern sidebar with RailTel branding
│   │   │   ├── topbar.jsx       # NEW: Top navigation bar
│   │   │   └── layout.jsx       # NEW: Layout wrapper
│   │   ├── daily-entry/
│   │   │   ├── DailyCalendar.jsx    # NEW: Calendar view for month
│   │   │   ├── DayCell.jsx          # NEW: Individual day cell component
│   │   │   ├── DayEntryModal.jsx    # NEW: Modal for entering daily status
│   │   │   └── StatusBadge.jsx      # NEW: Color-coded status badges
│   │   ├── dashboard/
│   │   │   ├── KPICard.jsx      # NEW: Stat card component
│   │   │   ├── DashboardStats.jsx # NEW: Stats calculations
│   │   │   └── ActivityChart.jsx  # NEW: Simple bar/line chart
│   │   └── reports/
│   │       ├── ReportPreview.jsx    # NEW: Unified preview component
│   │       ├── ReportCard.jsx       # MODIFY: Replace with preview-first design
│   │       └── Letterhead.jsx       # NEW: RailTel branded letterhead
│   ├── screens/
│   │   ├── Dashboard.jsx        # MODIFY: Complete redesign
│   │   ├── Employees.jsx        # MODIFY: Modern table + form
│   │   ├── MovementEntry.jsx    # REPLACE: New daily entry system
│   │   ├── RateConfig.jsx       # MODIFY: Modern card layout
│   │   └── Reports.jsx          # MODIFY: Preview-first, no bulk download tabs
│   ├── utils/
│   │   ├── api.js               # MODIFY: Add new endpoints
│   │   ├── exportExcel.js       # MODIFY: Update for new data model
│   │   ├── exportWord.js        # MODIFY: Update with RailTel branding
│   │   └── numberToWords.js     # KEEP: No changes needed
│   └── data/
│       ├── storage.js           # MODIFY: Update for new data structures
│       └── rateEngine.js        # MODIFY: Add status-based calculations
├── public/
│   ├── railtel-logo.svg         # NEW: Official RailTel logo
│   └── favicon.svg              # MODIFY: RailTel-branded favicon
├── tailwind.config.js           # NEW: Tailwind configuration
├── postcss.config.js            # NEW: PostCSS for Tailwind
├── package.json                 # MODIFY: Add new dependencies
└── vite.config.js               # MODIFY: Add Tailwind plugin
```

---

## Phase 1: Foundation & Design System (Week 1)

### Task 1: Setup Tailwind CSS v4 + shadcn/ui

**Files:**
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Modify: `package.json` (add dependencies)
- Modify: `vite.config.js` (add Tailwind plugin)
- Modify: `src/index.css` (add Tailwind directives)
- Modify: `src/main.jsx` (import fonts)

- [ ] **Step 1: Install dependencies**

Run: `npm install -D tailwindcss @tailwindcss/vite tailwind-merge clsx class-variance-authority`
Run: `npm install @radix-ui/react-dialog @radix-ui/react-tabs @radix-ui/react-toast @radix-ui/react-select @radix-ui/react-calendar lucide-react`
Run: `npm install -D @types/node`
Run: `npm install framer-motion`
Expected: All packages installed successfully

- [ ] **Step 2: Create tailwind.config.js**

Create file with RailTel brand colors, custom fonts, spacing scale, and component variants.

- [ ] **Step 3: Create postcss.config.js**

Standard PostCSS config for Tailwind v4.

- [ ] **Step 4: Update vite.config.js**

Add Tailwind plugin to Vite config.

- [ ] **Step 5: Update src/index.css**

Replace existing CSS with Tailwind v4 imports and CSS custom properties for theming.

- [ ] **Step 6: Update src/main.jsx**

Add Google Fonts (Inter, Plus Jakarta Sans) and font import.

- [ ] **Step 7: Create UI component primitives**

Create `src/components/ui/button.jsx`, `card.jsx`, `badge.jsx`, `dialog.jsx`, `tabs.jsx`, `toast.jsx` using shadcn/ui patterns with CVA for variants.

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "feat: setup Tailwind CSS v4 + shadcn/ui design system"
```

---

### Task 2: Create Layout Components

**Files:**
- Create: `src/components/layout/sidebar.jsx`
- Create: `src/components/layout/topbar.jsx`
- Create: `src/components/layout/layout.jsx`
- Modify: `src/App.jsx` (use new layout)

- [ ] **Step 1: Create sidebar.jsx**

Build modern sidebar with:
- RailTel logo (SVG) at top
- Dark background (slate-900)
- Navigation items with icons (lucide-react)
- Active state indicator (left border accent)
- Collapsed/expanded states (responsive)
- User profile section at bottom

```jsx
// Key structure:
<aside className="fixed left-0 top-0 h-screen w-64 bg-slate-900 text-white flex flex-col z-50">
  <div className="p-4 border-b border-slate-800">
    <img src="/railtel-logo.svg" alt="RailTel" className="h-10" />
  </div>
  <nav className="flex-1 p-3 space-y-1">
    {navItems.map(item => (
      <Link key={item.id} href={item.href}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
          active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/50'
        }`}>
        <item.icon className="w-5 h-5" />
        <span className="font-medium">{item.label}</span>
      </Link>
    ))}
  </nav>
  <div className="p-4 border-t border-slate-800">
    <UserProfile />
  </div>
</aside>
```

- [ ] **Step 2: Create topbar.jsx**

Build top navigation bar with:
- Page title and breadcrumbs
- Search input (decorative for now)
- Notification bell icon
- User avatar + dropdown

- [ ] **Step 3: Create layout.jsx**

Wrap app content with sidebar + topbar + main content area. Handle responsive mobile behavior (bottom nav).

- [ ] **Step 4: Update App.jsx**

Replace existing sidebar/nav with new Layout component. Update routing to use state-based navigation with new screen components.

- [ ] **Step 5: Update App.css**

Remove old sidebar styles. Add minimal utility classes only (Tailwind handles most).

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add modern layout with sidebar + topbar"
```

---

### Task 3: Add RailTel Branding Assets

**Files:**
- Create: `public/railtel-logo.svg`
- Modify: `public/favicon.svg`
- Modify: `src/components/layout/sidebar.jsx` (use logo)

- [ ] **Step 1: Research and create RailTel logo SVG**

Based on research, RailTel's logo features:
- RailTel wordmark in blue
- Stylized railway/telecom motif
- Official colors: Primary Blue #0057B7

Create a simplified but recognizable SVG logo. If exact logo unavailable, create a professional wordmark with RailTel brand colors.

- [ ] **Step 2: Update favicon**

Create RailTel-branded favicon (blue background, white "R" or rail icon).

- [ ] **Step 3: Update sidebar to use logo**

Import and display logo in sidebar header.

- [ ] **Step 4: Commit**

```bash
git add public/railtel-logo.svg public/favicon.svg src/components/layout/sidebar.jsx
git commit -m "feat: add RailTel branding assets and logo"
```

---

## Phase 2: Data Model Expansion (Week 1-2)

### Task 4: Database Schema Migration

**Files:**
- Modify: `server/db.js` (add new columns, migration logic)
- Modify: `server/index.js` (update endpoints if needed)

- [ ] **Step 1: Add daily status type to movements table**

Add `daily_status` column to movements table with values:
- `out_of_station` - Employee is on tour/duty away from HQ
- `headquarters` - Working at headquarters
- `posting_location` - At regular posting station
- `nh` - No Host (accommodation not provided)
- `cr` - Complementary Rest
- `leave` - Regular leave
- `complementary_leave` - Complementary Leave
- `sunday_rest` - Sunday Rest

Migration logic in db.js:
```javascript
const addDailyStatus = db.prepare(`
  ALTER TABLE movements ADD COLUMN daily_status TEXT DEFAULT 'out_of_station'
`);
// Run only if column doesn't exist (try/catch)
```

- [ ] **Step 2: Add status display fields**

Add helper columns for UI display:
- `status_color` - Computed: blue for out_of_station, green for headquarters, etc.
- `status_label` - Human-readable label

Actually, these should be computed in code, not stored. Skip this.

- [ ] **Step 3: Add day-level attendance tracking**

Ensure each day has exactly one entry per employee per month. Add unique constraint:
```javascript
const addUniqueConstraint = db.prepare(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_movements_emp_date
  ON movements(employee_id, date)
`);
```

- [ ] **Step 4: Update db.js with migration**

Add migration function that runs on server start:
```javascript
function migrate(db) {
  const migrations = [
    { name: 'add_daily_status', sql: `ALTER TABLE movements ADD COLUMN daily_status TEXT DEFAULT 'out_of_station'` },
    { name: 'add_unique_date_constraint', sql: `CREATE UNIQUE INDEX IF NOT EXISTS idx_movements_emp_date ON movements(employee_id, date)` },
  ];

  for (const migration of migrations) {
    try {
      db.exec(migration.sql);
      console.log(`Migration: ${migration.name} applied`);
    } catch (err) {
      if (!err.message.includes('duplicate column') && !err.message.includes('already exists')) {
        console.error(`Migration ${migration.name} failed:`, err.message);
      }
    }
  }
}
```

- [ ] **Step 5: Test migration**

Run `node server/index.js` and check that existing DB is migrated without errors.

- [ ] **Step 6: Commit**

```bash
git add server/db.js
git commit -m "feat: add daily_status column and unique constraint to movements"
```

---

### Task 5: Backend API for Daily Status Management

**Files:**
- Modify: `server/index.js` (add new endpoints)
- Modify: `src/utils/api.js` (add client functions)

- [ ] **Step 1: Add GET endpoint for month calendar data**

Endpoint: `GET /api/daily-status?employeeId=&month=`

Returns array of all days in month with status:
```json
[
  {
    "date": "2026-07-01",
    "dayOfWeek": 3,
    "dailyStatus": "out_of_station",
    "movementId": "abc123",
    "remarks": "DUTY",
    "hoursOutside": 9,
    "distance": 45
  }
]
```

- [ ] **Step 2: Add POST endpoint for single day entry**

Endpoint: `POST /api/daily-status`

Body: `{ employeeId, date, dailyStatus, ... }`

Creates or updates movement entry for that date.

- [ ] **Step 3: Add bulk update endpoint**

Endpoint: `POST /api/daily-status/bulk`

Body: `{ employeeId, month, entries: [{ date, dailyStatus, ... }] }`

Updates multiple days at once (useful for calendar bulk entry).

- [ ] **Step 4: Add DELETE endpoint**

Endpoint: `DELETE /api/daily-status/:id`

Removes a movement entry.

- [ ] **Step 5: Update src/utils/api.js**

Add functions:
```javascript
getDailyStatus: (employeeId, month) => apiJson(`/api/daily-status?employeeId=${employeeId}&month=${month}`),
saveDailyStatus: (data) => apiJson('/api/daily-status', { method: 'POST', body: JSON.stringify(data) }),
bulkUpdateDailyStatus: (data) => apiJson('/api/daily-status/bulk', { method: 'POST', body: JSON.stringify(data) }),
deleteDailyStatus: (id) => apiJson(`/api/daily-status/${id}`, { method: 'DELETE' }),
```

- [ ] **Step 6: Test endpoints**

Use curl or Postman to verify CRUD operations.

- [ ] **Step 7: Commit**

```bash
git add server/index.js src/utils/api.js
git commit -m "feat: add daily status CRUD endpoints"
```

---

### Task 6: Seed Data for Daily Status

**Files:**
- Modify: `server/seed.js`

- [ ] **Step 1: Update seed.js to include daily_status**

For each seeded movement, add realistic `daily_status` values based on movement type:
- `travel` → `out_of_station`
- `local_travel` → `headquarters`
- `hq` → `headquarters`
- `nh` → `nh`
- `leave` → `leave`
- `complementary_rest` → `complementary_rest`

- [ ] **Step 2: Add Sunday Rest entries**

For Sundays in June/July 2026, add entries with `daily_status: 'sunday_rest'`.

- [ ] **Step 3: Test seeding**

```bash
node -e "import('./server/seed.js').then(m => m.default())"
```
Verify DB has daily_status populated.

- [ ] **Step 4: Commit**

```bash
git add server/seed.js
git commit -m "feat: update seed data with daily_status values"
```

---

## Phase 3: UI Components & Daily Entry System (Week 2-3)

### Task 7: Build Daily Calendar Component

**Files:**
- Create: `src/components/daily-entry/DailyCalendar.jsx`
- Create: `src/components/daily-entry/DayCell.jsx`
- Create: `src/components/daily-entry/StatusBadge.jsx`

- [ ] **Step 1: Create StatusBadge.jsx**

Component that shows color-coded status badges:
```jsx
const STATUS_CONFIG = {
  out_of_station: { label: 'Out of Station', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'MapPin' },
  headquarters: { label: 'HQ', color: 'bg-green-100 text-green-700 border-green-200', icon: 'Building2' },
  posting_location: { label: 'Posting', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: 'Locate' },
  nh: { label: 'NH', color: 'bg-orange-100 text-orange-700 border-orange-200', icon: 'Home' },
  cr: { label: 'CR', color: 'bg-pink-100 text-pink-700 border-pink-200', icon: 'Coffee' },
  leave: { label: 'Leave', color: 'bg-red-100 text-red-700 border-red-200', icon: 'CalendarX' },
  complementary_leave: { label: 'CR Leave', color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: 'Clock' },
  sunday_rest: { label: 'Sunday Rest', color: 'bg-gray-100 text-gray-700 border-gray-200', icon: 'Sun' },
};

export function StatusBadge({ status, size = 'sm' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.out_of_station;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium ${config.color}`}>
      <Icon className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'}`} />
      {config.label}
    </span>
  );
}
```

- [ ] **Step 2: Create DayCell.jsx**

Calendar day cell component:
```jsx
export function DayCell({ date, status, onClick, isToday, isSelected }) {
  return (
    <button
      onClick={() => onClick(date)}
      className={`
        relative aspect-square p-1 rounded-lg border-2 transition-all
        hover:border-blue-300 hover:shadow-sm
        ${isToday ? 'ring-2 ring-blue-500 ring-offset-1' : ''}
        ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-transparent bg-white'}
        ${status ? 'cursor-pointer' : 'cursor-default'}
      `}
    >
      <span className="text-xs font-medium text-slate-700">{date.getDate()}</span>
      {status && (
        <div className="mt-1">
          <StatusBadge status={status.dailyStatus} size="sm" />
        </div>
      )}
    </button>
  );
}
```

- [ ] **Step 3: Create DailyCalendar.jsx**

Month grid calendar component:
```jsx
export function DailyCalendar({ month, entries, onDayClick, selectedDate }) {
  const [currentMonth, setCurrentMonth] = useState(month);

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay }, () => null);

  const entriesMap = useMemo(() => {
    const map = {};
    entries.forEach(e => { map[e.date] = e; });
    return map;
  }, [entries]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <div className="flex gap-2">
          <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1))}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1))}>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-medium text-slate-500 py-2">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {blanks.map((_, i) => <div key={`blank-${i}`} className="aspect-square" />)}
        {days.map(day => {
          const dateStr = format(currentMonth, 'yyyy-MM') + `-${String(day).padStart(2, '0')}`;
          const entry = entriesMap[dateStr];
          const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
          const isSelected = dateStr === selectedDate;

          return (
            <DayCell
              key={day}
              date={new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)}
              status={entry}
              onClick={() => onDayClick(dateStr)}
              isToday={isToday}
              isSelected={isSelected}
            />
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create legend component**

Add color-coded legend below calendar showing all status types.

- [ ] **Step 5: Test calendar rendering**

Create a test page to verify calendar renders correctly with sample data.

- [ ] **Step 6: Commit**

```bash
git add src/components/daily-entry/
git commit -m "feat: add daily calendar component with status badges"
```

---

### Task 8: Build Day Entry Modal

**Files:**
- Create: `src/components/daily-entry/DayEntryModal.jsx`

- [ ] **Step 1: Create modal component**

Build dialog with:
- Date display at top
- Status selector (grid of radio cards, one per status type)
- Conditional fields based on status:
  - Out of Station: From location, To location, Purpose, Distance
  - HQ/Posting: Remarks, Work description
  - NH: Hotel amount input
  - Leave: Leave type dropdown
- Save/Cancel buttons

```jsx
export function DayEntryModal({ date, entry, onSave, onClose }) {
  const [status, setStatus] = useState(entry?.dailyStatus || 'out_of_station');
  const [remarks, setRemarks] = useState(entry?.remarks || '');
  // ... other fields

  const handleSave = () => {
    onSave({
      date,
      dailyStatus: status,
      remarks,
      // ... other fields
    });
    onClose();
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Daily Entry - {format(date, 'MMM dd, yyyy')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Status</label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    status === opt.value ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <opt.icon className="w-5 h-5 mb-1" />
                  <span className="text-sm font-medium">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Conditional fields based on status */}
          {status === 'out_of_station' && (
            <div className="space-y-3">
              <Input label="From Location" value={from} onChange={e => setFrom(e.target.value)} />
              <Input label="To Location" value={to} onChange={e => setTo(e.target.value)} />
              <Input label="Purpose" value={purpose} onChange={e => setPurpose(e.target.value)} />
            </div>
          )}

          <Textarea label="Remarks" value={remarks} onChange={e => setRemarks(e.target.value)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Entry</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Add form validation**

Validate required fields based on status. Show error messages.

- [ ] **Step 3: Add optimistic UI update**

Update calendar immediately on save, then sync to backend.

- [ ] **Step 4: Test modal**

Verify modal opens, saves, and closes correctly.

- [ ] **Step 5: Commit**

```bash
git add src/components/daily-entry/DayEntryModal.jsx
git commit -m "feat: add day entry modal with status selection"
```

---

### Task 9: Redesign Movement Entry Screen

**Files:**
- Replace: `src/screens/MovementEntry.jsx`
- Modify: `src/utils/api.js` (if needed)

- [ ] **Step 1: Create new MovementEntry screen**

Build screen with:
- Employee selector (dropdown)
- Month selector
- DailyCalendar component (from Task 7)
- DayEntryModal (from Task 8) triggered on day click
- Summary stats below calendar (days out of station, days at HQ, leave balance, total DA)
- Quick actions: "Fill All Weekdays", "Clear Month", "Copy from Previous Month"

```jsx
export default function MovementEntry({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [employeeId, setEmployeeId] = useState(selectedEmployeeId);
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [entries, setEntries] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (employeeId) {
      setLoading(true);
      getDailyStatus(employeeId, month).then(data => {
        setEntries(data);
        setLoading(false);
      });
    }
  }, [employeeId, month]);

  const handleDayClick = (dateStr) => {
    const entry = entries.find(e => e.date === dateStr);
    setSelectedDate({ date: dateStr, entry });
  };

  const handleSave = async (data) => {
    await saveDailyStatus({ ...data, employeeId });
    // Refresh entries
    const updated = await getDailyStatus(employeeId, month);
    setEntries(updated);
  };

  // Calculate summary stats
  const stats = useMemo(() => {
    const outOfStation = entries.filter(e => e.dailyStatus === 'out_of_station').length;
    const hq = entries.filter(e => e.dailyStatus === 'headquarters').length;
    const leave = entries.filter(e => ['leave', 'complementary_leave'].includes(e.dailyStatus)).length;
    return { outOfStation, hq, leave, total: entries.length };
  }, [entries]);

  return (
    <div className="space-y-6">
      <ScreenHeader title="Daily Attendance" subtitle="Track daily status for the month" />

      <div className="flex gap-4 items-end">
        <Select label="Employee" value={employeeId} onChange={setEmployeeId} options={employees} />
        <Input label="Month" type="month" value={month} onChange={e => setMonth(e.target.value)} />
      </div>

      {employeeId ? (
        <>
          <div className="grid grid-cols-4 gap-4">
            <KPICard title="Out of Station" value={stats.outOfStation} icon={MapPin} color="blue" />
            <KPICard title="At HQ" value={stats.hq} icon={Building2} color="green" />
            <KPICard title="Leave" value={stats.leave} icon={CalendarX} color="red" />
            <KPICard title="Total Days" value={stats.total} icon={CalendarDays} color="slate" />
          </div>

          <DailyCalendar
            month={new Date(month + '-01')}
            entries={entries}
            onDayClick={handleDayClick}
            selectedDate={selectedDate?.date}
          />

          {selectedDate && (
            <DayEntryModal
              date={selectedDate.date}
              entry={selectedDate.entry}
              onSave={handleSave}
              onClose={() => setSelectedDate(null)}
            />
          )}
        </>
      ) : (
        <EmptyState message="Select an employee to view attendance" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Add bulk actions**

Implement "Fill All Weekdays" (sets all Mon-Fri to out_of_station), "Clear Month" (removes all entries).

- [ ] **Step 3: Add month navigation**

Previous/Next month buttons with smooth transition.

- [ ] **Step 4: Add loading skeleton**

Show skeleton while fetching entries.

- [ ] **Step 5: Test screen**

Verify calendar renders, day click opens modal, save works, stats update.

- [ ] **Step 6: Commit**

```bash
git add src/screens/MovementEntry.jsx
git commit -m "feat: redesign movement entry as daily calendar"
```

---

## Phase 4: Dashboard Redesign (Week 3)

### Task 10: Modern Dashboard with KPI Cards

**Files:**
- Replace: `src/screens/Dashboard.jsx`
- Create: `src/components/dashboard/KPICard.jsx`
- Create: `src/components/dashboard/DashboardStats.jsx`

- [ ] **Step 1: Create KPICard.jsx**

```jsx
export function KPICard({ title, value, subtitle, icon: Icon, trend, color = 'blue' }) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    amber: 'bg-amber-50 text-amber-600 border-amber-200',
    red: 'bg-red-50 text-red-600 border-red-200',
    slate: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{value}</p>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp className="w-4 h-4" />
              <span>{Math.abs(trend)}% from last month</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg border ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create DashboardStats.jsx**

Compute stats from database:
- Total employees
- Active this month (with at least one movement)
- Pending approvals
- Total amount processed
- Days out of station (current month)
- Leave balance

- [ ] **Step 3: Redesign Dashboard.jsx**

Build new dashboard with:
- Row of 6 KPI cards at top
- Employee quick selector
- Mini calendar showing current month with status dots
- Recent activity list (latest movements)
- Quick action buttons

```jsx
export default function Dashboard({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [stats, setStats] = useState(null);
  const [recentMovements, setRecentMovements] = useState([]);

  useEffect(() => {
    // Fetch stats
    fetchDashboardStats().then(setStats);
    fetchRecentMovements().then(setRecentMovements);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome back! Here's what's happening.</p>
        </div>
        <Button onClick={() => onNavigate('movements')}>
          <Plus className="w-4 h-4 mr-2" />
          New Entry
        </Button>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <KPICard title="Total Employees" value={stats.totalEmployees} icon={Users} color="blue" />
          <KPICard title="Active This Month" value={stats.activeThisMonth} icon={UserCheck} color="green" />
          <KPICard title="Pending Approvals" value={stats.pendingApprovals} icon={Clock} color="amber" />
          <KPICard title="Days Out of Station" value={stats.daysOutOfStation} icon={MapPin} color="red" />
          <KPICard title="Leave Balance" value={stats.leaveBalance} icon={CalendarX} color="purple" />
          <KPICard title="Amount Processed" value={`₹${stats.amountProcessed}`} icon={Rupee} color="slate" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentMovements.map(m => (
                    <TableRow key={m.id}>
                      <TableCell>{m.employeeName}</TableCell>
                      <TableCell>{format(new Date(m.date), 'MMM dd')}</TableCell>
                      <TableCell><StatusBadge status={m.dailyStatus} /></TableCell>
                      <TableCell>₹{m.amount}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniCalendar month={new Date()} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Add new API endpoint for dashboard stats**

In server/index.js, add `GET /api/dashboard/stats` returning computed stats.

- [ ] **Step 5: Add API client function**

In api.js, add `getDashboardStats()`.

- [ ] **Step 6: Test dashboard**

Verify stats load, cards render, activity table shows data.

- [ ] **Step 7: Commit**

```bash
git add src/screens/Dashboard.jsx src/components/dashboard/ src/utils/api.js server/index.js
git commit -m "feat: redesign dashboard with KPI cards and activity feed"
```

---

## Phase 5: Employees Screen Redesign (Week 3)

### Task 11: Modern Employee Management

**Files:**
- Modify: `src/screens/Employees.jsx`

- [ ] **Step 1: Add search and filters**

Add search input, filter by designation, filter by status.

- [ ] **Step 2: Modernize table**

Use shadcn Table component with:
- Checkbox selection
- Sortable headers
- Row hover effects
- Action dropdown menu (Edit, Delete, Select)

- [ ] **Step 3: Modernize form**

Use Card-based form with proper spacing, labels, and validation:
- Employee Code (auto-generated)
- Full Name (required)
- Designation (dropdown)
- Place of Posting (text)
- Date of Joining (date picker)
- Date of Birth (date picker)
- Mobile Monthly (number)
- Category (dropdown: field_engineer, splicer, helper, patroller)
- Active (switch)

- [ ] **Step 4: Add bulk import**

Add Excel upload button with drag-and-drop zone.

- [ ] **Step 5: Add empty state**

Show friendly message when no employees exist.

- [ ] **Step 6: Test screen**

Verify CRUD operations work, search filters, bulk import.

- [ ] **Step 7: Commit**

```bash
git add src/screens/Employees.jsx
git commit -m "feat: modernize employee management UI"
```

---

## Phase 6: Rate Config Redesign (Week 3)

### Task 12: Modern Rate Configuration

**Files:**
- Modify: `src/screens/RateConfig.jsx`

- [ ] **Step 1: Card-based layout**

Group settings into cards:
- DA Rates card (full daily rate, hour thresholds)
- DA Eligibility by Type card (6 movement types with percentage inputs)
- TA Rates card (per km, conveyance)
- Other Allowances card (mobile, birthday, NH/PH, hotel ceiling)

- [ ] **Step 2: Add live preview**

Show calculated DA amounts for each bracket as user adjusts rates.

- [ ] **Step 3: Add validation**

Validate rates are positive numbers, percentages 0-100.

- [ ] **Step 4: Add save feedback**

Show toast notification on successful save.

- [ ] **Step 5: Add effective date display**

Show when rates were last updated and when they take effect.

- [ ] **Step 6: Test screen**

Verify all inputs work, validation shows errors, save persists.

- [ ] **Step 7: Commit**

```bash
git add src/screens/RateConfig.jsx
git commit -m "feat: redesign rate configuration with live preview"
```

---

## Phase 7: Report Redesign (Week 4)

### Task 13: Remove Bulk Download Tabs, Add Preview-First Design

**Files:**
- Modify: `src/screens/Reports.jsx`
- Create: `src/components/reports/ReportCard.jsx`
- Create: `src/components/reports/ReportPreview.jsx`
- Create: `src/components/reports/Letterhead.jsx`

- [ ] **Step 1: Remove legacy export buttons**

Remove "Download Excel (.xlsx)" and "Download Word (.docx)" buttons from Reports.jsx. Remove batch export tab.

- [ ] **Step 2: Create ReportCard.jsx**

Modern card component for each report type:
```jsx
export function ReportCard({ title, description, icon, onPreview, onDownload }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
            <icon className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription className="text-xs">{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onPreview}>
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button variant="outline" className="flex-1" onClick={onDownload}>
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Update report cards layout**

Replace existing report cards grid with new ReportCard components. Ensure preview is the primary action.

- [ ] **Step 4: Remove batch export section**

Remove "Export All as Excel + Word" button and any related UI.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Reports.jsx src/components/reports/ReportCard.jsx
git commit -m "refactor: replace download tabs with preview-first report cards"
```

---

### Task 14: Redesign Report Generation with RailTel Branding

**Files:**
- Modify: `server/index.js` (all 4 report endpoints)
- Create: `src/components/reports/Letterhead.jsx`

- [ ] **Step 1: Create Letterhead.jsx**

Reusable RailTel letterhead component for reports:
```jsx
export function Letterhead({ title, subtitle, showLogo = true }) {
  return (
    <div className="text-center mb-6 pb-4 border-b-2 border-blue-600">
      {showLogo && (
        <img src="/railtel-logo.svg" alt="RailTel" className="h-12 mx-auto mb-2" />
      )}
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
      <p className="text-xs text-slate-500 mt-1">RailTel Corporation of India Ltd. | www.railtel.in</p>
    </div>
  );
}
```

- [ ] **Step 2: Update TA/Contingent Bill report**

Add RailTel header, improve formatting, ensure template alignment.

- [ ] **Step 3: Update DA Journal report**

Add RailTel header, improve column headers, add page numbers.

- [ ] **Step 4: Update Attendance Report**

Add RailTel header, improve date formatting, add status legend.

- [ ] **Step 5: Update Covering Letter**

Add RailTel letterhead (logo + address), improve formatting, add digital signature block.

- [ ] **Step 6: Add PDF export support**

Install `@react-pdf/renderer` and create PDF versions of all reports with proper letterhead.

- [ ] **Step 7: Test reports**

Generate all 4 reports, verify RailTel branding appears, check formatting.

- [ ] **Step 8: Commit**

```bash
git add server/index.js src/components/reports/Letterhead.jsx
git commit -m "feat: add RailTel branding to all reports"
```

---

## Phase 8: Polish & Testing (Week 4)

### Task 15: Add Toast Notifications

**Files:**
- Create: `src/components/ui/toast.jsx`
- Modify: `src/App.jsx` (add Toast provider)

- [ ] **Step 1: Create toast component**

Use shadcn/ui toast pattern with Sonner or custom implementation.

- [ ] **Step 2: Add toast calls throughout app**

Add success/error toasts for:
- Employee created/updated/deleted
- Movement saved
- Rates updated
- Report generated

- [ ] **Step 3: Test toasts**

Verify toasts appear, auto-dismiss, don't overlap.

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/toast.jsx src/App.jsx
git commit -m "feat: add toast notification system"
```

---

### Task 16: Add Loading States & Skeletons

**Files:**
- Create: `src/components/ui/skeleton.jsx`
- Modify: All screens

- [ ] **Step 1: Create skeleton component**

```jsx
export function Skeleton({ className }) {
  return <div className={`animate-pulse bg-slate-200 rounded ${className}`} />;
}
```

- [ ] **Step 2: Add skeletons to all screens**

Replace loading spinners with skeleton loaders for:
- Dashboard stats
- Employee table
- Movement list
- Calendar entries

- [ ] **Step 3: Test loading states**

Verify skeletons show during data fetch, content renders after.

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/skeleton.jsx
git commit -m "feat: add skeleton loading states"
```

---

### Task 17: Responsive Design & Mobile Optimization

**Files:**
- Modify: All components

- [ ] **Step 1: Add mobile bottom navigation**

For screens < 1024px, show bottom nav bar instead of sidebar.

- [ ] **Step 2: Optimize calendar for mobile**

Ensure calendar cells are touch-friendly (min 44x44px).

- [ ] **Step 3: Test on mobile viewport**

Use Chrome DevTools to test at 375px, 768px, 1024px.

- [ ] **Step 4: Fix horizontal scroll issues**

Ensure no horizontal scroll on any screen.

- [ ] **Step 5: Commit**

```bash
git add src/
git commit -m "feat: optimize for mobile and tablet viewports"
```

---

### Task 18: Accessibility Audit

**Files:**
- Modify: All interactive components

- [ ] **Step 1: Add ARIA labels**

Ensure all buttons, inputs, and interactive elements have proper ARIA labels.

- [ ] **Step 2: Verify color contrast**

Check all text meets WCAG AA (4.5:1 contrast ratio).

- [ ] **Step 3: Add keyboard navigation**

Ensure all modals, dialogs, and forms are keyboard accessible.

- [ ] **Step 4: Test with screen reader**

Use NVDA or VoiceOver to verify screen reader compatibility.

- [ ] **Step 5: Commit**

```bash
git add src/
git commit -m "feat: improve accessibility to WCAG AA standards"
```

---

### Task 19: Final Testing & Bug Fixes

- [ ] **Step 1: Run build**

```bash
npm run build
```
Verify no build errors.

- [ ] **Step 2: Start dev server**

```bash
node server/index.js
```

- [ ] **Step 3: Browser testing**

Use Playwright to verify:
- Dashboard loads with stats
- Employee CRUD works
- Daily calendar entry works
- All 4 reports generate with RailTel branding
- Preview modal works
- No console errors

- [ ] **Step 4: Fix bugs**

Address any issues found during testing.

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "fix: address testing feedback and polish UI"
```

---

## Implementation Strategy

### Execution Approach
**Recommended: Inline Execution** - Execute tasks in batches with checkpoints for review.

### Dependency Order
```
Task 1 (Tailwind Setup)
  └─> Task 2 (Layout)
       └─> Task 3 (Branding)
            └─> Task 4 (DB Schema)
                 └─> Task 5 (API)
                      └─> Task 6 (Seed Data)
                           └─> Task 7-8 (Calendar Components)
                                └─> Task 9 (Movement Entry Screen)
                                     └─> Task 10 (Dashboard)
                                          └─> Task 11 (Employees)
                                               └─> Task 12 (Rate Config)
                                                    └─> Task 13-14 (Reports)
                                                         └─> Task 15-19 (Polish)
```

### Commit Frequency
- Commit after each task completion
- Use semantic commit messages: `feat:`, `fix:`, `refactor:`, `docs:`
- Include Co-Authored-By: Mario Agent

### Testing Strategy
- Test each component in isolation before integration
- Use Playwright for end-to-end workflow testing
- Verify on 375px, 768px, 1024px, 1440px viewports
- Check console for errors after each major change

---

## Acceptance Criteria Verification

- [ ] Employee can view month calendar and click any day to set status
- [ ] All 8+ status types are available and color-coded
- [ ] All reports reflect day-level data accurately
- [ ] No bulk download tabs without preview
- [ ] UI looks modern (comparable to Linear/Notion)
- [ ] RailTel logo appears in sidebar and reports
- [ ] No console errors
- [ ] Responsive on mobile and desktop
- [ ] Loading/error/success states for all async operations
- [ ] WCAG AA contrast and keyboard navigation

---

## Estimated Timeline

- **Week 1:** Tasks 1-6 (Foundation + Data Model)
- **Week 2:** Tasks 7-9 (Daily Entry System)
- **Week 3:** Tasks 10-12 (Dashboard + Employees + Rates)
- **Week 4:** Tasks 13-19 (Reports + Polish)

**Total:** 4 weeks for complete redesign

---

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Tailwind migration breaks existing styles | Keep App.css as fallback, migrate incrementally |
| Database migration fails on existing data | Test migration on copy first, add rollback logic |
| Calendar performance with many entries | Virtualize calendar cells, lazy load |
| shadcn/ui learning curve | Use official docs, start with simple components |
| RailTel logo not available | Create professional wordmark fallback |

---

## Next Steps

1. Review this plan
2. Select execution approach (Subagent-Driven or Inline)
3. Begin with Task 1: Tailwind CSS + shadcn/ui setup
4. Commit after each task
5. Test thoroughly before moving to next phase

---

**Plan created:** July 4, 2026
**Status:** Ready for execution
**Branch:** branch-1-report-generation (continue on current branch or create new branch)
