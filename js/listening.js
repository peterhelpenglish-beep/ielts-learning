// Plays recordings. One shared audio element, so only one recording can sound at a time.
import { $, $$, esc, save, data, vi } from './util.js';

const audio = new Audio();
audio.preload = 'none';
let now = null; // what is loaded: { src, dur, state } for a recording, { src } for a short clip
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function play(item, at) {
  if (now?.src !== item.src) { now = item; audio.src = item.src; }
  now = item;
  if (at != null) audio.currentTime = at;
  audio.playbackRate = item.state || !$('[data-rate]') ? 1 : +$('[data-rate]').value;
  audio.play().catch(() => { const s = $('.player .state'); if (s) s.textContent = 'The recording could not be played. Check your connection and try again.'; });
}
// Play only from one moment to another, at a given speed.
function span(src, at, end, rate) {
  play({ src, end }, at);
  audio.playbackRate = rate;
}
function stop() { audio.pause(); now = null; }

// Bring every control on the page in line with what the audio element is doing.
function paint() {
  $$('[data-clip]').forEach(b => { b.textContent = now?.src === b.dataset.clip && !audio.paused ? 'Stop' : 'Listen'; });
  const box = $('.player');
  if (!box) return;
  const { src, dur } = box.dataset, on = now?.src === src, playing = on && !audio.paused;
  const heard = box.heard?.[src], button = $('[data-play]', box);
  const at = on ? audio.currentTime : heard === 'end' ? +dur : heard || +box.dataset.from;
  $('.at', box).textContent = `${time(at)} / ${time(+dur)}`;
  $('[data-seek]', box).value = at;
  if (box.heard) {
    button.disabled = playing || heard === 'end';
    button.textContent = heard === 'end' ? 'Recording finished' : playing ? 'Playing' : heard ? 'Continue recording' : 'Play recording';
  } else button.textContent = playing ? 'Pause' : 'Play';
  $$('[data-at]').forEach(b => { const s = +b.dataset.at; b.classList.toggle('on', playing && at >= s && at < +b.dataset.end); });
}
['play', 'pause', 'timeupdate', 'ended', 'loadedmetadata'].forEach(e => audio.addEventListener(e, () => {
  if (now?.end && audio.currentTime >= now.end) audio.pause();
  if (now?.state) { now.state.heard[now.src] = audio.ended ? 'end' : audio.currentTime; save(); }
  paint();
}));

document.addEventListener('click', e => {
  const b = e.target.closest('[data-play],[data-back],[data-at],[data-clip]');
  if (!b) return;
  const d = b.dataset, box = $('.player');
  if (d.clip) return now?.src === d.clip && !audio.paused ? audio.pause() : play({ src: d.clip }, 0);
  const item = { src: box.dataset.src, dur: +box.dataset.dur, state: box.state }, same = now?.src === item.src;
  if ('back' in d) { if (same) audio.currentTime = Math.max(0, audio.currentTime - 5); }
  else if (d.at) same && !audio.paused && b.classList.contains('on') ? audio.pause() : play(item, +d.at);
  else if (same && !audio.paused) audio.pause();
  else { const h = box.heard?.[item.src]; play(item, same ? null : h || +box.dataset.from); }
});

export const player = {
  stop, span,
  // In a mock test (state given) the recording plays once, without pausing or rewinding.
  html: (p, state, from) => `<div class="player" data-src="${esc(p.audio)}" data-dur="${p.dur}" data-from="${from || 0}"><button type="button" class="btn" data-play>Play</button>
    <input type="range" data-seek min="0" max="${p.dur}" step="0.5" value="0" aria-label="Position in the recording" ${state ? 'disabled' : ''}><span class="at"></span>
    ${state ? '' : `<button type="button" class="btn line" data-back>Back 5 s</button><label>Speed <select data-rate><option value="0.75">0.75×</option><option value="0.9">0.9×</option><option value="1" selected>1×</option><option value="1.2">1.2×</option></select></label>`}
    <p class="state" role="status"></p></div>${state ? vi('p', data.notes.once, 'class="hint once"') : ''}`,
  mount(root, state) {
    const box = $('.player', root);
    audio.pause();
    if (state) { state.heard ??= {}; box.state = state; box.heard = state.heard; }
    $('[data-seek]', box).oninput = e => play({ src: box.dataset.src, dur: +box.dataset.dur }, +e.target.value);
    const rate = $('[data-rate]', box);
    if (rate) rate.onchange = () => { audio.playbackRate = +rate.value; };
    paint();
  },
  transcript(p, ev, revealed) {
    if (!revealed) return `<h2>Transcript</h2>${vi('p', data.notes.hidden)}`;
    const line = (x, i) => {
      const end = p.script[i + 1]?.at ?? p.dur;
      return `<div class="line"><button type="button" data-at="${x.at}" data-end="${end}" aria-label="Play from ${time(x.at)}">${time(x.at)}</button><p>${x.who ? `<b>${esc(x.who)}</b>` : ''}${ev && x.t.includes(ev) ? esc(x.t).replace(esc(ev), m => `<mark id="ev">${m}</mark>`) : esc(x.t)}</p></div>`;
    };
    return `<h2>${esc(p.title)}</h2><div class="script">${p.script.map(line).join('')}</div>${p.src
      ? `<p class="src">Talk written for study from: ${esc(p.src.cite)} Licence: ${esc(p.src.lic)}. <a href="${esc(p.src.url)}" target="_blank" rel="noopener">Read the original</a></p>`
      : '<p class="src">Script written for this site. The people and places are invented.</p>'}`;
  }
};
