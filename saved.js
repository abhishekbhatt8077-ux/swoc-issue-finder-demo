const key = 'swoc-issue-finder.saved.v1';
const storage = () => globalThis.localStorage;
export function loadSaved(getStorage = storage) {
  try {
    const value = JSON.parse(getStorage()?.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter(item => typeof item?.html_url === 'string' &&
      /^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/\d+$/.test(item.html_url)) : [];
  } catch { return []; }
}
export function persistSaved(items, getStorage = storage) {
  try {
    const target = getStorage();
    if (!target) return false;
    target.setItem(key, JSON.stringify(items));
    return true;
  } catch { return false; }
}
export function toggleSaved(items, issue) {
  return items.some(item => item.html_url === issue.html_url)
    ? items.filter(item => item.html_url !== issue.html_url) : [...items, issue];
}
