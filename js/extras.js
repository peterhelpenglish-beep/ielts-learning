// Grammar for Reading, vocabulary for Speaking and the idea bank for Writing.
import { $, $$, app, esc, vi, store, save, data, clip, table, lessonRow } from './util.js';
import { shell } from './learn.js';

const list = a => `<ul>${a.map(x => vi('li', x)).join('')}</ul>`;
// up: the page one level higher, when it is not the skill page itself.
const page = (skill, id, title, body, up) => { app.innerHTML = shell(skill, id, `<header><h1>${esc(title)}</h1></header>${body}`, up); };
const part = (h, body, cls = '') => `<section class="part ${cls}"><h2>${h}</h2>${body}</section>`;
const rows = (all, at, count) => `<ul class="rows">${all.map(x => {
  const s = store.extra[`${at}-${x.id}`];
  return lessonRow(`#${at}-${x.id}`, x.title, s ? (s[0] / s[1] >= .8 ? 'full' : 'has') : '', s ? `${s[0]}/${s[1]} right first time` : count(x), s ? undefined : 0);
}).join('')}</ul>`;
const around = (all, x, at) => {
  const i = all.indexOf(x), link = (y, t) => y ? `<a href="#${at}-${y.id}">${t}: ${esc(y.title)}</a>` : '<span></span>';
  return `<div class="row nav2">${link(all[i - 1], 'Previous')}${link(all[i + 1], 'Next')}</div>`;
};

/* Exercises. An item is either a sentence in parts (tap the subject, then the verb) or a question with choices. */
const roles = x => `<p class="sent">${x.parts.map((p, i) => i === x.s ? `<b class="s">${esc(p)}<small>S</small></b>` : i === x.v ? `<b class="v">${esc(p)}<small>V</small></b>` : esc(p)).join(' ')}</p>`;
const buttons = (texts, cls) => `<div class="${cls}">${texts.map((t, k) => `<button type="button" data-k="${k}">${esc(t)}</button>`).join('')}</div>`;

function exercise(root, items, key) {
  const seen = items.map(() => ({ at: 0, miss: false }));
  root.innerHTML = `<ol class="trysteps">${items.map((x, i) => `<li data-i="${i}"><p>${x.parts ? 'Tap the <b class="s">subject</b>.' : esc(x.q)}</p>${x.text ? `<p class="txt">${esc(x.text)}</p>` : ''}${buttons(x.parts || x.pick, x.parts ? 'chunks' : 'choices')}<div class="fb" role="status" hidden></div></li>`).join('')}</ol><div class="end" role="status"></div>`;
  root.onclick = e => {
    const b = e.target.closest('[data-k]');
    if (e.target.closest('[data-restart]')) { exercise(root, items, key); root.scrollIntoView(); return; }
    if (!b) return;
    const li = b.closest('li'), i = +li.dataset.i, x = items[i], s = seen[i], fb = $('.fb', li);
    const want = x.parts ? (s.at ? x.v : x.s) : x.a;
    fb.hidden = false;
    if (+b.dataset.k !== want) {
      s.miss = true; b.className = 'bad'; b.disabled = !x.parts;
      fb.className = 'fb no';
      fb.textContent = !x.parts ? 'Not that one. Read it again and choose another.' : s.at ? 'Not the main verb. Which verb belongs to that subject?' : 'Not the subject. Find the main verb first, then ask who or what does it.';
      return;
    }
    $$('.bad', li).forEach(y => { y.className = ''; });
    if (x.parts && !s.at) {
      s.at = 1; b.className = 's'; b.disabled = true; fb.hidden = true;
      $('p', li).innerHTML = 'Now tap its <b class="v">verb</b>.';
      return;
    }
    s.done = true;
    fb.className = 'fb';
    fb.innerHTML = `${x.parts ? `<p>In short: <b>${esc(x.core)}</b></p>` : ''}${vi('p', x.why)}`;
    if (x.parts) { $('p', li).textContent = 'The core of the sentence:'; $('.chunks', li).outerHTML = roles(x); }
    else $$('button', li).forEach(y => { y.disabled = true; if (y === b) y.className = 'good'; });
    if (!seen.every(y => y.done)) return;
    const right = seen.filter(y => !y.miss).length, old = store.extra[key];
    if (!old || right > old[0]) store.extra[key] = [right, items.length];
    save();
    $('.end', root).innerHTML = `<div class="score row"><b>${right}/${items.length} right first time</b><button type="button" class="btn line" data-restart>Do it again</button></div>`;
  };
}

/* Grammar */
const level = (l, i) => `Level ${i + 1}: ${esc(l.title)}`;
export function grammarList() {
  const d = data.reading.grammar;
  page('reading', 'grammar', d.title, part('How to use this section', list(d.how)) + d.levels.map((l, i) =>
    part(level(l, i), vi('p', l.note) + rows(d.units.filter(u => u.level === i + 1), 'grammar', x => `${x.ex.length} exercises`))).join(''));
}
export function grammarPage(id) {
  const d = data.reading.grammar, x = d.units.find(u => u.id === id);
  if (!x) return grammarList();
  page('reading', 'grammar', x.title, `<p class="lead">${level(d.levels[x.level - 1], x.level - 1)}</p>` + part('What it is', vi('p', x.what)) +
    part('How to do it', `<ol>${x.steps.map(t => vi('li', t)).join('')}</ol>`) +
    (x.egs.length ? part('Examples', x.egs.map(g => `<div class="eg">${roles(g)}${vi('p', g.note)}</div>`).join('')) : '') +
    part('At a glance', table(x.table)) + part('Tips', list(x.tips)) + part('Practice', '<div class="try"></div>') + around(d.units, x, 'grammar'), d.title);
  exercise($('.try'), x.ex, 'grammar-' + id);
}

/* Vocabulary */
export function vocabularyList() {
  const d = data.speaking.vocabulary;
  page('speaking', 'vocabulary', d.title, part('How to learn from it', list(d.how)) + part('Topics', rows(d.topics, 'vocabulary', x => `${x.items.length} collocations`)));
}
export const vocabularyFor = id => {
  const t = data.speaking.vocabulary.topics.find(x => x.sets.includes(id));
  return t ? `<a class="keep" href="#vocabulary-${t.id}">Vocabulary: ${esc(t.title)}</a>` : '';
};
export function vocabularyPage(id) {
  const d = data.speaking.vocabulary, x = d.topics.find(t => t.id === id);
  if (!x) return vocabularyList();
  const topics = x.sets.map(k => data.speaking.practice.find(p => p.id === k)).filter(Boolean);
  page('speaking', 'vocabulary', x.title, part('Learn', `<ul class="vocab">${x.items.map(w => `<li><div><b>${esc(w.c)}</b>${vi('span', w.note)}<p class="txt">${esc(w.eg).replace(esc(w.gap), m => `<mark>${m}</mark>`)}</p></div>${clip(w.audio)}</li>`).join('')}</ul>`) +
    part('Check yourself', '<div class="try"></div>') +
    part('Use them', `${vi('p', data.notes.speak.use)}<ul class="sets">${topics.map(p => `<li><a href="#speak-${p.id}"><span>${esc(p.title)}</span><span class="st">Part ${p.part}</span></a></li>`).join('')}</ul>`) + around(d.topics, x, 'vocabulary'), d.title);
  const mixed = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  exercise($('.try'), mixed(x.items).map(w => {
    const pick = mixed([w.gap, ...w.other]);
    return { q: 'Choose the right words.', text: w.eg.replace(w.gap, '_____'), pick, a: pick.indexOf(w.gap), why: `*${w.c}*: ${w.note}` };
  }), 'vocabulary-' + id);
}

/* Idea bank */
const COLS = { pro: 'Benefits', con: 'Drawbacks', fix: 'Solutions' };
const chain = c => `<span class="chain">${c.map(t => `<span>${esc(t)}</span>`).join(' <i aria-hidden="true">→</i> ')}</span>`;
const idea = (x, k) => `<div class="idea ${k}"><small>${COLS[k]}</small><b>${esc(x.idea)}</b>${vi('span', x.note)}${chain(x.chain)}</div>`;
const question = (t, p) => `<div class="ask1"><p class="txt">${esc(p.q)}</p><details class="show"><summary>Show ideas</summary><div class="cells">${p.use.map(([i, k, n]) => idea(t.rows[i][k][n], k)).join('')}</div>${vi('p', p.plan, 'class="takeaway"')}</details></div>`;

export function ideasList() {
  const d = data.writing.ideas, m = d.demo, all = d.topics.flatMap(t => t.prompts.map(p => [t, p]));
  page('writing', 'ideas', d.title, part('From question to ideas in five minutes', `<ol>${d.steps.map(t => vi('li', t)).join('')}</ol>`) +
    part('From a chain to a paragraph', `<div class="eg"><b>Question</b><p>${esc(m.q)}</p><b>Idea</b><p>${esc(m.idea)}: ${chain(m.chain)}</p><b>Paragraph</b><p class="txt">${esc(m.par)}</p></div>${vi('p', m.note, 'class="takeaway"')}`) +
    part('Topics', `<ul class="sets">${d.topics.map(t => `<li><a href="#ideas-${t.id}"><span>${esc(t.title)}</span><span class="st">${t.rows.length * 6} ideas</span></a></li>`).join('')}</ul>`) +
    part('Test yourself', `${vi('p', data.notes.ideas.test)}<p class="row startrow"><button type="button" class="btn" data-any>Give me a question</button></p><div class="any" role="status"></div>`) +
    part('Tips', list(d.tips)));
  $('[data-any]').onclick = e => {
    e.target.textContent = 'Another question';
    $('.any').innerHTML = question(...all[Math.random() * all.length | 0]);
  };
}
export const ideasFor = id => {
  const t = data.writing.ideas.topics.filter(x => x.tasks.includes(id));
  return t.length ? `<p class="row startrow">${t.map(x => `<a href="#ideas-${x.id}">Ideas: ${esc(x.title)}</a>`).join('')}</p>` : '';
};
export function ideasPage(id) {
  const d = data.writing.ideas, t = d.topics.find(x => x.id === id);
  if (!t) return ideasList();
  const tasks = t.tasks.map(k => data.writing.practice.find(p => p.id === k)).filter(p => !data.writing.tests.some(x => x.tasks.includes(p.id)));
  page('writing', 'ideas', t.title, `${vi('p', t.frame, 'class="lead"')}
    <div class="filter row" role="group" aria-label="Show">${[['', 'All'], ...Object.entries(COLS)].map(([k, n]) => `<button type="button" data-col="${k}" aria-pressed="${!k}">${n}</button>`).join('')}</div>
    <div class="axes">${t.rows.map((r, i) => `<section><h2>${esc(d.axes[i])}</h2><div class="cells">${Object.keys(COLS).map(k => `<div class="stack ${k}">${r[k].map(x => idea(x, k)).join('')}</div>`).join('')}</div></section>`).join('')}</div>` +
    part('Try these questions', `${vi('p', data.notes.ideas.test)}${t.prompts.map(p => question(t, p)).join('')}`) +
    part('Evidence and examples', `${list(d.how)}<ul class="facts">${t.evidence.map(f => `<li><p class="txt">${esc(f.fact)}</p>${vi('p', f.note)}<a class="keep" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.src)}</a></li>`).join('')}</ul>`) +
    part('Useful language', `<ul class="vocab">${t.words.map(w => `<li><div><b>${esc(w.phrase)}</b>${vi('span', w.note)}</div></li>`).join('')}</ul>`) +
    (tasks.length ? part('Write about it', `<ul class="sets">${tasks.map(p => `<li><a href="#write-${p.id}"><span>${esc(p.title)}</span></a></li>`).join('')}</ul>`) : '') + around(d.topics, t, 'ideas'), d.title);
  // On a phone all three columns at once would be a very long page.
  const show = c => {
    $('.axes').dataset.only = c;
    $$('.filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.col === c));
  };
  $('.filter').onclick = e => { if (e.target.dataset.col != null) show(e.target.dataset.col); };
  if (matchMedia('(max-width: 759px)').matches) show('pro');
}
