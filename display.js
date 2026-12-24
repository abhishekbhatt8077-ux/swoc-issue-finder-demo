export const PAGE_SIZE = 20;

export function resultPage(issues, limit = PAGE_SIZE) {
  return { items: issues.slice(0, limit), hasMore: issues.length > limit };
}

export function issueLinkAttributes(url) {
  return { href: url, target: '_blank', rel: 'noopener' };
}
