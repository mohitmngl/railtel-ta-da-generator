# RailTel TA/DA Generator

A comprehensive web-based application designed to automate and streamline the generation of Tour Allowance (TA) and Daily Allowance (DA) documents for RailTel Corporation employees. The system eliminates manual paperwork, reduces errors, and ensures compliance with government DA rates and official templates.

## Features

- **Dashboard** — At-a-glance overview of system statistics with quick navigation
- **Employee Management** — Add, edit, bulk import employees with auto-generated codes
- **Movement Entry** — Record tour details with automatic distance validation
- **Rate Configuration** — Configure DA rates by pay brackets (Level 1-17)
- **4 Report Types:**
  - TA/Contingent Bill (Excel)
  - DA Journal (Excel, dual-sheet)
  - Attendance Report (Excel)
  - Covering Letter (Word/DOCX)
- **Preview Feature** — View reports in-browser before downloading
- **Batch Export** — Export all reports as a ZIP archive

## Tech Stack

- **Frontend:** React 19, Vite 8, CSS3, XLSX (SheetJS), Mammoth.js
- **Backend:** Express 5.x (ESM), ExcelJS 4.4, docx 9.7, JSZip
- **Database:** SQLite (better-sqlite3) with WAL mode

## Quick Start

```bash
npm install
npm run dev
```

Then in another terminal:
```bash
npm run dev:server
```

Or build and start the full stack:
```bash
npm run build && node server/index.js
```

The app runs on `http://localhost:5173` (frontend) with backend on `http://localhost:3000`.

## Covering Letter — Sample Output

**Date:** 07 July 2026
**To:** The General Manager (HR), RailTel Corporation of India Ltd., Mahalaxmi, Mumbai - 400016
**Subject:** Submission of TA/DA Bill for the month of July 2026

I, Vijay Dangi, Field Engineer (Emp Code: VD-101) posted at KOTA, hereby submit my TA/DA bill for the month of July 2026.

| Particulars | Amount (Rs.) |
| :--- | :--- |
| Total TA Amount | Rs. 2,469 |
| Total DA Amount | Rs. 1,009 |
| Total Conveyance | Rs. 100 |
| Total Mobile | Rs. 0 |
| Total Hotel | Rs. 0 |
| Total Birthday | Rs. 0 |
| Total NH/PH | Rs. 0 |
| **Grand Total** | **Rs. 3,578** |

Reports can be previewed in-browser or downloaded as Excel (.xlsx) / Word (.docx) files.

## Changes Made

### Phase 1: Project Initialization & Core Structure
- Express 5.x backend with ESM modules
- React 19 + Vite 8 frontend setup
- SQLite database with WAL mode
- Navigation: Dashboard, Employees, Movements, Rates, Reports

### Phase 2: Movement Entry & Rate Configuration
- Multi-section tour/movement entry form with date pickers and validation
- Movement list with status tracking (Draft → Submitted → Reviewed → Approved → Rejected)
- DA rate configuration by pay brackets (Level 1-17) with designation-specific overrides

### Phase 3: Report Generation — Initial Implementation
- 4 report endpoints: TA/Contingent Bill, DA Journal, Attendance Report, Covering Letter
- Excel generation via ExcelJS, Word generation via docx library
- Blob-based file download in browser

### Phase 4: Template Format Alignment
All 4 reports restructured to match official RailTel templates exactly:
- **TA/Contingent Bill:** 7 columns, paired rows (Outbound + Return), footer totals, certification text
- **DA Journal:** 11 columns, merged headers, dual-sheet (Outbound + Return), total block
- **Attendance Report:** 5 columns, 31-day layout, daily status tracking
- **Covering Letter:** Professional DOCX with Arial font, A4 margins, header/footer, signature block

### Phase 5: Preview Feature
- All 4 report endpoints now support inline preview (`?download=true` forces download)
- Client-side parsing: SheetJS for Excel, Mammoth for DOCX
- Modal overlay with loading states, error handling with retry
- Tabbed view for DA Journal (Outbound/Return sheets)
- Side-by-side Preview + Download buttons on all report cards

### Phase 6: Batch Export
- Export all reports for all employees in one click
- Generates ZIP archive with individual files
- Progress tracking and error reporting

## Database Schema

| Table | Fields |
|-------|--------|
| employees | id, empCode, fullName, designation, payLevel, department, joinDate, status |
| movements | id, employeeId, tourType, fromLocation, toLocation, startDate, endDate, distance, purpose, status |
| preferences | key, value |

## API Endpoints

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/employees` | GET/POST | List / Create employee |
| `/api/employees/:id` | PUT/DELETE | Update / Delete employee |
| `/api/employees/import` | POST | Bulk import from Excel |
| `/api/movements` | GET/POST | List / Create movement |
| `/api/movements/:id` | PUT/DELETE | Update / Delete movement |
| `/api/rates` | GET/PUT | Get / Update rate configuration |
| `/api/reports/ta-contingent` | GET | TA/Contingent Bill (Excel) |
| `/api/reports/da-journal` | GET | DA Journal (Excel) |
| `/api/reports/attendance` | GET | Attendance Report (Excel) |
| `/api/reports/covering-letter` | GET | Covering Letter (DOCX) |
| `/api/reports/batch-export` | POST | Batch export all reports (ZIP) |

## Project Stats

- **Total Lines of Code:** 5,070+ (JS/JSX/CSS)
- **API Endpoints:** 14
- **Frontend Screens:** 5 (Dashboard, Employees, Movements, Rates, Reports)
- **Report Types:** 4 (TA, DA, Attendance, Covering Letter)
- **Database Tables:** 3
- **Development Period:** June 29 – July 4, 2026

## License

Proprietary — developed for RailTel Corporation of India Ltd.
