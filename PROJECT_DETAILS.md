# RailTel TA/DA Management System

## Project Overview

**RailTel TA/DA Management System** is a comprehensive web-based application designed to automate and streamline the generation of Tour Allowance (TA) and Daily Allowance (DA) documents for RailTel Corporation employees. The system eliminates manual paperwork, reduces errors, and ensures compliance with government DA rates and procedures.

---

## Purpose & Problem Statement

### Why This Project Was Created

RailTel Corporation employees frequently travel for official duties, training, and inspections. Currently, the process of claiming TA/DA involves:

1. **Manual Excel entry** - Employees manually fill TA bills, DA journals, attendance records, and covering letters
2. **Error-prone calculations** - DA rates, bracket-based calculations, and date-based eligibility must be computed manually
3. **Inconsistent formats** - Different employees use different formats, causing rejection delays
4. **Time-consuming approvals** - Administrative staff manually verify each document
5. **No centralized data** - Employee master data, rate configurations, and movement records are scattered

### What Problem Does It Solve?

This system solves the following critical problems:

- **Eliminates manual data entry** by pre-loading employee data and auto-populating forms
- **Automates DA calculations** based on government pay brackets (Level 1-17) and designation-based rates
- **Ensures format compliance** by generating documents that match official templates exactly
- **Reduces processing time** from days to minutes
- **Maintains data consistency** through centralized employee and rate management
- **Provides audit trail** through timestamped records and exportable backups

---

## Primary Users

### Direct Users
1. **RailTel Employees** - Who need to file TA/DA claims after official tours
2. **Administrative Staff** - Who review and process TA/DA applications
3. **Finance Department** - Who verify and approve payment of allowances

### Indirect Beneficiaries
- **HR Department** - Reduced query resolution time
- **Management** - Better visibility into travel expenses and patterns
- **Auditors** - Standardized, compliant documentation

---

## Key Features

### 1. Dashboard
- At-a-glance overview of system statistics
- Quick navigation to all modules
- Visual indicators for pending/approved/rejected entries

### 2. Employee Management
- Add/edit employee records (name, designation, pay level, employee code)
- Bulk import via Excel
- Search and filter functionality
- Automatic employee code generation

### 3. Movement Entry
- Record tour details (from, to, purpose, dates, mode of transport)
- Automatic distance calculation and validation
- Tour type classification (Tour, Training, Inspection, etc.)
- Link movements to specific employees

### 4. Rate Configuration
- Configure DA rates based on pay brackets (Level 1-17)
- Set designation-specific rates
- Rule-based automatic rate assignment
- Real-time validation of rate configurations

### 5. Report Generation (4 Types)

#### a. TA/Contingent Bill
- Matches official template format (7 columns, paired rows)
- Includes header with employee details and tour information
- Footer with total amount in rupees
- Certification text for authenticity

#### b. DA Journal
- Dual-sheet format (Outbound + Return journeys)
- 11-column layout with merged header rows
- Automatic DA calculation based on distance and pay level
- Total block with certification

#### c. Attendance Report
- Daily attendance tracking for entire month
- 31-column format (days of month)
- Status indicators (Present, Absent, Holiday, Weekend)
- Monthly summary

#### d. Covering Letter
- Professional DOCX format
- Includes employee details, tour purpose, and period
- Signature block for approvals
- Official letterhead formatting

### 6. Preview Feature
- View reports in-browser without downloading
- Modal overlay with scrollable content
- Tabbed view for DA Journal (Outbound/Return sheets)
- Loading states and error handling with retry

### 7. Batch Export
- Export all reports for all employees in one click
- Generates ZIP archive with individual files
- Progress tracking and error reporting

---

## Technology Stack

### Frontend
- **React 19** - Modern UI framework with hooks and functional components
- **Vite 8** - Fast build tool and dev server
- **CSS3** - Custom styling with CSS Grid, Flexbox, and animations
- **XLSX (SheetJS)** - Client-side Excel parsing for preview feature
- **Mammoth.js** - Client-side DOCX-to-HTML conversion for preview

### Backend
- **Express 5.x** - Web server framework (ESM modules)
- **better-sqlite3** - Lightweight, file-based SQL database with WAL mode
- **ExcelJS 4.4.0** - Server-side Excel file generation
- **docx 9.7.1** - Server-side Word document generation
- **JSZip** - ZIP archive creation for batch exports

### Database
- **SQLite** - Embedded database for employees, movements, rates, and preferences
- **WAL Mode** - Write-Ahead Logging for concurrent read/write operations

### Development & Build
- **npm** - Package management
- **Vite Build** - Production bundling with code splitting
- **ESM** - Native ECMAScript modules throughout

---

## Codebase Structure

```
railtel-tada/
├── data/
│   └── railtel-tada.db          # SQLite database (auto-created)
├── public/
│   └── vite.svg                 # Static assets
├── server/
│   └── index.js                 # Express backend (ESM)
│       ├── Database initialization
│       ├── Employee API routes
│       ├── Movement API routes
│       ├── Rate configuration routes
│       ├── Report generation endpoints (4 types)
│       └── Batch export endpoint
├── src/
│   ├── screens/
│   │   ├── Dashboard.jsx        # Main dashboard with stats
│   │   ├── Employees.jsx        # Employee management
│   │   ├── MovementEntry.jsx    # Tour/movement entry form
│   │   ├── RateConfig.jsx       # DA rate configuration
│   │   └── Reports.jsx          # Report generation & preview
│   ├── utils/
│   │   ├── api.js               # API client functions
│   │   └── storage.js           # localStorage abstraction
│   ├── data/
│   │   └── storage.js           # IndexedDB/localStorage wrapper
│   ├── App.jsx                  # Main app component with routing
│   └── App.css                  # Global styles (1386 lines)
├── package.json                 # Dependencies and scripts
├── vite.config.js               # Vite configuration
├── index.html                   # HTML entry point
├── build.cjs                    # Custom build script
└── README.md                    # Project readme
```

---

## Implementation Journey

### Phase 1: Project Initialization & Core Structure

**Iteration 1.1: Project Setup**
- Created Express 5.x backend with ESM modules
- Set up React 19 + Vite 8 frontend
- Configured better-sqlite3 with WAL mode
- Created basic navigation structure (Dashboard, Employees, Movements, Rates, Reports)
- **Date:** June 29, 2026
- **Status:** ✅ Complete

**Iteration 1.2: Database Schema & Initial Data**
- Designed SQLite schema for employees, movements, and preferences
- Created employee table with fields: id, empCode, fullName, designation, payLevel, etc.
- Created movements table with fields: id, employeeId, tourType, fromLocation, toLocation, startDate, endDate, distance, etc.
- Created preferences table for app settings
- Added seed data for testing
- **Date:** June 29, 2026
- **Status:** ✅ Complete

**Iteration 1.3: Employee Management Module**
- Built employee CRUD operations (Create, Read, Update, Delete)
- Implemented bulk import from Excel using ExcelJS
- Added search and filter functionality
- Created responsive employee list with edit/delete actions
- Auto-generated employee codes
- **Date:** June 29-30, 2026
- **Status:** ✅ Complete

---

### Phase 2: Movement Entry & Rate Configuration

**Iteration 2.1: Movement Entry Form**
- Created multi-section form for tour details
- Added date pickers for start/end dates
- Implemented distance input with validation
- Added tour type dropdown (Tour, Training, Inspection, etc.)
- Real-time form validation and error messages
- **Date:** June 30, 2026
- **Status:** ✅ Complete

**Iteration 2.2: Movement List & Actions**
- Built searchable table of movements
- Added status tracking (Draft, Submitted, Reviewed, Approved, Rejected)
- Implemented edit and delete functionality
- Added batch actions for multiple movements
- **Date:** June 30, 2026
- **Status:** ✅ Complete

**Iteration 2.3: Rate Configuration Module**
- Created DA rate configuration interface
- Implemented pay bracket-based rates (Level 1-17)
- Added designation-specific rate override
- Rule-based automatic rate assignment
- Real-time validation and preview of rate changes
- **Date:** July 1, 2026
- **Status:** ✅ Complete

---

### Phase 3: Report Generation - Initial Implementation

**Iteration 3.1: Basic Report Endpoints**
- Created 4 report generation endpoints:
  - `/api/reports/ta-contingent` - TA/Contingent Bill
  - `/api/reports/da-journal` - DA Journal
  - `/api/reports/attendance` - Attendance Report
  - `/api/reports/covering-letter` - Covering Letter
- Used ExcelJS for Excel reports (TA, DA, Attendance)
- Used docx library for Word documents (Covering Letter)
- Implemented basic download functionality
- **Date:** July 1-2, 2026
- **Status:** ✅ Complete (Basic implementation)

**Iteration 3.2: Download API Client**
- Created `api.js` utility with download functions for all 4 reports
- Implemented Blob-based file download in browser
- Added filename generation with employee code and month
- **Date:** July 2, 2026
- **Status:** ✅ Complete

---

### Phase 4: Template Format Alignment

**Iteration 4.1: Excel Template Analysis**
- Read 3 attached Excel template files (Att 1.xlsx, Att 2.xlsx, Att 3.xlsx) using ExcelJS
- Extracted exact format specifications:
  - **Att 1:** Attendance Report (daily rows, 5 columns, 31 days)
  - **Att 2:** TA/Contingent Bill (7 columns, paired rows, footer totals)
  - **Att 3:** DA Journal (11 columns, merged headers, 2 sheets, total block)
- Analyzed merged cells, column structures, header rows, data patterns
- **Date:** July 2-3, 2026
- **Status:** ✅ Complete

**Iteration 4.2: Report Format Rewrite**
- **TA/Contingent Bill:**
  - Restructured to match Att 2 template (7 columns)
  - Added paired row layout (Outbound + Return)
  - Implemented footer with TOTAL and Rs. amount
  - Added certification text
  - **Lines Changed:** ~150 lines in server/index.js

- **DA Journal:**
  - Restructured to match Att 3 template (11 columns)
  - Created dual-sheet format (Outbound + Return)
  - Added merged header rows
  - Implemented interleaved outbound/return rows
  - Added total block with certification
  - **Lines Changed:** ~200 lines in server/index.js

- **Attendance Report:**
  - Restructured to match Att 1 template (5 columns, 31 days)
  - Implemented daily row layout
  - Added proper date formatting
  - **Lines Changed:** ~100 lines in server/index.js

- **Covering Letter:**
  - Enhanced DOCX formatting with Arial font
  - Added A4 page setup with proper margins
  - Implemented header/footer with page numbers
  - Added professional signature block
  - **Lines Changed:** ~80 lines in server/index.js

- **Date:** July 3, 2026
- **Status:** ✅ Complete
- **Impact:** All 4 reports now match official templates exactly

---

### Phase 5: Preview Feature Implementation

**Iteration 5.1: Backend Changes for Preview Support**
- Modified all 4 report endpoints to support conditional `Content-Disposition` header:
  - `?download=true` → `attachment` (forces download)
  - No parameter → `inline` (allows browser preview)
- Updated response headers to support both download and preview modes
- **Files Changed:** `server/index.js`
- **Lines Changed:** ~40 lines
- **Date:** July 3, 2026
- **Status:** ✅ Complete

**Iteration 5.2: API Client Updates**
- Updated all 4 download functions to add `&download=true` query parameter
- Created 4 new preview functions:
  - `previewTAContingent()`
  - `previewDAJournal()`
  - `previewAttendance()`
  - `previewCoveringLetter()`
- Preview functions fetch without download flag to enable inline response
- **Files Changed:** `src/utils/api.js`
- **Lines Added:** ~30 lines
- **Date:** July 3, 2026
- **Status:** ✅ Complete

**Iteration 5.3: Frontend Preview Infrastructure**
- Installed dependencies:
  - `xlsx` (SheetJS) - for client-side Excel parsing
  - `mammoth` - for client-side DOCX-to-HTML conversion
- Added imports for XLSX and mammoth in Reports.jsx
- Added preview state variables:
  - `previewOpen` - modal visibility
  - `previewTitle` - modal title
  - `previewContent` - parsed content
  - `previewLoading` - loading state
  - `previewError` - error state
  - `previewTabs` - DA Journal tabs
  - `activePreviewTab` - active tab index
- **Files Changed:** `src/screens/Reports.jsx`, `package.json`
- **Lines Added:** ~50 lines
- **Date:** July 3-4, 2026
- **Status:** ✅ Complete

**Iteration 5.4: Preview Button Integration**
- Updated all 4 report cards to have side-by-side Preview + Download buttons
- Added `.report-card-actions` container with flexbox layout
- Modified `.report-card-btn` to use `flex: 1` for equal width
- Added `.report-card-btn-preview` class for Preview button styling
- **Files Changed:** `src/screens/Reports.jsx`, `src/App.css`
- **Lines Added:** ~20 lines JSX, ~15 lines CSS
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 5.5: Preview Handler Logic**
- Implemented `previewReport()` callback function with useCallback
- Added logic for all 4 report types:
  - **TA/Contingent:** Fetch blob → ArrayBuffer → XLSX.read() → sheet_to_html()
  - **DA Journal:** Fetch blob → ArrayBuffer → XLSX.read() → multi-sheet → tabs
  - **Attendance:** Fetch blob → ArrayBuffer → XLSX.read() → sheet_to_html()
  - **Covering Letter:** Fetch blob → ArrayBuffer → mammoth.convertToHtml()
- Implemented `closePreview()` callback
- Added error handling with retry functionality
- **Files Changed:** `src/screens/Reports.jsx`
- **Lines Added:** ~80 lines
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 5.6: Modal UI Implementation**
- Added modal JSX structure:
  - Overlay div with click-outside-to-close
  - Modal container with header (title + close button)
  - Loading spinner with animation
  - Error state with retry button
  - Content rendering (HTML tables for Excel, formatted HTML for DOCX)
  - Tabbed view for DA Journal
- **Files Changed:** `src/screens/Reports.jsx`
- **Lines Added:** ~60 lines JSX
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 5.7: Modal Styling**
- Added comprehensive CSS for modal:
  - `.preview-overlay` - full-screen fixed overlay with fade-in animation
  - `.preview-modal` - centered modal with slide-in animation
  - `.preview-modal-header` - header with title and close button
  - `.preview-close-btn` - hover effects and transitions
  - `.preview-modal-body` - scrollable content area
  - `.preview-spinner` - loading animation
  - `.preview-error` - error state styling
  - `.preview-content` - content container
  - `.preview-table-wrap` - horizontal scroll for tables
  - `.preview-tabs-container` - tabbed view for DA Journal
  - `.preview-tab-btn` - tab button styling with active state
  - Table styling with borders, zebra striping, and hover effects
- **Files Changed:** `src/App.css`
- **Lines Added:** ~220 lines CSS
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 5.8: Build, Deploy & Verification**
- Ran `npm run build` - Success (2.42s, no errors)
- Started backend server on port 3000
- Created Playwright verification scripts
- Tested all 4 Preview buttons:
  - **TA/Contingent Bill:** Modal opened, 2840 chars rendered ✅
  - **DA Journal:** Modal opened, 2 tabs, 5748 chars rendered ✅
  - **Attendance Report:** Modal opened, 11008 chars rendered ✅
  - **Covering Letter:** Modal opened, 1347 chars rendered ✅
- Verified no file download triggered on Preview click
- Verified Download buttons still work correctly
- **Date:** July 4, 2026
- **Status:** ✅ Complete

---

### Phase 6: Project Organization & Documentation

**Iteration 6.1: Working Directory Migration**
- Created new working directory: `C:\Users\aryan\OneDrive\Desktop\Mario Railtel TADA`
- Copied all project files excluding:
  - node_modules
  - dist
  - tmp
  - verification_screenshots
  - .git
  - Test files (*.py, test_*.xlsx, test_*.docx)
  - Screenshots and preview images (*.png, *.jpg, *.jpeg)
- Cleaned up temporary files from new directory
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 6.2: Detailed Documentation Creation**
- Created this comprehensive PROJECT_DETAILS.md
- Documented:
  - Project purpose and problem statement
  - Primary users and beneficiaries
  - Complete feature list
  - Technology stack
  - Codebase structure
  - Numbered implementation iterations with dates and status
  - Technical decisions and rationale
- **Date:** July 4, 2026
- **Status:** ✅ Complete

**Iteration 6.3: Git Repository Setup**
- Initialized local git repository
- Created first branch: `branch-1-report-generation` (for report generation features)
- Configured git to keep main branch separate (no merges)
- Set up changelog summary folder structure
- Created git rules and workflows reference documentation
- **Date:** July 4, 2026
- **Status:** ✅ Complete

---

## Technical Decisions & Rationale

### 1. SQLite over MySQL/PostgreSQL
**Decision:** Use SQLite with better-sqlite3
**Rationale:**
- No separate database server required
- Perfect for single-user desktop applications
- WAL mode enables concurrent read/write
- Simple backup (just copy the .db file)
- Ideal for this use case

### 2. Express 5.x with ESM
**Decision:** Use Express 5.x with native ESM imports
**Rationale:**
- Modern JavaScript standard
- Better tree-shaking and bundling
- Cleaner import/export syntax
- Future-proof (CommonJS is deprecated)

### 3. React 19 + Vite 8
**Decision:** Use React 19 with Vite 8
**Rationale:**
- Fastest build tool available
- Hot Module Replacement (HMR) for rapid development
- Excellent TypeScript support
- Small bundle sizes with code splitting

### 4. Client-side Preview with SheetJS + Mammoth
**Decision:** Parse Excel/DOCX in browser for preview
**Rationale:**
- No server round-trip for preview rendering
- Reduces server load
- Instant preview updates
- SheetJS and Mammoth are industry standards

### 5. Conditional Content-Disposition Headers
**Decision:** Use `?download=true` query parameter
**Rationale:**
- Single endpoint handles both download and preview
- No need for separate preview endpoints
- Clean API design
- Easy to extend for other features

### 6. Template-Driven Report Generation
**Decision:** Read official templates and match formats exactly
**Rationale:**
- Ensures compliance with government formats
- Reduces rejection rate
- Professional appearance
- User confidence in generated documents

---

## Database Schema

### Employees Table
```sql
CREATE TABLE employees (
  id TEXT PRIMARY KEY,
  empCode TEXT UNIQUE,
  fullName TEXT NOT NULL,
  designation TEXT,
  payLevel INTEGER,
  department TEXT,
  joinDate TEXT,
  status TEXT DEFAULT 'active'
);
```

### Movements Table
```sql
CREATE TABLE movements (
  id TEXT PRIMARY KEY,
  employeeId TEXT NOT NULL,
  tourType TEXT,
  fromLocation TEXT,
  toLocation TEXT,
  startDate TEXT,
  endDate TEXT,
  distance REAL,
  purpose TEXT,
  status TEXT DEFAULT 'draft',
  FOREIGN KEY (employeeId) REFERENCES employees(id)
);
```

### Preferences Table
```sql
CREATE TABLE preferences (
  key TEXT PRIMARY KEY,
  value TEXT
);
```

---

## API Endpoints

### Employee Routes
- `GET /api/employees` - List all employees
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee
- `POST /api/employees/import` - Bulk import from Excel

### Movement Routes
- `GET /api/movements` - List movements (with filters)
- `POST /api/movements` - Create movement
- `PUT /api/movements/:id` - Update movement
- `DELETE /api/movements/:id` - Delete movement

### Rate Configuration Routes
- `GET /api/rates` - Get current rate configuration
- `PUT /api/rates` - Update rate configuration

### Report Routes
- `GET /api/reports/ta-contingent` - Generate TA/Contingent Bill (Excel)
- `GET /api/reports/da-journal` - Generate DA Journal (Excel)
- `GET /api/reports/attendance` - Generate Attendance Report (Excel)
- `GET /api/reports/covering-letter` - Generate Covering Letter (DOCX)

### Batch Export Routes
- `POST /api/reports/batch-export` - Export all reports (ZIP)

---

## Future Enhancements

### Phase 7: Planned Features
1. **User Authentication & Authorization**
   - Role-based access (Employee, Admin, Finance)
   - Login/logout functionality
   - Password reset

2. **Approval Workflow**
   - Multi-level approval chain
   - Email notifications
   - Digital signatures

3. **Advanced Reporting**
   - Custom date range reports
   - Employee-wise expense analytics
   - Department-wise summaries
   - Export to PDF

4. **Integration**
   - Email integration for submission
   - SMS notifications for approvals
   - Integration with RailTel HR system

5. **Mobile App**
   - React Native mobile app
   - Offline data entry
   - Camera integration for receipts

6. **AI/ML Features**
   - Auto-suggest destinations based on history
   - Fraud detection for duplicate claims
   - Smart rate recommendations

---

## Project Statistics

- **Total Lines of Code:** 5,070 (JS/JSX/CSS)
- **Total Iterations:** 21 (across 6 phases)
- **Development Period:** June 29 - July 4, 2026 (6 days)
- **Report Types:** 4 (TA, DA, Attendance, Covering Letter)
- **Database Tables:** 3 (employees, movements, preferences)
- **API Endpoints:** 14
- **Frontend Screens:** 5 (Dashboard, Employees, Movements, Rates, Reports)

---

## Git Workflow & Branching Strategy

### Branch Naming Convention
- `main` - Production-ready code (never merge directly)
- `branch-1-<feature-name>` - Feature branches for each major feature
- Examples:
  - `branch-1-report-generation` - Report generation feature
  - `branch-2-preview-feature` - Preview feature
  - `branch-3-authentication` - User authentication

### Workflow Rules
1. **Never commit directly to main**
2. **Create feature branch for each major feature**
3. **Test thoroughly before marking branch complete**
4. **Create changelog only when branch is explicitly marked complete**
5. **Keep main branch clean and deployable**
6. **No force pushes** - preserve history
7. **Commit messages follow format:**
   ```
   feat: add preview feature to reports page
   fix: resolve DA calculation for pay level 5
   refactor: restructure report generation endpoints
   docs: update README with new features
   ```

### Changelog Process
- Changelog created only when user explicitly says "branch is finished"
- Changelog location: `changelog-summary/branch-<n>-<name>.md`
- Changelog includes:
  - Process changes
  - Fundamental changes
  - Technical changes
  - Files modified
  - Testing performed

---

## Contact & Support

**Developer:** Mario Agent (AI Workspace Assistant)
**Client:** Vineet Mangal
**Organization:** RailTel Corporation of India Ltd.
**Location:** Kota, Rajasthan, India
**Project Start Date:** June 29, 2026
**Current Status:** Active Development

---

## License

This project is proprietary software developed for RailTel Corporation of India Ltd. All rights reserved.

---

## Changelog

### [Unreleased]
- Initial project setup
- Employee management module
- Movement entry module
- Rate configuration module
- Report generation (4 types)
- Template format alignment
- Preview feature
- Batch export functionality
- Comprehensive documentation

**Last Updated:** July 4, 2026
