import ExcelJS from 'exceljs';

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function excelDate(d) {
  const dateObj = new Date(d + 'T00:00:00');
  return Math.floor((dateObj.getTime() - new Date(Date.UTC(1899, 11, 30)).getTime()) / 86400000);
}

function timeObj(t) {
  const [h, m] = t.split(':').map(Number);
  return { hours: h, minutes: m };
}

// Apply thin borders to a range of cells
function applyThinBorders(ws, startRow, startCol, endRow, endCol) {
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const cell = ws.getCell(r, c);
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    }
  }
}

// Style a header row: bold Arial, light fill, centered, thin borders
function styleHeaderRow(ws, row, startCol, endCol) {
  for (let c = startCol; c <= endCol; c++) {
    const cell = ws.getCell(row, c);
    cell.font = { name: 'Arial', size: 11, bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD9E1F2' },
    };
    cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };
  }
}

export function exportExcel(employee, month, totals, rateConfig) {
  const workbook = new ExcelJS.Workbook();
  const [yy, mm] = month.split('-').map(Number);
  const monthAbbr = MONTHS[mm - 1];
  const longMonth = new Date(month + '-01').toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const posting = employee.placeOfPosting.toUpperCase();
  const name = employee.fullName.toUpperCase();
  const desig = employee.designation.toUpperCase();

  // ========== Sheet 1: AT DEC — Attendance Report ==========
  const wsAtt = workbook.addWorksheet(`AT ${monthAbbr} ${yy}`);

  // Title row
  const titleCell = wsAtt.getCell('A1');
  titleCell.value = 'ATTENDANCE REPORT';
  titleCell.font = { name: 'Arial', size: 14, bold: true };
  titleCell.alignment = { horizontal: 'left' };

  // Info rows
  wsAtt.getCell('A3').value = `Month: ${longMonth.toUpperCase()}`;
  wsAtt.getCell('A3').font = { name: 'Arial', size: 11 };
  wsAtt.getCell('A4').value = `NAME:- ${name}`;
  wsAtt.getCell('A4').font = { name: 'Arial', size: 11 };
  wsAtt.getCell('A5').value = `HQ:-${posting}`;
  wsAtt.getCell('A5').font = { name: 'Arial', size: 11 };

  // Header row at row 7
  const headerRowAtt = wsAtt.getRow(7);
  headerRowAtt.values = ['Sr. no.', 'Day', 'Date', 'Station', 'Work Report'];
  styleHeaderRow(wsAtt, 7, 1, 5);

  // Data rows start at row 8
  totals.days.forEach((d, i) => {
    const dateObj = new Date(d.date + 'T00:00:00');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
    const dateStr = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const station = (d.remarks || 'HQ').toUpperCase();

    const row = wsAtt.getRow(8 + i);
    row.values = [i + 1, dayName, dateStr, station, ''];
    row.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });
  });

  // Apply borders to the full data range (including header)
  const dataEndRow = 7 + totals.days.length;
  applyThinBorders(wsAtt, 7, 1, dataEndRow, 5);

  // Column widths
  wsAtt.getColumn(1).width = 8;
  wsAtt.getColumn(2).width = 12;
  wsAtt.getColumn(3).width = 14;
  wsAtt.getColumn(4).width = 22;
  wsAtt.getColumn(5).width = 28;

  // Freeze the header row (row 7)
  wsAtt.views = [{ state: 'frozen', ySplit: 7 }];

  // ========== Sheet 2: D1 DEC — TA Journal ==========
  const wsTa = workbook.addWorksheet(`D1 ${monthAbbr} ${yy}`);
  wsTa.getCell('A1').value = 'RailTel Corporation of India Ltd.';
  wsTa.getCell('A1').font = { name: 'Arial', size: 12, bold: true };
  wsTa.getCell('A2').value = 'Traveling Allowance Journal';
  wsTa.getCell('A2').font = { name: 'Arial', size: 12, bold: true };
  wsTa.getCell('A4').value = `Division/Dist. ${posting}...Headquarter at..${posting}.`;
  wsTa.getCell('A4').font = { name: 'Arial', size: 11 };
  wsTa.getCell('A5').value = `Journal of Duties Performed by MR..${name} ...for which allowance for. ${monthAbbr}.  ${yy} is Claimed`;
  wsTa.getCell('A5').font = { name: 'Arial', size: 11 };
  wsTa.getCell('A6').value = `DESIGNATION:-..${desig}`;
  wsTa.getCell('A6').font = { name: 'Arial', size: 11 };

  // Header rows
  const taHeader1 = wsTa.getRow(8);
  taHeader1.values = ['Sr.no', 'DATE', 'TRAIN NO', 'Time', 'Time', 'Station', '', 'KMS', 'Day/Night', 'Rate', 'Object to Journey'];
  styleHeaderRow(wsTa, 8, 1, 11);

  const taHeader2 = wsTa.getRow(9);
  taHeader2.values = ['', '', '', 'Left', 'Arrived', 'From', 'To', '', '%', '', ''];
  styleHeaderRow(wsTa, 9, 1, 11);

  // Data rows
  totals.days.forEach((d, i) => {
    const mode = (d.travelMode || 'bus').toUpperCase();
    const dep = timeObj(d.departureTime);
    const arr = timeObj(d.returnTime);
    const dest = (d.remarks || 'DUTY').toUpperCase();
    const kms = d.distanceKm || 0;
    const rate = d.da;

    // Outbound
    const outRow = wsTa.getRow(10 + i * 2);
    outRow.values = [i + 1, excelDate(d.date), mode, dep, arr, posting, dest, kms, 1, rate, d.remarks || 'DUTY'];
    outRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
    });

    // Return
    const retRow = wsTa.getRow(11 + i * 2);
    retRow.values = ['', excelDate(d.date), mode, dep, arr, dest, posting, '', '', '', ''];
    retRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
    });
  });

  // Total row
  const totalRowIdx = 10 + totals.days.length * 2;
  const totalRow = wsTa.getRow(totalRowIdx);
  totalRow.values = [null, null, null, null, null, null, null, null, 'Total', totals.taTotal + totals.daTotal, null];
  totalRow.getCell(9).font = { name: 'Arial', size: 11, bold: true };
  totalRow.getCell(10).font = { name: 'Arial', size: 11, bold: true };

  // Certification text
  const certStart = totalRowIdx + 2;
  wsTa.getCell(`A${certStart}`).value = `I hereby certify that the above mentioned shri ${employee.fullName} ...was absent on duty from this headquarters station during the period charged for in this bill`;
  wsTa.getCell(`A${certStart}`).font = { name: 'Arial', size: 11 };
  wsTa.getCell(`A${certStart + 1}`).value = 'on RailTel business and that the officer performed the journey by Rail/sea/Road/air and was allowed / not allowed free pass or locomotion at the';
  wsTa.getCell(`A${certStart + 1}`).font = { name: 'Arial', size: 11 };
  wsTa.getCell(`A${certStart + 2}`).value = 'expensed Government local fund or indian state.';
  wsTa.getCell(`A${certStart + 2}`).font = { name: 'Arial', size: 11 };
  wsTa.getCell(`A${certStart + 4}`).value = 'I certify that no TA/DA or any other remuneration has drawn from any other source in respect of the journeys performed on duty pass and also';
  wsTa.getCell(`A${certStart + 4}`).font = { name: 'Arial', size: 11 };
  wsTa.getCell(`A${certStart + 5}`).value = 'for the halfs for witch TA/DA has been claimed in this.';
  wsTa.getCell(`A${certStart + 5}`).font = { name: 'Arial', size: 11 };

  // TA Journal column widths
  wsTa.getColumn(1).width = 8;
  wsTa.getColumn(2).width = 10;
  wsTa.getColumn(3).width = 10;
  wsTa.getColumn(4).width = 8;
  wsTa.getColumn(5).width = 8;
  wsTa.getColumn(6).width = 14;
  wsTa.getColumn(7).width = 14;
  wsTa.getColumn(8).width = 6;
  wsTa.getColumn(9).width = 8;
  wsTa.getColumn(10).width = 8;
  wsTa.getColumn(11).width = 28;

  // ========== Sheet 3: Contingent Bill (C DEC style) ==========
  const wsCb = workbook.addWorksheet(`C ${monthAbbr} ${yy}`);
  wsCb.getCell('A1').value = 'RailTel Corporation of India Ltd. Mahalaxmi Mumbai';
  wsCb.getCell('A1').font = { name: 'Arial', size: 12, bold: true };
  wsCb.getCell('B1').value = 'Contingent Bill';
  wsCb.getCell('B1').font = { name: 'Arial', size: 12, bold: true };
  wsCb.getCell('A3').value = `MONTH-  ${monthAbbr}, ${yy}`;
  wsCb.getCell('A3').font = { name: 'Arial', size: 11 };
  wsCb.getCell('A4').value = `NAME- ${name}`;
  wsCb.getCell('A4').font = { name: 'Arial', size: 11 };
  wsCb.getCell('A5').value = `HQ:-${posting}`;
  wsCb.getCell('A5').font = { name: 'Arial', size: 11 };

  // CB Header
  const cbHeader = wsCb.getRow(7);
  cbHeader.values = ['Sr.no', 'Date', 'From', 'To', 'Distance', 'Ticket no', 'Report', '', '', '', 'Pay'];
  styleHeaderRow(wsCb, 7, 1, 11);

  // CB Data rows
  totals.days.forEach((d, i) => {
    const mode = (d.travelMode || 'bus').toUpperCase().replace('LOCAL_CONVEYANCE', 'LOCAL CONV,');
    const report = d.remarks || 'DUTY';
    const pay = d.ta + d.da;

    // Outbound
    const outRow = wsCb.getRow(8 + i * 2);
    outRow.values = ['', '', i + 1, excelDate(d.date), posting, d.remarks ? d.remarks.toUpperCase() : 'DUTY', d.distanceKm || '', mode, report, '', '', pay];
    outRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
    });

    // Return
    const retRow = wsCb.getRow(9 + i * 2);
    retRow.values = ['', '', '', excelDate(d.date), d.remarks ? d.remarks.toUpperCase() : 'DUTY', posting, d.distanceKm || '', mode, '', '', '', ''];
    retRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
    });
  });

  // Total row
  const cbTotalRow = wsCb.getRow(8 + totals.days.length * 2);
  cbTotalRow.values = ['', '', '', 'TOTAL =', '', '', '', '', '', '', totals.taTotal + totals.daTotal + totals.conveyanceTotal + totals.mobileTotal + totals.hotelTotal];
  cbTotalRow.getCell(4).font = { name: 'Arial', size: 11, bold: true };
  cbTotalRow.getCell(11).font = { name: 'Arial', size: 11, bold: true };

  // CB column widths
  wsCb.getColumn(1).width = 6;
  wsCb.getColumn(2).width = 6;
  wsCb.getColumn(3).width = 6;
  wsCb.getColumn(4).width = 10;
  wsCb.getColumn(5).width = 14;
  wsCb.getColumn(6).width = 10;
  wsCb.getColumn(7).width = 10;
  wsCb.getColumn(8).width = 10;
  wsCb.getColumn(9).width = 24;
  wsCb.getColumn(10).width = 6;
  wsCb.getColumn(11).width = 10;

  // ========== Sheet 4: DA Calculation ==========
  const wsDa = workbook.addWorksheet('DA');
  wsDa.getCell('A1').value = 'RailTel TA/DA Report — DA Calculation Sheet';
  wsDa.getCell('A1').font = { name: 'Arial', size: 12, bold: true };
  wsDa.getCell('A2').value = `Employee: ${employee.fullName}  |  Month: ${longMonth}`;
  wsDa.getCell('A2').font = { name: 'Arial', size: 11 };

  // DA Header
  const daHeader = wsDa.getRow(4);
  daHeader.values = ['S.No', 'Date', 'Hours Out', 'DA %', 'DA Amount (₹)', 'Remarks'];
  styleHeaderRow(wsDa, 4, 1, 6);

  // DA Data rows
  totals.days.forEach((d, i) => {
    const dateObj = new Date(d.date + 'T00:00:00');
    const dateStr = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const bracket = d.hoursOutside < 3 ? '30%' : d.hoursOutside <= 12 ? '70%' : '100%';

    const row = wsDa.getRow(5 + i);
    row.values = [i + 1, dateStr, d.hoursOutside, bracket, d.da, d.remarks || ''];
    row.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11 };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });
  });

  // DA Total row
  const daTotalRow = wsDa.getRow(5 + totals.days.length);
  daTotalRow.values = ['', '', '', 'TOTAL DA', totals.daTotal, ''];
  daTotalRow.getCell(4).font = { name: 'Arial', size: 11, bold: true };
  daTotalRow.getCell(5).font = { name: 'Arial', size: 11, bold: true };

  // DA column widths
  wsDa.getColumn(1).width = 6;
  wsDa.getColumn(2).width = 10;
  wsDa.getColumn(3).width = 10;
  wsDa.getColumn(4).width = 8;
  wsDa.getColumn(5).width = 14;
  wsDa.getColumn(6).width = 25;

  // Apply borders to DA data range (header + data + total)
  const daDataEndRow = 4 + totals.days.length + 1;
  applyThinBorders(wsDa, 4, 1, daDataEndRow, 6);

  // Generate and download
  workbook.xlsx.writeBuffer().then((buffer) => {
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${employee.fullName.replace(/\s+/g, '_')}_${month}_TA_DA.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  });
}
