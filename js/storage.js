const STORAGE_KEY = 'jetA1Reports_v1';

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReportToHistory(entry) {
  const history = loadHistory();
  const filtered = history.filter((item) => item.id !== entry.id);
  const updated = [entry, ...filtered].slice(0, 60);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteHistoryItem(id) {
  const updated = loadHistory().filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function getLatestReport() {
  const history = loadHistory();
  return history.length > 0 ? history[0] : null;
}