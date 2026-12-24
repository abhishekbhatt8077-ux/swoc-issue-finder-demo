export function searchUrl(base, repos, skills) {
  const url = new URL(base);
  url.searchParams.delete('repos');
  url.searchParams.delete('skills');
  if (repos.trim()) url.searchParams.set('repos', repos.trim());
  if (skills.trim()) url.searchParams.set('skills', skills.trim());
  return url.href;
}
export function readSearchUrl(base) {
  const params = new URL(base).searchParams;
  if (!params.has('repos') && !params.has('skills')) return null;
  return { repos: params.get('repos') ?? '', skills: params.get('skills') ?? '' };
}

export async function copySearchLink(url, clipboard) {
  try {
    if (!clipboard?.writeText) return false;
    await clipboard.writeText(url);
    return true;
  } catch { return false; }
}

export function focusResults(heading) {
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start' });
}
