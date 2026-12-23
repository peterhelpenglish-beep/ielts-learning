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
export let store = { lessons: {}, tests: {}, sets: {}, essays: {}, wrong: {}, dictation: {}, talks: {} };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { } };

export const getJSON = async f => {
  const r = await fetch(f);
  if (!r.ok) throw Error(f);
  return r.json();
};
export const data = {}; // filled in by main.js: notes, reading, listening, writing
export const SKILLS = { reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: 'Speaking' };

export const picture = (src, alt) => `<a class="zoom" href="${esc(src)}" target="_blank" rel="noopener" title="Open the picture on its own"><img class="dia" src="${esc(src)}" alt="${esc(alt)}"></a>`;
export const clip = src => src ? `<button type="button" class="clip" data-clip="${esc(src)}">Listen</button>` : '';
const capital = s => s[0] === '*' ? s : s.charAt(0).toUpperCase() + s.slice(1); // quoted English keeps its own case
export const table = t => `<table class="tbl" lang="vi"><thead><tr>${t.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${md(capital(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const footer = () => `<footer class="foot"><div class="wrap">${data.notes.footer.map(t => vi('p', t)).join('')}</div></footer>`;
