// Wild transformations: a share of buildings sprout plants, spirits, or space hardware.
// Each draw(b, z, w, t): z = roof height, w = 0..1 linear growth, t = time.
// Most are drawn as upright ink illustrations in a local frame anchored on the roof.
import { R, B, proj, local, unlocal, fs, tube, puff, star, tone, facePt, planePath } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, back, hash, wpick } from './util.js';
import { drawTower } from './buildings.js';

const blink = (t, p) => (fract(t * 0.21 + p) < 0.035 ? 0.08 : 1);

function eyeL(x, y, r, lx, ly, bl) {
  const c = R.ctx;
  c.beginPath(); c.ellipse(x, y, r, r * bl, 0, 0, TAU); fs();
  if (bl > 0.5) { c.beginPath(); c.arc(x + lx * r * 0.4, y + ly * r * 0.4, r * 0.48, 0, TAU); c.fillStyle = R.ink; c.fill(); }
}

// ============================== PLANTS ======================================
function tree(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws * 1.1, st = b.sub % 4, tips = []; let id = 0;
  const rec = (x, y, a, len, wd, dep, g) => {
    const k = id++, L = len * Math.min(1, g);
    a += Math.sin(t * 0.8 + k + b.seed) * 0.03 * (5 - dep);
    const x2 = x + Math.sin(a) * L, y2 = y + Math.cos(a) * L;
    c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    if (dep <= 1) tips.push(x2, y2, Math.min(1, g));
    if (dep > 0 && g > 1) {
      const n = hash(b.seed, k) < 0.3 ? 3 : 2;
      for (let i = 0; i < n; i++) rec(x2, y2, a + (i - (n - 1) / 2) * lerp(0.5, 0.95, hash(b.seed, k, i)) + (hash(b.seed, k, i + 9) - 0.5) * 0.3, len * lerp(0.62, 0.8, hash(b.seed, k, i + 5)), wd * 0.62, dep - 1, (g - 1) * 1.5);
    }
  };
  rec(0, 0, (b.p[0] - 0.5) * 0.3, S * 0.9, S * 0.2, 4, w * 5.5);
  c.lineWidth = R.lw / R.ls;
  const lg = smooth(0.4, 0.95, w);
  if (lg > 0) for (let i = 0; i < tips.length; i += 3) {
    const x = tips[i], y = tips[i + 1], r = S * lerp(0.3, 0.46, hash(b.seed, i)) * lg * tips[i + 2];
    if (st === 2) {
      c.beginPath();
      for (let j = 0; j < 4; j++) { const dx = (j - 1.5) * r * 0.5, ln = r * lerp(2, 3.4, hash(b.seed, i, j)); c.moveTo(x, y); c.quadraticCurveTo(x + dx, y - ln * 0.3, x + dx * 1.4 + Math.sin(t * 1.1 + i + j) * r * 0.25, y - ln); }
      c.stroke();
    } else {
      puff(x, y + r * 0.3, r, b.seed + i, 7, st === 1 ? 0.5 : 1); fs();
      c.beginPath(); c.arc(x + r * 0.1, y + r * 0.2, r * 0.45, -1.3, 0.1); c.stroke();
    }
  }
  if (st === 3 && lg > 0.5) {
    c.fillStyle = R.red;
    for (let j = 0; j < 14; j++) { const f = fract(t * 0.06 + j / 14 + hash(b.seed, j)); c.beginPath(); c.arc((hash(b.seed, j, 1) - 0.5) * S * 4 + Math.sin(t + j) * S * 0.3, S * 3.6 * (1 - f), S * 0.06, 0, TAU); c.fill(); }
  }
  unlocal();
}

function flower(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, g = smooth(0, 0.55, w), op = smooth(0.4, 1, w);
  const hx = Math.sin(t * 0.6 + b.seed) * 0.2 * S * g, hy = S * 2.7 * g, pts = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([hx * u * u + Math.sin(u * PI) * S * 0.5 * (b.p[0] - 0.5), hy * u]); }
  tube(pts, (u) => S * 0.07 * (1 - u * 0.5));
  for (const [u, sd] of [[0.3, 1], [0.5, -1]]) {
    const l = S * 0.8 * smooth(u, u + 0.3, g); if (l <= 0) continue;
    const q = pts[Math.round(u * 10)];
    c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + sd * l * 0.5, q[1] + l * 0.55, q[0] + sd * l, q[1] + l * 0.2); c.quadraticCurveTo(q[0] + sd * l * 0.5, q[1] - l * 0.15, q[0], q[1]); fs();
    c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + sd * l * 0.9, q[1] + l * 0.2); c.stroke();
  }
  if (op > 0) {
    const n = 5 + (b.sub % 4) * 3, pl = S * 0.85 * op, rot = t * 0.12 + b.p[1] * 6, pw = pl * (n > 8 ? 0.2 : 0.34), X = pts[10][0];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) {
      const a = ((i + ring * 0.5) / n) * TAU + rot, L = pl * (ring ? 0.7 : 1), ca = Math.cos(a), sa = Math.sin(a) * 0.82;
      c.beginPath(); c.moveTo(X, hy);
      c.quadraticCurveTo(X + ca * L * 0.5 - sa * pw, hy + sa * L * 0.5 + ca * pw, X + ca * L, hy + sa * L);
      c.quadraticCurveTo(X + ca * L * 0.5 + sa * pw, hy + sa * L * 0.5 - ca * pw, X, hy); fs();
    }
    c.beginPath(); c.ellipse(X, hy, S * 0.24 * op, S * 0.2 * op, 0, 0, TAU); fs(b.sub % 3 === 0 ? R.red : R.paper);
    if (b.sub % 3) tone(7);
  }
  unlocal();
}

function bamboo(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, n = 4 + (b.sub % 4);
  for (let i = 0; i < n; i++) {
    const H = S * lerp(2.2, 4.2, hash(b.seed, i, 1)) * clamp(w * 1.6 - i * 0.1); if (H <= 0.05) continue;
    const x0 = (hash(b.seed, i) - 0.5) * S * 1.5, lean = (hash(b.seed, i, 2) - 0.5) * 0.3 + Math.sin(t * 0.7 + i) * 0.04, wd = S * 0.065, sg = S * 0.5, x1 = x0 + lean * H;
    c.beginPath(); c.moveTo(x0 - wd, 0); c.lineTo(x1 - wd * 0.8, H); c.lineTo(x1 + wd * 0.8, H); c.lineTo(x0 + wd, 0); c.closePath(); fs();
    c.beginPath(); for (let y = sg; y < H; y += sg) { const x = x0 + lean * y; c.moveTo(x - wd * 1.3, y); c.lineTo(x + wd * 1.3, y); } c.stroke();
    c.fillStyle = R.ink;
    for (let y = H; y > H * 0.45 && y > sg; y -= sg) for (let j = 0; j < 2; j++) {
      const x = x0 + lean * y, d = (j ? 1 : -1) * (hash(b.seed, i, y | 0) < 0.5 ? 1 : -1), l = S * lerp(0.5, 0.9, hash(b.seed, i + j, (y * 3) | 0)), dr = Math.sin(t * 1.3 + i + y) * l * 0.08;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * l * 0.5, y + l * 0.3, x + d * l, y - l * 0.15 + dr); c.quadraticCurveTo(x + d * l * 0.5, y + l * 0.05, x, y); c.fill();
    }
  }
  unlocal();
}

function shroom(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, n = 3 + (b.sub % 3);
  for (let i = 0; i < n; i++) {
    const g = back(clamp(w * 1.8 - i * 0.25)); if (g <= 0.02) continue;
    const x = (i - (n - 1) / 2) * S * 0.75 * (1 + 0.2 * hash(b.seed, i)), H = S * lerp(1, 2.4, hash(b.seed, i, 1)) * g, cr = S * lerp(0.5, 0.95, hash(b.seed, i, 2)) * g;
    const ln = (hash(b.seed, i, 3) - 0.5) * S * 0.5 + Math.sin(t * 0.8 + i) * S * 0.04, X = x + ln;
    tube([[x, 0], [x + ln * 0.3, H * 0.5], [X, H]], (u) => S * 0.13 * (1.2 - u * 0.5) * g);
    c.beginPath(); c.moveTo(X + cr, H); c.ellipse(X, H, cr, cr * 0.8, 0, 0, PI); c.ellipse(X, H, cr, cr * 0.22, 0, PI, TAU); c.closePath(); fs();
    c.beginPath(); for (let j = -3; j <= 3; j++) { c.moveTo(X + j * cr * 0.05, H - cr * 0.02); c.lineTo(X + j * cr * 0.26, H - cr * 0.2 * Math.sqrt(1 - (j * 0.26) ** 2)); } c.stroke();
    for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(X + (j - 1) * cr * 0.5, H + cr * (0.35 + 0.2 * hash(b.seed, i, j + 6)), cr * 0.14, cr * 0.1, 0, 0, TAU); fs(b.sub % 2 ? R.red : R.paper); }
  }
  c.fillStyle = R.ink;
  if (w > 0.8) for (let j = 0; j < 10; j++) { const f = fract(t * 0.1 + j / 10); c.beginPath(); c.arc((hash(b.seed, j, 4) - 0.5) * S * 3 + Math.sin(t + j) * S * 0.2, S * (1 + f * 3), S * 0.035, 0, TAU); c.fill(); }
  unlocal();
}

function fern(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, n = 3 + (b.sub % 3), N = 28;
  for (let i = 0; i < n; i++) {
    const g = clamp(w * 1.4 - i * 0.1); if (g <= 0) continue;
    const dir = ((i - (n - 1) / 2) / n) * 1.7 + Math.sin(t * 0.5 + i) * 0.05, sgn = dir >= 0 ? 1 : -1;
    const Lt = S * lerp(2.4, 3.8, hash(b.seed, i)) * smooth(0, 0.5, g), un = smooth(0.15, 1, g), K = 60 * (1 - un) + 1.6;
    let x = 0, y = 0, a = dir; const pts = [], ang = [];
    for (let j = 0; j <= N; j++) { const u = j / N; pts.push([x, y]); ang.push(a); a += (K * u * u * sgn) / N; x += (Math.sin(a) * Lt) / N; y += (Math.cos(a) * Lt) / N; }
    c.beginPath();
    const uf = 0.25 + 0.75 * un;
    for (let j = 3; j < N; j++) { const u = j / N; if (u > uf) break; const l = S * 0.5 * Math.sin(u * PI) ** 0.6 * (1 - u * 0.4) * un, p = pts[j], aa = ang[j]; for (const sd of [-1, 1]) { c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.sin(aa + sd * 1.15) * l, p[1] + Math.cos(aa + sd * 1.15) * l); } }
    c.stroke();
    tube(pts, (u) => S * (0.065 * (1 - u) + 0.012), R.ink);
  }
  unlocal();
}

// ============================== SPIRITS =====================================
function ghost(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.2); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = b.R * b.ws, hy = S * 2.1 * g + Math.sin(t * 1.3 + b.seed) * S * 0.08, r = S * 0.8 * lerp(0.5, 1, g), sw = Math.sin(t * 0.9 + b.seed) * S * 0.25, v = (b.sub >> 2) % 3;
  if (v === 0) { c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(sg * r * 0.4, hy + r * 0.85); c.lineTo(sg * r * 0.75, hy + r * 1.7); c.moveTo(sg * r * 0.55, hy + r * 1.2); c.lineTo(sg * r * 1.05, hy + r * 1.45); c.moveTo(sg * r * 0.66, hy + r * 1.45); c.lineTo(sg * r * 0.5, hy + r * 1.75); } c.stroke(); }
  c.beginPath(); c.moveTo(0, 0);
  c.bezierCurveTo(-S * 0.1 + sw, hy * 0.35, -r * 1.25 + sw * 0.3, hy * 0.45, -r, hy);
  c.arc(0, hy, r, PI, 0, true);
  c.bezierCurveTo(r * 1.25 + sw * 0.3, hy * 0.45, S * 0.25 + sw, hy * 0.35, 0, 0); fs();
  c.save(); c.clip(); c.beginPath(); c.arc(r * 0.9, hy - r * 0.5, r * 1.1, 0, TAU); tone(b.sub % 2 ? 2 : 7); c.restore();
  const lx = Math.sin(t * 0.43 + b.seed), ly = Math.cos(t * 0.31 + b.seed) * 0.6, bl = blink(t, b.p[1]), ne = 1 + (b.sub % 3);
  if (ne === 1) eyeL(0, hy + r * 0.15, r * 0.36, lx, ly, bl);
  else if (ne === 2) { eyeL(-r * 0.36, hy + r * 0.15, r * 0.2, lx, ly, bl); eyeL(r * 0.36, hy + r * 0.15, r * 0.2, lx, ly, bl); }
  else { eyeL(-r * 0.42, hy + r * 0.05, r * 0.17, lx, ly, bl); eyeL(r * 0.42, hy + r * 0.05, r * 0.17, lx, ly, bl); eyeL(0, hy + r * 0.45, r * 0.2, lx, ly, bl); }
  c.beginPath(); c.arc(0, hy - r * 0.38, r * 0.14, PI, TAU); c.stroke();
  c.fillStyle = R.red; c.globalAlpha = 0.8;
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * r * 0.62, hy - r * 0.2, r * 0.13, r * 0.08, 0, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  if (v === 1) { c.beginPath(); c.moveTo(0, hy + r); c.quadraticCurveTo(r * 0.1, hy + r * 1.3, r * 0.3, hy + r * 1.45); c.stroke(); c.beginPath(); c.ellipse(r * 0.5, hy + r * 1.55, r * 0.3, r * 0.14, 0.5, 0, TAU); fs(); }
  if (v === 2) { c.beginPath(); c.ellipse(0, hy + r * 1.25, r * 0.6, r * 0.14, 0, 0, TAU); c.stroke(); }
  c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(sg * r * 0.98, hy - r * 0.3); c.quadraticCurveTo(sg * r * 1.5, hy - r * (0.2 + 0.3 * Math.sin(t * 2 + sg)), sg * r * 1.45, hy + r * 0.25 * Math.sin(t * 2 + sg)); } c.stroke();
  unlocal();
}

function sprites(b, z, w, t) {
  const c = R.ctx, n = 3 + (b.sub % 4);
  for (let i = 0; i < n; i++) {
    const g = back(clamp(w * 2.4 - i * 0.3)); if (g <= 0.02) continue;
    local(b.mx + (hash(b.seed, i) - 0.5) * b.w * 0.7, b.my + (0.5 - i / n) * b.d * 0.7, z, b.ws);
    const S = b.R * 0.34 * g, on = Math.sin(t * 0.5 + i * 2.1) > 0.2, tilt = on ? Math.sin(t * 9 + i) * 0.4 : 0.1 * Math.sin(t + i);
    c.beginPath(); c.moveTo(-S * 0.45, 0); c.quadraticCurveTo(-S * 0.5, S * 1.1, 0, S * 1.2); c.quadraticCurveTo(S * 0.5, S * 1.1, S * 0.45, 0); fs();
    c.save(); c.translate(0, S * 1.5); c.rotate(tilt);
    c.beginPath(); c.ellipse(0, 0, S * 0.78, S * 0.64, 0, 0, TAU); fs();
    c.fillStyle = R.ink; c.beginPath(); c.arc(-S * 0.3, S * 0.05, S * 0.11, 0, TAU); c.arc(S * 0.3, S * 0.05, S * 0.11, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -S * 0.25, S * 0.07, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(0, S * 0.62); c.quadraticCurveTo(S * 0.05, S * 0.9, S * 0.2, S * 1.0); c.stroke();
    c.beginPath(); c.ellipse(S * 0.38, S * 1.05, S * 0.24, S * 0.11, 0.4, 0, TAU); fs();
    c.restore(); unlocal();
  }
}

const faceK = () => (B.vis[0] ? 0 : B.vis[3] ? 3 : B.vis[1] ? 1 : -1);

// the facade opens an eye (or three)
function eye(b, z, wl, t) {
  const k = faceK(); if (k < 0) return;
  const c = R.ctx, k2 = (k + 1) & 3, n = b.sub % 3 === 0 ? 3 : 1, L = k & 1 ? B.ly : B.lx, zh = B.z1 - B.z0;
  if (zh < 3) return;
  const fw = Math.abs(B.X[k2] - B.X[k]);
  for (let e = 0; e < n; e++) {
    const cu = n === 1 ? 0.5 : [0.28, 0.72, 0.5][e], cv = n === 1 ? 0.58 : [0.7, 0.7, 0.32][e], ew = n === 1 ? 0.4 : 0.19;
    const eh = Math.min(0.4, (ew * L * 0.62) / zh), op = smooth(0, 0.6, clamp(wl * 1.5 - e * 0.2)) * blink(t, b.p[1] + e * 0.3);
    if (op <= 0.01) continue;
    const P0 = facePt(k, cu - ew, cv), P1 = facePt(k, cu + ew, cv), U = facePt(k, cu, cv + eh * 2 * op), D = facePt(k, cu, cv - eh * 2 * op);
    const lids = () => { c.beginPath(); c.moveTo(P0[0], P0[1]); c.quadraticCurveTo(U[0], U[1], P1[0], P1[1]); c.quadraticCurveTo(D[0], D[1], P0[0], P0[1]); };
    lids(); c.fillStyle = R.paper; c.fill();
    c.save(); c.clip();
    const lx = Math.sin(t * 0.37 + b.seed + e), ly = Math.sin(t * 0.53 + b.seed * 2), I = facePt(k, cu + lx * ew * 0.4, cv + ly * eh * 0.3), r = ew * fw * 0.52;
    c.beginPath(); c.arc(I[0], I[1], r, 0, TAU); c.fillStyle = R.wash; c.fill(); c.stroke();
    c.lineWidth = R.lw * 0.5; c.beginPath(); for (let j = 0; j < 16; j++) { const a = (j / 16) * TAU; c.moveTo(I[0] + Math.cos(a) * r * 0.5, I[1] + Math.sin(a) * r * 0.5); c.lineTo(I[0] + Math.cos(a) * r * 0.92, I[1] + Math.sin(a) * r * 0.92); } c.stroke();
    c.beginPath(); c.arc(I[0], I[1], r * 0.45, 0, TAU); c.fillStyle = R.ink; c.fill();
    c.beginPath(); c.arc(I[0] - r * 0.2, I[1] - r * 0.2, r * 0.13, 0, TAU); c.fillStyle = R.paper; c.fill();
    c.restore();
    c.lineWidth = R.lw * 1.5; lids(); c.stroke(); c.lineWidth = R.lw;
    c.beginPath(); for (let j = 1; j < 6; j++) { const f = j / 6, a = facePt(k, cu - ew + 2 * ew * f, cv + eh * 4 * op * f * (1 - f)), d = facePt(k, cu - ew * 1.15 + 2.3 * ew * f, cv + eh * 4 * op * f * (1 - f) + eh * 0.45); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); } c.stroke();
  }
}

// the building becomes a cat / fox / owl
function cat(b, z, wl, t) {
  const k = faceK(); if (k < 0) return;
  const c = R.ctx, w = back(wl), v = b.sub % 3, sm = (B.S[k] + B.S[(k + 1) & 3]) / 2;
  // tail
  const tx = k === 0 ? b.x1 : b.mx, ty = k === 0 ? b.my : b.y1;
  if (wl > 0.2) {
    local(tx, ty, z * 0.25); const S = b.R * b.ws * smooth(0.2, 0.7, wl), pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([S * (0.1 + 1.5 * u) + Math.sin(t * 1.8 + u * 3) * S * 0.25 * u, S * 2.2 * u * u + Math.sin(u * 5 - t * 1.8) * S * 0.2 * u]); }
    tube(pts, (u) => S * (v === 1 ? 0.12 + 0.3 * Math.sin(u * PI) : 0.17 * (1 - u * 0.5)));
    unlocal();
  }
  // ears
  const eh = b.R * (v === 1 ? 1.3 : 0.9) * w;
  for (const u of [0.2, 0.8]) {
    const a = facePt(k, u - 0.15, 1), d = facePt(k, u + 0.15, 1), m = facePt(k, u + (u < 0.5 ? -0.05 : 0.05), 1);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1] - eh * sm); c.lineTo(d[0], d[1]); c.closePath(); fs();
    c.beginPath(); c.moveTo(lerp(a[0], m[0], 0.3), a[1]); c.lineTo(m[0], m[1] - eh * sm * 0.6); c.lineTo(lerp(d[0], m[0], 0.3), d[1]); c.closePath(); tone(2, a[0], a[1]);
  }
  const zh = B.z1 - B.z0; if (zh < 4) return;
  const L = k & 1 ? B.ly : B.lx, fv = Math.max(0.35, 1 - (L * 0.75) / zh), V = (q) => fv + (1 - fv) * q;
  const op = smooth(0.35, 0.8, wl) * blink(t, b.p[1]);
  for (const u of [0.28, 0.72]) {
    const P = facePt(k, u, V(0.62)), r = 0.16 * Math.abs(B.X[(k + 1) & 3] - B.X[k]);
    if (v === 2) { c.beginPath(); c.arc(P[0], P[1], r * 1.5, 0, TAU); fs(); c.beginPath(); c.arc(P[0], P[1], r * 1.05, 0, TAU); c.stroke(); c.beginPath(); c.arc(P[0], P[1], r * 0.55 * Math.max(0.2, op), 0, TAU); c.fillStyle = R.ink; c.fill(); }
    else if (op < 0.15) { c.beginPath(); c.arc(P[0], P[1] - r * 0.5, r, 0.3, PI - 0.3); c.stroke(); }
    else { c.beginPath(); c.ellipse(P[0], P[1], r, r * 0.8 * op, 0, 0, TAU); fs(); c.beginPath(); c.ellipse(P[0], P[1], r * 0.22, r * 0.75 * op, 0, 0, TAU); c.fillStyle = R.ink; c.fill(); }
  }
  const N = facePt(k, 0.5, V(0.42)), r = 0.045 * Math.abs(B.X[(k + 1) & 3] - B.X[k]);
  c.beginPath(); c.moveTo(N[0] - r, N[1] - r * 0.6); c.lineTo(N[0] + r, N[1] - r * 0.6); c.lineTo(N[0], N[1] + r * (v === 2 ? 2.2 : 0.7)); c.closePath(); fs(R.red);
  if (v !== 2) {
    c.beginPath(); c.moveTo(N[0], N[1] + r * 0.7); c.lineTo(N[0], N[1] + r * 1.8); c.arc(N[0] - r * 1.4, N[1] + r * 1.8, r * 1.4, 0, PI * 0.8); c.moveTo(N[0], N[1] + r * 1.8); c.arc(N[0] + r * 1.4, N[1] + r * 1.8, r * 1.4, PI, PI * 0.2, true);
    for (let j = 0; j < 3; j++) for (const sg of [-1, 1]) { const a = facePt(k, 0.5 + sg * 0.14, V(0.4)), d = facePt(k, 0.5 + sg * (0.62 + 0.1 * w), V(0.3 + j * 0.13) + 0.02 * Math.sin(t * 3 + j)); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); }
    c.stroke();
  }
}

// the building stands up on spindly legs and tramps about its lot
function walker(b, z, wl, t) {
  const c = R.ctx, w = ease(wl);
  const lift = (b.R * 1.1 + 5) * w, bob = Math.abs(Math.sin(t * 2.6 + b.seed)) * 0.6 * w, dx = Math.sin(t * 0.55 + b.seed) * b.R * 0.35 * w;
  if (w > 0.01) {
    c.lineWidth = R.lw * 0.5; planePath(b.x0 + dx, b.y0, b.x1 + dx, b.y1, 0); tone(2, 0, 0); c.stroke();
    c.lineWidth = R.lw * 2.3;
    for (let i = 0; i < 4; i++) {
      const cx = i === 1 || i === 2 ? b.x1 - 0.8 : b.x0 + 0.8, cy = i >= 2 ? b.y1 - 0.8 : b.y0 + 0.8, sx = cx < b.mx ? -1 : 1, sy = cy < b.my ? -1 : 1;
      const ph = t * 2.6 + b.seed + (i & 1 ? PI : 0);
      const top = proj(cx + dx, cy, lift + bob), foot = proj(cx + dx * 0.3 + Math.sin(ph) * 1.3 * w + sx * b.R * 0.25 * w, cy + sy * b.R * 0.25 * w, Math.max(0, Math.cos(ph)) * 1.6 * w);
      const knee = proj(cx + dx * 0.7 + sx * b.R * 0.55 * w, cy + sy * b.R * 0.55 * w, (lift + bob) * 0.62);
      c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(knee[0], knee[1]); c.lineTo(foot[0], foot[1]); c.stroke();
      c.beginPath(); c.ellipse(foot[0], foot[1], 1.1 * foot[2], 0.5 * foot[2], 0, 0, TAU); c.fillStyle = R.ink; c.fill();
    }
    c.lineWidth = R.lw;
  }
  drawTower(b, lift + bob, dx);
  if (w > 0.3) {
    const k = faceK(); if (k < 0) return;
    const bl = blink(t, b.p[1]), fwp = Math.abs(B.X[(k + 1) & 3] - B.X[k]), zh = B.z1 - B.z0, L = k & 1 ? B.ly : B.lx;
    for (const u of [0.3, 0.7]) {
      const P = facePt(k, u, 1 - Math.min(0.5, (L * 0.3) / zh)), r = fwp * 0.13 * smooth(0.3, 0.6, w);
      c.beginPath(); c.ellipse(P[0], P[1], r, r * bl, 0, 0, TAU); fs();
      c.beginPath(); c.arc(P[0] + Math.cos(t * 0.55 + b.seed) * r * 0.4, P[1] + r * 0.2, r * 0.45 * bl, 0, TAU); c.fillStyle = R.ink; c.fill();
    }
  }
}

function octo(b, z, w, t) {
  const c = R.ctx, g = back(w, 1.1); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = b.R * b.ws, hr = S * 0.9 * g, hy = S * 0.45 * g, nT = 8;
  const tent = (i) => {
    const up = i === 0 || i === nT - 1, ph = up ? (i ? 0.45 : PI - 0.45) : PI + ((i - 0.5) / (nT - 2)) * PI, L = S * (up ? 2.6 : 2.3) * g, pts = [];
    for (let j = 0; j <= 14; j++) { const u = j / 14, a = ph + Math.sin(t * 1.2 + i * 1.3 + u * 4) * 0.55 * u + (up ? (i ? 1 : -1) * 1.6 * u * u : 0); pts.push([Math.cos(a) * L * u * 1.15, hy * 0.5 + Math.sin(a) * L * u - (up ? 0 : S * 0.6 * u * u)]); }
    tube(pts, (u) => S * (0.17 * (1 - u) + 0.025) * g);
    if (R.ls > 2.2 * R.u) { c.beginPath(); for (let j = 2; j < 13; j += 2) { c.moveTo(pts[j][0] + S * 0.03, pts[j][1]); c.arc(pts[j][0], pts[j][1], S * 0.03 * (1 - j / 16), 0, TAU); } c.stroke(); }
  };
  tent(0); tent(nT - 1);
  c.beginPath(); c.moveTo(-hr * 0.8, hy * 0.4); c.bezierCurveTo(-hr * 1.5, hy + hr * 1.2, -hr * 0.8, hy + hr * 2.1, 0, hy + hr * 2.1); c.bezierCurveTo(hr * 0.8, hy + hr * 2.1, hr * 1.5, hy + hr * 1.2, hr * 0.8, hy * 0.4); c.closePath(); fs();
  c.save(); c.clip(); c.beginPath(); c.arc(hr * 1.0, hy + hr * 0.9, hr * 1.1, 0, TAU); tone(7); c.restore();
  const bl = blink(t, b.p[1]);
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * hr * 0.42, hy + hr * 0.75, hr * 0.22, hr * 0.16 * bl, 0, 0, TAU); fs(); c.beginPath(); c.rect(sg * hr * 0.42 - hr * 0.15, hy + hr * 0.75 - hr * 0.03, hr * 0.3, hr * 0.06 * bl); c.fillStyle = R.ink; c.fill(); }
  for (let i = 1; i < nT - 1; i++) tent(i);
  unlocal();
}

function dragon(b, z, w, t) {
  R.overlay.push(() => {
    const c = R.ctx; local(b.mx, b.my, z);
    const S = b.R * b.ws, N = 46, len = smooth(0, 1, w), Ht = S * 7.5, pts = [];
    for (let j = 0; j <= N; j++) { const u = (j / N) * len; pts.push([Math.sin(u * 7 - t * 1.1 + b.p[0] * 6) * S * (0.4 + 1.9 * u) * Math.min(1, u * 9), u * Ht + Math.cos(u * 5 - t * 0.8) * S * 0.35 * u]); }
    const wd = (u) => S * (0.32 - 0.14 * u * len);
    // dorsal spikes
    c.beginPath();
    for (let j = 2; j < N - 1; j += 2) { const a = pts[j - 1], d = pts[j + 1], p = pts[j]; let nx = -(d[1] - a[1]), ny = d[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const ww = wd(j / N); c.moveTo(a[0] + nx * ww, a[1] + ny * ww); c.lineTo(p[0] + nx * ww * 1.8, p[1] + ny * ww * 1.8); c.lineTo(d[0] + nx * ww, d[1] + ny * ww); }
    fs(R.ink);
    tube(pts, wd);
    c.beginPath();
    for (let j = 1; j < N; j++) { const a = pts[j - 1], d = pts[j + 1], p = pts[j]; let nx = -(d[1] - a[1]), ny = d[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const ww = wd(j / N); c.moveTo(p[0] - nx * ww, p[1] - ny * ww); c.lineTo(p[0] - nx * ww * 0.25, p[1] - ny * ww * 0.25); }
    c.stroke();
    const hp = pts[N], pp = pts[N - 2], ang = Math.atan2(hp[1] - pp[1], hp[0] - pp[0]), H = S * 0.62;
    c.save(); c.translate(hp[0], hp[1]); c.rotate(ang); if (Math.cos(ang) < 0) c.scale(1, -1);
    c.beginPath(); c.moveTo(-0.1 * H, 0.35 * H); c.quadraticCurveTo(-0.9 * H, 0.7 * H, -1.3 * H, 1.15 * H); c.moveTo(-0.2 * H, 0.3 * H); c.quadraticCurveTo(-0.8 * H, 0.4 * H, -1.25 * H, 0.6 * H); c.stroke();
    c.beginPath(); c.moveTo(-0.5 * H, 0.55 * H); for (let j = 0; j < 5; j++) c.lineTo(-0.5 * H - (j % 2 ? 0.15 : 0.6) * H, 0.55 * H - j * 0.26 * H); c.lineTo(-0.5 * H, -0.5 * H); fs();
    c.beginPath(); c.moveTo(-0.5 * H, -0.5 * H); c.lineTo(0.6 * H, -0.42 * H); c.quadraticCurveTo(1.5 * H, -0.3 * H, 1.6 * H, 0); c.quadraticCurveTo(1.55 * H, 0.3 * H, 0.9 * H, 0.32 * H); c.quadraticCurveTo(0.5 * H, 0.62 * H, -0.5 * H, 0.55 * H); c.closePath(); fs();
    c.beginPath(); c.moveTo(1.55 * H, -0.05 * H); c.quadraticCurveTo(0.8 * H, -0.15 * H, 0.2 * H, -0.3 * H); c.stroke();
    c.beginPath(); c.arc(0.45 * H, 0.2 * H, 0.15 * H, 0, TAU); fs(); c.beginPath(); c.arc(0.48 * H, 0.2 * H, 0.07 * H, 0, TAU); c.fillStyle = R.red; c.fill();
    c.beginPath(); for (const sg of [1, -1]) { c.moveTo(1.35 * H, 0.12 * H * sg); c.bezierCurveTo(1.9 * H, 0.8 * H * sg, 0.6 * H, (1.3 + 0.2 * Math.sin(t * 2)) * H * sg, -0.4 * H, (1.1 + 0.3 * Math.sin(t * 1.7 + 1)) * H * sg); } c.stroke();
    c.restore(); unlocal();
  });
}

// will-o'-the-wisp flames circling above the roof
function wisps(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, n = 3 + (b.sub % 4), g = back(w), dir = b.sub & 1 ? 1 : -1, cy0 = S * 1.4 * w;
  for (let i = 0; i < n; i++) {
    const a = t * 0.9 * dir + (i / n) * TAU, x = Math.cos(a) * S * 1.4 * w, y = cy0 + Math.sin(a) * S * 0.6 + Math.sin(t * 2 + i) * S * 0.1, r = S * 0.3 * g;
    let tx = Math.sin(a) * dir, ty = -Math.cos(a) * 0.45 * dir + 0.5; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
    const nx = -ty, ny = tx, an = Math.atan2(ny, nx), wb = Math.sin(t * 6 + i) * r * 0.35;
    c.beginPath(); c.moveTo(x + nx * r, y + ny * r);
    c.quadraticCurveTo(x + tx * r * 1.5 + nx * (r * 0.7 + wb), y + ty * r * 1.5 + ny * (r * 0.7 + wb), x + tx * r * 3.1 + nx * wb, y + ty * r * 3.1 + ny * wb);
    c.quadraticCurveTo(x + tx * r * 1.3 - nx * r * 0.6, y + ty * r * 1.3 - ny * r * 0.6, x - nx * r, y - ny * r);
    c.arc(x, y, r, an + PI, an, true); c.closePath(); fs();
    c.beginPath(); c.arc(x, y, r * 0.4, 0, TAU); c.fillStyle = R.red; c.fill();
  }
  unlocal();
}

function koi(b, z, w, t) {
  const c = R.ctx; local(b.mx, b.my, z);
  const S = b.R * b.ws, g = back(w);
  c.beginPath(); c.ellipse(0, 0, S * 0.8 * g, S * 0.8 * g * R.ky, 0, 0, TAU); fs(); c.beginPath(); c.ellipse(0, 0, S * 0.8 * g * fract(t * 0.3), S * 0.8 * g * R.ky * fract(t * 0.3), 0, 0, TAU); c.stroke();
  for (let i = 0; i < 2; i++) {
    const a = t * 0.7 + i * PI + b.p[0] * 6, L = S * 1.5 * g, wag = Math.sin(t * 5 + i * 2) * L * 0.09;
    const ang = Math.atan2(Math.cos(a) * 0.4, -Math.sin(a));
    c.save(); c.translate(Math.cos(a) * S * 1.5 * w, S * (0.5 + 2 * w) + Math.sin(a) * S * 0.6 * w); c.rotate(ang); if (Math.cos(ang) < 0) c.scale(1, -1);
    c.beginPath(); c.moveTo(L * 0.05, L * 0.16); c.lineTo(-L * 0.08, L * 0.36); c.lineTo(-L * 0.14, L * 0.15); c.moveTo(L * 0.1, -L * 0.15); c.lineTo(-L * 0.02, -L * 0.3); c.lineTo(-L * 0.1, -L * 0.13); fs();
    c.beginPath(); c.moveTo(L / 2, 0); c.bezierCurveTo(L * 0.3, L * 0.24, -L * 0.2, L * 0.2, -L * 0.42, wag * 0.3 + L * 0.03);
    c.lineTo(-L * 0.74, L * 0.24 + wag); c.quadraticCurveTo(-L * 0.58, wag * 0.6, -L * 0.74, -L * 0.24 + wag); c.lineTo(-L * 0.42, wag * 0.3 - L * 0.03);
    c.bezierCurveTo(-L * 0.2, -L * 0.2, L * 0.3, -L * 0.24, L / 2, 0); c.closePath(); fs();
    c.save(); c.clip();
    c.globalAlpha = 0.85; c.beginPath(); c.ellipse(L * 0.12, L * 0.08, L * 0.16, L * 0.1, 0.3, 0, TAU); c.fillStyle = i ? R.ink : R.red; c.fill();
    c.beginPath(); c.ellipse(-L * 0.2, -L * 0.06, L * 0.11, L * 0.08, 0, 0, TAU); c.fillStyle = i ? R.red : R.ink; c.fill(); c.globalAlpha = 1;
    c.restore();
    c.beginPath(); for (let j = 0; j < 4; j++) c.arc(-L * 0.05 * j + L * 0.05, -L * 0.02, L * 0.07, -1, 1); c.stroke();
    c.beginPath(); c.arc(L * 0.36, L * 0.07, L * 0.03, 0, TAU); c.fillStyle = R.ink; c.fill();
    c.restore();
  }
  unlocal();
}

// ============================== SPACE =======================================
function rocket(b, z, w, t) {
  const S = b.R * b.ws, lift = seg(w, 0.42, 1), alt = Math.pow(lift, 2.4) * R.camH * 1.7;
  const draw = () => {
    const c = R.ctx; local(b.mx, b.my, z);
    const rw = S * 0.34, rh = S * 2.5, g = smooth(0, 0.25, w), arm = 1 - seg(w, 0.3, 0.4);
    // gantry
    const gx = -S * 0.95, gh = rh * 0.9 * g;
    c.beginPath(); c.moveTo(gx - S * 0.12, 0); c.lineTo(gx - S * 0.12, gh); c.moveTo(gx + S * 0.12, 0); c.lineTo(gx + S * 0.12, gh);
    for (let y = 0, i = 0; y < gh - 0.01; y += S * 0.3, i++) { c.moveTo(gx - S * 0.12 * (i & 1 ? 1 : -1), y); c.lineTo(gx + S * 0.12 * (i & 1 ? 1 : -1), Math.min(gh, y + S * 0.3)); }
    if (arm > 0) { c.moveTo(gx + S * 0.12, gh * 0.75); c.lineTo(gx + S * 0.12 + (S * 0.5) * arm, gh * 0.75); c.moveTo(gx + S * 0.12, gh * 0.4); c.lineTo(gx + S * 0.12 + (S * 0.5) * arm, gh * 0.4); }
    c.stroke();
    // exhaust trail and pad smoke
    const sm = smooth(0.34, 0.55, w);
    if (alt > S) { const n = Math.min(16, Math.floor(alt / (S * 0.8))); for (let j = n; j >= 1; j--) { const f = j / n, y = alt * (1 - f) + S * 0.4, r = S * (0.25 + 0.7 * f); c.globalAlpha = 0.35 + 0.65 * (1 - f) + 0.0; puff(Math.sin(j * 2.1 + t * 0.6) * S * 0.25 * f, y, r, b.seed + j, 6); fs(); } c.globalAlpha = 1; }
    if (sm > 0) for (let j = 0; j < 7; j++) { const r = S * (0.4 + 0.25 * hash(b.seed, j)) * sm * (1 + 0.12 * Math.sin(t * 3 + j)); puff((j - 3) * S * 0.42 * sm, r * 0.5, r, b.seed + j + Math.floor(t * 2), 7); fs(); }
    c.save(); c.translate((w > 0.36 ? Math.sin(t * 40) * S * 0.015 : 0), alt); c.scale(g, g);
    if (w > 0.36) {
      const fl = S * (0.8 + 0.5 * hash(Math.floor(t * 14), b.seed)) * (lift > 0 ? 1.5 : 0.7);
      c.beginPath(); c.moveTo(-rw * 0.6, 0); c.quadraticCurveTo(-rw * 0.7, -fl * 0.5, 0, -fl); c.quadraticCurveTo(rw * 0.7, -fl * 0.5, rw * 0.6, 0); c.closePath(); fs(R.red);
      c.beginPath(); c.moveTo(-rw * 0.3, 0); c.quadraticCurveTo(-rw * 0.3, -fl * 0.3, 0, -fl * 0.55); c.quadraticCurveTo(rw * 0.3, -fl * 0.3, rw * 0.3, 0); c.closePath(); fs();
    }
    c.fillStyle = R.ink;
    for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * rw, rh * 0.3); c.lineTo(sg * rw * 2.1, -rh * 0.05); c.lineTo(sg * rw, rh * 0.03); c.closePath(); c.fill(); }
    c.beginPath(); c.moveTo(-rw, 0); c.lineTo(-rw, rh * 0.62); c.bezierCurveTo(-rw, rh * 0.85, -rw * 0.3, rh * 0.97, 0, rh); c.bezierCurveTo(rw * 0.3, rh * 0.97, rw, rh * 0.85, rw, rh * 0.62); c.lineTo(rw, 0); c.closePath(); fs();
    c.beginPath(); c.rect(rw * 0.3, 0, rw * 0.7, rh * 0.6); tone(2);
    c.beginPath(); c.rect(-rw, rh * 0.5, rw * 2, rh * 0.06); c.fillStyle = R.ink; c.fill();
    c.beginPath(); c.arc(0, rh * 0.72, rw * 0.36, 0, TAU); fs();
    c.restore(); unlocal();
  };
  if (alt > 1) R.overlay.push(draw); else draw();
}

function ufo(b, z, w, t) {
  R.overlay.push(() => {
    const c = R.ctx; local(b.mx, b.my, z);
    const S = b.R * b.ws, arr = smooth(0, 0.55, w), y = S * 2.8 + Math.sin(t * 1.1 + b.seed) * S * 0.15 + Math.pow(1 - arr, 2) * R.camH * 1.6;
    const x = Math.sin(t * 0.7 + b.seed) * S * 0.2 + (1 - arr) * S * 7, beam = smooth(0.6, 0.8, w);
    if (beam > 0) {
      c.beginPath(); c.moveTo(x - S * 0.4, y); c.lineTo(-S * 0.95 * beam, 0); c.lineTo(S * 0.95 * beam, 0); c.lineTo(x + S * 0.4, y); c.closePath(); c.fillStyle = R.wash2; c.fill();
      c.setLineDash([S * 0.14, S * 0.1]); c.stroke(); c.setLineDash([]);
      c.beginPath(); for (let j = 0; j < 5; j++) { const f = fract(t * 0.22 + j / 5), hw = lerp(S * 0.95 * beam, S * 0.4, f); c.moveTo(-hw + x * f, y * f); c.ellipse(x * f, y * f, hw, hw * 0.22, 0, PI, TAU); } c.stroke();
      const hy = y * (0.2 + 0.35 * beam) + Math.sin(t * 1.4) * S * 0.12;
      c.save(); c.translate(x * 0.4, hy); c.rotate(Math.sin(t * 0.8) * 0.4);
      c.beginPath(); c.rect(-S * 0.22, -S * 0.2, S * 0.44, S * 0.36); fs(); c.beginPath(); c.moveTo(-S * 0.3, S * 0.16); c.lineTo(0, S * 0.42); c.lineTo(S * 0.3, S * 0.16); c.closePath(); fs(); c.restore();
    }
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.9 + b.seed) * 0.07);
    c.beginPath(); c.ellipse(0, S * 0.1, S * 0.58, S * 0.55, 0, 0, PI); c.closePath(); fs();
    c.beginPath(); c.arc(-S * 0.1, S * 0.2, S * 0.3, 1.2, 2.4); c.stroke();
    c.beginPath(); c.ellipse(0, 0, S * 1.55, S * 0.38, 0, 0, TAU); fs();
    c.save(); c.clip(); c.beginPath(); c.rect(S * 0.5, -S, S * 2, S * 2); tone(2); c.restore();
    c.beginPath(); c.ellipse(0, -S * 0.1, S * 0.9, S * 0.2, 0, PI, TAU); c.stroke();
    for (let i = 0; i < 7; i++) { const a = PI + ((i + 0.5) / 7) * PI; c.beginPath(); c.arc(Math.cos(a) * S * 1.3, Math.sin(a) * S * 0.27, S * 0.07, 0, TAU); fs((i + Math.floor(t * 4)) % 3 === 0 ? R.red : R.paper); }
    c.restore(); unlocal();
  });
}

function planet(b, z, w, t) {
  R.overlay.push(() => {
    const c = R.ctx; local(b.mx, b.my, z);
    const S = b.R * b.ws, g = back(w, 1.3), v = b.sub % 4, r = S * (v === 2 ? 0.9 : 1.25) * g, cx = Math.sin(t * 0.5 + b.seed) * S * 0.3 * w, cy = S * 1.2 * w + r * (v === 0 ? 1.4 : 1) + Math.sin(t * 0.8 + b.seed) * S * 0.1;
    if (r < 0.05) { unlocal(); return; }
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(cx * 2, cy * 0.4, cx, cy - r); c.stroke();
    const moons = (front) => { if (v !== 0 && v !== 3) return; for (let i = 0; i < 2; i++) { const a = t * (0.8 + i * 0.3) + i * 2.4; if ((Math.sin(a) < 0) !== front) continue; c.beginPath(); c.arc(cx + Math.cos(a) * r * (2.3 + i * 0.5), cy + Math.sin(a) * r * 0.6 + Math.cos(a) * r * 0.5, r * (0.17 - i * 0.05), 0, TAU); fs(); } };
    moons(false);
    if (v === 2) {
      const n = 14, rot = t * 0.2;
      c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rot, l = r * (i & 1 ? 1.45 : 1.85); c.moveTo(cx + Math.cos(a - 0.14) * r, cy + Math.sin(a - 0.14) * r); c.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); c.lineTo(cx + Math.cos(a + 0.14) * r, cy + Math.sin(a + 0.14) * r); } fs();
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); fs();
      c.beginPath(); for (let j = 0; j < 40; j++) { const a = j * 0.45 - rot * 2, rr = r * 0.85 * (j / 40); if (j) c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else c.moveTo(cx, cy); } c.stroke();
      c.beginPath(); c.arc(cx, cy, r * 0.16, 0, TAU); c.fillStyle = R.red; c.fill();
    } else {
      if (v === 0) { c.save(); c.translate(cx, cy); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, r * 1.95, r * 0.52, 0, 0, PI); c.moveTo(r * 1.55, 0); c.ellipse(0, 0, r * 1.55, r * 0.38, 0, 0, PI); c.stroke(); c.restore(); }
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); fs();
      c.save(); c.clip();
      c.beginPath(); c.arc(cx + r * 0.6, cy - r * 0.5, r * 0.95, 0, TAU); tone(v === 1 ? 7 : 2);
      c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath();
      if (v === 1) { for (let j = 0; j < 6; j++) { const a = hash(b.seed, j) * TAU, d = r * 0.65 * hash(b.seed, j, 1), cr = r * lerp(0.08, 0.22, hash(b.seed, j, 2)); c.moveTo(cx + Math.cos(a) * d + cr, cy + Math.sin(a) * d); c.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, cr, cr * 0.8, 0, 0, TAU); } }
      else for (let j = 0; j < 4; j++) { const oy = (j - 1.5) * r * 0.42 + Math.sin(t * 0.3 + j) * r * 0.03; c.moveTo(cx - r * 1.1, cy + oy + r * 0.1); c.ellipse(cx, cy + oy + r * 0.1, r * 1.1, r * 0.22, -0.3, PI, TAU); }
      c.stroke(); c.restore(); c.lineWidth = R.lw / R.ls;
      if (v === 0) { c.save(); c.translate(cx, cy); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, r * 1.95, r * 0.52, 0, PI, TAU); c.ellipse(0, 0, r * 1.55, r * 0.38, 0, TAU, PI, true); c.closePath(); fs(); c.restore(); }
    }
    moons(true);
    for (let i = 0; i < 5; i++) { const tw = Math.max(0, Math.sin(t * 2 + i * 1.9)); if (tw > 0.1) star(cx + (hash(b.seed, i, 7) - 0.5) * r * 5, cy + (hash(b.seed, i, 8) - 0.3) * r * 3, r * 0.2 * tw * w); }
    unlocal();
  });
}

function dish(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = b.R * b.ws, az = t * 0.45 + b.seed, ca = Math.cos(az), sa = Math.sin(az), Rd = S * 1.15 * g, cy = S * 1.0 * g;
  c.beginPath(); c.moveTo(-S * 0.4, 0); c.lineTo(0, cy); c.lineTo(S * 0.4, 0); c.moveTo(0, 0); c.lineTo(0, cy); c.stroke();
  const rx = Rd * (0.22 + 0.78 * Math.abs(sa)), tilt = ca * 0.55, px = ca * 0.75, py = 0.66;
  c.save(); c.translate(0, cy + Rd * 0.3); c.rotate(-tilt);
  c.beginPath(); c.ellipse(-Math.sign(ca) * 0, 0, rx + Rd * 0.25 * Math.abs(ca), Rd * 0.95, 0, 0, TAU); fs();
  c.save(); c.clip(); c.beginPath(); c.rect(-Rd * 2, -Rd * 2, Rd * 2 + ca * rx * 0.2, Rd * 4); tone(sa > 0 ? 2 : 7); c.restore();
  c.beginPath(); c.ellipse(0, 0, rx * 0.6, Rd * 0.6, 0, 0, TAU); c.stroke();
  c.restore();
  const fx = px * Rd * 0.9, fy = cy + Rd * 0.3 + py * Rd * 0.9;
  if (sa > -0.3) { c.beginPath(); c.moveTo(-rx * 0.5, cy + Rd * 0.3); c.lineTo(fx, fy); c.lineTo(rx * 0.5, cy + Rd * 0.3); c.moveTo(0, cy + Rd * 0.3); c.lineTo(fx, fy); c.stroke(); c.beginPath(); c.arc(fx, fy, S * 0.08, 0, TAU); fs(R.red); }
  if (w > 0.8) { const da = Math.atan2(py, px); for (let j = 0; j < 4; j++) { const f = fract(t * 0.4 + j / 4); c.globalAlpha = (1 - f) * smooth(0.8, 1, w); c.beginPath(); c.arc(fx, fy, Rd * (0.4 + f * 3.4), da - 0.42, da + 0.42); c.stroke(); } c.globalAlpha = 1; }
  unlocal();
}

function atom(b, z, w, t) {
  const c = R.ctx, g = back(w); if (g < 0.03) return;
  local(b.mx, b.my, z);
  const S = b.R * b.ws, cy = S * 1.7 * g, A = S * 1.7 * g, Bq = S * 0.55 * g;
  c.beginPath(); c.moveTo(-S * 0.25, 0); c.lineTo(0, cy); c.lineTo(S * 0.25, 0); c.stroke();
  c.lineWidth = (R.lw * 0.7) / R.ls;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, cy, A, Bq, (i * PI) / 3 + 0.3, 0, TAU); c.stroke(); }
  c.lineWidth = R.lw / R.ls;
  c.beginPath(); c.arc(0, cy, S * 0.32 * g, 0, TAU); fs(); c.save(); c.clip(); c.beginPath(); c.arc(S * 0.2, cy - S * 0.15, S * 0.32, 0, TAU); tone(6); c.restore();
  for (let i = 0; i < 3; i++) {
    const rot = (i * PI) / 3 + 0.3, a = t * (1.1 + i * 0.35) + i * 2, ex = Math.cos(a) * A, ey = Math.sin(a) * Bq;
    c.save(); c.translate(ex * Math.cos(rot) - ey * Math.sin(rot), cy + ex * Math.sin(rot) + ey * Math.cos(rot)); c.rotate(rot + a * 0.2);
    c.beginPath(); c.rect(-S * 0.4, -S * 0.07, S * 0.26, S * 0.14); c.rect(S * 0.14, -S * 0.07, S * 0.26, S * 0.14); fs(); tone(2);
    c.beginPath(); c.rect(-S * 0.12, -S * 0.11, S * 0.24, S * 0.22); fs();
    c.restore();
  }
  for (let i = 0; i < 4; i++) { const tw = Math.max(0, Math.sin(t * 2.3 + i * 1.7)); if (tw > 0.1) star((hash(b.seed, i, 7) - 0.5) * S * 4, cy + (hash(b.seed, i, 8) - 0.5) * S * 2.4, S * 0.16 * tw * w); }
  unlocal();
}

function hole(b, z, w, t) {
  R.overlay.push(() => {
    const c = R.ctx, g = smooth(0, 0.7, w); if (g < 0.02) return;
    local(b.mx, b.my, z);
    const S = b.R * b.ws, cy = S * 2.4 * g, r = S * 0.6 * g, tl = -0.25;
    c.setLineDash([S * 0.12, S * 0.14]); c.lineDashOffset = -t * S * 0.5; c.beginPath();
    for (const sg of [-1, 1]) { c.moveTo(sg * S * 0.7, 0); c.quadraticCurveTo(sg * S * 0.9, cy * 0.5, sg * r * 0.4, cy - r * 0.6); }
    c.stroke(); c.setLineDash([]);
    c.save(); c.translate(0, cy); c.rotate(tl);
    c.lineWidth = (R.lw * 0.7) / R.ls; c.beginPath();
    for (let j = 0; j < 5; j++) { const rx = r * (1.6 + 0.36 * j); c.moveTo(rx, 0); c.ellipse(0, 0, rx, rx * 0.28, 0, 0, PI); }
    c.stroke();
    // debris spiralling in
    for (let i = 0; i < 28; i++) {
      const f = fract(hash(b.seed, i) - t * 0.05 * (1 + hash(b.seed, i, 2))), rad = r * (1.25 + 3.4 * f), a = i * 2.4 + t * (1.4 / (0.4 + f * 2.5)), x = Math.cos(a) * rad, y = Math.sin(a) * rad * 0.28, sz = S * 0.07 * (0.4 + f);
      c.beginPath(); if (i % 3) { c.moveTo(x, y); c.lineTo(x + Math.sin(a) * sz * 3, y - Math.cos(a) * sz * 0.9); c.stroke(); } else { c.rect(x - sz, y - sz, sz * 2, sz * 2); fs(); }
    }
    c.lineWidth = R.lw / R.ls;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = R.ink; c.fill();
    c.beginPath(); c.arc(0, 0, r * 1.13, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(0, 0, r * 3.1, r * 3.1 * 0.28, 0, PI, TAU); c.ellipse(0, 0, r * 1.55, r * 1.55 * 0.28, 0, TAU, PI, true); c.closePath(); fs();
    c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath();
    for (let j = 1; j < 4; j++) { const rx = r * (1.55 + 0.39 * j); c.moveTo(-rx, 0); c.ellipse(0, 0, rx, rx * 0.28, 0, PI, TAU); }
    c.stroke(); c.restore(); c.lineWidth = R.lw / R.ls;
    for (let i = 0; i < 6; i++) { const tw = Math.max(0, Math.sin(t * 2.1 + i * 1.3)); if (tw > 0.1) star((hash(b.seed, i, 7) - 0.5) * S * 6, cy + (hash(b.seed, i, 8) - 0.5) * S * 3.4, S * 0.15 * tw * g); }
    unlocal();
  });
}

export const WILD = {
  tree: { wt: 4, draw: tree }, flower: { wt: 2.5, draw: flower }, bamboo: { wt: 1.5, draw: bamboo }, shroom: { wt: 2, draw: shroom }, fern: { wt: 2, draw: fern },
  ghost: { wt: 3, draw: ghost }, sprites: { wt: 1.5, draw: sprites }, eye: { wt: 2, draw: eye }, cat: { wt: 2.5, draw: cat }, walker: { wt: 2.5, draw: walker, pre: true },
  octo: { wt: 2, draw: octo }, dragon: { wt: 2, draw: dragon }, wisps: { wt: 1.5, draw: wisps }, koi: { wt: 1.5, draw: koi },
  rocket: { wt: 2.5, draw: rocket }, ufo: { wt: 2, draw: ufo }, planet: { wt: 3, draw: planet }, dish: { wt: 1.5, draw: dish }, atom: { wt: 1.5, draw: atom }, hole: { wt: 1.5, draw: hole },
};
const CATS = { tree: 'plant', flower: 'plant', bamboo: 'plant', shroom: 'plant', fern: 'plant', rocket: 'space', ufo: 'space', planet: 'space', dish: 'space', atom: 'space', hole: 'space' };
for (const k in WILD) WILD[k].cat = CATS[k] || 'spirit';
export const MEGA = { tree: 4, flower: 2, fern: 1.5, shroom: 1.5, ghost: 2.5, octo: 2.5, dragon: 3, koi: 1.5, rocket: 3, ufo: 2, planet: 3, hole: 2, atom: 1, dish: 1 };
let tabs = null;
// weights are scaled by the city's character (a garden city favours plants, and so on)
export function pickWild(rnd, mega) {
  if (!tabs) { tabs = [{}, {}]; for (const k in WILD) { if ((WILD[k].world || 'tokyo') !== R.world) continue; const m = R.ch.cat[WILD[k].cat] || 1; tabs[0][k] = WILD[k].wt * m; if (MEGA[k]) tabs[1][k] = MEGA[k] * m; } }
  return wpick(rnd, tabs[mega ? 1 : 0]);
}
