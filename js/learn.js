// Home, skill overview, foundations, lessons and the practice list.
import { $, $$, app, back, esc, md, vi, words, store, save, data, SKILLS, table, clip, picture, footer, icon, lessonRow } from './util.js';
import { knowHTML, walkHTML, mountTry, stagesHTML, mountStages, kindsPart, strategyParts } from './guide.js';
import { level, nextHTML, recordMistakes } from './progress.js';
import { isRight, eachQ, lessonOf, setsOf, passageHTML, groupHTML, onAnswer, showEvidence } from './quiz.js';

export function homePage() {
  const n = data.notes, begun = [store.lessons, store.sets, store.tests].some(x => Object.keys(x).length);
  app.innerHTML = `<section class="hero"><div class="wrap"><div><h1>IELTS Practice</h1>${vi('p', n.home, 'class="lead"')}</div>
    ${begun ? nextHTML() : `<div class="demo"><p class="txt" id="dt">Tea came to the town in 1890, when a merchant opened a small shop by the river.</p>
    <p class="q">Tea was first sold in the town in the twentieth century.</p>
    <div class="picks">${['TRUE', 'FALSE', 'NOT GIVEN'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
    ${vi('p', n.demo.start, 'class="say" role="status"')}</div>`}</div></section>
    <section class="sect"><div class="wrap skills">${Object.entries(SKILLS).map(([k, t]) => `<article><h2>${icon(k)}${t}</h2>${vi('p', n[k])}${skillLinks(k)}</article>`).join('')}</div></section>${footer()}`;
  $('.demo')?.addEventListener('click', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    $$('.demo button').forEach(b => b.className = b.dataset.k === 'FALSE' ? 'good' : b.dataset.k === k ? 'bad' : '');
    $('#dt').innerHTML = 'Tea came to the town <mark>in 1890</mark>, when a merchant opened a small shop by the river.';
    $('.demo .say').textContent = n.demo[k];
  });
}
const skillLinks = k => {
  const d = data[k], total = k === 'writing' ? `${d.practice.length - d.tests.flatMap(t => t.tasks).length} tasks` : k === 'speaking' ? `${d.practice.length} topics` : `${d.practice.flatMap(p => p.groups).flatMap(g => g.questions).length} questions`;
  return `<ul class="sets"><li><a href="#${k}"><span>Learn</span><span class="st">${d.lessons.length} lessons</span></a></li>
    <li><a href="#${k}-practice"><span>Practice</span><span class="st">${total}</span></a></li>
    <li><a href="#${k}-tests"><span>Mock tests</span><span class="st">${d.tests.length} full tests</span></a></li></ul>`;
};

export const subnav = (skill, on) => `<nav class="sub" aria-label="${SKILLS[skill]}">${[['', 'Learn'], ['-practice', 'Practice'], ...(skill === 'listening' ? [['-dictation', 'Dictation']] : skill === 'speaking' ? [['-sounds', 'Pronunciation']] : []), ['-tests', 'Mock tests']].map(([s, t]) =>
  `<a href="#${skill}${s}" ${s === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

// What a skill has beside its lessons.
const MORE = { reading: ['grammar', 'Grammar'], writing: ['ideas', 'Idea bank'], speaking: ['vocabulary', 'Vocabulary'] };

// The top of a skill page: where to go next, then the general guides.
export function startHTML(skill, isDone) {
  const all = data[skill].lessons, next = all.find(l => !isDone(l)), n = all.filter(isDone).length;
  return `${next ? `<div class="next"><div><h2>${n ? 'Next' : 'First'} lesson: ${esc(next.title)}</h2><p class="st">${n} of ${all.length} lessons practised</p><i class="meter" style="--w:${100 * n / all.length}%"></i></div><a class="btn" href="#type-${next.id}">Open lesson</a></div>` : ''}
    <p class="row pair"><a class="btn line" href="#${skill}-basics">Foundations</a><a class="btn line" href="#${skill}-strategy">Test strategy</a>${MORE[skill] ? `<a class="btn line" href="#${skill}-${MORE[skill][0]}">${MORE[skill][1]}</a>` : ''}</p>`;
}

export function skillPage(skill) {
  const d = data[skill], groups = [...new Set(d.lessons.map(l => l.group))];
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>${SKILLS[skill]}</h1>${vi('p', data.notes[skill], 'class="lead"')}${subnav(skill, '')}
    ${startHTML(skill, l => store.lessons[l.id]?.best != null)}
    <div class="kinds">${groups.map(gr => `<div><h2>${esc(gr)}</h2><ul class="rows">${d.lessons.filter(l => l.group === gr).map(l => {
      const v = level(skill, l);
      return lessonRow(`#type-${l.id}`, l.title, v.name === 'Mastered' ? 'full' : v.name === 'Not started' ? '' : 'has', v.name + (v.pct == null ? '' : `, ${v.pct}% right`));
    }).join('')}</ul></div>`).join('')}</div></div></section>${footer()}`;
}

export const basicsPage = skill => guidePage(skill, 'basics');
export const strategyPage = skill => guidePage(skill, 'strategy');
function guidePage(skill, key) {
  const b = data[skill][key];
  app.innerHTML = shell(skill, key, `<header><h1>${esc(b.title)}</h1></header>${b.blocks.map(x => `<section class="part"><h2 lang="vi">${esc(x.h)}</h2>${x.p ? vi('p', x.p) : ''}${clip(x.audio)}${x.table ? table(x.table) : ''}
    ${x.list ? `<ul>${x.list.map(t => vi('li', t)).join('')}</ul>` : ''}${x.steps ? `<ol>${x.steps.map(t => vi('li', t)).join('')}</ol>` : ''}</section>`).join('')}
    <div class="row nav2"><a class="btn" href="#type-${data[skill].lessons[0].id}">First lesson: ${esc(data[skill].lessons[0].title)}</a></div>`);
}
// Lesson pages share a side list of all lessons (wide screens only).
export function shell(skill, id, body, up) {
  const at = data[skill].lessons.findIndex(l => l.id === id);
  return `<div class="wrap shell"><nav class="side" aria-label="Lessons"><a href="#${skill}-basics" ${id === 'basics' ? 'aria-current="page"' : ''}>Foundations</a><a href="#${skill}-strategy" ${id === 'strategy' ? 'aria-current="page"' : ''}>Test strategy</a>${MORE[skill] ? `<a href="#${skill}-${MORE[skill][0]}" ${id === MORE[skill][0] ? 'aria-current="page"' : ''}>${MORE[skill][1]}</a>` : ''}${data[skill].lessons.map(l =>
  `<a href="#type-${l.id}" ${l.id === id ? 'aria-current="page"' : ''}>${esc(l.title)}</a>`).join('')}</nav><article class="lesson"><p class="crumb"><a href="#${skill}${up ? '-' + id : ''}" ${up ? 'class="up"' : ''}>${up ? esc(up) : SKILLS[skill]}</a>${at < 0 ? '' : `<span>Lesson ${at + 1} of ${data[skill].lessons.length}</span>`}</p>${body}</article></div>`;
}

export const setLink = (p, type, label) => {
  const n = p.groups.find(g => g.type === type).questions.length, d = store.sets[p.id]?.done[type];
  return `<li><a href="#set-${p.id}-${type}"><span>${label}</span><span class="st ${d ? (d[0] === d[1] ? 'full' : 'has') : ''}">${d ? `${d[0]}/${d[1]} right` : `${n} questions`}</span></a></li>`;
};

export function lessonPage(skill, l, player) {
  const list = data[skill].lessons, i = list.indexOf(l), prev = list[i - 1], next = list[i + 1];
  const d = l.drill, x = l.example, h = l.hard, s = store.lessons[l.id] ??= { ans: {} };
  const g = data[skill].guides[l.id], label = d.script ? 'Recording' : 'Passage';
  const mistakes = `<dl class="errs">${l.errors.map(([a, b]) => `<div><dt>${vi('span', a)}</dt><dd>${vi('span', b)}</dd></div>`).join('')}</dl>`;
  app.innerHTML = shell(skill, l.id, `<header><h1>${esc(l.title)}</h1></header>${stagesHTML([
    [['What it is', 'What it is', `${vi('p', l.what)}${table(l.cases)}
      <div class="rule"><b>Key rule</b>${vi('p', l.rule)}</div><div class="order"><b>Order of answers</b>${vi('p', l.order)}</div>`],
    ['Know first', 'What you need to know first', knowHTML(g)],
    kindsPart(skill, l.id),
    ['Signals', 'Signals to look for', table(l.signals)]],
    [['Method', 'Method, step by step', `<div class="eg"><b>${label}</b><p class="txt">${esc(x.text)}</p>${clip(x.audio)}${x.img ? picture(x.img, x.alt) : ''}<b>Question</b><p class="qq">${esc(x.q)}</p></div>
      <ol class="steps">${l.steps.map(([a, b]) => `<li>${vi('p', a)}${vi('p', b, 'class="ap"')}</li>`).join('')}</ol>
      <p class="ans">Answer: <b>${esc(x.a)}</b></p>`],
    ['Solved', 'A full exercise, solved', walkHTML(g, label)],
    ['Try it', 'Now you try, one step at a time', '<div class="try"></div>'],
    ['Harder', 'A harder example', `<div class="eg"><b>${label}</b><p class="txt">${esc(h.text)}</p>${clip(h.audio)}${h.q ? `<b>Question</b><p class="qq">${esc(h.q)}</p>` : ''}</div>
      <ol class="hard">${h.items.map(([a, b, c]) => `<li><p>${esc(a)}</p><b class="${b === '✗' ? 'x' : ''}">${b === '✗' ? 'Wrong' : b === '✓' ? 'Right' : esc(b)}</b>${vi('p', c)}</li>`).join('')}</ol>`]],
    strategyParts(skill, l.id, l.tactics, mistakes),
    [['Exercise', 'Practice', `<div class="cols ${player ? 'rec' : ''}"><div class="psg"></div><div>${player ? player.html(d) : ''}<form></form></div></div>`, 'drill'],
    ['More', 'More practice of this type', `<ul class="sets">${setsOf(skill, l.type || l.id).map(p => setLink(p, l.type || l.id, esc(p.title))).join('')}</ul>`]],
  ])}
    <div class="row nav2">${prev ? `<a href="#type-${prev.id}">Previous: ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#type-${next.id}">Next: ${esc(next.title)}</a>` : `<a href="#${skill}-tests">Next: mock tests</a>`}</div>`);
  mountStages($('.lesson'), l.id);
  mountTry($('.try'), l.id, g, label);
  player?.mount(app);

  const psg = $('.psg'), form = $('.drill form');
  const source = ev => { psg.innerHTML = player ? player.transcript(d, ev, s.done) : passageHTML(d, ev); };
  const draw = () => {
    form.innerHTML = d.groups.map(g => groupHTML(skill, g, d, s.ans, s.done)).join('') + (s.done
      ? `<div class="score" role="status"><b>${s.last}/${s.total} right</b>${vi('p', s.last === s.total ? data.notes.perfect : data.notes.retry)}</div><div class="row"><button class="btn line" type="button" data-again>Try again</button>${next ? `<a class="btn" href="#type-${next.id}">Next lesson</a>` : `<a class="btn" href="#${skill}-tests">Mock tests</a>`}</div>`
      : '<p class="checkrow"><button class="btn">Check answers</button></p>');
  };
  source(); draw();
  onAnswer(form, s.ans, save);
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (s.done) return;
    s.last = s.total = 0;
    eachQ([d], (q, g) => { s.total++; if (isRight(g, q, s.ans[q.n])) s.last++; });
    s.best = Math.max(s.best ?? 0, s.last);
    s.done = true;
    recordMistakes(skill, 'drill:' + l.id, d.groups, s.ans);
    draw(); source();
    form.scrollIntoView({ behavior: 'smooth' });
  });
  form.addEventListener('click', e => {
    if (e.target.dataset.ev) showEvidence(d, +e.target.dataset.ev, source);
    if ('again' in e.target.dataset) {
      for (const k in s.ans) delete s.ans[k];
      s.done = false; back.hidden = true;
      save(); source(); draw();
      $('.drill').scrollIntoView();
    }
  });
}

export function practicePage(skill) {
  const d = data[skill];
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>${SKILLS[skill]} practice</h1>${vi('p', data.notes.practice, 'class="lead"')}${subnav(skill, '-practice')}
    <p class="pickkind"><label for="kind">Question type</label><select id="kind"><option value="">All types</option>${d.lessons.map(l => `<option value="${l.type || l.id}">${esc(l.title)}</option>`).join('')}</select></p>
    <div class="bank"></div></div></section>${footer()}`;
  const draw = () => {
    const k = $('#kind').value;
    $('.bank').innerHTML = (k ? setsOf(skill, k) : d.practice).map(p => `<section><header><h2>${esc(p.title)}</h2><p>${esc(p.topic)}${p.paras ? `, ${words(p.paras.map(x => x.t).join(' '))} words` : ''}</p>${k ? '' : `<a href="#set-${p.id}">Do every question</a>`}</header>
      <ul class="sets">${p.groups.filter(g => !k || g.type === k).map(g => setLink(p, g.type, esc(lessonOf(skill, g.type).title))).join('')}</ul></section>`).join('');
  };
  draw();
  $('#kind').onchange = draw;
}
