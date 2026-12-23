// Marking, and the HTML for passages, question groups and feedback.
import { $, esc, md, vi, words, data, back, picture } from './util.js';

const CHOICES = { tfng: ['TRUE', 'FALSE', 'NOT GIVEN'], ynng: ['YES', 'NO', 'NOT GIVEN'] };
const norm = s => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[.,;:!]+$/, '').trim().replace(/\s+/g, ' ').replace(/^(a|an|the) /, '');
export const isRight = (g, q, v = '') => g.type === 'two' ? q.a.includes(v) : Array.isArray(q.a) ? words(v) <= g.limit && q.a.some(a => norm(a) === norm(v)) : v === q.a;
export const eachQ = (parts, f) => parts.forEach(p => p.groups.forEach(g => g.questions.forEach(q => f(q, g, p))));

export const lessonOf = (skill, type) => data[skill].lessons.find(l => (l.type || l.id) === type);
export const setsOf = (skill, type) => data[skill].practice.filter(p => p.groups.some(g => g.type === type));

const mark = (t, ev) => ev ? esc(t).replace(esc(ev), m => `<mark id="ev">${m}</mark>`) : esc(t);
export const passageHTML = (p, ev) => `<h2>${esc(p.title)}</h2>` +
  p.paras.map(x => `<p class="par">${x.k ? `<b>${x.k}</b>` : ''}${mark(x.t, ev)}</p>`).join('') +
  `<p class="src">Adapted for study from: ${esc(p.src.cite)} Licence: ${esc(p.src.lic)}. <a href="${esc(p.src.url)}" target="_blank" rel="noopener">Read the original</a></p>`;

export function groupHTML(skill, g, p, ans, done) {
  const ns = g.questions.map(q => q.n), off = done ? 'disabled' : '';
  const cls = q => done ? (isRight(g, q, ans[q.n]) ? 'good' : 'bad') : '';
  const textInput = (q, c) => `<input type="text" class="${c}" id="q${q.n}" data-n="${q.n}" value="${esc(ans[q.n] || '')}" ${off} aria-label="Question ${q.n}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
  const gap = q => `<span class="gap"><b>${q.n}</b>${g.options ? select(q, g.options) : textInput(q, cls(q))}</span>`;
  const fill = (s, f) => esc(s).replace(/\{(\d*)\}/g, f);

  const feedback = q => {
    if (!done) return '';
    const v = ans[q.n] || '', ok = isRight(g, q, v), two = g.type === 'two', typed = !two && Array.isArray(q.a);
    const key = two ? q.a.join(' and ') + ', in either order' : typed ? q.a.join(' / ') : q.a;
    return `<div class="fb ${ok ? '' : 'no'}"><p class="v">${ok ? 'Correct' : v ? 'Incorrect' : 'Not answered'}${ok ? '' : `. Answer: ${esc(key)}`}</p>
      ${!ok && typed && words(v) > g.limit ? `<p>You wrote ${words(v)} words. The limit is ${g.limit}.</p>` : ''}
      <dl><dt>${q.a === 'NOT GIVEN' ? 'Closest sentence' : 'Evidence'}</dt><dd><mark>${esc(q.ev)}</mark></dd><dt>Explanation</dt>${vi('dd', q.why)}</dl>
      <button type="button" data-ev="${q.n}">Show in ${p.script ? 'transcript' : 'passage'}</button></div>`;
  };
  const item = (q, body) => `<div class="item" id="item${q.n}">${body}${feedback(q)}</div>`;
  const ask = (q, t = q.q) => `<div class="ask"><span class="num">${q.n}</span><span>${esc(t)}</span></div>`;
  const radios = (q, opts, long) => `<div class="picks ${long ? 'long' : ''}" role="radiogroup" aria-label="Question ${q.n}">` + opts.map(o => {
    const c = !done ? '' : o.k === q.a ? 'good' : o.k === ans[q.n] ? 'bad' : '';
    return `<label class="pick ${c}"><input type="radio" name="q${q.n}" data-n="${q.n}" value="${o.k}" ${o.k === ans[q.n] ? 'checked' : ''} ${off}><span>${o.t ? `<b>${o.k}</b>&ensp;${esc(o.t)}` : o.k}</span></label>`;
  }).join('') + '</div>';
  const select = (q, opts) => `<select id="q${q.n}" class="${cls(q)}" data-n="${q.n}" ${off} aria-label="Question ${q.n}"><option value="">Choose…</option>` +
    opts.map(o => `<option value="${o.k}" ${o.k === ans[q.n] ? 'selected' : ''}>${o.k}${o.t ? '. ' + esc(o.t) : ''}</option>`).join('') + '</select>';

  const layout = y => {
    const f = s => fill(s, (_, n) => gap(g.questions.find(q => q.n === +n)));
    const title = `<p class="laytitle">${esc(y.title)}</p>`;
    if (y.kind === 'flow') return `${title}<ol class="flow">${y.steps.map(s => `<li>${f(s)}</li>`).join('')}</ol>`;
    if (y.kind === 'notes') return `${title}<ul class="notes">${y.items.map(s => s.startsWith('# ') ? `<li class="hd">${esc(s.slice(2))}</li>` : `<li>${f(s)}</li>`).join('')}</ul>`;
    if (y.kind === 'text') return `${title}<p class="cloze">${f(y.text)}</p>`;
    return `${title}<div class="lay"><table><thead><tr>${y.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${y.rows.map(r =>
      `<tr>${r.map((c, i) => i ? `<td data-l="${esc(y.head[i])}">${f(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };

  let body = '';
  const list = opts => opts?.[0].t ? `<ul class="opts">${opts.map(o => `<li><b>${o.k}</b><span>${esc(o.t)}</span></li>`).join('')}</ul>` : '';
  body += list(g.options);
  if (g.img) body += picture(g.img, g.alt);
  if (g.pairs) {
    body += g.pairs.map((x, i) => `<div data-pair><p class="prompt2">${esc(x.q)}</p>${list(x.options)}${g.questions.slice(2 * i, 2 * i + 2).map(q => item(q, ask(q, 'Your choice') + select(q, x.options))).join('')}</div>`).join('');
  } else if (g.layout) {
    body += layout(g.layout);
    if (done) body += g.questions.map(q => item(q, ask(q, ans[q.n] || '(blank)'))).join('');
  } else {
    body += g.questions.map(q => item(q,
      CHOICES[g.type] ? ask(q) + radios(q, CHOICES[g.type].map(k => ({ k }))) :
      q.opts ? ask(q) + radios(q, q.opts, true) :
      g.type === 'info' ? ask(q) + select(q, p.paras.map(x => ({ k: x.k }))) :
      g.options ? ask(q) + select(q, g.options) :
      q.q.includes('{}') ? `<div>${fill(q.q, () => gap(q))}</div>` : ask(q) + textInput(q, 'free ' + cls(q)))).join('');
  }
  return `<section class="grp"><h3>${ns[1] ? `Questions ${ns[0]}–${ns.at(-1)}` : `Question ${ns[0]}`}<small>${esc(lessonOf(skill, g.type).title)}</small></h3><p class="ins">${esc(g.instruction)}</p>${body}</section>`;
}

export function onAnswer(root, ans, after) {
  root.addEventListener('input', e => {
    const n = e.target.dataset.n;
    if (!n) return;
    ans[n] = e.target.value;
    // In "choose two", picking a letter twice moves it instead of counting it twice.
    for (const x of e.target.closest('[data-pair]')?.querySelectorAll('select') || []) if (x !== e.target && x.value === e.target.value) x.value = ans[x.dataset.n] = '';
    after();
  });
}

// Highlight the evidence for question n and offer a way back to the question.
export function showEvidence(p, n, draw, returnTo) {
  let ev;
  eachQ([p], q => { if (q.n === n) ev = q.ev; });
  draw(ev);
  $('#ev').scrollIntoView({ block: 'center', behavior: 'smooth' });
  back.textContent = `Back to question ${n}`;
  back.hidden = false;
  back.onclick = () => { back.hidden = true; returnTo?.(); $('#item' + n).scrollIntoView({ block: 'center' }); };
}
