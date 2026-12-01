import { R, setCamera, buildPatterns } from './render.js';
import { drawCity } from './city.js';
import { drawSky } from './sky.js';
import { hash, mulberry, lerp } from './util.js';
import { rollCharacter } from './character.js';
import './buildings2.js';
import './wild2.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d', { alpha: false });
R.ctx = ctx;

const qs = new URLSearchParams(location.search);
R.seed = qs.has('seed') ? parseInt(qs.get('seed'), 10) | 0 : (Math.random() * 1e6) | 0;
const vary = qs.get('vary') !== '0';
R.ch = rollCharacter(R.seed, vary);
R.wildP = R.ch.wildP; R.th = R.ch.th;
R.wash = `rgba(${R.ch.wash},.30)`; R.wash2 = `rgba(${R.ch.wash},.15)`;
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

let last = 0, acc = 0, nfr = 0, cpu = 0, lastMs = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now;
  if (window.__nodraw) { frames++; return; }
  const dt = Math.min(0.05, Math.max(0, raw));
  if (!paused) {
    T += dt * speed;
    R.th = R.ch.th + 0.11 * Math.sin(T / 131);
    const sn = Math.sin(R.th), cs = Math.cos(R.th), fw = R.ch.fw, sd = 1.9 * Math.sin(T / 61);
    R.cx += (sn * fw + cs * sd) * dt * speed; R.cy += (cs * fw - sn * sd) * dt * speed;
  }
  R.t = T; setCamera();
  const tp0 = performance.now();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = R.paper; ctx.fillRect(0, 0, R.W, R.H);
  ctx.save(); ctx.beginPath(); ctx.rect(R.px, R.py, R.pw, R.ph); ctx.clip();
  ctx.strokeStyle = R.ink; ctx.lineWidth = R.lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  R.overlay.length = 0;
  drawCity();
  for (let i = 0; i < R.overlay.length; i++) R.overlay[i]();
  drawSky();
  ctx.restore();
  // hand-ruled panel border, lines overshooting the corners a touch
  const o = R.lw * 3; ctx.strokeStyle = R.ink; ctx.lineWidth = R.lw * 1.8; ctx.lineCap = 'butt'; ctx.beginPath();
  ctx.moveTo(R.px - o, R.py); ctx.lineTo(R.px + R.pw + o * 0.6, R.py); ctx.moveTo(R.px + R.pw, R.py - o * 0.7); ctx.lineTo(R.px + R.pw, R.py + R.ph + o);
  ctx.moveTo(R.px + R.pw + o, R.py + R.ph); ctx.lineTo(R.px - o * 0.5, R.py + R.ph); ctx.moveTo(R.px, R.py + R.ph + o * 0.8); ctx.lineTo(R.px, R.py - o);
  ctx.stroke();
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paper, 0, 0, R.W, R.H); ctx.globalCompositeOperation = 'source-over';
  lastMs = performance.now() - tp0; frames++; cpu = cpu ? cpu * 0.95 + lastMs * 0.05 : lastMs;
  // ease off resolution if the machine can't keep up
  if (raw < 0.1) { acc += raw; nfr++; }
  if (nfr >= 120) { const avg = acc / nfr; acc = 0; nfr = 0; if (avg > 0.026 && quality > 0.55) { quality -= 0.15; resize(); } }
}

// ---- controls: keyboard, plus an on-screen bar that a tap or mouse move brings up ----
const bar = document.getElementById('bar'), pauseBtn = bar.querySelector('[data-act=pause]');
const root = document.documentElement, canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
if (!canFull) bar.querySelector('[data-act=full]').remove();
let idle = 0;
const hide = () => { bar.classList.add('gone'); document.body.classList.add('idle'); };
const wake = (ms = 3500) => { bar.classList.remove('gone'); document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(hide, ms); };
const go = (seed, v) => { const q = new URLSearchParams(location.search); q.set('seed', seed); if (v) q.delete('vary'); else q.set('vary', '0'); q.delete('only'); q.delete('kind'); location.search = '?' + q; };
bar.querySelector('[data-act=vary]').firstChild.textContent = vary ? 'Variety: more' : 'Variety: less';
const acts = {
  pause() { paused = !paused; pauseBtn.firstChild.textContent = paused ? 'Play' : 'Pause'; },
  slower() { speed = Math.max(0.25, speed / 1.5); },
  faster() { speed = Math.min(8, speed * 1.5); },
  new() { go((Math.random() * 1e6) | 0, vary); },
  vary() { go(R.seed, !vary); },
  full() {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const p = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root); p?.catch?.(() => {}); }
  },
};
addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) wake(); });
// a tap on the picture toggles the bar; taps on the bar keep it up
cv.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') return; if (bar.classList.contains('gone')) wake(5000); else hide(); });
bar.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (!btn) return; acts[btn.dataset.act](); btn.blur(); wake(5000); });
cv.addEventListener('dblclick', (e) => { if (canFull && matchMedia('(pointer: fine)').matches) acts.full(); });
addEventListener('keydown', (e) => {
  const k = { f: 'full', ' ': 'pause', ']': 'faster', '[': 'slower', n: 'new', v: 'vary' }[e.key];
  if (k && !(k === 'full' && !canFull)) { acts[k](); e.preventDefault(); }
});
wake(6000);
let lock = null;
const keepAwake = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', keepAwake); keepAwake();

window.__city = { R, get cpu() { return cpu; }, get lastMs() { return lastMs; }, get frames() { return frames; }, get quality() { return quality; }, set t(v) { T = v; }, get t() { return T; }, set paused(v) { paused = v; }, set speed(v) { speed = v; } };
resize();
requestAnimationFrame((n) => { last = n; frame(n); });
