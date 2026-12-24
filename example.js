export const EXAMPLE = {
  repos: 'https://github.com/stdlib-js/stdlib\nhttps://github.com/6529-Collections/6529-translate',
  skills: 'JavaScript, Markdown, HTML, CSS'
};

export function runExample(reposInput, skillsInput, submit) {
  reposInput.value = EXAMPLE.repos;
  skillsInput.value = EXAMPLE.skills;
  submit();
}
