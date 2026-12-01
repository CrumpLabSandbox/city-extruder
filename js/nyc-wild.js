// New York transformations. Same contract as wild.js: draw(b, z, w, t) with z = roof height, w = 0..1 growth.
// Four families: park (the Big Apple, elms, the Fifth Avenue hawk, ivy), legend (sewer gator, giant pigeon,
// pizza rat, Liberty, steel eagles, the painted train, the steam ghost), fair (the globe, needle and sphere,
// airship docking, deco rocket, searchlights, the automaton) and street (spray paint, boombox, b-boy, sax,
// parade balloon, ticker tape, Fourth of July, cab stack, open hydrant).
import { R, B, proj, local, unlocal, fs, tube, puff, star, tone, setFace } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, back, hash } from './util.js';
import { WILD, MEGA } from './wild.js';
import { F, piece, tag } from './nyc-kit.js';

const SZ = (b) => b.R * b.ws;
const over = (fn) => (b, z, w, t) => R.overlay.push(() => { fn(b, z, w, t); unlocal(); });
const blink = (t, p) => (fract(t * 0.21 + p) < 0.035 ? 0.08 : 1);
function eye(x, y, r, lx, ly, bl = 1) {
  const c = R.ctx; c.beginPath(); c.ellipse(x, y, r, r * bl, 0, 0, TAU); fs();
  if (bl > 0.5) { c.beginPath(); c.arc(x + lx * r * 0.35, y + ly * r * 0.35, r * 0.5, 0, TAU); c.fillStyle = R.ink; c.fill(); }
}
function note(x, y, s, col) {
  const c = R.ctx; c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.36, -0.4, 0, TAU); c.fillStyle = col || R.ink; c.fill();
  c.beginPath(); c.moveTo(x + s * 0.45, y); c.lineTo(x + s * 0.45, y + s * 2); c.quadraticCurveTo(x + s * 1.1, y + s * 1.5, x + s * 1.1, y + s * 1.1); c.strokeStyle = col || R.ink; c.stroke(); c.strokeStyle = R.ink;
}
function textUp(str, x, y, size, fill, font = F.sign) {
  const c = R.ctx; c.save(); c.translate(x, y); c.scale(size / 100, -size / 100); c.font = '100px ' + font; c.textAlign = 'center'; c.lineJoin = 'round';
  c.lineWidth = 14; c.strokeStyle = R.ink; c.strokeText(str, 0, 0); c.fillStyle = fill; c.fillText(str, 0, 0); c.restore();
}
// visible walls of the lot, as [xa, ya, xb, yb] running left to right seen from outside
function walls(b) {
  const o = [];
  if (R.cy < b.y0) o.push([b.x0, b.y0, b.x1, b.y0]);
  if (R.cx > b.x1) o.push([b.x1, b.y0, b.x1, b.y1]);
  if (R.cy > b.y1) o.push([b.x1, b.y1, b.x0, b.y1]);
  if (R.cx < b.x0) o.push([b.x0, b.y1, b.x0, b.y0]);
  return o;
}

// ================================ PARK =========================================
function apple(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.3); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = SZ(b), r = S * 1.05 * g, cy = r * 1.02 + Math.sin(t * 0.9 + b.seed) * S * 0.05, bite = smooth(0.75, 0.9, w);
  c.beginPath(); c.moveTo(0, cy + r * 0.72); c.bezierCurveTo(r * 0.55, cy + r * 1.12, r * 1.15, cy + r * 0.8, r * 1.04, cy); c.bezierCurveTo(r * 0.95, cy - r * 0.85, r * 0.3, cy - r * 1.05, 0, cy - r * 0.82);
  c.bezierCurveTo(-r * 0.3, cy - r * 1.05, -r * 0.95, cy - r * 0.85, -r * 1.04, cy); c.bezierCurveTo(-r * 1.15, cy + r * 0.8, -r * 0.55, cy + r * 1.12, 0, cy + r * 0.72); c.closePath(); fs(R.C.red);
  c.save(); c.clip(); c.beginPath(); c.arc(r * 0.6, cy - r * 0.3, r * 0.9, 0, TAU); tone(2); c.restore();
  c.lineWidth = (R.lw * 2) / R.ls; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-r * 0.2, cy + r * 0.1, r * 0.6, PI * 0.6, PI * 0.9); c.stroke(); c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls;
  if (bite > 0) {
    c.beginPath(); for (let i = 0; i < 3; i++) { const yy = cy + (i - 1) * r * 0.32; c.moveTo(r * 1.1, yy + r * 0.2); c.arc(r * 1.04, yy, r * 0.22 * bite, PI * 0.5, PI * 1.5); } fs(R.C.cream);
    c.fillStyle = R.ink; c.beginPath(); c.ellipse(r * 0.86, cy + r * 0.05, r * 0.04, r * 0.08, 0.3, 0, TAU); c.fill();
    // a worm in a bowler hat leans out of the bite
    const ww = smooth(0.88, 1, w), sw = Math.sin(t * 2 + b.seed) * 0.3; if (ww > 0) {
      const p = [[r * 0.92, cy - r * 0.15]]; for (let i = 1; i <= 6; i++) p.push([r * 0.92 + i * r * 0.07 * ww, cy - r * 0.15 + Math.sin(i * 0.9 + sw) * r * 0.06 + i * r * 0.04 * ww]);
      tube(p, () => r * 0.06, R.C.copper); const h = p[6];
      eye(h[0] + r * 0.02, h[1] + r * 0.03, r * 0.025, 1, 0, blink(t, b.p[0]));
      c.beginPath(); c.ellipse(h[0], h[1] + r * 0.07, r * 0.09, r * 0.025, 0, 0, TAU); c.rect(h[0] - r * 0.05, h[1] + r * 0.07, r * 0.1, r * 0.08); fs(R.ink);
    }
  }
  c.beginPath(); c.moveTo(0, cy + r * 0.7); c.quadraticCurveTo(r * 0.05, cy + r * 1.0, r * 0.12, cy + r * 1.15); c.lineWidth = (R.lw * 2.4) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.moveTo(r * 0.05, cy + r * 0.95); c.quadraticCurveTo(r * 0.4, cy + r * 1.25, r * 0.6, cy + r * 1.05); c.quadraticCurveTo(r * 0.3, cy + r * 0.9, r * 0.05, cy + r * 0.95); fs(R.C.copper);
  unlocal();
}

function elm(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = SZ(b), g = smooth(0, 0.6, w), H = S * 2.6 * g, n = 7, tips = [];
  if (H < 0.05) { unlocal(); return; }
  for (let i = 0; i < n; i++) {
    const f = (i / (n - 1)) * 2 - 1, sw = Math.sin(t * 0.6 + i) * S * 0.04, tx = f * S * 1.6 * g + sw, ty = H * (1 - 0.15 * f * f);
    c.beginPath(); c.moveTo(f * S * 0.06, 0); c.quadraticCurveTo(f * S * 0.15, H * 0.5, tx, ty); c.lineWidth = (S * 0.09 * (1 - Math.abs(f) * 0.5)) * g; c.stroke(); tips.push([tx, ty]);
  }
  c.lineWidth = R.lw / R.ls;
  const lg = smooth(0.35, 0.9, w);
  if (lg > 0) for (let i = tips.length - 1; i >= 0; i--) { const [x, y] = tips[i]; puff(x, y + S * 0.15, S * 0.62 * lg, b.seed + i, 7, 0.75); fs(i % 2 ? R.C.copper : R.paper); }
  if (w > 0.7) for (let j = 0; j < 12; j++) {
    const f = fract(t * 0.05 + j / 12 + hash(b.seed, j)), x = (hash(b.seed, j, 1) - 0.5) * S * 3.4 + Math.sin(t * 1.5 + j) * S * 0.3, y = H * (1 - f) + S * 0.2, a = t * 2 + j;
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, S * 0.1, S * 0.05, 0, 0, TAU); fs(j % 3 ? R.C.gold : R.C.red); c.restore();
  }
  unlocal();
}

function hawk(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b);
  c.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI, r = S * 0.9 * g; c.moveTo(Math.cos(a) * r * 1.1, S * 0.05); c.lineTo(Math.cos(a + 0.6) * r * 0.8, S * 0.35 * g + Math.sin(a) * S * 0.05); } c.lineWidth = (R.lw * 1.4) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  for (let i = 0; i < 2; i++) { const x = (i - 0.5) * S * 0.45, y = S * 0.42 * g + Math.abs(Math.sin(t * 4 + i * 2)) * S * 0.08; c.beginPath(); c.arc(x, y, S * 0.14 * g, 0, TAU); fs(R.C.cream); c.beginPath(); c.moveTo(x + S * 0.12, y); c.lineTo(x + S * 0.24, y + S * 0.06 * Math.abs(Math.sin(t * 5 + i))); c.lineTo(x + S * 0.12, y + S * 0.05); fs(R.C.gold); }
  const hw = smooth(0.3, 1, w), land = 1 - smooth(0.3, 0.7, w), hy = S * 1.1 + land * S * 3, flap = Math.sin(t * (land > 0 ? 8 : 1.5)) * (0.4 + land), span = S * 2.2 * hw;
  if (hw > 0.02) {
    for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0, hy); c.quadraticCurveTo(sg * span * 0.5, hy + S * 0.5 + flap * S * 0.5, sg * span, hy + flap * S * 0.8); c.lineTo(sg * span * 0.85, hy + flap * S * 0.6 - S * 0.25); c.lineTo(sg * span * 0.7, hy + flap * S * 0.5 - S * 0.15); c.quadraticCurveTo(sg * span * 0.4, hy - S * 0.1, 0, hy - S * 0.15); fs(R.C.brown); c.beginPath(); for (let i = 1; i < 4; i++) { const f = i / 4; c.moveTo(sg * span * f, hy + flap * S * 0.6 * f); c.lineTo(sg * span * f * 0.9, hy + flap * S * 0.4 * f - S * 0.2); } c.stroke(); }
    c.beginPath(); c.ellipse(0, hy - S * 0.1, S * 0.22, S * 0.45, 0, 0, TAU); fs(R.C.cream);
    c.beginPath(); c.moveTo(-S * 0.18, hy - S * 0.5); c.lineTo(0, hy - S * 0.9); c.lineTo(S * 0.18, hy - S * 0.5); fs(R.C.red);
    c.beginPath(); c.arc(0, hy + S * 0.38, S * 0.17, 0, TAU); fs(R.C.brown); eye(S * 0.06, hy + S * 0.42, S * 0.05, 1, 0, blink(t, b.p[1]));
    c.beginPath(); c.moveTo(S * 0.14, hy + S * 0.38); c.quadraticCurveTo(S * 0.3, hy + S * 0.36, S * 0.22, hy + S * 0.25); fs(R.C.gold);
  }
  unlocal();
}

function ivy(b, z, w, t) {
  const c = R.ctx, H = z * smooth(0, 0.8, w), lv = smooth(0.2, 1, w); if (H < 0.3) return;
  for (const [xa, ya, xb, yb] of walls(b)) {
    const L = Math.hypot(xb - xa, yb - ya), n = Math.max(2, Math.round(L / 3));
    for (let i = 0; i < n; i++) {
      const u0 = (i + 0.5) / n, top = H * lerp(0.6, 1, hash(b.seed, i)), pts = [];
      for (let j = 0; j <= 10; j++) { const zz = (top * j) / 10, u = u0 + Math.sin(zz * 0.6 + i * 2 + t * 0.3) * (0.4 / n); pts.push(proj(xa + (xb - xa) * u, ya + (yb - ya) * u, zz)); }
      c.lineWidth = R.lw * 1.1; c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
      c.lineWidth = R.lw * 0.6;
      if (lv > 0) for (let j = 1; j <= 10; j++) { const p = pts[j], s = p[2] * 0.9 * lv, sd = j & 1 ? 1 : -1; c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[0] + sd * s * 1.2, p[1] - s * 0.2, p[0] + sd * s * 0.9, p[1] - s * 1.3, p[0] + sd * s * 0.2, p[1] - s * 0.9); c.closePath(); fs(j % 3 ? R.C.copper : R.C.red); }
    }
  }
  c.lineWidth = R.lw;
}

// ================================ LEGEND =======================================
function gator(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z); const S = SZ(b), ky = Math.max(0.25, R.ky), op = smooth(0, 0.25, w), rise = smooth(0.15, 0.9, w);
  c.beginPath(); c.ellipse(0, 0, S * 0.7, S * 0.7 * ky, 0, 0, TAU); fs(R.ink);
  c.save(); c.translate(S * 0.7, 0); c.rotate(op * 1.3); c.beginPath(); c.ellipse(-S * 0.7, 0, S * 0.7, S * 0.7 * ky, 0, 0, TAU); fs(R.C.steel); c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(-S * 1.3, i * S * 0.18 * ky); c.lineTo(-S * 0.1, i * S * 0.18 * ky); } c.stroke(); c.restore();
  if (rise > 0.01) {
    const N = 22, pts = [], L = S * 4.5 * rise;
    for (let i = 0; i <= N; i++) { const u = i / N; pts.push([Math.sin(u * 5 - t * 1.2) * S * 0.6 * u + u * u * S * 0.6, L * u]); }
    tube(pts, (u) => S * (0.34 - 0.12 * u), R.C.copper);
    c.beginPath(); for (let i = 2; i < N; i += 2) { const p = pts[i]; c.moveTo(p[0] - S * 0.12, p[1]); c.lineTo(p[0], p[1] + S * 0.16); c.lineTo(p[0] + S * 0.12, p[1]); } c.stroke();
    const h = pts[N], jaw = (Math.sin(t * 2.5) * 0.5 + 0.5) * 0.5;
    c.save(); c.translate(h[0], h[1]); c.rotate(-0.3);
    c.beginPath(); c.moveTo(0, -S * 0.1); c.lineTo(S * 1.3, -S * 0.1 - jaw * S * 0.4); c.lineTo(S * 1.3, -S * 0.25 - jaw * S * 0.4); c.lineTo(0, -S * 0.32); fs(R.C.copper);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(S * 1.4, S * 0.02 + jaw * S * 0.4); c.quadraticCurveTo(S * 1.2, S * 0.32 + jaw * S * 0.4, S * 0.5, S * 0.32); c.lineTo(-S * 0.1, S * 0.28); fs(R.C.copper);
    c.beginPath(); for (let i = 0; i < 6; i++) { const x = S * (0.3 + i * 0.17); c.moveTo(x, S * 0.02 + jaw * S * 0.3 * (x / S)); c.lineTo(x + S * 0.05, S * 0.1 + jaw * S * 0.3 * (x / S)); c.lineTo(x + S * 0.1, S * 0.02 + jaw * S * 0.3 * (x / S)); } fs(R.paper);
    eye(S * 0.2, S * 0.38, S * 0.1, 1, 0, blink(t, b.p[2]));
    c.restore();
  }
  unlocal();
}

function pigeon(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * 1.1 * g, step = t * 1.8 + b.seed, dir = Math.sin(t * 0.13 + b.seed) > 0 ? 1 : -1, x0 = Math.sin(t * 0.13 + b.seed) * S * 0.4;
  c.save(); c.translate(x0, 0); c.scale(dir, 1);
  const bob = Math.max(0, Math.sin(step * 2)) * S * 0.25, lift = (i) => Math.max(0, Math.sin(step * 2 + i * PI)) * S * 0.12;
  c.lineWidth = (R.lw * 2) / R.ls; c.strokeStyle = '#d0607a';
  for (let i = 0; i < 2; i++) { const fx = (i - 0.5) * S * 0.25; c.beginPath(); c.moveTo(fx, S * 0.55); c.lineTo(fx + S * 0.05, lift(i)); c.moveTo(fx - S * 0.1, lift(i)); c.lineTo(fx + S * 0.2, lift(i)); c.stroke(); }
  c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.moveTo(-S * 1.1, S * 1.15); c.lineTo(-S * 0.5, S * 0.9); c.lineTo(-S * 0.6, S * 1.25); c.closePath(); fs(R.C.dark);
  c.beginPath(); c.ellipse(-S * 0.05, S * 1, S * 0.75, S * 0.5, -0.15, 0, TAU); fs(R.C.steel);
  c.beginPath(); c.moveTo(-S * 0.5, S * 1.2); c.quadraticCurveTo(-S * 0.1, S * 1.4, S * 0.35, S * 1.05); c.quadraticCurveTo(0, S * 0.95, -S * 0.5, S * 1.2); fs(R.paper);
  c.beginPath(); for (let i = 0; i < 2; i++) { c.moveTo(-S * 0.35 + i * S * 0.18, S * 1.02); c.lineTo(-S * 0.15 + i * S * 0.18, S * 0.98); } c.lineWidth = (R.lw * 2) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  const hx = S * 0.55 + bob, hy = S * 1.65;
  c.beginPath(); c.moveTo(S * 0.2, S * 1.2); c.quadraticCurveTo(S * 0.4, S * 1.6, hx, hy); c.lineTo(hx + S * 0.1, hy - S * 0.25); c.quadraticCurveTo(S * 0.6, S * 1.1, S * 0.45, S * 0.85); fs(R.C.teal);
  c.save(); c.clip(); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(S * 0.5, S * 1.2, S * 0.2, S * 0.3, 0, 0, TAU); c.fillStyle = '#8b4fe0'; c.fill(); c.restore();
  c.beginPath(); c.arc(hx, hy, S * 0.22, 0, TAU); fs(R.C.steel);
  c.beginPath(); c.moveTo(hx + S * 0.18, hy + S * 0.02); c.lineTo(hx + S * 0.42, hy - S * 0.06); c.lineTo(hx + S * 0.18, hy - S * 0.08); fs(R.C.dark);
  c.beginPath(); c.arc(hx + S * 0.08, hy + S * 0.06, S * 0.06, 0, TAU); fs(R.C.red); c.beginPath(); c.arc(hx + S * 0.08, hy + S * 0.06, S * 0.025, 0, TAU); c.fillStyle = R.ink; c.fill();
  c.restore();
  c.fillStyle = R.C.gold; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc((hash(b.seed, i) - 0.5) * S * 3, S * 0.05, S * 0.04, 0, TAU); c.fill(); }
  unlocal();
}

function rat(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b) * 1.5, ph = t * 0.35 + b.seed, x = Math.sin(ph) * S * 1.1, dir = Math.cos(ph) > 0 ? 1 : -1, trot = Math.sin(t * 9);
  c.save(); c.translate(x, 0); c.scale(dir * g, g);
  c.beginPath(); c.moveTo(S * 0.75, S * 0.08); c.lineTo(S * 2.0, S * 0.3 + trot * S * 0.03); c.lineTo(S * 1.9, S * 0.9); c.closePath(); fs(R.C.cab);
  c.beginPath(); c.moveTo(S * 1.85, S * 0.3); c.lineTo(S * 2.05, S * 0.32); c.lineTo(S * 1.96, S * 0.92); c.lineTo(S * 1.88, S * 0.9); fs(R.C.brown);
  for (const [px, py] of [[1.3, 0.35], [1.6, 0.55], [1.7, 0.3]]) { c.beginPath(); c.arc(S * px, S * py, S * 0.08, 0, TAU); fs(R.C.red); }
  c.beginPath(); c.moveTo(-S * 0.7, S * 0.3); c.bezierCurveTo(-S * 1.4, S * 0.1, -S * 1.6, S * (0.6 + Math.sin(t * 3) * 0.2), -S * 2.1, S * (0.4 + Math.sin(t * 3 + 1) * 0.3)); c.lineWidth = (R.lw * 1.6) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); for (let i = 0; i < 4; i++) { const lx = (i < 2 ? -0.4 : 0.3) * S + (i & 1) * S * 0.15, sw = Math.sin(t * 9 + i * 1.6) * S * 0.12; c.moveTo(lx, S * 0.25); c.lineTo(lx + sw, 0); } c.stroke();
  c.beginPath(); c.ellipse(-S * 0.05, S * 0.42, S * 0.72, S * 0.34, 0.05, 0, TAU); fs(R.C.steel);
  c.save(); c.clip(); c.beginPath(); c.rect(-S, S * 0.1, S * 2, S * 0.22); tone(2); c.restore();
  c.beginPath(); c.moveTo(S * 0.45, S * 0.6); c.quadraticCurveTo(S * 0.85, S * 0.6, S * 0.98, S * 0.3); c.lineTo(S * 0.55, S * 0.25); fs(R.C.steel);
  c.beginPath(); c.arc(S * 0.42, S * 0.75, S * 0.14, 0, TAU); fs('#e7a0a8');
  eye(S * 0.7, S * 0.55, S * 0.05, 1, 0, blink(t, b.p[3]));
  c.beginPath(); c.moveTo(S * 0.95, S * 0.32); c.lineTo(S * 1.2, S * 0.38); c.moveTo(S * 0.95, S * 0.32); c.lineTo(S * 1.18, S * 0.24); c.stroke();
  c.restore(); unlocal();
}

function lady(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.7, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b) * 0.95, H = S * 4.2 * g, cu = R.C.copper, arm = smooth(0.5, 1, w);
  c.beginPath(); c.moveTo(-S * 0.75, 0); c.quadraticCurveTo(-S * 0.9, H * 0.45, -S * 0.42, H * 0.8); c.lineTo(S * 0.42, H * 0.8); c.quadraticCurveTo(S * 0.85, H * 0.45, S * 0.72, 0); c.closePath(); fs(cu);
  c.beginPath(); for (let i = 0; i < 6; i++) { const x = -S * 0.6 + i * S * 0.24; c.moveTo(x, S * 0.05); c.quadraticCurveTo(x + S * 0.08 * Math.sin(t * 0.5 + i), H * 0.4, x * 0.6, H * 0.76); } c.stroke();
  c.beginPath(); c.moveTo(-S * 0.4, H * 0.72); c.quadraticCurveTo(0, H * 0.6, S * 0.4, H * 0.78); c.stroke();
  c.beginPath(); c.moveTo(-S * 0.62, H * 0.42); c.lineTo(-S * 0.28, H * 0.42); c.lineTo(-S * 0.24, H * 0.62); c.lineTo(-S * 0.62, H * 0.6); c.closePath(); fs(cu);
  const sx = S * 0.36, sy = H * 0.78, an = lerp(-0.4, 1.35, arm), L = H * 0.4, ex = sx + Math.cos(an) * L, ey = sy + Math.sin(an) * L;
  tube([[sx, sy], [sx + Math.cos(an) * L * 0.5, sy + Math.sin(an) * L * 0.5], [ex, ey]], () => S * 0.13, cu);
  c.beginPath(); c.moveTo(ex - S * 0.12, ey); c.lineTo(ex - S * 0.18, ey + S * 0.4); c.lineTo(ex + S * 0.18, ey + S * 0.4); c.lineTo(ex + S * 0.12, ey); c.closePath(); fs(R.C.gold);
  const fl = Math.sin(t * 7) * S * 0.08, fh = S * 0.7 * (0.5 + 0.5 * arm);
  c.beginPath(); c.moveTo(ex - S * 0.2, ey + S * 0.4); c.quadraticCurveTo(ex - S * 0.3 + fl, ey + S * 0.4 + fh * 0.6, ex + fl, ey + S * 0.4 + fh); c.quadraticCurveTo(ex + S * 0.3, ey + S * 0.4 + fh * 0.5, ex + S * 0.2, ey + S * 0.4); fs(R.C.gold);
  if (arm > 0.8) { c.lineWidth = (R.lw * 0.7) / R.ls; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 0.3, r0 = S * 0.6, r1 = S * (0.9 + 0.2 * Math.sin(t * 3 + i)); c.moveTo(ex + Math.cos(a) * r0, ey + S * 0.7 + Math.sin(a) * r0); c.lineTo(ex + Math.cos(a) * r1, ey + S * 0.7 + Math.sin(a) * r1); } c.stroke(); c.lineWidth = R.lw / R.ls; }
  const hy = H * 0.9; c.beginPath(); c.arc(0, hy, S * 0.24, 0, TAU); fs(cu);
  c.beginPath(); for (let i = 0; i < 7; i++) { const a = PI * (0.12 + (0.76 * i) / 6); c.moveTo(Math.cos(a) * S * 0.24, hy + S * 0.1 + Math.sin(a) * S * 0.2); c.lineTo(Math.cos(a) * S * 0.62, hy + S * 0.1 + Math.sin(a) * S * 0.55); } c.lineWidth = (R.lw * 2) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.moveTo(-S * 0.1, hy - S * 0.02); c.lineTo(-S * 0.03, hy - S * 0.02); c.moveTo(S * 0.03, hy - S * 0.02); c.lineTo(S * 0.1, hy - S * 0.02); c.stroke();
  unlocal();
}

function eagles(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.5, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), ky = Math.max(0.25, R.ky), n = 4;
  for (let i = 0; i < n; i++) {
    const a = t * 0.5 + (i / n) * TAU, rr = S * 1.7 * g, x = Math.cos(a) * rr, y = S * (1.6 + 0.5 * Math.sin(t * 0.8 + i)) * g + Math.sin(a) * rr * ky, d = -Math.sin(a) > 0 ? 1 : -1, fl = Math.sin(t * 4 + i * 1.7), s = S * 0.9 * g;
    c.save(); c.translate(x, y); c.scale(d, 1);
    // deco eagle in profile: fanned, stepped feathers, a lozenge body, a hooked gold beak
    const wing = (ph, col) => {
      const base = 0.75 + (fl + ph) * 0.45;
      for (let j = 3; j >= 0; j--) {
        const an = base - j * 0.3, L = s * (1.25 - j * 0.17), tx = -Math.cos(an) * L, ty = Math.sin(an) * L, mx = tx * 0.5, my = ty * 0.5, px = -Math.sin(an) * s * 0.24, py = -Math.cos(an) * s * 0.24;
        c.beginPath(); c.moveTo(0, s * 0.04); c.quadraticCurveTo(mx + px, my + py, tx, ty); c.quadraticCurveTo(mx - px, my - py, 0, -s * 0.04); fs(j & 1 ? col : R.C.steel);
      }
    };
    wing(0.5, R.C.gold);
    c.beginPath(); c.moveTo(-s * 0.55, -s * 0.02); c.lineTo(-s * 0.95, s * 0.12); c.lineTo(-s * 0.9, -s * 0.1); c.lineTo(-s * 0.95, -s * 0.22); c.closePath(); fs(R.C.steel);
    c.beginPath(); c.moveTo(-s * 0.6, 0); c.quadraticCurveTo(0, s * 0.2, s * 0.45, s * 0.08); c.quadraticCurveTo(0, -s * 0.18, -s * 0.6, 0); fs(R.C.steel);
    wing(0, R.C.gold);
    c.beginPath(); c.arc(s * 0.5, s * 0.1, s * 0.13, 0, TAU); fs(R.C.steel);
    c.beginPath(); c.moveTo(s * 0.6, s * 0.14); c.quadraticCurveTo(s * 0.82, s * 0.13, s * 0.78, s * 0.0); c.lineTo(s * 0.6, s * 0.04); c.closePath(); fs(R.C.gold);
    c.beginPath(); c.arc(s * 0.54, s * 0.13, s * 0.025, 0, TAU); c.fillStyle = R.ink; c.fill();
    c.restore();
  }
  unlocal();
}

const subway = over((b, z, w, t) => {
  const c = R.ctx, g = smooth(0, 0.85, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), N = 7, cl = S * 0.62, path = (u) => { const s = u * 7 * g; return [Math.sin(s * 0.7 + t * 0.7) * S * 1.6 * Math.min(1, s), s * S * 1.2 - S * 0.2]; };
  for (let k = N - 1; k >= 0; k--) {
    const u0 = Math.max(0, (k + 0.05) / N), u1 = (k + 0.95) / N; if (u1 * g < 0.02) continue;
    const a = path(u0), e = path(u1), ang = Math.atan2(e[1] - a[1], e[0] - a[0]), len = Math.hypot(e[0] - a[0], e[1] - a[1]); if (len < 0.05) continue;
    c.save(); c.translate(a[0], a[1]); c.rotate(ang);
    c.beginPath(); c.rect(0, -cl * 0.35, len, cl * 0.7); fs(R.C.steel);
    const S2 = R.C.spray, c1 = S2[(b.seed + k) % S2.length], c2 = S2[(b.seed + k * 3 + 2) % S2.length];
    c.beginPath(); c.moveTo(len * 0.05, -cl * 0.3); c.bezierCurveTo(len * 0.3, cl * 0.1, len * 0.5, -cl * 0.4, len * 0.95, -cl * 0.1); c.lineTo(len * 0.95, -cl * 0.3); c.closePath(); c.fillStyle = c1; c.fill();
    c.beginPath(); c.ellipse(len * 0.5, -cl * 0.05, len * 0.22, cl * 0.16, 0.2, 0, TAU); c.fillStyle = c2; c.fill(); c.stroke();
    c.fillStyle = R.S.night ? R.lit : R.ink; for (let j = 0; j < 4; j++) c.fillRect(len * (0.12 + j * 0.22), cl * 0.08, len * 0.12, cl * 0.16);
    if (k === N - 1) { c.beginPath(); c.arc(len, 0, cl * 0.35, -PI / 2, PI / 2); fs(R.C.steel); c.beginPath(); c.arc(len * 1.02, cl * 0.05, cl * 0.1, 0, TAU); c.fillStyle = R.C.gold; c.fill(); c.beginPath(); c.arc(len * 0.95, -cl * 0.15, cl * 0.13, 0, TAU); fs(R.C.red); }
    c.restore();
  }
  unlocal();
});

function steamGhost(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), H = S * 1.6 * g;
  for (let i = 0; i < 4; i++) { const f0 = i / 4, f1 = (i + 1) / 4; c.beginPath(); c.moveTo(-S * 0.4 + S * 0.15 * f0, H * f0); c.lineTo(-S * 0.4 + S * 0.15 * f1, H * f1); c.lineTo(S * 0.4 - S * 0.15 * f1, H * f1); c.lineTo(S * 0.4 - S * 0.15 * f0, H * f0); c.closePath(); fs(i & 1 ? R.C.cream : '#f07a22'); }
  const pl = smooth(0.3, 1, w), col = R.S.night ? '#6a7290' : R.C.cream;
  for (let j = 6; j >= 0; j--) { const age = fract(t * 0.12 + j / 7); c.globalAlpha = (1 - age) * 0.9; puff(Math.sin(age * 4 + j) * S * 0.4 * age, H + age * S * 3.5 * pl, S * (0.3 + age * 1.1) * pl, b.seed + j, 6); fs(col); }
  c.globalAlpha = 1;
  if (pl > 0.5) {
    const hy = H + S * 2.6 * pl, sw = Math.sin(t * 0.8) * S * 0.3;
    c.beginPath(); c.moveTo(sw - S * 0.9, hy - S * 0.6); c.quadraticCurveTo(sw - S, hy + S * 1.2, sw, hy + S * 1.3); c.quadraticCurveTo(sw + S, hy + S * 1.2, sw + S * 0.9, hy - S * 0.6); c.quadraticCurveTo(sw + S * 0.3, hy - S * 0.2, sw, hy - S * 1.1); c.quadraticCurveTo(sw - S * 0.3, hy - S * 0.2, sw - S * 0.9, hy - S * 0.6); c.globalAlpha = 0.85; fs(col); c.globalAlpha = 1;
    const bl = blink(t, b.p[0]); eye(sw - S * 0.3, hy + S * 0.6, S * 0.16, Math.sin(t * 0.4), 0, bl); eye(sw + S * 0.3, hy + S * 0.6, S * 0.16, Math.sin(t * 0.4), 0, bl);
    c.beginPath(); c.ellipse(sw, hy + S * 0.15, S * 0.15, S * 0.22 * (0.6 + 0.4 * Math.sin(t * 2)), 0, 0, TAU); c.fillStyle = R.ink; c.fill();
  }
  unlocal();
}

// ================================ FAIR =========================================
function globe(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b), r = S * 1.15 * g, cy = r + S * 0.9, rot = t * 0.15;
  c.beginPath(); c.moveTo(-S * 0.3, 0); c.lineTo(0, cy - r); c.lineTo(S * 0.3, 0); c.closePath(); fs(R.C.steel);
  c.save(); c.translate(0, cy); c.rotate(0.4);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.globalAlpha = 0.35; c.fillStyle = R.wash; c.fill(); c.globalAlpha = 1;
  c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI + rot, sx = Math.cos(a); c.moveTo(0, r); c.ellipse(0, 0, Math.abs(sx) * r + 0.001, r, 0, PI / 2, -PI / 2, sx > 0); }
  for (let j = -3; j <= 3; j++) { const y = (j / 4) * r, ww = Math.sqrt(r * r - y * y); c.moveTo(-ww, y); c.lineTo(ww, y); }
  c.stroke(); c.lineWidth = R.lw / R.ls; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  for (let i = 0; i < 6; i++) { const a = rot * 2.2 + i * 1.1, x = Math.sin(a) * r * 0.72; if (Math.cos(a) < 0) continue; puff(x, (hash(i, 3) - 0.5) * r * 1.1, r * (0.15 + 0.12 * hash(i, 5)), i + 3, 5, 1.2); fs(R.C.copper); }
  for (let i = 0; i < 3; i++) { c.save(); c.rotate(-0.6 + i * 0.6); const rr = r * (1.25 + i * 0.1); c.beginPath(); c.ellipse(0, 0, rr, rr * 0.2, 0, 0, TAU); c.stroke(); const a = t * (0.6 + i * 0.25) + i * 2; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.2, r * 0.07, 0, TAU); fs(R.C.gold); c.restore(); }
  c.restore(); unlocal();
}

function needle(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.8, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), H = S * 5 * g, r = S * 0.9 * g, sx = S * 0.8;
  c.beginPath(); c.moveTo(-S * 0.9, 0); c.lineTo(-S * 0.6, H); c.lineTo(-S * 0.3, 0); c.closePath(); fs(R.S.night ? R.C.stone : '#fbf7ec'); c.beginPath(); c.moveTo(-S * 0.6, H); c.lineTo(-S * 0.6, 0); c.stroke();
  c.beginPath(); c.moveTo(-S * 0.75, 0); c.lineTo(-S * 0.6, H); c.lineTo(-S * 0.6, 0); c.closePath(); tone(2);
  c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(sx + i * r * 0.2, 0); c.lineTo(sx + i * r * 0.1, r * 0.5); } c.stroke();
  c.beginPath(); c.arc(sx, r * 1.3, r, 0, TAU); fs(R.S.night ? R.C.stone : '#fbf7ec'); c.save(); c.clip(); c.beginPath(); c.arc(sx + r * 0.4, r, r, 0, TAU); tone(7); c.restore();
  c.lineWidth = (R.lw * 1.3) / R.ls; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * PI * 1.4 - 0.6; const x = sx + Math.cos(a) * r * 1.2, y = r * 1.3 + Math.sin(a) * r * 0.3 - u * r * 1.2; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.lineWidth = R.lw / R.ls;
  for (let i = 0; i < 5; i++) { const f = fract(t * 0.06 + i / 5), a = f * PI * 1.4 - 0.6; c.beginPath(); c.arc(sx + Math.cos(a) * r * 1.2, r * 1.3 + Math.sin(a) * r * 0.3 - f * r * 1.2 + S * 0.08, S * 0.05, 0, TAU); c.fillStyle = R.ink; c.fill(); }
  unlocal();
}

const blimp = over((b, z, w, t) => {
  const c = R.ctx, g = smooth(0, 0.35, w), dock = smooth(0.3, 0.85, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), H = S * 2.4 * g;
  c.beginPath(); c.rect(-S * 0.12, 0, S * 0.24, H); fs(R.C.steel); c.beginPath(); for (let y = S * 0.4; y < H; y += S * 0.4) { c.moveTo(-S * 0.12, y); c.lineTo(S * 0.12, y); } c.stroke();
  c.beginPath(); c.arc(0, H + S * 0.12, S * 0.18, 0, TAU); fs(R.C.gold);
  const L = S * 3.4, bob = Math.sin(t * 0.7) * S * 0.12, x = lerp(S * 9, L * 0.5 + S * 0.15, ease(dock)), y = H + S * 0.12 + bob * dock + (1 - dock) * S * 2;
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.5) * 0.03);
  c.beginPath(); c.moveTo(-L * 0.5, 0); c.bezierCurveTo(-L * 0.45, -L * 0.15, L * 0.35, -L * 0.15, L * 0.5, 0); c.bezierCurveTo(L * 0.35, L * 0.15, -L * 0.45, L * 0.15, -L * 0.5, 0); fs(R.C.steel);
  c.save(); c.clip(); c.lineWidth = (R.lw * 0.5) / R.ls; c.beginPath(); for (let i = 1; i < 10; i++) { const xx = -L * 0.5 + (i * L) / 10; c.moveTo(xx, -L); c.lineTo(xx, L); } c.stroke(); c.beginPath(); c.rect(-L, -L * 0.2, 2 * L, L * 0.16); tone(2); c.restore();
  c.beginPath(); c.moveTo(L * 0.42, 0.02 * L); c.lineTo(L * 0.58, L * 0.14); c.lineTo(L * 0.52, 0); c.lineTo(L * 0.58, -L * 0.14); c.lineTo(L * 0.42, -0.02 * L); fs(R.C.red);
  c.beginPath(); c.rect(-L * 0.08, -L * 0.15, L * 0.16, L * 0.05); fs(R.C.cream);
  c.restore();
  if (dock > 0.98) { c.beginPath(); c.moveTo(0, H); c.lineTo(x - L * 0.3, y - S * 0.3); c.moveTo(0, H); c.lineTo(x - L * 0.1, y - S * 0.35); c.stroke(); }
});

function rocket(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.5, w), lift = smooth(0.6, 1, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), H = S * 3 * g, y0 = lift * S * 1.6 + Math.sin(t * 6) * S * 0.04 * lift;
  if (lift > 0) { for (let i = 0; i < 5; i++) { const f = fract(t * 0.6 + i / 5); c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(0, y0 - f * S * 1.6, S * (0.3 + f * 0.8), S * (0.1 + f * 0.25), 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; const fl = S * (0.8 + 0.25 * Math.sin(t * 20)); c.beginPath(); c.moveTo(-S * 0.25, y0); c.quadraticCurveTo(0, y0 - fl * 1.6, S * 0.25, y0); fs(R.C.gold); c.beginPath(); c.moveTo(-S * 0.12, y0); c.quadraticCurveTo(0, y0 - fl, S * 0.12, y0); fs(R.C.red); }
  c.beginPath(); c.moveTo(-S * 0.42, y0 + S * 0.1); c.bezierCurveTo(-S * 0.5, y0 + H * 0.55, -S * 0.2, y0 + H * 0.9, 0, y0 + H); c.bezierCurveTo(S * 0.2, y0 + H * 0.9, S * 0.5, y0 + H * 0.55, S * 0.42, y0 + S * 0.1); c.closePath(); fs(R.C.steel);
  c.save(); c.clip(); c.beginPath(); c.rect(S * 0.1, y0, S, H); tone(2); c.restore();
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * S * 0.4, y0 + H * 0.35); c.quadraticCurveTo(sg * S * 0.95, y0 + H * 0.15, sg * S * 0.85, y0 - S * 0.1); c.lineTo(sg * S * 0.4, y0 + S * 0.15); fs(R.C.red); }
  c.beginPath(); c.moveTo(-S * 0.06, y0 + H * 0.3); c.lineTo(-S * 0.06, y0); c.lineTo(S * 0.06, y0); c.lineTo(S * 0.06, y0 + H * 0.3); fs(R.C.red);
  for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(0, y0 + H * (0.5 + i * 0.17), S * 0.13, 0, TAU); fs(R.C.gold); c.beginPath(); c.arc(0, y0 + H * (0.5 + i * 0.17), S * 0.08, 0, TAU); c.fillStyle = R.S.night ? R.lit : R.C.glass; c.fill(); }
  if (lift <= 0) { c.beginPath(); c.moveTo(-S, 0); c.lineTo(-S * 0.6, H * 0.6); c.moveTo(S, 0); c.lineTo(S * 0.6, H * 0.6); c.stroke(); }
  unlocal();
}

const lights = over((b, z, w, t) => {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), on = smooth(0.35, 0.6, w);
  c.save(); if (R.S.night) c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * S * 0.9, a = PI / 2 + Math.sin(t * 0.4 + i * 2.1) * 0.55, L = S * 14 * on, wd = 0.05;
    if (on > 0) { const gr = c.createLinearGradient(x, S * 0.5, x + Math.cos(a) * L, S * 0.5 + Math.sin(a) * L); gr.addColorStop(0, R.S.night ? 'rgba(255,225,150,.35)' : 'rgba(208,164,69,.35)'); gr.addColorStop(1, 'rgba(208,164,69,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x, S * 0.5); c.lineTo(x + Math.cos(a - wd) * L, S * 0.5 + Math.sin(a - wd) * L); c.lineTo(x + Math.cos(a + wd) * L, S * 0.5 + Math.sin(a + wd) * L); c.closePath(); c.fill(); }
  }
  c.restore();
  for (let i = 0; i < 3; i++) { const x = (i - 1) * S * 0.9, a = PI / 2 + Math.sin(t * 0.4 + i * 2.1) * 0.55; c.beginPath(); c.moveTo(x - S * 0.2, 0); c.lineTo(x, S * 0.4 * g); c.lineTo(x + S * 0.2, 0); c.stroke(); c.save(); c.translate(x, S * 0.5 * g); c.rotate(a - PI / 2); c.beginPath(); c.rect(-S * 0.2, -S * 0.25, S * 0.4, S * 0.5); fs(R.C.steel); c.beginPath(); c.ellipse(0, S * 0.25, S * 0.2, S * 0.06, 0, 0, TAU); fs(R.C.gold); c.restore(); }
});

function automaton(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * 0.9 * g, st = Math.sin(t * 1.2 + b.seed);
  c.beginPath(); c.rect(-S * 0.42, 0, S * 0.3, S * 1.1); c.rect(S * 0.12, 0, S * 0.3, S * 1.1); fs(R.C.steel);
  c.beginPath(); c.rect(-S * 0.6, S * 1.1, S * 1.2, S * 1.4); fs(R.C.gold);
  c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-S * 0.5, S * (1.25 + i * 0.12)); c.lineTo(-S * 0.1, S * (1.25 + i * 0.12)); } c.stroke();
  for (let i = 0; i < 2; i++) { const cx = S * (0.2 + i * 0.22), cy = S * 1.5; c.beginPath(); c.arc(cx, cy, S * 0.09, 0, TAU); fs(R.paper); const a = t * (2 + i) + i; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * S * 0.07, cy + Math.sin(a) * S * 0.07); c.stroke(); }
  tube([[-S * 0.6, S * 2.3], [-S * 0.85, S * 1.8], [-S * 0.7, S * 1.3]], () => S * 0.1, R.C.steel);
  const wa = 0.8 + st * 0.6, ex = S * 0.6 + Math.cos(wa) * S * 0.5, ey = S * 2.3 + Math.sin(wa) * S * 0.5;
  tube([[S * 0.6, S * 2.3], [ex, ey], [ex + Math.cos(wa + 0.8) * S * 0.45, ey + Math.sin(wa + 0.8) * S * 0.45]], () => S * 0.1, R.C.steel);
  c.beginPath(); c.rect(-S * 0.36, S * 2.5, S * 0.72, S * 0.62); fs(R.C.steel);
  eye(-S * 0.15, S * 2.85, S * 0.09, Math.sin(t * 0.7), 0, blink(t, b.p[0])); eye(S * 0.15, S * 2.85, S * 0.09, Math.sin(t * 0.7), 0, blink(t, b.p[0]));
  c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(-S * 0.18 + i * S * 0.09, S * 2.6); c.lineTo(-S * 0.18 + i * S * 0.09, S * 2.68); } c.stroke();
  c.beginPath(); c.moveTo(0, S * 3.12); c.lineTo(0, S * 3.5); c.stroke(); c.beginPath(); c.arc(0, S * 3.55, S * 0.08, 0, TAU); fs(R.C.red);
  if (fract(t * 0.9) < 0.3) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t; c.beginPath(); c.moveTo(Math.cos(a) * S * 0.12, S * 3.55 + Math.sin(a) * S * 0.12); c.lineTo(Math.cos(a) * S * 0.3, S * 3.55 + Math.sin(a) * S * 0.3); c.stroke(); }
  unlocal();
}

// ================================ STREET =======================================
function graffiti(b, z, w, t) {
  const ws = walls(b); if (!ws.length || z < 3) return;
  let best = null, bw = 0;
  for (const f of ws) { const a = proj(f[0], f[1], 0), q = proj(f[2], f[3], 0), sw = Math.abs(q[0] - a[0]); if (sw > bw) { bw = sw; best = f; } }
  const [xa, ya, xb, yb] = best, L = Math.hypot(xb - xa, yb - ya), sz = Math.min(z * 0.42, L * 0.42), zb = z * 0.28, rev = smooth(0, 0.85, w);
  setFace(xa, ya, xb, yb, 0, z); piece(0, b.seed, zb, sz, rev);
  for (const f of ws) { setFace(...f, 0, z); if (rev > 0.5) tag(0, b.seed + 5, z * 0.75, sz * 0.4, 0.25); if (rev > 0.8) tag(0, b.seed + 9, z * 0.12, sz * 0.35, 0.75); }
  if (rev < 1 && rev > 0) {
    const u = 0.08 + 0.84 * rev, zz = zb + sz * (0.3 + 0.3 * Math.sin(t * 9)), p = proj(xa + (xb - xa) * u, ya + (yb - ya) * u, zz), s = p[2], c = R.ctx, col = R.C.spray[b.seed % R.C.spray.length];
    c.fillStyle = col; for (let i = 0; i < 18; i++) { const a = hash(b.seed, i, (t * 20) | 0) * TAU, r = hash(i, (t * 20) | 0) * 1.4 * s; c.fillRect(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, Math.max(1, 0.2 * s), Math.max(1, 0.2 * s)); }
    c.beginPath(); c.rect(p[0] + 1.6 * s, p[1] - 0.8 * s, 1.1 * s, 2.6 * s); fs(R.C.steel); c.beginPath(); c.rect(p[0] + 1.6 * s, p[1] - 0.8 * s, 1.1 * s, 0.9 * s); fs(col);
  }
}

function boombox(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.3); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * g, beat = Math.pow(Math.max(0, Math.sin(t * 7.3)), 6), W2 = S * 1.6, H = S * 1.1;
  c.beginPath(); c.moveTo(-W2 * 0.6, H * 1.02); c.lineTo(-W2 * 0.5, H * 1.35); c.lineTo(W2 * 0.5, H * 1.35); c.lineTo(W2 * 0.6, H * 1.02); c.lineWidth = (R.lw * 2.2) / R.ls; c.stroke(); c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.rect(-W2, 0, W2 * 2, H); fs(R.C.dark);
  c.beginPath(); c.rect(-W2 * 0.95, H * 0.05, W2 * 1.9, H * 0.9); c.strokeStyle = R.C.gold; c.stroke(); c.strokeStyle = R.ink;
  for (const sg of [-1, 1]) {
    const x = sg * W2 * 0.6, r = H * 0.36 * (1 + beat * 0.12);
    c.beginPath(); c.arc(x, H * 0.47, H * 0.42, 0, TAU); fs(R.C.steel); c.beginPath(); c.arc(x, H * 0.47, r, 0, TAU); fs(R.C.dark); c.beginPath(); c.arc(x, H * 0.47, r * 0.35, 0, TAU); fs(R.C.gold);
  }
  c.beginPath(); c.rect(-W2 * 0.22, H * 0.3, W2 * 0.44, H * 0.4); fs(R.C.cream);
  for (const sg of [-1, 1]) { const x = sg * W2 * 0.1, a = t * 3; c.beginPath(); c.arc(x, H * 0.5, H * 0.08, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 3; i++) { const aa = a + (i / 3) * TAU; c.moveTo(x, H * 0.5); c.lineTo(x + Math.cos(aa) * H * 0.08, H * 0.5 + Math.sin(aa) * H * 0.08); } c.stroke(); }
  c.fillStyle = R.C.spray[b.seed % 7]; for (let i = 0; i < 6; i++) c.fillRect(-W2 * 0.2 + i * W2 * 0.07, H * 0.8, W2 * 0.04, H * 0.1 * (0.3 + 0.7 * Math.abs(Math.sin(t * 5 + i))));
  c.lineWidth = (R.lw * 1.2) / R.ls;
  for (let i = 0; i < 4; i++) { const f = fract(t * 0.5 + i / 4), r = W2 * (1.1 + f * 1.6); c.globalAlpha = 1 - f; for (const sg of [-1, 1]) { c.beginPath(); c.arc(0, H * 0.5, r, sg > 0 ? -0.5 : PI - 0.5, sg > 0 ? 0.5 : PI + 0.5); c.stroke(); } }
  c.globalAlpha = 1; c.lineWidth = R.lw / R.ls;
  for (let i = 0; i < 5; i++) { const f = fract(t * 0.18 + i / 5), x = (hash(b.seed, i) - 0.5) * W2 * 3 + Math.sin(t + i) * S * 0.3; c.globalAlpha = 1 - f; note(x, H * 1.4 + f * S * 3, S * 0.18, R.C.spray[(b.seed + i) % 7]); }
  c.globalAlpha = 1; unlocal();
}

function bboy(b, z, w, t) {
  const c = R.ctx, g = smooth(0, 0.5, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b) * 0.95, ky = Math.max(0.25, R.ky), sp = smooth(0.4, 1, w), a = t * 4 * sp;
  c.beginPath(); c.moveTo(-S * 1.2, -S * 0.3 * ky); c.lineTo(S * 1.1, -S * 0.4 * ky); c.lineTo(S * 1.2, S * 0.4 * ky); c.lineTo(-S * 1.1, S * 0.45 * ky); c.closePath(); fs(R.C.brown);
  c.lineWidth = (R.lw * 0.7) / R.ls; c.beginPath(); for (let i = 0; i < 3; i++) { const r = S * (0.9 + i * 0.25); c.ellipse(0, S * 1.4 * g, r, r * ky, 0, PI * 0.1 + a, PI * 0.6 + a); } c.stroke(); c.lineWidth = R.lw / R.ls;
  const hy = S * 0.3, L1 = S * 1.2 * g, la = (i) => a + i * PI, limbs = [];
  for (let i = 0; i < 2; i++) { const an = la(i), x = Math.cos(an) * L1, y = hy + S * 1.3 * g + Math.sin(an) * L1 * ky; limbs.push([x, y, Math.sin(an)]); }
  limbs.sort((p, q) => q[2] - p[2]);
  c.beginPath(); c.arc(0, hy, S * 0.25, 0, TAU); fs(R.C.dark);
  c.beginPath(); c.arc(0, hy - S * 0.05, S * 0.26, PI * 1.1, PI * 1.9, true); c.lineTo(S * 0.4, hy - S * 0.1); fs(R.C.red);
  tube([[0, hy + S * 0.2], [0, hy + S * 1.3 * g]], () => S * 0.24, R.C.spray[b.seed % 7]);
  for (const [x, y] of limbs) { tube([[0, hy + S * 1.25 * g], [x * 0.5, (y + hy + S * 1.3 * g) / 2 + S * 0.1], [x, y]], () => S * 0.12, R.C.teal); c.beginPath(); c.ellipse(x, y, S * 0.18, S * 0.1, 0, 0, TAU); fs(R.paper); }
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0, hy + S * 0.4); c.lineTo(sg * S * 0.45, hy); c.lineTo(sg * S * 0.5, -S * 0.05); c.stroke(); }
  unlocal();
}

function sax(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * g, sw = Math.sin(t * 1.4) * 0.08;
  c.save(); c.rotate(sw);
  const P = [[-S * 0.3, S * 3.1], [-S * 0.25, S * 2.4], [-S * 0.1, S * 1.3], [S * 0.05, S * 0.55], [S * 0.4, S * 0.3], [S * 0.75, S * 0.55], [S * 0.85, S * 1.05]];
  tube(P, (u) => S * (0.12 + 0.2 * u * u), R.C.gold);
  c.beginPath(); c.ellipse(S * 0.85, S * 1.1, S * 0.36, S * 0.12, 0.1, 0, TAU); fs(R.C.dark);
  c.beginPath(); for (let i = 0; i < 6; i++) { const p = P[1 + ((i / 2) | 0)], q = [lerp(P[1][0], P[3][0], i / 6), lerp(P[1][1], P[3][1], i / 6)]; c.moveTo(q[0] + S * 0.22, q[1]); c.arc(q[0] + S * 0.16, q[1], S * 0.06, 0, TAU); void p; } fs(R.C.steel);
  c.beginPath(); c.moveTo(-S * 0.3, S * 3.1); c.quadraticCurveTo(-S * 0.6, S * 3.3, -S * 0.75, S * 3.15); c.stroke();
  c.restore();
  for (let i = 0; i < 7; i++) { const f = fract(t * 0.15 + i / 7), x = S * 0.85 + Math.sin(f * 6 + i) * S * 0.8 + f * S * 1.4, y = S * 1.3 + f * S * 3.4; c.globalAlpha = Math.min(1, (1 - f) * 2); note(x, y, S * 0.2 * (0.7 + f), i % 2 ? R.C.gold : R.ink); }
  c.globalAlpha = 1; unlocal();
}

const parade = over((b, z, w, t) => {
  const c = R.ctx, g = back(smooth(0, 0.7, w), 1.1); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * 1.2, hy = S * 3.4 * g + Math.sin(t * 0.8) * S * 0.15, sw = Math.sin(t * 0.5) * S * 0.3, r = S * g;
  c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath(); for (let i = 0; i < 5; i++) { const x = (i - 2) * S * 0.6; c.moveTo(x, 0); c.quadraticCurveTo(x * 0.5 + sw * 0.3, hy * 0.4, sw + (i - 2) * r * 0.3, hy - r * 0.8); } c.stroke(); c.lineWidth = R.lw / R.ls;
  for (let i = 0; i < 5; i++) { const x = (i - 2) * S * 0.6; c.beginPath(); c.arc(x, S * 0.25, S * 0.08, 0, TAU); fs(R.C.red); c.beginPath(); c.moveTo(x, S * 0.17); c.lineTo(x, 0); c.stroke(); }
  c.save(); c.translate(sw, hy); c.rotate(Math.sin(t * 0.6) * 0.08);
  const body = R.C.spray[(b.seed >> 2) % 7], acc = R.C.cream;
  c.beginPath(); c.ellipse(0, -r * 0.3, r * 0.95, r * 0.85, 0, 0, TAU); fs(body);
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * r * 0.95, -r * 0.1, r * 0.3, r * 0.5, sg * 0.6, 0, TAU); fs(body); c.beginPath(); c.ellipse(sg * r * 0.45, -r * 1.05, r * 0.28, r * 0.24, 0, 0, TAU); fs(body); }
  c.beginPath(); c.ellipse(0, r * 0.85, r * 0.7, r * 0.6, 0, 0, TAU); fs(body);
  for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * r * 0.5, r * 1.3, r * 0.22, 0, TAU); fs(body); c.beginPath(); c.arc(sg * r * 0.5, r * 1.3, r * 0.11, 0, TAU); fs(acc); }
  c.beginPath(); c.ellipse(0, r * 0.65, r * 0.32, r * 0.22, 0, 0, TAU); fs(acc); c.beginPath(); c.arc(0, r * 0.75, r * 0.07, 0, TAU); c.fillStyle = R.ink; c.fill();
  const bl = blink(t, b.p[1]); eye(-r * 0.25, r * 0.95, r * 0.1, Math.sin(t * 0.3), 0, bl); eye(r * 0.25, r * 0.95, r * 0.1, Math.sin(t * 0.3), 0, bl);
  c.beginPath(); c.rect(-r * 0.35, r * 1.35, r * 0.7, r * 0.6); c.ellipse(0, r * 1.35, r * 0.6, r * 0.12, 0, 0, TAU); fs(R.C.dark); c.beginPath(); c.rect(-r * 0.35, r * 1.4, r * 0.7, r * 0.12); fs(R.C.red);
  c.lineWidth = (R.lw * 0.5) / R.ls; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.9); c.quadraticCurveTo(0, -r * 1.2, r * 0.6, -r * 0.9); c.moveTo(-r * 0.9, -r * 0.2); c.quadraticCurveTo(0, -r * 0.5, r * 0.9, -r * 0.2); c.stroke();
  c.restore(); unlocal();
});

const ticker = over((b, z, w, t) => {
  const c = R.ctx, g = smooth(0, 0.4, w); if (g < 0.02) return;
  local(b.mx, b.my, z); const S = SZ(b), n = 60, top = S * 6, S2 = R.C.spray;
  for (let i = 0; i < n; i++) {
    const f = fract(t * 0.06 * (0.7 + hash(b.seed, i)) + hash(b.seed, i, 2)), x = (hash(b.seed, i, 3) - 0.5) * S * 4 + Math.sin(t * 1.7 + i) * S * 0.4, y = top * (1 - f) * g + S * 0.2, a = t * 3 + i;
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, Math.abs(Math.cos(t * 4 + i)) + 0.15);
    c.fillStyle = i % 3 ? R.C.cream : S2[i % S2.length]; c.fillRect(-S * 0.12, -S * 0.04, S * 0.24, S * 0.08); c.restore();
  }
  c.lineWidth = (R.lw * 0.9) / R.ls;
  for (let k = 0; k < 4; k++) { const sx = (k - 1.5) * S * 0.9, pts = []; for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push([sx + Math.sin(u * 9 + t * 2 + k) * S * 0.3 * u, top * 0.7 * g * (1 - u) + S * 0.3]); } c.strokeStyle = S2[(k * 2 + b.seed) % S2.length]; c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
  c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls;
});

const fourth = over((b, z, w, t) => {
  const c = R.ctx; local(b.mx, b.my, z); const S = SZ(b), cols = [R.C.red, R.S.night ? '#ffffff' : R.C.cream, '#2c5fd0'];
  for (let k = 0; k < 3; k++) {
    const per = 3.4 + k * 0.7, ph = (t + k * 1.3 + b.seed * 0.01) / per, f = fract(ph), id = Math.floor(ph), x = (hash(id, k, b.seed) - 0.5) * S * 4, top = S * (5 + 3 * hash(id, k, 2)) * w, col = cols[(id + k) % 3];
    if (top < 0.5) continue;
    if (f < 0.3) { const u = f / 0.3; c.beginPath(); c.moveTo(x * u * 0.5, top * u - S * 0.5); c.lineTo(x * u * 0.5, top * u); c.stroke(); continue; }
    const u = (f - 0.3) / 0.7, r = S * 2.4 * Math.sqrt(u), fade = 1 - u; c.globalAlpha = fade;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, ex = x * 0.5 + Math.cos(a) * r, ey = top + Math.sin(a) * r - u * u * S * 1.2; c.strokeStyle = col; c.lineWidth = (R.lw * 1.6) / R.ls; c.beginPath(); c.moveTo(x * 0.5 + Math.cos(a) * r * 0.6, top + Math.sin(a) * r * 0.6 - u * u * S * 0.8); c.lineTo(ex, ey); c.stroke(); star(ex, ey, S * 0.12, col); }
    c.globalAlpha = 1; c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls;
  }
});

function cabs(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z); const S = SZ(b), n = Math.floor(1 + w * 6.99), ch = S * 0.55;
  for (let i = 0; i < n; i++) {
    const g = clamp(w * 7 - i), y = i * ch, sw = Math.sin(t * 1.3 + i * 0.7) * S * 0.08 * i, d = i & 1 ? 1 : -1, yy = y + (1 - back(g)) * S * 2;
    c.save(); c.translate(sw, yy); c.rotate(Math.sin(t * 0.9 + i) * 0.03 * i); c.scale(d, 1);
    c.beginPath(); c.moveTo(-S * 0.95, ch * 0.15); c.lineTo(-S * 0.95, ch * 0.55); c.lineTo(-S * 0.5, ch * 0.6); c.lineTo(-S * 0.3, ch * 0.95); c.lineTo(S * 0.4, ch * 0.95); c.lineTo(S * 0.6, ch * 0.6); c.lineTo(S * 0.95, ch * 0.55); c.lineTo(S * 0.95, ch * 0.15); c.closePath(); fs(R.C.cab);
    c.beginPath(); c.rect(-S * 0.25, ch * 0.62, S * 0.28, ch * 0.28); c.rect(S * 0.08, ch * 0.62, S * 0.28, ch * 0.28); fs(R.S.night ? R.lit : R.C.glass);
    c.fillStyle = R.ink; for (let j = 0; j < 6; j++) c.fillRect(-S * 0.6 + j * S * 0.2, ch * 0.32, S * 0.1, ch * 0.08);
    for (const sx of [-0.55, 0.55]) { c.beginPath(); c.arc(S * sx, ch * 0.15, ch * 0.17, 0, TAU); fs(R.C.dark); }
    c.beginPath(); c.rect(-S * 0.1, ch * 0.95, S * 0.2, ch * 0.12); fs(R.C.cream);
    c.restore();
  }
  if (w > 0.9) { const h = Math.floor(t * 1.5) % 2; if (h) textUp('HONK!', S * 1.3, n * ch + S * 0.2, S * 0.5, R.C.cab); }
  unlocal();
}

function hydrant(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.3); if (g < 0.03) return;
  local(b.mx, b.my, z); const S = SZ(b) * g, open = smooth(0.6, 0.9, w);
  c.beginPath(); c.rect(-S * 0.45, 0, S * 0.9, S * 0.15); fs(R.C.red);
  c.beginPath(); c.moveTo(-S * 0.35, S * 0.15); c.lineTo(-S * 0.32, S * 1.5); c.lineTo(S * 0.32, S * 1.5); c.lineTo(S * 0.35, S * 0.15); c.closePath(); fs(R.C.red);
  c.save(); c.clip(); c.beginPath(); c.rect(S * 0.05, 0, S, S * 2); tone(2); c.restore();
  c.beginPath(); c.rect(-S * 0.42, S * 1.45, S * 0.84, S * 0.14); fs(R.C.red);
  c.beginPath(); c.arc(0, S * 1.6, S * 0.32, PI, 0); c.closePath(); fs(R.C.red); c.beginPath(); c.rect(-S * 0.08, S * 1.9, S * 0.16, S * 0.12); fs(R.C.red);
  for (const sg of [-1, 1]) { c.beginPath(); c.rect(sg > 0 ? S * 0.32 : -S * 0.6, S * 0.85, S * 0.28, S * 0.26); fs(R.C.red); if (!open) { c.beginPath(); c.rect(sg > 0 ? S * 0.58 : -S * 0.68, S * 0.83, S * 0.1, S * 0.3); fs(R.C.dark); } }
  if (open > 0) {
    c.strokeStyle = R.S.night ? '#9fd0ff' : '#3a8fc0'; c.lineWidth = (R.lw * 1.4) / R.ls;
    for (const sg of [-1, 1]) for (let j = 0; j < 4; j++) { const v = S * (2 + j * 0.6) * open, a = 0.3 + j * 0.15; c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, x = sg * (S * 0.6 + Math.cos(a) * v * u), y = S * 0.98 + Math.sin(a) * v * u - u * u * S * 2.6; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls;
    c.fillStyle = R.S.night ? '#9fd0ff' : '#3a8fc0';
    for (let i = 0; i < 24; i++) { const f = fract(t * 0.8 + i / 24), sg = i & 1 ? 1 : -1, a = 0.3 + hash(b.seed, i) * 0.45, v = S * (2 + hash(i, 3) * 1.8) * open, x = sg * (S * 0.6 + Math.cos(a) * v * f), y = S * 0.98 + Math.sin(a) * v * f - f * f * S * 2.6; if (y < 0) continue; c.beginPath(); c.arc(x, y, S * 0.05, 0, TAU); c.fill(); }
    if (open > 0.8) { c.globalAlpha = 0.45; c.lineWidth = (R.lw * 2.5) / R.ls; for (let i = 0; i < 3; i++) { c.strokeStyle = [R.C.red, R.C.gold, R.C.teal][i]; c.beginPath(); c.arc(0, 0, S * (2.6 - i * 0.15), PI * 0.15, PI * 0.85); c.stroke(); } c.globalAlpha = 1; c.strokeStyle = R.ink; c.lineWidth = R.lw / R.ls; }
  }
  unlocal();
}

const ADD = {
  apple: [apple, 3, 'park', 2.5], elm: [elm, 2.5, 'park', 2], hawk: [hawk, 2, 'park', 1], ivy: [ivy, 2, 'park', 0],
  gator: [gator, 2.5, 'legend', 2], pigeon: [pigeon, 2.5, 'legend', 2], rat: [rat, 2, 'legend', 1], liberty: [lady, 2, 'legend', 3], eagles: [eagles, 2, 'legend', 1.5], train: [subway, 2, 'legend', 2.5], steam: [steamGhost, 2, 'legend', 1.5],
  globe: [globe, 2, 'fair', 3], trylon: [needle, 1.5, 'fair', 2], airship: [blimp, 2, 'fair', 2], deco_rocket: [rocket, 2, 'fair', 2], searchlight: [lights, 1.5, 'fair', 1.5], automaton: [automaton, 2, 'fair', 1.5],
  graffiti: [graffiti, 3, 'street', 0], boombox: [boombox, 2.5, 'street', 2], bboy: [bboy, 2, 'street', 1.5], sax: [sax, 2, 'street', 2], balloon: [parade, 2, 'street', 3], ticker: [ticker, 2, 'street', 1.5], fourth: [fourth, 2, 'street', 2.5], cabs: [cabs, 2, 'street', 1.5], hydrant: [hydrant, 2, 'street', 1.5],
};
for (const k in ADD) { WILD[k] = { draw: ADD[k][0], wt: ADD[k][1], cat: ADD[k][2], world: 'nyc' }; if (ADD[k][3]) MEGA[k] = ADD[k][3]; }
