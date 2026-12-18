const toNum = (val) => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function calculateFuelReport(data) {
  const openingBowser = toNum(data.openingBowser);
  const openingLubcon = toNum(data.openingLubcon);
  const openingOctavus = toNum(data.openingOctavus);
  const openingAirfield = toNum(data.openingAirfield);

  const totalOpening =
    openingBowser + openingLubcon + openingOctavus + openingAirfield;

  // Vendor Allocation & optional initial offset already drawn
  const allocationQty = data.hasAllocation ? toNum(data.allocationQty) : 0;
  const initialOffsetQty = data.hasAllocation ? toNum(data.initialOffsetQty) : 0;
  const netAllocation = allocationQty - initialOffsetQty;

  const lubconAlloc = data.allocationAccount === 'lubcon' ? netAllocation : 0;
  const octavusAlloc = data.allocationAccount === 'octavus' ? netAllocation : 0;
  const airfieldAlloc = data.allocationAccount === 'airfield' ? netAllocation : 0;
  const bowserDirectAlloc = data.allocationAccount === 'bowser' ? netAllocation : 0;

  // Fuel collected in bits by the bowser from vendors
  const drawnFromLubcon = toNum(data.drawnFromLubcon);
  const drawnFromOctavus = toNum(data.drawnFromOctavus);
  const drawnFromAirfield = toNum(data.drawnFromAirfield);
  const totalDrawnToBowser =
    drawnFromLubcon + drawnFromOctavus + drawnFromAirfield + bowserDirectAlloc;

  // Aircraft fuelings
  const validFuelings = (data.fuelings || []).filter(
    (entry) => toNum(entry.liters) > 0 || entry.aircraft.trim() !== ''
  );
  const totalConsumption = validFuelings.reduce(
    (sum, entry) => sum + toNum(entry.liters),
    0
  );

  // End-of-month water check accumulated losses
  const waterCheckLoss = data.hasWaterCheck ? toNum(data.waterCheckLoss) : 0;

  // Dead stock
  const deadStockMercedes = toNum(data.deadStockMercedes);
  const deadStockVolvo = toNum(data.deadStockVolvo);
  const totalDeadStock = deadStockMercedes + deadStockVolvo;

  // Closing balances
  const closingLubcon = openingLubcon + lubconAlloc - drawnFromLubcon;
  const closingOctavus = openingOctavus + octavusAlloc - drawnFromOctavus;
  const closingAirfield = openingAirfield + airfieldAlloc - drawnFromAirfield;

  const grossClosingBowser =
    openingBowser + totalDrawnToBowser - totalConsumption - waterCheckLoss;
  const closingBowserNet = grossClosingBowser - totalDeadStock;

  const totalClosing =
    closingLubcon +
    closingOctavus +
    closingAirfield +
    closingBowserNet +
    totalDeadStock;

  const reorderLevel = toNum(data.reorderLevel);
  const warnings = [];
  const errors = [];

  if (closingLubcon < 0) errors.push('Lubcon balance cannot be negative.');
  if (closingOctavus < 0) errors.push('Octavus balance cannot be negative.');
  if (closingAirfield < 0) errors.push('Airfield balance cannot be negative.');
  if (closingBowserNet < 0) {
    errors.push(
      'Current Unit Bowser balance is negative after consumption, losses, and dead stock.'
    );
  }
  if (errors.length === 0 && reorderLevel > 0 && totalClosing <= reorderLevel) {
    warnings.push(
      `Low stock alert: Total Stock (${totalClosing.toLocaleString()}L) is at or below Re-order Level (${reorderLevel.toLocaleString()}L).`
    );
  }

  return {
    openingBowser,
    openingLubcon,
    openingOctavus,
    openingAirfield,
    totalOpening,
    allocationQty,
    initialOffsetQty,
    drawnFromLubcon,
    drawnFromOctavus,
    drawnFromAirfield,
    totalConsumption,
    validFuelings,
    waterCheckLoss,
    deadStockMercedes,
    deadStockVolvo,
    closingLubcon,
    closingOctavus,
    closingAirfield,
    closingBowserNet,
    grossClosingBowser,
    totalClosing,
    reorderLevel,
    warnings,
    errors,
  };
}