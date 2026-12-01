// Ink renderer: shifted-lens aerial projection (verticals stay vertical, far = smaller)
// plus the pen primitives everything else is drawn with.
import { PI, TAU, lerp, hash } from './util.js';

export const R = {
  ctx: null, W: 0, H: 0, u: 1, px: 0, py: 0, pw: 1, ph: 1, ox: 0,
  cx: 0, cy: 0, th: 0.66, cos: 1, sin: 0, D: 400, camH: 520, vF: 880, F: 1, Y0: 0,
  t: 0, lw: 1, ls: 0, ky: 1,
  ink: '#1b2232', paper: '#ece3cf', wash: 'rgba(88,122,166,.30)', wash2: 'rgba(88,122,166,.15)', red: '#c5452d',
  pat: {}, overlay: [], seed: 1, wildP: 0.085, only: null, onlyKind: null, ch: null, zoom: 1,
  // live controls (Invisible Hands, embed API): multipliers on top of the city's own behaviour
  live: { height: 1, wild: 1, bloom: 0, bump: 0, ink: 1 }, stat: { h: 0, n: 0, w: 0, nw: 0 },
  // style preset (palette) and world hooks (grid, kinds, sky, frame) — see styles.js
  S: null, world: 'tokyo', Wd: {}, C: {}, lit: '#1b2232',
};

const JIT = new Float32Array(1024);
for (let i = 0; i < 1024; i++) JIT[i] = hash(i, 7717) * 2 - 1;
const M = new DOMMatrix();

export function setCamera() {
  const r = R;
  r.cos = Math.cos(r.th); r.sin = Math.sin(r.th);
  r.D = Math.max(380, (1.41 * r.ph * 240) / r.pw) / r.zoom;
  r.camH = r.ch.kH * r.D; r.vF = 2.05 * r.D;
  r.F = r.ph / (r.camH * (1 / r.D - 1 / r.vF));
  r.Y0 = r.py - (r.camH * r.F) / r.vF;
  r.ox = r.px + r.pw / 2;
  r.u = r.F / r.D / 3.3;
  r.lw = Math.max(0.8, 1.05 * r.u) * r.live.ink;
}

export function buildPatterns() {
  const u = R.u;
  const mk = (sz, fn) => {
    sz = Math.max(2, Math.round(sz));
    const cv = document.createElement('canvas'); cv.width = cv.height = sz;
    const g = cv.getContext('2d');
    g.strokeStyle = g.fillStyle = R.ink; g.lineWidth = Math.max(0.8, 0.7 * u);
    fn(g, sz);
    return R.ctx.createPattern(cv, 'repeat');
  };
  R.pat.v = mk(3.4 * u, (g, s) => { g.globalAlpha = 0.8; g.fillRect(0, 0, Math.max(1, 0.8 * u), s); });
  R.pat.vd = mk(2.3 * u, (g, s) => { g.globalAlpha = 0.85; g.fillRect(0, 0, Math.max(1, 0.9 * u), s); });
  R.pat.h = mk(3.4 * u, (g, s) => { g.globalAlpha = 0.75; g.fillRect(0, 0, s, Math.max(1, 0.8 * u)); });
  R.pat.d = mk(5 * u, (g, s) => {
    g.globalAlpha = 0.8; g.beginPath();
    g.moveTo(-1, s + 1); g.lineTo(s + 1, -1); g.moveTo(-1, 1); g.lineTo(1, -1); g.moveTo(s - 1, s + 1); g.lineTo(s + 1, s - 1);
    g.stroke();
  });
  R.pat.zig = mk(6 * u, (g, s) => { g.globalAlpha = 0.8; g.beginPath(); g.moveTo(0, s * 0.7); g.lineTo(s / 2, s * 0.25); g.lineTo(s, s * 0.7); g.stroke(); });
  R.pat.dot = mk(4.4 * u, (g, s) => { g.globalAlpha = 0.75; g.beginPath(); g.arc(s / 2, s / 2, Math.max(0.7, 0.95 * u), 0, TAU); g.fill(); });
}

// world -> [screenX, screenY, pxPerUnit]
export function proj(x, y, z) {
  const dx = x - R.cx, dy = y - R.cy;
  const v = dx * R.sin + dy * R.cos;
  const s = R.F / (v > 1 ? v : 1);
  return [R.ox + (dx * R.cos - dy * R.sin) * s, R.Y0 + (R.camH - z) * s, s];
}

// Tone the current path. 1 wash, 2 hatch, 3 wash+hatch, 4 dense hatch, 5 diagonal, 6 black, 7 screentone, 8 horizontal, 9 light wash
const PATN = [null, null, 'v', 'v', 'vd', 'd', null, 'dot', 'h'];
export function tone(st, ax = 0, ay = 0) {
  const c = R.ctx;
  if (!st) return;
  if (st === 9) { c.fillStyle = R.wash2; c.fill(); return; }
  if (st === 6) { c.fillStyle = R.ink; c.fill(); return; }
  if (st === 1 || st === 3) { c.fillStyle = R.wash; c.fill(); }
  const n = st === 5 && R.S && R.S.zig ? 'zig' : PATN[st];
  if (n) {
    const p = R.pat[n];
    if (R.ls) { M.a = 1 / R.ls; M.d = -1 / R.ls; M.e = 0; M.f = 0; } else { M.a = 1; M.d = 1; M.e = ax; M.f = ay; }
    p.setTransform(M);
    c.fillStyle = p; c.fill();
  }
}

// ---- box -------------------------------------------------------------------
const BX = new Float64Array(4), BS = new Float64Array(4), YB = new Float64Array(4), YT = new Float64Array(4);
// Geometry of the last box drawn (faces: 0:-y 1:+x 2:+y 3:-x ; face k joins corner k and k+1)
export const B = { X: BX, S: BS, vis: [false, false, false, false], z0: 0, z1: 0, lx: 0, ly: 0 };

export function box(x0, y0, x1, y1, z0, z1, o) {
  const c = R.ctx, cs = R.cos, sn = R.sin, F = R.F, ox = R.ox, Y0 = R.Y0, cH = R.camH, cx = R.cx, cy = R.cy;
  const sd = ((o && o.seed) || 0) & 1023, ju = R.u * 0.45;
  for (let k = 0; k < 4; k++) {
    const dx = (k === 1 || k === 2 ? x1 : x0) - cx, dy = (k >= 2 ? y1 : y0) - cy;
    const v = dx * sn + dy * cs, s = F / (v > 1 ? v : 1);
    BX[k] = ox + (dx * cs - dy * sn) * s + JIT[(sd + k) & 1023] * ju;
    BS[k] = s;
    const jy = JIT[(sd + 4 + k) & 1023] * ju;
    YB[k] = Y0 + (cH - z0) * s + jy; YT[k] = Y0 + (cH - z1) * s + jy;
  }
  const vis = B.vis;
  vis[0] = cy < y0; vis[1] = cx > x1; vis[2] = cy > y1; vis[3] = cx < x0;
  B.z0 = z0; B.z1 = z1; B.lx = x1 - x0; B.ly = y1 - y0;
  c.beginPath();
  c.moveTo(BX[0], YT[0]); c.lineTo(BX[1], YT[1]); c.lineTo(BX[2], YT[2]); c.lineTo(BX[3], YT[3]); c.closePath();
  for (let k = 0; k < 4; k++) if (vis[k]) {
    const k2 = (k + 1) & 3;
    c.moveTo(BX[k], YT[k]); c.lineTo(BX[k], YB[k]); c.lineTo(BX[k2], YB[k2]); c.lineTo(BX[k2], YT[k2]);
  }
  c.fillStyle = (o && o.fill) || R.paper; c.fill(); c.stroke();
  if (!o) return;
  if (o.top) {
    c.beginPath(); c.moveTo(BX[0], YT[0]); c.lineTo(BX[1], YT[1]); c.lineTo(BX[2], YT[2]); c.lineTo(BX[3], YT[3]); c.closePath();
    tone(o.top, BX[0], YT[0]);
  }
  const sh = o.shade;
  for (let k = 0; k < 4; k++) {
    if (!vis[k]) continue;
    const st = k === 3 ? sh : k === 2 ? (sh ? 1 : 0) : k === 1 ? (sh ? 9 : 0) : o.front || 0;
    if (!st) continue;
    const k2 = (k + 1) & 3;
    c.beginPath(); c.moveTo(BX[k], YT[k]); c.lineTo(BX[k], YB[k]); c.lineTo(BX[k2], YB[k2]); c.lineTo(BX[k2], YT[k2]); c.closePath();
    tone(st, BX[k], YB[k]);
  }
}

// point on face k of the last box; u along the edge, v 0..1 bottom..top
export function facePt(k, u, v) {
  const k2 = (k + 1) & 3;
  const s = BS[k] + (BS[k2] - BS[k]) * u;
  return [BX[k] + (BX[k2] - BX[k]) * u, R.Y0 + (R.camH - lerp(B.z0, B.z1, v)) * s, s];
}

// window marks on face k of the last box, rows anchored to the top so floors emerge from the ground
export function windows(k, zb, zt, wn, cont) {
  const c = R.ctx, k2 = (k + 1) & 3, xa = BX[k], xb = BX[k2], sa = BS[k], sb = BS[k2], sm = (sa + sb) * 0.5;
  const L = k & 1 ? B.ly : B.lx, fh = wn.fh, fhp = fh * sm, wpx = Math.abs(xb - xa), u_ = R.u;
  if (fhp < 2.7 * u_ || wpx < 5 * u_ || zt - zb < fh * 0.8) return;
  let n = Math.max(1, Math.round(L / wn.pitch));
  if (wpx / n < 2.4 * u_) n = Math.max(1, Math.floor(wpx / (2.4 * u_)));
  const Y0 = R.Y0, cH = R.camH, rows = Math.min(40, Math.floor((zt - zb - 0.3) / fh));
  const lod = fhp < 4 * u_;
  const X = (u) => xa + (xb - xa) * u, Y = (u, z) => Y0 + (cH - z) * (sa + (sb - sa) * u);
  let st = wn.style;
  if (st === 5 && lod) st = 0;
  if (!cont) { c.lineWidth = R.lw * (st === 6 ? 1.25 : 0.6); c.beginPath(); }
  if (st === 0 || st === 6) {
    for (let r = 0; r < rows; r++) { const z = zt - (r + 0.55) * fh; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = X(u); c.moveTo(x, Y(u, z + fh * 0.24)); c.lineTo(x, Y(u, z - fh * 0.24)); } }
  } else if (st === 1) {
    for (let r = 0; r < rows; r++) { const z = zt - (r + 0.55) * fh; for (let i = 0; i < n; i++) { const u0 = (i + 0.22) / n, u1 = (i + 0.78) / n; c.moveTo(X(u0), Y(u0, z)); c.lineTo(X(u1), Y(u1, z)); } }
  } else if (st === 2) {
    for (let r = 0; r < rows; r++) {
      const z = zt - (r + 0.55) * fh;
      c.moveTo(X(0.06), Y(0.06, z + fh * 0.2)); c.lineTo(X(0.94), Y(0.94, z + fh * 0.2));
      if (!lod) { c.moveTo(X(0.06), Y(0.06, z - fh * 0.2)); c.lineTo(X(0.94), Y(0.94, z - fh * 0.2)); }
    }
  } else if (st === 3 || st === 4) {
    const zl = Math.max(zb + 0.4, zt - rows * fh - 0.3);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = X(u); c.moveTo(x, Y(u, zt - 0.5)); c.lineTo(x, Y(u, zl)); }
    const stp = st === 3 ? 3 : 1;
    for (let r = stp - 1; r < rows; r += stp) { const z = zt - (r + 1) * fh; c.moveTo(X(0.03), Y(0.03, z)); c.lineTo(X(0.97), Y(0.97, z)); }
  } else if (st === 7) {
    // deco piers: paired verticals running the full height, spandrel ticks between
    const zl = Math.max(zb + 0.4, zt - rows * fh - 0.3), du = 0.14 / n;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; for (const v of [u - du, u + du]) { const x = X(v); c.moveTo(x, Y(v, zt - 0.4)); c.lineTo(x, Y(v, zl)); } }
    if (!lod) for (let r = 0; r < rows; r++) { const z = zt - (r + 0.5) * fh; for (let i = 0; i < n; i++) { const u0 = (i + 0.5) / n + du * 1.6, u1 = (i + 1.5) / n - du * 1.6; if (u1 > 1) break; c.moveTo(X(u0), Y(u0, z)); c.lineTo(X(u1), Y(u1, z)); } }
  } else if (st === 8) {
    // round-arched windows (cast iron, Romanesque)
    for (let r = 0; r < rows; r++) {
      const z = zt - (r + 0.8) * fh;
      for (let i = 0; i < n; i++) {
        const u0 = (i + 0.25) / n, u1 = (i + 0.75) / n, um = (u0 + u1) / 2;
        c.moveTo(X(u0), Y(u0, z)); c.lineTo(X(u0), Y(u0, z + fh * 0.4));
        if (lod) c.lineTo(X(u1), Y(u1, z + fh * 0.4)); else c.quadraticCurveTo(X(um), Y(um, z + fh * 0.78), X(u1), Y(u1, z + fh * 0.4));
        c.lineTo(X(u1), Y(u1, z));
      }
    }
  } else {
    const tb = Math.floor(R.t / wn.blink);
    for (let r = 0; r < rows; r++) {
      const z = zt - (r + 0.55) * fh, za = z + fh * 0.27, zc = z - fh * 0.27;
      for (let i = 0; i < n; i++) {
        const u0 = (i + 0.24) / n, u1 = (i + 0.76) / n;
        if (hash(wn.seed + r * 37 + i, tb + ((r * 7 + i * 3) & 3)) >= 0.16) continue;
        c.moveTo(X(u0), Y(u0, za)); c.lineTo(X(u1), Y(u1, za)); c.lineTo(X(u1), Y(u1, zc)); c.lineTo(X(u0), Y(u0, zc)); c.closePath();
      }
    }
    c.fillStyle = R.lit; c.fill();
    c.beginPath();
    for (let r = 0; r < rows; r++) {
      const z = zt - (r + 0.55) * fh, za = z + fh * 0.27, zc = z - fh * 0.27;
      for (let i = 0; i < n; i++) {
        const u0 = (i + 0.24) / n, u1 = (i + 0.76) / n;
        c.moveTo(X(u0), Y(u0, za)); c.lineTo(X(u1), Y(u1, za)); c.lineTo(X(u1), Y(u1, zc)); c.lineTo(X(u0), Y(u0, zc)); c.closePath();
      }
    }
  }
  if (!cont) { c.stroke(); c.lineWidth = R.lw; }
}

// windows on every visible face of the last box, batched into one stroke where the style allows
export function winAll(z0, z1, wn) {
  if (z1 - z0 <= 1) return;
  const c = R.ctx, vis = B.vis;
  if (wn.style === 5) { for (let k = 0; k < 4; k++) if (vis[k]) windows(k, z0, z1, wn); return; }
  c.lineWidth = R.lw * (wn.style === 6 ? 1.25 : 0.6); c.beginPath();
  for (let k = 0; k < 4; k++) if (vis[k]) windows(k, z0, z1, wn, true);
  c.stroke(); c.lineWidth = R.lw;
}

// load an arbitrary vertical wall (xa,ya)->(xb,yb) as face 0 of "the last box",
// so windows(0, ...) and facePt(0, ...) can decorate it
export function setFace(xa, ya, xb, yb, z0, z1) {
  const p = proj(xa, ya, 0), q = proj(xb, yb, 0);
  BX[0] = p[0]; BS[0] = p[2]; BX[1] = q[0]; BS[1] = q[2];
  B.lx = Math.hypot(xb - xa, yb - ya); B.z0 = z0; B.z1 = z1;
}

// affine frame on face k of the last box: x along the face (world units, left to right
// seen from outside), y downward (so y = -z). Good for lettering and painted signs.
export function faceFrame(k) {
  const k2 = (k + 1) & 3, L = k & 1 ? B.ly : B.lx, sa = BS[k], sb = BS[k2], yb0 = R.Y0 + R.camH * sa, yb1 = R.Y0 + R.camH * sb;
  R.ctx.setTransform((BX[k2] - BX[k]) / L, (yb1 - yb0) / L, 0, (sa + sb) / 2, BX[k], yb0);
  R.ls = (sa + sb) / 2; R.ctx.lineWidth = R.lw / R.ls;
  return L;
}

// path of a polygon standing in the vertical plane from (xa,ya) to (xb,yb); pts = [u0,z0, u1,z1, ...], u in 0..1
export function vpoly(xa, ya, xb, yb, pts, close = true) {
  const c = R.ctx; c.beginPath();
  for (let i = 0; i < pts.length; i += 2) { const u = pts[i], p = proj(xa + (xb - xa) * u, ya + (yb - ya) * u, pts[i + 1]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
  if (close) c.closePath();
}

// extruded convex polygon P = [x0,y0, x1,y1, ...]; returns visible wall indices (wall i joins vertex i and i+1)
export const PV = [];
export function prism(P, z0, z1, o = {}) {
  const c = R.ctx, n = P.length / 2; let ar = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; }
  const sg = ar > 0 ? 1 : -1, bot = [], top = []; PV.length = 0;
  for (let i = 0; i < n; i++) { bot.push(proj(P[2 * i], P[2 * i + 1], z0)); top.push(proj(P[2 * i], P[2 * i + 1], z1)); }
  c.beginPath(); c.moveTo(top[0][0], top[0][1]); for (let i = 1; i < n; i++) c.lineTo(top[i][0], top[i][1]); c.closePath();
  const tones = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = P[2 * j] - P[2 * i], ey = P[2 * j + 1] - P[2 * i + 1], l = Math.hypot(ex, ey) || 1, nx = (ey * sg) / l, ny = (-ex * sg) / l;
    if ((R.cx - P[2 * i]) * nx + (R.cy - P[2 * i + 1]) * ny <= 0) continue;
    PV.push(i);
    c.moveTo(top[i][0], top[i][1]); c.lineTo(bot[i][0], bot[i][1]); c.lineTo(bot[j][0], bot[j][1]); c.lineTo(top[j][0], top[j][1]);
    const sh = o.shade || 0, st = nx < -0.6 ? sh : ny > 0.6 ? (sh ? 1 : 0) : nx > 0.6 ? (sh ? 9 : 0) : ny < -0.6 ? o.front || 0 : nx < 0 ? sh : sh ? 9 : 0;
    if (st) tones.push(i, j, st);
  }
  c.fillStyle = o.fill || R.paper; c.fill(); c.stroke();
  if (o.top) { c.beginPath(); c.moveTo(top[0][0], top[0][1]); for (let i = 1; i < n; i++) c.lineTo(top[i][0], top[i][1]); c.closePath(); tone(o.top, top[0][0], top[0][1]); }
  for (let q = 0; q < tones.length; q += 3) {
    const i = tones[q], j = tones[q + 1]; c.beginPath(); c.moveTo(top[i][0], top[i][1]); c.lineTo(bot[i][0], bot[i][1]); c.lineTo(bot[j][0], bot[j][1]); c.lineTo(top[j][0], top[j][1]); c.closePath(); tone(tones[q + 2], bot[i][0], bot[i][1]);
  }
  return PV;
}

// ---- pitched roofs ---------------------------------------------------------
export function roof(x0, y0, x1, y1, z, rh, ax, hip, o) {
  const c = R.ctx;
  const cs = [proj(x0, y0, z), proj(x1, y0, z), proj(x1, y1, z), proj(x0, y1, z)];
  let r0, r1, f;
  if (ax === 0) {
    const my = (y0 + y1) / 2; r0 = proj(x0 + hip, my, z + rh); r1 = proj(x1 - hip, my, z + rh);
    f = [[cs[0], cs[1], r1, r0, 0], [cs[3], cs[2], r1, r0, 2], [cs[0], cs[3], r0, null, 3], [cs[1], cs[2], r1, null, 1]];
  } else {
    const mx = (x0 + x1) / 2; r0 = proj(mx, y0 + hip, z + rh); r1 = proj(mx, y1 - hip, z + rh);
    f = [[cs[0], cs[3], r1, r0, 3], [cs[1], cs[2], r1, r0, 1], [cs[0], cs[1], r0, null, 0], [cs[3], cs[2], r1, null, 2]];
  }
  const nearY = R.cy < (y0 + y1) / 2 ? 0 : 2, nearX = R.cx < (x0 + x1) / 2 ? 3 : 1;
  const sh = o.shade || 0, fine = cs[0][2] > 2.1 * R.u;
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const q = f[i], sd = q[4];
      if ((sd === nearY || sd === nearX) !== (pass === 1)) continue;
      c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]);
      if (q[3]) c.lineTo(q[3][0], q[3][1]);
      c.closePath();
    }
    c.fillStyle = o.fill || R.paper; c.fill(); c.stroke();
    for (let i = 0; i < 4; i++) {
      const q = f[i], sd = q[4];
      if ((sd === nearY || sd === nearX) !== (pass === 1)) continue;
      const st = sd === 3 ? sh : sd === 2 ? (sh ? 1 : 0) : sd === 1 ? 9 : o.front || 0;
      if (st) {
        c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]);
        if (q[3]) c.lineTo(q[3][0], q[3][1]);
        c.closePath(); tone(st, q[0][0], q[0][1]);
      }
      if (o.tiles && q[3] && fine && pass === 1) {
        c.lineWidth = R.lw * 0.5; c.beginPath();
        for (let j = 1; j <= o.tiles; j++) {
          const t = j / (o.tiles + 1);
          c.moveTo(lerp(q[0][0], q[3][0], t), lerp(q[0][1], q[3][1], t)); c.lineTo(lerp(q[1][0], q[2][0], t), lerp(q[1][1], q[2][1], t));
        }
        c.stroke(); c.lineWidth = R.lw;
      }
    }
  }
  return ax === 0 ? [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2, r0[2]] : [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2, r0[2]];
}

// ---- cylinders -------------------------------------------------------------
// o: {r1, shade, rings, fh, dome, cone, top}
export function cyl(x, y, r, z0, z1, o = {}) {
  const c = R.ctx, p = proj(x, y, z0), s = p[2], ky = (R.camH * s) / R.F;
  const rx = r * s, ry = rx * ky, r1 = (o.r1 ?? r) * s, ry1 = r1 * ky, yt = p[1] - (z1 - z0) * s, X = p[0];
  c.beginPath();
  c.moveTo(X - r1, yt); c.lineTo(X - rx, p[1]); c.ellipse(X, p[1], rx, ry, 0, PI, 0, true); c.lineTo(X + r1, yt);
  c.ellipse(X, yt, r1, ry1, 0, 0, PI, true); c.closePath();
  c.fillStyle = o.fill || R.paper; c.fill(); c.stroke();
  if (o.top) { c.beginPath(); c.ellipse(X, yt, r1, ry1, 0, 0, TAU); tone(o.top, X, yt); }
  c.beginPath(); c.ellipse(X, yt, r1, ry1, 0, 0, PI); c.stroke();
  if (o.shade && rx > 2.5 * R.u) {
    c.lineWidth = R.lw * 0.55; c.beginPath();
    const nl = rx > 9 * R.u ? 6 : 3;
    for (let i = 0; i < nl; i++) {
      const f = -0.95 + i * (0.75 / nl) * 1.2, q = Math.sqrt(Math.max(0, 1 - f * f));
      c.moveTo(X + f * r1, yt + ry1 * q); c.lineTo(X + f * rx, p[1] + ry * q);
    }
    c.stroke(); c.lineWidth = R.lw;
  }
  if (o.rings && (z1 - z0) * s > 6 * R.u) {
    const fh = o.fh || 3.2; c.lineWidth = R.lw * 0.55; c.beginPath();
    for (let i = 1; i <= o.rings; i++) {
      const zz = z1 - i * fh; if (zz <= z0 + 0.4) break;
      const f = (zz - z0) / (z1 - z0), rr = lerp(rx, r1, f), yy = p[1] - (zz - z0) * s;
      c.moveTo(X + rr, yy); c.ellipse(X, yy, rr, rr * ky, 0, 0, PI);
    }
    c.stroke(); c.lineWidth = R.lw;
  }
  if (o.dome) {
    const dh = o.dome * s;
    c.beginPath(); c.moveTo(X - r1, yt); c.ellipse(X, yt, r1, dh + ry1 * 0.4, 0, PI, TAU); c.ellipse(X, yt, r1, ry1, 0, 0, PI); c.closePath();
    c.fillStyle = o.dfill || o.fill || R.paper; c.fill(); c.stroke();
    if (r1 > 5 * R.u) {
      c.lineWidth = R.lw * 0.55; c.beginPath();
      c.ellipse(X - r1 * 0.1, yt, r1 * 0.45, dh + ry1 * 0.4, 0, PI, TAU);
      c.moveTo(X - r1 * 0.82, yt); c.ellipse(X - r1 * 0.02, yt, r1 * 0.8, dh + ry1 * 0.4, 0, PI, PI * 1.5);
      c.stroke(); c.lineWidth = R.lw;
    }
  } else if (o.cone) {
    c.beginPath(); c.moveTo(X - r1, yt); c.lineTo(X, yt - o.cone * s); c.lineTo(X + r1, yt); c.ellipse(X, yt, r1, ry1, 0, 0, PI); c.closePath();
    c.fillStyle = o.dfill || o.fill || R.paper; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(X - r1, yt); c.lineTo(X, yt - o.cone * s); c.lineTo(X - r1 * 0.3, yt + ry1 * 0.9); c.closePath(); tone(2, X, yt);
  }
  return [X, yt, s, r1, ry1];
}

// path of a ground-parallel rectangle
export function planePath(x0, y0, x1, y1, z) {
  const c = R.ctx, a = proj(x0, y0, z), b = proj(x1, y0, z), d = proj(x1, y1, z), e = proj(x0, y1, z);
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath();
}

// path of a ground-parallel circle
export function gcircle(x, y, r, z = 0) {
  const p = proj(x, y, z), rx = r * p[2];
  R.ctx.beginPath(); R.ctx.ellipse(p[0], p[1], rx, (rx * R.camH * p[2]) / R.F, 0, 0, TAU);
  return p;
}

// ---- local upright 2D frame (x right, y up, world units) ---------------------
export function local(x, y, z, sc = 1) {
  const p = proj(x, y, z), s = p[2] * sc;
  R.ctx.setTransform(s, 0, 0, -s, p[0], p[1]);
  R.ls = s; R.ky = (R.camH * p[2]) / R.F; R.ctx.lineWidth = R.lw / s;
  return s;
}
export function unlocal() {
  const c = R.ctx; c.setTransform(1, 0, 0, 1, 0, 0); R.ls = 0; c.lineWidth = R.lw; c.strokeStyle = R.ink; c.globalAlpha = 1;
}

export function fs(fill) { const c = R.ctx; c.fillStyle = fill || R.paper; c.fill(); c.stroke(); }

// outlined tapered ribbon along a polyline
export function tube(pts, wf, fill) {
  const n = pts.length, c = R.ctx, L = [], Q = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = wf(i / (n - 1));
    L.push(pts[i][0] - dy * w, pts[i][1] + dx * w); Q.push(pts[i][0] + dy * w, pts[i][1] - dx * w);
  }
  c.beginPath(); c.moveTo(L[0], L[1]);
  for (let i = 1; i < n; i++) c.lineTo(L[i * 2], L[i * 2 + 1]);
  for (let i = n - 1; i >= 0; i--) c.lineTo(Q[i * 2], Q[i * 2 + 1]);
  c.closePath(); fs(fill);
}

// scalloped cloud path (foliage, smoke)
export function puff(cx, cy, r, seed, n = 7, sq = 1) {
  const c = R.ctx; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(seed, i) * 0.5, rr = r * (0.42 + 0.2 * hash(seed, i, 3));
    c.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62 * sq, rr, a - 1.5, a + 1.5);
  }
  c.closePath();
}

// four-point sparkle, filled
export function star(x, y, r, col) {
  const c = R.ctx; c.beginPath(); c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = col || R.ink; c.fill();
}
