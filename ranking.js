import { normalizeSkill } from './skills.js?v=11';
export function parseSkills(input) {
  return [...new Set(input.split(',').map(normalizeSkill).filter(Boolean))];
}

const beginnerLabels = new Set([
  'good first issue', 'first timers only', 'good first bug', 'starter',
  'beginner', 'beginner friendly', 'easy', 'first timer'
]);

export function isBeginnerLabel(label) {
  const trimDecorations = value => value.replace(/^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu, '');
  let normalized = trimDecorations(label.toLowerCase());
  const separator = normalized.lastIndexOf(':');
  if (separator >= 0) {
    const prefix = normalized.slice(0, separator).trim();
    if (!prefix || /\b(?:not|no|non)\b/.test(prefix)) return false;
    normalized = trimDecorations(normalized.slice(separator + 1));
  }
  normalized = normalized.replace(/[-\s]+/g, ' ');
  return beginnerLabels.has(normalized);
}

const excludedLabels = new Set(['wontfix', "won't fix", 'duplicate', 'invalid', 'work in progress']);

export function isExcludedLabel(label) {
  const value = label.toLowerCase().trim().split(':').at(-1).trim()
    .replace(/[-_\s]+/g, ' ');
  return excludedLabels.has(value);
}

// Match whole skill names so short names such as R do not match every word.
function containsSkill(text, skill) {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const end = skill === 'c' ? '(?![\\p{L}\\p{N}_+#])' : '(?![\\p{L}\\p{N}_])';
  const start = skill === 'c' ? '(?<!objective-)(?<![\\p{L}\\p{N}_])' : '(?<![\\p{L}\\p{N}_])';
  return new RegExp(start + escaped + end, 'u').test(text);
}

// The input uses GitHub issue fields plus an optional repository language.
export function rankIssues(issues, skills, now = Date.now()) {
  const normalized = [...new Set(skills.map(normalizeSkill).filter(Boolean))];
  return issues
    .filter(issue => issue.state === 'open' && !issue.pull_request &&
      !issue.assignee && !(issue.assignees?.length) &&
      !(issue.labels ?? []).some(label => isExcludedLabel(typeof label === 'string' ? label : label.name ?? '')))
    .map(issue => {
      const labels = (issue.labels ?? []).map(label =>
        (typeof label === 'string' ? label : label.name ?? '').toLowerCase());
      const title = (issue.title ?? '').toLowerCase();
      const body = (issue.body ?? '').toLowerCase();
      const language = (issue.language ?? '').toLowerCase();
      const matches = normalized.map(skill => {
        const textAllowed = skill !== 'go';
        const weight = (textAllowed && containsSkill(title, skill)) || labels.some(label => containsSkill(label, skill)) ? 3
          : textAllowed && containsSkill(body, skill) ? 2 : containsSkill(language, skill) ? 1 : 0;
        return { skill, weight };
      }).filter(match => match.weight);
      const beginner = labels.some(isBeginnerLabel);
      const help = labels.some(label => label.includes('help wanted'));
      const skillScore = matches.reduce((total, match) => total + match.weight, 0);
      const reasons = [];
      if (matches.length) reasons.push('Matches your ' + matches.map(match => match.skill).join(', ') + ' skills');
      if (beginner) reasons.push('marked beginner-friendly');
      else if (help) reasons.push('marked help wanted');
      if (!reasons.length) reasons.push('Open and available for a first contribution');
      const reason = reasons.join('; ');
      return { ...issue, beginner, skillScore, skillMatchCount: matches.length, help, score: skillScore, reason: reason[0].toUpperCase() + reason.slice(1) + '.' };
    })
    .sort((a, b) => Number(b.beginner) - Number(a.beginner) || b.skillScore - a.skillScore ||
      Number(b.help) - Number(a.help) ||
      (Date.parse(b.updated_at) || 0) - (Date.parse(a.updated_at) || 0) ||
      (a.html_url ?? '').localeCompare(b.html_url ?? ''));
}

export function summarizeMatches(items) {
  return { total: items.length, matched: items.filter(issue => issue.skillMatchCount > 0).length };
}
