import { discoverIssues } from './discovery.js?v=11';
import { EXAMPLE_SNAPSHOT } from './example-snapshot.js?v=11';
export const EXAMPLE = { repos: '', skills: 'Python, JavaScript' };

export function runExample(reposInput, skillsInput, submit) {
  reposInput.value = EXAMPLE.repos;
  skillsInput.value = EXAMPLE.skills;
  submit();
}

export async function searchExample(skills, discover = discoverIssues) {
  const result = await discover(skills);
  if (!result.issues.length && result.failures.some(failure => ['rate-limit', 'network', 'timeout'].includes(failure.kind))) {
    return { issues: EXAMPLE_SNAPSHOT.issues, failures: result.failures, snapshotDate: EXAMPLE_SNAPSHOT.capturedAt };
  }
  return result;
}
