import { R, setCamera, buildPatterns } from './render.js';
import { drawCity } from './city.js';
import { drawSky } from './sky.js';
import { hash, mulberry, lerp } from './util.js';
import { rollCharacter } from './character.js';
import './buildings2.js';
import './wild2.js';
import './nyc-buildings.js';
import './nyc-wild.js';
import { NYC } from './nyc-world.js';
import { STYLES, pickStyle, applyStyle } from './styles.js';
import { countPage, countEvent } from './visits.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d', { alpha: false });
R.ctx = ctx;

const qs = new URLSearchParams(location.search);
R.seed = qs.has('seed') ? parseInt(qs.get('seed'), 10) | 0 : (Math.random() * 1e6) | 0;
const vary = qs.get('vary') !== '0';
let styleId = qs.get('style'); try { if (!styleId) styleId = localStorage.getItem('cityExtruderStyle'); } catch {}
const S = pickStyle(styleId);
applyStyle(S); R.Wd = S.world === 'nyc' ? NYC : {};
R.ch = rollCharacter(R.seed, vary);
R.wildP = R.ch.wildP; R.th = R.ch.th;
R.wash = `rgba(${R.ch.wash},${S.washA})`; R.wash2 = `rgba(${R.ch.wash},${S.washA / 2})`;
if (qs.has('wild')) R.wildP = parseFloat(qs.get('wild'));
if (qs.has('kind')) R.onlyKind = qs.get('kind');
if (qs.has('zoom')) R.zoom = Math.min(4, Math.max(0.5, parseFloat(qs.get('zoom')) || 1));
if (qs.has('ui')) document.getElementById('bar').style.display = 'none';
if (qs.has('only')) R.only = qs.get('only');
let speed = parseFloat(qs.get('speed')) || 1, paused = false, quality = 1, paper = null;
let T = hash(R.seed, 1) * 1000;
R.cx = hash(R.seed, 2) * 4000; R.cy = hash(R.seed, 3) * 4000;
R.ch.wcx = R.cx + 300; R.ch.wcy = R.cy + 500;

// aged paper: mottling, speckle, fibres, foxing, plus editor's pencil marks in the margin
function buildPaper() {
  const w = Math.ceil(R.W / 2), h = Math.ceil(R.H / 2), p = document.createElement('canvas');
  p.width = w; p.height = h;
  const g = p.getContext('2d'), rnd = mulberry(R.seed + 5);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  if (S.tex === 'night') {
    // night: a soft vignette and a little grain, nothing that needs light paper to show
    const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,20,0.35)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 90; i++) { g.fillStyle = `rgba(0,0,30,${lerp(0.05, 0.2, rnd())})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
    paper = p; return;
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = rnd() * h, r = lerp(0.08, 0.4, rnd()) * Math.max(w, h), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(150,112,60,${lerp(0.02, 0.07, rnd())})`); gr.addColorStop(1, 'rgba(150,112,60,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < (w * h) / 55; i++) { g.fillStyle = `rgba(90,62,30,${lerp(0.03, 0.14, rnd())})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  g.strokeStyle = 'rgba(100,70,40,0.05)'; g.lineWidth = 0.6; g.beginPath();
  for (let i = 0; i < 500; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = lerp(3, 14, rnd()); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  g.stroke();
  for (const [x0, y0, x1, y1] of [[0, 0, w * 0.1, 0], [w, 0, w * 0.9, 0], [0, 0, 0, h * 0.12], [0, h, 0, h * 0.88]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(140,100,50,0.16)'); gr.addColorStop(1, 'rgba(140,100,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 14; i++) {
    const x = rnd() < 0.5 ? rnd() * w * 0.06 : w - rnd() * w * 0.06, y = rnd() * h, r = lerp(1, 5, rnd()), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(140,84,30,0.3)'); gr.addColorStop(1, 'rgba(140,84,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  if (S.world !== 'tokyo') { paper = p; return; }
  // pencil marks
  const m = R.px / 2, s = m * 0.28; g.lineCap = 'round';
  g.strokeStyle = 'rgba(70,80,105,0.55)'; g.lineWidth = Math.max(0.6, s * 0.12); g.beginPath();
  let x = w * 0.44, y = m * 0.5; g.moveTo(x - s, y - s * 0.6); g.quadraticCurveTo(x, y - s * 1.6, x + s * 0.6, y - s * 0.4); g.lineTo(x - s, y + s); g.lineTo(x + s, y + s * 0.9); g.moveTo(x - s * 2, y + s * 1.1); g.lineTo(x + s * 2.4, y - s * 1.2);
  x = w - m * 2.2; y = h - m * 0.5; g.moveTo(x + s * 1.3, y); g.arc(x, y, s * 1.3, 0, 6.3); g.moveTo(x - s * 0.4, y - s * 0.5); g.quadraticCurveTo(x + s * 0.5, y - s, x + s * 0.3, y); g.lineTo(x - s * 0.5, y + s * 0.6); g.lineTo(x + s * 0.6, y + s * 0.6);
  g.stroke();
  g.strokeStyle = 'rgba(190,70,45,0.6)'; g.beginPath(); x = w * 0.5; y = h - m * 0.5; g.moveTo(x - s * 1.6, y + s * 0.2); g.lineTo(x + s * 1.6, y - s * 0.2); g.moveTo(x, y - s); g.lineTo(x + s * 0.1, y + s); g.stroke();
  // the city's number and character, pencilled in the corner
  g.fillStyle = 'rgba(70,80,105,0.6)'; g.font = `italic ${Math.max(7, m * 0.42)}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`; g.textBaseline = 'middle';
  g.fillText(R.ch.label, m * 1.2, h - m * 0.5);
  paper = p;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (innerWidth * innerHeight))) * quality;
  const W = Math.max(200, Math.round(innerWidth * dpr)), H = Math.max(200, Math.round(innerHeight * dpr));
  cv.width = W; cv.height = H; R.W = W; R.H = H;
  const m = Math.round(Math.min(W, H) * 0.042);
  R.px = m; R.py = m; R.pw = W - 2 * m; R.ph = H - 2 * m;
  setCamera(); buildPatterns(); buildPaper();
}
addEventListener('resize', resize);

const live = R.live, st = R.stat;
let drift = 1, heading = 0, skyline = 0, wildness = 0;
let last = 0, acc = 0, nfr = 0, cpu = 0, lastMs = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now;
  if (window.__nodraw) { frames++; return; }
  const dt = Math.min(0.05, Math.max(0, raw));
  if (!paused) {
    T += dt * speed; live.bump *= Math.exp(-dt * 5);
    R.th = R.ch.th + 0.11 * Math.sin(T / 131) + heading;
    const sn = Math.sin(R.th), cs = Math.cos(R.th), fw = R.ch.fw * drift, sd = 1.9 * Math.sin(T / 61);
    R.cx += (sn * fw + cs * sd) * dt * speed; R.cy += (cs * fw - sn * sd) * dt * speed;
  }
  R.t = T; setCamera();
  const tp0 = performance.now();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = R.paper; ctx.fillRect(0, 0, R.W, R.H);
  ctx.save(); ctx.beginPath(); ctx.rect(R.px, R.py, R.pw, R.ph); ctx.clip();
  ctx.strokeStyle = R.ink; ctx.lineWidth = R.lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  R.overlay.length = 0; if (st.n) { skyline = st.h / st.n; wildness = st.nw ? st.w / st.nw : 0; } st.h = st.n = st.w = st.nw = 0;
  drawCity();
  for (let i = 0; i < R.overlay.length; i++) R.overlay[i]();
  (R.Wd.sky || drawSky)();
  ctx.restore();
  if (R.Wd.border) R.Wd.border(); else tokyoBorder();
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paper, 0, 0, R.W, R.H); ctx.globalCompositeOperation = 'source-over';
  lastMs = performance.now() - tp0; frames++; cpu = cpu ? cpu * 0.95 + lastMs * 0.05 : lastMs;
  // ease off resolution if the machine can't keep up
  if (raw < 0.1) { acc += raw; nfr++; }
  if (nfr >= 120) { const avg = acc / nfr; acc = 0; nfr = 0; if (avg > 0.026 && quality > 0.55) { quality -= 0.15; resize(); } }
}

function tokyoBorder() {
  // hand-ruled panel border, lines overshooting the corners a touch
  const o = R.lw * 3; ctx.strokeStyle = R.ink; ctx.lineWidth = R.lw * 1.8; ctx.lineCap = 'butt'; ctx.beginPath();
  ctx.moveTo(R.px - o, R.py); ctx.lineTo(R.px + R.pw + o * 0.6, R.py); ctx.moveTo(R.px + R.pw, R.py - o * 0.7); ctx.lineTo(R.px + R.pw, R.py + R.ph + o);
  ctx.moveTo(R.px + R.pw + o, R.py + R.ph); ctx.lineTo(R.px - o * 0.5, R.py + R.ph); ctx.moveTo(R.px, R.py + R.ph + o * 0.8); ctx.lineTo(R.px, R.py - o);
  ctx.stroke();
  if (S.night) { const m = R.px; ctx.fillStyle = R.ink; ctx.globalAlpha = 0.6; ctx.font = `italic ${Math.max(9, m * 0.4)}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`; ctx.textBaseline = 'middle'; ctx.fillText(R.ch.label, m * 2.4, R.H - m * 0.5); ctx.globalAlpha = 1; }
}

// ---- controls: keyboard, plus an on-screen bar that a tap or mouse move brings up ----
const bar = document.getElementById('bar'), pauseBtn = bar.querySelector('[data-act=pause]');
const root = document.documentElement, canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
if (!canFull) bar.querySelector('[data-act=full]').remove();
let idle = 0;
const hide = () => { if (bar.querySelector('.ih-pop, .st-pop')) { idle = setTimeout(hide, 3000); return; } bar.classList.add('gone'); document.body.classList.add('idle'); };
const wake = (ms = 3500) => { bar.classList.remove('gone'); document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(hide, ms); };
const go = (seed, v, st = S.id) => { const q = new URLSearchParams(location.search); q.set('seed', seed); if (v) q.delete('vary'); else q.set('vary', '0'); q.set('style', st); if (hands && hands.room) q.set('room', hands.room); q.delete('only'); q.delete('kind'); try { localStorage.setItem('cityExtruderStyle', st); } catch {} location.search = '?' + q; };
// the Style menu: each preset is a world plus a palette; switching keeps the seed
const styleBtn = bar.querySelector('[data-act=style]'); styleBtn.firstChild.textContent = 'Style: ' + S.name;
let pop = null;
const closePop = () => { if (pop) { pop.remove(); pop = null; styleBtn.setAttribute('aria-expanded', 'false'); } };
function openPop() {
  closePop(); pop = document.createElement('div'); pop.className = 'st-pop'; pop.setAttribute('role', 'menu');
  for (const st of STYLES) {
    const b = document.createElement('button'); b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', st.id === S.id);
    b.innerHTML = `<span class="sw" style="background:${st.paper};border-color:${st.ink}"><i style="background:${st.ink}"></i><i style="background:${(st.C && st.C.gold) || st.red}"></i></span><b>${st.name}</b><small>${st.note}</small>`;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (st.id !== S.id) { countEvent('style-switch'); go(R.seed, vary, st.id); } else closePop(); });
    pop.append(b);
  }
  pop.style.bottom = Math.round(innerHeight - bar.getBoundingClientRect().top + 10) + 'px';
  bar.append(pop); styleBtn.setAttribute('aria-expanded', 'true'); pop.querySelector('[aria-checked=true]')?.focus();
}
const nextStyle = () => { countEvent('style-switch'); return STYLES[(STYLES.indexOf(S) + 1) % STYLES.length].id; };
bar.querySelector('[data-act=vary]').firstChild.textContent = vary ? 'Variety: more' : 'Variety: less';
const acts = {
  pause() { countEvent('pause'); paused = !paused; pauseBtn.firstChild.textContent = paused ? 'Play' : 'Pause'; },
  slower() { countEvent('speed'); speed = Math.max(0.25, speed / 1.5); },
  faster() { countEvent('speed'); speed = Math.min(8, speed * 1.5); },
  new() { countEvent('new-city'); go((Math.random() * 1e6) | 0, vary); },
  vary() { countEvent('variety'); go(R.seed, !vary); },
  style() { if (pop) closePop(); else openPop(); },
  full() {
    countEvent('fullscreen');
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const p = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root); p?.catch?.(() => {}); }
  },
};
addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) wake(); });
// a tap on the picture toggles the bar; taps on the bar keep it up
cv.addEventListener('pointerup', (e) => { if (pop) { closePop(); return; } if (e.pointerType === 'mouse') return; if (bar.classList.contains('gone')) wake(5000); else hide(); });
bar.addEventListener('click', (e) => { const btn = e.target.closest('button'); wake(5000); if (!btn || !acts[btn.dataset.act]) return; acts[btn.dataset.act](); btn.blur(); });
cv.addEventListener('dblclick', (e) => { if (canFull && matchMedia('(pointer: fine)').matches) acts.full(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closePop(); return; }
  if (e.key === 's' || e.key === 'S') { go(R.seed, vary, nextStyle()); return; }
  const k = { f: 'full', ' ': 'pause', ']': 'faster', '[': 'slower', n: 'new', v: 'vary' }[e.key];
  if (k && !(k === 'full' && !canFull)) { acts[k](); e.preventDefault(); }
});
wake(6000);
// ---- Invisible Hands: other apps in the same room (MEGA·CV's Hands module, say) can play the city ----
const logMap = (lo, hi) => [(v) => lo * Math.pow(hi / lo, v), (x) => Math.log(x / lo) / Math.log(hi / lo)];
const [spdOf, spdTo] = logMap(0.25, 8), [zoomOf, zoomTo] = logMap(0.6, 3), [inkOf, inkTo] = logMap(0.5, 2.5);
let newHeld = 0, pulseHeld = 0, styleHeld = 0, hands = null;
const controls = [
  { id: 'speed', label: 'Time speed', get: () => spdTo(speed), set: (v) => { speed = spdOf(v); } },
  { id: 'height', label: 'Building height', get: () => live.height, set: (v) => { live.height = v; } },
  { id: 'wild', label: 'Transformations', get: () => live.wild, set: (v) => { live.wild = v; } },
  { id: 'bloom', label: 'Bloom (all transform)', get: () => live.bloom, set: (v) => { live.bloom = v; } },
  { id: 'drift', label: 'Drift speed', get: () => drift / 4, set: (v) => { drift = v * 4; } },
  { id: 'heading', label: 'Heading', get: () => heading / 1.2 + 0.5, set: (v) => { heading = (v - 0.5) * 1.2; } },
  { id: 'zoom', label: 'Zoom', get: () => zoomTo(R.zoom), set: (v) => { R.zoom = zoomOf(v); } },
  { id: 'ink', label: 'Line weight', get: () => inkTo(live.ink), set: (v) => { live.ink = inkOf(v); } },
  { id: 'pulse', label: 'Pulse', kind: 'trig', get: () => pulseHeld, set: (v) => { if (v > 0.5 && pulseHeld <= 0.5) live.bump = 1; pulseHeld = v; } },
  { id: 'pause', label: 'Pause', kind: 'toggle', get: () => (paused ? 1 : 0), set: (v) => { if (v > 0.5 !== paused) acts.pause(); } },
  { id: 'new', label: 'New city', kind: 'trig', get: () => newHeld, set: (v) => { if (v > 0.5 && newHeld <= 0.5) acts.new(); newHeld = v; } },
  { id: 'style', label: 'Next style', kind: 'trig', get: () => styleHeld, set: (v) => { if (v > 0.5 && styleHeld <= 0.5) go(R.seed, vary, nextStyle()); styleHeld = v; } },
];
const outs = [
  { id: 'skyline', label: 'Skyline (mean height)', get: () => skyline },
  { id: 'wildness', label: 'Wildness', get: () => wildness },
  { id: 'wave', label: 'Slow wave', get: () => 0.5 + 0.5 * Math.sin(T / 131) },
];
if (window.InvisibleHands) {
  hands = window.InvisibleHands.create({ app: 'city-extruder', name: 'City Extruder', params: controls, outs });
  document.getElementById('hands-slot').append(hands.badge({ label: 'Hands' }));
  hands.on('status', (st) => { wake(5000); if (st === 'on') countEvent('hands-room'); });
}
let lock = null;
const keepAwake = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', keepAwake); keepAwake();

// embed API: same-origin hosts can iframe ?ui=0 and read `canvas` as a texture, or drive `set`
window.cityExtruder = {
  canvas: cv, controls: controls.map((c) => c.id),
  set(id, v) { const c = controls.find((k) => k.id === id); if (c) c.set(Math.min(1, Math.max(0, +v))); },
  get(id) { const c = controls.find((k) => k.id === id); return c ? c.get() : undefined; },
  measure: () => ({ skyline, wildness }), pause: () => acts.pause(), newCity: () => acts.new(),
  styles: STYLES.map((st) => st.id), style: S.id, setStyle: (id) => go(R.seed, vary, pickStyle(id).id),
};
addEventListener('message', (e) => { const m = e.data && e.data.cityExtruder; if (m && m.set) for (const k in m.set) window.cityExtruder.set(k, m.set[k]); });
window.__city = { R, get cpu() { return cpu; }, get lastMs() { return lastMs; }, get frames() { return frames; }, get quality() { return quality; }, set t(v) { T = v; }, get t() { return T; }, set paused(v) { paused = v; }, set speed(v) { speed = v; } };
countPage(); countEvent('style-' + S.id);
resize();
document.fonts?.ready?.then(() => resize());
requestAnimationFrame((n) => { last = n; frame(n); });
