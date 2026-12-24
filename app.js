import { samples, SAMPLE_DATE } from './samples.js?v=10';
import { parseSkills, rankIssues } from './ranking.js?v=10';
import { filterOptions, resultView } from './filters.js?v=10';
import { parseRepoUrls } from './github.js?v=10';
import { resolveTheme, loadTheme, saveTheme } from './theme.js?v=10';
import { searchUrl, readSearchUrl, copySearchLink, focusResults } from './search-url.js?v=10';
import { loadSaved, persistSaved, toggleSaved } from './saved.js?v=10';
import { SKILL_GROUPS, POPULAR_SKILLS, skillSelected, toggleSkill, addSkills } from './skills.js?v=10';
import { discoverIssues } from './discovery.js?v=10';
import { searchRepos } from './search.js?v=10';
import { loadPreferences, savePreferences } from './preferences.js?v=10';
import { issueActivity, relativeActivity } from './activity.js?v=10';
import { runExample, searchExample } from './example.js?v=10';
import { PAGE_SIZE, resultPage, issueLinkAttributes, groupIssues, displayIssueTags, resultsHeading } from './display.js?v=10';
const themeToggle = document.querySelector('#theme-toggle');
const systemToggle = document.querySelector('#theme-system');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let themePreference = loadTheme();
function applyTheme() {
  const theme = resolveTheme(themePreference, systemTheme.matches);
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  systemToggle.hidden = themePreference === 'system';
}
themeToggle.addEventListener('click', () => {
  themePreference = resolveTheme(themePreference, systemTheme.matches) === 'dark' ? 'light' : 'dark';
  saveTheme(themePreference);
  applyTheme();
});
systemToggle.addEventListener('click', () => {
  themePreference = 'system';
  saveTheme(themePreference);
  applyTheme();
});
systemTheme.addEventListener('change', applyTheme);
applyTheme();
const results = document.querySelector('#results');
const resultsTitle = document.querySelector('#results-title');
const status = document.querySelector('#status');
const failuresList = document.querySelector('#failures');
function showFailures(failures) {
  failuresList.replaceChildren();
  failuresList.hidden = !failures.length;
  for (const failure of failures) {
    const item = document.createElement('li');
    item.textContent = failure.repo + ' — ' + failure.reason +
      (failure.resetAt ? ' Limit resets at ' + new Date(failure.resetAt).toLocaleString() + '.' : '');
    failuresList.append(item);
  }
}
const form = document.querySelector('#finder');
const submit = form.querySelector('[type="submit"]');
const exampleButton = document.querySelector('#try-example');
const reposInput = document.querySelector('#repos');
const skillsInput = document.querySelector('#skills');
const newSkill = document.querySelector('#new-skill');
const skillError = document.querySelector('#skill-error');
function addCustomSkill() {
  if (newSkill.value.trim()) {
    skillsInput.value = addSkills(skillsInput.value, newSkill.value);
    newSkill.value = '';
    skillError.hidden = true;
    rememberInputs();
    syncChips();
  }
}
const preferences = loadPreferences();
reposInput.value = preferences.repos;
skillsInput.value = preferences.skills;
const chipContainer = document.querySelector('#skill-chips');
const popular = document.querySelector('#popular-skills');
const selected = document.querySelector('#selected-skills');
const chips = [];
function syncChips() {
  for (const [button, skill] of chips) {
    const isSelected = skillSelected(skillsInput.value, skill);
    button.setAttribute('aria-pressed', String(isSelected));
    if (popular.contains(button)) button.hidden = isSelected;
  }
  selected.replaceChildren();
  const values = skillsInput.value.split(',').map(value => value.trim()).filter(Boolean);
  if (!values.length) {
    const hint = document.createElement('span');
    hint.className = 'skill-placeholder';
    hint.textContent = 'a few skills';
    selected.append(hint);
  }
  for (const skill of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'selected-skill';
    button.textContent = skill + ' ×';
    button.setAttribute('aria-label', 'Remove ' + skill);
    button.addEventListener('click', () => {
      skillsInput.value = toggleSkill(skillsInput.value, skill);
      rememberInputs();
      syncChips();
      newSkill.focus();
    });
    selected.append(button);
  }
}
function makeChip(skill) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chip';
  button.textContent = skill;
  button.addEventListener('click', () => {
    skillsInput.value = toggleSkill(skillsInput.value, skill);
    skillError.hidden = true;
    rememberInputs();
    syncChips();
    if (button.hidden) selected.querySelectorAll('button')[selected.querySelectorAll('button').length - 1]?.focus();
  });
  chips.push([button, skill]);
  return button;
}
const popularSkills = POPULAR_SKILLS;
for (const skill of popularSkills) popular.append(makeChip(skill));
for (const [group, values] of Object.entries(SKILL_GROUPS)) {
  const field = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = group;
  field.append(legend);
  for (const skill of values.filter(value => !popularSkills.includes(value))) field.append(makeChip(skill));
  chipContainer.append(field);
}
document.querySelector('#add-skill').addEventListener('click', () => {
  addCustomSkill();
  newSkill.focus();
});
newSkill.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addCustomSkill();
  }
});
syncChips();
function rememberInputs() {
  savePreferences({ repos: reposInput.value, skills: skillsInput.value });
}
reposInput.addEventListener('input', rememberInputs);
let pendingExample = false;
exampleButton.addEventListener('click', () => {
  newSkill.value = '';
  runExample(reposInput, skillsInput, () => {
    pendingExample = true;
    form.requestSubmit();
  });
});
const snapshotNote = document.querySelector('#snapshot-note');
const rateHint = document.querySelector('#rate-hint');
const copyStatus = document.querySelector('#copy-status');
const copyFallback = document.querySelector('#copy-fallback');
document.querySelector('#copy-link').addEventListener('click', async () => {
  const url = searchUrl(location.href, reposInput.value, skillsInput.value);
  const copied = await copySearchLink(url, navigator.clipboard);
  copyFallback.hidden = copied;
  copyStatus.textContent = copied ? 'Search link copied.' : 'Copy the search link below.';
  if (!copied) {
    copyFallback.value = url;
    copyFallback.focus();
    copyFallback.select();
  }
});
const filters = document.querySelector('#filters');
const labelFilter = document.querySelector('#label-filter');
const languageFilter = document.querySelector('#language-filter');
const skillsFilter = document.querySelector('#skills-filter');
let rankedItems = [];
let savedItems = loadSaved();
let viewingSaved = false;
let hasSearched = false;
let activeSkills = [];
const savedButton = document.querySelector('#view-saved');
savedButton.addEventListener('click', () => {
  viewingSaved = !viewingSaved;
  savedButton.textContent = viewingSaved ? 'Back to results' : 'Saved issues';
  visibleLimit = PAGE_SIZE;
  showFiltered();
});
let visibleLimit = PAGE_SIZE;
const showMore = document.querySelector('#show-more');
showMore.addEventListener('click', () => {
  visibleLimit += PAGE_SIZE;
  showFiltered();
});

function setItems(items) {
  rankedItems = items;
  visibleLimit = PAGE_SIZE;
  const options = filterOptions(items);
  for (const [select, values, defaultText] of [
    [labelFilter, options.labels, 'All labels'],
    [languageFilter, options.languages, 'All languages']
  ]) {
    select.replaceChildren(new Option(defaultText, ''), ...values.map(value => new Option(value, value)));
  }
  filters.hidden = !items.length;
  showFiltered();
}

function showFiltered() {
  if (viewingSaved) {
    resultsTitle.textContent = 'Saved issues';
    const page = resultPage(savedItems, visibleLimit);
    render(page.items);
    filters.hidden = true;
    showMore.hidden = !page.hasMore;
    status.textContent = savedItems.length ? savedItems.length + ' saved issues. ' + page.items.length + ' shown.' : 'No saved issues yet.';
    return;
  }
  filters.hidden = !rankedItems.length;
  const { items: visible, total, matched } = resultView(rankedItems, labelFilter.value, languageFilter.value, skillsFilter.checked);
  resultsTitle.textContent = hasSearched ? resultsHeading(visible.length, activeSkills) : 'Example issues';
  const page = resultPage(visible, visibleLimit);
  render(page.items);
  showMore.hidden = !page.hasMore;
  if (rankedItems.length) {
    status.textContent = matched + ' of ' + total + ' issues match your skills. ' + page.items.length + ' shown.';
    if (!visible.length) status.textContent += ' Change the filters to see more results.';
  }
}

function applyFilters() {
  visibleLimit = PAGE_SIZE;
  showFiltered();
}
labelFilter.addEventListener('change', applyFilters);
languageFilter.addEventListener('change', applyFilters);
skillsFilter.addEventListener('change', applyFilters);
function render(items) {
  results.replaceChildren();
  const groups = groupIssues(items);
  for (const [name, entries] of groups) {
    if (!entries.length) continue;
    const group = document.createElement('section');
    group.className = 'issue-group';
    const groupTitle = document.createElement('h3');
    groupTitle.className = 'group-title';
    groupTitle.textContent = name;
    group.append(groupTitle);
    for (const item of entries) {
      const row = document.createElement('article');
      row.className = 'issue';
      const body = document.createElement('div');
      body.className = 'issue-body';
      const heading = document.createElement('h4');
      const link = document.createElement('a');
      Object.assign(link, issueLinkAttributes(item.html_url));
      link.textContent = item.title;
      heading.append(link);
      const titleLine = document.createElement('div');
      titleLine.className = 'issue-title';
      titleLine.append(heading);
      if (item.beginner) {
        const badge = document.createElement('span');
        badge.className = 'beginner-badge';
        badge.textContent = 'Beginner friendly';
        titleLine.append(badge);
      }
      body.append(titleLine);
      const activity = document.createElement('time');
      if (Number.isFinite(Date.parse(item.updated_at))) {
        activity.dateTime = item.updated_at;
        activity.title = new Date(item.updated_at).toLocaleString();
      }
      activity.textContent = relativeActivity(item.updated_at);
      const { comments, inactive } = issueActivity(item);
      const meta = document.createElement('p');
      meta.className = 'issue-meta';
      meta.append(document.createTextNode([item.repository, item.language || 'Unknown language'].filter(Boolean).join(' · ') + ' · '),
        activity, document.createTextNode(' · ' + comments + (comments === 1 ? ' reply' : ' replies')));
      body.append(meta);
      const tags = document.createElement('div');
      tags.className = 'tags';
      const { tags: visibleTags, remaining } = displayIssueTags(item.labels);
      for (const label of visibleTags) {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = label;
        tags.append(tag);
      }
      if (remaining) {
        const more = document.createElement('span');
        more.className = 'tag';
        more.textContent = '+' + remaining;
        more.setAttribute('aria-label', remaining + ' more labels');
        tags.append(more);
      }
      if (tags.childElementCount) body.append(tags);
      if (inactive) {
        const note = document.createElement('p');
        note.className = 'inactive';
        note.textContent = 'May be inactive';
        body.append(note);
      }
      row.append(body);
      if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/\d+$/.test(item.html_url ?? '')) {
        const save = document.createElement('button');
        const isSaved = savedItems.some(entry => entry.html_url === item.html_url);
        save.type = 'button';
        save.className = 'save-issue';
        save.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
        save.setAttribute('aria-label', (isSaved ? 'Remove saved issue: ' : 'Save issue: ') + item.title);
        save.setAttribute('aria-pressed', String(isSaved));
        save.addEventListener('click', () => {
          savedItems = toggleSaved(savedItems, item);
          const persisted = persistSaved(savedItems);
          showFiltered();
          const replacement = [...results.querySelectorAll('.save-issue')].find(button =>
            button.getAttribute('aria-label') === (isSaved ? 'Save issue: ' : 'Remove saved issue: ') + item.title);
          (replacement || savedButton).focus();
          if (!persisted) status.textContent += ' Storage is unavailable; changes last until this page closes.';
        });
        row.append(save);
      }
      group.append(row);
    }
    results.append(group);
  }
}
setItems(rankIssues(samples, []));
snapshotNote.textContent = 'Saved example results · captured ' + new Date(SAMPLE_DATE).toLocaleDateString();
snapshotNote.hidden = false;
status.textContent = '';
let restoringSearch = false;
function restoreSearchFromUrl() {
  const query = readSearchUrl(location.href);
  if (!query) return;
  reposInput.value = query.repos;
  skillsInput.value = query.skills;
  syncChips();
  if (query.skills.trim()) {
    restoringSearch = true;
    form.requestSubmit();
    restoringSearch = false;
  }
}
window.addEventListener('popstate', restoreSearchFromUrl);
form.addEventListener('submit', async event => {
  event.preventDefault();
  addCustomSkill();
  if (!skillsInput.value.trim()) {
    skillError.hidden = false;
    newSkill.focus();
    return;
  }
  skillError.hidden = true;
  const isExample = pendingExample;
  pendingExample = false;
  snapshotNote.hidden = true;
  rateHint.hidden = true;
  viewingSaved = false;
  savedButton.textContent = 'Saved issues';
  rememberInputs();
  syncChips();
  showFailures([]);
  let repos;
  try {
    repos = reposInput.value.trim() ? parseRepoUrls(reposInput.value) : [];
  } catch (error) {
    hasSearched = true;
    activeSkills = skillsInput.value.split(',').map(value => value.trim()).filter(Boolean);
    setItems([]);
    status.textContent = error.message;
    reposInput.focus();
    return;
  }
  if (!restoringSearch) {
    const url = searchUrl(location.href, reposInput.value, skillsInput.value);
    if (url !== location.href) history.pushState(null, '', url);
  }
  const skills = parseSkills(skillsInput.value);
  hasSearched = true;
  activeSkills = skillsInput.value.split(',').map(value => value.trim()).filter(Boolean);
  setItems([]);
  resultsTitle.textContent = 'Searching issues…';
  status.textContent = 'Searching GitHub for open issues…';
  submit.disabled = true;
  exampleButton.disabled = true;
  try {
    const result = repos.length ? await searchRepos(repos) :
      isExample ? await searchExample(skills) : await discoverIssues(skills);
    const { issues, failures, skipped = 0, snapshotDate } = result;
    if (snapshotDate) {
      snapshotNote.textContent = 'Saved example results · captured ' + new Date(snapshotDate).toLocaleDateString();
      snapshotNote.hidden = false;
    }
    rateHint.hidden = !(repos.length && failures.some(failure => failure.kind === 'rate-limit'));
    const ranked = rankIssues(issues, skills);
    setItems(ranked);
    showFailures(snapshotDate ? [] : failures);
    if (!ranked.length) {
      status.textContent = failures.length && (!repos.length ? !issues.length : failures.length === repos.length) ? 'No searches could be loaded.'
        : 'No open, unassigned issues found in the searched pages.';
    }
    if (!snapshotDate && failures.length && ranked.length) status.textContent += ' Some searches could not be loaded.';
    if (skipped) status.textContent += ' Searched the first four skills to limit GitHub requests.';
  } catch (error) {
    status.textContent = error.message || 'Something went wrong. Please try again.';
    if (error.resetAt) status.textContent += ' Limit resets at ' + new Date(error.resetAt).toLocaleString() + '.';
  } finally {
    submit.disabled = false;
    exampleButton.disabled = false;
    focusResults(resultsTitle);
  }
});

restoreSearchFromUrl();
