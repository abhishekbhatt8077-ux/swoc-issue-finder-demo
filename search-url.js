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
