const MONTHS_UPPER = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

const MONTHS_TITLE = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatReportDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const shortYear = String(year).slice(-2);
  return `${String(day).padStart(2, '0')} ${MONTHS_UPPER[month - 1]} ${shortYear}`;
}

export function formatMonthShort(isoDate) {
  if (!isoDate) return '';
  const [year, month] = isoDate.split('-').map(Number);
  if (!year || !month) return '';
  return `${MONTHS_TITLE[month - 1]} ${String(year).slice(-2)}`;
}

function fmtLiters(value) {
  if (!value || value === 0) return 'Nil';
  return `${Number(value).toLocaleString('en-US')}L`;
}

export function formatWhatsAppReport(data, calc) {
  const dateStr = formatReportDate(data.reportDate);
  const greeting = (data.greeting || 'Evening sir.').trim();
  const closingText = (data.closingText || 'Grateful sir.').trim();
  const unitName = (data.unitName || '301 HAG Lagos').trim();
  const fuelType = (data.fuelType || 'JET A-1').trim();
  const tankCapacity = (data.tankCapacity || 'Nil').trim();
  const duesIn = (data.duesIn || 'Nil.').trim();

  // Section 3: Received from vendor
  let vendorReceivedLine = 'Nil';
  if (data.hasAllocation && calc.allocationQty > 0) {
    const parts = [
      `${calc.allocationQty.toLocaleString('en-US')}L`,
      (data.allocationVendorName || '').trim(),
      data.allocationRef?.trim() ? `REF ${data.allocationRef.trim()}` : '',
      data.allocationDtg?.trim() ? `DTG ${data.allocationDtg.trim()}` : '',
    ].filter(Boolean);
    vendorReceivedLine = `(${parts.join(' ')})`;
  }

  // Section 5: Receiving AC Capt or pilot
  let receivingSection = '5. *Receiving AC Capt or pilot:* = Nil';
  if (calc.validFuelings.length > 0) {
    const fuelingLines = calc.validFuelings.map((item, idx) => {
      const letter = String.fromCharCode(97 + idx);
      const aircraft = item.aircraft.trim() || 'Aircraft';
      const liters = fmtLiters(Number(item.liters));
      const pilot = item.pilot.trim() ? ` (${item.pilot.trim()})` : '';
      return `       ${letter}. ${aircraft} = ${liters}${pilot}`;
    });
    receivingSection = `5. *Receiving AC Capt or pilot:* =\n${fuelingLines.join('\n')}`;
  }

  // Optional notes between section 5 and 6
  const notes = [];
  if (data.hasAllocation && calc.initialOffsetQty > 0) {
    const vendorName = (data.allocationVendorName || 'Vendor').trim();
    notes.push(
      `NB: ${calc.initialOffsetQty.toLocaleString('en-US')}L initial received from ${vendorName}`
    );
  }
  if (data.hasWaterCheck && calc.waterCheckLoss > 0) {
    const monthLabel =
      (data.waterCheckMonth || '').trim() || formatMonthShort(data.reportDate);
    notes.push(
      `NOTE: Accumulated losses for the month of ${monthLabel} is ${calc.waterCheckLoss.toLocaleString('en-US')}L`
    );
  }
  const notesBlock = notes.length > 0 ? `\n\n${notes.join('\n')}` : '';

  const lines = [
    greeting,
    '',
    `*JET A-1 UPDATE AS AT ${dateStr}*`,
    `*Unit: ${unitName}*`,
    `*Fuel Type: ${fuelType}*`,
    '',
    `1. *Capacity of Tanks:* ${tankCapacity}`,
    '2. *Opening Balance:*',
    `       a. *Unit Bowser Bal* = ${fmtLiters(calc.openingBowser)}`,
    `       b. *Lubcon Bal* = ${fmtLiters(calc.openingLubcon)}`,
    `       c. *Octavus Bal:* ${fmtLiters(calc.openingOctavus)}`,
    `       d. *Total Opening Stock Bal* = ${fmtLiters(calc.totalOpening)}`,
    '',
    `3. *Received from vendor:* = ${vendorReceivedLine}`,
    '',
    `4. *Consumption of the Day* = ${fmtLiters(calc.totalConsumption)}`,
    '',
    `${receivingSection}${notesBlock}`,
    '',
    '6. *Current Holding:*',
    `       a. *Lubcon Bal* = ${fmtLiters(calc.closingLubcon)}`,
    `       b. *Airfield Bal:* ${fmtLiters(calc.closingAirfield)}`,
    `       c. *Octavus Bal:* ${fmtLiters(calc.closingOctavus)}`,
    `       d. *Unit Bowser Bal* = ${fmtLiters(calc.closingBowserNet)}`,
    `       e. *Dead Stock Mercedes* = ${fmtLiters(calc.deadStockMercedes)}`,
    `       f. *Dead Stock Volvo* = ${fmtLiters(calc.deadStockVolvo)}`,
    `       g. *Total Stock* = ${fmtLiters(calc.totalClosing)}`,
    '',
    `7. *Re-order Level:* ${fmtLiters(calc.reorderLevel)}`,
    '',
    `8. *Dues In:* ${duesIn}`,
    '',
    '9. *No of Bowsers: (2)*',
    '       *Capacity and Conditions:*',
    `       a. *Actros Mercedes Benz (33,000L):* ${data.bowserMercedesStatus}`,
    `       b. *Volvo (10,000L):* ${data.bowserVolvoStatus}`,
    '',
    closingText,
  ];

  return lines.join('\n');
}

export function formatComdReport(data, calc) {
  const dateStr = formatReportDate(data.reportDate);
  const greeting = (data.greeting || 'Evening sir.').trim();
  const closingText = (data.closingText || 'Grateful sir.').trim();
  const duesIn = (data.duesIn || 'Nil').trim().replace(/\.$/, '');

  // Item 5: Total Qty issued (+ aircraft lines without pilot name)
  let issuedSection = `5. *Total Qty issued* = ${fmtLiters(calc.totalConsumption)}`;
  if (calc.validFuelings.length > 0) {
    const fuelingLines = calc.validFuelings.map((item, idx) => {
      const letter = String.fromCharCode(97 + idx);
      const aircraft = item.aircraft.trim() || 'Aircraft';
      const liters = fmtLiters(Number(item.liters));
      return `       ${letter}. ${aircraft} = ${liters}`;
    });
    issuedSection += `\n\n${fuelingLines.join('\n')}`;
  }

  // Conditional notes between Item 5 and Item 6
  const notes = [];

  if (calc.drawnFromLubcon > 0) {
    notes.push(
      `Note: QTY ${calc.drawnFromLubcon.toLocaleString('en-US')}L received from Lubcon into own Bowser`
    );
  }
  if (calc.drawnFromOctavus > 0) {
    notes.push(
      `Note: QTY ${calc.drawnFromOctavus.toLocaleString('en-US')}L received from Octavus into own Bowser`
    );
  }
  if (calc.drawnFromAirfield > 0) {
    notes.push(
      `Note: QTY ${calc.drawnFromAirfield.toLocaleString('en-US')}L received from Airfield into own Bowser`
    );
  }

  if (data.hasAllocation && calc.allocationQty > 0) {
    const parts = [
      `Qty ${calc.allocationQty.toLocaleString('en-US')}L Allocated through`,
      (data.allocationVendorName || 'Vendor').trim(),
      data.allocationRef?.trim() ? `REF ${data.allocationRef.trim()}` : '',
      data.allocationDtg?.trim() ? `DTG ${data.allocationDtg.trim()}` : '',
    ].filter(Boolean);
    notes.push(`NOTE: ${parts.join(' ')}`);
  }

  if (data.hasWaterCheck && calc.waterCheckLoss > 0) {
    const monthLabel =
      (data.waterCheckMonth || '').trim() || formatMonthShort(data.reportDate);
    notes.push(
      `NOTE: Accumulated losses for the month of ${monthLabel} is ${calc.waterCheckLoss.toLocaleString('en-US')}L`
    );
  }

  const notesBlock = notes.length > 0 ? `\n\n${notes.join('\n')}` : '';

  const lines = [
    greeting,
    '',
    `*JET A-1 STOCK BAL - ${dateStr}*`,
    '',
    `1. *Opening Stock Balance in Bowser* = ${fmtLiters(calc.openingBowser)}`,
    '',
    `2. *Opening Stock Balance at Lubcon* = ${fmtLiters(calc.openingLubcon)}`,
    '',
    `3. *Opening Stock Balance at Octavus:* ${fmtLiters(calc.openingOctavus)}`,
    '',
    `4. *Total Opening Stock Balance* = ${fmtLiters(calc.totalOpening)}`,
    '',
    `${issuedSection}${notesBlock}`,
    '',
    `6. *Bal in Bowser:* = ${fmtLiters(calc.grossClosingBowser)}`,
    '',
    `7. *Lubcon Bal* = ${fmtLiters(calc.closingLubcon)}`,
    '',
    `8. *Airfield Bal:* ${fmtLiters(calc.closingAirfield)}`,
    '',
    `9. *Octavus Bal:* ${fmtLiters(calc.closingOctavus)}`,
    '',
    `10. *Dues In:* ${duesIn}`,
    '',
    `11. *Total Closing Stock Balance* = ${fmtLiters(calc.totalClosing)}`,
    '',
    closingText,
  ];

  return lines.join('\n');
}