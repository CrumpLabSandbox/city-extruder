// Second set of transformations. Same contract as wild.js: draw(b, z, w, t).
// Adds a fourth family, 'fest' (fireworks, carp streamers, machines), beside plants, spirits and space.
import { R, B, proj, local, unlocal, fs, tube, puff, star, tone, facePt } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, back, hash } from './util.js';
import { WILD, MEGA } from './wild.js';

const blink = (t, p) => (fract(t * 0.21 + p) < 0.035 ? 0.08 : 1);
const SZ = (b) => b.R * b.ws;
const over = (fn) => (b, z, w, t) => R.overlay.push(() => { fn(b, z, w, t); unlocal(); });
function eyeL(x, y, r, lx, ly, bl) {
  const c = R.ctx; c.beginPath(); c.ellipse(x, y, r, r * bl, 0, 0, TAU); fs();
  if (bl > 0.5) { c.beginPath(); c.arc(x + lx * r * 0.4, y + ly * r * 0.4, r * 0.48, 0, TAU); c.fillStyle = R.ink; c.fill(); }
}
function leaf(x, y, l, sd, up = 0.5) {
  const c = R.ctx; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * l * 0.5, y + l * (up + 0.1), x + sd * l, y + l * up * 0.4); c.quadraticCurveTo(x + sd * l * 0.5, y - l * 0.15, x, y); fs();
}

// ================================ PLANTS ======================================
// beanstalk: two strands winding into the sky
const vine = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), len = smooth(0, 1, w), Ht = S * 9, N = 40;
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let j = 0; j <= N; j++) { const u = (j / N) * len; pts.push([Math.sin(u * 11 + k * PI + t * 0.3) * S * 0.55 * (1 - u * 0.5) + Math.sin(u * 3 + t * 0.4) * S * 0.5 * u, u * Ht]); }
    tube(pts, (u) => S * (0.11 - 0.07 * u * len));
    for (let j = 4; j < N - 1; j += 5) if (j / N < len * 0.97) leaf(pts[j][0], pts[j][1], S * 0.75 * (1 - (j / N) * 0.5), (j + k) & 1 ? 1 : -1, 0.3);
  }
  const tp = len * Ht; c.beginPath(); for (let j = 0; j < 30; j++) { const a = j * 0.4, r = S * 0.3 * (1 - j / 30); if (j) c.lineTo(Math.cos(a) * r + r, tp + Math.sin(a) * r); else c.moveTo(0, tp); } c.stroke();
});

function cactus(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), g = back(w, 1.1), H = S * 3 * g, r = S * 0.34;
  const col = (x0, y0, x1, y1, rr) => {
    c.beginPath(); c.moveTo(x1 - rr, y0); c.lineTo(x1 - rr, y1 - rr); c.arc(x1, y1 - rr, rr, PI, 0, true); c.lineTo(x1 + rr, y0); c.closePath(); fs();
    c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(x1 + i * rr * 0.45, y0); c.lineTo(x1 + i * rr * 0.45, y1 - rr * 0.4); } c.stroke();
    c.beginPath(); c.arc(x1, y1 + rr * 0.1, rr * 0.3, 0, TAU); c.fillStyle = R.red; c.fill();
  };
  for (const [sg, f, hh] of [[-1, 0.35, 0.5], [1, 0.5, 0.36]]) {
    const e = smooth(0.4, 0.9, w), ax = sg * (r + S * 0.55 * e), ay = H * f; if (e <= 0) continue;
    c.beginPath(); c.moveTo(sg * r * 0.8, ay - r * 0.45); c.lineTo(ax, ay - r * 0.45); c.lineTo(ax, ay + r * 0.45); c.lineTo(sg * r * 0.8, ay + r * 0.45); fs();
    col(ax, ay - r * 0.45, ax, ay + H * hh * e, r * 0.62);
  }
  col(0, 0, 0, H, r);
  unlocal();
}

function lotus(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), g = back(w, 1.2), op = smooth(0.3, 1, w), L = S * 1.9 * g;
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * S * 1.1 * g, S * 0.1, S * 0.7 * g, S * 0.2 * g, 0, 0, TAU); fs(); c.beginPath(); c.moveTo(sg * S * 1.1 * g, S * 0.1); c.lineTo(sg * S * 0.5 * g, S * 0.1); c.stroke(); }
  const petal = (a, l, wd) => { const ca = Math.sin(a), sa = Math.cos(a), px = sa * wd, py = -ca * wd; c.beginPath(); c.moveTo(0, S * 0.15); c.quadraticCurveTo(ca * l * 0.55 + px, S * 0.15 + sa * l * 0.55 + py, ca * l, S * 0.15 + sa * l); c.quadraticCurveTo(ca * l * 0.55 - px, S * 0.15 + sa * l * 0.55 - py, 0, S * 0.15); fs(); c.beginPath(); c.moveTo(ca * l * 0.25, S * 0.15 + sa * l * 0.25); c.lineTo(ca * l * 0.85, S * 0.15 + sa * l * 0.85); c.stroke(); };
  for (let ring = 0; ring < 3; ring++) { const n = 7 - ring, sp = (1.45 - ring * 0.4) * op + 0.12; for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) - 0.5 : 0; petal(f * 2 * sp + Math.sin(t * 0.5 + i) * 0.02, L * (0.75 + ring * 0.12), L * 0.2); } }
  c.beginPath(); c.moveTo(-S * 0.3 * g, S * 0.75 * g * op); c.lineTo(-S * 0.2 * g, S * 0.15); c.lineTo(S * 0.2 * g, S * 0.15); c.lineTo(S * 0.3 * g, S * 0.75 * g * op); c.closePath(); fs(); c.beginPath(); c.ellipse(0, S * 0.75 * g * op, S * 0.3 * g, S * 0.1 * g, 0, 0, TAU); fs(R.red);
  unlocal();
}

// dandelion clock; the seeds let go and sail off
const dandelion = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), g = smooth(0, 0.5, w), hx = Math.sin(t * 0.5 + b.seed) * S * 0.3 * g, hy = S * 3 * g, r = S * 0.9 * smooth(0.3, 0.7, w), n = 30;
  tube([[0, 0], [hx * 0.3, hy * 0.5], [hx, hy]], (u) => S * 0.06 * (1 - u * 0.5));
  const seedAt = (x, y, a, l) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.moveTo(x, y); c.lineTo(ex, ey); for (let k = -1; k <= 1; k++) { c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a + k * 0.6) * l * 0.28, ey + Math.sin(a + k * 0.6) * l * 0.28); } };
  c.lineWidth = (R.lw * 0.7) / R.ls; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(b.seed, i) * 0.2, fly = w > 0.7 && hash(b.seed, i, 3) < (w - 0.7) * 2.2 ? fract(t * 0.06 + hash(b.seed, i, 4)) : 0;
    if (fly > 0) seedAt(hx + Math.cos(a) * r + fly * S * 9 + Math.sin(t + i) * S * 0.3, hy + Math.sin(a) * r + fly * S * 3.5 + Math.sin(fly * 9 + i) * S * 0.4, PI / 2 + Math.sin(t * 2 + i) * 0.3, r * 0.5);
    else seedAt(hx, hy, a, r);
  }
  c.stroke(); c.lineWidth = R.lw / R.ls; c.beginPath(); c.arc(hx, hy, S * 0.12, 0, TAU); fs(R.ink);
});

function kelp(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 5 + (b.sub % 3);
  for (let i = 0; i < n; i++) {
    const g = clamp(w * 1.5 - i * 0.08), H = S * lerp(2.4, 4.6, hash(b.seed, i)) * g; if (H < 0.1) continue;
    const x0 = (i / (n - 1) - 0.5) * S * 1.6, pts = [];
    for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push([x0 + Math.sin(u * 5 - t * 1.1 + i * 1.7) * S * 0.35 * u, H * u]); }
    tube(pts, (u) => S * (0.1 + 0.07 * Math.sin(u * 14 + i)) * (1 - u * 0.8), i % 3 === 0 ? R.ink : R.paper);
  }
  for (let j = 0; j < 8; j++) { const f = fract(t * 0.12 + j / 8), r = S * (0.06 + 0.1 * hash(b.seed, j, 5)) * w; c.beginPath(); c.arc((hash(b.seed, j, 6) - 0.5) * S * 2.4 + Math.sin(t * 2 + j) * S * 0.1, S * 5 * f * w, r, 0, TAU); fs(); }
  unlocal();
}

function flytrap(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 2 + (b.sub % 2);
  for (let i = 0; i < n; i++) {
    const g = back(clamp(w * 1.6 - i * 0.3)); if (g < 0.03) continue;
    const dir = (i - (n - 1) / 2) * 0.7 + Math.sin(t * 0.6 + i * 2) * 0.12, L = S * (2.3 - i * 0.3) * g, hx = Math.sin(dir) * L, hy = Math.cos(dir) * L, r = S * 0.75 * g;
    tube([[0, 0], [hx * 0.2, hy * 0.5], [hx, hy]], (u) => S * 0.09 * (1 - u * 0.4));
    const sn = Math.pow(Math.abs(Math.sin(t * 0.8 + i * 1.9 + b.seed)), 3), op = (0.12 + 0.85 * sn) * 0.8;
    c.save(); c.translate(hx, hy); c.rotate(-dir);
    for (const sg of [-1, 1]) {
      c.save(); c.rotate(sg * op);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(sg * r * 0.9, r * 0.2, sg * r * 0.8, r * 1.5, 0, r * 1.7); c.closePath(); fs(); if (sg > 0) tone(7);
      c.beginPath(); for (let k = 1; k < 7; k++) { const y = (k / 7) * r * 1.7; c.moveTo(0, y); c.lineTo(-sg * r * 0.22, y + r * 0.06); c.lineTo(0, y + r * 0.14); } fs();
      c.restore();
    }
    c.restore();
  }
  unlocal();
}

// ================================ SPIRITS =====================================
// karakasa: one-eyed umbrella hopping on a single sandalled leg
function kasa(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b) * g, hop = Math.abs(Math.sin(t * 2.4 + b.seed)), y0 = S * (0.9 + 0.7 * hop);
  c.beginPath(); c.ellipse(0, 0, S * 0.5 * (1 - hop * 0.5), S * 0.12, 0, 0, TAU); tone(2);
  c.lineWidth = (R.lw * 2) / R.ls; c.beginPath(); c.moveTo(0, y0); c.lineTo(S * 0.05, y0 - S * 0.8); c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.rect(-S * 0.28, y0 - S * 0.9, S * 0.66, S * 0.1); fs(R.ink);
  c.save(); c.translate(0, y0); c.rotate(Math.sin(t * 2.4 + b.seed) * 0.12);
  c.beginPath(); c.moveTo(-S * 0.75, 0); c.quadraticCurveTo(-S * 0.5, S * 1.6, 0, S * 2.4); c.quadraticCurveTo(S * 0.5, S * 1.6, S * 0.75, 0); c.quadraticCurveTo(0, -S * 0.25, -S * 0.75, 0); fs();
  c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(0, S * 2.4); c.quadraticCurveTo(i * S * 0.2, S * 1.2, i * S * 0.3, -S * 0.08); } c.stroke();
  eyeL(0, S * 0.95, S * 0.3, Math.sin(t * 0.5 + b.seed), 0.2, blink(t, b.p[1]));
  c.beginPath(); c.moveTo(-S * 0.25, S * 0.4); c.quadraticCurveTo(0, S * 0.25, S * 0.25, S * 0.4); c.stroke();
  c.beginPath(); c.moveTo(-S * 0.1, S * 0.33); c.quadraticCurveTo(-S * 0.1, -S * 0.25 - hop * S * 0.2, S * 0.06, -S * 0.2 - hop * S * 0.2); c.quadraticCurveTo(S * 0.16, S * 0.1, S * 0.12, S * 0.33); c.closePath(); fs(R.red);
  c.restore(); unlocal();
}

// sky lanterns drifting up and away
const lanterns = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 9;
  for (let i = 0; i < n; i++) {
    const f = fract(t * 0.035 + i / n + hash(b.seed, i) * 0.3), y = S * (0.3 + f * 9) * w, x = (hash(b.seed, i, 2) - 0.5) * S * 2.5 + Math.sin(t * 0.5 + i * 1.3) * S * 0.4 + f * f * S * 2.5, r = S * 0.34 * (1 - f * 0.4) * back(w);
    c.globalAlpha = Math.min(1, (1 - f) * 3);
    c.beginPath(); c.ellipse(x, y, r, r * 1.25, 0, 0, TAU); fs();
    c.beginPath(); for (let k = -2; k <= 2; k++) { const yy = y + k * r * 0.4, ww = r * Math.sqrt(1 - (k * 0.32) ** 2); c.moveTo(x - ww, yy); c.lineTo(x + ww, yy); } c.stroke();
    c.beginPath(); c.rect(x - r * 0.45, y + r * 1.15, r * 0.9, r * 0.22); c.rect(x - r * 0.45, y - r * 1.4, r * 0.9, r * 0.22); c.fillStyle = R.ink; c.fill();
    c.beginPath(); c.arc(x, y - r * 0.3, r * 0.3, 0, TAU); c.fillStyle = R.red; c.fill();
  }
  c.globalAlpha = 1;
});

// the rooftop shed stretches up on a long neck to look around
function neck(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 1, w); if (g < 0.02) return;
  local(b.mx, b.my, z);
  const S = SZ(b), L = S * 5 * g, pts = [], N = 26;
  for (let j = 0; j <= N; j++) { const u = j / N; pts.push([Math.sin(u * 4.5 + t * 0.7 + b.seed) * S * 1.1 * u * g + Math.sin(t * 0.33) * S * 0.8 * u * u, L * u]); }
  tube(pts, () => S * 0.16);
  c.beginPath(); for (let j = 2; j < N; j += 2) { c.moveTo(pts[j][0] - S * 0.16, pts[j][1]); c.lineTo(pts[j][0] + S * 0.16, pts[j][1] + S * 0.05); } c.stroke();
  const h = pts[N], hs = S * 0.55;
  c.save(); c.translate(h[0], h[1]); c.rotate(Math.sin(t * 0.7 + b.seed) * 0.25);
  c.beginPath(); c.rect(-hs, 0, hs * 2, hs * 1.3); fs();
  c.beginPath(); c.moveTo(-hs * 1.25, hs * 1.3); c.lineTo(0, hs * 2.2); c.lineTo(hs * 1.25, hs * 1.3); c.closePath(); fs(); tone(2);
  const bl = blink(t, b.p[1]), lx = Math.sin(t * 0.6 + b.seed);
  eyeL(-hs * 0.45, hs * 0.75, hs * 0.26, lx, 0, bl); eyeL(hs * 0.45, hs * 0.75, hs * 0.26, lx, 0, bl);
  c.beginPath(); c.rect(-hs * 0.18, 0, hs * 0.36, hs * 0.4); fs(R.ink);
  c.restore(); unlocal();
}

function daruma(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.3); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b) * g, rock = Math.sin(t * 1.5 + b.seed) * 0.22;
  c.rotate(rock); c.translate(-rock * S * 0.9, 0);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-S * 1.5, 0, -S * 1.25, S * 2.5, 0, S * 2.5); c.bezierCurveTo(S * 1.25, S * 2.5, S * 1.5, 0, 0, 0); fs(R.red);
  c.beginPath(); c.ellipse(0, S * 1.55, S * 0.72, S * 0.62, 0, 0, TAU); fs();
  c.lineWidth = (R.lw * 2.2) / R.ls; c.beginPath(); c.moveTo(-S * 0.6, S * 1.95); c.quadraticCurveTo(-S * 0.3, S * 2.12, -S * 0.08, S * 1.9); c.moveTo(S * 0.6, S * 1.95); c.quadraticCurveTo(S * 0.3, S * 2.12, S * 0.08, S * 1.9); c.stroke(); c.lineWidth = R.lw / R.ls;
  const bl = blink(t, b.p[1]); eyeL(-S * 0.3, S * 1.62, S * 0.2, 0, 0, bl); c.beginPath(); c.ellipse(S * 0.3, S * 1.62, S * 0.2, S * 0.2 * bl, 0, 0, TAU); fs();
  c.beginPath(); c.moveTo(-S * 0.3, S * 1.25); c.quadraticCurveTo(0, S * 1.4, S * 0.3, S * 1.25); c.moveTo(-S * 0.45, S * 1.15); c.quadraticCurveTo(0, S * 0.9, S * 0.45, S * 1.15); c.stroke();
  c.strokeStyle = R.paper; c.lineWidth = (R.lw * 1.4) / R.ls; c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(sg * S * 0.35, S * 0.7); c.quadraticCurveTo(sg * S * 0.9, S * 0.6, sg * S * 1.0, S * 1.2); c.moveTo(sg * S * 0.2, S * 0.4); c.quadraticCurveTo(sg * S * 0.9, S * 0.2, sg * S * 1.13, S * 0.9); } c.stroke(); c.strokeStyle = R.ink;
  unlocal();
}

// origami cranes spiralling up off the roof
const cranes = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 6;
  for (let i = 0; i < n; i++) {
    const a = t * 0.6 + (i / n) * TAU, hgt = S * (0.8 + i * 0.75) * w, x = Math.cos(a) * S * (1 + i * 0.25) * w, y = hgt + Math.sin(a) * S * 0.4, s = S * 0.42 * back(clamp(w * 2 - i * 0.15)), d = -Math.sin(a) >= 0 ? 1 : -1, fl = Math.sin(t * 5 + i * 1.4);
    if (s < 0.02) continue;
    c.save(); c.translate(x, y); c.scale(d * s, s);
    c.beginPath(); c.moveTo(-1.5, 0.5); c.lineTo(0, 0); c.lineTo(0.7, 0.9); c.lineTo(1.25, 0.65); c.lineTo(0.9, 0.95); c.lineTo(0.45, -0.1); c.closePath(); c.lineWidth = R.lw / R.ls / s; fs();
    c.beginPath(); c.moveTo(-0.5, 0.12); c.lineTo(0.1, 0.3 + fl * 1.3); c.lineTo(0.5, 0.1); c.closePath(); fs(); if (fl > 0) tone(2);
    c.restore();
  }
});

// ittan-momen: a strip of cloth with eyes, looping about
const momen = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), N = 34, len = smooth(0, 0.8, w), pts = [];
  for (let j = 0; j <= N; j++) { const u = (j / N) * len, a = t * 0.8 - u * 3.2 + b.seed; pts.push([Math.sin(a) * S * 2.4 * w, S * 2.6 * w + Math.sin(a * 2) * S * 0.9 * w + Math.sin(u * 20 - t * 5) * S * 0.07 * u]); }
  if (len < 0.05) return;
  tube(pts, (u) => S * 0.26 * (u > 0.9 ? (1 - u) * 6 + 0.4 : 1));
  const h = pts[0], n2 = pts[2], ang = Math.atan2(h[1] - n2[1], h[0] - n2[0]);
  c.save(); c.translate(h[0], h[1]); c.rotate(ang);
  c.beginPath(); c.moveTo(-S * 0.3, -S * 0.26); c.quadraticCurveTo(S * 0.6, -S * 0.3, S * 0.75, 0); c.quadraticCurveTo(S * 0.6, S * 0.3, -S * 0.3, S * 0.26); c.closePath(); fs();
  const bl = blink(t, b.p[1]); eyeL(S * 0.25, S * 0.11, S * 0.09, 1, 0, bl); eyeL(S * 0.25, -S * 0.11, S * 0.09, 1, 0, bl);
  c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(-S * 0.1, sg * S * 0.26); c.quadraticCurveTo(S * 0.2, sg * S * 0.6, S * 0.5, sg * S * (0.5 + 0.1 * Math.sin(t * 3))); } c.stroke();
  c.restore();
});

const jelly = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 3 + (b.sub % 2);
  for (let i = 0; i < n; i++) {
    const g = back(clamp(w * 1.8 - i * 0.25)); if (g < 0.03) continue;
    const pu = Math.sin(t * 1.6 + i * 2), x = (i - (n - 1) / 2) * S * 1.3 + Math.sin(t * 0.4 + i) * S * 0.4, y = S * (1.6 + i * 1.1 + 0.25 * Math.sin(t * 0.8 + i)) * w, rx = S * (0.7 - i * 0.08) * g * (1 + pu * 0.08), ry = rx * (0.85 - pu * 0.1);
    c.lineWidth = (R.lw * 0.7) / R.ls; c.beginPath();
    for (let k = 0; k < 7; k++) { const x0 = x + (k / 6 - 0.5) * rx * 1.6; c.moveTo(x0, y); for (let j = 1; j <= 8; j++) c.lineTo(x0 + Math.sin(j * 0.9 - t * 2 + k + i) * rx * 0.12 * j * 0.3, y - (j / 8) * rx * (1.6 + (k % 2) * 0.9)); }
    c.stroke(); c.lineWidth = R.lw / R.ls;
    c.beginPath(); c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, PI); for (let k = 0; k < 6; k++) c.arc(x - rx + (k + 0.5) * (rx / 3), y, rx / 6, PI, 0, true); c.closePath(); fs();
    c.save(); c.clip(); c.beginPath(); c.arc(x + rx * 0.7, y + ry * 0.1, rx, 0, TAU); tone(7); c.restore();
    c.beginPath(); c.ellipse(x - rx * 0.1, y + ry * 0.4, rx * 0.45, ry * 0.3, 0, 0, TAU); c.stroke();
  }
});

function butterfly(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b) * g, fl = 0.25 + 0.75 * Math.abs(Math.cos(t * 1.1 + b.seed)), by = S * 1.5;
  c.translate(0, by); c.rotate(Math.sin(t * 0.4 + b.seed) * 0.15);
  for (const sg of [-1, 1]) {
    c.save(); c.scale(sg * fl, 1);
    c.beginPath(); c.moveTo(0, S * 0.2); c.bezierCurveTo(S * 0.5, S * 1.9, S * 2.4, S * 1.9, S * 2.1, S * 0.5); c.bezierCurveTo(S * 2.0, 0, S * 0.8, -S * 0.1, 0, 0); fs();
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(S * 0.9, -S * 0.1, S * 1.8, -S * 0.7, S * 1.3, -S * 1.4); c.bezierCurveTo(S * 0.9, -S * 1.9, S * 0.2, -S * 0.9, 0, -S * 0.3); fs(); tone(b.sub & 1 ? 7 : 2);
    c.beginPath(); c.arc(S * 1.45, S * 0.95, S * 0.34, 0, TAU); fs(); c.beginPath(); c.arc(S * 1.45, S * 0.95, S * 0.16, 0, TAU); c.fillStyle = b.sub % 3 ? R.ink : R.red; c.fill();
    c.beginPath(); c.arc(S * 1.0, -S * 0.9, S * 0.2, 0, TAU); fs();
    c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(0, S * 0.1); c.quadraticCurveTo(S * 0.8, S * (0.5 + k * 0.3), S * (2 - k * 0.3), S * (0.6 + k * 0.4)); } c.stroke();
    c.restore();
  }
  c.beginPath(); c.ellipse(0, 0, S * 0.13, S * 0.75, 0, 0, TAU); fs(R.ink);
  c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(0, S * 0.7); c.quadraticCurveTo(sg * S * 0.3, S * 1.3, sg * S * 0.6, S * 1.35); } c.stroke();
  unlocal();
}

// the facade yawns: lips, teeth, tongue
function mouth(b, z, wl, t) {
  const k = B.vis[0] ? 0 : B.vis[3] ? 3 : -1; if (k < 0) return;
  const c = R.ctx, zh = B.z1 - B.z0, L = k & 1 ? B.ly : B.lx; if (zh < 3) return;
  const op = smooth(0, 0.5, wl) * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.7 + b.seed))), cu = 0.5, cv = 1 - Math.min(0.42, (L * 0.34) / zh), ew = 0.42, eh = Math.min(0.2, (ew * L * 0.42) / zh) * op;
  if (op < 0.02) return;
  const P0 = facePt(k, cu - ew, cv), P1 = facePt(k, cu + ew, cv), U = facePt(k, cu, cv + eh * 2), D = facePt(k, cu, cv - eh * 2.6);
  const lips = () => { c.beginPath(); c.moveTo(P0[0], P0[1]); c.quadraticCurveTo(U[0], U[1], P1[0], P1[1]); c.quadraticCurveTo(D[0], D[1], P0[0], P0[1]); };
  lips(); c.fillStyle = R.ink; c.fill(); c.save(); c.clip();
  const T = facePt(k, cu + 0.05 * Math.sin(t), cv - eh * 1.1), tr = ew * Math.abs(P1[0] - P0[0]) * 0.75;
  c.beginPath(); c.ellipse(T[0], T[1] + tr * 0.3, tr, tr * 0.6, 0, 0, TAU); c.fillStyle = R.red; c.fill();
  c.beginPath(); const nt = 7;
  for (let i = 0; i < nt; i++) for (const up of [1, -1]) { const u0 = cu - ew + ((i + 0.08) / nt) * 2 * ew, u1 = cu - ew + ((i + 0.92) / nt) * 2 * ew, f = (i + 0.5) / nt, edge = cv + up * eh * (up > 0 ? 4 : 5.2) * f * (1 - f), a = facePt(k, u0, edge + up * 0.02), d = facePt(k, u1, edge + up * 0.02), e = facePt(k, (u0 + u1) / 2, edge - up * eh * 0.55); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.lineTo(d[0], d[1]); c.closePath(); }
  c.fillStyle = R.paper; c.fill(); c.restore();
  c.lineWidth = R.lw * 1.6; lips(); c.stroke(); c.lineWidth = R.lw;
}

function heron(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.1); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b) * g, pk = Math.pow(Math.max(0, Math.sin(t * 0.5 + b.seed)), 6), by = S * 2.1;
  c.beginPath(); c.moveTo(-S * 0.1, 0); c.lineTo(-S * 0.05, by); c.moveTo(S * 0.5, S * 1.0); c.lineTo(S * 0.15, S * 1.5); c.lineTo(S * 0.2, by); c.moveTo(-S * 0.35, 0); c.lineTo(S * 0.15, 0); c.stroke();
  const hx = S * (1.0 + 0.9 * pk), hy = by + S * (1.9 - 2.6 * pk), pts = [];
  for (let j = 0; j <= 12; j++) { const u = j / 12; pts.push([S * 0.5 + (hx - S * 0.5) * u + Math.sin(u * PI * 2) * S * 0.3 * (1 - pk), by + S * 0.3 + (hy - by - S * 0.3) * u]); }
  c.beginPath(); c.moveTo(-S * 1.5, by + S * 0.2); c.quadraticCurveTo(-S * 0.3, by + S * 1.0, S * 0.75, by + S * 0.5); c.quadraticCurveTo(S * 0.3, by - S * 0.4, -S * 0.6, by - S * 0.1); c.closePath(); fs();
  c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(-S * (1.4 - k * 0.25), by + S * 0.2); c.quadraticCurveTo(-S * 0.5, by + S * (0.5 - k * 0.1), S * 0.1, by + S * (0.4 - k * 0.12)); } c.stroke();
  tube(pts, (u) => S * (0.13 - 0.06 * u));
  const dn = pk * 1.1;
  c.save(); c.translate(hx, hy); c.rotate(-dn);
  c.beginPath(); c.moveTo(S * 0.15, S * 0.08); c.lineTo(S * 1.3, -S * 0.02); c.lineTo(S * 0.15, -S * 0.1); c.closePath(); fs(R.ink);
  c.beginPath(); c.ellipse(0, 0, S * 0.24, S * 0.17, 0, 0, TAU); fs(); c.beginPath(); c.arc(S * 0.06, S * 0.03, S * 0.045, 0, TAU); c.fillStyle = R.ink; c.fill();
  c.beginPath(); c.moveTo(-S * 0.15, S * 0.1); c.quadraticCurveTo(-S * 0.7, S * 0.25, -S * 1.0, S * 0.05); c.stroke();
  c.restore(); unlocal();
}

// ================================ SPACE =======================================
// tin-toy robot: head pops out of the roof, accordion arms wave
function robot(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), hw = S * 0.75 * g, hh = S * 0.95 * g, y0 = S * 0.25 * g;
  for (const sg of [-1, 1]) {
    const pts = [], sw = Math.sin(t * 1.3 + sg + b.seed) * 0.5;
    for (let j = 0; j <= 10; j++) { const u = j / 10, a = sg * (0.9 + sw * u) + PI / 2 - sg * PI / 2 * 0; pts.push([sg * (b.R * 0.5 + S * 1.5 * u * g * Math.cos(sw * u)), -S * 0.6 + S * 1.5 * u * g * Math.sin(0.5 + sw * u + u)]); }
    tube(pts, () => S * 0.12);
    c.beginPath(); for (let j = 1; j < 10; j++) { c.moveTo(pts[j][0] - S * 0.12, pts[j][1]); c.lineTo(pts[j][0] + S * 0.12, pts[j][1]); } c.stroke();
    const e = pts[10], op = 0.3 + 0.3 * Math.sin(t * 3 + sg);
    c.beginPath(); c.arc(e[0], e[1] + S * 0.22, S * 0.24, PI / 2 + op, PI / 2 - op + TAU); c.stroke();
  }
  c.beginPath(); c.rect(-hw * 0.3, 0, hw * 0.6, y0); fs();
  c.beginPath(); c.rect(-hw, y0, hw * 2, hh); fs(); c.save(); c.clip(); c.beginPath(); c.rect(hw * 0.45, y0, hw, hh); tone(2); c.restore();
  for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * hw * 0.42, y0 + hh * 0.62, hw * 0.24, 0, TAU); fs(); c.beginPath(); c.arc(sg * hw * 0.42, y0 + hh * 0.62, hw * 0.11, 0, TAU); c.fillStyle = fract(t * 0.8 + b.phase) < 0.6 ? R.red : R.ink; c.fill(); c.beginPath(); c.rect(sg * hw - (sg > 0 ? 0 : hw * 0.16), y0 + hh * 0.35, hw * 0.16, hh * 0.3); fs(); }
  c.beginPath(); c.rect(-hw * 0.55, y0 + hh * 0.12, hw * 1.1, hh * 0.2); fs(); c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(-hw * 0.55 + (i * hw * 1.1) / 6, y0 + hh * 0.12); c.lineTo(-hw * 0.55 + (i * hw * 1.1) / 6, y0 + hh * 0.32); } c.stroke();
  for (const sg of [-1, 1]) { const ax = sg * hw * 0.5 + Math.sin(t * 4 + sg) * S * 0.03, ay = y0 + hh + S * 0.5 * g; c.beginPath(); c.moveTo(sg * hw * 0.5, y0 + hh); c.lineTo(ax, ay); c.stroke(); c.beginPath(); c.arc(ax, ay, S * 0.09, 0, TAU); fs(R.ink); }
  unlocal();
}

// stars come out above the roof and join up
const constellation = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 8, P = [];
  for (let i = 0; i < n; i++) P.push([(hash(b.seed, i) - 0.5) * S * 5, S * (1.6 + hash(b.seed, i, 1) * 3.6)]);
  P.sort((a, d) => a[0] - d[0]);
  c.setLineDash([S * 0.1, S * 0.12]); c.beginPath(); c.moveTo(0, 0); c.lineTo(P[0][0] * Math.min(1, w * 5), P[0][1] * Math.min(1, w * 5)); c.stroke(); c.setLineDash([]);
  c.lineWidth = (R.lw * 0.8) / R.ls; c.beginPath();
  for (let i = 1; i < n; i++) { const e = clamp(w * (n + 1) - i - 1); if (e <= 0) break; c.moveTo(P[i - 1][0], P[i - 1][1]); c.lineTo(lerp(P[i - 1][0], P[i][0], e), lerp(P[i - 1][1], P[i][1], e)); }
  if (w > 0.95) { c.moveTo(P[2][0], P[2][1]); c.lineTo(P[5][0], P[5][1]); }
  c.stroke(); c.lineWidth = R.lw / R.ls;
  for (let i = 0; i < n; i++) { const e = clamp(w * (n + 1) - i); if (e <= 0) break; const tw = 0.7 + 0.3 * Math.sin(t * 3 + i * 2); c.beginPath(); c.arc(P[i][0], P[i][1], S * 0.2 * e, 0, TAU); fs(); star(P[i][0], P[i][1], S * (i % 3 ? 0.3 : 0.5) * e * tw); }
});

// wheel space station turning on its hub
const station = over((b, z, w, t) => {
  const c = R.ctx, g = back(w, 1.1); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), cy = S * 3 * w + Math.sin(t * 0.7 + b.seed) * S * 0.1, A = S * 1.9 * g, sq = 0.38 + 0.1 * Math.sin(t * 0.3 + b.seed), rot = t * 0.5;
  c.setLineDash([S * 0.1, S * 0.12]); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, cy - A * sq); c.stroke(); c.setLineDash([]);
  c.translate(0, cy); c.rotate(-0.25);
  const ring = (a0, a1) => { c.beginPath(); c.ellipse(0, 0, A, A * sq, 0, a0, a1); c.ellipse(0, 0, A * 0.78, A * sq * 0.78, 0, a1, a0, true); c.closePath(); fs(); c.beginPath(); for (let i = 0; i < 16; i++) { const a = rot + (i / 16) * TAU, m = ((a % TAU) + TAU) % TAU; if (m >= a0 && m <= a1) { c.moveTo(Math.cos(a) * A, Math.sin(a) * A * sq); c.lineTo(Math.cos(a) * A * 0.78, Math.sin(a) * A * sq * 0.78); } } c.stroke(); };
  ring(0, PI);
  c.beginPath(); for (let i = 0; i < 4; i++) { const a = rot + (i / 4) * TAU; c.moveTo(0, 0); c.lineTo(Math.cos(a) * A * 0.78, Math.sin(a) * A * sq * 0.78); } c.stroke();
  c.beginPath(); c.rect(-A * 0.13, -A * 0.5, A * 0.26, A); fs(); c.beginPath(); c.rect(-A * 0.13, -A * 0.5, A * 0.1, A); tone(2);
  for (const sg of [-1, 1]) { c.beginPath(); c.rect(-A * 0.5, sg * A * 0.62 - A * 0.09, A, A * 0.18); fs(); tone(8); c.beginPath(); c.moveTo(0, sg * A * 0.5); c.lineTo(0, sg * A * 0.55); c.stroke(); }
  ring(PI, TAU);
});

const astronaut = over((b, z, w, t) => {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), x = Math.sin(t * 0.35 + b.seed) * S * 1.6 * w, y = S * (3 + 0.5 * Math.sin(t * 0.5 + b.seed)) * w, s = S * 0.55 * g;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(S * 1.5 * Math.sin(t * 0.6), y * 0.3, x - S * 1.5 * Math.cos(t * 0.5), y * 0.7, x, y); c.stroke();
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.3 + b.seed) * 0.9);
  const limb = (x0, y0, a, l) => { const a2 = a + Math.sin(t * 0.9 + a * 3) * 0.3; tube([[x0, y0], [x0 + Math.cos(a) * l * 0.5, y0 + Math.sin(a) * l * 0.5], [x0 + Math.cos(a) * l * 0.5 + Math.cos(a2) * l * 0.5, y0 + Math.sin(a) * l * 0.5 + Math.sin(a2) * l * 0.5]], () => s * 0.2); };
  limb(-s * 0.4, s * 0.5, PI * 0.85, s * 1.3); limb(s * 0.4, s * 0.5, PI * 0.2, s * 1.3); limb(-s * 0.25, -s * 0.6, -PI * 0.62, s * 1.4); limb(s * 0.25, -s * 0.6, -PI * 0.4, s * 1.4);
  c.beginPath(); c.rect(-s * 0.72, -s * 0.5, s * 0.3, s * 1.2); fs(); tone(2);
  c.beginPath(); c.rect(-s * 0.5, -s * 0.7, s, s * 1.4); fs();
  c.beginPath(); c.rect(-s * 0.25, -s * 0.1, s * 0.5, s * 0.35); c.stroke();
  c.beginPath(); c.arc(0, s * 1.15, s * 0.6, 0, TAU); fs(); c.beginPath(); c.ellipse(s * 0.08, s * 1.15, s * 0.42, s * 0.34, 0, 0, TAU); fs(R.ink);
  c.beginPath(); c.arc(-s * 0.05, s * 1.25, s * 0.1, 0, TAU); c.fillStyle = R.paper; c.fill();
  c.restore();
});

// airship moored to the roof
const zeppelin = over((b, z, w, t) => {
  const c = R.ctx, g = back(w, 1.1); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), A = S * 2.8 * g, Bq = S * 0.8 * g, x = Math.sin(t * 0.25 + b.seed) * S * 0.8 + S * 1.2 * w, y = S * 3.2 * w + Math.sin(t * 0.6 + b.seed) * S * 0.12;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(x * 0.2, y * 0.6, x - A * 0.95, y); c.stroke();
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.4 + b.seed) * 0.05);
  c.beginPath(); c.moveTo(A * 0.7, 0); c.lineTo(A * 1.15, Bq * 0.9); c.lineTo(A * 1.05, 0); c.lineTo(A * 1.15, -Bq * 0.9); c.closePath(); fs(R.ink);
  c.beginPath(); c.rect(-A * 0.3, -Bq * 1.3, A * 0.5, Bq * 0.4); fs(); c.beginPath(); for (let i = 1; i < 5; i++) { c.moveTo(-A * 0.3 + i * A * 0.1, -Bq * 1.2); c.lineTo(-A * 0.3 + i * A * 0.1, -Bq * 1.02); } c.stroke();
  c.beginPath(); c.ellipse(0, 0, A, Bq, 0, 0, TAU); fs(); c.save(); c.clip(); c.beginPath(); c.rect(-A, -Bq, 2 * A, Bq * 0.75); tone(2); c.restore();
  c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath(); for (const f of [0.35, 0.7]) { c.moveTo(-A, 0); c.ellipse(0, 0, A, Bq * f, 0, PI, TAU); } for (let i = -3; i <= 3; i++) { const xx = (i / 4) * A, hh = Bq * Math.sqrt(1 - (i / 4) ** 2); c.moveTo(xx, hh); c.quadraticCurveTo(xx - A * 0.06, 0, xx, -hh); } c.stroke();
  c.restore();
});

// curtains of light hanging over the block
const aurora = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), a = smooth(0, 0.6, w);
  c.lineWidth = (R.lw * 0.7) / R.ls;
  for (let k = 0; k < 2; k++) {
    c.globalAlpha = a * (k ? 0.6 : 1); c.beginPath(); let first = true; const top = [];
    for (let x = -S * 3.5; x <= S * 3.5; x += S * 0.11) {
      const u = x / S, y = S * (3.4 + k * 1.3) + Math.sin(u * 0.9 + t * 0.4 + k * 2 + b.seed) * S * 0.7 + Math.sin(u * 2.3 - t * 0.6) * S * 0.25, L = S * (1.2 + 0.9 * Math.sin(u * 1.7 - t * 0.9 + k) ** 2) * a, env = Math.cos((u / 3.5) * PI * 0.5);
      c.moveTo(x, y); c.lineTo(x + S * 0.05, y - L * env); top.push(x, y); first = false;
    }
    c.stroke(); c.beginPath(); c.moveTo(top[0], top[1]); for (let i = 2; i < top.length; i += 2) c.lineTo(top[i], top[i + 1]); c.lineWidth = R.lw / R.ls; c.stroke(); c.lineWidth = (R.lw * 0.7) / R.ls;
  }
  c.globalAlpha = 1;
});

// clockwork model of the planets
function orrery(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), cy = S * 1.3 * g, sq = 0.36;
  c.beginPath(); c.moveTo(-S * 0.3, 0); c.lineTo(0, cy); c.lineTo(S * 0.3, 0); c.stroke();
  c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath(); for (let i = 1; i <= 4; i++) { const r = S * 0.55 * i * g; c.moveTo(r, cy); c.ellipse(0, cy, r, r * sq, 0, 0, TAU); } c.stroke(); c.lineWidth = R.lw / R.ls;
  const pl = []; for (let i = 1; i <= 4; i++) { const a = t * (1.5 / i) + i * 1.9 + b.seed, r = S * 0.55 * i * g; pl.push([Math.cos(a) * r, cy + Math.sin(a) * r * sq, S * [0.1, 0.16, 0.24, 0.14][i - 1] * g, i]); }
  pl.sort((p, q) => q[1] - p[1]);
  const sun = () => { c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.3; c.moveTo(Math.cos(a) * S * 0.32 * g, cy + Math.sin(a) * S * 0.32 * g); c.lineTo(Math.cos(a) * S * 0.46 * g, cy + Math.sin(a) * S * 0.46 * g); } c.stroke(); c.beginPath(); c.arc(0, cy, S * 0.27 * g, 0, TAU); fs(R.red); };
  let done = false;
  for (const p of pl) {
    if (!done && p[1] < cy) { sun(); done = true; }
    c.beginPath(); c.moveTo(0, cy); c.lineTo(p[0], p[1]); c.stroke();
    if (p[3] === 3) { c.beginPath(); c.ellipse(p[0], p[1], p[2] * 1.8, p[2] * 0.5, -0.3, 0, TAU); c.stroke(); }
    c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); fs(p[3] === 2 ? R.ink : R.paper);
  }
  if (!done) sun();
  unlocal();
}

// ================================ FESTIVAL / MACHINES ============================
function tesla(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), H = S * 2.2 * g, r = S * 0.3;
  c.beginPath(); c.moveTo(-r * 1.6, 0); c.lineTo(-r, H * 0.2); c.lineTo(-r * 0.6, H); c.lineTo(r * 0.6, H); c.lineTo(r, H * 0.2); c.lineTo(r * 1.6, 0); c.closePath(); fs();
  c.beginPath(); for (let i = 0; i < 12; i++) { const y = H * (0.22 + (i / 12) * 0.74), ww = lerp(r, r * 0.6, i / 12); c.moveTo(-ww, y); c.ellipse(0, y, ww, ww * 0.25, 0, PI, TAU); } c.stroke();
  c.beginPath(); c.ellipse(0, H + r * 0.5, r * 2, r * 0.75, 0, 0, TAU); fs(); c.save(); c.clip(); c.beginPath(); c.rect(r * 0.5, H - r, r * 2, r * 3); tone(2); c.restore(); c.beginPath(); c.ellipse(0, H + r * 0.6, r * 0.9, r * 0.25, 0, PI, TAU); c.stroke();
  if (w > 0.5) {
    const tk = Math.floor(t * 11), n = 3 + (hash(tk, b.seed) * 3 | 0), pw = smooth(0.5, 0.9, w);
    const ends = []; c.lineWidth = (R.lw * 1.2) / R.ls; c.beginPath();
    for (let i = 0; i < n; i++) {
      let a = hash(tk, i, b.seed) * TAU, x = Math.cos(a) * r * 2, y = H + r * 0.5 + Math.sin(a) * r * 0.75; const L = S * (1.2 + 2.2 * hash(tk, i, 7)) * pw; c.moveTo(x, y);
      for (let j = 0; j < 7; j++) { a += (hash(tk, i * 9 + j, 3) - 0.5) * 1.5; x += Math.cos(a) * L / 7; y += Math.sin(a) * L / 7; c.lineTo(x, y); if (j === 3) { c.lineTo(x + Math.cos(a + 1) * L * 0.2, y + Math.sin(a + 1) * L * 0.2); c.moveTo(x, y); } }
      ends.push(x, y);
    }
    c.stroke(); c.lineWidth = R.lw / R.ls;
    for (let i = 0; i < ends.length; i += 2) star(ends[i], ends[i + 1], S * 0.14);
  }
  unlocal();
}

function gears(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), gear = (x, y, r, n, rot, fill) => {
    c.beginPath();
    for (let i = 0; i < n; i++) { const a0 = rot + (i / n) * TAU, st = TAU / n; c.lineTo(x + Math.cos(a0) * r * 0.86, y + Math.sin(a0) * r * 0.86); c.lineTo(x + Math.cos(a0 + st * 0.15) * r, y + Math.sin(a0 + st * 0.15) * r); c.lineTo(x + Math.cos(a0 + st * 0.45) * r, y + Math.sin(a0 + st * 0.45) * r); c.lineTo(x + Math.cos(a0 + st * 0.6) * r * 0.86, y + Math.sin(a0 + st * 0.6) * r * 0.86); }
    c.closePath(); fs(); if (fill) tone(fill);
    c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.moveTo(x + r * 0.16, y); c.arc(x, y, r * 0.16, 0, TAU); for (let i = 0; i < 4; i++) { const a = rot + (i / 4) * TAU; c.moveTo(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16); c.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55); } c.stroke();
  };
  const r1 = S * 1.1 * g, r2 = S * 0.7 * g, r3 = S * 0.5 * g, sp = t * 0.5;
  gear(S * 1.0 * g + r2 * 0.75, r1 * 1.85, r3, 9, sp * (16 / 9) + 0.2, 7);
  gear(0, r1, r1, 16, sp, 0);
  gear(r1 + r2 * 0.92, r1 * 0.7, r2, 10, -sp * 1.6 + 0.19, 2);
  unlocal();
}

// summer fireworks: shells climb, burst and droop
const hanabi = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), a = smooth(0, 0.3, w);
  for (let i = 0; i < 3; i++) {
    const cyc = t * 0.22 + i / 3 + b.p[0], k = Math.floor(cyc), f = cyc - k, bx = (hash(k, i, b.seed) - 0.5) * S * 5, by = S * (3.5 + hash(k, i, 5) * 3.5);
    if (f < 0.28) { const u = f / 0.28, y = by * (1 - (1 - u) ** 2); c.globalAlpha = a; c.setLineDash([S * 0.12, S * 0.1]); c.beginPath(); c.moveTo(bx * 0.2, 0); c.quadraticCurveTo(bx * 0.6, y * 0.6, bx * u ** 0.7, y); c.stroke(); c.setLineDash([]); continue; }
    const u = (f - 0.28) / 0.72, E = (1 - (1 - u) ** 3) * S * (1.6 + hash(k, i, 6) * 1.4), n = 20, dr = u * u * S * 0.9, ring = hash(k, i, 8) < 0.5;
    c.globalAlpha = a * (1 - u * u);
    c.beginPath();
    for (let j = 0; j < n; j++) for (let q = 0; q < (ring ? 2 : 1); q++) { const an = (j / n) * TAU + q * 0.15, ee = E * (q ? 0.55 : 1), ca = Math.cos(an), sa = Math.sin(an); c.moveTo(bx + ca * ee * 0.45, by + sa * ee * 0.45 - dr * 0.4); c.quadraticCurveTo(bx + ca * ee * 0.8, by + sa * ee * 0.8 - dr * 0.6, bx + ca * ee, by + sa * ee - dr); }
    c.stroke();
    c.fillStyle = i % 2 ? R.ink : R.red; for (let j = 0; j < n; j++) { const an = (j / n) * TAU; c.beginPath(); c.arc(bx + Math.cos(an) * E, by + Math.sin(an) * E - dr, S * 0.07 * (1 - u * 0.5), 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
});

// carp streamers swimming on a pole
function koinobori(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z);
  const S = SZ(b), H = S * 4.4 * g, fl = smooth(0.3, 1, w);
  c.lineWidth = (R.lw * 1.5) / R.ls; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, H); c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = t * 3 + (i / 6) * TAU; c.moveTo(0, H); c.lineTo(Math.cos(a) * S * 0.3, H + Math.sin(a) * S * 0.3); } c.stroke(); c.beginPath(); c.arc(0, H, S * 0.08, 0, TAU); fs(R.ink);
  for (let i = 0; i < 3; i++) {
    const y0 = H * (0.85 - i * 0.2), L = S * (2.4 - i * 0.45) * fl, wd = S * (0.32 - i * 0.05), pts = []; if (L < 0.1) continue;
    for (let j = 0; j <= 14; j++) { const u = j / 14; pts.push([u * L, y0 + Math.sin(u * 5 - t * 4 + i) * S * 0.22 * u - u * u * S * 0.3]); }
    tube(pts, (u) => wd * (u < 0.85 ? 1 - u * 0.45 : 0.62 + (u - 0.85) * 4), i === 1 ? R.red : R.paper);
    c.beginPath(); for (let j = 3; j < 12; j++) { const p = pts[j]; c.moveTo(p[0], p[1] + wd * 0.5); c.arc(p[0], p[1], wd * 0.5, PI / 2, -PI / 2, true); } c.stroke();
    c.beginPath(); c.arc(pts[1][0] + wd * 0.2, pts[1][1] + wd * 0.2, wd * 0.25, 0, TAU); fs(); c.beginPath(); c.arc(pts[1][0] + wd * 0.2, pts[1][1] + wd * 0.2, wd * 0.1, 0, TAU); c.fillStyle = R.ink; c.fill();
  }
  unlocal();
}

const bubbles = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), n = 12;
  for (let i = 0; i < n; i++) {
    const f = fract(t * 0.07 * (0.7 + hash(b.seed, i)) + hash(b.seed, i, 2)), x = (hash(b.seed, i, 3) - 0.5) * S * 2 + Math.sin(t * 0.9 + i * 2) * S * 0.4 * f + f * S * 1.5, y = S * 7 * f * w, r = S * (0.2 + 0.5 * hash(b.seed, i, 4)) * (0.4 + f) * back(w);
    if (r < 0.02) continue;
    if (f > 0.93) { c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); c.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4); } c.stroke(); continue; }
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.globalAlpha = 0.75; c.fillStyle = R.paper; c.fill(); c.globalAlpha = 1; c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.7, PI * 0.55, PI * 0.95); c.moveTo(x + r * 0.5, y - r * 0.45); c.arc(x + r * 0.4, y - r * 0.45, r * 0.1, 0, TAU); c.stroke();
  }
});

const ADD = {
  vine: [vine, 2, 'plant', 3], cactus: [cactus, 2, 'plant', 1.5], lotus: [lotus, 2, 'plant', 2.5], dandelion: [dandelion, 2, 'plant', 2], kelp: [kelp, 1.5, 'plant', 1], flytrap: [flytrap, 1.5, 'plant', 1.5],
  kasa: [kasa, 2.5, 'spirit', 2], lanterns: [lanterns, 2, 'fest', 2], neck: [neck, 2, 'spirit', 1], daruma: [daruma, 1.5, 'spirit', 2], cranes: [cranes, 2, 'spirit', 1.5], momen: [momen, 2, 'spirit', 2],
  jelly: [jelly, 2, 'spirit', 2], butterfly: [butterfly, 2, 'spirit', 2], mouth: [mouth, 2, 'spirit', 0], heron: [heron, 2, 'spirit', 2],
  robot: [robot, 2.5, 'space', 1], constellation: [constellation, 2, 'space', 1.5], station: [station, 2, 'space', 2.5], astronaut: [astronaut, 2, 'space', 1.5], zeppelin: [zeppelin, 2, 'fest', 2.5], aurora: [aurora, 1.5, 'space', 2], orrery: [orrery, 1.5, 'space', 1.5],
  tesla: [tesla, 2, 'fest', 2], gears: [gears, 2, 'fest', 1.5], hanabi: [hanabi, 2.5, 'fest', 3], koinobori: [koinobori, 2, 'fest', 2], bubbles: [bubbles, 1.5, 'fest', 1],
};
for (const k in ADD) { WILD[k] = { draw: ADD[k][0], wt: ADD[k][1], cat: ADD[k][2] }; if (ADD[k][3]) MEGA[k] = ADD[k][3]; }
