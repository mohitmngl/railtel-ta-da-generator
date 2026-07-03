import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, PageBreak } from 'docx';

function getIndianAmountWords(amount) {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(n) {
    let words = '';
    if (n >= 100) { words += ones[Math.floor(n / 100)] + ' Hundred '; n %= 100; }
    if (n >= 20) { words += tens[Math.floor(n / 10)] + ' '; n %= 10; }
    if (n > 0) words += ones[n] + ' ';
    return words;
  }

  if (amount === 0) return 'Zero';
  let words = '';
  if (amount >= 10000000) { words += convertChunk(Math.floor(amount / 10000000)) + 'Crore '; amount %= 10000000; }
  if (amount >= 100000) { words += convertChunk(Math.floor(amount / 100000)) + 'Lakh '; amount %= 100000; }
  if (amount >= 1000) { words += convertChunk(Math.floor(amount / 1000)) + 'Thousand '; amount %= 1000; }
  if (amount > 0) words += convertChunk(amount);
  return words.trim();
}

export function exportWord(employee, month, totals, rateConfig) {
  const monthLabel = new Date(month + '-01').toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const amountWords = getIndianAmountWords(totals.grandTotal);
  const nhphEntries = totals.days.filter(d => d.holiday).map(d => {
    const dateObj = new Date(d.date + 'T00:00:00');
    return dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }).join(', ');

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1000, bottom: 1000, left: 1200, right: 1200 },
        },
      },
      children: [
        // Header
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: 'रेलटेल / RAILTEL', bold: true, size: 28, font: 'Arial' }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: 'A Government of India Undertaking', size: 20, font: 'Arial' }),
          ],
          spacing: { after: 200 },
        }),

        // Agency & Employee Info
        new Paragraph({
          children: [
            new TextRun({ text: 'AGENCY NAME:  ', bold: true }),
            new TextRun({ text: 'T&M SERVICES CONSULTING PVT LTD', size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'EMPLOYEE NAME:  ', bold: true }),
            new TextRun({ text: employee.fullName.toUpperCase(), size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'DESIGNATION:  ', bold: true }),
            new TextRun({ text: employee.designation.toUpperCase(), size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'PLACE OF POSTING:  ', bold: true }),
            new TextRun({ text: employee.placeOfPosting.toUpperCase(), size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'DATE OF JOINING IN RAILTEL:  ', bold: true }),
            new TextRun({ text: employee.dateOfJoining, size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'DATE OF BIRTH:  ', bold: true }),
            new TextRun({ text: employee.dateOfBirth, size: 20 }),
          ],
          spacing: { after: 200 },
        }),

        // Certification
        new Paragraph({
          children: [
            new TextRun({ text: `Claims for reimbursement for TA, DA, Conveyance etc. for the month of ${monthLabel} are attached for release for payment. The claims at a glance are as under:`, size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `NH/PH is allowed @ Rs. ${rateConfig.nhphPerDay}/- for working on 3 National Holidays and on Public Holidays (PH as circulated by RailTel for the year ${new Date(month + '-01').getFullYear()})`, size: 20 }),
          ],
          spacing: { after: 100 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'It is Certified that TADA claims movement have been verified as per the Mobi app recording.', size: 20 }),
            new TextRun({ text: '     All the above claims are as per Movement recorded in Mobi app System', size: 20 }),
          ],
          spacing: { after: 200 },
        }),

        // Signature blocks
        new Paragraph({
          children: [
            new TextRun({ text: 'Checked and verified', bold: true, size: 20 }),
            new TextRun({ text: '     Outsource Employee\'s Controlling Officer', bold: true, size: 20 }),
          ],
          spacing: { after: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Signature & Date', size: 18 }),
            new TextRun({ text: '          Name, Sign & Date', size: 18 }),
          ],
          spacing: { after: 300 },
        }),

        // Summary Table
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            ...(['TA DA', 'Conveyance (including travelling expenses, road mileage etc.)', 'Mobile',
                 'Hotel', 'Birthday', 'NH/PH (indicate the dates)'].map(label => {
              let val = 0;
              let suffix = '';
              if (label === 'TA DA') { val = totals.taTotal + totals.daTotal; }
              else if (label.startsWith('Conveyance')) { val = totals.conveyanceTotal; }
              else if (label === 'Mobile') { val = totals.mobileTotal; }
              else if (label === 'Hotel') { val = totals.hotelTotal; suffix = totals.hotelTotal > 0 ? `/${totals.hotelTotal}` : ''; }
              else if (label === 'Birthday') { val = totals.birthdayTotal; }
              else if (label.startsWith('NH/PH')) { val = totals.nhphTotal; suffix = nhphEntries ? ` (${nhphEntries})` : ''; }

              return new TableRow({
                children: [
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: label, size: 20 })] })],
                    width: { size: 75, type: WidthType.PERCENTAGE },
                  }),
                  new TableCell({
                    children: [new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [new TextRun({ text: val > 0 ? `${val}/-${suffix}` : suffix || '', size: 20 })]
                    })],
                    width: { size: 25, type: WidthType.PERCENTAGE },
                  }),
                ],
              });
            })),
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: 'TOTAL AMOUNT', bold: true, size: 20 })] })],
                }),
                new TableCell({
                  children: [new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [new TextRun({ text: `${totals.grandTotal}/-`, bold: true, size: 20 })]
                  })],
                }),
              ],
            }),
          ],
        }),

        new Paragraph({ spacing: { after: 100 }, children: [] }),
        new Paragraph({
          children: [
            new TextRun({ text: 'IN WORDS', bold: true, size: 20 }),
            new TextRun({ text: `     ${amountWords.toUpperCase()} ONLY`, size: 20 }),
          ],
          spacing: { after: 300 },
        }),

        // Footer with employee name
        new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [
            new TextRun({ text: employee.fullName.toUpperCase(), bold: true, size: 20 }),
          ],
          spacing: { after: 50 },
        }),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [
            new TextRun({ text: employee.empCode || '', size: 18 }),
          ],
        }),
      ],
    }],
  });

  return Packer.toBlob(doc).then(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${employee.fullName.replace(/\s+/g, '_')}_${month}_TA_DA.docx`;
    a.click();
    URL.revokeObjectURL(url);
  });
}
