// Loads the content and shows the page named in the address (#reading, #type-tfng, #test-01 …).
import { $, $$, app, getJSON, data, SKILLS } from './util.js';
import { homePage, skillPage, basicsPage, lessonPage, practicePage } from './learn.js';
import { practiceRoom, testsPage, testPage, leaveRoom } from './exam.js';

const loadSkill = async k => {
  const [l, practice, tests] = await Promise.all(['lessons', 'practice', 'tests'].map(f => getJSON(`data/${k}/${f}.json`)));
  data[k] = { ...l, practice, tests };
};
const find = (list, id) => {
  for (const k of Object.keys(SKILLS)) {
    const x = data[k][list]?.find(x => x.id === id);
    if (x) return [k, x];
  }
  return [];
};
const PAGES = { '': skillPage, basics: basicsPage, practice: practicePage, tests: testsPage };

async function route() {
  leaveRoom();
  const [a, ...rest] = location.hash.slice(1).split('-'), id = rest.join('-');
  let skill = SKILLS[a] && a, x;
  if (skill && PAGES[id]) PAGES[id](skill);
  else if (a === 'type' && ([skill, x] = find('lessons', id), x)) lessonPage(skill, x);
  else if (a === 'set' && ([skill, x] = find('practice', rest[0]), x)) practiceRoom(skill, x, x.groups.some(g => g.type === rest[1]) && rest[1]);
  else if (a === 'test' && ([skill, x] = find('tests', id), x)) await testPage(skill, x);
  else homePage();
  $$('#skills a').forEach(l => l.hash === '#' + skill ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
  scrollTo(0, 0);
}

try {
  [data.notes] = await Promise.all([getJSON('data/notes.vi.json'), ...Object.keys(SKILLS).map(loadSkill)]);
  $('#skills').innerHTML = Object.entries(SKILLS).map(([k, t]) => `<a href="#${k}">${t}</a>`).join('');
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="wait">The lessons could not be loaded. Check your connection and reload the page. If you opened index.html straight from a folder, run it through a local server as described in the README.</p>';
}
