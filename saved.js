export const SAVED_KEY = 'swoc-issue-finder.saved.v1';
const storage = () => globalThis.localStorage;

export function compactIssue(issue) {
  if (!issue || typeof issue.title !== 'string' || !issue.title.trim() ||
      typeof issue.html_url !== 'string' ||
      !/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/\d+$/.test(issue.html_url)) return null;
  const string = value => typeof value === 'string' ? value : '';
  return {
    title: issue.title.slice(0, 500), html_url: issue.html_url,
    repository: string(issue.repository), language: string(issue.language),
    updated_at: string(issue.updated_at),
    comments: Number.isInteger(issue.comments) && issue.comments >= 0 ? issue.comments : 0,
    beginner: Boolean(issue.beginner),
    labels: (Array.isArray(issue.labels) ? issue.labels : [])
      .map(label => string(typeof label === 'string' ? label : label?.name)).filter(Boolean).slice(0, 30)
  };
}

export function loadSaved(getStorage = storage) {
  try {
    const value = JSON.parse(getStorage()?.getItem(SAVED_KEY) ?? '[]');
    return Array.isArray(value) ? value.map(compactIssue).filter(Boolean) : [];
  } catch { return []; }
}
export function persistSaved(items, getStorage = storage) {
  try {
    const target = getStorage();
    if (!target) return false;
    target.setItem(SAVED_KEY, JSON.stringify(items.map(compactIssue).filter(Boolean)));
    return true;
  } catch { return false; }
}
export function toggleSaved(items, issue) {
  const compact = compactIssue(issue);
  if (!compact) return items;
  return items.some(item => item.html_url === compact.html_url)
    ? items.filter(item => item.html_url !== compact.html_url) : [...items, compact];
}

export function changeSaved(items, issue, getStorage = storage) {
  let current = items;
  try {
    const target = getStorage();
    if (target) {
      const raw = target.getItem(SAVED_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) current = parsed.map(compactIssue).filter(Boolean);
      }
    }
  } catch { /* Retain the in-memory list when storage is unavailable. */ }
  const updated = toggleSaved(current, issue);
  return { items: updated, persisted: persistSaved(updated, getStorage) };
}
