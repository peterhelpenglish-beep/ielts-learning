// Speaking: lessons, question practice with a recorder, and full mock interviews.
import { $, $$, app, esc, vi, store, save, data, table, clip, footer } from './util.js';
import { subnav, shell } from './learn.js';
import { knowHTML, walkHTML, mountTry } from './guide.js';
import { player } from './listening.js';
import { clock } from './progress.js';
import { shadowLink, checkWords } from './voice.js';

const AIM = { 1: [15, 30], 2: [60, 120], 3: [35, 60] }; // seconds: shortest and longest sensible answer
const setOf = id => data.speaking.practice.find(p => p.id === id);
const ofType = l => data.speaking.practice.filter(p => p.type === l.id);
const state = p => { const n = store.talks[p.id]?.n; return `<span class="st ${n ? 'full' : ''}">${n ? `Answered ${n} time${n > 1 ? 's' : ''}` : p.part === 2 ? 'Cue card' : `${p.questions.length} questions`}</span>`; };
const link = p => `<li><a href="#speak-${p.id}"><span>${esc(p.title)}</span>${state(p)}</a></li>`;
const points = q => q.points ? `<p>You should say:</p><ul>${q.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const modelHTML = (q, id, i) => `${clip(q.modelAudio)}<div class="model">${q.model.split('\n').map((t, i) => `<div><p class="par">${esc(t)}</p>${vi('p', q.notes?.[i] ?? q.note, 'class="note"')}</div>`).join('')}</div>${shadowLink(id, i)}`;

export function speakingPage() {
  const d = data.speaking, groups = [...new Set(d.lessons.map(l => l.group))];
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Speaking</h1>${vi('p', data.notes.speaking, 'class="lead"')}${subnav('speaking', '')}
    <p class="row startrow"><a class="btn line" href="#speaking-basics">Read this first: foundations</a></p>
    <div class="kinds two">${groups.map(g => `<div><h2>${esc(g)}</h2><ul>${d.lessons.filter(l => l.group === g).map(l => {
      const all = ofType(l), n = all.filter(p => store.talks[p.id]?.n).length;
      return `<li><a href="#type-${l.id}"><b>${esc(l.title)}</b><span class="st ${n === all.length ? 'full' : n ? 'has' : ''}">${n ? `${n}/${all.length} topics answered` : 'Not started'}</span></a></li>`;
    }).join('')}</ul></div>`).join('')}</div></div></section>${footer()}`;
}
export function speakingPractice() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Speaking practice</h1>${vi('p', data.notes.speak.practice, 'class="lead"')}${subnav('speaking', '-practice')}
    <div class="bank">${[1, 2, 3].map(n => `<section><header><h2>Part ${n}</h2><p>Answers of ${AIM[n][0]} to ${AIM[n][1]} seconds</p></header><ul class="sets">${data.speaking.practice.filter(p => p.part === n).map(link).join('')}</ul></section>`).join('')}</div></div></section>${footer()}`;
}
export function speakingTests() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Speaking mock tests</h1>${vi('p', data.notes.start.speaking.join(' '), 'class="lead"')}${subnav('speaking', '-tests')}${data.speaking.tests.map(t =>
    `<div class="testrow"><div><h2>${esc(t.title)}</h2><p>${esc(t.about)}</p><p><b>${store.talks[t.id]?.n ? 'Finished' : 'Not started'}</b></p></div><a class="btn" href="#test-${t.id}">Open test</a></div>`).join('')}</div></section>${footer()}`;
}

export function speakingLesson(l) {
  const list = data.speaking.lessons, i = list.indexOf(l), prev = list[i - 1], next = list[i + 1], g = data.speaking.guides[l.id], p = setOf(l.sample);
  store.lessons[l.id] ??= {};
  const parts = [['p1', 'What it is'], ['p2', 'Structure'], ['p3', 'Know first'], ['p4', 'Solved'], ['p5', 'Try it'], ['p6', 'Language'], ['p7', 'Model answers'], ['p8', 'Mistakes'], ['p9', 'Practice']];
  app.innerHTML = shell('speaking', l.id, `<header><h1>${esc(l.title)}</h1></header>
    <div class="jump">${parts.map(([k, n]) => `<button type="button" data-to="${k}">${n}</button>`).join('')}</div>
    <section class="part" id="p1"><h2>What it is</h2>${vi('p', l.what)}</section>
    <section class="part" id="p2"><h2>Structure</h2>${table(l.structure)}</section>
    <section class="part" id="p3"><h2>What you need to know first</h2>${knowHTML(g)}</section>
    <section class="part" id="p4"><h2>Building an answer</h2>${walkHTML(g, 'Task')}</section>
    <section class="part" id="p5"><h2>Now you try, one step at a time</h2><div class="try"></div></section>
    <section class="part" id="p6"><h2>Useful language</h2>${table({ head: ['Purpose', 'Expressions'], rows: l.phrases })}</section>
    <section class="part" id="p7"><h2>Model answers</h2>${p.questions.map((q, i) => `<div class="qa"><h3>${esc(q.q)}</h3>${points(q)}${modelHTML(q, p.id, i)}</div>`).join('')}</section>
    <section class="part" id="p8"><h2>Common mistakes</h2><dl class="errs">${l.fixes.map(([a, b, c]) => `<div><dt><span>${esc(a)}</span></dt><dd><span>${esc(b)}</span></dd>${vi('dd', c, 'class="because"')}</div>`).join('')}</dl></section>
    <section class="part" id="p9"><h2>Practice</h2>${vi('p', data.notes.speak.again)}<ul class="sets">${ofType(l).map(link).join('')}</ul></section>
    <div class="row nav2">${prev ? `<a href="#type-${prev.id}">Previous: ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#type-${next.id}">Next: ${esc(next.title)}</a>` : '<a href="#speaking-tests">Next: mock tests</a>'}</div>`);
  $$('[data-to]').forEach(b => b.onclick = () => $('#' + b.dataset.to).scrollIntoView({ behavior: 'smooth' }));
  mountTry($('.try'), l.id, g, 'Task');
}

/* Recorder. Without a microphone it still times the answer. */
let mic, rec, tick, urls = [];
export function leaveTalk() {
  clearInterval(tick);
  if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); }
  mic?.getTracks().forEach(t => t.stop());
  urls.forEach(u => URL.revokeObjectURL(u));
  mic = rec = null; urls = [];
}
export const stopRecording = () => { if (rec?.state === 'recording') rec.stop(); };
export async function startRecording(done) {
  try {
    mic ??= await navigator.mediaDevices.getUserMedia({ audio: true });
    const bits = [];
    rec = new MediaRecorder(mic);
    rec.ondataavailable = e => bits.push(e.data);
    rec.onstop = () => { const u = URL.createObjectURL(new Blob(bits, { type: rec.mimeType })); urls.push(u); done(u, rec.mimeType); };
    rec.start();
  } catch { rec = null; }
  return !!rec;
}

// list: questions in order, each with its part. In a test the models stay hidden until the end.
function talk(id, title, list, exit, test) {
  leaveTalk();
  const N = data.notes.speak, answers = [];
  const heading = i => { const same = list.filter(x => x.part === list[i].part); return `Part ${list[i].part}${same.length > 1 ? `, question ${same.indexOf(list[i]) + 1} of ${same.length}` : ''}`; };
  const playback = a => a?.url ? `<audio controls src="${a.url}"></audio><a class="keep" href="${a.url}" download="${id}-${a.i + 1}.${a.type.includes('mp4') ? 'm4a' : 'webm'}">Save</a>` : a ? `<p class="hint">Time spoken: ${clock(a.s)}. No recording was made.</p>` : '';

  const ask = i => {
    clearInterval(tick);
    const q = list[i], [min, max] = AIM[q.part];
    app.innerHTML = `<section class="sect talk"><div class="wrap"><p><a href="${exit}">Exit</a></p><h1>${esc(title)}</h1><p class="lead">${heading(i)}</p>
      <div class="cue ${q.points ? 'card' : ''}">${test && !q.points ? `<details><summary>Show the question</summary><p class="qtext">${esc(q.q)}</p></details>` : `<p class="qtext">${esc(q.q)}</p>${points(q)}`}</div>
      <p class="row">${clip(q.audio)}</p>
      ${q.points ? `<label class="edlabel" for="notes">Notes</label><textarea id="notes" placeholder="Key words only"></textarea><p class="row"><button class="btn line" type="button" data-prep>Start one minute of preparation</button></p>` : ''}
      <div class="row rec"><button class="btn" type="button" data-rec>Record</button><span class="dial" role="timer">0:00</span><span class="aim">Aim for ${clock(min)} to ${clock(max)}</span></div>
      <p class="say" role="status"></p><div class="after"></div></div></section>`;
    const button = $('[data-rec]'), dial = $('.dial'), say = $('.say');
    const run = (from, down, end) => { clearInterval(tick); tick = setInterval(() => {
      const s = (Date.now() - from) / 1000;
      dial.textContent = clock(down ? Math.max(0, down - s) : s);
      if (s >= (down || max + (q.part === 2 ? 0 : 60))) { clearInterval(tick); end(); }
    }, 200); };
    const finish = a => {
      answers[i] = a;
      button.textContent = 'Record again'; button.disabled = false;
      const note = a.s < min ? N.short : a.s > max + 5 ? N.long : N.good;
      say.textContent = '';
      $('.after').innerHTML = `${playback(a)}${test ? '' : `${vi('p', note, 'class="takeaway"')}<details class="show"><summary>Show a model answer</summary>${modelHTML(q, id, i)}</details>`}<div class="wordcheck"></div>
        <p class="row nav2"><button class="btn" type="button" data-next>${i + 1 < list.length ? 'Next question' : 'Finish'}</button></p>`;
      if (!test) checkWords($('.wordcheck'), id, i, q, a.s);
      $('[data-next]').onclick = () => { player.stop(); i + 1 < list.length ? ask(i + 1) : end(); };
    };
    $('[data-prep]')?.addEventListener('click', e => { e.target.disabled = true; say.textContent = 'Preparation time'; run(Date.now(), 60, () => { say.textContent = 'Time is up. Press Record and start speaking.'; }); });
    let from = 0;
    const stop = () => {
      clearInterval(tick);
      if (rec?.state === 'recording') rec.stop(); else finish({ i, s: (Date.now() - from) / 1000 });
    };
    button.onclick = async () => {
      if (button.dataset.on) { delete button.dataset.on; button.disabled = true; stop(); return; }
      player.stop();
      button.disabled = true;
      const ok = await startRecording((url, type) => finish({ i, url, type, s: (Date.now() - from) / 1000 }));
      from = Date.now();
      button.disabled = false; button.dataset.on = 1; button.textContent = 'Stop';
      $('.after').innerHTML = '';
      say.textContent = ok ? 'Recording' : 'No microphone available. Speak anyway: the clock is running.';
      run(from, 0, () => { delete button.dataset.on; stop(); });
    };
    scrollTo(0, 0);
  };

  const end = () => {
    clearInterval(tick);
    const t = store.talks[id] ??= { n: 0, checks: {} };
    t.n++; t.checks = {}; save();
    app.innerHTML = `<section class="sect"><div class="wrap"><h1>${esc(title)}</h1><p class="lead">Listen to yourself, then tick what you did.</p>
      <ol class="heard">${list.map((q, i) => `<li><p><b>${esc(q.q)}</b></p>${playback(answers[i])}${q.model ? `<details class="show"><summary>Show a model answer</summary>${modelHTML(q, id, i)}</details>` : q.note ? `${vi('p', q.note, 'class="takeaway"')}` : ''}<div class="wordcheck"></div></li>`).join('')}</ol>
      <h2>Check your answers</h2><ul class="ticks">${N.checks.map((c, i) => `<li><label><input type="checkbox" data-c="${i}"> <span lang="vi">${esc(c)}</span></label></li>`).join('')}</ul>${vi('p', N.after, 'class="takeaway"')}
      <p class="row nav2"><button class="btn line" type="button" data-again>Answer again</button><a class="btn" href="${exit}">Done</a></p></div></section>`;
    if (test) $$('.wordcheck').forEach((x, i) => answers[i] && checkWords(x, id, i, list[i], answers[i].s));
    $$('[data-c]').forEach(x => x.onchange = () => { t.checks[x.dataset.c] = x.checked; save(); });
    $('[data-again]').onclick = () => ask(0);
    scrollTo(0, 0);
  };
  ask(0);
}

export const speakPage = p => talk(p.id, p.title, p.questions.map(q => ({ ...q, part: p.part })), '#type-' + p.type, false);
export function speakingTest(t) {
  app.innerHTML = `<section class="sect start"><div class="wrap"><h1>${esc(t.title)}</h1><p class="lead">${esc(t.about)}</p><ul>${data.notes.start.speaking.map(x => vi('li', x)).join('')}</ul><button class="btn" type="button" data-go>Start the interview</button></div></section>`;
  $('[data-go]').onclick = () => talk(t.id, `Speaking ${t.title}`, t.parts.flatMap(s => s.questions.map(q => ({ ...q, part: s.part }))), '#speaking-tests', true);
}
