// The three teaching parts added to every lesson: background knowledge, a full worked solution, and a guided try.
import { $, esc, md, vi, table, clip, picture, store, save } from './util.js';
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
