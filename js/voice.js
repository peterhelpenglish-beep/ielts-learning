// Speaking aloud: pronunciation drills, shadowing a model answer, and a check of the words you used.
import { $, $$, app, esc, vi, words, store, save, data, clip, footer } from './util.js';
import { subnav } from './learn.js';
import { player } from './listening.js';
import { startRecording, stopRecording } from './speaking.js';
import { clock } from './progress.js';

/* Hear a line, record it, hear yourself. One line records at a time. */
const echo = `<button type="button" class="btn line" data-echo>Record</button><span class="mine"></span>`;
function mountEchoes(root) {
  let live = null;
  const end = () => { live.textContent = 'Record'; delete live.dataset.on; live = null; stopRecording(); };
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-echo]');
    if (!b) return;
    if (live) { const same = live === b; end(); if (same) return; }
    player.stop();
    const mine = b.nextElementSibling;
    live = b; b.textContent = 'Stop'; b.dataset.on = 1;
    if (!await startRecording(url => { mine.innerHTML = `<audio controls src="${url}"></audio>`; })) {
      mine.textContent = 'No microphone available.';
      if (live === b) end();
    }
  });
}

export function soundsPage() {
  const N = data.notes.speak;
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Pronunciation</h1>${vi('p', N.sounds, 'class="lead"')}${subnav('speaking', '-sounds')}
    ${data.speaking.sounds.map(d => `<section class="part"><h2>${esc(d.title)}</h2>${vi('p', d.what)}<ul>${d.how.map(x => vi('li', x)).join('')}</ul>
      <ol class="says">${d.items.map(x => `<li><p class="par">${esc(x.t)}</p>${vi('p', x.note, 'class="hint"')}<div class="row">${clip(x.audio)}${echo}</div></li>`).join('')}</ol></section>`).join('')}</div></section>${footer()}`;
  mountEchoes(app);
}

export function shadowPage(topic, n) {
  const q = topic.questions[n - 1], N = data.notes.speak;
  app.innerHTML = `<section class="sect"><div class="wrap"><p><a href="#speak-${topic.id}">Back to the topic</a></p><h1>Shadowing</h1><p class="lead">${esc(q.q)}</p>${vi('p', N.shadow)}
    <ol class="says">${q.lines.map((l, i) => `<li><p class="par">${esc(l.t)}</p><div class="row"><button type="button" class="clip" data-say="${i}" data-rate="1">Listen</button><button type="button" class="clip" data-say="${i}" data-rate="0.8">Slowly</button>${echo}</div></li>`).join('')}</ol>
    <h2>The whole answer</h2>${clip(q.modelAudio)}<div class="row">${echo}</div>
    <p class="row nav2"><a class="btn" href="#speak-${topic.id}">Now answer in your own words</a></p></div></section>`;
  $$('[data-say]').forEach(b => b.onclick = () => { const i = +b.dataset.say; player.span(q.modelAudio, q.lines[i].at, (q.lines[i + 1]?.at ?? q.dur + 1) - 0.1, +b.dataset.rate); });
  mountEchoes(app);
}
export const shadowLink = (id, i) => `<p class="row"><a href="#shadow-${id}-${i + 1}">Practise this answer sentence by sentence</a></p>`;

/* The words of an answer, typed in or dictated with the phone's keyboard */
const FILLER = /\b(um+|uh+|er+|erm|you know|i mean|basically|actually|like,)(?=\W|$)/gi;
const LINK = ['because', 'although', 'though', 'whereas', 'while', 'if', 'when', 'unless', 'so', 'which', 'who', 'that said', 'on the other hand', 'for example', 'apart from', 'as well', 'instead', 'until', 'since'];
const COMMON = new Set('that this with have from they there their then than were what when where which would could should about because some very just really people think your them been into only also more most much many like know going after before'.split(' '));
const AFTER_HELPER = "(?<!\\b(?:do|does|did|will|would|can|could|should|may|might|must|to|let|make|made|help|and|or|don't|doesn't|didn't|won't|can't) )";
const SLIPS = [ // pattern, note key
  [/\bi am agree\b|\bi'm agree\b/i, 'agree'], [/\b(very|so much) (like|love|enjoy|want)\b/i, 'very'], [/\bthere (have|has)\b(?! been)/i, 'there'],
  [/\bpeople (is|was|has|likes|thinks|goes)\b/i, 'people'], [/\bmore (easier|better|cheaper|bigger|smaller|faster|higher|older|younger|happier)\b/i, 'more'],
  [new RegExp(`${AFTER_HELPER}\\b(he|she|it) (have|go|like|want|need|work|live|make|say|think)\\b`, 'i'), 'third'],
  [/\b(last|yesterday)\b[^.!?]{0,40}(?<!\b(?:to|didn't|did|not|and) )\b(go|buy|meet|see|take|come|eat)\b/i, 'past'], [/\baccording to me\b/i, 'according'], [/\b(should|must|can|will) to\b/i, 'modal'],
  [/\bi (have|am) \w+ (it|here|there|this) for \w+ years\b/i, 'since']
];
export function checkWords(root, id, i, q, seconds) {
  const N = data.notes.speak, t = store.talks[id] ??= { n: 0, checks: {} };
  t.text ??= {};
  root.innerHTML = `<details class="show"><summary>Check the words you used</summary>${vi('p', N.words)}<label class="edlabel" for="said${i}">Your answer in words</label><textarea id="said${i}">${esc(t.text[i] || '')}</textarea><div class="found" role="status"></div><p class="row"><button type="button" class="btn line" data-ask>Copy with a feedback request</button><span class="copied" role="status"></span></p></details>`;
  const box = $('textarea', root);
  const read = () => {
    const s = box.value.trim(), low = s.toLowerCase(), n = words(s);
    if (n < 5) { $('.found', root).innerHTML = ''; return; }
    const count = {}, rate = Math.round(n / seconds * 60);
    for (const w of low.match(/[a-z']{4,}/g) || []) if (!COMMON.has(w)) count[w] = (count[w] || 0) + 1;
    const repeated = Object.entries(count).filter(([, k]) => k > 3).map(([w, k]) => `${w} (${k})`);
    const filler = (low.match(FILLER) || []).length, links = LINK.filter(x => new RegExp(`\\b${x}\\b`).test(low));
    const slips = SLIPS.map(([p, k]) => [s.match(p)?.[0], k]).filter(([m]) => m);
    const line = (ok, name, note) => `<li class="${ok ? 'ok' : 'no'}">${name}${ok || !note ? '' : `<span lang="vi">${esc(note)}</span>`}</li>`;
    $('.found', root).innerHTML = `<ul class="checks">${line(true, `${n} words in ${clock(seconds)}`)}
      ${seconds > 5 ? line(rate >= 90 && rate <= 180, `${rate} words a minute`, rate < 90 ? N.found.slow : N.found.fast) : ''}
      ${line(links.length > (q.part === 1 ? 0 : 2), `${links.length} linking word${links.length === 1 ? "" : "s"}${links.length ? `: ${links.join(', ')}` : ''}`, N.found.links)}
      ${line(!repeated.length, repeated.length ? `Repeated: ${esc(repeated.join(', '))}` : 'No word used too often', N.found.repeated)}
      ${filler ? line(filler < 4, `${filler} filler words`, N.found.filler) : ''}
      ${slips.map(([m, k]) => line(false, `Look again: “${esc(m)}”`, N.slips[k])).join('')}</ul>`;
  };
  box.oninput = () => { t.text[i] = box.value; save(); read(); };
  $('[data-ask]', root).onclick = async () => {
    const text = `${N.ask}\n\nIELTS Speaking Part ${q.part}\nQuestion: ${q.q}${q.points ? `\nYou should say: ${q.points.join('; ')}` : ''}\nTime spoken: ${clock(seconds)}\n\nMy answer:\n${box.value.trim()}`;
    try { await navigator.clipboard.writeText(text); $('.copied', root).textContent = 'Copied.'; } catch { box.select(); $('.copied', root).textContent = 'Could not copy. Select the text and copy it yourself.'; }
  };
  read();
}
