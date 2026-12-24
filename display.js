import { isBeginnerLabel } from './ranking.js?v=11';

export const PAGE_SIZE = 20;

export function resultPage(issues, limit = PAGE_SIZE) {
  return { items: issues.slice(0, limit), hasMore: issues.length > limit };
}

export function issueLinkAttributes(url) {
  return { href: url, target: '_blank', rel: 'noopener' };
}

export function groupIssues(issues) {
  const noReplies = [];
  const withReplies = [];
  for (const issue of issues) {
    const comments = Number.isInteger(issue.comments) && issue.comments >= 0 ? issue.comments : 0;
    (comments === 0 ? noReplies : withReplies).push(issue);
  }
  return [['Nobody has replied yet', noReplies], ['People are talking', withReplies]];
}

export function displayIssueTags(labels = []) {
  const seen = new Set();
  const others = [];
  for (const label of labels ?? []) {
    const name = (typeof label === 'string' ? label : label?.name ?? '').trim();
    const key = name.toLowerCase();
    if (!key || seen.has(key) || isBeginnerLabel(name)) continue;
    seen.add(key);
    others.push(name);
  }
  return { tags: others.slice(0, 2), remaining: Math.max(0, others.length - 2) };
}

export function resultsHeading(count, skills = []) {
  const names = skills.map(skill => skill.trim()).filter(Boolean);
  const list = names.length < 2 ? names[0] : names.length === 2
    ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names.at(-1);
  return count + (count === 1 ? ' issue' : ' issues') + (list ? ' for ' + list : '');
}
