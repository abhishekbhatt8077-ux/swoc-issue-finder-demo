const key = 'swoc-issue-finder.theme.v1';
export function resolveTheme(preference, systemDark) {
  return preference === 'dark' || preference === 'light' ? preference : systemDark ? 'dark' : 'light';
}
export function loadTheme(getStorage = () => globalThis.localStorage) {
  try {
    const value = getStorage()?.getItem(key);
    return value === 'dark' || value === 'light' ? value : 'system';
  } catch { return 'system'; }
}
export function saveTheme(value, getStorage = () => globalThis.localStorage) {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch { return false; }
}
