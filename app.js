import { samples, SAMPLE_DATE } from './samples.js?v=11';
import { parseSkills, rankIssues } from './ranking.js?v=11';
import { filterOptions, resultView } from './filters.js?v=11';
import { parseRepoUrls } from './github.js?v=11';
import { resolveTheme, loadTheme, saveTheme } from './theme.js?v=11';
import { searchUrl, readSearchUrl, copySearchLink, focusResults } from './search-url.js?v=11';
import { loadSaved, changeSaved, SAVED_KEY } from './saved.js?v=11';
import { SKILL_GROUPS, POPULAR_SKILLS, skillSelected, toggleSkill, addSkills } from './skills.js?v=11';
import { discoverIssues } from './discovery.js?v=11';
import { searchRepos } from './search.js?v=11';
import { loadPreferences, savePreferences } from './preferences.js?v=11';
import { issueActivity, relativeActivity } from './activity.js?v=11';
import { runExample, searchExample } from './example.js?v=11';
import { PAGE_SIZE, resultPage, issueLinkAttributes, groupIssues, displayIssueTags, resultsHeading } from './display.js?v=11';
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
if (preferences.repos.trim()) document.querySelector('#repo-options').open = true;
const scopeNote = document.querySelector('#scope-note');
function updateScope() { scopeNote.hidden = !reposInput.value.trim(); }
updateScope();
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
  const remaining = values.filter(value => !popularSkills.includes(value));
  if (!remaining.length) continue;
  field.append(legend);
  for (const skill of remaining) field.append(makeChip(skill));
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
reposInput.addEventListener('input', () => { rememberInputs(); updateScope(); });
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
window.addEventListener('storage', event => {
  if (event.key === SAVED_KEY || event.key === null) {
    savedItems = loadSaved();
    if (viewingSaved || rankedItems.length) showFiltered();
  }
});
let viewingSaved = false;
let hasSearched = false;
let activeSkills = [];
let searchSequence = 0;
let notice = { snapshotDate: SAMPLE_DATE, failures: [], message: '', rate: false, failed: false };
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
    const page = resultPage(groupIssues(savedItems).flatMap(([, entries]) => entries), visibleLimit);
    render(page.items);
    filters.hidden = true;
    showMore.hidden = !page.hasMore;
    snapshotNote.hidden = true;
    rateHint.hidden = true;
    showFailures([]);
    status.textContent = savedItems.length ? savedItems.length + (savedItems.length === 1 ? ' saved issue. ' : ' saved issues. ') + page.items.length + ' shown.' : 'No saved issues yet.';
    return;
  }
  filters.hidden = !rankedItems.length;
  const { items: visible, total, matched } = resultView(rankedItems, labelFilter.value, languageFilter.value, skillsFilter.checked);
  resultsTitle.textContent = notice.failed ? 'Search unavailable' : hasSearched ? resultsHeading(visible.length, activeSkills) : 'Example issues';
  snapshotNote.hidden = !notice.snapshotDate;
  if (notice.snapshotDate) snapshotNote.textContent = 'Saved example results · captured ' + new Date(notice.snapshotDate).toLocaleDateString();
  rateHint.hidden = !notice.rate;
  showFailures(notice.failures);
  const page = resultPage(groupIssues(visible).flatMap(([, entries]) => entries), visibleLimit);
  render(page.items);
  showMore.hidden = !page.hasMore;
  if (rankedItems.length) {
    status.textContent = matched + ' of ' + total + (total === 1 ? ' issue matches' : ' issues match') + ' your skills. ' + page.items.length + ' shown.';
    if (!visible.length) status.textContent += ' Change the filters to see more results.';
    if (notice.message) status.textContent += ' ' + notice.message;
  } else status.textContent = notice.message;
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
          const change = changeSaved(savedItems, item);
          savedItems = change.items;
          const persisted = change.persisted;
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
status.textContent = '';
let restoringSearch = false;
function resetToInitial() {
  searchSequence++;
  viewingSaved = false;
  hasSearched = false;
  activeSkills = [];
  notice = { snapshotDate: SAMPLE_DATE, failures: [], message: '', rate: false, failed: false };
  reposInput.value = preferences.repos;
  updateScope();
  skillsInput.value = preferences.skills;
  newSkill.value = '';
  savedButton.textContent = 'Saved issues';
  submit.disabled = false;
  exampleButton.disabled = false;
  resetFilters();
  syncChips();
  setItems(rankIssues(samples, []));
}
function resetFilters() {
  labelFilter.value = '';
  languageFilter.value = '';
  skillsFilter.checked = false;
}
function restoreSearchFromUrl() {
  const query = readSearchUrl(location.href);
  if (!query) { resetToInitial(); return; }
  if (!query.skills.trim()) {
    resetToInitial();
    reposInput.value = query.repos;
    skillsInput.value = '';
    syncChips();
    updateScope();
    if (query.repos.trim()) document.querySelector('#repo-options').open = true;
    return;
  }
  reposInput.value = query.repos;
  updateScope();
  skillsInput.value = query.skills;
  newSkill.value = '';
  if (query.repos.trim()) document.querySelector('#repo-options').open = true;
  syncChips();
  restoringSearch = true;
  form.requestSubmit();
  restoringSearch = false;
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
  const sequence = ++searchSequence;
  const isExample = pendingExample;
  pendingExample = false;
  notice = { snapshotDate: null, failures: [], message: '', rate: false, failed: false };
  resetFilters();
  viewingSaved = false;
  savedButton.textContent = 'Saved issues';
  rememberInputs();
  updateScope();
  syncChips();
  showFailures([]);
  let repos;
  try {
    repos = reposInput.value.trim() ? parseRepoUrls(reposInput.value) : [];
  } catch (error) {
    hasSearched = true;
    activeSkills = skillsInput.value.split(',').map(value => value.trim()).filter(Boolean);
    notice.message = error.message;
    notice.failed = true;
    setItems([]);
    submit.disabled = false;
    exampleButton.disabled = false;
    document.querySelector('#repo-options').open = true;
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
  notice.message = 'Searching GitHub for open issues…';
  status.textContent = notice.message;
  submit.disabled = true;
  exampleButton.disabled = true;
  try {
    const result = repos.length ? await searchRepos(repos) :
      isExample ? await searchExample(skills) : await discoverIssues(skills);
    if (sequence !== searchSequence) return;
    const { issues, failures, skipped = 0, snapshotDate } = result;
    const ranked = rankIssues(issues, skills);
    const failed = !ranked.length && failures.length > 0;
    notice = {
      snapshotDate: snapshotDate ?? null, failures: snapshotDate ? [] : failures,
      rate: Boolean(repos.length && failures.some(failure => failure.kind === 'rate-limit')),
      failed: failed && !snapshotDate,
      message: failed ? 'Search could not be completed. Please try again.' :
        !ranked.length ? 'No open, unassigned issues found. Try another skill or repository.' :
        failures.length && !snapshotDate ? 'Some searches could not be loaded.' : ''
    };
    if (skipped) notice.message += ' Searched the first four skills to limit GitHub requests.';
    setItems(ranked);
  } catch (error) {
    if (sequence !== searchSequence) return;
    notice = { snapshotDate: null, failures: [], rate: false, failed: true,
      message: (error.message || 'Something went wrong. Please try again.') +
        (error.resetAt ? ' Limit resets at ' + new Date(error.resetAt).toLocaleString() + '.' : '') };
    showFiltered();
  } finally {
    if (sequence === searchSequence) {
      submit.disabled = false;
      exampleButton.disabled = false;
      if (!viewingSaved) focusResults(resultsTitle);
    }
  }
});

restoreSearchFromUrl();
