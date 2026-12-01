// The modular building kit. Every piece has its own life cycle (b.h in 0..1)
// and is drawn as a solid sunk into / extruded out of the ground.
import { R, B, proj, box, winAll as winBatch, roof, cyl, tone, local, unlocal, puff, planePath, gcircle, facePt, fs } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, hash, wpick } from './util.js';
import { WILD, pickWild } from './wild.js';

const DIST = [
  { house: 62, tower1: 13, shed: 6, pagoda: 2, stack: 3, wtower: 3, site: 2, spire: 2, lot: 5, ptree: 2 },
  { tower1: 34, towerN: 14, house: 13, shed: 8, round: 6, stack: 4, site: 5, spire: 4, pagoda: 2.5, mast: 2.5, lot: 4, tank: 2 },
  { towerN: 38, tower1: 27, round: 11, site: 6, mast: 4, spire: 3, tank: 2, pagoda: 2, lot: 2, house: 4 },
];

let distCache = null;
function distTable(d) {
  if (!distCache) distCache = (R.Wd.dist || DIST).map((tb) => { const o = {}; for (const k in tb) o[k] = tb[k] * (R.ch.fav[k] || 1); return o; });
  return distCache[d];
}

export function life(b, t) {
  const p = fract(t / b.period + b.phase);
  if (b.wild) {
    b.h = b.lo + (1 - b.lo) * ease(seg(p, 0, 0.12)) * (1 - ease(seg(p, 0.86, 0.97)));
    b.wv = seg(p, 0.12, 0.36) * (1 - seg(p, 0.7, 0.86));
  } else {
    const r = b.rise, e = p < r ? p / r : p < r + b.duty ? 1 : p < 2 * r + b.duty ? 1 - (p - r - b.duty) / r : 0;
    b.h = b.lo + (1 - b.lo) * ease(e); b.wv = 0;
  }
  const L = R.live, S = R.stat;
  if (b.wild) { b.wv *= L.wild; if (L.bloom > 0) { b.h = Math.max(b.h, L.bloom); b.wv = Math.max(b.wv, L.bloom); } S.w += b.wv; S.nw++; }
  b.h *= L.height * (1 - 0.4 * L.bump);
  S.h += b.h; S.n++;
}

export function makeBuilding(x0, y0, x1, y1, dist, rnd, o = {}) {
  const b = { x0, y0, x1, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0, roof: [], tiers: null, wild: null, h: 0, wv: 0, zt: 0 };
  b.R = Math.min(b.w, b.d) / 2; b.seed = (rnd() * 2147483647) | 0;
  b.period = lerp(16, 64, rnd()); b.phase = rnd(); b.rise = lerp(0.14, 0.24, rnd()); b.duty = lerp(0.15, 0.45, rnd());
  b.lo = rnd() < 0.35 ? 0 : rnd() * 0.55;
  b.shade = [0, 1, 2, 2, 3, 3, 4, 5, 7, 2][(rnd() * 10) | 0];
  b.win = { style: (rnd() * 7) | 0, fh: lerp(2.6, 3.8, rnd()), pitch: lerp(2.4, 4.6, rnd()), seed: b.seed & 0xffff, blink: lerp(3, 9, rnd()) };
  b.p = [rnd(), rnd(), rnd(), rnd()]; b.sub = (rnd() * 1000) | 0; b.ws = 1;
  let kind = o.kind;
  if (!kind) {
    if (b.R > 4 && rnd() < (o.wild ?? R.wildP)) { kind = R.Wd.wildBase || 'tower1'; b.wild = R.only || o.pick || pickWild(rnd); }
    else {
      kind = wpick(rnd, distTable(dist));
      const r = b.R, lg = Math.max(b.w, b.d), ar = lg / (2 * r);
      if (kind === 'house' && (r > 9 || lg > 24)) kind = 'shed';
      if ((kind === 'round' || kind === 'tank' || kind === 'pagoda' || kind === 'wtower' || kind === 'mast') && (ar > 1.5 || r < 3.5)) kind = 'tower1';
      if (kind === 'tank' && r < 7) kind = 'round';
      if (kind === 'wtower' && r > 6) kind = 'round';
      if ((kind === 'spire' || kind === 'stack' || kind === 'shed') && r < 4.5) kind = 'house';
      if (kind === 'ptree' && r > 5) kind = 'lot';
      const K = KINDS[kind]; if (K.fit && !K.fit(r, lg, ar)) kind = R.Wd.fallback ? R.Wd.fallback(dist, r, lg, ar) : dist === 0 && r <= 9 ? 'house' : 'tower1';
      const O = R.onlyKind && KINDS[R.onlyKind]; if (O && (!O.fit || O.fit(r, lg, ar))) kind = R.onlyKind;
    }
  }
  if (b.wild) {
    b.ws = Math.max(1, 8.5 / b.R) * (o.ws || 1); b.lo = lerp(0.3, 0.6, rnd()); b.period = lerp(40, 76, rnd());
  }
  b.kind = kind; KINDS[kind].make(b, rnd, dist, o);
  if (b.wild) { b.roof = []; b.mode = 0; b.slide = 0; }
  const ch = R.ch; b.period *= ch.tempo;
  if (ch.wave && !b.wild && !o.kind) {
    // this city moves in waves: phase follows position
    const q = ch.wave === 1 ? (b.mx * ch.wdx + b.my * ch.wdy) / ch.waveLen : ch.wave === 2 ? Math.hypot(b.mx - ch.wcx, b.my - ch.wcy) / ch.waveLen : (Math.floor((b.mx / ch.waveLen) * 4) + Math.floor((b.my / ch.waveLen) * 4)) * 0.5;
    b.period = ch.wavePeriod; b.rise = 0.2; b.duty = ch.waveDuty; b.phase = fract(1000 - q + (rnd() - 0.5) * 0.05);
  }
  if (R.Wd.post) R.Wd.post(b, rnd, dist, o);
  return b;
}

export function drawBuilding(b) {
  if (b.seq) {
    // a lot that lives through history: each time it sinks to the ground it comes back as the next era's building
    const n = b.seq.length, k = Math.floor(R.t / b.period + b.phase);
    b = b.seq[((k % n) + n) % n];
  }
  life(b, R.t);
  const W = b.wild && WILD[b.wild];
  if (W && W.pre) { W.draw(b, 0, b.wv, R.t); return; }
  KINDS[b.kind].draw(b);
  if (W && b.wv > 0.002) W.draw(b, b.zt, b.wv, R.t);
}

// ---- towers ------------------------------------------------------------------
function mkTower(b, rnd, dist, n, o) {
  const r = rnd();
  let H = b.wild ? lerp(12, 24, r) : dist === 0 ? lerp(5, 11, r) : dist === 1 ? lerp(8, 34, r * r) : lerp(16, 92, r * r);
  if (o && o.H) H = o.H;
  b.H = Math.min(H, b.R * 9 + 6);
  n = b.wild ? 1 : Math.min(n, b.R > 6 ? 4 : b.R > 4 ? 2 : 1); if (b.H < 14) n = 1;
  b.tiers = []; const wts = []; let tot = 0, z = 0, ins = 0;
  for (let i = 0; i < n; i++) { const w = lerp(0.6, 1.4, rnd()) * (n - i * 0.5); wts.push(w); tot += w; }
  for (let i = 0; i < n; i++) {
    const h = (b.H * wts[i]) / tot;
    b.tiers.push({ z0: z, h, in: ins, top: rnd() < 0.14 ? [7, 9, 2, 1][(rnd() * 4) | 0] : 0 });
    z += h; ins = Math.min(b.R - 1.8, ins + lerp(0.7, Math.max(0.8, b.R * 0.28), rnd()));
  }
  b.mode = n > 1 && rnd() < 0.4 ? 1 : 0; b.slide = n > 1 && rnd() < 0.18 ? lerp(0.8, 2.2, rnd()) : 0;
  const T = b.tiers[n - 1];
  genRoof(b, b.x0 + T.in, b.y0 + T.in, b.x1 - T.in, b.y1 - T.in, rnd);
}

function genRoof(b, x0, y0, x1, y1, rnd) {
  const w = x1 - x0, d = y1 - y0, m = Math.min(w, d);
  b.par = rnd() < 0.7 && m > 5; b.roof = [];
  if (m < 4) return;
  const n = Math.min(6, ((rnd() * 3.2) | 0) + (((w * d) / 260) | 0));
  for (let i = 0; i < n; i++) {
    let ty = wpick(rnd, { hut: 3, tank: 2, ant: 2.5, ac: 2, sign: 1.5, heli: 0.5, sky: 1.5, garden: 0.8 });
    if (ty === 'heli' && m < 11) ty = 'hut';
    if (ty === 'sign' && w < 8) ty = 'ant';
    let x = lerp(x0 + 1.8, x1 - 1.8, rnd()), y = lerp(y0 + 1.8, y1 - 1.8, rnd());
    if (ty === 'sign') { y = y0 + 0.6; x = lerp(x0 + 3, x1 - 3, rnd()); }
    if (ty === 'heli') { x = (x0 + x1) / 2; y = (y0 + y1) / 2; }
    b.roof.push({ ty, x, y, s: lerp(0.75, 1.25, rnd()), a: rnd(), k: (ty === 'heli' || ty === 'sky' ? 1e6 : 0) + x * R.sin + y * R.cos });
  }
  b.roof.sort((p, q) => q.k - p.k);
}

export function drawTower(b, zl = 0, xo = 0) {
  const n = b.tiers.length, sink = (1 - b.h) * b.H;
  let zp = 0, sl = 0;
  for (let i = 0; i < n; i++) {
    const T = b.tiers[i]; let a, z;
    if (b.mode === 0) {
      a = Math.max(0, T.z0 - sink); z = Math.max(0, T.z0 + T.h - sink);
      if (i === n - 1) z = Math.max(z, a + 0.35); else if (z <= 0.05) continue;
    } else { a = zp; z = a + Math.max(T.h * ease(clamp(b.h * n - i)), 0.35); }
    sl = b.slide && i ? (Math.sin(R.t * 0.25 + b.seed + i) * b.slide * b.h * i) / (n - 1) : 0;
    box(b.x0 + T.in + xo + sl, b.y0 + T.in, b.x1 - T.in + xo + sl, b.y1 - T.in, a + zl, z + zl, { shade: b.shade, seed: b.seed + i, top: T.top });
    winBatch(a + zl, z + zl, b.win);
    zp = z;
  }
  b.zt = zp + zl; b.rox = xo + sl;
}

function drawRoof(b) {
  const z = b.zt, xo = b.rox || 0, c = R.ctx;
  const p0 = proj(b.mx + xo, b.my, z), s0 = p0[2];
  if (s0 < 1.75 * R.u) return;
  const fine = s0 > 2.3 * R.u;
  if (b.par && fine) {
    const i = b.tiers[b.tiers.length - 1].in + 0.6;
    c.lineWidth = R.lw * 0.55; planePath(b.x0 + i + xo, b.y0 + i, b.x1 - i + xo, b.y1 - i, z); c.stroke(); c.lineWidth = R.lw;
  }
  const pf = 0.3 + 0.7 * smooth(0.15, 0.7, b.h);
  for (const it of b.roof) {
    const x = it.x + xo, y = it.y, s = it.s;
    switch (it.ty) {
      case 'hut': box(x - 1.4 * s, y - 1.1 * s, x + 1.4 * s, y + 1.1 * s, z, z + 2.3 * pf, { shade: 2, seed: b.seed + 7 }); break;
      case 'tank': {
        if (fine) { const p = proj(x, y, z); c.beginPath(); c.moveTo(p[0] - 0.9 * s * p[2], p[1]); c.lineTo(p[0] - 0.9 * s * p[2], p[1] - pf * p[2]); c.moveTo(p[0] + 0.9 * s * p[2], p[1]); c.lineTo(p[0] + 0.9 * s * p[2], p[1] - pf * p[2]); c.stroke(); }
        cyl(x, y, 1.15 * s, z + 0.6 * pf, z + 2.7 * pf, { cone: 0.7 * pf, shade: 1 }); break;
      }
      case 'ant': {
        const p = proj(x, y, z), h = (4 + it.a * 7) * pf * p[2];
        c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - h);
        if (fine) for (let j = 0; j < 3; j++) { const f = 0.55 + j * 0.17, w = (1.2 - j * 0.35) * p[2]; c.moveTo(p[0] - w, p[1] - h * f); c.lineTo(p[0] + w, p[1] - h * f); }
        if (it.a > 0.6) { c.moveTo(p[0] + 2 * p[2], p[1] - h * 0.4); c.arc(p[0] + 1.1 * p[2], p[1] - h * 0.4, 0.9 * p[2], 0, TAU); }
        c.stroke(); break;
      }
      case 'ac': box(x - 0.9, y - 0.6, x + 0.9, y + 0.6, z, z + 0.9, null); if (fine) box(x + 1.4, y - 0.6, x + 3.2, y + 0.6, z, z + 0.9, null); break;
      case 'sign': {
        const p = proj(x, y, z); c.beginPath(); c.moveTo(p[0] - 1.6 * s * p[2], p[1]); c.lineTo(p[0] - 1.6 * s * p[2], p[1] - pf * p[2]); c.moveTo(p[0] + 1.6 * s * p[2], p[1]); c.lineTo(p[0] + 1.6 * s * p[2], p[1] - pf * p[2]); c.stroke();
        box(x - 2.4 * s, y - 0.2, x + 2.4 * s, y + 0.2, z + pf, z + 3.8 * pf, { seed: b.seed + 3 });
        if (fine && B.vis[0]) {
          c.lineWidth = R.lw * 0.6; c.beginPath();
          for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const q = facePt(0, 0.1 + i * 0.115, 0.3 + r * 0.38 + (hash(b.seed, i, r) - 0.5) * 0.3); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }
          c.stroke(); c.lineWidth = R.lw;
        }
        break;
      }
      case 'heli': {
        c.lineWidth = R.lw * 0.6; gcircle(x, y, 3 * s, z); c.stroke();
        if (fine) { const a = proj(x - 1, y - 1.2, z), d = proj(x - 1, y + 1.2, z), e = proj(x + 1, y - 1.2, z), f = proj(x + 1, y + 1.2, z), g = proj(x - 1, y, z), h = proj(x + 1, y, z); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.moveTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.moveTo(g[0], g[1]); c.lineTo(h[0], h[1]); c.stroke(); }
        c.lineWidth = R.lw; break;
      }
      case 'sky': { c.lineWidth = R.lw * 0.6; planePath(x - 1.5 * s, y - s, x + 1.5 * s, y + s, z); c.stroke(); if (fine) { const a = proj(x, y - s, z), d = proj(x, y + s, z); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.stroke(); } c.lineWidth = R.lw; break; }
      case 'garden': { const p = proj(x, y, z); puff(p[0], p[1] - 1.1 * p[2] * pf, 1.7 * s * p[2] * pf, b.seed + 5); fs(); if (fine) { puff(p[0] + 2 * p[2], p[1] - 0.8 * p[2] * pf, 1.2 * s * p[2] * pf, b.seed + 9, 6); fs(); } break; }
    }
  }
}

// little manga motion marks: dust at the base, speed ticks above a rising roof
function dust(b) {
  const v = b.h - (b.ph ?? b.h); b.ph = b.h;
  if (Math.abs(v) < 3e-4) return;
  const p = proj(b.mx, b.my, b.zt); if (p[2] < 2.3 * R.u) return;
  const c = R.ctx, tk = Math.floor(R.t * 7), s = p[2];
  c.lineWidth = R.lw * 0.55; c.beginPath();
  const cn = [b.x0, b.y0, b.x1, b.y0, b.x0, b.y1];
  for (let k = 0; k < 6; k += 2) {
    const q = proj(cn[k], cn[k + 1], 0), r = (0.5 + hash(b.seed, tk, k) * 1.0) * s, ox = (hash(b.seed, tk, k + 5) - 0.5) * 3 * s;
    c.moveTo(q[0] + ox + r, q[1]); c.arc(q[0] + ox, q[1], r, 0, PI, true);
  }
  if (v > 0) for (let j = -1; j <= 1; j++) { const x = p[0] + j * b.R * 0.5 * s, y = p[1] - (2 + hash(b.seed, tk, j + 9) * 2) * s; c.moveTo(x, y); c.lineTo(x, y - (1.5 + hash(b.seed, tk, j + 3) * 2.5) * s); }
  c.stroke(); c.lineWidth = R.lw;
}

function towerFull(b) { drawTower(b); drawRoof(b); dust(b); }
function winAll(b, z0, z1, wn) { winBatch(z0, z1, wn || b.win); }

// small park / street tree, upright billboard
export function treeSmall(x, y, S, seed, k, g) {
  const c = R.ctx; local(x, y, 0);
  if (R.ls * S < 1.2 * R.u) { unlocal(); return; }
  const sw = Math.sin(R.t * 0.9 + seed) * 0.05 * S;
  c.lineWidth = S * 0.13; c.beginPath(); c.moveTo(0, 0); c.lineTo(sw, S * 1.2 * g); c.stroke(); c.lineWidth = R.lw / R.ls;
  if (k === 1) {
    for (let i = 0; i < 3; i++) { const yb = S * (0.6 + i * 0.75) * g, w = S * (0.95 - i * 0.22) * g; c.beginPath(); c.moveTo(-w + sw, yb); c.lineTo(sw * 1.5, yb + S * 1.25 * g); c.lineTo(w + sw, yb); c.closePath(); fs(); }
  } else {
    puff(sw, S * 1.85 * g, S * 0.95 * g, seed, k === 2 ? 5 : 7, k === 2 ? 0.8 : 1); fs();
    c.beginPath(); c.arc(sw + S * 0.15 * g, S * 1.7 * g, S * 0.45 * g, -1.3, 0.2); c.stroke();
  }
  unlocal();
}

const PW = { style: 0, fh: 2, pitch: 1.7, seed: 1, blink: 5 };
const CW = { style: 6, fh: 4.6, pitch: 3, seed: 1, blink: 5 };

const KINDS = {
  tower1: { make: (b, r, d, o) => mkTower(b, r, d, 1, o), draw: towerFull },
  towerN: { make: (b, r, d, o) => mkTower(b, r, d, 2 + ((r() * 3) | 0), o), draw: towerFull },

  house: {
    make(b, rnd) {
      b.wall = lerp(2.6, 5.2, rnd()) * (rnd() < 0.25 ? 1.6 : 1); b.ax = b.w >= b.d ? 0 : 1;
      const len = Math.max(b.w, b.d);
      b.rh = clamp(b.R * lerp(0.45, 0.8, rnd()), 1.4, 4.5); b.hip = rnd() < 0.3 ? Math.min(len / 2, b.R * lerp(0.6, 1, rnd())) : 0;
      b.H = b.wall + b.rh; b.tiles = rnd() < 0.65 ? 2 + ((rnd() * 2) | 0) : 0; b.rs = [0, 2, 2, 5, 1, 4, 7, 6][(rnd() * 8) | 0];
      b.win.style = rnd() < 0.5 ? 1 : 0; b.win.fh = 2.6;
    },
    draw(b) {
      const zw = 0.25 + b.wall * b.h, e = 0.45 + 0.55 * b.h;
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { shade: b.shade, seed: b.seed }); winAll(b, 0, zw);
      roof(b.x0 - 0.4, b.y0 - 0.4, b.x1 + 0.4, b.y1 + 0.4, zw, b.rh * e, b.ax, b.hip, { shade: b.rs, tiles: b.tiles });
      b.zt = zw + b.rh * e; dust(b);
    },
  },

  shed: {
    make(b, rnd) {
      b.wall = lerp(4, 8, rnd()); b.ax = b.w >= b.d ? 0 : 1;
      b.n = Math.max(2, Math.round(Math.max(b.w, b.d) / lerp(4.5, 7, rnd()))); b.rh = lerp(1.4, 2.4, rnd());
      b.H = b.wall + b.rh; b.rs = [2, 2, 5, 1][(rnd() * 4) | 0]; b.win.style = 2;
    },
    draw(b) {
      const zw = 0.3 + b.wall * b.h, e = 0.4 + 0.6 * b.h, n = b.n;
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { shade: b.shade, seed: b.seed }); winAll(b, 0, zw);
      for (let ii = 0; ii < n; ii++) {
        if (b.ax === 0) { const i = R.cx < b.mx ? n - 1 - ii : ii, sl = b.w / n; roof(b.x0 + i * sl, b.y0, b.x0 + (i + 1) * sl, b.y1, zw, b.rh * e, 1, 0, { shade: b.rs }); }
        else { const i = R.cy < b.my ? n - 1 - ii : ii, sl = b.d / n; roof(b.x0, b.y0 + i * sl, b.x1, b.y0 + (i + 1) * sl, zw, b.rh * e, 0, 0, { front: b.rs === 1 ? 9 : 0, shade: b.rs }); }
      }
      b.zt = zw + b.rh * e; dust(b);
    },
  },

  round: {
    make(b, rnd, dist) {
      const r = rnd(); b.H = Math.min(dist === 2 ? lerp(14, 72, r * r) : lerp(7, 28, r), b.R * 9 + 6);
      b.rad = b.R - 0.4; b.topk = (rnd() * 4) | 0; b.ant = rnd() < 0.5;
    },
    draw(b) {
      const z = Math.max(0.35, b.H * b.h), pf = 0.3 + 0.7 * b.h, c = R.ctx;
      const q = cyl(b.mx, b.my, b.rad, 0, z, { shade: b.shade, rings: Math.min(14, Math.floor(z / b.win.fh)), fh: b.win.fh, dome: b.topk === 2 ? b.rad * 0.75 * pf : 0, cone: b.topk === 3 ? b.rad * 1.3 * pf : 0 });
      b.zt = z + (b.topk === 2 ? b.rad * 0.75 * pf : b.topk === 3 ? b.rad * 1.3 * pf : 0);
      if (b.topk < 2 && q[3] > 4 * R.u) { c.lineWidth = R.lw * 0.55; c.beginPath(); c.ellipse(q[0], q[1], q[3] * 0.72, q[4] * 0.72, 0, 0, TAU); c.stroke(); c.lineWidth = R.lw; }
      if (b.ant) { const y = q[1] - (b.zt - z) * q[2]; c.beginPath(); c.moveTo(q[0], y); c.lineTo(q[0], y - 6 * pf * q[2]); c.stroke(); }
      dust(b);
    },
  },

  // telescoping gas holder inside its guide frame
  tank: {
    make(b, rnd) { b.rad = b.R - 1.3; b.lh = lerp(4, 7, rnd()); b.H = b.lh * 3; },
    draw(b) {
      const c = R.ctx, n = 10, pc = proj(b.mx, b.my, 0), posts = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; posts.push(proj(b.mx + Math.cos(a) * (b.rad + 0.9), b.my + Math.sin(a) * (b.rad + 0.9), 0)); }
      const post = (far) => { c.lineWidth = R.lw * 0.7; c.beginPath(); for (const p of posts) if ((p[1] < pc[1]) === far) { c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - b.H * p[2]); } c.stroke(); c.lineWidth = R.lw; };
      post(true);
      let z = 0;
      for (let i = 0; i < 3; i++) {
        const e = ease(clamp(b.h * 3 - i)); if (e <= 0.01 && i) break;
        const last = i === 2 || ease(clamp(b.h * 3 - i - 1)) <= 0.01, r = b.rad - i * 0.7, h = Math.max(0.3, b.lh * e);
        cyl(b.mx, b.my, r, z, z + h, { shade: i ? 1 : b.shade || 2, dome: last ? r * 0.22 : 0 }); z += h;
      }
      post(false);
      c.lineWidth = R.lw * 0.7; gcircle(b.mx, b.my, b.rad + 0.9, b.H); c.stroke(); c.lineWidth = R.lw;
      b.zt = z;
    },
  },

  pagoda: {
    make(b, rnd) { b.n = 3 + ((rnd() * 3) | 0); b.th = lerp(3.2, 4.6, rnd()); b.H = b.n * b.th; b.hs = Math.min(b.R, 9); b.rs = [2, 5, 4, 6][(rnd() * 4) | 0]; },
    draw(b) {
      const c = R.ctx; let z = 0, ap = null;
      for (let i = 0; i < b.n; i++) {
        const e = ease(clamp(b.h * b.n - i)); if (e <= 0.01 && i) break;
        const hs = b.hs * (0.62 - 0.08 * i), bh = b.th * 0.55 * e + 0.15;
        box(b.mx - hs, b.my - hs, b.mx + hs, b.my + hs, z, z + bh, { shade: b.shade, seed: b.seed + i }); winAll(b, z, z + bh, PW);
        const ro = hs + b.hs * 0.3;
        ap = roof(b.mx - ro, b.my - ro, b.mx + ro, b.my + ro, z + bh, b.th * 0.5 * e + 0.1, 0, ro, { shade: b.rs });
        z += bh + b.th * 0.28 * e;
      }
      if (ap) { const h = 3.6 * b.h * ap[2]; c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(ap[0], ap[1] - h); for (let j = 1; j <= 3; j++) { c.moveTo(ap[0] - 0.5 * ap[2], ap[1] - h * j * 0.25); c.lineTo(ap[0] + 0.5 * ap[2], ap[1] - h * j * 0.25); } c.stroke(); }
      b.zt = z + b.th * 0.3; dust(b);
    },
  },

  // church / clock tower with a nave
  spire: {
    make(b, rnd) {
      b.ax = b.w >= b.d ? 0 : 1; b.side = Math.min(b.w, b.d); b.te = rnd() < 0.5; b.H = lerp(16, 34, rnd());
      b.wall = lerp(5, 8, rnd()); b.clock = rnd() < 0.65; b.nave = Math.max(b.w, b.d) > b.side * 1.5; b.win.style = 0; b.win.fh = 4;
    },
    draw(b) {
      const c = R.ctx, sd = b.side, ax = b.ax;
      const a0 = ax ? b.y0 : b.x0, a1 = ax ? b.y1 : b.x1, sp = b.nave ? (b.te ? a0 + sd : a1 - sd) : a1;
      const cam = ax ? R.cy : R.cx;
      const nave = () => {
        if (!b.nave) return;
        const n0 = b.te ? sp : a0, n1 = b.te ? a1 : sp, zw = 0.3 + b.wall * b.h;
        const x0 = ax ? b.x0 + 0.6 : n0, x1 = ax ? b.x1 - 0.6 : n1, y0 = ax ? n0 : b.y0 + 0.6, y1 = ax ? n1 : b.y1 - 0.6;
        box(x0, y0, x1, y1, 0, zw, { shade: b.shade, seed: b.seed }); winAll(b, 0, zw);
        roof(x0 - 0.3, y0 - 0.3, x1 + 0.3, y1 + 0.3, zw, sd * 0.32 * (0.4 + 0.6 * b.h), ax, 0, { shade: 2, tiles: 2 });
      };
      const tower = () => {
        const t0 = b.nave ? (b.te ? a0 : sp) : (a0 + a1 - sd) / 2, zt = 0.4 + b.H * b.h;
        const x0 = ax ? b.x0 : t0, y0 = ax ? t0 : b.y0;
        box(x0, y0, x0 + sd, y0 + sd, 0, zt, { shade: b.shade || 2, seed: b.seed + 1 }); CW.pitch = sd * 0.45; winAll(b, 0, zt - sd, CW);
        if (b.clock && zt > sd * 1.3) for (const k of [0, 3]) if (B.vis[k]) {
          const P = facePt(k, 0.5, 1 - (sd * 0.55) / zt), r = sd * 0.3 * P[2];
          c.beginPath(); c.ellipse(P[0], P[1], r * (k ? 0.75 : 1), r, 0, 0, TAU); fs();
          const a1_ = R.t * 0.25 + b.seed, a2 = R.t * 0.02 + b.seed;
          c.beginPath(); c.moveTo(P[0], P[1]); c.lineTo(P[0] + Math.sin(a1_) * r * 0.75 * (k ? 0.75 : 1), P[1] - Math.cos(a1_) * r * 0.75); c.moveTo(P[0], P[1]); c.lineTo(P[0] + Math.sin(a2) * r * 0.5 * (k ? 0.75 : 1), P[1] - Math.cos(a2) * r * 0.5); c.stroke();
        }
        const rh = sd * 1.4 * (0.25 + 0.75 * b.h), ap = roof(x0 - 0.3, y0 - 0.3, x0 + sd + 0.3, y0 + sd + 0.3, zt, rh, 0, sd / 2 + 0.3, { shade: 4 });
        c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(ap[0], ap[1] - 2.6 * ap[2]); c.moveTo(ap[0] - 0.8 * ap[2], ap[1] - 1.7 * ap[2]); c.lineTo(ap[0] + 0.8 * ap[2], ap[1] - 1.7 * ap[2]); c.stroke();
        b.zt = zt + rh;
      };
      const towerNear = b.te ? cam < sp : cam >= sp;
      if (towerNear) { nave(); tower(); } else { tower(); nave(); }
      dust(b);
    },
  },

  // factory with a smoking chimney
  stack: {
    make(b, rnd) {
      b.wall = lerp(5, 9, rnd()); b.ch = lerp(18, 32, rnd()); b.cr = lerp(1.1, 1.7, rnd()); b.H = b.ch;
      b.qx = b.x0 + b.w * lerp(0.6, 0.8, rnd()); b.qy = b.y0 + b.d * lerp(0.6, 0.8, rnd()); b.win.style = 2;
    },
    draw(b) {
      const c = R.ctx, zw = 0.3 + b.wall * b.h, zc = zw + (b.ch - b.wall) * ease(seg(b.h, 0.15, 1)) + 0.3;
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { shade: b.shade, seed: b.seed }); winAll(b, 0, zw);
      const q = cyl(b.qx, b.qy, b.cr, zw, zc, { r1: b.cr * 0.7, shade: 2, rings: 2, fh: (zc - zw) / 3.01 });
      b.zt = zc;
      const a = smooth(0.55, 0.9, b.h);
      if (a > 0 && q[2] > 1.7 * R.u) {
        for (let j = 5; j >= 0; j--) {
          const age = fract(R.t * 0.085 + j / 6 + b.p[0]), s = q[2];
          c.globalAlpha = 1 - age * age;
          puff(q[0] + (age * age * 24 + Math.sin(age * 9 + j) * 1.5) * s, q[1] - (1 + age * 22) * s, (1 + age * 4.4) * s * a, b.seed + j, 6); fs();
        }
        c.globalAlpha = 1;
      }
      dust(b);
    },
  },

  // construction site with a slewing crane
  site: {
    make(b, rnd, dist) { b.H = lerp(12, dist === 2 ? 46 : 26, rnd()); b.fh = 3.4; b.jl = b.R * lerp(1.3, 2, rnd()) + 4; b.win.style = 4; b.win.fh = 3.4; },
    draw(b) {
      const c = R.ctx, z = b.H * b.h, fh = b.fh;
      const zc = Math.max(0.3, Math.floor(Math.max(0, z - fh * 1.5) / fh) * fh), z2 = Math.max(zc, Math.floor(z / fh) * fh);
      box(b.x0, b.y0, b.x1, b.y1, 0, zc, { shade: b.shade ? 2 : 0, seed: b.seed }); winAll(b, 0, zc);
      c.lineWidth = R.lw * 0.7;
      if (z2 > zc) {
        c.beginPath();
        const xs = [b.x0, b.mx, b.x1], ys = [b.y0, b.my, b.y1];
        for (const x of xs) for (const y of ys) { if (x === b.mx && y === b.my) continue; const p = proj(x, y, zc), q = proj(x, y, z2); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
        c.stroke();
        for (let zz = zc + fh; zz <= z2 + 0.01; zz += fh) { planePath(b.x0, b.y0, b.x1, b.y1, zz); c.stroke(); }
      }
      const qx = b.x1 - 1.3, qy = b.y1 - 1.3, zm = z2 + 3 + 7 * smooth(0, 0.3, b.h), a = R.t * 0.22 * (b.sub & 1 ? 1 : -1) + b.p[0] * 6, ca = Math.cos(a), sa = Math.sin(a);
      const P0 = proj(qx, qy, zc), P1 = proj(qx, qy, zm), tip = proj(qx + ca * b.jl, qy + sa * b.jl, zm), tail = proj(qx - ca * b.jl * 0.35, qy - sa * b.jl * 0.35, zm), ap = proj(qx, qy, zm + 2.6);
      const hk = 0.45 + 0.3 * Math.sin(R.t * 0.13 + b.seed), hl = 4 + 3 * Math.sin(R.t * 0.5 + b.seed);
      const h0 = proj(qx + ca * b.jl * hk, qy + sa * b.jl * hk, zm), w = 0.35 * P0[2];
      c.beginPath();
      c.moveTo(P0[0] - w, P0[1]); c.lineTo(P1[0] - w, P1[1]); c.moveTo(P0[0] + w, P0[1]); c.lineTo(P1[0] + w, P1[1]);
      if (P0[2] > 2.3 * R.u) { const n = Math.ceil((zm - zc) / 1.6); for (let i = 0; i < n; i++) { const y0 = lerp(P0[1], P1[1], i / n), y1 = lerp(P0[1], P1[1], (i + 1) / n), sg = i & 1 ? 1 : -1; c.moveTo(P0[0] - w * sg, y0); c.lineTo(P0[0] + w * sg, y1); } }
      c.moveTo(tail[0], tail[1]); c.lineTo(tip[0], tip[1]); c.moveTo(tail[0], tail[1]); c.lineTo(ap[0], ap[1]); c.lineTo(tip[0], tip[1]); c.moveTo(P1[0], P1[1]); c.lineTo(ap[0], ap[1]);
      c.moveTo(h0[0], h0[1]); c.lineTo(h0[0], h0[1] + hl * h0[2]);
      c.stroke(); c.lineWidth = R.lw;
      c.fillStyle = R.ink; c.fillRect(tail[0] - 0.7 * tail[2], tail[1], 1.4 * tail[2], 1.1 * tail[2]);
      c.beginPath(); c.rect(h0[0] - 0.8 * h0[2], h0[1] + hl * h0[2], 1.6 * h0[2], 1.2 * h0[2]); fs();
      b.zt = z2; dust(b);
    },
  },

  // lattice radio tower with a blinking beacon
  mast: {
    make(b, rnd, dist) { b.H = lerp(28, dist === 2 ? 78 : 48, rnd()); b.bw = Math.min(b.R * 0.85, 7); },
    draw(b) {
      const c = R.ctx, hg = Math.max(0.6, b.H * b.h), bw = b.bw;
      box(b.mx - bw * 0.4, b.my - bw * 0.4, b.mx + bw * 0.4, b.my + bw * 0.4, 0, 1.2 + 1.2 * b.h, { shade: 2, seed: b.seed });
      local(b.mx, b.my, 0);
      const W = (f) => bw * (0.9 * (1 - f) * (1 - f) + 0.07), n = Math.max(2, Math.ceil(hg / 4.5));
      c.beginPath();
      for (let sg = -1; sg <= 1; sg += 2) { c.moveTo(sg * W(0), 0); for (let i = 1; i <= 10; i++) c.lineTo(sg * W(i / 10), (hg * i) / 10); }
      c.stroke();
      if (R.ls > 1.9 * R.u) {
        c.lineWidth = (R.lw * 0.55) / R.ls; c.beginPath();
        for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, w0 = W(f0), w1 = W(f1); c.moveTo(-w0, hg * f0); c.lineTo(w1, hg * f1); c.moveTo(w0, hg * f0); c.lineTo(-w1, hg * f1); c.moveTo(-w1, hg * f1); c.lineTo(w1, hg * f1); }
        c.stroke(); c.lineWidth = R.lw / R.ls;
      }
      for (const f of [0.33, 0.62]) { const w = W(f) + 0.5; c.beginPath(); c.rect(-w, hg * f, 2 * w, 0.9); fs(); }
      const at = hg + 7 * b.h;
      c.beginPath(); c.moveTo(0, hg); c.lineTo(0, at); c.stroke();
      if (fract(R.t * 0.7 + b.phase) < 0.5) { c.beginPath(); c.arc(0, at, 0.55, 0, TAU); c.fillStyle = R.red; c.fill(); }
      unlocal(); b.zt = hg;
    },
  },

  wtower: {
    make(b, rnd) { b.lg = lerp(5, 9, rnd()); b.rad = Math.min(b.R - 0.4, 3.2); b.H = b.lg + 4; },
    draw(b) {
      const c = R.ctx, zb = 0.2 + b.lg * b.h, r = b.rad * 0.7;
      c.beginPath();
      for (const [dx, dy] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { const p = proj(b.mx + dx, b.my + dy, 0); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - zb * p[2]); }
      const a = proj(b.mx - r, b.my - r, 0), d = proj(b.mx + r, b.my - r, 0); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1] - zb * d[2]); c.moveTo(d[0], d[1]); c.lineTo(a[0], a[1] - zb * a[2]);
      c.stroke();
      cyl(b.mx, b.my, b.rad, zb, zb + 3.4, { cone: 1.4, shade: 2, rings: 1, fh: 1.7 }); b.zt = zb + 4.8;
    },
  },

  // vacant lot: parking stripes, weeds, or a pocket garden
  lot: {
    make(b, rnd) { b.H = 1; b.lk = (rnd() * 3) | 0; b.tr = []; if (b.lk === 2) for (let i = 0; i < 3; i++) b.tr.push([lerp(b.x0 + 1, b.x1 - 1, rnd()), lerp(b.y0 + 1, b.y1 - 1, rnd()), lerp(1.4, 2.6, rnd()), (rnd() * 3) | 0]); b.tr.sort((p, q) => q[0] * R.sin + q[1] * R.cos - p[0] * R.sin - p[1] * R.cos); },
    draw(b) {
      const c = R.ctx; c.lineWidth = R.lw * 0.55;
      if (b.lk === 0) {
        planePath(b.x0, b.y0, b.x1, b.y1, 0); c.stroke(); c.beginPath();
        for (let x = b.x0 + 2.4; x < b.x1 - 1; x += 2.4) { const p = proj(x, b.y0, 0), q = proj(x, b.y0 + Math.min(4.5, b.d * 0.4), 0); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
        c.stroke();
      } else if (b.lk === 1) { planePath(b.x0, b.y0, b.x1, b.y1, 0); tone(5, 0, 0); c.stroke(); }
      c.lineWidth = R.lw;
      for (const t of b.tr) treeSmall(t[0], t[1], t[2], b.seed + t[3], t[3], 0.4 + 0.6 * b.h);
      b.zt = 0;
    },
  },

  ptree: { make(b, rnd) { b.H = 1; b.tk = (rnd() * 3) | 0; b.lo = lerp(0.2, 0.6, rnd()); }, draw(b) { treeSmall(b.mx, b.my, b.R, b.seed, b.tk, 0.35 + 0.65 * b.h); b.zt = 0; } },

  fountain: {
    make(b) { b.rad = b.R; b.H = 1; b.lo = 0.2; },
    draw(b) {
      const c = R.ctx; cyl(b.mx, b.my, b.rad, 0, 0.7, {});
      c.lineWidth = R.lw * 0.55;
      for (let i = 0; i < 2; i++) { gcircle(b.mx, b.my, b.rad * 0.9 * fract(R.t * 0.18 + i * 0.5), 0.7); c.stroke(); }
      c.lineWidth = R.lw;
      cyl(b.mx, b.my, b.rad * 0.14, 0.7, 0.9 + 2 * b.h, {});
      local(b.mx, b.my, 0.9 + 2 * b.h);
      c.setLineDash([0.7, 0.5]); c.lineDashOffset = -R.t * 3; c.beginPath();
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; c.moveTo(0, 0); c.quadraticCurveTo(Math.sin(a) * b.rad * 0.4, b.rad * 1.5 * b.h, Math.sin(a) * b.rad * 0.8, -1.5 * b.h); }
      c.stroke(); c.setLineDash([]); unlocal(); b.zt = 1;
    },
  },

  stadium: {
    make(b, rnd) { b.rad = b.R - 1; b.H = lerp(7, 12, rnd()); b.dome = rnd() < 0.45; b.lo = lerp(0.1, 0.4, rnd()); b.period = lerp(40, 70, rnd()); },
    draw(b) {
      const c = R.ctx, z = 0.4 + b.H * b.h;
      const q = cyl(b.mx, b.my, b.rad, 0, z, { shade: 2, rings: 2, fh: z / 3.01, r1: b.rad * (b.dome ? 1 : 1.07), dome: b.dome ? b.rad * 0.4 * (0.15 + 0.85 * b.h) : 0 });
      if (!b.dome) {
        const X = q[0], Y = q[1], rx = q[3], ry = q[4];
        c.lineWidth = R.lw * 0.55; c.beginPath();
        for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(X + ca * rx * 0.62, Y + sa * ry * 0.62 + ry * 0.12); c.lineTo(X + ca * rx * 0.97, Y + sa * ry * 0.97); }
        c.stroke(); c.lineWidth = R.lw;
        c.beginPath(); c.ellipse(X, Y + ry * 0.12, rx * 0.6, ry * 0.6, 0, 0, TAU); fs();
        c.lineWidth = R.lw * 0.55; c.beginPath(); c.ellipse(X, Y + ry * 0.12, rx * 0.4, ry * 0.4, 0, 0, TAU); c.moveTo(X + rx * 0.14, Y + ry * 0.12); c.ellipse(X, Y + ry * 0.12, rx * 0.14, ry * 0.14, 0, 0, TAU); c.stroke(); c.lineWidth = R.lw;
      }
      b.zt = z; dust(b);
    },
  },

  torii: {
    make(b) { b.H = 1; b.lo = 0.3; },
    draw(b) {
      const c = R.ctx; local(b.mx, b.my, 0);
      const S = b.R * (0.3 + 0.7 * b.h);
      c.beginPath(); c.rect(-S * 0.8, 0, S * 0.16, S * 1.7); c.rect(S * 0.64, 0, S * 0.16, S * 1.7); c.rect(-S, S * 1.2, S * 2, S * 0.13); fs(R.red);
      c.beginPath(); c.moveTo(-S * 1.25, S * 1.72); c.quadraticCurveTo(0, S * 1.6, S * 1.25, S * 1.72); c.lineTo(S * 1.2, S * 1.95); c.quadraticCurveTo(0, S * 1.8, -S * 1.2, S * 1.95); c.closePath(); fs(R.ink);
      unlocal(); b.zt = 0;
    },
  },
};

export { KINDS, DIST, mkTower, genRoof, drawRoof, dust, winAll, towerFull };
