import { calculateFuelReport } from './calculator.js';
import {formatWhatsAppReport,formatComdReport,formatMonthShort,} from './formatter.js';
import {
  loadHistory,
  saveReportToHistory,
  deleteHistoryItem,
  getLatestReport,
} from './storage.js';

const PRESETS = {
  noFueling: {
    reportDate: '2026-12-13',
    openingBowser: 24161,
    openingLubcon: 185000,
    openingOctavus: 0,
    openingAirfield: 0,
    hasAllocation: false,
    drawnFromLubcon: 15000,
    drawnFromOctavus: 0,
    drawnFromAirfield: 0,
    fuelings: [],
    hasWaterCheck: false,
    waterCheckLoss: 0,
    deadStockMercedes: 2000,
    deadStockVolvo: 1000,
    reorderLevel: 100000,
  },
  fueling: {
    reportDate: '2026-12-16',
    openingBowser: 26486,
    openingLubcon: 170000,
    openingOctavus: 0,
    openingAirfield: 0,
    hasAllocation: false,
    drawnFromLubcon: 0,
    drawnFromOctavus: 0,
    drawnFromAirfield: 0,
    fuelings: [
      { aircraft: 'NAF 039 DO 228', liters: 600, pilot: 'Flt Lt FC Chuwang' },
    ],
    hasWaterCheck: false,
    waterCheckLoss: 0,
    deadStockMercedes: 2000,
    deadStockVolvo: 1000,
    reorderLevel: 100000,
  },
  waterCheck: {
    reportDate: '2026-11-30',
    openingBowser: 28370,
    openingLubcon: 195000,
    openingOctavus: 0,
    openingAirfield: 0,
    hasAllocation: false,
    drawnFromLubcon: 0,
    drawnFromOctavus: 0,
    drawnFromAirfield: 0,
    fuelings: [
      { aircraft: 'NAF 918 C-130H', liters: 3700, pilot: 'Sqn Ldr M Adamu' },
    ],
    hasWaterCheck: true,
    waterCheckLoss: 187,
    waterCheckMonth: 'Nov 26',
    deadStockMercedes: 2000,
    deadStockVolvo: 1000,
    reorderLevel: 100000,
  },
  allocation: {
    reportDate: '2026-10-23',
    openingBowser: 4820,
    openingLubcon: 1900,
    openingOctavus: 0,
    openingAirfield: 0,
    hasAllocation: true,
    allocationQty: 300000,
    allocationAccount: 'lubcon',
    allocationVendorName: 'Lubcon Aero Ltd',
    allocationRef: 'LOG/442',
    allocationDtg: '231712 A Oct 26',
    initialOffsetQty: 5000,
    drawnFromLubcon: 0,
    drawnFromOctavus: 0,
    drawnFromAirfield: 0,
    fuelings: [],
    hasWaterCheck: false,
    waterCheckLoss: 0,
    deadStockMercedes: 2000,
    deadStockVolvo: 1000,
    reorderLevel: 100000,
  },
};

const el = (id) => document.getElementById(id);
let activeTab = 'hq';

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createFuelingRow(entry = { aircraft: '', liters: '', pilot: '' }) {
  const row = document.createElement('div');
  row.className = 'fueling-row';
  row.innerHTML = `
    <label>
      Aircraft / Tail No.
      <input type="text" class="f-aircraft" placeholder="e.g. NAF 039 DO 228" value="${entry.aircraft}">
    </label>
    <label>
      Qty (L)
      <input type="number" class="f-liters" min="0" step="1" placeholder="600" value="${entry.liters}">
    </label>
    <label>
      Capt / Pilot Name
      <input type="text" class="f-pilot" placeholder="e.g. Flt Lt FC Chuwang" value="${entry.pilot}">
    </label>
    <button type="button" class="btn btn-danger remove-row" aria-label="Remove aircraft">&times;</button>
  `;

  row.querySelector('.remove-row').addEventListener('click', () => {
    row.remove();
    updatePreview();
  });

  row.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', updatePreview);
  });

  el('fuelingList').appendChild(row);
}

function readFormData() {
  const fuelings = Array.from(document.querySelectorAll('.fueling-row')).map(
    (row) => ({
      aircraft: row.querySelector('.f-aircraft').value,
      liters: row.querySelector('.f-liters').value,
      pilot: row.querySelector('.f-pilot').value,
    })
  );

  return {
    reportDate: el('reportDate').value,
    greeting: el('greeting').value,
    closingText: el('closingText').value,
    unitName: el('unitName').value,
    fuelType: el('fuelType').value,
    tankCapacity: el('tankCapacity').value,
    openingBowser: el('openingBowser').value,
    openingLubcon: el('openingLubcon').value,
    openingOctavus: el('openingOctavus').value,
    openingAirfield: el('openingAirfield').value,
    hasAllocation: el('hasAllocation').checked,
    allocationQty: el('allocationQty').value,
    allocationAccount: el('allocationAccount').value,
    allocationVendorName: el('allocationVendorName').value,
    allocationRef: el('allocationRef').value,
    allocationDtg: el('allocationDtg').value,
    initialOffsetQty: el('initialOffsetQty').value,
    drawnFromLubcon: el('drawnFromLubcon').value,
    drawnFromOctavus: el('drawnFromOctavus').value,
    drawnFromAirfield: el('drawnFromAirfield').value,
    fuelings,
    hasWaterCheck: el('hasWaterCheck').checked,
    waterCheckLoss: el('waterCheckLoss').value,
    waterCheckMonth: el('waterCheckMonth').value,
    deadStockMercedes: el('deadStockMercedes').value,
    deadStockVolvo: el('deadStockVolvo').value,
    reorderLevel: el('reorderLevel').value,
    duesIn: el('duesIn').value,
    bowserMercedesStatus: el('bowserMercedesStatus').value,
    bowserVolvoStatus: el('bowserVolvoStatus').value,
  };
}

function applyFormData(data) {
  el('reportDate').value = data.reportDate || todayIso();
  el('greeting').value = data.greeting || 'Evening sir.';
  el('closingText').value = data.closingText || 'Grateful sir.';
  el('unitName').value = data.unitName || '301 HAG Lagos';
  el('fuelType').value = data.fuelType || 'JET A-1';
  el('tankCapacity').value = data.tankCapacity || 'Nil';

  el('openingBowser').value = data.openingBowser ?? 0;
  el('openingLubcon').value = data.openingLubcon ?? 0;
  el('openingOctavus').value = data.openingOctavus ?? 0;
  el('openingAirfield').value = data.openingAirfield ?? 0;

  el('hasAllocation').checked = Boolean(data.hasAllocation);
  el('allocationFields').classList.toggle('hidden', !data.hasAllocation);
  el('allocationQty').value = data.allocationQty ?? 0;
  el('allocationAccount').value = data.allocationAccount || 'lubcon';
  el('allocationVendorName').value = data.allocationVendorName || 'Lubcon Aero Ltd';
  el('allocationRef').value = data.allocationRef || '';
  el('allocationDtg').value = data.allocationDtg || '';
  el('initialOffsetQty').value = data.initialOffsetQty ?? 0;

  el('drawnFromLubcon').value = data.drawnFromLubcon ?? 0;
  el('drawnFromOctavus').value = data.drawnFromOctavus ?? 0;
  el('drawnFromAirfield').value = data.drawnFromAirfield ?? 0;

  el('fuelingList').innerHTML = '';
  (data.fuelings || []).forEach((item) => createFuelingRow(item));

  el('hasWaterCheck').checked = Boolean(data.hasWaterCheck);
  el('waterCheckFields').classList.toggle('hidden', !data.hasWaterCheck);
  el('waterCheckLoss').value = data.waterCheckLoss ?? 0;
  el('waterCheckMonth').value =
    data.waterCheckMonth || formatMonthShort(el('reportDate').value);

  el('deadStockMercedes').value = data.deadStockMercedes ?? 2000;
  el('deadStockVolvo').value = data.deadStockVolvo ?? 1000;
  el('reorderLevel').value = data.reorderLevel ?? 100000;
  el('duesIn').value = data.duesIn || 'Nil.';
  el('bowserMercedesStatus').value = data.bowserMercedesStatus || '(S)';
  el('bowserVolvoStatus').value = data.bowserVolvoStatus || '(S)';

  updatePreview();
}

function updateBadge(data, calc) {
  const tags = [];
  if (data.hasAllocation && calc.allocationQty > 0) tags.push('Vendor Alloc.');
  if (calc.validFuelings.length > 0) tags.push('Fueling');
  if (data.hasWaterCheck && calc.waterCheckLoss > 0) tags.push('Water Check');
  el('reportTypeBadge').textContent =
    tags.length > 0 ? tags.join(' + ') : 'No Fueling';
}

function updatePreview() {
  const data = readFormData();
  const calc = calculateFuelReport(data);
  const reportText =
    activeTab === 'comd'
      ? formatComdReport(data, calc)
      : formatWhatsAppReport(data, calc);

  el('calcTotalOpening').textContent = `${calc.totalOpening.toLocaleString('en-US')}L`;
  el('calcConsumption').textContent =
    calc.totalConsumption > 0
      ? `${calc.totalConsumption.toLocaleString('en-US')}L`
      : 'Nil';

  const bowserDisplay =
    activeTab === 'comd' ? calc.grossClosingBowser : calc.closingBowserNet;
  el('statBowser').textContent = `${bowserDisplay.toLocaleString('en-US')}L`;
  el('statLubcon').textContent = `${calc.closingLubcon.toLocaleString('en-US')}L`;
  el('statTotal').textContent = `${calc.totalClosing.toLocaleString('en-US')}L`;

  el('previewTitle').textContent =
    activeTab === 'comd'
      ? 'WhatsApp Preview — Comd Report'
      : 'WhatsApp Preview — HQ Report';
  el('copyBtn').textContent =
    activeTab === 'comd' ? 'Copy Comd Report' : 'Copy HQ Report';

  const alertBox = el('alertBox');
  if (calc.errors.length > 0) {
    alertBox.className = 'alert-box alert-error';
    alertBox.textContent = calc.errors.join(' ');
  } else if (calc.warnings.length > 0) {
    alertBox.className = 'alert-box alert-warn';
    alertBox.textContent = calc.warnings.join(' ');
  } else {
    alertBox.className = 'alert-box hidden';
    alertBox.textContent = '';
  }

  updateBadge(data, calc);
  el('reportOutput').textContent = reportText;
}

function showToast(msg) {
  const toast = el('statusToast');
  toast.textContent = msg;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.textContent = '';
  }, 3200);
}

function renderHistory() {
  const history = loadHistory();
  const list = el('historyList');
  list.innerHTML = '';

  if (history.length === 0) {
    list.innerHTML =
      '<li class="empty-history">No saved reports yet. Save today\'s update to enable next-day carryover.</li>';
    return;
  }

  history.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <div>
        <strong>${item.date}</strong> &bull; Total: ${item.calc.totalClosing.toLocaleString('en-US')}L
        <span class="field-hint"> (Cons: ${item.calc.totalConsumption.toLocaleString('en-US')}L)</span>
      </div>
      <div class="history-actions">
        <button type="button" class="btn btn-secondary btn-sm load-item">Load</button>
        <button type="button" class="btn btn-danger btn-sm del-item">&times;</button>
      </div>
    `;

    li.querySelector('.load-item').addEventListener('click', () => {
      applyFormData(item.data);
      showToast(`Loaded report for ${item.date}.`);
    });

    li.querySelector('.del-item').addEventListener('click', () => {
      deleteHistoryItem(item.id);
      renderHistory();
      showToast(`Deleted report for ${item.date}.`);
    });

    list.appendChild(li);
  });
}

function init() {
  el('reportDate').value = todayIso();
  el('waterCheckMonth').value = formatMonthShort(el('reportDate').value);

  el('reportForm').addEventListener('input', updatePreview);
  el('reportForm').addEventListener('change', updatePreview);

  el('reportDate').addEventListener('change', () => {
    el('waterCheckMonth').value = formatMonthShort(el('reportDate').value);
    updatePreview();
  });

  el('hasAllocation').addEventListener('change', (e) => {
    el('allocationFields').classList.toggle('hidden', !e.target.checked);
    updatePreview();
  });

  el('hasWaterCheck').addEventListener('change', (e) => {
    el('waterCheckFields').classList.toggle('hidden', !e.target.checked);
    updatePreview();
  });

  el('addFuelingBtn').addEventListener('click', () => {
    createFuelingRow();
    updatePreview();
  });

  document.querySelectorAll('.chip[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS[btn.dataset.preset];
      if (preset) {
        applyFormData(preset);
        showToast(`Loaded sample: ${btn.textContent}`);
      }
    });

document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const isSelected = b.dataset.tab === activeTab;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-selected', String(isSelected));
      });
      updatePreview();
    });
  });
  });

  el('copyBtn').addEventListener('click', async () => {
    const text = el('reportOutput').textContent;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied formatted report to clipboard. Ready to paste in WhatsApp.');
    } catch {
      showToast('Clipboard blocked — select and copy the preview manually.');
    }
  });

  el('whatsappBtn').addEventListener('click', () => {
    const text = el('reportOutput').textContent;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  el('saveHistoryBtn').addEventListener('click', () => {
    const data = readFormData();
    const calc = calculateFuelReport(data);
    if (calc.errors.length > 0) {
      showToast('Fix balance errors before saving.');
      return;
    }
    saveReportToHistory({
      id: data.reportDate || todayIso(),
      date: data.reportDate || todayIso(),
      data,
      calc,
      reportText: formatWhatsAppReport(data, calc),
      savedAt: new Date().toISOString(),
    });
    renderHistory();
    showToast(`Saved report for ${data.reportDate}.`);
  });

  el('carryoverBtn').addEventListener('click', () => {
    const latest = getLatestReport();
    if (!latest) {
      showToast('No saved report found to carry over.');
      return;
    }
    applyFormData({
      reportDate: todayIso(),
      openingBowser: latest.calc.grossClosingBowser,
      openingLubcon: latest.calc.closingLubcon,
      openingOctavus: latest.calc.closingOctavus,
      openingAirfield: latest.calc.closingAirfield,
      deadStockMercedes: latest.calc.deadStockMercedes,
      deadStockVolvo: latest.calc.deadStockVolvo,
      reorderLevel: latest.calc.reorderLevel,
      bowserMercedesStatus: latest.data.bowserMercedesStatus,
      bowserVolvoStatus: latest.data.bowserVolvoStatus,
      fuelings: [],
      hasAllocation: false,
      hasWaterCheck: false,
    });
    showToast(`Carried over closing balances from ${latest.date}.`);
  });

  el('resetBtn').addEventListener('click', () => {
    applyFormData({ reportDate: todayIso(), fuelings: [] });
    showToast('Form reset.');
  });

  el('exportBtn').addEventListener('click', () => {
    const history = loadHistory();
    const blob = new Blob([JSON.stringify(history, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jet-a1-reports-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  renderHistory();
  updatePreview();
}

document.addEventListener('DOMContentLoaded', init);