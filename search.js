import { fetchRepoIssues } from './github.js?v=11';

export async function searchRepos(repos, fetchRepo = fetchRepoIssues) {
  const settled = await Promise.allSettled(repos.map(repo => Promise.resolve().then(() => fetchRepo(repo))));
  const issues = [];
  const failures = [];
  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') issues.push(...result.value);
    else failures.push({
      repo: repos[index],
      kind: result.reason?.kind ?? null, reason: result.reason?.message || 'Could not load this repository.',
      resetAt: result.reason?.resetAt ?? null
    });
  });
  return { issues, failures };
}
