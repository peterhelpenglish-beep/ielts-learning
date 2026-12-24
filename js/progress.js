// Mastery: which question types are secure, which mistakes are due for review, and what to do next.
import { $, app, esc, vi, store, save, getJSON, data, back, SKILLS, table, footer, icon, lessonRow } from './util.js';
import { isRight, lessonOf, setsOf, passageHTML, groupHTML, onAnswer, showEvidence } from './quiz.js';
import { room, band } from './exam.js';

const DAY = 864e5, GAPS = [1, 3, 7]; // days until the next look at a mistake; right three times in a row clears it
const today = () => new Date().setHours(0, 0, 0, 0);
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Called every time a group of questions is marked. src is "drill:<lesson>", "set:<set>" or "test:<test>".
export function recordMistakes(skill, src, groups, ans) {
  for (const g of groups) for (const q of g.questions) {
    if (!isRight(g, q, ans[q.n])) store.wrong[`${src}/${q.n}`] = { skill, src, n: q.n, type: g.type, step: 0, due: today() + DAY };
  }
  save();
}
const mistakes = () => Object.entries(store.wrong);
const due = () => mistakes().filter(([, w]) => w.due <= Date.now());

export const dueCount = () => due().length;

export function level(skill, l) {
  const type = l.type || l.id, own = store.lessons[l.id], all = setsOf(skill, type);
  const scores = all.map(p => store.sets[p.id]?.done[type]).filter(Boolean);
  if (own?.best != null) scores.push([own.best, own.total]);
  const exercises = scores.length;
  for (const t of data[skill].tests) if (store.tests[t.id]?.done && store.tests[t.id].types[type]) scores.push(store.tests[t.id].types[type]);
  const sum = i => scores.reduce((t, x) => t + x[i], 0), pct = scores.length ? Math.round(100 * sum(0) / sum(1)) : null;
  const name = pct == null ? (own?.step ? 'Learning' : 'Not started') : exercises < 3 ? 'Learning' : pct < 80 ? 'Practising' : 'Mastered';
  return { name, pct, exercises, all: all.length + 1 };
}

const quizSkills = () => Object.keys(SKILLS).filter(k => data[k].practice[0].groups);
export function nextStep() {
  const n = due().length;
  if (n) return { href: '#review', text: `Review ${n} mistake${n > 1 ? 's' : ''}`, why: 'review' };
  const types = quizSkills().flatMap(k => data[k].lessons.map(l => ({ k, l, v: level(k, l) })));
  const started = types.find(x => x.v.name !== 'Not started' && store.lessons[x.l.id]?.best == null) || types.find(x => x.v.exercises === 0);
  const weak = types.filter(x => x.v.exercises && x.v.name !== 'Mastered').sort((a, b) => a.v.pct - b.v.pct)[0];
  // Finish practising the types already met before opening too many new ones.
  const open = types.filter(x => x.v.exercises && x.v.name !== 'Mastered').length;
  if (weak && (open > 2 || !started)) {
    const type = weak.l.type || weak.l.id, set = setsOf(weak.k, type).find(p => !store.sets[p.id]?.done[type]);
    return set ? { href: `#set-${set.id}-${type}`, text: `${weak.l.title}: ${set.title}`, why: 'weak' } : { href: `#type-${weak.l.id}`, text: `Study again: ${weak.l.title}`, why: 'again' };
  }
  if (started) return { href: `#type-${started.l.id}`, text: `${SKILLS[started.k]}: ${started.l.title}`, why: 'lesson' };
  for (const k of quizSkills()) for (const t of data[k].tests) if (!store.tests[t.id]?.done) return { href: `#test-${t.id}`, text: `${SKILLS[k]}: ${t.title}`, why: 'test' };
  return { href: '#writing', text: 'Write an essay', why: 'write' };
}
export const nextHTML = () => { const x = nextStep(); return `<div class="next"><div><h2>Next step</h2>${vi('p', data.notes.next[x.why])}</div><a class="btn" href="${x.href}">${esc(x.text)}</a></div>`; };

const quizRow = (k, l) => {
  const v = level(k, l);
  return { w: v.pct ?? 0, state: v.name === 'Mastered' ? 'full' : v.name === 'Not started' ? '' : 'has', note: `${v.pct == null ? '' : `${v.name}, ${v.pct}% right. `}${v.exercises} of ${v.all} exercises` };
};
const openRow = (k, l) => {
  const all = data[k].practice.filter(p => p.type === l.id), did = all.filter(p => k === 'writing' ? store.essays[p.id]?.done : store.talks[p.id]?.n).length;
  return { w: 100 * did / all.length, state: did === all.length ? 'full' : did ? 'has' : '', note: `${did} of ${all.length} ${k === 'writing' ? 'essays written' : 'topics answered'}` };
};
export function progressPage() {
  const n = data.notes, waiting = mistakes().length, now = due().length;
  const tests = quizSkills().flatMap(k => data[k].tests.map(t => ({ k, t, s: store.tests[t.id] }))).filter(x => x.s?.done);
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Your progress</h1>${nextHTML()}
    <div class="prog">${Object.keys(SKILLS).map(k => {
      const rows = data[k].lessons.map(l => ({ l, ...(quizSkills().includes(k) ? quizRow(k, l) : openRow(k, l)) })), full = rows.filter(r => r.state === 'full').length;
      return `<details ${rows.some(r => r.state) ? 'open' : ''}><summary>${icon(k)}<h2>${SKILLS[k]}</h2><span class="st">${full} of ${rows.length} ${quizSkills().includes(k) ? 'mastered' : 'finished'}</span><i class="meter" style="--w:${rows.reduce((t, r) => t + r.w, 0) / rows.length}%"></i></summary>
        <ul class="rows">${rows.map(r => lessonRow(`#type-${r.l.id}`, r.l.title, r.state, r.note, r.w)).join('')}</ul></details>`;
    }).join('')}</div>
    ${vi('p', n.levels, 'class="lead"')}
    <section class="part"><h2>Mistakes to review</h2>${vi('p', n.mistakes)}<p class="row startrow"><b>${now} due now, ${waiting - now} later</b>${waiting ? `<a class="btn ${now ? '' : 'line'}" href="#review">${now ? 'Review now' : 'Review early'}</a>` : ''}</p></section>
    <section class="part"><h2>Mock test results</h2>${tests.length ? `<table class="tbl"><thead><tr><th>Test</th><th>Score</th><th>Estimated band</th></tr></thead><tbody>${tests.map(x => `<tr><td>${SKILLS[x.k]}: ${esc(x.t.title)}</td><td>${x.s.right}/${x.s.total}</td><td>${band(x.k, x.s.right)}</td></tr>`).join('')}</tbody></table>` : '<p>No test finished yet.</p>'}</section>
    <section class="part"><h2>Study plan</h2>${vi('p', n.plan.p)}${table(n.plan.table)}</section>
    <section class="part"><h2>Keep a copy</h2>${vi('p', n.backup)}<p class="row startrow"><button class="btn line" type="button" data-save>Download progress</button><label class="btn line">Restore from a file<input type="file" accept=".json,application/json" hidden></label><span role="status" class="said"></span></p></section>
    </div></section>${footer()}`;
  $('[data-save]').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store)], { type: 'application/json' }));
    a.download = 'ielts-progress.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $('.prog ~ * input[type=file]').onchange = async e => {
    try {
      const x = JSON.parse(await e.target.files[0].text());
      if (!x.lessons || !x.sets || !x.tests) throw Error('not a progress file');
      Object.assign(store, x);
      save(); progressPage();
      $('.said').textContent = 'Progress restored.';
    } catch { $('.said').textContent = 'This is not a progress file from this site. Nothing was changed.'; }
  };
}

/* Review: one earlier mistake at a time, with its passage or recording */
async function sourceOf(w) {
  const [kind, id] = w.src.split(':');
  if (kind === 'drill') return data[w.skill].lessons.find(l => l.id === id)?.drill;
  if (kind === 'set') return data[w.skill].practice.find(p => p.id === id);
  const meta = data[w.skill].tests.find(t => t.id === id);
  if (!meta) return;
  meta.full ??= await getJSON(meta.file);
  return meta.full.passages.find(p => p.groups.some(g => g.questions.some(q => q.n === w.n)));
}
// The group cut down to one question; the other gaps in a table or summary are filled in.
function only(g, n) {
  const i = g.questions.findIndex(q => q.n === n), q = g.questions[i], from = i - i % 2;
  if (g.type === 'two') return { ...g, pairs: [g.pairs[from / 2]], questions: g.questions.slice(from, from + 2) };
  const shown = x => Array.isArray(x.a) ? x.a[0] : g.options.find(o => o.k === x.a)?.t || x.a;
  let layout = g.layout && JSON.stringify(g.layout);
  if (layout) for (const x of g.questions) if (x !== q) layout = layout.replace(`{${x.n}}`, JSON.stringify(shown(x)).slice(1, -1));
  return { ...g, questions: [q], ...(layout && { layout: JSON.parse(layout) }) };
}

export async function reviewPage(player) {
  let list = due();
  if (!list.length) list = mistakes();
  list = list.sort((a, b) => a[1].due - b[1].due).slice(0, 20);
  const total = list.length;
  let cleared = 0, right = 0;
  const step = async () => {
    const [key, w] = list.shift() || [];
    if (!key) return finish();
    const p = await sourceOf(w);
    if (location.hash !== '#review') return;
    const whole = p?.groups.find(g => g.questions.some(q => q.n === w.n));
    if (!whole) { delete store.wrong[key]; save(); return step(); } // the exercise no longer exists
    const g = only(whole, w.n), ans = {}, sound = w.skill === 'listening' && player;
    const { el, read, ask, pane } = room(w.skill, `<a href="#progress">Exit</a><b class="ttl">Review ${total - list.length} of ${total}</b>`, '');
    let done = false;
    const source = ev => { read.innerHTML = sound ? sound.transcript(p, ev, done) : passageHTML(p, ev); };
    const line = sound && p.script.findIndex(x => x.t.includes(g.questions[0].ev));
    ask.innerHTML = (sound ? sound.html(p, null, p.script[Math.max(0, line - 1)].at) : '') + '<form></form>';
    const form = $('form', ask);
    const draw = () => {
      form.innerHTML = groupHTML(w.skill, g, p, ans, done) + (done ? `<div class="row nav2"><button class="btn" type="button" data-next>${list.length ? 'Next question' : 'Finish'}</button><a href="#type-${lessonOf(w.skill, w.type).id}">Open the lesson</a></div>` : '<p class="checkrow"><button class="btn">Check answer</button></p>');
    };
    source(); draw();
    sound && sound.mount(ask);
    onAnswer(form, ans, () => { });
    form.onsubmit = e => {
      e.preventDefault();
      if (done) return;
      done = true;
      if (g.questions.every(q => isRight(g, q, ans[q.n]))) {
        right++; w.step++;
        if (w.step >= GAPS.length) { delete store.wrong[key]; cleared++; } else w.due = today() + GAPS[w.step] * DAY;
      } else { w.step = 0; w.due = today() + DAY; }
      save(); draw(); source();
    };
    el.addEventListener('click', e => {
      const d = e.target.dataset;
      if (d.pane && e.target.tagName === 'BUTTON') { pane(d.pane); back.hidden = true; }
      if (d.ev) { pane('read'); showEvidence(p, +d.ev, source, () => pane('ask')); }
      if ('next' in d) step();
    });
    pane('ask');
  };
  const finish = () => {
    player.stop();
    document.body.classList.remove('inexam');
    app.innerHTML = `<section class="sect"><div class="wrap"><h1>Review</h1>${total ? `<div class="big"><strong>${right}/${total}</strong><p>${cleared ? `${cleared} cleared for good.` : 'Right answers come back in a few days.'}</p></div>` : '<p class="lead">No mistakes to review.</p>'}${nextHTML()}<p class="row startrow"><a href="#progress">See your progress</a></p></div></section>`;
  };
  await step();
}
