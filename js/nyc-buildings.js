// New York building kit, roughly in historical order: New Amsterdam stepped gables, Federal rowhouses,
// brownstones, tenements with fire escapes, cast-iron lofts, Gothic Revival churches, the Flatiron wedge,
// neo-Gothic and deco skyscrapers (setback "wedding cakes", sunburst crowns, mooring masts),
// International Style glass, the spiral museum, tapered towers, pencil supertalls and the honeycomb stair.
// Each kind carries an `era` year; a lot can live through several of them in turn (see nyc-world.js).
import { R, B, proj, box, winAll, roof, cyl, tone, local, unlocal, puff, planePath, gcircle, fs, setFace, windows, vpoly, prism, PV } from './render.js';
import { PI, TAU, clamp, lerp, fract, seg, smooth, ease, hash, wpick } from './util.js';
import { KINDS, dust, treeSmall } from './buildings.js';
import { F, wallText, piece, tag, waterTower, rowOrder } from './nyc-kit.js';

const W = (style, fh, pitch, seed = 1) => ({ style, fh, pitch, seed, blink: 6 });
const col = (k) => R.C[k] || k;

// ---- tier stacks ------------------------------------------------------------------
// tiers: [{h, ix, iy, fill, wn, band}]; mode 0 = the whole stack rises out of the ground, 1 = tiers extrude in turn
function stack(b, zl = 0) {
  const T = b.tiers, n = T.length, sink = (1 - b.h) * b.H; let zp = zl, z0 = 0;
  for (let i = 0; i < n; i++) {
    const t = T[i]; let a, z;
    if (b.mode === 0) {
      a = Math.max(0, z0 - sink); z = Math.max(0, z0 + t.h - sink); z0 += t.h;
      if (i === n - 1) z = Math.max(z, a + 0.35); else if (z <= 0.05) continue;
      a += zl; z += zl;
    } else { a = zp; z = a + Math.max(t.h * ease(clamp(b.h * n - i)), 0.35); if (i && z - a < 0.4) break; }
    box(b.x0 + t.ix, b.y0 + t.iy, b.x1 - t.ix, b.y1 - t.iy, a, z, { fill: col(t.fill), shade: b.shade, seed: b.seed + i });
    winAll(a, z - (t.band ? 0.8 : 0), t.wn || b.win);
    if (t.band && z - a > 2.2) { box(b.x0 + t.ix, b.y0 + t.iy, b.x1 - t.ix, b.y1 - t.iy, z - 0.8, z, { fill: R.C.gold, seed: b.seed + i + 9 }); planePath(b.x0 + t.ix, b.y0 + t.iy, b.x1 - t.ix, b.y1 - t.iy, z); fs(col(t.fill)); }
    zp = z; b.lt = t;
  }
  b.zt = zp; return zp;
}

// rooftop clutter for flat New York roofs: water tanks, stair bulkheads, billboards, pigeon coops, gardens
function genRoof(b, rnd, ix, iy) {
  const x0 = b.x0 + ix, y0 = b.y0 + iy, x1 = b.x1 - ix, y1 = b.y1 - iy, w = x1 - x0, d = y1 - y0; b.roof = [];
  if (Math.min(w, d) < 4.5) return;
  const n = Math.min(4, 1 + ((rnd() * 2.4) | 0) + (((w * d) / 300) | 0));
  for (let i = 0; i < n; i++) {
    let ty = wpick(rnd, { wt: 4, hut: 2.5, ac: 1.5, bill: 1.2, coop: 0.6, garden: 0.8 });
    if (ty === 'bill' && w < 9) ty = 'wt';
    const x = lerp(x0 + 2, x1 - 2, rnd()), y = ty === 'bill' ? y0 + 0.8 : lerp(y0 + 2, y1 - 2, rnd());
    b.roof.push({ ty, x, y, s: lerp(0.8, 1.2, rnd()), k: x * R.sin + y * R.cos, sd: (rnd() * 1e6) | 0 });
  }
  b.roof.sort((p, q) => q.k - p.k);
}
function drawRoof(b) {
  if (!b.roof || !b.roof.length) return;
  const z = b.zt, p0 = proj(b.mx, b.my, z); if (p0[2] < 1.7 * R.u) return;
  const pf = smooth(0.55, 1, b.h), c = R.ctx; if (pf <= 0) return;
  for (const it of b.roof) {
    const x = it.x, y = it.y, s = it.s;
    switch (it.ty) {
      case 'wt': waterTower(x, y, z, s, pf); break;
      case 'hut': box(x - 1.3 * s, y - 1.1 * s, x + 1.3 * s, y + 1.1 * s, z, z + 2.4 * pf, { fill: R.C.brick, shade: 2, seed: it.sd }); break;
      case 'ac': box(x - 1, y - 0.7, x + 1, y + 0.7, z, z + 0.9 * pf, { fill: R.C.steel }); break;
      case 'coop': {
        box(x - 1.4, y - 1, x + 1.4, y + 1, z, z + 1.5 * pf, { fill: R.C.cream, shade: 8, seed: it.sd });
        local(x, y, z + 1.5 * pf); c.fillStyle = R.ink;
        for (let i = 0; i < 5; i++) { const a = R.t * 0.7 + i * 1.26 + it.sd, r = 3 + Math.sin(R.t * 0.4 + i) * 1.2; c.beginPath(); c.ellipse(Math.cos(a) * r, 2.5 + Math.sin(a) * r * 0.35 + Math.sin(R.t * 3 + i) * 0.3, 0.35, 0.16, 0, 0, TAU); c.fill(); }
        unlocal(); break;
      }
      case 'garden': { const p = proj(x, y, z); puff(p[0], p[1] - 0.9 * p[2] * pf, 1.6 * s * p[2] * pf, it.sd, 6); fs(R.S.night ? '#21412f' : '#a9c48a'); break; }
      case 'bill': {
        const p = proj(x, y, z), w = 3.4 * s;
        c.beginPath(); c.moveTo(p[0] - w * 0.6 * p[2], p[1]); c.lineTo(p[0] - w * 0.6 * p[2], p[1] - 1.4 * pf * p[2]); c.moveTo(p[0] + w * 0.6 * p[2], p[1]); c.lineTo(p[0] + w * 0.6 * p[2], p[1] - 1.4 * pf * p[2]); c.stroke();
        box(x - w, y - 0.15, x + w, y + 0.15, z + 1.4 * pf, z + 4.4 * pf, { fill: R.C.cream, seed: it.sd });
        const k = B.vis[0] ? 0 : B.vis[2] ? 2 : -1;
        if (k >= 0 && pf > 0.6) { const ads = ['SMOKE-FREE', 'COFFEE', 'TONIGHT', 'RADIO', 'SODA 5¢', 'JAZZ', 'NEW!']; wallText(k, ads[it.sd % ads.length], z + 2.3 * pf, 1.5 * pf, R.C.red, { font: F.deco, fit: 0.9 }); }
        break;
      }
    }
  }
}

// a fire escape on face k of the last box, floor by floor
function fireEscape(k, z0, z1, fh, u0, u1) {
  const c = R.ctx, k2 = (k + 1) & 3, X = B.X, S = B.S;
  const P = (u, z) => [X[k] + (X[k2] - X[k]) * u, R.Y0 + (R.camH - z) * (S[k] + (S[k2] - S[k]) * u)];
  if ((S[k] + S[k2]) * fh < 6 * R.u) return;
  c.lineWidth = R.lw * 0.6; c.beginPath(); let dir = 1;
  for (let z = z0 + fh; z < z1 - 0.8; z += fh) {
    const a = P(u0, z), b = P(u1, z), a2 = P(u0, z + 1), b2 = P(u1, z + 1);
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]);
    for (let j = 0; j <= 4; j++) { const u = lerp(u0, u1, j / 4), p = P(u, z), q = P(u, z + 1); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    if (z + fh < z1 - 0.8) { const s = P(dir > 0 ? u0 + 0.05 : u1 - 0.05, z), e = P(dir > 0 ? u1 - 0.12 : u0 + 0.12, z + fh); c.moveTo(s[0], s[1]); c.lineTo(e[0], e[1]); }
    dir = -dir;
  }
  c.stroke(); c.lineWidth = R.lw;
}

// face indices of the last box that the camera sees, preferring the given order
const visFace = (...ks) => { for (const k of ks) if (B.vis[k]) return k; return -1; };

// ---- kinds ------------------------------------------------------------------------
const NY = {
  // New Amsterdam: brick house with a stepped gable on its end wall
  ny_dutch: {
    era: 1655, fit: (r, lg) => r <= 9 && lg <= 26,
    make(b, rnd) {
      b.wall = lerp(5, 8.5, rnd()); b.ax = b.w >= b.d ? 0 : 1; b.rh = clamp(b.R * lerp(1, 1.4, rnd()), 3, 8.5); b.H = b.wall + b.rh;
      b.fk = rnd() < 0.65 ? 'brick' : 'stone'; b.st = 3 + ((rnd() * 2) | 0); b.win = W(1, 2.7, 2.4, b.seed & 0xffff);
    },
    draw(b) {
      const zw = 0.3 + b.wall * b.h, rh = b.rh * (0.35 + 0.65 * b.h);
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { fill: col(b.fk), shade: b.shade, seed: b.seed }); winAll(0, zw, b.win);
      roof(b.x0, b.y0, b.x1, b.y1, zw, rh, b.ax, 0, { fill: R.C.red, shade: 2, tiles: 3 });
      const N = b.st, pts = [0, zw];
      for (let i = 0; i < N; i++) { const h = zw + (rh * 1.08 * (i + 1)) / (N + 1); pts.push((0.5 * i) / (N + 0.6), h, (0.5 * (i + 1)) / (N + 0.6), h); }
      const ut = (0.5 * N) / (N + 0.6); pts.push(ut, zw + rh * 1.12, 1 - ut, zw + rh * 1.12);
      for (let i = N - 1; i >= 0; i--) { const h = zw + (rh * 1.08 * (i + 1)) / (N + 1); pts.push(1 - (0.5 * (i + 1)) / (N + 0.6), h, 1 - (0.5 * i) / (N + 0.6), h); }
      pts.push(1, zw);
      const g = (xa, ya, xb, yb) => { vpoly(xa, ya, xb, yb, pts); fs(col(b.fk)); vpoly(xa, ya, xb, yb, [0.44, zw + rh * 0.35, 0.56, zw + rh * 0.35, 0.56, zw + rh * 0.62, 0.44, zw + rh * 0.62]); fs(R.ink); };
      if (b.ax === 0) { if (R.cx < b.x0) g(b.x0 - 0.1, b.y0, b.x0 - 0.1, b.y1); else if (R.cx > b.x1) g(b.x1 + 0.1, b.y1, b.x1 + 0.1, b.y0); }
      else { if (R.cy < b.y0) g(b.x1, b.y0 - 0.1, b.x0, b.y0 - 0.1); else if (R.cy > b.y1) g(b.x0, b.y1 + 0.1, b.x1, b.y1 + 0.1); }
      b.zt = zw + rh; dust(b);
    },
  },

  // Federal rowhouse: brick, slate roof, dormers and end chimneys
  ny_federal: {
    era: 1810, fit: (r, lg) => r <= 9 && lg >= 8,
    make(b, rnd) { b.wall = lerp(7, 9.5, rnd()); b.ax = b.w >= b.d ? 0 : 1; b.rh = lerp(2.6, 3.6, rnd()); b.H = b.wall + b.rh; b.nd = 1 + ((rnd() * 2) | 0); b.win = W(0, 3, 2.4, b.seed & 0xffff); },
    draw(b) {
      const zw = 0.3 + b.wall * b.h, e = 0.4 + 0.6 * b.h, rh = b.rh * e, ax = b.ax;
      box(b.x0, b.y0, b.x1, b.y1, 0, zw, { fill: R.C.brick, shade: b.shade, seed: b.seed }); winAll(0, zw, b.win);
      roof(b.x0 - 0.3, b.y0 - 0.3, b.x1 + 0.3, b.y1 + 0.3, zw, rh, ax, 0, { fill: R.C.dark === '#0b0f1a' ? '#20263a' : '#6d6a72', shade: 2, tiles: 2 });
      // chimneys on the end walls, dormers on the near slope
      for (const f of [0.08, 0.92]) { const x = ax ? b.mx : lerp(b.x0, b.x1, f), y = ax ? lerp(b.y0, b.y1, f) : b.my; box(x - 0.7, y - 0.7, x + 0.7, y + 0.7, zw, zw + rh + 1.4 * e, { fill: R.C.brick, seed: b.seed + 3 }); }
      for (let i = 0; i < b.nd; i++) {
        const f = (i + 1) / (b.nd + 1), near = ax === 0 ? (R.cy < b.my ? -1 : 1) : R.cx < b.mx ? -1 : 1;
        const x = ax === 0 ? lerp(b.x0, b.x1, f) : b.mx + near * b.w * 0.22, y = ax === 0 ? b.my + near * b.d * 0.22 : lerp(b.y0, b.y1, f);
        box(x - 0.9, y - 0.9, x + 0.9, y + 0.9, zw + rh * 0.2, zw + rh * 0.75, { fill: R.C.cream, seed: b.seed + 5 + i });
        roof(x - 1.1, y - 1.1, x + 1.1, y + 1.1, zw + rh * 0.75, 0.9 * e, ax ? 0 : 1, 0, { shade: 2 });
      }
      b.zt = zw + rh; dust(b);
    },
  },

  // brownstone row: houses side by side, stoops to the street, heavy cornices; they rise in a ripple
  ny_brown: {
    era: 1865, fit: (r, lg) => lg >= 11 && r >= 4 && r <= 11,
    make(b, rnd) {
      b.ax = b.w >= b.d ? 0 : 1; const lg = Math.max(b.w, b.d), n = Math.max(2, Math.min(7, Math.round(lg / lerp(5.5, 7.5, rnd()))));
      b.hs = []; for (let i = 0; i < n; i++) b.hs.push({ h: lerp(10.5, 14.5, rnd()), bay: rnd() < 0.4, fk: rnd() < 0.8 ? 'brown' : 'brick', sd: (rnd() * 1e6) | 0 });
      b.H = 15; b.win = W(0, 3.4, 2.1, b.seed & 0xffff); b.front = rnd() < 0.5 ? 0 : 1;
    },
    draw(b) {
      const n = b.hs.length, ax = b.ax, a0 = ax ? b.y0 : b.x0, a1 = ax ? b.y1 : b.x1, f0 = ax ? b.x0 : b.y0, f1 = ax ? b.x1 : b.y1;
      const st = Math.min(2.4, (f1 - f0) * 0.25), front = b.front, fa = front ? f1 - st : f0 + st, cam = ax ? R.cy : R.cx, camF = ax ? R.cx : R.cy;
      const bx = (a, b_, f, g, z0, z1, o) => (ax ? box(f, a, g, b_, z0, z1, o) : box(a, f, b_, g, z0, z1, o));
      const edges = []; for (let i = 0; i <= n; i++) edges.push(lerp(a0, a1, i / n));
      const seeFront = front ? camF > f1 - st : camF < f0 + st;
      let zt = 0;
      for (const i of rowOrder(n, edges, cam)) {
        const H = b.hs[i], hi = ease(clamp(b.h * 1.35 - (i / n) * 0.35)), z = 0.3 + H.h * hi, xa = edges[i], xb = edges[i + 1];
        const body = () => {
          bx(xa, xb, front ? f0 : fa, front ? fa : f1, 0, z, { fill: col(H.fk), shade: b.shade, seed: H.sd }); winAll(0, z - 0.9, b.win);
          bx(xa, xb, front ? f0 : fa - 0.35, front ? fa + 0.35 : f1, z - 0.9, z, { fill: R.C.dark, seed: H.sd + 1 });
          if (ax) planePath(front ? f0 : fa - 0.35, xa, front ? fa + 0.35 : f1, xb, z); else planePath(xa, front ? f0 : fa - 0.35, xb, front ? fa + 0.35 : f1, z); fs(R.C.stone);
        };
        const stoop = () => { if (hi < 0.15) return; const sa = lerp(xa, xb, 0.12), sb = lerp(xa, xb, 0.42); bx(sa, sb, front ? fa : f0, front ? f1 : fa, 0, 2.4 * hi, { fill: col(H.fk), front: 8, shade: 8, top: 0, seed: H.sd + 2 }); };
        if (seeFront) { body(); stoop(); } else { stoop(); body(); }
        zt = Math.max(zt, z);
      }
      b.zt = zt; dust(b);
    },
  },

  // walk-up tenement: brick, cornice, zig-zag fire escape, a water tank, paint on the side wall
  ny_tenement: {
    era: 1890, fit: (r) => r >= 4.5 && r <= 12,
    make(b, rnd) {
      b.fl = 5 + ((rnd() * 2) | 0); b.fh = 3.1; b.H = b.fl * b.fh; b.fk = rnd() < 0.7 ? 'brick' : 'brown'; b.win = W(0, b.fh, 2.3, b.seed & 0xffff);
      b.gr = rnd() < 0.6; b.gs = (rnd() * 1e6) | 0; b.wt = rnd() < 0.75; b.wx = lerp(b.x0 + 2.2, b.x1 - 2.2, rnd()); b.wy = lerp(b.y0 + 2.2, b.y1 - 2.2, rnd());
    },
    draw(b) {
      const z = 0.3 + b.H * b.h;
      box(b.x0, b.y0, b.x1, b.y1, 0, z, { fill: col(b.fk), shade: b.shade, seed: b.seed }); winAll(0, z - 1, b.win);
      const fk = visFace(0, 2); if (fk >= 0) fireEscape(fk, 0, z, b.fh, 0.2, 0.78);
      if (b.gr) { const k = visFace(3, 1); if (k >= 0 && z > 5) { piece(k, b.gs, 1.2, Math.min(2.6, z * 0.3)); tag(k, b.gs, 5.2, 1.1, 0.3); } }
      box(b.x0 - 0.35, b.y0 - 0.35, b.x1 + 0.35, b.y1 + 0.35, z, z + 0.9, { fill: R.C.dark, seed: b.seed + 1 });
      planePath(b.x0 - 0.35, b.y0 - 0.35, b.x1 + 0.35, b.y1 + 0.35, z + 0.9); fs(R.C.stone); tone(7);
      b.zt = z + 0.9;
      if (b.wt) waterTower(b.wx, b.wy, b.zt, 1, smooth(0.6, 1, b.h));
      dust(b);
    },
  },

  // SoHo cast-iron loft: tall arched windows behind a pale painted front
  ny_castiron: {
    era: 1872, fit: (r) => r >= 4,
    make(b, rnd) { b.fl = 5 + ((rnd() * 3) | 0); b.H = b.fl * 3.9; b.win = W(8, 3.9, 2.7, b.seed & 0xffff); b.fk = rnd() < 0.5 ? 'stone' : 'cream'; genRoof(b, rnd, 0.6, 0.6); },
    draw(b) {
      const z = 0.3 + b.H * b.h;
      box(b.x0, b.y0, b.x1, b.y1, 0, z, { fill: col(b.fk), shade: b.shade, seed: b.seed }); winAll(0, z - 1.2, b.win);
      box(b.x0 - 0.45, b.y0 - 0.45, b.x1 + 0.45, b.y1 + 0.45, z, z + 1.2, { fill: col(b.fk), front: 8, shade: 8, seed: b.seed + 1 });
      b.zt = z + 1.2; drawRoof(b); dust(b);
    },
  },

  // brick warehouse with a faded painted ad, spray paint at street level
  ny_warehouse: {
    era: 1905, fit: (r) => r >= 6,
    make(b, rnd) {
      b.fl = 6 + ((rnd() * 4) | 0); b.H = b.fl * 3.4; b.win = W(rnd() < 0.5 ? 1 : 0, 3.4, 3, b.seed & 0xffff);
      const ads = ['FIREPROOF STORAGE', 'PIANOS · ORGANS', 'COFFEE ROASTERS', 'SHIRTWAISTS', 'PAPER BOX CO.', 'MOVING & HAULING', 'BISCUITS', 'SODA WATER'];
      b.ad = ads[(rnd() * ads.length) | 0]; b.gs = (rnd() * 1e6) | 0; genRoof(b, rnd, 0.5, 0.5);
    },
    draw(b) {
      const z = 0.3 + b.H * b.h;
      box(b.x0, b.y0, b.x1, b.y1, 0, z, { fill: R.C.brick, shade: b.shade, seed: b.seed }); winAll(4, z - 5, b.win);
      const k = visFace(3, 0, 1, 2);
      if (k >= 0 && z > 9) { wallText(k, b.ad, z - 3.6, 2.2, R.S.night ? '#d9c79a' : '#f4ead2', { font: F.sign, a: 0.6, fit: 0.9 }); piece(k, b.gs, 0.9, 2.6); }
      b.zt = z; drawRoof(b); dust(b);
    },
  },

  // Gothic Revival church: steep nave and a stone spire with pinnacles
  ny_church: {
    era: 1846, fit: (r, lg) => r >= 4.5 && lg >= 13,
    make(b, rnd) { b.ax = b.w >= b.d ? 0 : 1; b.side = Math.min(b.w, b.d); b.te = rnd() < 0.5; b.H = lerp(26, 44, rnd()); b.wall = lerp(7, 10, rnd()); b.win = W(8, 6, 2.4, b.seed & 0xffff); },
    draw(b) {
      const sd = b.side, ax = b.ax, a0 = ax ? b.y0 : b.x0, a1 = ax ? b.y1 : b.x1, sp = b.te ? a0 + sd : a1 - sd, cam = ax ? R.cy : R.cx;
      const nave = () => {
        const n0 = b.te ? sp : a0, n1 = b.te ? a1 : sp, zw = 0.3 + b.wall * b.h;
        const x0 = ax ? b.x0 + 0.5 : n0, x1 = ax ? b.x1 - 0.5 : n1, y0 = ax ? n0 : b.y0 + 0.5, y1 = ax ? n1 : b.y1 - 0.5;
        box(x0, y0, x1, y1, 0, zw, { fill: R.C.brown, shade: b.shade, seed: b.seed }); winAll(0, zw, b.win);
        roof(x0 - 0.3, y0 - 0.3, x1 + 0.3, y1 + 0.3, zw, sd * 0.55 * (0.4 + 0.6 * b.h), ax, 0, { fill: R.C.dark, shade: 2 });
      };
      const tower = () => {
        const t0 = b.te ? a0 : sp, zt = 0.4 + b.H * 0.55 * b.h, x0 = ax ? b.x0 : t0, y0 = ax ? t0 : b.y0;
        box(x0, y0, x0 + sd, y0 + sd, 0, zt, { fill: R.C.brown, shade: b.shade || 2, seed: b.seed + 1 }); winAll(zt * 0.5, zt, W(8, 5, sd * 0.45));
        const cx = x0 + sd / 2, cy = y0 + sd / 2, pin = [], sh = 0.2 + 0.8 * b.h;
        for (const [dx, dy] of [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]]) pin.push([x0 + sd * dx, y0 + sd * dy]);
        pin.sort((p, q) => q[0] * R.sin + q[1] * R.cos - (p[0] * R.sin + p[1] * R.cos));
        const pn = (p) => cyl(p[0], p[1], sd * 0.08, zt, zt + 1.2 * sh, { fill: R.C.brown, cone: sd * 0.5 * sh });
        pn(pin[0]); pn(pin[1]);
        const q = cyl(cx, cy, sd * 0.36, zt, zt + 1.4, { fill: R.C.brown, cone: sd * 2.6 * sh, shade: 2 });
        pn(pin[2]); pn(pin[3]);
        const tip = q[1] - sd * 2.6 * sh * q[2], c = R.ctx; c.beginPath(); c.moveTo(q[0], tip); c.lineTo(q[0], tip - 2 * q[2]); c.moveTo(q[0] - 0.7 * q[2], tip - 1.3 * q[2]); c.lineTo(q[0] + 0.7 * q[2], tip - 1.3 * q[2]); c.stroke();
        b.zt = zt + sd * 2.6 * sh;
      };
      if (b.te ? cam < sp : cam >= sp) { nave(); tower(); } else { tower(); nave(); }
      dust(b);
    },
  },

  // the Flatiron wedge: a triangular block with a blunt prow and a deep cornice
  ny_flatiron: {
    era: 1902, fit: (r, lg) => r >= 5 && lg >= 16,
    make(b, rnd) {
      b.H = Math.min(lerp(38, 64, rnd()), b.R * 9 + 6); b.dir = (rnd() * 4) | 0; b.fk = rnd() < 0.6 ? 'stone' : 'cream';
      const L = b.dir & 1 ? b.d : b.w, S_ = b.dir & 1 ? b.w : b.d, q = [[0, 0], [L - 1.4, S_ * 0.42], [L - 1.4, S_ * 0.58], [0, S_]];
      b.poly = []; for (const [a, f] of q) { const t = b.dir === 0 ? [a, f] : b.dir === 1 ? [S_ - f, a] : b.dir === 2 ? [L - a, S_ - f] : [f, L - a]; b.poly.push(b.x0 + t[0], b.y0 + t[1]); }
      b.win = W(0, 3.1, 2, b.seed & 0xffff);
    },
    draw(b) {
      const z = 0.3 + b.H * b.h, P = b.poly, n = P.length / 2;
      const vis = prism(P, 0, z - 1.3, { fill: col(b.fk), shade: b.shade, seed: b.seed }).slice();
      for (const i of vis) { const j = (i + 1) % n; setFace(P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1], 0, z); windows(0, 0, z - 1.3, z > 14 ? b.win : W(2, 3.1, 2)); }
      const cx = (P[0] + P[2] + P[4] + P[6]) / 4, cy = (P[1] + P[3] + P[5] + P[7]) / 4, E = [];
      for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dy = P[2 * i + 1] - cy, l = Math.hypot(dx, dy); E.push(P[2 * i] + (dx / l) * 0.5, P[2 * i + 1] + (dy / l) * 0.5); }
      prism(E, z - 1.3, z, { fill: R.C.dark, seed: b.seed + 1 }); R.ctx.beginPath(); { const p = proj(E[0], E[1], z); R.ctx.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) { const q = proj(E[2 * i], E[2 * i + 1], z); R.ctx.lineTo(q[0], q[1]); } R.ctx.closePath(); } fs(col(b.fk));
      b.zt = z; dust(b);
    },
  },

  // neo-Gothic cathedral of commerce: wide base, tower with pinnacles, copper pyramid and lantern
  ny_woolworth: {
    era: 1913, fit: (r, lg, ar) => r >= 7 && ar < 2,
    make(b, rnd) { b.H = Math.min(lerp(55, 85, rnd()), b.R * 10 + 8); b.Hp = b.H * lerp(0.25, 0.35, rnd()); b.ti = Math.min(b.w, b.d) * 0.26; b.win = W(7, 3.2, 2.4, b.seed & 0xffff); },
    draw(b) {
      const zp = 0.3 + b.Hp * ease(seg(b.h, 0, 0.4)), zt = zp + (b.H - b.Hp) * ease(seg(b.h, 0.3, 1)), c = R.ctx;
      box(b.x0, b.y0, b.x1, b.y1, 0, zp, { fill: R.C.cream, shade: b.shade, seed: b.seed }); winAll(0, zp, b.win);
      let z = zp;
      if (zt > zp + 0.4) {
        const ti = b.ti, z1 = lerp(zp, zt, 0.78);
        box(b.mx - ti, b.my - ti, b.mx + ti, b.my + ti, zp, z1, { fill: R.C.cream, shade: b.shade, seed: b.seed + 1 }); winAll(zp, z1, b.win);
        const t2 = ti * 0.78; box(b.mx - t2, b.my - t2, b.mx + t2, b.my + t2, z1, zt, { fill: R.C.cream, shade: b.shade, seed: b.seed + 2 }); winAll(z1, zt, W(8, 3.4, 2));
        const pins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => [b.mx + dx * t2, b.my + dy * t2]).sort((p, q) => q[0] * R.sin + q[1] * R.cos - (p[0] * R.sin + p[1] * R.cos));
        const g = smooth(0.85, 1, b.h), pin = (p) => cyl(p[0], p[1], 0.5, zt, zt + 2.6 * g + 0.1, { fill: R.C.cream, cone: 2.2 * g });
        pin(pins[0]); pin(pins[1]);
        const ap = roof(b.mx - t2 * 0.9, b.my - t2 * 0.9, b.mx + t2 * 0.9, b.my + t2 * 0.9, zt, t2 * 1.5 * g + 0.2, 0, t2 * 0.9, { fill: R.C.copper, shade: 2 });
        pin(pins[2]); pin(pins[3]);
        c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(ap[0], ap[1] - 4 * g * ap[2]); c.stroke();
        z = zt + t2 * 1.5 * g;
      }
      b.zt = z; dust(b);
    },
  },

  // 1916 zoning law "wedding cake": setbacks stepping up, each crowned with a gold band
  ny_wedding: {
    era: 1926, fit: (r) => r >= 6,
    make(b, rnd) {
      const r = rnd(); b.H = Math.min(lerp(36, 96, r * r), b.R * 10 + 6); const n = b.H > 60 ? 4 + ((rnd() * 3) | 0) : 3;
      b.tiers = []; let ins = 0, rest = b.H;
      for (let i = 0; i < n; i++) { const h = i === n - 1 ? rest : rest * lerp(0.32, 0.5, rnd()); rest -= h; b.tiers.push({ h, ix: ins, iy: ins, fill: i % 2 ? 'cream' : 'stone', band: true, wn: W(7, 3.2, 2.5, b.seed & 0xffff) }); ins = Math.min(b.R - 1.6, ins + b.R * lerp(0.13, 0.22, rnd())); }
      b.mode = rnd() < 0.6 ? 1 : 0; b.crown = (rnd() * 3) | 0;
    },
    draw(b) {
      stack(b); const t = b.lt, g = smooth(0.85, 1, b.h), c = R.ctx;
      if (t && g > 0) {
        const hw = Math.min(b.w / 2 - t.ix, b.d / 2 - t.iy) * 0.7;
        if (b.crown === 0) { const ap = roof(b.mx - hw, b.my - hw, b.mx + hw, b.my + hw, b.zt, hw * 1.2 * g, 0, hw, { fill: R.C.gold, shade: 2 }); c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(ap[0], ap[1] - 3 * g * ap[2]); c.stroke(); b.zt += hw * 1.2 * g; }
        else if (b.crown === 1) { const q = cyl(b.mx, b.my, hw * 0.7, b.zt, b.zt + 2.4 * g, { fill: R.C.cream, rings: 1, fh: 1.2, dome: hw * 0.7 * g, dfill: R.C.gold }); b.zt += 2.4 * g + hw * 0.7 * g; }
        else { box(b.mx - hw, b.my - hw, b.mx + hw, b.my + hw, b.zt, b.zt + 2.2 * g, { fill: R.C.gold, front: 7, shade: 7, seed: b.seed + 30 }); b.zt += 2.2 * g; }
      }
      dust(b);
    },
  },

  // stainless sunburst crown: stacked arches studded with triangular windows, eagles at the corners, a needle on top
  ny_crown: {
    era: 1930, fit: (r, lg, ar) => r >= 5 && ar < 1.6,
    make(b, rnd) { b.H = Math.min(lerp(55, 95, rnd()), b.R * 11 + 6); b.ins = b.R * 0.18; b.win = W(7, 3, 2.3, b.seed & 0xffff); b.nc = 4 + ((rnd() * 2) | 0); b.fk = rnd() < 0.5 ? 'steel' : 'gold'; },
    draw(b) {
      const c = R.ctx, zb = b.H * 0.18, zs = 0.3 + b.H * ease(seg(b.h, 0, 0.78)), cg = ease(seg(b.h, 0.7, 1)), ins = b.ins;
      box(b.x0, b.y0, b.x1, b.y1, 0, Math.min(zs, zb), { fill: R.C.stone, shade: b.shade, seed: b.seed }); winAll(0, Math.min(zs, zb), b.win);
      let z = Math.min(zs, zb);
      if (zs > zb) { box(b.x0 + ins, b.y0 + ins, b.x1 - ins, b.y1 - ins, zb, zs, { fill: R.C.stone, shade: b.shade, seed: b.seed + 1 }); winAll(zb, zs, b.win); z = zs; }
      if (cg > 0.01) {
        // eagle gargoyles leaning out from the corners
        const hw0 = Math.min(b.w, b.d) / 2 - ins;
        for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const x = b.mx + dx * hw0, y = b.my + dy * hw0, p = proj(x, y, z - 1.2), q = proj(x + dx * 2.4 * cg, y + dy * 2.4 * cg, z - 0.6), r = proj(x, y, z - 0.2);
          c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.closePath(); fs(col(b.fk));
        }
        const n = b.nc, hc = 2.6 * cg, tiers = [];
        for (let i = 0; i < n; i++) { const hw = hw0 * (0.92 - i * 0.16); tiers.push([hw, z]); box(b.mx - hw, b.my - hw, b.mx + hw, b.my + hw, z, z + hc, { fill: col(b.fk), shade: 2, seed: b.seed + 5 + i }); z += hc; }
        // arches, top tier first so the lower ones overlap the upper
        for (let i = n - 1; i >= 0; i--) {
          const [hw, z0] = tiers[i], za = z0 + hc, ah = hw * 0.95 * cg, P = [[b.mx - hw, b.my - hw, b.mx + hw, b.my - hw, R.cy < b.my - hw], [b.mx + hw, b.my - hw, b.mx + hw, b.my + hw, R.cx > b.mx + hw], [b.mx + hw, b.my + hw, b.mx - hw, b.my + hw, R.cy > b.my + hw], [b.mx - hw, b.my + hw, b.mx - hw, b.my - hw, R.cx < b.mx - hw]];
          for (const [xa, ya, xb, yb, v] of P) {
            if (!v) continue;
            const pts = []; for (let j = 0; j <= 16; j++) { const a = (j / 16) * PI; pts.push(0.5 - Math.cos(a) * 0.5, za + Math.sin(a) * ah); }
            vpoly(xa, ya, xb, yb, pts); fs(col(b.fk));
            const tw = 7, lit = Math.floor(R.t * 2.2 + i * 2);
            for (let j = 0; j < tw; j++) {
              const a0 = ((j + 0.2) / tw) * PI, a1 = ((j + 0.8) / tw) * PI, am = (a0 + a1) / 2, r0 = 0.62, r1 = 0.92;
              vpoly(xa, ya, xb, yb, [0.5 - Math.cos(a0) * 0.5 * r1, za + Math.sin(a0) * ah * r1, 0.5 - Math.cos(a1) * 0.5 * r1, za + Math.sin(a1) * ah * r1, 0.5 - Math.cos(am) * 0.5 * r0, za + Math.sin(am) * ah * r0]);
              c.fillStyle = (j + lit) % 4 === 0 && R.S.night ? R.lit : R.ink; c.fill();
            }
          }
        }
        const p = proj(b.mx, b.my, z + hw0 * 0.3 * cg), h = 12 * cg * p[2];
        c.beginPath(); c.moveTo(p[0] - 0.5 * p[2], p[1]); c.lineTo(p[0], p[1] - h); c.lineTo(p[0] + 0.5 * p[2], p[1]); c.closePath(); fs(col(b.fk));
        z += 12 * cg;
      }
      b.zt = z; dust(b);
    },
  },

  // the mooring-mast skyscraper: podium, long shaft, wings, a stack of drums and a beacon
  ny_empire: {
    era: 1931, fit: (r, lg, ar) => r >= 6 && ar < 1.8,
    make(b, rnd) {
      b.H = Math.min(lerp(70, 110, rnd()), b.R * 12 + 6); const R_ = b.R, H = b.H;
      b.tiers = [{ h: H * 0.07, ix: 0, iy: 0, fill: 'stone', wn: W(7, 3.2, 2.5) }, { h: H * 0.75, ix: R_ * 0.22, iy: R_ * 0.18, fill: 'stone', wn: W(7, 3.2, 2.4, b.seed & 0xffff) }, { h: H * 0.1, ix: R_ * 0.36, iy: R_ * 0.36, fill: 'stone', band: true }, { h: H * 0.08, ix: R_ * 0.5, iy: R_ * 0.5, fill: 'cream', band: true }];
      b.mode = 0; b.win = W(7, 3.2, 2.4);
    },
    draw(b) {
      stack(b); const g = smooth(0.82, 1, b.h), c = R.ctx;
      if (g > 0) {
        const r = b.R * 0.3; let z = b.zt;
        cyl(b.mx, b.my, r, z, z + 3 * g, { fill: R.C.cream, rings: 2, fh: 1 }); z += 3 * g;
        cyl(b.mx, b.my, r * 0.75, z, z + 4 * g, { fill: R.C.steel, rings: 3, fh: 1, shade: 2 }); z += 4 * g;
        const q = cyl(b.mx, b.my, r * 0.5, z, z + 2 * g, { fill: R.C.steel, dome: r * 0.5 * g });
        const y = q[1] - r * 0.5 * g * q[2]; c.beginPath(); c.moveTo(q[0], y); c.lineTo(q[0], y - 9 * g * q[2]); c.stroke();
        if (fract(R.t * 0.6 + b.phase) < 0.5) { c.beginPath(); c.arc(q[0], y - 9 * g * q[2], 0.6 * q[2], 0, TAU); c.fillStyle = R.red; c.fill(); }
        b.zt = z + 2 * g;
      }
      dust(b);
    },
  },

  // slab with setbacks on its long sides and a radiant crest (the Rockefeller kind)
  ny_slab: {
    era: 1933, fit: (r, lg) => lg >= 18 && r >= 5,
    make(b, rnd) {
      b.H = Math.min(lerp(50, 90, rnd()), b.R * 14 + 10); const ax = b.w >= b.d ? 0 : 1, sh = Math.min(b.w, b.d);
      b.tiers = []; let ins = 0; const n = 4 + ((rnd() * 2) | 0);
      for (let i = 0; i < n; i++) { const h = b.H * (i ? 0.22 : 0.35); b.tiers.push({ h, ix: ax ? ins : 1, iy: ax ? 1 : ins, fill: 'stone', wn: W(7, 3.2, 2.2, b.seed & 0xffff), band: i === n - 1 }); ins = Math.min(sh / 2 - 2, ins + sh * lerp(0.06, 0.1, rnd())); }
      const s = b.tiers.reduce((a, t) => a + t.h, 0); for (const t of b.tiers) t.h *= b.H / s;
      b.mode = 0; b.ax2 = ax;
    },
    draw(b) {
      stack(b); const t = b.lt, g = smooth(0.85, 1, b.h);
      if (t && g > 0) {
        const ax = b.ax2, x0 = b.x0 + t.ix, x1 = b.x1 - t.ix, y0 = b.y0 + t.iy, y1 = b.y1 - t.iy, c = R.ctx;
        const face = ax === 0 ? (R.cy < y0 ? [x0, y0, x1, y0] : R.cy > y1 ? [x1, y1, x0, y1] : null) : R.cx < x0 ? [x0, y1, x0, y0] : R.cx > x1 ? [x1, y0, x1, y1] : null;
        if (face) {
          for (let j = 0; j < 9; j++) { const a0 = (j / 9) * PI, a1 = ((j + 0.5) / 9) * PI; vpoly(...face, [0.5, b.zt, 0.5 - Math.cos(a0) * 0.3, b.zt + Math.sin(a0) * 6 * g, 0.5 - Math.cos(a1) * 0.3, b.zt + Math.sin(a1) * 6 * g]); fs(R.C.gold); }
          vpoly(...face, [0.38, b.zt, 0.5, b.zt + 2 * g, 0.62, b.zt]); fs(R.C.gold);
        }
        b.zt += 6 * g;
      }
      dust(b);
    },
  },

  // International Style: a bronze tower on an open plaza with pools, or a glass slab over a floating podium
  ny_glass: {
    era: 1958, fit: (r) => r >= 6,
    make(b, rnd) {
      b.v = rnd() < 0.55 ? 0 : 1; b.H = Math.min(lerp(40, 80, rnd()), b.R * 11 + 6); b.ax = b.w >= b.d ? 0 : 1;
      b.win = W(4, 3.4, 1.9, b.seed & 0xffff);
    },
    draw(b) {
      const c = R.ctx;
      if (b.v === 0) {
        const ix = b.w * 0.2, z = 0.3 + b.H * b.h;
        c.lineWidth = R.lw * 0.6; for (const sg of [-1, 1]) { const x = b.mx + sg * b.w * 0.3; planePath(x - b.w * 0.12, b.y0 + 1, x + b.w * 0.12, b.y0 + b.d * 0.32, 0.05); c.fillStyle = R.wash; c.fill(); c.stroke(); } c.lineWidth = R.lw;
        box(b.x0 + ix, b.y0 + b.d * 0.42, b.x1 - ix, b.y1 - b.d * 0.08, 0, z, { fill: R.S.night ? '#2c2a26' : '#5a4a3a', shade: 0, seed: b.seed });
        c.strokeStyle = R.C.gold; winAll(0, z, b.win); c.strokeStyle = R.ink;
        b.zt = z;
      } else {
        const zp = 0.3 + 5.2 * ease(seg(b.h, 0, 0.3)), ax = b.ax;
        c.lineWidth = R.lw * 0.8; c.beginPath();
        for (let x = b.x0 + 2; x < b.x1 - 1; x += 5) for (const y of [b.y0 + 2, b.y1 - 2]) { const p = proj(x, y, 0), q = proj(x, y, zp - 2.4); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
        c.stroke(); c.lineWidth = R.lw;
        box(b.x0, b.y0, b.x1, b.y1, Math.max(0, zp - 2.4), zp, { fill: R.C.glass, seed: b.seed }); winAll(Math.max(0, zp - 2.4), zp, W(2, 1.2, 2));
        const zt = zp + (b.H - 5) * ease(seg(b.h, 0.25, 1)), sx = ax ? b.w * 0.36 : b.w * 0.12, sy = ax ? b.d * 0.12 : b.d * 0.36;
        if (zt > zp + 0.3) { box(b.x0 + sx, b.y0 + sy, b.x1 - sx, b.y1 - sy, zp, zt, { fill: R.C.glass, shade: 9, seed: b.seed + 1 }); c.strokeStyle = R.S.night ? R.C.teal : R.ink; winAll(zp, zt, b.win); c.strokeStyle = R.ink; }
        b.zt = Math.max(zp, zt);
      }
      dust(b);
    },
  },

  // spiral museum: white rings widening as they rise, a ramp of visitors circling inside
  ny_gugg: {
    era: 1959, fit: (r, lg, ar) => r >= 6 && ar < 1.6,
    make(b, rnd) { b.n = 4; b.r0 = b.R * 0.5; b.dr = b.R * 0.09; b.rh = lerp(2.6, 3.2, rnd()); b.H = b.n * b.rh; b.lo = Math.min(b.lo, 0.2); },
    draw(b) {
      const c = R.ctx, ox = b.mx - b.R * 0.18, rx = b.mx + b.R * 0.62, ry = b.my + b.R * 0.55;
      const rot = () => { cyl(rx, ry, b.R * 0.28, 0, 0.4 + 6 * b.h, { fill: R.C.cream, rings: 2, fh: 2, dome: b.R * 0.2 * b.h, dfill: R.C.glass }); };
      const main = () => {
        let z = 0;
        for (let i = 0; i < b.n; i++) {
          const e = ease(clamp(b.h * b.n - i)); if (e <= 0.01 && i) break;
          const r = b.r0 + i * b.dr, h = Math.max(0.3, b.rh * e);
          const q = cyl(ox, b.my, r, z, z + h, { fill: R.S.night ? R.C.stone : '#faf6ea', r1: r + b.dr * 0.6 });
          if (q[3] > 5 * R.u) { c.lineWidth = R.lw * 0.5; c.setLineDash([0.7 * q[2], 1.1 * q[2]]); c.lineDashOffset = -R.t * 2 * q[2] * (i & 1 ? 1 : -1); c.beginPath(); c.ellipse(q[0], q[1] + h * 0.55 * q[2], (q[3] + r * q[2]) / 2, (q[4] + q[4] * r / (r + b.dr * 0.6)) / 2, 0, 0, PI); c.stroke(); c.setLineDash([]); c.lineWidth = R.lw; }
          z += h;
        }
        const q = gcircle(ox, b.my, b.r0 + (b.n - 1) * b.dr + b.dr * 0.4, z); c.fillStyle = R.C.glass; c.fill(); c.stroke();
        b.zt = z;
      };
      if ((rx - ox) * R.sin + (ry - b.my) * R.cos > 0) { rot(); main(); } else { main(); rot(); }
      dust(b);
    },
  },

  // faceted obelisk: square base, square top turned 45°, eight triangles between, and a spire
  ny_taper: {
    era: 2014, fit: (r, lg, ar) => r >= 6 && ar < 1.4,
    make(b, rnd) { b.H = Math.min(lerp(80, 125, rnd()), b.R * 13 + 10); b.a = b.R * 0.86; },
    draw(b) {
      const c = R.ctx, a = b.a, zb = 0.3 + b.H * 0.12 * b.h, zt = zb + b.H * 0.88 * ease(seg(b.h, 0.1, 1)), at = a * 0.72, X = b.mx, Y = b.my;
      box(X - a, Y - a, X + a, Y + a, 0, zb, { fill: R.C.steel, shade: b.shade, seed: b.seed }); winAll(0, zb, W(3, 2.5, 1.4));
      if (zt > zb + 0.5) {
        const Bc = [[X - a, Y - a], [X + a, Y - a], [X + a, Y + a], [X - a, Y + a]], Tv = [[X, Y - at], [X + at, Y], [X, Y + at], [X - at, Y]];
        const tris = [];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push([[...Bc[i], zb], [...Bc[j], zb], [...Tv[i], zt]]); tris.push([[...Tv[(i + 3) % 4], zt], [...Bc[i], zb], [...Tv[i], zt]]); }
        const camz = R.camH;
        for (const T of tris) {
          const [A, Bq, Cq] = T, ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], vx = Cq[0] - A[0], vy = Cq[1] - A[1], vz = Cq[2] - A[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const mx = (A[0] + Bq[0] + Cq[0]) / 3 - X, my = (A[1] + Bq[1] + Cq[1]) / 3 - Y; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; nz = -nz; }
          if ((R.cx - A[0]) * nx + (R.cy - A[1]) * ny + (camz - A[2]) * nz <= 0) continue;
          const p = T.map((q) => proj(q[0], q[1], q[2])); c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); c.lineTo(p[2][0], p[2][1]); c.closePath();
          const l = Math.hypot(nx, ny), sx = nx / l, sy = ny / l; fs(R.C.glass);
          const st = sx < -0.5 ? 2 : sy > 0.5 ? 1 : sx > 0.5 ? 9 : 0; if (st) tone(st, p[0][0], p[0][1]);
        }
        const p = proj(X, Y, zt), g = smooth(0.9, 1, b.h); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 22 * g * p[2]); c.stroke();
        c.beginPath(); c.rect(p[0] - 0.8 * p[2], p[1] - 4 * g * p[2], 1.6 * p[2], 4 * g * p[2]); fs(R.C.steel);
        b.zt = zt + 22 * g;
      } else b.zt = zb;
      dust(b);
    },
  },

  // pencil supertall: a slender tower with open mechanical floors, or a feathered setback crown
  ny_pencil: {
    era: 2016, fit: (r) => r >= 3.5 && r <= 10,
    make(b, rnd) { b.hw = Math.min(b.R, 5.5); b.H = Math.min(lerp(115, 175, rnd()), b.hw * 30); b.v = rnd() < 0.5 ? 0 : 1; b.win = W(4, 4, b.v ? 1.6 : 2.6, b.seed & 0xffff); b.dx = rnd() < 0.5 ? 1 : -1; },
    draw(b) {
      const c = R.ctx, hw = b.hw, z = 0.3 + b.H * b.h, X = b.mx, Y = b.my;
      if (b.v === 0) {
        const seg_ = 48; let z0 = 0;
        while (z0 < z) { const z1 = Math.min(z, z0 + seg_ - 4); box(X - hw, Y - hw, X + hw, Y + hw, z0, z1, { fill: R.C.cream, shade: b.shade, seed: b.seed }); winAll(z0, z1, b.win); if (z1 >= z) break; box(X - hw * 0.8, Y - hw * 0.8, X + hw * 0.8, Y + hw * 0.8, z1, Math.min(z, z1 + 4), { fill: R.C.dark, seed: b.seed + 1 }); z0 = z1 + 4; }
      } else {
        const zc = z * 0.78; box(X - hw, Y - hw * 0.7, X + hw, Y + hw * 0.7, 0, zc, { fill: R.C.stone, shade: b.shade, seed: b.seed }); winAll(0, zc, W(3, 3.6, 1.5));
        for (let i = 0; i < 6; i++) { const f0 = i / 6, za = lerp(zc, z, f0), zb = lerp(zc, z, (i + 1) / 6), cut = hw * 2 * ((i + 1) / 7) ** 1.6; const x0 = b.dx > 0 ? X - hw : X - hw + cut, x1 = b.dx > 0 ? X + hw - cut : X + hw; box(x0, Y - hw * 0.7, x1, Y + hw * 0.7, za, zb, { fill: R.C.stone, shade: b.shade, seed: b.seed + i }); winAll(za, zb, W(3, 3.6, 1.5)); }
      }
      b.zt = z; dust(b);
    },
  },

  // the honeycomb stair: a copper basket of flights widening as it rises
  ny_vessel: {
    era: 2019, fit: (r, lg, ar) => r >= 6 && ar < 1.5,
    make(b) { b.H = b.R * 2.2; b.lo = 0.15; },
    draw(b) {
      const c = R.ctx; c.lineWidth = R.lw * 0.6; gcircle(b.mx, b.my, b.R * 0.95, 0); c.stroke(); c.lineWidth = R.lw;
      local(b.mx, b.my, 0);
      const S = b.R, m = 8, n = 12, ky = Math.max(0.2, R.ky), rot = R.t * 0.05, rows = Math.max(1, Math.round(m * b.h)), P = [];
      for (let j = 0; j <= rows; j++) { const r = S * (0.3 + 0.62 * (j / m)), y = j * S * 0.27, row = []; for (let i = 0; i < n; i++) { const a = ((i + (j & 1) * 0.5) / n) * TAU + rot; row.push([Math.cos(a) * r, y + Math.sin(a) * r * ky, Math.sin(a)]); } P.push(row); }
      for (const pass of [0, 1]) {
        c.beginPath();
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
          const a = P[j][i], q = P[j + 1][i], q2 = P[j + 1][(i + (j & 1 ? 1 : n - 1)) % n];
          for (const e of [q, q2]) { if ((a[2] + e[2] > 0) !== !pass) continue; c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); }
        }
        if (pass) { c.lineWidth = (R.lw * 3.2) / R.ls; c.stroke(); c.lineWidth = (R.lw * 1.8) / R.ls; c.strokeStyle = R.C.copper; c.stroke(); c.strokeStyle = R.ink; }
        else { c.lineWidth = (R.lw * 0.7) / R.ls; c.stroke(); }
      }
      c.lineWidth = R.lw / R.ls; const top = P[rows]; c.beginPath(); top.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke();
      unlocal(); b.zt = rows * S * 0.27;
    },
  },

  // Broadway house: marquee of chasing bulbs and a tall blade sign
  ny_theater: {
    era: 1912, fit: (r, lg) => r >= 4.5 && lg >= 10,
    make(b, rnd) { b.H = lerp(9, 15, rnd()); const nm = ['LYRIC', 'BIJOU', 'GAIETY', 'MAJESTIC', 'RIALTO', 'EMPIRE', 'PALACE', 'REGAL', 'STAR']; b.nm = nm[(rnd() * nm.length) | 0]; b.win = W(8, 4, 3, b.seed & 0xffff); b.fk = rnd() < 0.5 ? 'cream' : 'brick'; },
    draw(b) {
      const c = R.ctx, z = 0.3 + b.H * b.h, g = smooth(0.4, 1, b.h), on = R.S.night ? R.lit : R.C.gold;
      const fac = () => { box(b.x0, b.y0, b.x1, b.y1, 0, z, { fill: col(b.fk), shade: b.shade, seed: b.seed }); winAll(4.2, z, b.win); };
      const mq = () => {
        if (g <= 0.02) return;
        box(b.x0 + 0.8, b.y0 - 1.9 * g, b.x1 - 0.8, b.y0, 3.6, 3.6 + 1.6 * g, { fill: R.C.red, seed: b.seed + 1 });
        if (B.vis[0]) {
          wallText(0, b.nm, 3.6 + 0.35 * g, 1.05 * g, R.C.cream, { font: F.deco, fit: 0.7 });
          const k2 = 1, X = B.X, S = B.S, n = 14, ph = Math.floor(R.t * 5);
          for (let i = 0; i < n; i++) for (const zz of [3.75, 3.6 + 1.45 * g]) { const u = (i + 0.5) / n, x = X[0] + (X[k2] - X[0]) * u, s = S[0] + (S[k2] - S[0]) * u, y = R.Y0 + (R.camH - zz) * s; c.beginPath(); c.arc(x, y, 0.22 * s, 0, TAU); c.fillStyle = (i + ph) % 3 ? on : R.ink; c.fill(); }
        }
        const bx = b.x1 - 1.6, bz1 = z + 5 * g;
        box(bx - 0.3, b.y0 - 2.6 * g, bx + 0.3, b.y0, 5, bz1, { fill: R.C.dark, seed: b.seed + 2 });
        const k = B.vis[1] ? 1 : B.vis[3] ? 3 : -1;
        if (k >= 0) { const L = b.nm.length, sz = Math.min(2, (bz1 - 6) / L) * 0.85; for (let i = 0; i < L; i++) wallText(k, b.nm[i], bz1 - 1 - (i + 1) * sz * 1.15, sz, (i + Math.floor(R.t * 3)) % L === 0 ? R.C.cream : on, { font: F.sign, fit: 0.95, min: 2 }); }
      };
      if (R.cy < b.y0) { fac(); mq(); } else { mq(); fac(); }
      b.zt = z; dust(b);
    },
  },

  // corner bodega: striped awning, painted sign band, a blinking OPEN
  ny_bodega: {
    era: 1968, fit: (r, lg) => r >= 3.5 && r <= 10 && lg >= 7,
    make(b, rnd) { b.up = rnd() < 0.55 ? 3 * (1 + ((rnd() * 3) | 0)) : 0; b.H = 5 + b.up; const s = ['DELI · GROCERY', 'BODEGA', 'CANDY · SODA', 'LOTTO · DELI', 'MINI MARKET', 'GROCERY 24 HR']; b.sg = s[(rnd() * s.length) | 0]; b.aw = rnd() < 0.5 ? R.C.red : R.C.teal; b.gs = (rnd() * 1e6) | 0; },
    draw(b) {
      const c = R.ctx, zs = 0.3 + 5 * ease(seg(b.h, 0, 0.5)), zt = zs + b.up * ease(seg(b.h, 0.4, 1));
      const awn = () => {
        const g = smooth(0.2, 0.8, b.h); if (g < 0.05) return; const n = Math.max(3, Math.round(b.w / 1.2));
        for (let i = 0; i < n; i++) { const xa = lerp(b.x0 + 0.3, b.x1 - 0.3, i / n), xb = lerp(b.x0 + 0.3, b.x1 - 0.3, (i + 1) / n), a = proj(xa, b.y0, 3.4), d = proj(xb, b.y0, 3.4), e = proj(xb, b.y0 - 1.8 * g, 2.6), f = proj(xa, b.y0 - 1.8 * g, 2.6); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.closePath(); fs(i & 1 ? R.C.cream : b.aw); }
      };
      const body = () => {
        box(b.x0, b.y0, b.x1, b.y1, 0, zs, { fill: R.C.cream, shade: b.shade, seed: b.seed }); winAll(0, 3.2, W(2, 1.6, 3));
        if (B.vis[0]) { wallText(0, b.sg, 3.85, 0.9, R.C.red, { font: F.sign, fit: 0.85 }); if (fract(R.t * 0.8 + b.phase) < 0.6) wallText(0, 'OPEN', 1.4, 0.6, '#ff3d6e', { font: F.sign, u: 0.78, fit: 0.3 }); }
        const k = visFace(3, 1); if (k >= 0) tag(k, b.gs, 1.6, 0.9);
        if (zt > zs + 0.3) { box(b.x0 + 0.2, b.y0 + 0.4, b.x1 - 0.2, b.y1 - 0.2, zs, zt, { fill: R.C.brick, shade: b.shade, seed: b.seed + 1 }); winAll(zs, zt, W(0, 3, 2.3)); const fk = visFace(0, 2); if (fk >= 0) fireEscape(fk, zs - 3, zt, 3, 0.25, 0.7); }
      };
      if (R.cy < b.y0) { body(); awn(); } else { awn(); body(); }
      b.zt = zt; dust(b);
    },
  },

  // stainless railcar diner with a neon sign on the roof
  ny_diner: {
    era: 1941, fit: (r, lg) => r >= 3.5 && r <= 8 && lg >= 9,
    make(b) { b.ax = b.w >= b.d ? 0 : 1; b.H = 6; },
    draw(b) {
      const c = R.ctx, z = 0.3 + 3.8 * b.h, ax = b.ax, ix = ax ? b.w * 0.15 : 0.6, iy = ax ? 0.6 : b.d * 0.15;
      box(b.x0 + ix, b.y0 + iy, b.x1 - ix, b.y1 - iy, 0, z, { fill: R.C.steel, shade: 9, seed: b.seed }); winAll(0.6, z, W(2, 0.9, 2));
      if (B.vis[0] || B.vis[2]) { const k = B.vis[0] ? 0 : 2; wallText(k, '— DINER —', 0.8, 0.7, R.C.red, { font: F.deco, fit: 0.6 }); }
      roof(b.x0 + ix - 0.2, b.y0 + iy - 0.2, b.x1 - ix + 0.2, b.y1 - iy + 0.2, z, 1.2 * b.h, ax, 0, { fill: R.C.steel, shade: 2 });
      const g = smooth(0.6, 1, b.h);
      if (g > 0) { const sx = ax ? b.mx : b.mx, w = ax ? 0.15 : Math.min(3.4, b.w * 0.3), d = ax ? Math.min(3.4, b.d * 0.3) : 0.15; box(sx - w, b.my - d, sx + w, b.my + d, z + 1.2, z + 1.2 + 2 * g, { fill: R.C.red, seed: b.seed + 2 }); const k = visFace(0, 2, 1, 3); if (k >= 0) wallText(k, 'DINER', z + 1.6, 1.2 * g, fract(R.t * 0.5) < 0.85 ? (R.S.night ? R.lit : R.C.cream) : R.C.red, { font: F.sign, fit: 0.9 }); }
      b.zt = z + 1.2; dust(b);
    },
  },

  // plain deco mid-rise: the common fabric of the 1920s–30s streets (also the plinth wild things grow from)
  ny_deco: {
    era: 1928, fit: (r) => r >= 3.5,
    make(b, rnd, dist, o) {
      const r = rnd(); b.H = o.H || (b.wild ? lerp(12, 24, r) : dist === 0 ? lerp(8, 16, r) : dist === 1 ? lerp(12, 40, r * r) : lerp(22, 80, r * r)); b.H = Math.min(b.H, b.R * 9 + 6);
      const n = b.wild || b.H < 18 ? 1 : Math.min(3, 1 + ((rnd() * 3) | 0)); b.tiers = []; let ins = 0, rest = b.H;
      const fk = ['stone', 'cream', 'brick', 'stone'][(rnd() * 4) | 0];
      for (let i = 0; i < n; i++) { const h = i === n - 1 ? rest : rest * lerp(0.5, 0.7, rnd()); rest -= h; b.tiers.push({ h, ix: ins, iy: ins, fill: fk, band: i === n - 1 || rnd() < 0.5, wn: W(rnd() < 0.6 ? 7 : 0, 3.2, lerp(2.2, 3, rnd()), b.seed & 0xffff) }); ins = Math.min(b.R - 1.5, ins + b.R * lerp(0.12, 0.25, rnd())); }
      b.mode = n > 1 && rnd() < 0.5 ? 1 : 0; const t = b.tiers[n - 1]; genRoof(b, rnd, t.ix + 0.5, t.iy + 0.5);
    },
    draw(b) { stack(b); if (!b.wild) drawRoof(b); dust(b); },
  },

  // post-war office: a plain glass-and-spandrel box with ribbon windows
  ny_office: {
    era: 1965, fit: (r) => r >= 4,
    make(b, rnd, dist) { const r = rnd(); b.H = Math.min(dist === 2 ? lerp(30, 75, r) : lerp(14, 40, r), b.R * 9 + 6); b.win = W(2, 3.4, 2, b.seed & 0xffff); b.fk = rnd() < 0.5 ? 'glass' : 'steel'; b.pl = rnd() < 0.5; genRoof(b, rnd, b.pl ? 2 : 0.6, b.pl ? 2 : 0.6); },
    draw(b) { const z = 0.3 + b.H * b.h, i = b.pl ? 1.5 : 0; box(b.x0 + i, b.y0 + i, b.x1 - i, b.y1 - i, 0, z, { fill: col(b.fk), shade: b.shade, seed: b.seed }); winAll(0, z, b.win); b.zt = z; drawRoof(b); dust(b); },
  },
};

// ---- park, plaza and fairground pieces --------------------------------------------
const SP = {
  // Liberty on her star-shaped fort
  ny_liberty: {
    era: 1886, make(b) { b.H = 30; b.lo = 0.25; b.period = lerp(50, 80, hash(b.seed, 1)); },
    draw(b) {
      const c = R.ctx, g = ease(b.h), r = b.R * 0.9, P = [];
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, rr = i % 2 ? r * 0.62 : r; P.push(b.mx + Math.cos(a) * rr, b.my + Math.sin(a) * rr); }
      const hull = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; hull.push(b.mx + Math.cos(a) * r, b.my + Math.sin(a) * r); }
      prism(hull, 0, 1.6, { fill: R.C.stone, shade: 8, seed: b.seed });
      box(b.mx - r * 0.3, b.my - r * 0.3, b.mx + r * 0.3, b.my + r * 0.3, 1.6, 1.6 + 8 * g, { fill: R.C.stone, shade: 2, seed: b.seed + 1 }); winAll(1.6, 1.6 + 8 * g, W(8, 3, 2));
      const z = 1.6 + 8 * g; local(b.mx, b.my, z); const S = r * 0.34 * (0.3 + 0.7 * g), cu = R.C.copper;
      c.beginPath(); c.moveTo(-S * 0.55, 0); c.quadraticCurveTo(-S * 0.62, S * 1.6, -S * 0.32, S * 2.6); c.lineTo(S * 0.3, S * 2.6); c.quadraticCurveTo(S * 0.6, S * 1.4, S * 0.55, 0); c.closePath(); fs(cu);
      c.beginPath(); for (let i = 0; i < 4; i++) { const x = -S * 0.4 + i * S * 0.27; c.moveTo(x, S * 0.1); c.quadraticCurveTo(x + S * 0.05, S * 1.2, x - S * 0.02, S * 2.3); } c.stroke();
      c.beginPath(); c.moveTo(S * 0.25, S * 2.4); c.lineTo(S * 0.42, S * 3.6); c.lineTo(S * 0.58, S * 3.55); c.lineTo(S * 0.38, S * 2.35); c.closePath(); fs(cu);
      c.beginPath(); c.moveTo(S * 0.42, S * 3.6); c.lineTo(S * 0.48, S * 4.1); c.lineTo(S * 0.66, S * 4.05); c.lineTo(S * 0.58, S * 3.55); c.closePath(); fs(cu);
      const fl = Math.sin(R.t * 6) * 0.08; c.beginPath(); c.moveTo(S * 0.46, S * 4.1); c.quadraticCurveTo(S * (0.4 + fl), S * 4.5, S * (0.58 + fl), S * 4.8); c.quadraticCurveTo(S * 0.62, S * 4.4, S * 0.68, S * 4.1); c.closePath(); fs(R.C.gold);
      c.beginPath(); c.rect(-S * 0.48, S * 1.5, S * 0.3, S * 0.42); fs(cu);
      c.beginPath(); c.arc(0, S * 2.85, S * 0.26, 0, TAU); fs(cu);
      c.beginPath(); for (let i = 0; i < 7; i++) { const a = PI * (0.15 + (0.7 * i) / 6); c.moveTo(Math.cos(a) * S * 0.28, S * 2.95 + Math.sin(a) * S * 0.28); c.lineTo(Math.cos(a) * S * 0.62, S * 2.95 + Math.sin(a) * S * 0.62); } c.lineWidth = (R.lw * 1.6) / R.ls; c.stroke();
      unlocal(); b.zt = z + S * 4.8;
    },
  },

  // the 1964 globe: steel meridians, three orbit rings with their satellites
  ny_unisphere: {
    era: 1964, make(b) { b.H = 20; b.lo = 0.3; },
    draw(b) {
      const c = R.ctx; c.lineWidth = R.lw * 0.6; gcircle(b.mx, b.my, b.R * 0.95, 0); c.fillStyle = R.wash; c.fill(); c.stroke();
      for (let i = 0; i < 3; i++) { gcircle(b.mx, b.my, b.R * 0.9 * fract(R.t * 0.15 + i / 3), 0); c.stroke(); } c.lineWidth = R.lw;
      const g = ease(b.h), r = b.R * 0.55 * (0.3 + 0.7 * g), z = 3 + r * 1.05;
      local(b.mx, b.my, 0); c.beginPath(); c.moveTo(-r * 0.15, 0); c.lineTo(0, z - r); c.lineTo(r * 0.15, 0); c.closePath(); fs(R.C.steel); unlocal();
      local(b.mx, b.my, z); const rot = R.t * 0.12;
      c.save(); c.rotate(0.4); c.lineWidth = (R.lw * 0.6) / R.ls; c.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI + rot, sx = Math.cos(a); c.moveTo(0, r); c.ellipse(0, 0, Math.abs(sx) * r + 0.001, r, 0, -PI / 2, PI / 2, sx < 0); }
      for (let j = -3; j <= 3; j++) { const y = (j / 4) * r, w = Math.sqrt(r * r - y * y); c.moveTo(-w, y); c.lineTo(w, y); }
      c.stroke(); c.lineWidth = R.lw / R.ls; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.fillStyle = R.C.copper; c.globalAlpha = 0.8;
      for (let i = 0; i < 5; i++) { const a = rot * 2 + i * 1.3, x = Math.sin(a) * r * 0.7; if (Math.cos(a) < 0) continue; puff(x, (hash(i, 3) - 0.5) * r * 1.1, r * (0.18 + 0.12 * hash(i, 5)), i + 3, 5, 1.2); c.fill(); }
      c.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { const tl = -0.6 + i * 0.6, rr = r * (1.2 + i * 0.08); c.save(); c.rotate(tl); c.beginPath(); c.ellipse(0, 0, rr, rr * 0.22, 0, 0, TAU); c.stroke(); const a = R.t * (0.5 + i * 0.2) + i * 2; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.22, r * 0.06, 0, TAU); fs(R.C.gold); c.restore(); }
      c.restore(); unlocal(); b.zt = z + r;
    },
  },

  // 1939: the three-sided needle and the great white sphere, joined by a ramp
  ny_trylon: {
    era: 1939, make(b) { b.H = 40; b.lo = 0.25; },
    draw(b) {
      const c = R.ctx, g = ease(b.h), r = b.R * 0.4, sx = b.mx + b.R * 0.35, tx = b.mx - b.R * 0.45;
      const sphere = () => { local(sx, b.my, 0); const z = r * (0.9 + 0.2 * g); c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * r * 0.25, 0); c.lineTo(i * r * 0.12, z - r * 0.7); } c.stroke(); c.beginPath(); c.arc(0, z, r * (0.4 + 0.6 * g), 0, TAU); fs(R.S.night ? R.C.stone : '#fbf7ec'); c.save(); c.clip(); c.beginPath(); c.arc(r * 0.35, z - r * 0.3, r, 0, TAU); tone(7); c.restore(); unlocal(); };
      const needle = () => { const h = b.R * 3.2 * g + 1; prism([tx - r * 0.45, b.my - r * 0.35, tx + r * 0.45, b.my - r * 0.35, tx, b.my + r * 0.5], 0, 0.6, { fill: R.C.stone }); local(tx, b.my, 0.6); c.beginPath(); c.moveTo(-r * 0.45, 0); c.lineTo(0, h); c.lineTo(r * 0.45, 0); c.closePath(); fs(R.S.night ? R.C.stone : '#fbf7ec'); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, h); c.moveTo(-r * 0.45, 0); c.lineTo(r * 0.1, 0); tone(0); c.stroke(); unlocal(); };
      if (sx * R.sin > tx * R.sin) { sphere(); needle(); } else { needle(); sphere(); }
      local(b.mx, b.my, 0); c.lineWidth = (R.lw * 1.2) / R.ls; c.beginPath(); const L = b.R * 0.9 * g; for (let i = 0; i <= 20; i++) { const u = i / 20, x = -L + u * 2 * L, y = Math.sin(u * PI) * r * 0.8 + u * r * 0.3; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); unlocal();
      b.zt = b.R * 3.2 * g;
    },
  },

  // wooden roller coaster: lattice bents under a looping track and a car chasing round it
  ny_cyclone: {
    era: 1927, make(b, rnd) { b.H = 14; b.lo = 0.3; b.ax = b.w >= b.d ? 0 : 1; },
    draw(b) {
      const c = R.ctx, g = ease(b.h), L = Math.max(b.w, b.d) / 2 - 1, D = Math.min(b.w, b.d) / 2 - 1, N = 40, pts = [];
      for (let i = 0; i < N; i++) { const a = (i / N) * TAU, x = Math.cos(a) * L, y = Math.sin(a) * D * 0.8, h = (5 + 6 * Math.max(0, Math.cos(a - 0.6)) ** 3 + 2.5 * Math.sin(a * 3) ** 2) * g + 0.4; pts.push(b.ax ? [b.mx + y, b.my + x, h] : [b.mx + x, b.my + y, h]); }
      const sc = proj(b.mx, b.my, 0)[2]; c.lineWidth = R.lw * 0.5; c.beginPath();
      for (let i = 0; i < N; i += sc > 2.2 * R.u ? 1 : 2) { const p = pts[i], a = proj(p[0], p[1], 0), q = proj(p[0], p[1], p[2]); c.moveTo(a[0], a[1]); c.lineTo(q[0], q[1]); const n = pts[(i + 1) % N], a2 = proj(n[0], n[1], 0); c.moveTo(a[0], a[1]); c.lineTo(proj(n[0], n[1], n[2])[0], proj(n[0], n[1], n[2])[1]); c.moveTo(a2[0], a2[1]); c.lineTo(q[0], q[1]); }
      c.stroke(); c.lineWidth = R.lw * 1.6; c.beginPath();
      for (let i = 0; i <= N; i++) { const p = pts[i % N], q = proj(p[0], p[1], p[2]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.stroke(); c.lineWidth = R.lw;
      const f = fract(R.t * 0.07) * N;
      for (let k = 0; k < 3; k++) { const ff = (f - k * 0.6 + N) % N, i = Math.floor(ff), u = ff - i, p = pts[i], n = pts[(i + 1) % N], q = proj(lerp(p[0], n[0], u), lerp(p[1], n[1], u), lerp(p[2], n[2], u) + 0.6); c.beginPath(); c.rect(q[0] - 0.8 * q[2], q[1] - 0.6 * q[2], 1.6 * q[2], 1.1 * q[2]); fs(R.C.red); }
      b.zt = 14 * g;
    },
  },

  // the 1939 parachute tower: steel frame, an umbrella crown and chutes dropping and climbing
  ny_parachute: {
    era: 1939, make(b) { b.H = 40; b.lo = 0.25; },
    draw(b) {
      const c = R.ctx, g = ease(b.h), H = b.R * 3.4 * g + 1, w = b.R * 0.25; local(b.mx, b.my, 0);
      c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(sg * w, 0); c.lineTo(sg * w * 0.35, H); } const n = Math.ceil(H / 3); for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, w0 = lerp(w, w * 0.35, f0), w1 = lerp(w, w * 0.35, f1); c.moveTo(-w0, H * f0); c.lineTo(w1, H * f1); c.moveTo(w0, H * f0); c.lineTo(-w1, H * f1); } c.stroke();
      const cr = b.R * 0.9 * g; c.beginPath(); c.moveTo(-cr, H * 0.94); c.quadraticCurveTo(0, H * 1.04, cr, H * 0.94); c.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(0, H); c.lineTo(Math.cos(a) * cr, H * 0.94 + Math.sin(a) * cr * 0.12); c.stroke(); }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4, x = Math.cos(a) * cr * 0.9, f = fract(R.t * 0.05 + i * 0.27), y = H * 0.9 * (f < 0.6 ? f / 0.6 : 1 - ((f - 0.6) / 0.4) ** 2), op = f > 0.6;
        c.beginPath(); c.moveTo(x, H * 0.93); c.lineTo(x, y + 1.6); c.stroke();
        c.beginPath(); if (op) { c.moveTo(x - 1.6, y + 1.2); c.quadraticCurveTo(x, y + 3.4, x + 1.6, y + 1.2); c.closePath(); } else c.rect(x - 0.4, y, 0.8, 1.8); fs(i & 1 ? R.C.red : R.C.cream);
      }
      unlocal(); b.zt = H;
    },
  },

  // carousel under a striped tent roof, horses bobbing round
  ny_carousel: {
    era: 1908, make(b) { b.H = 6; b.lo = 0.3; },
    draw(b) {
      const c = R.ctx, g = ease(b.h), r = b.R * 0.85, z = 0.6 + 3 * g, n = 10;
      cyl(b.mx, b.my, r, 0, 0.6, { fill: R.C.stone });
      local(b.mx, b.my, 0.6); const ky = Math.max(0.2, R.ky), rot = R.t * 0.4;
      c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a) * r; c.moveTo(x, Math.sin(a) * r * ky); c.lineTo(x, Math.sin(a) * r * ky + z - 0.6); } c.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + rot, x = Math.cos(a) * r * 0.75, y = Math.sin(a) * r * 0.75 * ky + 1 + Math.sin(R.t * 2 + i) * 0.3 * g; c.beginPath(); c.ellipse(x, y, 0.8, 0.4, 0, 0, TAU); fs(i & 1 ? R.C.cream : R.C.gold); }
      unlocal();
      const ap = proj(b.mx, b.my, z + r * 0.7 * g), pan = [];
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; pan.push([i, Math.cos(a) * R.sin + Math.sin(a) * R.cos]); }
      pan.sort((p, q) => q[1] - p[1]);
      for (const [i] of pan) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, p = proj(b.mx + Math.cos(a0) * r * 1.05, b.my + Math.sin(a0) * r * 1.05, z), q = proj(b.mx + Math.cos(a1) * r * 1.05, b.my + Math.sin(a1) * r * 1.05, z); c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.closePath(); fs(i & 1 ? R.C.red : R.C.cream); }
      c.beginPath(); c.moveTo(ap[0], ap[1]); c.lineTo(ap[0], ap[1] - 2 * ap[2]); c.stroke();
      b.zt = z + r * 0.7;
    },
  },
};

Object.assign(KINDS, NY, SP);
export const NY_KINDS = NY;
export { genRoof, drawRoof, stack };
