// Shared pieces for the New York world: type, lettering painted on walls, spray-paint pieces and tags,
// rooftop water towers, and a few small drawing helpers.
import { R, B, proj, cyl, faceFrame, fs, puff } from './render.js';
import { TAU, hash, fract } from './util.js';

export const F = {
  sign: '"Bungee", Impact, "Arial Black", sans-serif',
  deco: '"Limelight", "Poiret One", Futura, "Gill Sans", sans-serif',
  thin: '"Poiret One", Futura, "Avenir Next", "Gill Sans", sans-serif',
  tag: '"Permanent Marker", "Marker Felt", "Comic Sans MS", cursive',
};

// invented tags: syllables only, so no real writer's name turns up
const SYL = ['KA', 'ZE', 'RO', 'MI', 'DU', 'NE', 'SO', 'TI', 'VA', 'LO', 'BE', 'XO', 'RA', 'KU', 'ZO', 'FI', 'JA', 'PE', 'YO', 'SKE', 'TRE', 'DRO', 'FLO', 'KRY', 'MEK', 'OZ', 'REV', 'SYN'];
const END = ['K', 'Z', 'X', 'S', 'R', '', '', '', 'ONE', '9', '3'];
export function tagWord(seed) {
  const n = 1 + ((hash(seed, 1) * 2) | 0);
  let w = ''; for (let i = 0; i < n; i++) w += SYL[(hash(seed, i, 2) * SYL.length) | 0];
  w += END[(hash(seed, 3) * END.length) | 0];
  return w.slice(0, 7);
}

const k2 = (k) => (k + 1) & 3;
const faceScale = (k) => (B.S[k] + B.S[k2(k)]) / 2;

// lettering on face k of the last box: z = baseline height, size = cap height (world units)
export function wallText(k, str, z, size, fill, o = {}) {
  if (faceScale(k) * size < (o.min || 3) * R.u) return;
  const c = R.ctx; c.save();
  const L = faceFrame(k), sc = size / 100;
  c.font = '100px ' + (o.font || F.sign);
  const w = c.measureText(str).width * sc, sx = Math.min(o.sx || 1, (L * (o.fit || 0.86)) / w);
  c.translate(L * (o.u ?? 0.5) - (w * sx) / 2, -z); c.scale(sc * sx, sc);
  c.globalAlpha = o.a ?? 1; c.lineJoin = 'round';
  if (o.stroke) { c.lineWidth = o.stroke; c.strokeStyle = o.sc || R.ink; c.strokeText(str, 0, 0); }
  c.fillStyle = fill; c.fillText(str, 0, 0);
  c.restore(); R.ls = 0;
}

// a full spray-paint piece on face k of the last box: cloud, 3D block shadow, outline,
// two-tone fill, shine and drips. rev < 1 paints it in from the left.
export function piece(k, seed, z, size, rev = 1, L0) {
  if (faceScale(k) * size < 4 * R.u) return;
  const c = R.ctx, S = R.C.spray; c.save();
  const L = L0 || faceFrame(k), sc = size / 100, word = tagWord(seed);
  if (L0) faceFrame(k);
  const c1 = S[seed % S.length], c2 = S[(seed >> 3) % S.length], c3 = S[(seed >> 6) % S.length];
  c.font = '100px ' + F.sign;
  const ww = c.measureText(word).width, w = ww * sc, sx = Math.min(1.15, (L * 0.84) / w), x0 = L / 2 - (w * sx) / 2;
  if (rev < 1) { c.beginPath(); c.rect(x0 - size, -z - size * 1.7, (w * sx + size * 2) * rev, size * 2.8); c.clip(); }
  c.translate(x0, -z); c.scale(sc * sx, sc); c.lineJoin = 'round'; c.lineCap = 'round';
  // backing cloud
  c.beginPath();
  for (let i = 0; i <= 7; i++) { const x = (i / 7) * ww, r = 46 + 22 * hash(seed, i, 5); c.moveTo(x + r, -40); c.ellipse(x, -38 + 14 * (hash(seed, i, 6) - 0.5), r, r * 0.95, 0, 0, TAU); }
  c.fillStyle = c3; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; c.lineWidth = 5; c.strokeStyle = R.ink; c.stroke();
  // block shadow
  c.fillStyle = R.ink; for (let d = 12; d > 0; d -= 4) c.fillText(word, d, d * 0.8);
  c.lineWidth = 20; c.strokeStyle = R.ink; c.strokeText(word, 0, 0);
  const g = c.createLinearGradient(0, -78, 0, 0); g.addColorStop(0, c1); g.addColorStop(0.55, c1); g.addColorStop(0.56, c2); g.addColorStop(1, c2);
  c.fillStyle = g; c.fillText(word, 0, 0);
  c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath();
  for (let i = 0; i < 5; i++) { const x = (hash(seed, i, 7) * 0.9 + 0.05) * ww, y = -50 - 18 * hash(seed, i, 8); c.moveTo(x, y); c.lineTo(x + 10, y - 9); }
  c.stroke();
  // drips
  c.strokeStyle = c1; c.lineWidth = 6; c.beginPath();
  for (let i = 0; i < 6; i++) { const x = (hash(seed, i, 9) * 0.9 + 0.05) * ww, l = 18 + 44 * hash(seed, i, 10); c.moveTo(x, 2); c.lineTo(x, l); }
  c.stroke(); c.fillStyle = c1;
  for (let i = 0; i < 6; i++) { const x = (hash(seed, i, 9) * 0.9 + 0.05) * ww, l = 18 + 44 * hash(seed, i, 10); c.beginPath(); c.arc(x, l, 5, 0, TAU); c.fill(); }
  c.restore(); R.ls = 0;
}

// quick marker tag
export function tag(k, seed, z, size, u = 0.5) {
  if (faceScale(k) * size < 3 * R.u) return;
  const c = R.ctx; c.save(); const L = faceFrame(k), sc = size / 100, word = tagWord(seed + 77).toLowerCase();
  c.font = '100px ' + F.tag; const w = c.measureText(word).width * sc;
  if (w > L * 0.9) { c.restore(); R.ls = 0; return; }
  c.translate(L * u - w / 2, -z); c.rotate(-0.12); c.scale(sc, sc);
  c.fillStyle = hash(seed, 4) < 0.5 ? R.ink : R.C.spray[seed % R.C.spray.length]; c.fillText(word, 0, 0);
  c.lineWidth = 6; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(-10, 18); c.quadraticCurveTo(w / sc / 2, 34, w / sc + 30, 6); c.stroke();
  c.restore(); R.ls = 0;
}

// wooden rooftop water tank on a steel stand
export function waterTower(x, y, z, s, pf) {
  const p = proj(x, y, z); if (p[2] < 1.3 * R.u || pf < 0.05) return;
  const c = R.ctx, lh = 2.4 * s * pf, r = 1.35 * s, l = r * 0.72;
  c.lineWidth = R.lw * 0.7; c.beginPath();
  for (const [dx, dy] of [[-l, -l], [l, -l], [l, l], [-l, l]]) { const a = proj(x + dx, y + dy, z), b = proj(x + dx, y + dy, z + lh); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  const a = proj(x - l, y - l, z), b = proj(x + l, y - l, z + lh), d = proj(x + l, y - l, z), e = proj(x - l, y - l, z + lh);
  c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke(); c.lineWidth = R.lw;
  cyl(x, y, r, z + lh, z + lh + 2.8 * s * pf, { fill: R.C.brown, shade: 2, rings: 2, fh: 0.9 * s, cone: 1.2 * s * pf, dfill: R.C.dark });
}

// orange-and-white Con Ed steam stack with a plume
export function steamStack(x, y, s, t, seed) {
  const p = proj(x, y, 0); if (p[2] < 1.5 * R.u) return;
  const c = R.ctx, u = p[2], h = 3.2 * s * u, w0 = 0.9 * s * u, w1 = 0.45 * s * u;
  for (let i = 0; i < 4; i++) {
    const f0 = i / 4, f1 = (i + 1) / 4;
    c.beginPath(); c.moveTo(p[0] - w0 + (w0 - w1) * f0, p[1] - h * f0); c.lineTo(p[0] - w0 + (w0 - w1) * f1, p[1] - h * f1); c.lineTo(p[0] + w0 - (w0 - w1) * f1, p[1] - h * f1); c.lineTo(p[0] + w0 - (w0 - w1) * f0, p[1] - h * f0); c.closePath();
    fs(i & 1 ? R.C.cream : '#f07a22');
  }
  for (let j = 4; j >= 0; j--) {
    const age = fract(t * 0.16 + j / 5 + hash(seed, 1));
    c.globalAlpha = (1 - age) * 0.9; puff(p[0] + age * age * 10 * u, p[1] - h - age * 12 * u, (0.8 + age * 3) * s * u, seed + j, 6); fs(R.S.night ? '#5a6178' : R.C.cream);
  }
  c.globalAlpha = 1;
}

// painter's order for a row of n side-by-side pieces whose shared walls sit at edges e[1..n-1] along an axis
export function rowOrder(n, edges, cam) {
  const out = []; let ic = 0; while (ic < n - 1 && edges[ic + 1] <= cam) ic++;
  for (let i = 0; i < ic; i++) out.push(i);
  for (let i = n - 1; i > ic; i--) out.push(i);
  out.push(ic); return out;
}
