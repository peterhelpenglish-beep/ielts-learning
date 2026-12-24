// Loads the content and shows the page named in the address (#reading, #type-tfng, #test-01 …).
import { $, $$, app, getJSON, data, SKILLS, icon } from './util.js';
import { homePage, skillPage, basicsPage, strategyPage, lessonPage, practicePage } from './learn.js';
import { writingPage, writingPractice, writingTests, writingLesson, writePage, writingTest, stopClock } from './writing.js';
import { speakingPage, speakingPractice, speakingTests, speakingLesson, speakPage, speakingTest, leaveTalk } from './speaking.js';
import { soundsPage, shadowPage } from './voice.js';
import { grammarList, grammarPage, vocabularyList, vocabularyPage, ideasList, ideasPage } from './extras.js';
import { player } from './listening.js';
import { dictationList, dictationPage } from './dictation.js';
import { progressPage, reviewPage, dueCount } from './progress.js';
import { practiceRoom, testsPage, testPage, leaveRoom } from './exam.js';

const EXTRA = { reading: ['grammar'], writing: ['ideas'], speaking: ['sounds', 'vocabulary'] };
const loadSkill = async k => {
  const [l, practice, tests, guides, strategy] = await Promise.all(['lessons', 'practice', 'tests', 'guides', 'strategy'].map(f => getJSON(`data/${k}/${f}.json`)));
  data[k] = { ...l, practice, tests, guides, strategy };
  await Promise.all((EXTRA[k] || []).map(async f => { data[k][f] = await getJSON(`data/${k}/${f}.json`); }));
};
const find = (list, id) => {
  for (const k of Object.keys(SKILLS)) {
    const x = data[k][list]?.find(x => x.id === id);
    if (x) return [k, x];
  }
  return [];
};
const sound = skill => skill === 'listening' ? player : undefined;
const WRITING = { '': writingPage, practice: writingPractice, tests: writingTests, ideas: ideasList }, SPEAKING = { '': speakingPage, practice: speakingPractice, tests: speakingTests, sounds: soundsPage, vocabulary: vocabularyList };
const UNITS = { grammar: ['reading', grammarPage], vocabulary: ['speaking', vocabularyPage], ideas: ['writing', ideasPage] };
const PAGES = { '': skillPage, basics: basicsPage, strategy: strategyPage, practice: practicePage, tests: testsPage };

// Going back returns to the same place on the page; a new page starts at the top.
history.scrollRestoration = 'manual';
const places = {};
let here, entries = 0;
addEventListener('scroll', () => { places[here] = scrollY; }, { passive: true });

async function route(e) {
  if (!history.state?.k) history.replaceState({ k: `${Date.now()}.${++entries}` }, '');
  here = history.state.k;
  const place = places[here] || 0;
  leaveRoom();
  stopClock();
  leaveTalk();
  player.stop();
  const [a, ...rest] = location.hash.slice(1).split('-'), id = rest.join('-');
  let skill = SKILLS[a] && a, x;
  if (a === 'progress') progressPage();
  else if (a === 'review') await reviewPage(player);
  else if (skill === 'listening' && id === 'dictation') dictationList();
  else if (a === 'dictation') { skill = 'listening'; dictationPage(id); }
  else if (skill === 'writing' && WRITING[id]) WRITING[id]();
  else if (skill === 'speaking' && SPEAKING[id]) SPEAKING[id]();
  else if (skill === 'reading' && id === 'grammar') grammarList();
  else if (UNITS[a]) { skill = UNITS[a][0]; UNITS[a][1](id); }
  else if (skill && PAGES[id]) PAGES[id](skill);
  else if (a === 'type' && ([skill, x] = find('lessons', id), x)) skill === 'writing' ? writingLesson(x) : skill === 'speaking' ? speakingLesson(x) : lessonPage(skill, x, sound(skill));
  else if (a === 'write' && (x = data.writing.practice.find(t => t.id === id))) { skill = 'writing'; writePage(x); }
  else if (a === 'speak' && (x = data.speaking.practice.find(t => t.id === id))) { skill = 'speaking'; speakPage(x); }
  else if (a === 'shadow' && (x = data.speaking.practice.find(t => t.id === rest[0]))?.questions[rest[1] - 1]) { skill = 'speaking'; shadowPage(x, +rest[1]); }
  else if (a === 'set' && ([skill, x] = find('practice', rest[0]), x)) practiceRoom(skill, x, x.groups.some(g => g.type === rest[1]) && rest[1], sound(skill));
  else if (a === 'test' && ([skill, x] = find('tests', id), x)) skill === 'writing' ? writingTest(x) : skill === 'speaking' ? speakingTest(x) : await testPage(skill, x, sound(skill));
  else homePage();
  $$('#skills a').forEach(l => l.hash === '#' + (skill || a) ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
  const n = dueCount(), badge = $('#skills [href="#progress"] small');
  badge.hidden = !n; badge.textContent = n; badge.setAttribute('aria-label', `${n} to review`);
  const h = $('h1', app);
  document.title = a && h ? `${h.textContent} | IELTS Practice` : 'IELTS Practice';
  scrollTo(0, place);
  if (e && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } // tells screen readers that the page changed
}

try {
  [data.notes] = await Promise.all([getJSON('data/notes.vi.json'), ...Object.keys(SKILLS).map(loadSkill)]);
  $('#skills').innerHTML = Object.entries(SKILLS).map(([k, t]) => `<a href="#${k}">${icon(k)}${t}</a>`).join('') + `<a href="#progress">${icon('progress')}Progress<small hidden></small></a>`;
  $('.skip').onclick = e => { e.preventDefault(); app.focus(); };
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="wait">The lessons could not be loaded. Check your connection and reload the page. If you opened index.html straight from a folder, run it through a local server as described in the README.</p>';
}
