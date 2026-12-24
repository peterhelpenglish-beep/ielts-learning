// What every lesson shares: four stages, background knowledge, a worked solution, a guided try, and the strategy for the type.
import { $, $$, esc, md, vi, table, clip, picture, store, save, data } from './util.js';
import { visualHTML } from './visual.js';

export const knowHTML = g => g.know.map(k => `<div class="know"><h3 lang="vi">${md(k.h)}</h3>${k.p ? vi('p', k.p) : ''}${k.list ? `<ul>${k.list.map(x => vi('li', x)).join('')}</ul>` : ''}${k.table ? table(k.table) : ''}</div>`).join('');

const source = (x, label) => `<div class="eg"><b>${label}</b><p class="txt">${esc(x.text)}</p>${clip(x.audio)}${x.img ? picture(x.img, x.alt) : ''}</div>${x.visual ? visualHTML(x.visual) : ''}`;

export const walkHTML = (g, label) => `${source(g.walk, label)}<ol class="walk">${g.walk.items.map(i =>
  `<li><p class="qq">${esc(i.q)}</p><ol class="think">${i.think.map(t => vi('li', t)).join('')}</ol>${!i.a ? '' : label === 'Task' ? `<p class="written">${esc(i.a)}</p>` : `<p class="ans">Answer: <b>${esc(i.a)}</b></p>`}</li>`).join('')}</ol>${vi('p', g.walk.end, 'class="takeaway"')}`;

// Steps open one at a time; a wrong choice explains itself and lets the learner choose again.
export function mountTry(root, id, g, label) {
  const steps = g.try.steps, s = store.lessons[id];
  const draw = () => {
    const at = s.step ?? 0;
    root.innerHTML = `${source(g.try, label)}<ol class="trysteps">${steps.slice(0, at + 1).map((x, i) => {
      const done = i < at;
      return `<li id="try${i}">${vi('p', x.ask)}<div class="choices">${x.choices.map((c, j) =>
        `<button type="button" lang="vi" data-i="${i}" data-j="${j}" ${done ? 'disabled' : ''} class="${done && j === x.a ? 'good' : ''}">${md(c)}</button>`).join('')}</div>${done ? vi('p', x.why, 'class="fb"') : '<p class="fb no" role="status" hidden></p>'}</li>`;
    }).join('')}</ol>${at >= steps.length ? `<div class="row"><p class="ans"><b>All ${steps.length} steps done</b></p><button type="button" class="btn line" data-restart>Do it again</button></div>` : ''}`;
  };
  draw();
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-j],[data-restart]');
    if (!b) return;
    if ('restart' in b.dataset) { s.step = 0; save(); draw(); root.scrollIntoView(); return; }
    const x = steps[b.dataset.i];
    if (+b.dataset.j !== x.a) {
      b.className = 'bad'; b.disabled = true;
      const f = $('#try' + b.dataset.i + ' .fb');
      f.hidden = false; f.textContent = 'Not that one. Look at the text again and choose another.';
      return;
    }
    s.step = +b.dataset.i + 1;
    save(); draw();
    $('#try' + b.dataset.i).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    ($(`[data-i="${s.step}"]`) || $('[data-restart]'))?.focus({ preventScroll: true });
  });
}

// A lesson is four stages, one open at a time. Each stage is a list of parts: [short name, heading, content, class].
const STAGES = ['Understand', 'Solve', 'Strategy', 'Practise'];
export const stagesHTML = panels => `<div class="stages" role="tablist" aria-label="Stages of this lesson">${STAGES.map((t, i) =>
  `<button type="button" role="tab" id="t${i}" aria-controls="s${i}" data-stage="${i}">${t}</button>`).join('')}</div>${panels.map((parts, i) => `<div class="panel" role="tabpanel" id="s${i}" aria-labelledby="t${i}">
    <div class="jump">${parts.map(([k], j) => `<button type="button" data-to="s${i}p${j}">${k}</button>`).join('')}</div>
    ${parts.map(([, h, body, cls], j) => `<section class="part ${cls || ''}" id="s${i}p${j}"><h2>${h}</h2>${body}</section>`).join('')}
    ${STAGES[i + 1] ? `<p class="onward"><button type="button" class="btn" data-stage="${i + 1}">Next: ${STAGES[i + 1]}</button></p>` : ''}</div>`).join('')}`;

export function mountStages(root, id) {
  const s = store.lessons[id];
  const show = i => {
    $$('.panel', root).forEach((p, j) => { p.hidden = j !== i; });
    $$('[role=tab]', root).forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
    s.seen = (s.seen || 0) | 1 << i;
    $$('[role=tab]', root).forEach((b, j) => b.classList.toggle('seen', !!(s.seen & 1 << j)));
    save();
    $('.nav2', root).hidden = i < 3;
    dispatchEvent(new Event('resize')); // charts drawn while hidden have no width
  };
  show(s.stage ?? 0);
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-stage],[data-to]');
    if (!b) return;
    if (b.dataset.to) { $('#' + b.dataset.to).scrollIntoView({ behavior: 'smooth' }); return; }
    s.stage = +b.dataset.stage;
    save(); show(s.stage);
    $('.stages', root).parentElement.scrollIntoView();
  });
  $('.stages', root).addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: 3 }[e.key];
    if (step) { const b = $$('[role=tab]', root)[((s.stage ?? 0) + step) % 4]; b.click(); b.focus(); }
  });
}

const PAIR = { reading: ['Passage', 'Question'], listening: ['You hear', 'Question'], writing: ['Weak', 'Better'], speaking: ['Weak', 'Better'] };
const two = (k, rows) => table({ head: data.notes.strategy[k], rows });

export const kindsPart = (skill, id) => ['Forms', 'The forms this type takes', data[skill].strategy.lessons[id].kinds.map(k => `<div class="form"><h3 lang="vi">${md(k.name)}</h3><dl>
  <dt>Looks like</dt>${vi('dd', k.spot)}<dt>What to do</dt>${vi('dd', k.do)}<dt>Example</dt>${vi('dd', k.eg)}</dl></div>`).join('')];

// The whole strategy stage. `tactics` and `mistakes` come from the lesson itself.
export function strategyParts(skill, id, tactics, mistakes) {
  const x = data[skill].strategy.lessons[id], [a, b] = PAIR[skill], ul = t => `<ul>${t.map(y => vi('li', y)).join('')}</ul>`;
  return [
    ['Time plan', 'Time plan', two('plan', x.plan) + (tactics ? ul(tactics) : '')],
    ['Traps', 'Traps, and the way out of each', `<ol class="traps">${x.traps.map(t => `<li><h3 lang="vi">${md(t.trap)}</h3>
      <div class="eg"><b>${a}</b><p class="txt">${esc(t.text)}</p><b>${b}</b><p class="${a === 'Weak' ? 'txt' : 'qq'}">${esc(t.q)}</p></div>
      <dl><dt class="no">What goes wrong</dt>${vi('dd', t.wrong)}<dt>What to do</dt>${vi('dd', t.out)}</dl></li>`).join('')}</ol>`],
    ['When stuck', 'When you are stuck', two('stuck', x.stuck)],
    ['Tips', 'Practical tips', ul(x.tips)],
    ['Mistakes', 'Common mistakes', mistakes],
    ['Training', 'Training plan', two('train', x.train)],
    ['Final check', 'Check before you move on', `<ul class="tick">${x.checklist.map(t => `<li><label lang="vi"><input type="checkbox">${md(t)}</label></li>`).join('')}</ul>`],
  ];
}
