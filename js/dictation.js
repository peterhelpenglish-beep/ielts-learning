// Dictation: hear one turn of a recording, write what is missing, compare word by word.
import { $, $$, app, esc, vi, store, save, data, footer } from './util.js';
import { subnav } from './learn.js';
import { player } from './listening.js';

const pool = () => [...data.listening.lessons.map(l => ({ id: l.id, ...l.drill })), ...data.listening.practice];
const plain = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\w£]+|[^\w]+$/g, '');
const NUMBER = /^(\d|zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|.*teen|.*ty|hundred|thousand|double|triple|[a-z])$/;

// Short turns are written out in full. In longer ones every third longer word is left out.
function gaps(text) {
  const w = text.split(/\s+/);
  if (w.length <= 9) return w.map((_, i) => i);
  const long = w.map((x, i) => [plain(x), i]).filter(([x]) => x.length > 3 && !NUMBER.test(x)).map(([, i]) => i);
  const some = long.filter((_, k) => k % 3 === 1).slice(0, 10);
  return some.length ? some : long.length ? long : w.map((_, i) => i);
}

export function dictationList() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Dictation</h1>${vi('p', data.notes.dictation, 'class="lead"')}${subnav('listening', '-dictation')}
    <ul class="sets">${pool().map(p => {
      const s = store.dictation[p.id];
      return `<li><a href="#dictation-${p.id}"><span>${esc(p.title)}</span><span class="st ${s ? (s.i >= p.script.length ? 'full' : 'has') : ''}">${s ? `${Math.min(s.i, p.script.length)}/${p.script.length} lines, ${Math.round(100 * s.right / (s.total || 1))}% right` : `${p.script.length} lines`}</span></a></li>`;
    }).join('')}</ul></div></section>${footer()}`;
}

export function dictationPage(id) {
  const p = pool().find(x => x.id === id);
  if (!p) return dictationList();
  const s = store.dictation[id] ??= { i: 0, right: 0, total: 0 };
  const draw = () => {
    if (s.i >= p.script.length) {
      app.innerHTML = `<section class="sect"><div class="wrap"><h1>${esc(p.title)}</h1><div class="big"><strong>${Math.round(100 * s.right / s.total)}%</strong><p>${s.right} of ${s.total} words right.</p></div><p class="row startrow"><button class="btn line" type="button" data-restart>Do it again</button><a class="btn" href="#listening-dictation">Choose another recording</a></p></div></section>`;
      $('[data-restart]').onclick = () => { Object.assign(s, { i: 0, right: 0, total: 0 }); save(); draw(); };
      return;
    }
    const line = p.script[s.i], end = p.script[s.i + 1]?.at ?? p.dur, list = line.t.split(/\s+/), miss = new Set(gaps(line.t));
    const hear = rate => player.span(p.audio, line.at, end - 0.1, rate);
    app.innerHTML = `<section class="sect dict"><div class="wrap"><p><a href="#listening-dictation">All recordings</a></p><h1>${esc(p.title)}</h1><p class="lead">Line ${s.i + 1} of ${p.script.length}${line.who ? `, ${esc(line.who)}` : ''}</p>
      <div class="row startrow"><button class="btn" type="button" data-hear="1">Listen</button><button class="btn line" type="button" data-hear="0.75">Listen slowly</button></div>
      <form><p class="sentence">${list.map((w, i) => miss.has(i) ? `<input type="text" data-w="${i}" size="${Math.max(3, w.length)}" aria-label="Missing word" autocomplete="off" autocapitalize="off" spellcheck="false">` : esc(w)).join(' ')}</p>
      <p class="row"><button class="btn">Check</button></p></form></div></section>`;
    $$('[data-hear]').forEach(b => b.onclick = () => hear(+b.dataset.hear));
    const inputs = $$('[data-w]');
    inputs[0].focus({ preventScroll: true });
    // The space bar moves to the next word, as in ordinary typing.
    inputs.forEach((x, k) => x.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); inputs[k + 1]?.focus(); } }));
    $('form').onsubmit = e => {
      e.preventDefault();
      if (s.shown === s.i) { s.shown = null; s.i++; save(); draw(); return; }
      s.shown = s.i;
      for (const x of inputs) {
        const w = list[x.dataset.w], ok = plain(x.value) === plain(w);
        s.total++; if (ok) s.right++;
        x.outerHTML = ok ? `<b class="yes">${esc(w)}</b>` : `<b class="fix">${x.value.trim() ? `<s>${esc(x.value)}</s> ` : ''}${esc(w)}</b>`;
      }
      save();
      $('form .btn').textContent = 'Next line';
      $('form .btn').focus();
    };
    s.shown = null;
  };
  draw();
}
