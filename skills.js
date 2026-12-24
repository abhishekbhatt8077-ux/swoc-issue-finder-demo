export const POPULAR_SKILLS = ['Python','JavaScript','Java','C++','HTML','CSS','React','Node.js','Go','Documentation'];

export const SKILL_GROUPS = {
  Languages: ['JavaScript','TypeScript','Python','Java','C','C++','C#','Go','Rust','Ruby','PHP'],
  Web: ['HTML','CSS','React','Node.js'],
  'Data and AI': ['SQL','Pandas','Machine learning'],
  Mobile: ['Swift','Kotlin','Dart','Flutter'],
  DevOps: ['Docker','Kubernetes','GitHub Actions'],
  'Non-code': ['Documentation','Design','Testing']
};

const aliases = new Map(Object.entries({
  js: 'javascript', ts: 'typescript', py: 'python', cpp: 'c++',
  'c sharp': 'c#', node: 'node.js', nodejs: 'node.js', k8s: 'kubernetes', golang: 'go'
}));

export function normalizeSkill(skill) {
  const value = skill.trim().toLowerCase();
  return aliases.get(value) ?? value;
}

export function skillSelected(input, skill) {
  return input.split(',').some(value => normalizeSkill(value) === normalizeSkill(skill));
}

export function toggleSkill(input, skill) {
  const values = input.split(',').map(value => value.trim()).filter(Boolean);
  const exists = skillSelected(input, skill);
  return (exists ? values.filter(value => normalizeSkill(value) !== normalizeSkill(skill)) : [...values, skill]).join(', ');
}

export function addSkills(input, addition) {
  const values = input.split(',').map(value => value.trim()).filter(Boolean);
  for (const skill of addition.split(',').map(value => value.trim()).filter(Boolean)) {
    if (!values.some(value => normalizeSkill(value) === normalizeSkill(skill))) values.push(skill);
  }
  return values.join(', ');
}
