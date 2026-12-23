// Draws the charts, tables, processes and maps used in Writing Task 1.
import { $$, esc, picture } from './util.js';

const COLOURS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
const DASH = ['', '9 5', '2 5'];
const text = (x, y, s, anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const niceMax = m => { const p = 10 ** Math.floor(Math.log10(m)); return [1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10].map(k => k * p).find(v => v >= m * 1.02); };

function axes(v, W, H) {
  const max = niceMax(Math.max(...v.series.flatMap(s => s.v))), L = 44, R = 12, T = 14, B = 30;
  const y = n => H - B - n / max * (H - T - B);
  const grid = [0, .25, .5, .75, 1].map(f => `<path class="grid" d="M${L} ${y(max * f)}H${W - R}"/>` + text(L - 8, y(max * f) + 5, +(max * f).toFixed(1), 'end')).join('');
  return { y, grid, L, R, B };
}
function lineChart(v, W) {
  const H = 320, { y, grid, L, R, B } = axes(v, W, H), step = (W - L - R - 30) / (v.x.length - 1), x = i => L + 15 + i * step;
  return `<svg width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}">${grid}${v.x.map((t, i) => text(x(i), H - B + 20, t)).join('')}${v.series.map((s, k) =>
    `<path d="M${s.v.map((n, i) => `${x(i)} ${y(n)}`).join('L')}" fill="none" stroke="${COLOURS[k]}" stroke-width="3" stroke-dasharray="${DASH[k]}"/>` + s.v.map((n, i) => `<circle cx="${x(i)}" cy="${y(n)}" r="4.5" fill="${COLOURS[k]}"><title>${esc(s.name)}, ${v.x[i]}: ${n}</title></circle>`).join('')).join('')}</svg>`;
}
function barChart(v, W) {
  const H = 320, { y, grid, L, R, B } = axes(v, W, H), slot = (W - L - R) / v.x.length, w = Math.min(40, slot * .8 / v.series.length);
  return `<svg width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}">${grid}${v.x.map((t, i) => {
    const x0 = L + slot * (i + .5) - w * v.series.length / 2;
    return text(L + slot * (i + .5), H - B + 20, t) + v.series.map((s, k) => `<rect x="${x0 + k * w + 1}" y="${y(s.v[i])}" width="${w - 2}" height="${H - B - y(s.v[i])}" fill="${COLOURS[k]}"/>` + text(x0 + (k + .5) * w, y(s.v[i]) - 5, s.v[i], 'middle', 'class="val"')).join('');
  }).join('')}</svg>`;
}
function pieChart(p, title) {
  let a = -Math.PI / 2;
  const at = (t, r) => `${110 + r * Math.cos(t)} ${110 + r * Math.sin(t)}`;
  return `<figure><figcaption>${esc(p.name)}</figcaption><svg viewBox="-24 -24 268 268" role="img" aria-label="${esc(title)}, ${esc(p.name)}">${p.v.map((n, k) => {
    const b = a + n / 100 * 2 * Math.PI, m = (a + b) / 2, big = n > 50 ? 1 : 0, small = n < 8, r = small ? 119 : 68;
    const s = `<path d="M110 110L${at(a, 105)}A105 105 0 ${big} 1 ${at(b, 105)}Z" fill="${COLOURS[k]}" class="slice"/><text x="${110 + r * Math.cos(m)}" y="${116 + r * Math.sin(m)}" text-anchor="middle" class="${small ? 'out' : 'in'}">${n}%</text>`;
    a = b;
    return s;
  }).join('')}</svg></figure>`;
}
const legend = names => `<ul class="legend">${names.map((n, k) => `<li><i style="background:${COLOURS[k]}"></i>${esc(n)}</li>`).join('')}</ul>`;

export function visualHTML(v) {
  if (!v) return '';
  const title = `<p class="laytitle">${esc(v.title)}</p>`;
  if (v.kind === 'pie') return `<div class="vis">${title}${legend(v.labels)}<div class="pies">${v.pies.map(p => pieChart(p, v.title)).join('')}</div></div>`;
  if (v.kind === 'table') return `<div class="vis">${title}<div class="scroll"><table class="num"><thead><tr>${v.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  if (v.kind === 'process') return `<div class="vis">${title}<ol class="flow num">${v.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${v.cycle ? '<p class="cycle">The cycle then starts again.</p>' : ''}</div>`;
  if (v.kind === 'image') return `<div class="vis">${title}${picture(v.src, v.alt)}</div>`;
  return `<div class="vis">${title}${legend(v.series.map(s => s.name))}<div class="plot" data-v="${esc(JSON.stringify(v))}"></div></div>`;
}
export function drawPlots() {
  $$('.plot').forEach(el => {
    const v = JSON.parse(el.dataset.v), W = el.clientWidth;
    if (W) el.innerHTML = v.kind === 'line' ? lineChart(v, W) : barChart(v, W);
  });
}
addEventListener('resize', drawPlots);
