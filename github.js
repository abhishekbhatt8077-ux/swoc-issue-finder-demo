export function parseRepoUrls(input) {
  const lines = input.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one GitHub repository URL.');
  const repos = new Map();
  for (const line of lines) {
    let url;
    const address = /^(?:www\.)?github\.com(?:\/|$)/i.test(line) ? 'https://' + line : line;
    try { url = new URL(address); } catch { throw new Error('Enter a valid GitHub repository URL on each line.'); }
    const parts = url.pathname.replace(/\/$/, '').split('/').slice(1);
    const githubHost = url.hostname === 'github.com' || url.hostname === 'www.github.com';
    const repoPath = parts.length === 2;
    const issuesPath = (parts.length === 3 || (parts.length === 4 && /^\d+$/.test(parts[3]))) && parts[2] === 'issues';
    if (!['https:', 'http:'].includes(url.protocol) || !githubHost || url.port ||
        url.username || url.password || (!repoPath && !issuesPath) ||
        (repoPath && (url.search || url.hash))) {
      throw new Error('Use GitHub repository URLs like https://github.com/owner/repository.');
    }
    const [owner, rawRepo] = parts;
    const repo = rawRepo.replace(/\.git$/i, '');
    if (!/^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(owner) ||
        !/^[a-z\d_.-]+$/i.test(repo) || repo === '.' || repo === '..') {
      throw new Error('Use a valid GitHub owner and repository name.');
    }
    const name = owner + '/' + repo;
    repos.set(name.toLowerCase(), name);
  }
  return [...repos.values()];
}

export class GitHubError extends Error {
  constructor(message, kind, resetAt = null) {
    super(message);
    this.kind = kind;
    this.resetAt = resetAt;
  }
}

export async function requestGitHub(url, fetcher = fetch, timeoutMs = 15000) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new GitHubError('GitHub did not respond in time. Please try again.', 'timeout'));
      controller.abort();
    }, timeoutMs);
  });
  const load = async () => {
    let response;
    try {
      response = await fetcher(url, {
        headers: { Accept: 'application/vnd.github+json' },
        credentials: 'omit', signal: controller.signal
      });
    } catch {
      throw new GitHubError('Could not reach GitHub. Check your connection and try again.', 'network');
    }
    if (!response.ok) {
      const remaining = response.headers?.get('x-ratelimit-remaining');
      const retryAfter = response.headers?.get('retry-after');
      if (response.status === 429 || (response.status === 403 && (remaining === '0' || retryAfter))) {
        const reset = Number(response.headers?.get('x-ratelimit-reset'));
        const retry = Number(retryAfter);
        const resetAt = reset > 0 ? reset * 1000 : retry > 0 ? Date.now() + retry * 1000 : null;
        throw new GitHubError('GitHub rate limit reached. Try again later.', 'rate-limit', resetAt);
      }
      if (response.status === 404) throw new GitHubError('Repository not found or not public.', 'not-found');
      throw new GitHubError('GitHub could not complete the request (HTTP ' + response.status + ').', 'http');
    }
    let data;
    try { data = await response.json(); }
    catch { throw new GitHubError('GitHub returned an unreadable response. Please try again.', 'response'); }
    return { data, headers: response.headers };
  };
  try { return await Promise.race([load(), timeout]); }
  finally { clearTimeout(timer); }
}

export async function fetchRepoIssues(repo, fetcher = fetch) {
  const base = 'https://api.github.com/repos/' + repo;
  const { data: metadata } = await requestGitHub(base, fetcher);
  const issues = [];
  for (let page = 1; page <= 3; page++) {
    const { data, headers } = await requestGitHub(base + '/issues?state=open&sort=updated&direction=desc&per_page=100&page=' + page, fetcher);
    for (const issue of data) {
      if (!issue.pull_request && issue.state === 'open' && !issue.assignee && !issue.assignees?.length) {
        issues.push({ ...issue, language: metadata.language, repository: repo });
      }
    }
    if (!headers?.get('link')?.includes('rel="next"')) break;
  }
  return issues;
}
