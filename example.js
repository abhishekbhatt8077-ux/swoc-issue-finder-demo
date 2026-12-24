export const EXAMPLE = {
  repos: 'https://github.com/firstcontributions/first-contributions\nhttps://github.com/mdn/content',
  skills: 'Markdown, HTML, CSS'
};

export function runExample(reposInput, skillsInput, submit) {
  reposInput.value = EXAMPLE.repos;
  skillsInput.value = EXAMPLE.skills;
  submit();
}
