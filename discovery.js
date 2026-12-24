import { normalizeSkill } from './skills.js?v=11';
import { requestGitHub } from './github.js?v=11';

const languages = new Map(['JavaScript','TypeScript','Python','C','C++','C#','Java','Go','Rust',
  'Ruby','PHP','Swift','Kotlin','Dart','HTML','CSS','Scala','R','Shell','Elixir'].map(name => [name.toLowerCase(), name]));

export function discoveryQueries(skills) {
  return [...new Set(skills.map(normalizeSkill).filter(Boolean))].map(skill => {
    const language = languages.get(skill);
    const keyword = skill.replace(/[^\p{L}\p{N} .+#-]/gu, ' ').trim();
    if (!language && !keyword) return null;
    const term = language ? 'language:"' + language + '"' : '"' + keyword + '"';
    return { skill, language: language ?? null,
      query: 'is:issue is:open no:assignee archived:false label:"good first issue" ' + term };
  }).filter(Boolean);
}

export async function discoverIssues(skills, fetcher = fetch) {
  const queries = discoveryQueries(skills);
  const selected = queries.slice(0, 4);
  const settled = await Promise.allSettled(selected.map(async entry => {
    const params = new URLSearchParams({ q: entry.query, sort: 'updated', order: 'desc', per_page: '30' });
    const { data } = await requestGitHub('https://api.github.com/search/issues?' + params, fetcher);
    return (data.items ?? []).filter(issue => !issue.pull_request && issue.state === 'open' &&
      !issue.assignee && !issue.assignees?.length && !issue.repository?.archived)
      .map(issue => ({ ...issue, language: entry.language ?? null,
        repository: (issue.repository_url ?? '').split('/repos/')[1] || '' }));
  }));
  const unique = new Map();
  const failures = [];
  settled.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      for (const issue of result.value) {
        const previous = unique.get(issue.html_url);
        unique.set(issue.html_url, { ...issue, language: issue.language || previous?.language || null });
      }
    } else failures.push({ repo: selected[i].skill, kind: result.reason?.kind ?? null, reason: result.reason?.message || 'Search failed.',
      resetAt: result.reason?.resetAt ?? null });
  });
  return { issues: [...unique.values()], failures, skipped: Math.max(0, queries.length - selected.length) };
}
