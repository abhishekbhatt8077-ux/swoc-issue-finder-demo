import { summarizeMatches } from './ranking.js?v=11';
function labelNames(issue) {
  return (issue.labels ?? []).map(label => typeof label === 'string' ? label : label.name)
    .filter(Boolean);
}

export function filterOptions(issues) {
  const unique = values => [...new Map(values.filter(Boolean).map(value => [value.toLowerCase(), value])).values()]
    .sort((a, b) => a.localeCompare(b));
  return {
    labels: unique(issues.flatMap(labelNames)),
    languages: unique(issues.map(issue => issue.language || 'Unknown'))
  };
}

export function filterIssues(issues, label = '', language = '', onlySkills = false) {
  return issues.filter(issue =>
    (!onlySkills || issue.skillMatchCount > 0) &&
    (!label || labelNames(issue).some(name => name.toLowerCase() === label.toLowerCase())) &&
    (!language || (issue.language || 'Unknown').toLowerCase() === language.toLowerCase()));
}

export function resultView(issues, label = '', language = '', onlySkills = false) {
  const items = filterIssues(issues, label, language, onlySkills);
  return { items, ...summarizeMatches(items) };
}
