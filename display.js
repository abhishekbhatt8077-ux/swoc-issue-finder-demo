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
