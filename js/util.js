// Shared helpers, saved progress and loaded data.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $('#app');
export const back = $('#back');

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
// Minimal markup used in the Vietnamese notes: **bold** and *italic*.
export const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i lang="en">$1</i>');
export const vi = (tag, s, attrs = '') => `<${tag} lang="vi" ${attrs}>${md(s)}</${tag}>`;
export const words = s => s.trim().split(/\s+/).filter(Boolean).length;

const KEY = 'ielts-reading-v1';
export let store = { lessons: {}, tests: {}, sets: {}, essays: {}, wrong: {}, dictation: {}, talks: {}, extra: {} };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { } };

export const getJSON = async f => {
  const r = await fetch(f);
  if (!r.ok) throw Error(f);
  return r.json();
};
export const data = {}; // filled in by main.js: notes, reading, listening, writing
export const SKILLS = { reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: 'Speaking' };

// Line icons on a 24-unit grid, drawn for this site. They always sit beside a visible label.
const ICONS = {
  reading: 'M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2zM12 6.5v14',
  listening: 'M4 16v-3a8 8 0 0 1 16 0v3M4 14.5h3v6H5.5A1.5 1.5 0 0 1 4 19zM20 14.5h-3v6h1.5A1.5 1.5 0 0 0 20 19z',
  writing: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5',
  speaking: 'M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5',
  progress: 'M5 20v-6M12 20V4M19 20v-10',
};
export const icon = k => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

// One line of a lesson list. state: '' not started, 'has' under way, 'full' done. w: optional bar, 0 to 100.
export const lessonRow = (href, title, state, note, w) => `<li><a href="${href}"><i class="dot ${state}"></i><span><b>${esc(title)}</b><span class="${state || w != null ? 'st' : 'sr'}">${note}</span>${w != null ? `<i class="meter" style="--w:${w}%"></i>` : ''}</span></a></li>`;

export const picture = (src, alt) => `<a class="zoom" href="${esc(src)}" target="_blank" rel="noopener" title="Open the picture on its own"><img class="dia" src="${esc(src)}" alt="${esc(alt)}"></a>`;
export const clip = src => src ? `<button type="button" class="clip" data-clip="${esc(src)}">Listen</button>` : '';
const capital = s => s[0] === '*' ? s : s.charAt(0).toUpperCase() + s.slice(1); // quoted English keeps its own case
export const table = t => `<table class="tbl" lang="vi"><thead><tr>${t.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${md(capital(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const footer = () => `<footer class="foot"><div class="wrap">${data.notes.footer.map(t => vi('p', t)).join('')}</div></footer>`;
