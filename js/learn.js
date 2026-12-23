// Home, skill overview, foundations, lessons and the practice list.
import { $, $$, app, back, esc, md, vi, words, store, save, data, SKILLS, table, clip, picture, footer } from './util.js';
import { knowHTML, walkHTML, mountTry } from './guide.js';
import { isRight, eachQ, lessonOf, setsOf, passageHTML, groupHTML, onAnswer, showEvidence } from './quiz.js';

const progress = (skill, l) => {
  const type = l.type || l.id, all = setsOf(skill, type), own = store.lessons[l.id];
  const scores = all.map(p => store.sets[p.id]?.done[type]).filter(Boolean);
  if (own?.best != null) scores.push([own.best, own.total]);
  const sum = i => scores.reduce((t, x) => t + x[i], 0);
  return { done: scores.length, all: all.length + 1, pct: scores.length ? Math.round(100 * sum(0) / sum(1)) : null };
};
const status = p => p.pct == null ? '<span class="st">Not started</span>' : `<span class="st ${p.done === p.all ? 'full' : 'has'}">${p.done}/${p.all} sets, ${p.pct}% right</span>`;

export function homePage() {
  const n = data.notes;
  app.innerHTML = `<section class="hero"><div class="wrap"><div><h1>IELTS Practice</h1>${vi('p', n.home, 'class="lead"')}</div>
    <div class="demo"><p class="txt" id="dt">Tea came to the town in 1890, when a merchant opened a small shop by the river.</p>
    <p class="q">Tea was first sold in the town in the twentieth century.</p>
    <div class="picks">${['TRUE', 'FALSE', 'NOT GIVEN'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
    ${vi('p', n.demo.start, 'class="say" role="status"')}</div></div></section>
    <section class="sect"><div class="wrap skills">${Object.entries(SKILLS).map(([k, t]) => `<article><h2>${t}</h2>${vi('p', n[k])}${skillLinks(k)}</article>`).join('')}</div></section>${footer()}`;
  $('.demo').addEventListener('click', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    $$('.demo button').forEach(b => b.className = b.dataset.k === 'FALSE' ? 'good' : b.dataset.k === k ? 'bad' : '');
    $('#dt').innerHTML = 'Tea came to the town <mark>in 1890</mark>, when a merchant opened a small shop by the river.';
    $('.demo .say').textContent = n.demo[k];
  });
}
const skillLinks = k => {
  const d = data[k], total = k === 'writing' ? `${d.practice.length - d.tests.flatMap(t => t.tasks).length} tasks` : `${d.practice.flatMap(p => p.groups).flatMap(g => g.questions).length} questions`;
  return `<ul class="sets"><li><a href="#${k}"><span>Learn</span><span class="st">${d.lessons.length} lessons</span></a></li>
    <li><a href="#${k}-practice"><span>Practice</span><span class="st">${total}</span></a></li>
    <li><a href="#${k}-tests"><span>Mock tests</span><span class="st">${d.tests.length} full tests</span></a></li></ul>`;
};

export const subnav = (skill, on) => `<nav class="sub" aria-label="${SKILLS[skill]}">${[['', 'Learn'], ['-practice', 'Practice'], ['-tests', 'Mock tests']].map(([s, t]) =>
  `<a href="#${skill}${s}" ${s === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

export function skillPage(skill) {
  const d = data[skill], groups = [...new Set(d.lessons.map(l => l.group))];
  const next = d.lessons.find(l => store.lessons[l.id]?.best == null);
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>${SKILLS[skill]}</h1>${vi('p', data.notes[skill], 'class="lead"')}${subnav(skill, '')}
    <p class="row startrow"><a class="btn line" href="#${skill}-basics">Read this first: foundations</a>${next ? `<a class="btn" href="#type-${next.id}">Next lesson: ${esc(next.title)}</a>` : ''}</p>
    <div class="kinds">${groups.map(gr => `<div><h2>${esc(gr)}</h2><ul>${d.lessons.filter(l => l.group === gr).map(l =>
      `<li><a href="#type-${l.id}"><b>${esc(l.title)}</b>${status(progress(skill, l))}</a></li>`).join('')}</ul></div>`).join('')}</div></div></section>${footer()}`;
}

export function basicsPage(skill) {
  const b = data[skill].basics;
  app.innerHTML = shell(skill, 'basics', `<header><h1>${esc(b.title)}</h1></header>${b.blocks.map(x => `<section class="part"><h2 lang="vi">${esc(x.h)}</h2>${x.p ? vi('p', x.p) : ''}${clip(x.audio)}${x.table ? table(x.table) : ''}
    ${x.list ? `<ul>${x.list.map(t => vi('li', t)).join('')}</ul>` : ''}${x.steps ? `<ol>${x.steps.map(t => vi('li', t)).join('')}</ol>` : ''}</section>`).join('')}
    <div class="row nav2"><a class="btn" href="#type-${data[skill].lessons[0].id}">First lesson: ${esc(data[skill].lessons[0].title)}</a></div>`);
}
// Lesson pages share a side list of all lessons (wide screens only).
export const shell = (skill, id, body) => `<div class="wrap shell"><nav class="side" aria-label="Lessons"><a href="#${skill}-basics" ${id === 'basics' ? 'aria-current="page"' : ''}>Foundations</a>${data[skill].lessons.map(l =>
  `<a href="#type-${l.id}" ${l.id === id ? 'aria-current="page"' : ''}>${esc(l.title)}</a>`).join('')}</nav><article class="lesson">${body}</article></div>`;

export const setLink = (p, type, label) => {
  const n = p.groups.find(g => g.type === type).questions.length, d = store.sets[p.id]?.done[type];
  return `<li><a href="#set-${p.id}-${type}"><span>${label}</span><span class="st ${d ? (d[0] === d[1] ? 'full' : 'has') : ''}">${d ? `${d[0]}/${d[1]} right` : `${n} questions`}</span></a></li>`;
};

export function lessonPage(skill, l, player) {
  const list = data[skill].lessons, i = list.indexOf(l), prev = list[i - 1], next = list[i + 1];
  const d = l.drill, x = l.example, h = l.hard, s = store.lessons[l.id] ??= { ans: {} };
  const g = data[skill].guides[l.id], label = d.script ? 'Recording' : 'Passage';
  const parts = [['p1', 'What it is'], ['p2', 'Know first'], ['p3', 'Method'], ['p4', 'Solved'], ['p5', 'Try it'], ['p6', 'Signals'], ['p7', 'Harder'], ['p8', 'Tactics'], ['p9', 'Mistakes'], ['p10', 'Practice']];
  const li = t => vi('li', t);
  app.innerHTML = shell(skill, l.id, `<header><h1>${esc(l.title)}</h1></header>
    <div class="jump">${parts.map(([k, t]) => `<button type="button" data-to="${k}">${t}</button>`).join('')}</div>
    <section class="part" id="p1"><h2>What it is</h2>${vi('p', l.what)}${table(l.cases)}
      <div class="rule"><b>Key rule</b>${vi('p', l.rule)}</div><div class="order"><b>Order of answers</b>${vi('p', l.order)}</div></section>
    <section class="part" id="p2"><h2>What you need to know first</h2>${knowHTML(g)}</section>
    <section class="part" id="p3"><h2>Method, step by step</h2>
      <div class="eg"><b>${label}</b><p class="txt">${esc(x.text)}</p>${clip(x.audio)}${x.img ? picture(x.img, x.alt) : ''}<b>Question</b><p class="qq">${esc(x.q)}</p></div>
      <ol class="steps">${l.steps.map(([a, b]) => `<li>${vi('p', a)}${vi('p', b, 'class="ap"')}</li>`).join('')}</ol>
      <p class="ans">Answer: <b>${esc(x.a)}</b></p></section>
    <section class="part" id="p4"><h2>A full exercise, solved</h2>${walkHTML(g, label)}</section>
    <section class="part" id="p5"><h2>Now you try, one step at a time</h2><div class="try"></div></section>
    <section class="part" id="p6"><h2>Signals to look for</h2>${table(l.signals)}</section>
    <section class="part" id="p7"><h2>A harder example</h2>
      <div class="eg"><b>${label}</b><p class="txt">${esc(h.text)}</p>${clip(h.audio)}${h.q ? `<b>Question</b><p class="qq">${esc(h.q)}</p>` : ''}</div>
      <ol class="hard">${h.items.map(([a, b, c]) => `<li><p>${esc(a)}</p><b class="${b === '✗' ? 'x' : ''}">${b === '✗' ? 'Wrong' : b === '✓' ? 'Right' : esc(b)}</b>${vi('p', c)}</li>`).join('')}</ol></section>
    <section class="part" id="p8"><h2>Timing and tactics</h2><ul>${l.tactics.map(li).join('')}</ul></section>
    <section class="part" id="p9"><h2>Common mistakes</h2><dl class="errs">${l.errors.map(([a, b]) => `<div><dt>${vi('span', a)}</dt><dd>${vi('span', b)}</dd></div>`).join('')}</dl></section>
    <section class="part drill" id="p10"><h2>Practice</h2><div class="cols ${player ? 'rec' : ''}"><div class="psg"></div><div>${player ? player.html(d) : ''}<form></form></div></div>
      <h3 class="more">More practice of this type</h3><ul class="sets">${setsOf(skill, l.type || l.id).map(p => setLink(p, l.type || l.id, esc(p.title))).join('')}</ul></section>
    <div class="row nav2">${prev ? `<a href="#type-${prev.id}">Previous: ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#type-${next.id}">Next: ${esc(next.title)}</a>` : `<a href="#${skill}-tests">Next: mock tests</a>`}</div>`);
  $$('[data-to]').forEach(b => b.onclick = () => $('#' + b.dataset.to).scrollIntoView({ behavior: 'smooth' }));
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
    save(); draw(); source();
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
