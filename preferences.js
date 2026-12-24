const key = 'swoc-issue-finder.preferences.v1';
const defaultStorage = () => globalThis.localStorage;

export function loadPreferences(getStorage = defaultStorage) {
  try {
    const value = JSON.parse(getStorage()?.getItem(key) ?? '{}');
    return {
      repos: typeof value?.repos === 'string' ? value.repos : '',
      skills: typeof value?.skills === 'string' ? value.skills : ''
    };
  } catch {
    return { repos: '', skills: '' };
  }
}

export function savePreferences({ repos, skills }, getStorage = defaultStorage) {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify({ repos, skills }));
    return true;
  } catch {
    return false;
  }
}
