// The split screen used for practice sets and timed mock tests.
import { $, $$, app, back, esc, vi, store, save, getJSON, data, SKILLS, footer } from './util.js';
import { isRight, eachQ, lessonOf, passageHTML, groupHTML, onAnswer, showEvidence } from './quiz.js';
import { subnav } from './learn.js';
import { recordMistakes, clock as mmss } from './progress.js';

// Approximate bands by number of correct answers out of 40.
const BANDS = {
  reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]],
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5]]
};
export const band = (skill, n) => (BANDS[skill].find(([min]) => n >= min) || [0, 'below 2.5'])[1];
const DONE_LABEL = { reading: 'Passage', listening: 'Transcript' };

let tick;
export const leaveRoom = () => { clearInterval(tick); document.body.classList.remove('inexam'); back.hidden = true; };

// Two panes side by side; on a phone, two buttons at the bottom switch between them.
export function room(skill, bar, foot) {
  leaveRoom();
  document.body.classList.add('inexam');
  app.innerHTML = `<div class="exam ${skill}" data-pane="read"><header class="bar">${bar}</header>
    <section class="pane read-p psg" tabindex="0" aria-label="${DONE_LABEL[skill]}"></section><section class="pane ask-p" aria-label="Questions"></section>
    <footer class="low-bar"><button class="sw" data-pane="read">${DONE_LABEL[skill]}</button><button class="sw" data-pane="ask">Questions</button>${foot}</footer></div>`;
  const el = $('.exam');
  const pane = k => { el.dataset.pane = k; $$('.sw', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.pane === k)); };
  return { el, read: $('.read-p'), ask: $('.ask-p'), pane };
}

export function practiceRoom(skill, p, type, player) {
  const groups = p.groups.filter(g => !type || g.type === type);
  const s = store.sets[p.id] ??= { ans: {}, done: {} };
  const { el, read, ask, pane } = room(skill, `<a href="${type ? '#type-' + lessonOf(skill, type).id : `#${skill}-practice`}">Exit</a><h1 class="ttl">${esc(p.title)}</h1>`, '');
  let from = Date.now();
  const revealed = () => groups.every(g => s.done[g.type]);
  const source = ev => { read.innerHTML = player ? player.transcript(p, ev, revealed()) : passageHTML(p, ev); };
  ask.innerHTML = (player ? player.html(p) : '') + groups.map(g => `<form data-g="${g.type}"></form>`).join('') +
    `<div class="row nav2">${type && p.groups.length > 1 ? `<a class="btn line" href="#set-${p.id}">Other questions on this ${player ? 'recording' : 'passage'}</a>` : ''}<a href="#${skill}-practice">All practice sets</a></div>`;
  const draw = g => {
    const d = s.done[g.type];
    $(`[data-g=${g.type}]`, ask).innerHTML = groupHTML(skill, g, p, s.ans, !!d) + (d
      ? `<div class="score row" role="status"><b>${d[0]}/${d[1]} right${d[2] ? ` in ${mmss(d[2])}` : ''}</b>${d[2] && !player ? `<span>Target: ${mmss(d[1] * 90)} or less</span>` : ''}<button class="btn line" type="button" data-again>Try again</button></div>`
      : '<p class="checkrow"><button class="btn">Check answers</button></p>');
  };
  source(); groups.forEach(draw);
  player?.mount(ask);
  onAnswer(ask, s.ans, save);
  ask.addEventListener('submit', e => {
    e.preventDefault();
    const g = groups.find(x => x.type === e.target.dataset.g);
    if (s.done[g.type]) return;
    s.done[g.type] = [g.questions.filter(q => isRight(g, q, s.ans[q.n])).length, g.questions.length, (Date.now() - from) / 1000 | 0];
    from = Date.now();
    recordMistakes(skill, 'set:' + p.id, [g], s.ans); draw(g); source();
    e.target.scrollIntoView({ behavior: 'smooth' });
  });
  el.addEventListener('click', e => {
    const d = e.target.dataset;
    if (d.pane && e.target.tagName === 'BUTTON') { pane(d.pane); back.hidden = true; }
    if (d.ev) { pane('read'); showEvidence(p, +d.ev, ev => { read.innerHTML = player ? player.transcript(p, ev, true) : passageHTML(p, ev); }, () => pane('ask')); }
    if ('again' in d) {
      const form = e.target.closest('form'), g = groups.find(x => x.type === form.dataset.g);
      g.questions.forEach(q => delete s.ans[q.n]);
      delete s.done[g.type];
      save(); draw(g); source(); form.scrollIntoView();
    }
  });
  pane(player ? 'ask' : 'read');
}

/* Mock tests */
export function testsPage(skill) {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>${SKILLS[skill]} mock tests</h1>${vi('p', data.notes.tests, 'class="lead"')}${subnav(skill, '-tests')}${data[skill].tests.map(t => {
    const s = store.tests[t.id];
    const note = !s ? 'Not started' : s.done ? `Last score: ${s.right}/${s.total}` : `In progress: ${Object.values(s.ans).filter(Boolean).length} answered`;
    return `<div class="testrow"><div><h2>${esc(t.title)}</h2><p>${esc(t.about)}</p><p><b>${note}</b></p></div><a class="btn ${s && !s.done ? '' : 'line'}" href="#test-${t.id}">${!s ? 'Open test' : s.done ? 'See results' : 'Continue'}</a></div>`;
  }).join('')}</div></section>${footer()}`;
}

export async function testPage(skill, meta, player) {
  meta.full ??= await getJSON(meta.file);
  if (location.hash !== '#test-' + meta.id) return;
  const s = store.tests[meta.id], t = { skill, player, ...meta.full, id: meta.id };
  !s ? startPage(t) : s.done ? resultPage(t) : testRoom(t);
}

function startPage(t) {
  app.innerHTML = `<section class="sect start"><div class="wrap"><h1>${esc(t.title)}</h1><p class="lead">${t.passages.map(p => esc(p.title)).join(', ')}</p><ul>${data.notes.start[t.skill].map(x => vi('li', x)).join('')}</ul>
    <div class="row"><button class="btn" data-m="${t.minutes}">Start ${t.minutes}-minute test</button><button class="btn line" data-m="0">Start without a timer</button></div></div></section>`;
  $$('[data-m]').forEach(b => b.onclick = () => {
    store.tests[t.id] = { ans: {}, p: 0, end: +b.dataset.m ? Date.now() + b.dataset.m * 60000 : null };
    save(); testRoom(t);
  });
}

function finish(t) {
  t.player?.stop();
  const s = store.tests[t.id];
  s.right = s.total = 0; s.types = {};
  eachQ(t.passages, (q, g) => {
    const r = s.types[g.type] ??= [0, 0];
    r[1]++; s.total++;
    if (isRight(g, q, s.ans[q.n])) { r[0]++; s.right++; }
  });
  s.done = true;
  recordMistakes(t.skill, 'test:' + t.id, t.passages.flatMap(p => p.groups), s.ans);
  resultPage(t);
}

function resultPage(t) {
  leaveRoom();
  const s = store.tests[t.id], rows = Object.entries(s.types).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>${esc(t.title)}: results</h1><div class="result">
    <div><div class="big"><strong>${s.right}/${s.total}</strong><p>Estimated band: <b>${band(t.skill, s.right)}</b></p>${vi('p', data.notes.band)}</div>
    <div class="row startrow"><button class="btn" data-review>Review answers</button><button class="btn line" data-redo>Take the test again</button></div></div>
    <div><h2>What to revise first</h2>${vi('p', data.notes.review, 'class="lead"')}
    <div class="bars">${rows.map(([k, [r, n]]) => { const l = lessonOf(t.skill, k); return `<a href="#type-${l.id}"><span>${esc(l.title)}</span><span>${r}/${n}</span><i style="--w:${r / n * 100}%"></i></a>`; }).join('')}</div></div></div></div></section>
    <dialog id="redo"><h3>Take this test again?</h3>${vi('p', data.notes.redo)}<div class="row"><button class="btn" data-yes>Delete and start again</button><button class="btn line" data-no>Keep results</button></div></dialog>`;
  scrollTo(0, 0);
  $('[data-review]').onclick = () => testRoom(t);
  $('[data-redo]').onclick = () => $('#redo').showModal();
  $('[data-no]').onclick = () => $('#redo').close();
  $('[data-yes]').onclick = () => { delete store.tests[t.id]; save(); startPage(t); };
}

function testRoom(t) {
  const s = store.tests[t.id], all = [], { player } = t;
  eachQ(t.passages, (q, g, p) => all.push({ q, g, i: t.passages.indexOf(p) }));
  const { el, read, ask, pane } = room(t.skill, `${s.done ? '<button data-result>Results</button>' : `<a href="#${t.skill}-tests">Exit</a>`}
    <div class="tabs">${t.passages.map((_, i) => `<button data-p="${i}" aria-label="Part ${i + 1}"><span>Part&nbsp;</span>${i + 1}</button>`).join('')}</div>
    ${s.done ? `<b>${s.right}/${s.total}</b>` : `${s.end ? '<span id="clock" role="timer"></span>' : ''}<button class="send" data-send>Submit</button>`}`, '<button class="cnt" data-list></button>');
  app.insertAdjacentHTML('beforeend', `<dialog id="list"><h3>Go to question</h3><div class="grid40"></div><button class="btn line" data-close>Close</button></dialog>
    <dialog id="sure"><h3></h3>${vi('p', '')}<div class="row"><button class="btn" data-ok>Submit</button><button class="btn line" data-close>Keep working</button></div></dialog>`);
  if (player && !s.done) el.classList.add('solo');
  const answered = () => all.filter(({ q }) => (s.ans[q.n] || '').trim()).length;
  const count = () => { $('[data-list]').textContent = s.done ? 'All questions' : `${answered()}/${all.length}`; };
  const source = (p, ev) => { read.innerHTML = player ? player.transcript(p, ev, s.done) : passageHTML(p, ev); };
  const go = i => {
    const p = t.passages[i];
    s.p = i; save(); back.hidden = true;
    $$('[data-p]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === i));
    source(p);
    ask.innerHTML = (player ? player.html(p, s.done ? null : s) : '') + p.groups.map(g => groupHTML(t.skill, g, p, s.ans, s.done)).join('');
    player?.mount(ask, s.done ? null : s);
    read.scrollTop = ask.scrollTop = 0;
  };
  const jump = n => {
    const { i } = all.find(x => x.q.n === n);
    if (i !== s.p) go(i);
    pane('ask');
    ($('#item' + n) || $('#q' + n)).scrollIntoView({ block: 'center' });
  };
  go(s.p); count(); pane(s.done || player ? 'ask' : 'read');
  onAnswer(ask, s.ans, () => { save(); count(); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.p) { go(+d.p); pane(s.done || player ? 'ask' : 'read'); }
    if (d.pane) { pane(d.pane); back.hidden = true; }
    if (d.ev) { const p = t.passages[s.p]; pane('read'); showEvidence(p, +d.ev, ev => source(p, ev), () => pane('ask')); }
    if ('result' in d) resultPage(t);
    if ('list' in d) {
      $('.grid40').innerHTML = all.map(({ q, g }) => `<button data-n="${q.n}" class="${s.done ? (isRight(g, q, s.ans[q.n]) ? 'good' : 'bad') : s.ans[q.n]?.trim() ? 'on' : ''}">${q.n}</button>`).join('');
      $('#list').showModal();
    }
    if ('send' in d) {
      const left = all.length - answered();
      $('#sure h3').textContent = left ? `Submit with ${left} unanswered?` : 'Submit your answers?';
      $('#sure p').textContent = left ? data.notes.unanswered : '';
      $('#sure').showModal();
    }
  });
  $$('dialog [data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('.grid40').onclick = e => { if (e.target.dataset.n) { $('#list').close(); jump(+e.target.dataset.n); } };
  $('[data-ok]').onclick = () => finish(t);
  if (s.end && !s.done) {
    const clock = $('#clock');
    const run = () => {
      const left = Math.max(0, Math.ceil((s.end - Date.now()) / 1000));
      clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      clock.classList.toggle('low', left < 300);
      if (!left) finish(t);
    };
    tick = setInterval(run, 1000);
    run();
  }
}
