// Writing: lessons with annotated model answers, a timed editor and simple form checks.
import { $, $$, app, esc, vi, words, store, save, data, table, footer } from './util.js';
import { subnav, shell } from './learn.js';
import { knowHTML, walkHTML, mountTry } from './guide.js';
import { visualHTML, drawPlots } from './visual.js';

const MIN = { 1: 150, 2: 250 }, MINUTES = { 1: 20, 2: 40 };
const taskOf = id => data.writing.practice.find(t => t.id === id);
const inTests = () => data.writing.tests.flatMap(t => t.tasks);
const extra = l => data.writing.practice.filter(t => t.type === l.id && t.id !== l.sample && !inTests().includes(t.id));
const state = t => { const e = store.essays[t.id]; return !e?.text ? 'Not started' : `${words(e.text)} words${e.done ? ', finished' : ''}`; };
const taskLink = t => `<li><a href="#write-${t.id}"><span>${esc(t.title)}</span><span class="st ${store.essays[t.id]?.done ? 'full' : store.essays[t.id]?.text ? 'has' : ''}">${state(t)}</span></a></li>`;

export function writingPage() {
  const d = data.writing, groups = [...new Set(d.lessons.map(l => l.group))];
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Writing</h1>${vi('p', data.notes.writing, 'class="lead"')}${subnav('writing', '')}
    <p class="row startrow"><a class="btn line" href="#writing-basics">Read this first: foundations</a></p>
    <div class="kinds two">${groups.map(g => `<div><h2>${esc(g)}</h2><ul>${d.lessons.filter(l => l.group === g).map(l => {
      const n = extra(l).filter(t => store.essays[t.id]?.done).length;
      return `<li><a href="#type-${l.id}"><b>${esc(l.title)}</b><span class="st ${n ? 'full' : ''}">${n ? 'Essay written' : 'Not started'}</span></a></li>`;
    }).join('')}</ul></div>`).join('')}</div></div></section>${footer()}`;
}
export function writingPractice() {
  const d = data.writing;
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Writing practice</h1>${vi('p', data.notes.editor, 'class="lead"')}${subnav('writing', '-practice')}
    <div class="bank">${[1, 2].map(n => `<section><header><h2>Task ${n}</h2><p>${MINUTES[n]} minutes, at least ${MIN[n]} words</p></header><ul class="sets">${d.practice.filter(t => t.task === n && !inTests().includes(t.id)).map(taskLink).join('')}</ul></section>`).join('')}</div></div></section>${footer()}`;
}
export function writingTests() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Writing mock tests</h1>${vi('p', data.notes.start.writing.join(' '), 'class="lead"')}${subnav('writing', '-tests')}${data.writing.tests.map(t =>
    `<div class="testrow"><div><h2>${esc(t.title)}</h2><p>${esc(t.about)}</p><p><b>${store.tests[t.id]?.done ? 'Finished' : store.tests[t.id] ? 'In progress' : 'Not started'}</b></p></div><a class="btn" href="#test-${t.id}">Open test</a></div>`).join('')}</div></section>${footer()}`;
}

const modelHTML = t => `<div class="model">${t.model.map(p => `<div><p class="par">${esc(p.t)}</p>${vi('p', p.note, 'class="note"')}</div>`).join('')}</div>
  <p class="src">${words(t.model.map(p => p.t).join(' '))} words. Model answer written for this site.${t.task === 1 ? ' The figures and places are invented.' : ''}</p>`;
const promptHTML = t => `<div class="prompt"><p>${esc(t.prompt)}</p><p>Write at least ${MIN[t.task]} words.</p></div>${visualHTML(t.visual)}`;

export function writingLesson(l) {
  const list = data.writing.lessons, i = list.indexOf(l), prev = list[i - 1], next = list[i + 1], t = taskOf(l.sample), g = data.writing.guides[l.id];
  store.lessons[l.id] ??= {};
  const parts = [['p1', 'What it is'], ['p2', 'Structure'], ['p3', 'Know first'], ['p4', 'Method'], ['p5', 'Solved'], ['p6', 'Try it'], ['p7', 'Language'], ['p8', 'Model answer'], ['p9', 'Mistakes'], ['p10', 'Practice']];
  app.innerHTML = shell('writing', l.id, `<header><h1>${esc(l.title)}</h1></header>
    <div class="jump">${parts.map(([k, n]) => `<button type="button" data-to="${k}">${n}</button>`).join('')}</div>
    <section class="part" id="p1"><h2>What it is</h2>${vi('p', l.what)}</section>
    <section class="part" id="p2"><h2>Structure</h2>${table(l.structure)}</section>
    <section class="part" id="p3"><h2>What you need to know first</h2>${knowHTML(g)}</section>
    <section class="part" id="p4"><h2>Method, step by step</h2><div class="egt">${promptHTML(t)}</div>
      <ol class="steps">${l.steps.map(([a, b]) => `<li>${vi('p', a)}${vi('p', b, 'class="ap"')}</li>`).join('')}</ol></section>
    <section class="part" id="p5"><h2>From question to finished answer</h2>${walkHTML(g, 'Task')}</section>
    <section class="part" id="p6"><h2>Now you try, one step at a time</h2><div class="try"></div></section>
    <section class="part" id="p7"><h2>Useful language</h2>${table({ head: ['Purpose', 'Expressions'], rows: l.phrases })}</section>
    <section class="part" id="p8"><h2>Model answer</h2>${modelHTML(t)}</section>
    <section class="part" id="p9"><h2>Common mistakes</h2><dl class="errs">${l.fixes.map(([a, b, c]) => `<div><dt><span>${esc(a)}</span></dt><dd><span>${esc(b)}</span></dd>${vi('dd', c, 'class="because"')}</div>`).join('')}</dl></section>
    <section class="part" id="p10"><h2>Practice</h2><h3>Sentences</h3><ul class="reveal">${l.drills.map(([a, b]) => `<li>${vi('p', a)}<details><summary>Show answer</summary><p>${esc(b)}</p></details></li>`).join('')}</ul>
      <h3 class="more">Write a full answer</h3><ul class="sets">${[...extra(l), t].map(taskLink).join('')}</ul></section>
    <div class="row nav2">${prev ? `<a href="#type-${prev.id}">Previous: ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#type-${next.id}">Next: ${esc(next.title)}</a>` : '<a href="#writing-tests">Next: mock tests</a>'}</div>`);
  $$('[data-to]').forEach(b => b.onclick = () => $('#' + b.dataset.to).scrollIntoView({ behavior: 'smooth' }));
  mountTry($('.try'), l.id, g, 'Task');
  drawPlots();
}

/* Form checks. They look at length and surface features only, never at the quality of the ideas. */
function checks(t, s) {
  const n = words(s), paras = s.split(/\n+/).filter(p => p.trim()).length, all = re => [...new Set((s.match(re) || []).map(x => x.toLowerCase()))];
  const long = s.split(/[.!?]+\s/).filter(x => words(x) > 40).length, contr = all(/\b\w+['’](?:t|re|ll|ve|m|d)\b/gi);
  const informal = all(/\b(?:kids?|a lot of|lots of|stuff|gonna|wanna|guys?|etc)\b/gi), op = /\b(?:I (?:\w+ )?(?:agree|disagree|believe|think)|in my (?:view|opinion)|my own view|I am convinced)\b/i;
  const count = {};
  (s.toLowerCase().match(/[a-z]{5,}/g) || []).forEach(w => { count[w] = (count[w] || 0) + 1; });
  const rep = Object.entries(count).filter(([w, c]) => c > 7 && !['their', 'there', 'which', 'these', 'those', 'about', 'would', 'other', 'people'].includes(w)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w, c]) => `${w} (${c})`);
  return [
    ['words', n >= MIN[t.task], `${n} words, minimum ${MIN[t.task]}`],
    ['paragraphs', paras >= 4 && paras <= 6, `${paras} paragraph${paras === 1 ? '' : 's'}`],
    t.task === 1 ? ['overview', /\b(?:overall|in general)\b/i.test(s), 'Overview sentence'] : null,
    t.task === 2 && t.type !== 't2-problem' ? ['position', op.test(s), 'Clear position'] : null,
    ...(t.task === 1 ? [['opinion', !op.test(s), 'No personal opinion']] : []),
    ['contractions', !contr.length, contr.length ? `Contractions: ${contr.join(', ')}` : 'No contractions'],
    ['informal', !informal.length, informal.length ? `Informal words: ${informal.join(', ')}` : 'No informal words'],
    ['long', !long, long ? `${long} sentence${long > 1 ? 's' : ''} over 40 words` : 'No sentence over 40 words'],
    ['repeat', !rep.length, rep.length ? `Repeated: ${rep.join(', ')}` : 'No word used too often']
  ].filter(Boolean);
}
const reviewHTML = t => `<section class="part"><h2>Form check</h2>${vi('p', data.notes.checknote)}<ul class="checks">${checks(t, store.essays[t.id]?.text || '').map(([k, ok, label]) =>
  `<li class="${ok ? 'ok' : 'no'}"><b>${esc(label)}</b>${ok ? '' : vi('span', data.notes.checks[k])}</li>`).join('')}</ul>
  <p class="row"><button class="btn line" type="button" data-copy="${t.id}">Copy essay with a feedback request</button></p></section>
  <section class="part"><h2>Plan</h2><ul>${t.plan.map(x => vi('li', x)).join('')}</ul></section><section class="part"><h2>Model answer</h2>${modelHTML(t)}</section>`;

const editorHTML = t => { const e = store.essays[t.id]; return `<label class="edlabel" for="ed-${t.id}">Your answer</label><textarea id="ed-${t.id}" data-ed="${t.id}" spellcheck="false" ${e?.done ? 'readonly' : ''}>${esc(e?.text || '')}</textarea><p class="count" data-count="${t.id}">${words(e?.text || '')} words</p>`; };
app.addEventListener('input', e => {
  const id = e.target.dataset.ed;
  if (!id) return;
  (store.essays[id] ??= {}).text = e.target.value;
  save();
  $(`[data-count="${id}"]`).textContent = `${words(e.target.value)} words`;
});
app.addEventListener('click', async e => {
  const t = e.target.dataset.copy && taskOf(e.target.dataset.copy);
  if (!t) return;
  const msg = `Please assess this IELTS Writing Task ${t.task} answer. Give an estimated band for each of the four criteria, quote the three most serious mistakes with corrections, and suggest one thing to practise next. Explain in Vietnamese.\n\nQuestion:\n${t.prompt}\n\nMy answer:\n${store.essays[t.id]?.text || ''}`;
  try { await navigator.clipboard.writeText(msg); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copying is blocked in this browser'; }
});

let tick;
export const stopClock = () => clearInterval(tick);
function clock(el, end, onEnd) {
  stopClock();
  const run = () => {
    const left = Math.ceil((end - Date.now()) / 1000), a = Math.abs(left);
    el.textContent = `${left < 0 ? 'Over by ' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
    if (left <= 0 && onEnd) { stopClock(); onEnd(); }
  };
  tick = setInterval(run, 1000);
  run();
}

export function writePage(t) {
  const e = store.essays[t.id] ??= { text: '' }, l = data.writing.lessons.find(x => x.id === t.type);
  app.innerHTML = `<div class="wrap writer"><header><p><a href="#type-${l.id}">${esc(l.title)}</a></p><h1>${esc(t.title)}</h1></header><div class="cols"><div>${promptHTML(t)}</div>
    <div class="desk"><p class="timer">${e.done ? '' : `<button class="btn line" type="button" data-time>Start ${MINUTES[t.task]}-minute timer</button><span id="clock"></span>`}</p>${editorHTML(t)}
    <p class="row">${e.done ? '<button class="btn line" type="button" data-edit>Edit again</button>' : '<button class="btn" type="button" data-finish>Finish</button>'}</p>${e.done ? '' : vi('p', data.notes.editor, 'class="hint"')}</div></div>
    ${e.done ? reviewHTML(t) : ''}</div>`;
  drawPlots();
  $('[data-time]')?.addEventListener('click', ev => { ev.target.hidden = true; clock($('#clock'), Date.now() + MINUTES[t.task] * 60000); });
  $('[data-finish]')?.addEventListener('click', () => { stopClock(); e.done = true; save(); writePage(t); $('.writer .part').scrollIntoView({ behavior: 'smooth' }); });
  $('[data-edit]')?.addEventListener('click', () => { e.done = false; save(); writePage(t); });
}

export function writingTest(t) {
  const s = store.tests[t.id], tasks = t.tasks.map(taskOf);
  if (!s) {
    app.innerHTML = `<section class="sect start"><div class="wrap"><h1>Writing ${esc(t.title.toLowerCase())}</h1><ul>${data.notes.start.writing.map(x => vi('li', x)).join('')}</ul><p class="row"><button class="btn" data-go>Start ${t.minutes}-minute test</button></p></div></section>`;
    $('[data-go]').onclick = () => { store.tests[t.id] = { end: Date.now() + t.minutes * 60000 }; tasks.forEach(k => { store.essays[k.id] = { text: '' }; }); save(); writingTest(t); };
    return;
  }
  const finish = () => { s.done = true; tasks.forEach(k => { store.essays[k.id].done = true; }); save(); writingTest(t); scrollTo(0, 0); };
  app.innerHTML = `<div class="wrap writer"><header class="testhead"><h1>Writing ${esc(t.title.toLowerCase())}</h1>${s.done ? '<button class="btn line" data-redo>Take the test again</button>' : '<p class="timer"><span id="clock"></span><button class="btn" data-end>Finish test</button></p>'}</header>
    ${tasks.map((k, i) => `<section class="wtask"><h2>Task ${i + 1}</h2><div class="cols"><div>${promptHTML(k)}</div><div class="desk">${editorHTML(k)}</div></div>${s.done ? reviewHTML(k) : ''}</section>`).join('')}</div>`;
  drawPlots();
  if (s.done) $('[data-redo]').onclick = () => { delete store.tests[t.id]; save(); writingTest(t); };
  else { $('[data-end]').onclick = finish; clock($('#clock'), s.end, finish); }
}
