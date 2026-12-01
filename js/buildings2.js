// Second building set: Showa-era Tokyo fixtures (bathhouses, danchi, rooftop amusements, ad balloons),
// Metabolist / Expo '70 pieces (capsule towers, space frames, spheres) and a few kinetic towers.
import { R, B, proj, box, winAll, roof, cyl, tone, local, unlocal, puff, planePath, gcircle, facePt, fs } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, back, hash } from './util.js';
import { KINDS, DIST, mkTower, drawRoof, dust, drawTower, towerFull, treeSmall } from './buildings.js';

// ---- shared bits ---------------------------------------------------------------
function smoke(X, Y, s, a, seed, ph, rise = 22) {
  const c = R.ctx; if (a <= 0 || s < 1.7 * R.u) return;
  for (let j = 5; j >= 0; j--) {
    const age = fract(R.t * 0.085 + j / 6 + ph);
    c.globalAlpha = 1 - age * age;
    puff(X + (age * age * 24 + Math.sin(age * 9 + j) * 1.5) * s, Y - (1 + age * rise) * s, (1 + age * 4.4) * s * a, seed + j, 6); fs();
  }
  c.globalAlpha = 1;
}

// tapered box (stone bases, plinths)
function frustum(x0, y0, x1, y1, ins, z0, z1, shade) {
  const c = R.ctx, bt = [proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y1, z0), proj(x0, y1, z0)];
  const tp = [proj(x0 + ins, y0 + ins, z1), proj(x1 - ins, y0 + ins, z1), proj(x1 - ins, y1 - ins, z1), proj(x0 + ins, y1 - ins, z1)];
  const vis = [R.cy < y0, R.cx > x1, R.cy > y1, R.cx < x0];
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath();
    if (pass) { c.moveTo(tp[0][0], tp[0][1]); for (let k = 1; k < 4; k++) c.lineTo(tp[k][0], tp[k][1]); c.closePath(); }
    for (let k = 0; k < 4; k++) if (vis[k] === !!pass) { const k2 = (k + 1) & 3; c.moveTo(tp[k][0], tp[k][1]); c.lineTo(bt[k][0], bt[k][1]); c.lineTo(bt[k2][0], bt[k2][1]); c.lineTo(tp[k2][0], tp[k2][1]); c.closePath(); }
    fs();
  }
  if (shade && vis[3]) { c.beginPath(); c.moveTo(tp[3][0], tp[3][1]); c.lineTo(bt[3][0], bt[3][1]); c.lineTo(bt[0][0], bt[0][1]); c.lineTo(tp[0][0], tp[0][1]); c.closePath(); tone(shade, bt[3][0], bt[3][1]); }
}

// ribbed barrel vault along axis ax, drawn as slices far to near
function vault(x0, y0, x1, y1, z, rr, ax, endTone) {
  const c = R.ctx, len = ax ? y1 - y0 : x1 - x0, hw = (ax ? x1 - x0 : y1 - y0) / 2, m = ax ? (x0 + x1) / 2 : (y0 + y1) / 2;
  const a0 = ax ? y0 : x0, nearLow = (ax ? R.cy : R.cx) < a0 + len / 2, ns = Math.max(2, Math.min(10, Math.round(len / 3.2))), N = 8;
  const arc = (s) => { const o = []; for (let j = 0; j <= N; j++) { const th = (j / N) * PI, of = -Math.cos(th) * hw, h = Math.sin(th) * rr; o.push(ax ? proj(m + of, s, z + h) : proj(s, m + of, z + h)); } return o; };
  const sF = nearLow ? a0 + len : a0, sN = nearLow ? a0 : a0 + len, F = arc(sF), Nn = arc(sN);
  c.beginPath(); c.moveTo(Nn[0][0], Nn[0][1]); for (let j = 1; j <= N; j++) c.lineTo(Nn[j][0], Nn[j][1]); for (let j = N; j >= 0; j--) c.lineTo(F[j][0], F[j][1]); c.closePath(); c.fillStyle = R.paper; c.fill();
  for (let i = 0; i <= ns; i++) {
    const A = i === 0 ? F : i === ns ? Nn : arc(lerp(sF, sN, i / ns));
    c.beginPath(); c.moveTo(A[0][0], A[0][1]); for (let j = 1; j <= N; j++) c.lineTo(A[j][0], A[j][1]);
    if (i === 0 || i === ns) { c.closePath(); fs(); if (i === ns && endTone) tone(endTone, A[0][0], A[0][1]); } else { c.fillStyle = R.paper; c.fill(); c.stroke(); }
  }
  c.beginPath(); c.moveTo(F[N / 2][0], F[N / 2][1]); c.lineTo(Nn[N / 2][0], Nn[N / 2][1]);
  const e = Nn[0][0] < Nn[N][0] ? 0 : N; c.moveTo(F[e][0], F[e][1]); c.lineTo(Nn[e][0], Nn[e][1]); c.moveTo(F[N - e][0], F[N - e][1]); c.lineTo(Nn[N - e][0], Nn[N - e][1]); c.stroke();
}

function wheel(x, y, z, Rw, g, seed, n = 10) {
  const c = R.ctx; local(x, y, z);
  const hub = Rw * 1.15, r = Rw * g, rot = R.t * 0.22 + seed;
  c.beginPath(); c.moveTo(-Rw * 0.55, 0); c.lineTo(0, hub); c.lineTo(Rw * 0.55, 0); c.moveTo(-Rw * 0.3, hub * 0.45); c.lineTo(Rw * 0.3, hub * 0.45); c.stroke();
  c.beginPath(); c.arc(0, hub, r, 0, TAU); c.moveTo(r * 0.88, hub); c.arc(0, hub, r * 0.88, 0, TAU);
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; c.moveTo(0, hub); c.lineTo(Math.cos(a) * r, hub + Math.sin(a) * r); }
  c.stroke();
  const gs = Math.max(0.5, r * 0.11);
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; c.beginPath(); c.rect(Math.cos(a) * r - gs, hub + Math.sin(a) * r - gs * 2.2, gs * 2, gs * 1.7); fs(i % 3 ? R.paper : R.ink); }
  c.beginPath(); c.arc(0, hub, r * 0.1, 0, TAU); fs();
  unlocal();
}

// tethered advertising balloon with a hanging banner
function balloon(x, y, z, hh, r, seed) {
  const c = R.ctx; local(x, y, z);
  if (R.ls * r < 1.3 * R.u) { unlocal(); return; }
  const sx = Math.sin(R.t * 0.6 + seed) * r * 0.9;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sx * 0.2, hh * 0.5, sx, hh - r); c.stroke();
  c.beginPath(); c.rect(sx - r * 0.38, hh - r * 3.6, r * 0.76, r * 2.3); fs();
  c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(sx - r * 0.2, hh - r * (1.6 + i * 0.5)); c.lineTo(sx + r * 0.2, hh - r * (1.75 + i * 0.5) + (hash(seed, i) - 0.5) * r * 0.3); } c.stroke();
  c.beginPath(); c.ellipse(sx, hh, r, r * 0.92, 0, 0, TAU); fs();
  c.beginPath(); c.ellipse(sx, hh, r * 0.45, r * 0.92, 0, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(sx, hh + r * 0.75, r * 0.5, r * 0.2, 0, 0, TAU); c.fillStyle = R.red; c.fill();
  unlocal();
}

function lattice(bw, tw, hg, n) {
  const c = R.ctx, W = (f) => lerp(bw, tw, f);
  c.beginPath(); c.moveTo(-bw, 0); c.lineTo(-tw, hg); c.moveTo(bw, 0); c.lineTo(tw, hg);
  for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n; c.moveTo(-W(f0), hg * f0); c.lineTo(W(f1), hg * f1); c.moveTo(W(f0), hg * f0); c.lineTo(-W(f1), hg * f1); c.moveTo(-W(f1), hg * f1); c.lineTo(W(f1), hg * f1); }
  c.stroke();
}

// a few strokes that read as a sign character without being one
function glyph(x, y, sz, seed) {
  const c = R.ctx, n = 3 + ((hash(seed, 1) * 2) | 0);
  for (let i = 0; i < n; i++) {
    const k = (hash(seed, i, 2) * 5) | 0, a = (hash(seed, i, 3) - 0.5) * sz, b = (hash(seed, i, 4) - 0.5) * sz;
    if (k === 0) { c.moveTo(x - sz / 2, y + a); c.lineTo(x + sz / 2, y + a); }
    else if (k === 1) { c.moveTo(x + a, y - sz / 2); c.lineTo(x + a, y + sz / 2); }
    else if (k === 2) { c.moveTo(x + a, y - sz / 2); c.lineTo(x - sz / 2, y + sz / 2); }
    else if (k === 3) { c.moveTo(x + a, y + b); c.lineTo(x + sz / 2, y + sz / 2); }
    else { c.rect(x - sz * 0.3, y + Math.min(a, 0), sz * 0.6, sz * 0.4); }
  }
}

const cylPx = (x, y, rad) => { const p = proj(x, y, 0), rx = rad * p[2]; return [p[0], p[1], p[2], rx, (R.camH * p[2]) / R.F]; };
const big = (dist, rnd, lo, mid, hi) => { const r = rnd(); return dist === 2 ? lerp(mid, hi, r * r) : lerp(lo, mid, r); };

// ---- kinds ---------------------------------------------------------------------
Object.assign(KINDS, {
  // public bathhouse: heavy tiled roof, entrance porch, a thin tall chimney breathing steam
  sento: {
    fit: (r, lg, ar) => r >= 5 && ar < 2.2,
    make(b, rnd) { b.wall = lerp(4, 6, rnd()); b.ax = b.w >= b.d ? 0 : 1; b.ch = lerp(17, 26, rnd()); b.H = b.ch; b.qx = b.x1 - 1.8; b.qy = b.y1 - 1.8; b.win.style = 1; },
    draw(b) {
      const zw = 0.3 + b.wall * b.h, e = 0.4 + 0.6 * b.h, rh = b.R * 0.55 * e;
      const main = () => { box(b.x0 + 0.4, b.y0 + 2, b.x1 - 0.4, b.y1 - 3, 0, zw, { shade: b.shade, seed: b.seed }); winAll(0, zw, b.win); roof(b.x0, b.y0 + 1.6, b.x1, b.y1 - 2.6, zw, rh, b.ax, b.R * 0.5, { shade: 4, tiles: 3 }); };
      const porch = () => { box(b.mx - 2.4, b.y0 + 0.3, b.mx + 2.4, b.y0 + 2, 0, zw * 0.7, { seed: b.seed + 1 }); roof(b.mx - 2.9, b.y0, b.mx + 2.9, b.y0 + 2.4, zw * 0.7, rh * 0.5, 1, 0, { shade: 2 }); };
      if (R.cy < b.y0 + 2) { main(); porch(); } else { porch(); main(); }
      const zc = zw + (b.ch - b.wall) * ease(seg(b.h, 0.15, 1)) + 0.3, q = cyl(b.qx, b.qy, 0.75, 0, zc, { r1: 0.5, shade: 2, rings: 3, fh: zc / 4.01 });
      smoke(q[0], q[1], q[2] * 0.7, smooth(0.5, 0.9, b.h), b.seed, b.p[0], 16); b.zt = zc; dust(b);
    },
  },

  // danchi: long apartment slab with balcony bands and stair towers
  danchi: {
    fit: (r, lg, ar) => lg >= 14 && r >= 3.5 && ar >= 1.3,
    make(b, rnd) { b.ax = b.w >= b.d ? 0 : 1; b.H = lerp(12, 27, rnd()); b.ns = Math.max(1, Math.round(Math.max(b.w, b.d) / 10)); b.win.style = rnd() < 0.6 ? 2 : 5; b.win.fh = 2.9; },
    draw(b) {
      const z = Math.max(0.35, b.H * b.h), st = 1.7, ax = b.ax, c = R.ctx;
      const slab = () => { if (ax) box(b.x0 + st, b.y0, b.x1, b.y1, 0, z, { shade: b.shade, seed: b.seed }); else box(b.x0, b.y0 + st, b.x1, b.y1, 0, z, { shade: b.shade, seed: b.seed }); winAll(0, z, b.win); };
      const stairs = () => { for (let i = 0; i < b.ns; i++) { const f = (i + 0.5) / b.ns; if (ax) box(b.x0, b.y0 + b.d * f - 1.3, b.x0 + st, b.y0 + b.d * f + 1.3, 0, z + 1.5 * b.h, { shade: 2, seed: b.seed + i }); else box(b.x0 + b.w * f - 1.3, b.y0, b.x0 + b.w * f + 1.3, b.y0 + st, 0, z + 1.5 * b.h, { shade: 2, seed: b.seed + i }); } };
      if (ax ? R.cx < b.x0 + st : R.cy < b.y0 + st) { slab(); stairs(); } else { stairs(); slab(); }
      // washing lines on the roof
      const a = ax ? proj(b.mx + 0.8, b.y0 + 2, z) : proj(b.x0 + 2, b.my + 0.8, z), d = ax ? proj(b.mx + 0.8, b.y1 - 2, z) : proj(b.x1 - 2, b.my + 0.8, z);
      if (a[2] > 2.3 * R.u) {
        const up = 1.7 * b.h; c.lineWidth = R.lw * 0.6; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] - up * a[2]); c.lineTo(d[0], d[1] - up * d[2]); c.lineTo(d[0], d[1]); c.stroke();
        for (let i = 1; i < 7; i++) { const f = i / 7, x = lerp(a[0], d[0], f), y = lerp(a[1] - up * a[2], d[1] - up * d[2], f), s = a[2], fl = Math.sin(R.t * 2 + i + b.seed) * 0.25 * s; c.beginPath(); c.moveTo(x - 0.4 * s, y); c.lineTo(x + 0.4 * s, y); c.lineTo(x + 0.4 * s + fl, y + 1.1 * s * b.h); c.lineTo(x - 0.4 * s + fl, y + 1.1 * s * b.h); c.closePath(); fs(i % 3 ? R.paper : R.ink); }
        c.lineWidth = R.lw;
      }
      b.zt = z; dust(b);
    },
  },

  // department store with a rooftop amusement park and ad balloons
  depato: {
    fit: (r) => r >= 7,
    make(b, rnd, dist) { mkTower(b, rnd, dist, 1, { H: lerp(16, 34, rnd()) }); b.roof = []; b.bal = 1 + ((rnd() * 2) | 0); b.wh = rnd() < 0.75; b.win.style = [2, 4, 5][(rnd() * 3) | 0]; },
    draw(b) {
      drawTower(b); drawRoof(b);
      if (b.wh) wheel(b.mx - b.w * 0.15, b.my + b.d * 0.1, b.zt, Math.min(b.R * 0.5, 5), 0.3 + 0.7 * b.h, b.seed);
      for (let i = 0; i < b.bal; i++) balloon(b.x0 + b.w * 0.78, b.y0 + b.d * (0.3 + 0.4 * i), b.zt, (10 + 5 * i) * b.h + 2, 1.7, b.seed + i);
      dust(b);
    },
  },

  // fire watchtower with a bell
  yagura: {
    fit: (r, lg, ar) => r >= 2.5 && r < 6 && ar < 1.6,
    make(b, rnd) { b.H = lerp(11, 19, rnd()); },
    draw(b) {
      const c = R.ctx; local(b.mx, b.my, 0);
      const hg = Math.max(1, b.H * b.h), bw = Math.min(b.R * 0.7, 2.2);
      lattice(bw, bw * 0.55, hg, Math.max(2, Math.ceil(hg / 2.6)));
      c.beginPath(); c.rect(-bw * 0.95, hg, bw * 1.9, 0.5); fs();
      c.beginPath(); c.moveTo(-bw * 0.7, hg + 0.5); c.lineTo(-bw * 0.7, hg + 2.1); c.moveTo(bw * 0.7, hg + 0.5); c.lineTo(bw * 0.7, hg + 2.1); c.stroke();
      c.beginPath(); c.moveTo(-bw * 1.25, hg + 2.1); c.lineTo(0, hg + 3.5); c.lineTo(bw * 1.25, hg + 2.1); c.closePath(); fs(R.ink);
      const sw = Math.sin(R.t * 3 + b.seed) * 0.3; c.beginPath(); c.arc(sw * 0.4, hg + 1.3, 0.45, PI, TAU); c.closePath(); fs();
      unlocal(); b.zt = hg;
    },
  },

  // Metabolist capsule tower: cubes plug into a core one by one
  capsule: {
    fit: (r, lg, ar) => r >= 6 && ar < 1.6,
    make(b, rnd, dist) { b.cs = clamp(b.R * 0.5, 2.6, 4.4); b.chh = b.R - b.cs; b.H = Math.min(big(dist, rnd, 16, 30, 62), b.R * 7); b.n = Math.floor((b.H - 2) / (b.cs * 1.12)); b.win.style = 3; },
    draw(b) {
      const c = R.ctx, cs = b.cs, ch = b.chh, zc = Math.max(0.4, b.H * b.h), hw = cs * 0.48;
      const caps = (near) => {
        for (let i = 0; i < b.n; i++) {
          const z0 = i * cs * 1.12 + 0.6; if (z0 + cs > zc) break;
          const e = back(clamp((zc - z0 - cs) / 5)); if (e <= 0.02) continue;
          for (let q = 0; q < 2; q++) {
            if (q && hash(b.seed, i, 9) < 0.45) continue;
            const sd = (i + b.sub + q * 2) & 3, nr = sd === 0 ? R.cy < b.my : sd === 2 ? R.cy >= b.my : sd === 3 ? R.cx < b.mx : R.cx >= b.mx;
            if (nr !== near) continue;
            const d = cs * e, of = (hash(b.seed, i, sd) - 0.5) * Math.max(0, ch - hw) * 1.6;
            if (sd === 0) box(b.mx + of - hw, b.my - ch - d, b.mx + of + hw, b.my - ch, z0, z0 + cs * 0.9, { shade: b.shade, seed: b.seed + i });
            else if (sd === 2) box(b.mx + of - hw, b.my + ch, b.mx + of + hw, b.my + ch + d, z0, z0 + cs * 0.9, { shade: b.shade, seed: b.seed + i });
            else if (sd === 3) box(b.mx - ch - d, b.my + of - hw, b.mx - ch, b.my + of + hw, z0, z0 + cs * 0.9, { shade: b.shade, seed: b.seed + i });
            else box(b.mx + ch, b.my + of - hw, b.mx + ch + d, b.my + of + hw, z0, z0 + cs * 0.9, { shade: b.shade, seed: b.seed + i });
            if (B.vis[sd] && e > 0.5) { const P = facePt(sd, 0.5, 0.5), r = cs * 0.27 * P[2]; if (r > 1.6 * R.u) { c.beginPath(); c.ellipse(P[0], P[1], r * (sd & 1 ? 0.7 : 1), r, 0, 0, TAU); fs(); } }
          }
        }
      };
      caps(false);
      box(b.mx - ch, b.my - ch, b.mx + ch, b.my + ch, 0, zc, { shade: 4, seed: b.seed }); winAll(0, zc, b.win);
      caps(true);
      const p = proj(b.mx, b.my, zc); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 5 * b.h * p[2]); c.stroke();
      b.zt = zc; dust(b);
    },
  },

  // shopping arcade / station hall under ribbed barrel vaults
  arcade: {
    fit: (r, lg) => lg >= 16 && r >= 3.5,
    make(b, rnd) { b.ax = b.w >= b.d ? 0 : 1; b.wall = lerp(3, 5.5, rnd()); b.nv = b.R > 8 && rnd() < 0.6 ? 2 : 1; b.H = b.wall + b.R; b.et = [2, 5, 1, 7][(rnd() * 4) | 0]; b.win.style = 1; },
    draw(b) {
      const zw = 0.3 + b.wall * b.h, ax = b.ax, n = b.nv, sp = (ax ? b.w : b.d) / n, rr = (sp / 2) * 0.85 * (0.25 + 0.75 * b.h);
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { shade: b.shade, seed: b.seed }); winAll(0, zw, b.win);
      for (let ii = 0; ii < n; ii++) {
        const i = (ax ? R.cx < b.mx : R.cy < b.my) ? n - 1 - ii : ii;
        if (ax) vault(b.x0 + i * sp, b.y0, b.x0 + (i + 1) * sp, b.y1, zw, rr, 1, b.et); else vault(b.x0, b.y0 + i * sp, b.x1, b.y0 + (i + 1) * sp, zw, rr, 0, b.et);
      }
      b.zt = zw + rr; dust(b);
    },
  },

  ferris: {
    fit: (r, lg, ar) => r >= 7 && ar < 1.7,
    make(b) { b.H = 1; b.lo = 0.25; },
    draw(b) { box(b.mx - 2, b.my - 1.4, b.mx + 2, b.my + 1.4, 0, 1.8, { shade: 2, seed: b.seed }); wheel(b.mx, b.my, 0, Math.min(b.R, 13), 0.3 + 0.7 * b.h, b.seed, 12); b.zt = 2; },
  },

  // grain silos rising in a ripple, joined by a catwalk
  silos: {
    fit: (r, lg) => r >= 3.5 && lg >= 12,
    make(b, rnd) { b.ax = b.w >= b.d ? 0 : 1; const lg = Math.max(b.w, b.d); b.rad = Math.min(b.R - 0.3, 4.2); b.n = Math.max(2, Math.floor(lg / (2 * b.rad + 0.3))); b.H = lerp(12, 25, rnd()); b.tp = rnd() < 0.5; },
    draw(b) {
      const c = R.ctx, n = b.n, lg = b.ax ? b.d : b.w, a0 = b.ax ? b.y0 : b.x0, low = (b.ax ? R.cy : R.cx) < a0 + lg / 2, tops = [];
      for (let ii = 0; ii < n; ii++) {
        const i = low ? n - 1 - ii : ii, s = a0 + ((i + 0.5) * lg) / n, z = b.H * ease(clamp(b.h * 1.35 - 0.35 * hash(b.seed, i))) + 0.4;
        const q = cyl(b.ax ? b.mx : s, b.ax ? s : b.my, b.rad, 0, z, { shade: b.shade || 2, dome: b.tp ? b.rad * 0.35 : 0, cone: b.tp ? 0 : b.rad * 0.6, rings: 2, fh: z / 3.01 });
        tops.push(q[0], q[1] - b.rad * 0.5 * q[2]);
      }
      if (b.h > 0.9) { c.beginPath(); c.moveTo(tops[0], tops[1]); for (let i = 2; i < tops.length; i += 2) c.lineTo(tops[i], tops[i + 1]); c.lineWidth = R.lw * 2.4; c.stroke(); c.strokeStyle = R.paper; c.lineWidth = R.lw * 0.9; c.stroke(); c.strokeStyle = R.ink; c.lineWidth = R.lw; }
      b.zt = b.H * b.h; dust(b);
    },
  },

  // signboard building: sliding sign panels and a rooftop hoarding with blinking lamps
  kanban: {
    fit: (r) => r >= 4,
    make(b, rnd, dist) { mkTower(b, rnd, dist, 1, { H: big(dist, rnd, 12, 24, 42) }); b.roof = []; b.ns = 2 + ((rnd() * 2) | 0); },
    draw(b) {
      drawTower(b);
      const c = R.ctx, z = b.zt, sgn = (k, u0, u1, v0, v1, sd) => {
        const a = facePt(k, u0, v0), d = facePt(k, u1, v0), e = facePt(k, u1, v1), f = facePt(k, u0, v1);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.closePath(); c.lineWidth = R.lw * 1.4; fs(); c.lineWidth = R.lw * 0.8;
        const sz = Math.abs(d[0] - a[0]) * 0.6, n = Math.max(1, Math.round(Math.abs(f[1] - a[1]) / (sz * 1.5)));
        if (sz > 2.5 * R.u) { c.beginPath(); for (let i = 0; i < n; i++) { const P = facePt(k, (u0 + u1) / 2, lerp(v1, v0, (i + 0.5) / n)); glyph(P[0], P[1], sz, sd + i); } c.stroke(); }
        c.lineWidth = R.lw;
      };
      if (z > 6) {
        if (B.vis[0]) for (let i = 0; i < b.ns; i++) { const u = 0.14 + (i * 0.74) / b.ns, vc = 0.5 + 0.22 * Math.sin(R.t * 0.3 + i * 2 + b.seed), w = Math.min(0.2, 3.2 / b.w); sgn(0, u, u + w, vc - 0.24, vc + 0.24, b.seed + i * 9); }
        if (B.vis[3]) { const vc = 0.5 + 0.2 * Math.sin(R.t * 0.25 + b.seed); sgn(3, 0.35, 0.35 + Math.min(0.3, 3.2 / b.d), vc - 0.26, vc + 0.26, b.seed + 77); }
      }
      const hh = 5 * b.h + 0.6; box(b.x0 + 0.6, b.my - 0.2, b.x1 - 0.6, b.my + 0.2, z + 1, z + 1 + hh, { seed: b.seed + 5 });
      if (B.vis[0]) {
        const n = Math.max(2, Math.round(b.w / 2.6)), P0 = facePt(0, 0, 0), sz = hh * 0.55 * P0[2];
        if (sz > 2.5 * R.u) { c.lineWidth = R.lw * 0.9; c.beginPath(); for (let i = 0; i < n; i++) { const P = facePt(0, (i + 0.5) / n, 0.5); glyph(P[0], P[1], sz, b.seed + 40 + i); } c.stroke(); c.lineWidth = R.lw; }
        for (let i = 0; i < 2; i++) if (fract(R.t * 0.9 + i * 0.5 + b.phase) < 0.5) { const P = facePt(0, i, 1); c.beginPath(); c.arc(P[0], P[1], 0.45 * P[2], 0, TAU); c.fillStyle = R.red; c.fill(); }
      }
      b.zt = z + 1 + hh; dust(b);
    },
  },

  // castle keep on a battered stone base
  castle: {
    fit: (r, lg, ar) => r >= 8 && ar < 1.5,
    make(b, rnd) { b.n = 3 + (rnd() < 0.4 ? 1 : 0); b.th = lerp(4, 5.2, rnd()); b.bh = lerp(4, 7, rnd()); b.H = b.bh + b.n * b.th; b.ax = b.w >= b.d ? 0 : 1; },
    draw(b) {
      const c = R.ctx, zb = 0.3 + b.bh * smooth(0, 0.3, b.h);
      frustum(b.x0, b.y0, b.x1, b.y1, 1.7 * (zb / b.bh), 0, zb, 7);
      let z = zb, ap = null;
      for (let i = 0; i < b.n; i++) {
        const e = ease(clamp(seg(b.h, 0.2, 1) * b.n - i)); if (e <= 0.01) break;
        const k = 1 - 0.2 * i, hx = (b.w / 2 - 2.4) * k, hy = (b.d / 2 - 2.4) * k, bh = b.th * 0.6 * e + 0.15;
        box(b.mx - hx, b.my - hy, b.mx + hx, b.my + hy, z, z + bh, { shade: 1, seed: b.seed + i }); winAll(z, z + bh, PW2);
        ap = roof(b.mx - hx - 1.3, b.my - hy - 1.3, b.mx + hx + 1.3, b.my + hy + 1.3, z + bh, b.th * 0.5 * e + 0.1, b.ax, Math.min(hx, hy) * (i === b.n - 1 ? 0.5 : 1.05), { shade: 4, tiles: i === b.n - 1 ? 2 : 0 });
        z += bh + b.th * 0.22 * e;
      }
      if (ap) { c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(ap[0] + sg * 2 * ap[2], ap[1]); c.quadraticCurveTo(ap[0] + sg * 2.6 * ap[2], ap[1] - 1.2 * ap[2], ap[0] + sg * 1.7 * ap[2], ap[1] - 1.7 * ap[2]); } c.stroke(); }
      b.zt = z + b.th * 0.4; dust(b);
    },
  },

  // banded lighthouse sweeping two beams
  lighthouse: {
    fit: (r, lg, ar) => r >= 3.5 && r < 9 && ar < 1.6,
    make(b, rnd) { b.rad = Math.min(b.R - 0.5, 3.4); b.H = lerp(18, 30, rnd()); },
    draw(b) {
      const c = R.ctx, z = Math.max(0.5, b.H * b.h), q = cyl(b.mx, b.my, b.rad, 0, z, { r1: b.rad * 0.62 });
      const X = q[0], s = q[2], rx = b.rad * s, ky = q[4] / q[3], yb = q[1] + z * s;
      for (const k of [1, 3]) {
        const fa = k / 5, fb = (k + 1) / 5, ra = lerp(rx, q[3], fa), rb = lerp(rx, q[3], fb), ya = yb - fa * z * s, yc = yb - fb * z * s;
        c.beginPath(); c.moveTo(X - ra, ya); c.ellipse(X, ya, ra, ra * ky, 0, PI, 0, true); c.lineTo(X + rb, yc); c.ellipse(X, yc, rb, rb * ky, 0, 0, PI); c.closePath();
        if (b.sub % 3 === 0) fs(R.red); else { tone(4, X, ya); c.stroke(); }
      }
      cyl(b.mx, b.my, b.rad * 0.85, z, z + 0.5, {}); const l = cyl(b.mx, b.my, b.rad * 0.45, z + 0.5, z + 2.6, { cone: 1.4 });
      const a = smooth(0.7, 0.9, b.h);
      if (a > 0) {
        const L = 36 * s, ly = l[1] + 0.9 * s; c.globalAlpha = a;
        for (let i = 0; i < 2; i++) { const an = R.t * 0.6 + b.seed + i * PI, ex = Math.cos(an) * L, ey = Math.sin(an) * L * ky, px = -Math.sin(an) * L * 0.16, py = Math.cos(an) * L * 0.16 * ky; c.beginPath(); c.moveTo(X, ly); c.lineTo(X + ex + px, ly + ey + py); c.lineTo(X + ex - px, ly + ey - py); c.closePath(); c.fillStyle = R.wash2; c.fill(); tone(7, X, ly); }
        c.globalAlpha = 1;
      }
      b.zt = z + 4; dust(b);
    },
  },

  // striped big top
  circus: {
    fit: (r, lg, ar) => r >= 8 && ar < 1.5,
    make(b) { b.rad = Math.min(b.R - 1, 15); b.H = b.rad; b.lo = 0.15; },
    draw(b) {
      const c = R.ctx, zw = 0.3 + 2.8 * b.h, ch = b.rad * (0.2 + 0.85 * b.h), q = cyl(b.mx, b.my, b.rad, 0, zw, { r1: b.rad * 1.04 });
      const X = q[0], Y = q[1], r = q[3], ry = q[4], ay = Y - ch * q[2], n = 12;
      c.beginPath(); c.moveTo(X - r, Y); c.lineTo(X, ay); c.lineTo(X + r, Y); c.ellipse(X, Y, r, ry, 0, 0, PI); c.closePath(); fs();
      c.globalAlpha = 0.85; c.fillStyle = R.red; c.beginPath();
      for (let i = 0; i < n; i += 2) { const a0 = (i / n) * PI, a1 = ((i + 1) / n) * PI; c.moveTo(X, ay); c.lineTo(X + Math.cos(a0) * r, Y + Math.sin(a0) * ry); c.lineTo(X + Math.cos(a1) * r, Y + Math.sin(a1) * ry); c.closePath(); }
      c.fill(); c.globalAlpha = 1;
      c.beginPath(); for (let i = 0; i <= n; i++) { const a0 = (i / n) * PI; c.moveTo(X, ay); c.lineTo(X + Math.cos(a0) * r, Y + Math.sin(a0) * ry); } c.stroke();
      c.beginPath(); c.ellipse(X + r * 0.1, Y + ry + zw * q[2] * 0.5, 1.2 * q[2], zw * q[2] * 0.45, 0, PI, TAU); c.fillStyle = R.ink; c.fill();
      const fl = Math.sin(R.t * 4 + b.seed) * 0.4 * q[2], fy = ay - 3 * q[2] * b.h;
      c.beginPath(); c.moveTo(X, ay); c.lineTo(X, fy); c.stroke(); c.beginPath(); c.moveTo(X, fy); c.lineTo(X + 2.2 * q[2], fy + 0.5 * q[2] + fl); c.lineTo(X, fy + 1.1 * q[2]); c.closePath(); fs(R.red);
      b.zt = zw + ch; dust(b);
    },
  },

  // barber-pole ramp tower: the helix scrolls as it turns
  spiral: {
    fit: (r, lg, ar) => r >= 5 && ar < 1.5,
    make(b, rnd, dist) { b.rad = b.R - 0.4; b.H = Math.min(big(dist, rnd, 10, 26, 60), b.R * 8); b.pt = lerp(3, 4.6, rnd()); b.dir = rnd() < 0.5 ? 1 : -1; },
    draw(b) {
      const c = R.ctx, z = Math.max(0.4, b.H * b.h), q = cyl(b.mx, b.my, b.rad, 0, z, { shade: b.shade }), g = cylPx(b.mx, b.my, b.rad);
      const X = g[0], yb = g[1], s = g[2], rx = g[3], ry = rx * g[4], sc = fract(R.t * 0.1 * b.dir) * b.pt;
      c.beginPath();
      for (let o = 0; o < 2; o++) for (let k = -1; k * b.pt < z; k++) {
        let pen = false;
        for (let j = 0; j <= 12; j++) {
          const th = b.dir > 0 ? PI - (j / 12) * PI : (j / 12) * PI, zz = k * b.pt + sc + (j / 12) * b.pt * 0.5 + o * 0.7;
          if (zz < 0.2 || zz > z - 0.2) { pen = false; continue; }
          const x = X + rx * Math.cos(th), y = yb - zz * s + ry * Math.sin(th);
          if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; }
        }
      }
      c.stroke();
      c.lineWidth = R.lw * 0.55; c.beginPath(); c.ellipse(q[0], q[1], q[3] * 0.55, q[4] * 0.55, 0, 0, TAU); c.stroke(); c.lineWidth = R.lw;
      b.zt = z; dust(b);
    },
  },

  // slab lifted clear of the ground on pilotis
  stilts: {
    fit: (r) => r >= 5,
    make(b, rnd, dist) { mkTower(b, rnd, dist, 1, { H: big(dist, rnd, 9, 20, 34) }); b.pil = lerp(3, 4.6, rnd()); b.win.style = [2, 4, 5][(rnd() * 3) | 0]; },
    draw(b) {
      const c = R.ctx, zl = b.pil * smooth(0, 0.35, b.h);
      if (zl > 0.3) {
        c.lineWidth = R.lw * 0.5; planePath(b.x0, b.y0, b.x1, b.y1, 0); tone(2, 0, 0); c.lineWidth = R.lw * 1.3; c.beginPath();
        for (const x of [b.x0 + 0.8, b.mx, b.x1 - 0.8]) for (const y of [b.y0 + 0.8, b.my, b.y1 - 0.8]) { const p = proj(x, y, 0); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - zl * p[2]); }
        c.stroke(); c.lineWidth = R.lw;
      }
      drawTower(b, zl, 0); drawRoof(b); dust(b);
    },
  },

  // twin towers that throw skybridges across to each other
  twin: {
    fit: (r, lg, ar) => lg >= 16 && r >= 4.5 && ar >= 1.25,
    make(b, rnd, dist) { b.ax = b.w >= b.d ? 0 : 1; const lg = Math.max(b.w, b.d); b.sd = Math.min(2 * b.R, lg * 0.36); b.H = Math.min(big(dist, rnd, 16, 34, 70), b.R * 12); b.H2 = b.H * lerp(0.7, 1, rnd()); },
    draw(b) {
      const ax = b.ax, a0 = ax ? b.y0 : b.x0, a1 = ax ? b.y1 : b.x1, sd = b.sd, zA = Math.max(0.4, b.H * b.h), zB = Math.max(0.4, b.H2 * b.h);
      const bx = (s0, s1, o0, o1, z0, z1, o) => (ax ? box(b.x0 + o0, s0, b.x1 - o1, s1, z0, z1, o) : box(s0, b.y0 + o0, s1, b.y1 - o1, z0, z1, o));
      const tw = (s0, z, sdd) => { bx(s0, s0 + sd, 0, 0, 0, z, { shade: b.shade, seed: b.seed + sdd }); winAll(0, z, b.win); bx(s0 + sd * 0.3, s0 + sd * 0.7, b.R * 0.6, b.R * 0.6, z, z + 2 * b.h, { shade: 2 }); };
      const bridges = () => { const zm = Math.min(zA, zB), in_ = (ax ? b.w : b.d) * 0.32; for (const f of [0.42, 0.74]) { const zb = f * Math.min(b.H, b.H2), e = ease(clamp((zm - zb - 2.4) / 6)); if (e > 0.02) { bx(a0 + sd, a0 + sd + (a1 - a0 - 2 * sd) * e, in_, in_, zb, zb + 2.2, { shade: 2, seed: b.seed + 5 }); winAll(zb, zb + 2.2, BW); } } };
      if ((ax ? R.cy : R.cx) < (a0 + a1) / 2) { tw(a1 - sd, zB, 1); bridges(); tw(a0, zA, 0); } else { tw(a0, zA, 0); bridges(); tw(a1 - sd, zB, 1); }
      b.zt = Math.max(zA, zB); dust(b);
    },
  },

  // many-stepped ziggurat
  zig: {
    fit: (r, lg, ar) => r >= 8 && ar < 1.7,
    make(b, rnd, dist) {
      const n = 5 + ((rnd() * 4) | 0); b.H = big(dist, rnd, 12, 24, 40); b.tiers = [];
      for (let i = 0; i < n; i++) b.tiers.push({ z0: (i * b.H) / n, h: b.H / n, in: (i * (b.R - 2.4)) / n, top: i === n - 1 ? 7 : 0 });
      b.mode = rnd() < 0.6 ? 1 : 0; b.slide = 0; b.par = false; b.roof = []; b.win.fh = Math.min(b.win.fh, (b.H / n) * 0.8);
    },
    draw: towerFull,
  },

  // hyperboloid cooling tower
  cooling: {
    fit: (r, lg, ar) => r >= 6 && ar < 1.6,
    make(b, rnd) { b.rad = Math.min(b.R - 0.5, 9); b.H = lerp(14, 25, rnd()); },
    draw(b) {
      const c = R.ctx, g = cylPx(b.mx, b.my, b.rad), X = g[0], yb = g[1], s = g[2], rx = g[3], ky = g[4], z = Math.max(0.5, b.H * b.h), yt = yb - z * s, wr = rx * 0.5, tr = rx * 0.68, ym = lerp(yb, yt, 0.62);
      c.beginPath(); c.moveTo(X - tr, yt); c.quadraticCurveTo(X - wr, ym, X - rx, yb); c.ellipse(X, yb, rx, rx * ky, 0, PI, 0, true); c.quadraticCurveTo(X + wr, ym, X + tr, yt); c.ellipse(X, yt, tr, tr * ky, 0, 0, PI, true); c.closePath(); fs();
      c.beginPath(); c.ellipse(X, yt, tr, tr * ky, 0, 0, TAU); tone(4, X, yt); c.stroke();
      if (rx > 5 * R.u) { c.lineWidth = R.lw * 0.55; c.beginPath(); for (let i = 0; i < 5; i++) { const f = 0.95 - i * 0.14, q = Math.sqrt(1 - f * f); c.moveTo(X - tr * f, yt + tr * ky * q); c.quadraticCurveTo(X - wr * f, ym, X - rx * f, yb + rx * ky * q); } c.stroke(); c.lineWidth = R.lw; }
      smoke(X, yt, s * 1.7, smooth(0.6, 0.95, b.h), b.seed, b.p[0], 12); b.zt = z; dust(b);
    },
  },

  // sandlot baseball diamond with floodlights
  field: {
    fit: (r) => r >= 12,
    make(b) { b.H = 1; b.lo = 0.2; },
    draw(b) {
      const c = R.ctx, hx = b.x0 + 3, hy = b.y0 + 3, rr = Math.min(b.w, b.d) - 6, P = (x, y) => proj(x, y, 0), L = (a, d) => { c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); };
      c.lineWidth = R.lw * 0.6;
      const h = P(hx, hy), f = P(hx + 9, hy), sc = P(hx + 9, hy + 9), t = P(hx, hy + 9);
      c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(f[0], f[1]); c.lineTo(sc[0], sc[1]); c.lineTo(t[0], t[1]); c.closePath(); tone(7, h[0], h[1]); c.stroke();
      c.beginPath(); L(h, P(hx + rr, hy)); L(h, P(hx, hy + rr));
      for (let i = 0; i <= 12; i++) { const a = ((i / 12) * PI) / 2, p = P(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
      c.stroke(); gcircle(hx + 4.5, hy + 4.5, 0.9); fs(); c.lineWidth = R.lw;
      box(b.x1 - 8, b.y1 - 2.4, b.x1 - 2, b.y1 - 1.4, 0, 0.5 + 4.5 * b.h, { shade: 6, seed: b.seed });
      for (const [x, y] of [[b.x0 + 1.5, b.y1 - 1.5], [b.x1 - 1.5, b.y0 + 1.5], [b.x0 + 1.5, b.y0 + 1.5]]) {
        local(x, y, 0); const H = 2 + 11 * b.h;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, H); c.stroke(); c.beginPath(); c.rect(-1.5, H, 3, 1.5); fs(); c.fillStyle = R.ink; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-0.9 + i * 0.9, H + 0.75, 0.28, 0, TAU); c.fill(); }
        unlocal();
      }
      b.zt = 0;
    },
  },

  // accordion tower: floor plates spread apart around a core, and breathe
  slabs: {
    fit: (r) => r >= 5,
    make(b, rnd, dist) { b.H = Math.min(big(dist, rnd, 12, 26, 46), b.R * 8); b.n = Math.max(3, Math.floor(b.H / 3.3)); },
    draw(b) {
      const gap = 1.7 * smooth(0.25, 1, b.h) * (0.65 + 0.35 * Math.sin(R.t * 0.5 + b.seed)), nv = Math.max(1, Math.ceil(b.n * b.h)), ch = b.R * 0.42;
      let z = 0;
      for (let i = 0; i < nv; i++) {
        if (gap > 0.15) { box(b.mx - ch, b.my - ch, b.mx + ch, b.my + ch, z, z + gap, { shade: 4, seed: b.seed }); z += gap; }
        box(b.x0, b.y0, b.x1, b.y1, z, z + 1.6, { shade: b.shade, seed: b.seed + i, top: i === nv - 1 ? 0 : 0 }); z += 1.6;
      }
      b.zt = z; dust(b);
    },
  },

  // chest of drawers: storeys slide in and out on alternate axes
  drawers: {
    fit: (r) => r >= 5,
    make(b, rnd, dist) { b.H = Math.min(big(dist, rnd, 12, 26, 48), b.R * 8); b.n = 4 + ((rnd() * 4) | 0); b.win.fh = Math.min(b.win.fh, (b.H / b.n) * 0.45); },
    draw(b) {
      const th = b.H / b.n; let z = 0;
      for (let i = 0; i < b.n; i++) {
        const e = ease(clamp(b.h * b.n - i)); if (e <= 0.01 && i) break;
        const of = Math.sin(R.t * 0.35 + i * 1.9 + b.seed) * b.R * 0.3 * b.h, ox = i & 1 ? of : 0, oy = i & 1 ? 0 : of, zz = z + Math.max(0.35, th * e);
        box(b.x0 + 0.5 + ox, b.y0 + 0.5 + oy, b.x1 - 0.5 + ox, b.y1 - 0.5 + oy, z, zz, { shade: b.shade, seed: b.seed + i }); winAll(z, zz, b.win); z = zz;
      }
      b.zt = z; dust(b);
    },
  },

  // Expo-style sphere on a stem, meridians slowly turning
  geodome: {
    fit: (r, lg, ar) => r >= 6 && ar < 1.5,
    make(b, rnd) { b.rad = Math.min(b.R * 0.92, 13); b.st = lerp(2, 6, rnd()); b.H = b.rad * 2; b.lo = Math.max(b.lo, 0.15); },
    draw(b) {
      const c = R.ctx, zs = 0.3 + b.st * b.h; cyl(b.mx, b.my, b.rad * 0.28, 0, zs, { shade: 2 });
      local(b.mx, b.my, zs);
      const r = b.rad * (0.25 + 0.75 * back(b.h)), cy = r * 0.92;
      c.beginPath(); c.arc(0, cy, r, 0, TAU); fs(); c.save(); c.clip();
      c.beginPath(); c.arc(r * 0.6, cy - r * 0.5, r, 0, TAU); tone(b.sub & 1 ? 2 : 7);
      c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath();
      for (let k = -2; k <= 2; k++) { const w = Math.sqrt(1 - (k * 0.32) ** 2) * r; c.moveTo(-w, cy + k * r * 0.32); c.ellipse(0, cy + k * r * 0.32, w, w * 0.24, 0, PI, TAU); }
      for (let i = 0; i < 6; i++) { const m = Math.cos((i / 6) * PI + R.t * 0.08) * r; c.moveTo(0, cy + r); if (m > 0) c.ellipse(0, cy, m, r, 0, PI / 2, -PI / 2, true); else c.ellipse(0, cy, -m, r, 0, PI / 2, PI * 1.5); }
      c.stroke(); c.restore(); c.lineWidth = R.lw / R.ls; c.beginPath(); c.arc(0, cy, r, 0, TAU); c.stroke();
      unlocal(); b.zt = zs + r * 1.9; dust(b);
    },
  },

  // big space-frame roof floating over a plaza
  spaceframe: {
    fit: (r) => r >= 9,
    make(b, rnd) { b.ph = lerp(8, 14, rnd()); b.H = b.ph; b.lo = Math.max(b.lo, 0.2); b.tk = (rnd() * 3) | 0; },
    draw(b) {
      const c = R.ctx, zp = 0.4 + b.ph * b.h;
      box(b.mx - 3.5, b.my - 2.2, b.mx + 3.5, b.my + 2.2, 0, 2.6, { shade: 2, seed: b.seed });
      treeSmall(b.mx - b.w * 0.25, b.my + b.d * 0.2, 2, b.seed, b.tk, 1); treeSmall(b.mx + b.w * 0.28, b.my - b.d * 0.22, 1.7, b.seed + 1, b.tk, 1);
      for (const [x, y] of [[b.x1 - 2, b.y1 - 2], [b.x0 + 1, b.y1 - 2], [b.x1 - 2, b.y0 + 1], [b.x0 + 1, b.y0 + 1]]) box(x, y, x + 1, y + 1, 0, zp, { shade: 2 });
      box(b.x0, b.y0, b.x1, b.y1, zp, zp + 1.5, { shade: 4, seed: b.seed + 2 });
      const zt = zp + 1.5, p0 = proj(b.mx, b.my, zt);
      if (p0[2] > 1.9 * R.u) {
        c.lineWidth = R.lw * 0.5; c.beginPath();
        const st = 3; for (let x = b.x0 + st; x < b.x1 - 0.5; x += st) { const a = proj(x, b.y0, zt), d = proj(x, b.y1, zt); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); }
        for (let y = b.y0 + st; y < b.y1 - 0.5; y += st) { const a = proj(b.x0, y, zt), d = proj(b.x1, y, zt); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); }
        c.stroke(); c.lineWidth = R.lw;
      }
      gcircle(b.mx, b.my, b.R * 0.36, zt); fs(); gcircle(b.mx, b.my, b.R * 0.36, zt); c.save(); c.clip(); gcircle(b.mx + 1.2, b.my + 1.2, b.R * 0.36, zt - 1.2); tone(4); c.restore();
      b.zt = zt; dust(b);
    },
  },
});

const PW2 = { style: 0, fh: 2.2, pitch: 2.2, seed: 1, blink: 5 }, BW = { style: 1, fh: 1.8, pitch: 1.8, seed: 1, blink: 5 };

Object.assign(DIST[0], { sento: 3, yagura: 2, danchi: 4, arcade: 2, field: 1, castle: 0.8, circus: 0.6, stilts: 1, lighthouse: 0.5, ferris: 0.5 });
Object.assign(DIST[1], { danchi: 7, depato: 4, kanban: 5, capsule: 3, arcade: 3, silos: 3, spiral: 2, stilts: 3, twin: 2.5, zig: 2, cooling: 1.5, slabs: 3, drawers: 3, geodome: 1.2, spaceframe: 1.2, sento: 1.5, ferris: 0.8, lighthouse: 0.6, castle: 0.8, circus: 0.6, yagura: 1, field: 1 });
Object.assign(DIST[2], { capsule: 6, kanban: 7, depato: 6, twin: 7, zig: 5, slabs: 6, drawers: 6, spiral: 4, stilts: 3, geodome: 2, spaceframe: 2, danchi: 3 });
