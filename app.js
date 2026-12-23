'use strict';
{
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), back = $('#back');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const words = s => s.trim().split(/\s+/).filter(Boolean).length;

/* ---------- Tiến độ: chỉ lưu trên trình duyệt này ---------- */
const KEY = 'ielts-reading-v1';
let store = { lessons: {}, tests: {}, sets: {} };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { } };

let basics, lessons, bank, tests;
const testData = {};
const getJSON = async f => { const r = await fetch(f); if (!r.ok) throw Error(f); return r.json(); };
const typeName = id => lessons.find(l => l.id === id).vi;

/* ---------- Chấm bài ---------- */
const CHOICES = { tfng: ['TRUE', 'FALSE', 'NOT GIVEN'], ynng: ['YES', 'NO', 'NOT GIVEN'] };
const norm = s => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[.,;:!]+$/, '').trim().replace(/\s+/g, ' ').replace(/^(a|an|the) /, '');
const matches = (q, v) => q.a.some(a => norm(a) === norm(v));
const isRight = (g, q, v = '') => Array.isArray(q.a) ? words(v) <= g.limit && matches(q, v) : v === q.a;

/* Band ước tính cho Academic Reading, theo số câu đúng trên 40 */
const BANDS = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];
const band = n => (BANDS.find(([min]) => n >= min) || [0, 'dưới 2.5'])[1];

/* Bảng, danh sách và các bước dùng chung cho trang hướng dẫn */
const table = t => `<table class="tbl"><thead><tr>${t.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(t.head[i])}">${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/* ---------- Dựng bài đọc và câu hỏi ---------- */
const passageHTML = (p, ev) => `<h2 lang="en">${esc(p.title)}</h2>` + p.paras.map(x => {
  let t = esc(x.t);
  if (ev) t = t.replace(esc(ev), m => `<mark id="ev">${m}</mark>`);
  return `<p class="par" lang="en">${x.k ? `<b>${x.k}</b>` : ''}${t}</p>`;
}).join('') + `<p class="src">Viết lại cho mục đích học tập từ: ${esc(p.src.cite)} Giấy phép ${esc(p.src.lic)}. <a href="${esc(p.src.url)}" target="_blank" rel="noopener">Đọc bài gốc</a></p>`;

function groupHTML(g, p, ans, done) {
  const L = lessons.find(l => l.id === g.type);
  const ns = g.questions.map(q => q.n);
  const cls = q => done ? (isRight(g, q, ans[q.n]) ? 'good' : 'bad') : '';
  const off = done ? 'disabled' : '';
  const gap = q => g.options ? `<span class="gap"><b>${q.n}</b>${select(q, g.options)}</span>` : `<span class="gap ${cls(q)}"><b>${q.n}</b><input type="text" id="q${q.n}" data-n="${q.n}" value="${esc(ans[q.n] || '')}" ${off} aria-label="Câu ${q.n}" autocomplete="off" autocapitalize="off" spellcheck="false"></span>`;
  const fill = (s, f) => esc(s).replace(/\{(\d*)\}/g, f);
  const fb = q => {
    if (!done) return '';
    const v = ans[q.n] || '', ok = isRight(g, q, v);
    const key = Array.isArray(q.a) ? q.a.join(' / ') : q.a;
    const long = !ok && Array.isArray(q.a) && words(v) > g.limit;
    return `<div class="fb ${ok ? '' : 'no'}"><p class="v">${ok ? 'Đúng' : v ? 'Chưa đúng' : 'Chưa trả lời'}${ok ? '' : `. Đáp án: ${esc(key)}`}</p>
      ${long ? `<p>Bạn viết ${words(v)} từ, đề chỉ cho tối đa ${g.limit}.</p>` : ''}
      <dl><dt>${q.a === 'NOT GIVEN' ? 'Câu gần nhất' : 'Bằng chứng'}</dt><dd lang="en"><mark>${esc(q.ev)}</mark></dd><dt>Giải thích</dt><dd>${md(q.why)}</dd></dl>
      <button type="button" data-ev="${q.n}">Xem vị trí trong bài đọc</button></div>`;
  };
  const item = (q, body) => `<div class="item" id="item${q.n}">${body}${fb(q)}</div>`;
  const ask = q => `<div class="ask"><span class="num">${q.n}</span><span lang="en">${esc(q.q)}</span></div>`;

  const radios = (q, opts, long) => `<div class="picks ${long ? 'long' : ''}" role="radiogroup" aria-label="Câu ${q.n}">` + opts.map(o => {
    const mark = done ? (o.k === q.a ? 'good' : o.k === ans[q.n] ? 'bad' : '') : '';
    return `<label class="pick ${mark}" lang="en"><input type="radio" name="q${q.n}" data-n="${q.n}" value="${o.k}" ${o.k === ans[q.n] ? 'checked' : ''} ${off}><span>${o.t ? `<b>${o.k}</b>&ensp;${esc(o.t)}` : o.k}</span></label>`;
  }).join('') + '</div>';
  const select = (q, opts) => `<select id="q${q.n}" class="${cls(q)}" data-n="${q.n}" ${off} aria-label="Câu ${q.n}"><option value="">Chọn…</option>` +
    opts.map(o => `<option value="${o.k}" ${o.k === ans[q.n] ? 'selected' : ''}>${o.k}${o.t ? '. ' + esc(o.t) : ''}</option>`).join('') + '</select>';

  const letters = p.paras.map(x => ({ k: x.k }));
  const byN = n => g.questions.find(q => q.n === +n);
  let body = '';
  if (g.options) body += `<ul class="opts" lang="en">${g.options.map(o => `<li><b>${o.k}</b><span>${esc(o.t)}</span></li>`).join('')}</ul>`;
  if (g.type === 'summary') {
    const y = g.layout, f = s => fill(s, (_, n) => gap(byN(n)));
    body += `<p class="laytitle" lang="en">${esc(y.title)}</p>` + (y.kind === 'flow'
      ? `<ol class="flow" lang="en">${y.steps.map(s => `<li>${f(s)}</li>`).join('')}</ol>`
      : y.kind === 'notes' ? `<ul class="notes" lang="en">${y.items.map(x => `<li>${f(x)}</li>`).join('')}</ul>`
      : y.kind === 'text' ? `<p class="cloze" lang="en">${f(y.text)}</p>`
      : `<div class="lay" lang="en"><table><thead><tr>${y.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${y.rows.map(r => `<tr>${r.map((c, i) => i ? `<td data-l="${esc(y.head[i])}">${f(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    if (done) body += g.questions.map(q => item(q, `<div class="ask"><span class="num">${q.n}</span><span>${esc(ans[q.n] || '(để trống)')}</span></div>`)).join('');
  } else {
    if (g.img) body += `<img class="dia" src="${esc(g.img)}" alt="${esc(g.alt)}">`;
    body += g.questions.map(q => item(q,
      CHOICES[g.type] ? ask(q) + radios(q, CHOICES[g.type].map(k => ({ k }))) :
      g.type === 'mcq' ? ask(q) + radios(q, q.opts, true) :
      g.type === 'info' ? ask(q) + select(q, letters) :
      g.options ? ask(q) + select(q, g.options) :
      g.type === 'short' ? ask(q) + `<input type="text" class="free ${cls(q)}" id="q${q.n}" data-n="${q.n}" value="${esc(ans[q.n] || '')}" ${off} aria-label="Câu ${q.n}" autocomplete="off" autocapitalize="off" spellcheck="false">` :
      `<div lang="en">${fill(q.q, () => gap(q))}</div>`)).join('');
  }
  return `<section class="grp"><h3>Câu ${ns[0]}–${ns.at(-1)}: ${esc(L.vi)}</h3><p class="ins" lang="en">${esc(g.instruction)}</p>${body}</section>`;
}
const questionsHTML = (p, ans, done) => p.groups.map(g => groupHTML(g, p, ans, done)).join('');
const eachQ = (ps, f) => ps.forEach(p => p.groups.forEach(g => g.questions.forEach(q => f(q, g, p))));

function onAnswer(root, ans, after) {
  root.addEventListener('input', e => {
    const n = e.target.dataset.n;
    if (n) { ans[n] = e.target.value; save(); after?.(); }
  });
}
function showEvidence(box, p, n, scrollBack) {
  let ev;
  eachQ([p], q => { if (q.n === n) ev = q.ev; });
  box.innerHTML = passageHTML(p, ev);
  $('#ev', box).scrollIntoView({ block: 'center', behavior: 'smooth' });
  back.textContent = `Quay lại câu ${n}`;
  back.hidden = false;
  back.onclick = () => { back.hidden = true; scrollBack?.(); $('#item' + n).scrollIntoView({ block: 'center' }); };
}

/* ---------- Trang chủ ---------- */
const setsOf = type => bank.filter(p => p.groups.some(g => g.type === type));
const statusOf = id => {
  const all = setsOf(id), l = store.lessons[id], scores = all.map(p => store.sets[p.id]?.done[id]).filter(Boolean);
  if (l?.best != null) scores.push([l.best, l.total]);
  return !scores.length ? ['Chưa học', ''] : [`${scores.length}/${all.length + 1} bộ, đúng ${Math.round(100 * scores.reduce((t, x) => t + x[0], 0) / scores.reduce((t, x) => t + x[1], 0))}%`, scores.length > all.length ? 'full' : 'has'];
};
function testRow(t) {
  const s = store.tests[t.id];
  const note = !s ? '3 bài đọc, 40 câu, 60 phút' : s.done ? `Lần gần nhất: ${s.right}/${s.total} câu đúng` : `Đang làm dở, đã trả lời ${Object.values(s.ans).filter(Boolean).length} câu`;
  return `<div class="testrow"><div><h3>${esc(t.title)}</h3><p>${esc(t.about)}</p><p>${note}</p></div><a class="btn" href="#de-${t.id}">${!s ? 'Vào phòng thi' : s.done ? 'Xem kết quả' : 'Làm tiếp'}</a></div>`;
}
function home() {
  const groups = [...new Set(lessons.map(l => l.group))];
  const next = lessons.find(l => store.lessons[l.id]?.best == null);
  app.innerHTML = `<section class="hero"><div class="wrap"><div><h1>Luyện IELTS Reading</h1>
    <p class="lead">Học từng dạng câu hỏi một. Đáp án nào cũng chỉ ra đúng câu trong bài đọc chứng minh cho nó.</p></div>
    <div class="demo"><p class="txt" lang="en" id="dt">Tea came to the town in 1890, when a merchant opened a small shop by the river.</p>
    <p class="q" lang="en">Tea was first sold in the town in the twentieth century.</p>
    <div class="picks">${CHOICES.tfng.map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
    <p class="say" role="status">Thử một câu. Bài đọc nói đúng như vậy, nói ngược lại, hay không nói gì?</p></div></div></section>
    <section class="sect"><div class="wrap"><h2>11 dạng câu hỏi</h2>
    <p class="lead">Mỗi dạng có định nghĩa, cách làm qua một ví dụ, lỗi hay gặp và ba bộ câu hỏi để luyện.</p>
    ${next ? `<p class="row" style="margin-top:18px"><a class="btn" href="#dang-${next.id}">${next === lessons[0] ? 'Bắt đầu' : 'Học tiếp'}: ${esc(next.vi)}</a></p>` : ''}
    <div class="kinds">${groups.map(gr => `<div><h3>${esc(gr)}</h3><ul>${lessons.filter(l => l.group === gr).map(l => {
      const [t, c] = statusOf(l.id);
      return `<li><a href="#dang-${l.id}"><b>${esc(l.vi)}</b><small lang="en">${esc(l.en)}</small><span class="st ${c}">${t}</span></a></li>`;
    }).join('')}</ul></div>`).join('')}</div></div></section>
    <section class="sect" style="padding-top:0"><div class="wrap"><h2>Ngân hàng luyện tập</h2><p class="lead">${bank.length} bài đọc, ${bank.flatMap(p => p.groups).flatMap(g => g.questions).length} câu hỏi. Luyện theo dạng hoặc làm trọn một bài đọc, chấm ngay từng nhóm câu.</p><p class="row" style="margin-top:18px"><a class="btn line" href="#luyen">Mở ngân hàng luyện tập</a></p></div></section>
    <section class="sect" style="padding-top:0"><div class="wrap"><h2>Thi thử</h2>${tests.map(testRow).join('')}</div></section>${footHTML}`;
  $('.demo').addEventListener('click', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    document.querySelectorAll('.demo button').forEach(b => b.className = b.dataset.k === 'FALSE' ? 'good' : b.dataset.k === k ? 'bad' : '');
    $('#dt').innerHTML = 'Tea came to the town <mark>in 1890</mark>, when a merchant opened a small shop by the river.';
    $('.demo .say').textContent = k === 'FALSE' ? 'Đúng. Năm 1890 thuộc thế kỷ 19, câu hỏi nói thế kỷ 20. Bài nói ngược lại nên là FALSE.'
      : k === 'TRUE' ? 'Chưa đúng. Năm 1890 thuộc thế kỷ 19, không phải thế kỷ 20.' : 'Chưa đúng. Bài có nói thời điểm: năm 1890, tức thế kỷ 19. Có thông tin và trái với câu hỏi nên là FALSE.';
  });
}
const footHTML = `<footer class="foot"><div class="wrap"><p>Bài đọc được viết lại từ các nghiên cứu truy cập mở, nguồn ghi cuối mỗi bài. Câu hỏi tự soạn, không phải đề thi thật và không liên quan tới các đơn vị tổ chức IELTS.</p>
  <p>Tiến độ chỉ lưu trên trình duyệt này. Đổi máy hoặc xoá dữ liệu trình duyệt thì phải học lại từ đầu.</p></div></footer>`;

function basicsPage() {
  app.innerHTML = `<article class="lesson wrap"><header><h1>${esc(basics.title)}</h1></header>${basics.blocks.map(b =>
    `<section class="part"><h2>${esc(b.h)}</h2>${b.p ? `<p>${md(b.p)}</p>` : ''}${b.table ? table(b.table) : ''}${b.list ? `<ul>${b.list.map(x => `<li>${md(x)}</li>`).join('')}</ul>` : ''}${b.steps ? `<ol>${b.steps.map(x => `<li>${md(x)}</li>`).join('')}</ol>` : ''}</section>`).join('')}
    <div class="row nav2"><a class="btn" href="#dang-${lessons[0].id}">Học dạng đầu tiên: ${esc(lessons[0].vi)}</a></div></article>`;
}

/* ---------- Bài học ---------- */
function lessonPage(id) {
  const i = lessons.findIndex(l => l.id === id), l = lessons[i];
  if (!l) return home();
  const prev = lessons[i - 1], next = lessons[i + 1], x = l.example, d = l.drill;
  const s = store.lessons[id] ??= { ans: {} };
  app.innerHTML = `<article class="lesson wrap"><header><h1>${esc(l.vi)}</h1><p lang="en">${esc(l.en)}</p></header>
    <div class="jump">${[['p1', 'Định nghĩa'], ['p2', 'Cách làm'], ['p3', 'Lỗi hay gặp'], ['p4', 'Luyện tập']].map(([k, t]) => `<button type="button" data-to="${k}">${t}</button>`).join('')}</div>
    <section class="part" id="p1"><h2>Dạng này là gì</h2><p>${md(l.what)}</p>${table(l.cases)}
      <p class="rule">${md(l.rule)}</p><p><b>Thứ tự:</b> ${md(l.order)}</p></section>
    <section class="part" id="p2"><h2>Cách làm qua một ví dụ</h2>
      <div class="eg"><b>Bài đọc</b><p class="txt" lang="en">${esc(x.text)}</p><b>Câu hỏi</b><p class="qq" lang="en">${esc(x.q)}</p></div>
      <ol class="steps">${l.steps.map(([a, b]) => `<li><p>${md(a)}</p><p class="ap">${md(b)}</p></li>`).join('')}</ol>
      <p class="ans">Đáp án: <b>${esc(x.a)}</b></p></section>
    <section class="part" id="p3"><h2>Lỗi hay gặp</h2><dl class="errs">${l.errors.map(([a, b]) => `<div><dt><span>${md(a)}</span></dt><dd><span>${md(b)}</span></dd></div>`).join('')}</dl></section>
    <section class="part drill" id="p4"><h2>Luyện tập</h2><div class="cols"><div class="psg"></div><div><form></form></div></div>
      <h3 class="more">Luyện thêm dạng này</h3><ul class="sets">${setsOf(id).map(p => setLink(p, id, esc(p.title))).join('')}</ul></section>
    <div class="row nav2">${prev ? `<a href="#dang-${prev.id}">Trước: ${esc(prev.vi)}</a>` : '<span></span>'}${next ? `<a href="#dang-${next.id}">Tiếp: ${esc(next.vi)}</a>` : '<a href="#thi">Tiếp: Thi thử</a>'}</div></article>`;
  app.querySelectorAll('[data-to]').forEach(b => b.onclick = () => $('#' + b.dataset.to).scrollIntoView({ behavior: 'smooth' }));
  const psg = $('.psg'), form = $('.drill form');
  const draw = () => {
    form.innerHTML = questionsHTML(d, s.ans, s.done) + (s.done
      ? `<p class="score" role="status">Bạn đúng ${s.last}/${s.total} câu. ${s.last === s.total ? 'Bạn đã nắm được dạng này.' : 'Đọc kỹ phần giải thích ở các câu sai rồi làm lại.'}</p><div class="row"><button class="btn line" type="button" data-again>Làm lại</button>${next ? `<a class="btn" href="#dang-${next.id}">Học dạng tiếp theo</a>` : '<a class="btn" href="#thi">Vào thi thử</a>'}</div>`
      : '<p style="margin-top:20px"><button class="btn">Kiểm tra đáp án</button></p>');
  };
  psg.innerHTML = passageHTML(d);
  draw();
  onAnswer(form, s.ans);
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (s.done) return;
    s.last = s.total = 0;
    eachQ([d], (q, g) => { s.total++; if (isRight(g, q, s.ans[q.n])) s.last++; });
    s.best = Math.max(s.best ?? 0, s.last);
    s.done = true;
    save(); draw();
    form.scrollIntoView({ behavior: 'smooth' });
  });
  form.addEventListener('click', e => {
    if (e.target.dataset.ev) showEvidence(psg, d, +e.target.dataset.ev);
    if ('again' in e.target.dataset) {
      for (const k in s.ans) delete s.ans[k];
      s.done = false; save(); psg.innerHTML = passageHTML(d); draw(); back.hidden = true;
      $('.drill').scrollIntoView();
    }
  });
}

/* ---------- Ngân hàng luyện tập ---------- */
const setLink = (p, type, label) => {
  const n = p.groups.find(g => g.type === type).questions.length, d = store.sets[p.id]?.done[type];
  return `<li><a href="#bai-${p.id}-${type}"><span>${label}</span><span class="st ${d ? (d[0] === d[1] ? 'full' : 'has') : ''}">${d ? `${d[0]}/${d[1]} đúng` : `${n} câu`}</span></a></li>`;
};
function bankPage() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Ngân hàng luyện tập</h1><p class="lead">Chọn một dạng để luyện riêng, hoặc mở cả bài đọc để làm mọi dạng của bài đó.</p>
    <p class="pickkind"><label for="kind">Dạng câu hỏi</label><select id="kind"><option value="">Tất cả các dạng</option>${lessons.map(l => `<option value="${l.id}">${esc(l.vi)}</option>`).join('')}</select></p>
    <div class="bank"></div></div></section>${footHTML}`;
  const draw = () => {
    const k = $('#kind').value;
    $('.bank').innerHTML = (k ? setsOf(k) : bank).map(p => `<section><header><h2 lang="en">${esc(p.title)}</h2><p>${esc(p.topic)}, ${words(p.paras.map(x => x.t).join(' '))} từ</p>${k ? '' : `<a href="#bai-${p.id}">Làm cả bài</a>`}</header>
      <ul class="sets">${p.groups.filter(g => !k || g.type === k).map(g => setLink(p, g.type, esc(typeName(g.type)))).join('')}</ul></section>`).join('');
  };
  draw();
  $('#kind').onchange = draw;
}
function practiceRoom(id, type) {
  const p = bank.find(x => x.id === id), groups = p?.groups.filter(g => !type || g.type === type);
  if (!groups?.length) return bankPage();
  const s = store.sets[id] ??= { ans: {}, done: {} };
  const { room, read, askp, pane } = splitRoom(`<a href="${type ? '#dang-' + type : '#luyen'}">Thoát</a><b lang="en" class="ttl">${esc(p.title)}</b>`, '');
  read.innerHTML = passageHTML(p);
  askp.innerHTML = groups.map(g => `<form data-g="${g.type}"></form>`).join('') + `<div class="row nav2">${type && p.groups.length > 1 ? `<a class="btn line" href="#bai-${id}">Làm các dạng khác của bài này</a>` : ''}<a href="#luyen">Về ngân hàng luyện tập</a></div>`;
  const draw = g => {
    const d = s.done[g.type];
    $(`[data-g=${g.type}]`, askp).innerHTML = groupHTML(g, p, s.ans, !!d) + (d
      ? `<div class="score row" role="status"><span>Đúng ${d[0]}/${d[1]} câu</span><button class="btn line" type="button" data-again>Làm lại</button></div>`
      : '<p style="margin-top:20px"><button class="btn">Kiểm tra đáp án</button></p>');
  };
  groups.forEach(draw);
  onAnswer(askp, s.ans);
  askp.addEventListener('submit', e => {
    e.preventDefault();
    const g = groups.find(x => x.type === e.target.dataset.g);
    if (s.done[g.type]) return;
    s.done[g.type] = [g.questions.filter(q => isRight(g, q, s.ans[q.n])).length, g.questions.length];
    save(); draw(g);
    e.target.scrollIntoView({ behavior: 'smooth' });
  });
  room.addEventListener('click', e => {
    const d = e.target.dataset;
    if (d.pane && e.target.tagName === 'BUTTON') { pane(d.pane); back.hidden = true; }
    if (d.ev) { pane('read'); showEvidence(read, p, +d.ev, () => pane('ask')); }
    if ('again' in d) {
      const form = e.target.closest('form'), g = groups.find(x => x.type === form.dataset.g);
      g.questions.forEach(q => delete s.ans[q.n]);
      delete s.done[g.type];
      save(); draw(g); form.scrollIntoView();
    }
  });
  pane('read');
}

/* Khung hai cột bài đọc / câu hỏi; trên điện thoại chuyển qua lại bằng hai nút dưới cùng */
function splitRoom(bar, foot) {
  document.body.classList.add('inexam');
  app.innerHTML = `<div class="exam" data-pane="read"><header class="bar">${bar}</header>
    <section class="pane read-p psg" tabindex="0" aria-label="Bài đọc"></section><section class="pane ask-p" aria-label="Câu hỏi"></section>
    <footer class="low-bar"><button class="sw" data-pane="read">Bài đọc</button><button class="sw" data-pane="ask">Câu hỏi</button>${foot}</footer></div>`;
  const room = $('.exam');
  const pane = k => { room.dataset.pane = k; room.querySelectorAll('.sw').forEach(b => b.setAttribute('aria-pressed', b.dataset.pane === k)); };
  return { room, read: $('.read-p'), askp: $('.ask-p'), pane };
}

/* ---------- Thi thử ---------- */
function testsPage() {
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Thi thử</h1><p class="lead">Nên học hết 11 dạng trước rồi hãy thi, để điểm phản ánh đúng khả năng của bạn.</p>${tests.map(testRow).join('')}</div></section>${footHTML}`;
}

let tick;
async function examPage(id) {
  const meta = tests.find(t => t.id === id);
  if (!meta) return testsPage();
  const T = testData[id] ??= await getJSON(meta.file);
  if (location.hash !== '#de-' + id) return;
  const s = store.tests[id];
  if (!s) return startPage(T);
  s.done ? resultPage(T) : examRoom(T);
}

function startPage(T) {
  app.innerHTML = `<section class="sect start"><div class="wrap"><h1>${esc(T.title)}</h1><ul>
    <li>${T.passages.map(p => p.topic).join(', ')}: ${T.passages.length} bài đọc, 40 câu, đủ 11 dạng.</li>
    <li>Câu trả lời tự lưu. Nếu bấm giờ, đồng hồ vẫn chạy khi bạn thoát ra.</li>
    <li>Hết giờ bài tự nộp. Sau khi nộp bạn xem được điểm, band ước tính và giải thích từng câu.</li></ul>
    <div class="row"><button class="btn" data-m="${T.minutes}">Bắt đầu ${T.minutes} phút</button><button class="btn line" data-m="0">Làm không bấm giờ</button></div></div></section>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    store.tests[T.id] = { ans: {}, p: 0, end: +b.dataset.m ? Date.now() + b.dataset.m * 60000 : null };
    save(); examRoom(T);
  });
}

function finish(T) {
  const s = store.tests[T.id];
  s.right = s.total = 0; s.types = {};
  eachQ(T.passages, (q, g) => {
    const r = s.types[g.type] ??= [0, 0];
    r[1]++; s.total++;
    if (isRight(g, q, s.ans[q.n])) { r[0]++; s.right++; }
  });
  s.done = true; save(); resultPage(T);
}

function resultPage(T) {
  leaveExam();
  const s = store.tests[T.id];
  const rows = Object.entries(s.types).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  app.innerHTML = `<section class="sect"><div class="wrap"><h1>Kết quả ${esc(T.title)}</h1><div class="result">
    <div><div class="big"><strong>${s.right}/${s.total}</strong><p>Band ước tính: <b>${band(s.right)}</b></p><p>Mỗi đề thi thật có bảng quy đổi hơi khác nhau, nên đây chỉ là con số tham khảo.</p></div>
    <div class="row" style="margin-top:18px"><button class="btn" data-review>Xem lại từng câu</button><button class="btn line" data-redo>Làm lại đề</button></div></div>
    <div><h2>Dạng cần ôn trước</h2><p class="lead" style="color:var(--soft);margin:6px 0 14px">Xếp từ yếu đến mạnh. Bấm vào để mở lại bài học.</p>
    <div class="bars">${rows.map(([t, [r, n]]) => `<a href="#dang-${t}"><span>${esc(typeName(t))}</span><span>${r}/${n}</span><i style="--w:${r / n * 100}%"></i></a>`).join('')}</div></div></div></div></section>
    <dialog id="redo"><h3>Làm lại đề này?</h3><p>Đáp án và điểm lần trước sẽ bị xoá.</p><div class="row"><button class="btn" data-yes>Xoá và làm lại</button><button class="btn line" data-no>Giữ kết quả</button></div></dialog>`;
  scrollTo(0, 0);
  $('[data-review]').onclick = () => examRoom(T);
  $('[data-redo]').onclick = () => $('#redo').showModal();
  $('[data-no]').onclick = () => $('#redo').close();
  $('[data-yes]').onclick = () => { delete store.tests[T.id]; save(); startPage(T); };
}

const leaveExam = () => { clearInterval(tick); document.body.classList.remove('inexam'); back.hidden = true; };

function examRoom(T) {
  leaveExam();
  const s = store.tests[T.id], all = [];
  eachQ(T.passages, (q, g, p) => all.push({ q, g, i: T.passages.indexOf(p) }));
  const { room, read, askp, pane } = splitRoom(`${s.done ? '<button data-result>Kết quả</button>' : '<a href="#thi">Thoát</a>'}
    <div class="tabs">${T.passages.map((_, i) => `<button data-p="${i}">Bài ${i + 1}</button>`).join('')}</div>
    ${s.done ? `<b>${s.right}/${s.total}</b>` : `${s.end ? '<span id="clock" role="timer"></span>' : ''}<button class="send" data-send>Nộp bài</button>`}`, '<button class="cnt" data-list></button>');
  app.insertAdjacentHTML('beforeend', `<dialog id="list"><h3>Đi tới câu</h3><div class="grid40"></div><button class="btn line" data-close>Đóng</button></dialog>
    <dialog id="sure"><h3>Nộp bài?</h3><p></p><div class="row"><button class="btn" data-ok>Nộp bài</button><button class="btn line" data-close>Làm tiếp</button></div></dialog>`);
  const answered = () => all.filter(({ q }) => (s.ans[q.n] || '').trim()).length;
  const count = () => { $('[data-list]').textContent = s.done ? 'Các câu' : `${answered()}/${all.length} câu`; };
  const go = i => {
    s.p = i; save(); back.hidden = true;
    room.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === i));
    read.innerHTML = passageHTML(T.passages[i]);
    askp.innerHTML = questionsHTML(T.passages[i], s.ans, s.done);
    read.scrollTop = askp.scrollTop = 0;
  };
  const jump = n => {
    const { i } = all.find(x => x.q.n === n);
    if (i !== s.p) go(i);
    pane('ask');
    ($('#item' + n) || $('#q' + n)).scrollIntoView({ block: 'center' });
  };
  go(s.p); count(); pane(s.done ? 'ask' : 'read');
  onAnswer(askp, s.ans, count);
  room.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.p) { go(+d.p); pane(s.done ? 'ask' : 'read'); }
    if (d.pane) { pane(d.pane); back.hidden = true; }
    if (d.ev) { pane('read'); showEvidence(read, T.passages[s.p], +d.ev, () => pane('ask')); }
    if ('result' in d) resultPage(T);
    if ('list' in d) {
      $('.grid40').innerHTML = all.map(({ q, g }) => `<button data-n="${q.n}" class="${s.done ? (isRight(g, q, s.ans[q.n]) ? 'good' : 'bad') : s.ans[q.n]?.trim() ? 'on' : ''}">${q.n}</button>`).join('');
      $('#list').showModal();
    }
    if ('send' in d) {
      const left = all.length - answered();
      $('#sure p').textContent = left ? `Bạn còn ${left} câu chưa trả lời. Sai không bị trừ điểm nên hãy đoán cả những câu không chắc.` : 'Bạn đã trả lời đủ các câu.';
      $('#sure').showModal();
    }
  });
  app.querySelectorAll('dialog [data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('.grid40').onclick = e => { if (e.target.dataset.n) { $('#list').close(); jump(+e.target.dataset.n); } };
  $('[data-ok]').onclick = () => finish(T);
  if (s.end && !s.done) {
    const clock = $('#clock');
    const run = () => {
      const left = Math.max(0, Math.ceil((s.end - Date.now()) / 1000));
      clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      clock.classList.toggle('low', left < 300);
      if (!left) finish(T);
    };
    tick = setInterval(run, 1000);
    run();
  }
}

/* ---------- Điều hướng ---------- */
async function route() {
  leaveExam();
  const h = location.hash.slice(1) || 'hoc';
  if (h === 'nen-tang') basicsPage();
  else if (h === 'thi') testsPage();
  else if (h === 'luyen') bankPage();
  else if (h.startsWith('bai-')) practiceRoom(...h.slice(4).split('-'));
  else if (h.startsWith('dang-')) lessonPage(h.slice(5));
  else if (h.startsWith('de-')) await examPage(h.slice(3));
  else home();
  const tab = h === 'nen-tang' ? h : /^(luyen|bai-)/.test(h) ? 'luyen' : /^(thi|de-)/.test(h) ? 'thi' : 'hoc';
  document.querySelectorAll('.top nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}

(async () => {
  try {
    [{ basics, lessons }, bank, tests] = await Promise.all(['data/lessons.json', 'data/bank.json', 'data/index.json'].map(getJSON));
    addEventListener('hashchange', route);
    await route();
  } catch (e) {
    console.error(e);
    app.innerHTML = '<p class="wait">Không tải được bài học. Kiểm tra mạng rồi tải lại trang. Nếu bạn mở thẳng tệp index.html trên máy, hãy chạy qua máy chủ như hướng dẫn trong README.</p>';
  }
})();
}
