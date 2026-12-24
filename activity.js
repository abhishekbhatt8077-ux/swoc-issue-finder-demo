export function isInactive(updatedAt, now = Date.now()) {
  const updated = Date.parse(updatedAt);
  if (!Number.isFinite(updated)) return false;
  const cutoff = new Date(now);
  const day = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 6);
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate();
  cutoff.setUTCDate(Math.min(day, lastDay));
  return updated <= cutoff.getTime();
}

export function issueActivity(issue, now = Date.now()) {
  return {
    comments: Number.isInteger(issue.comments) && issue.comments >= 0 ? issue.comments : 0,
    inactive: isInactive(issue.updated_at, now)
  };
}

export function relativeActivity(updatedAt, now = Date.now()) {
  const updated = Date.parse(updatedAt);
  if (!Number.isFinite(updated)) return 'Activity date unavailable';
  const days = Math.floor(Math.max(0, now - updated) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return days + ' days ago';
  const [count, unit] = days < 30 ? [Math.floor(days / 7), 'week']
    : days < 365 ? [Math.floor(days / 30), 'month'] : [Math.floor(days / 365), 'year'];
  return count + ' ' + unit + (count === 1 ? '' : 's') + ' ago';
}
