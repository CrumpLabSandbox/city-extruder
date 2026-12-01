// Endless procedural city: a jittered street grid of blocks, each split into lots by a BSP.
// The grid lines and the BSP double as an exact back-to-front painter's order for any camera.
import { R, B, proj, box, windows, planePath, gcircle } from './render.js';
import { TAU, hash, mulberry, vnoise, lerp, fract } from './util.js';
import { makeBuilding, drawBuilding } from './buildings.js';
import { pickWild } from './wild.js';

let PITCH = 80, PX = 80, PY = 80;
const GW = [5, 8, 14, 13]; // alley, street, avenue, railway
const PA = (a) => (a ? PY : PX);
export const gl = (a, i) => i * PA(a) + (hash(i, a, 11 + R.seed) - 0.5) * R.ch.jit;
export const gkind = (a, i) => { if (R.Wd.gkind) return R.Wd.gkind(a, i); if (a === 0 && hash(i, 5, 31 + R.seed) < R.ch.pRail) return 3; const h = hash(i, a, 23 + R.seed); return h < R.ch.pAve ? 2 : h < 1 - R.ch.pAlley ? 1 : 0; };
export const gw = (a, i) => (R.Wd.GW || GW)[gkind(a, i)];

const blocks = new Map();
let frame = 0;
const LOTS = [[8, 15], [12, 24], [17, 38]];

function subdiv(x0, y0, x1, y1, rnd, dist) {
  const L = R.Wd.lots || LOTS, w = x1 - x0, h = y1 - y0, big = Math.max(w, h), mn = L[dist][0], mx = L[dist][1];
  if (big > 2 * mn + 0.8 && (big > mx || rnd() < 0.55)) {
    const ax = w >= h ? 0 : 1, pos = (ax ? y0 : x0) + big * lerp(0.36, 0.64, rnd()), gap = rnd() < 0.22 ? lerp(0.5, 1.4, rnd()) : 0;
    return ax
      ? { ax, pos, a: subdiv(x0, y0, x1, pos - gap, rnd, dist), b: subdiv(x0, pos + gap, x1, y1, rnd, dist) }
      : { ax, pos, a: subdiv(x0, y0, pos - gap, y1, rnd, dist), b: subdiv(pos + gap, y0, x1, y1, rnd, dist) };
  }
  const ins = lerp(0.25, 0.9, rnd()), dd = rnd() < 0.14 ? Math.max(0, Math.min(2, dist + (rnd() < 0.5 ? -1 : 1))) : dist;
  return { leaf: makeBuilding(x0 + ins, y0 + ins, x1 - ins, y1 - ins, dd, rnd) };
}

function genBlock(i, j) {
  const x0 = gl(0, i) + gw(0, i) / 2, x1 = gl(0, i + 1) - gw(0, i + 1) / 2, y0 = gl(1, j) + gw(1, j) / 2, y1 = gl(1, j + 1) - gw(1, j + 1) / 2;
  const rnd = mulberry((hash(i, j, R.seed) * 4294967296) >>> 0);
  const dn = vnoise(i * 0.23 + 11.3, j * 0.23 + 4.7, R.seed) + R.ch.bias, dist = dn > 0.58 ? 2 : dn < 0.42 ? 0 : 1;
  const k = { i, j, x0, y0, x1, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0, type: 'std', tree: null, items: null, seen: 0, seed: (rnd() * 1e6) | 0 };
  const sp = rnd() / R.ch.spec, m = Math.min(k.w, k.d), tr = (x, y, r) => makeBuilding(x - r, y - r, x + r, y + r, 0, rnd, { kind: 'ptree' });
  if (R.Wd.block) { if (!R.Wd.block(k, rnd, sp, dist)) k.tree = subdiv(x0 + 1.3, y0 + 1.3, x1 - 1.3, y1 - 1.3, rnd, dist); return k; }
  if (sp < 0.035) {
    k.type = 'park'; k.items = [];
    const n = Math.round((k.w * k.d) / 100);
    k.pond = [lerp(x0 + 10, x1 - 10, rnd()), lerp(y0 + 10, y1 - 10, rnd()), lerp(4, 8, rnd())];
    for (let q = 0; q < n; q++) { const x = lerp(x0 + 3, x1 - 3, rnd()), y = lerp(y0 + 3, y1 - 3, rnd()); if (Math.hypot(x - k.pond[0], y - k.pond[1]) < k.pond[2] + 2) continue; k.items.push(tr(x, y, lerp(1.6, 3.3, rnd()))); }
    if (rnd() < 0.5) { k.items.push(makeBuilding(k.pond[0] - 3, k.pond[1] - 3, k.pond[0] + 3, k.pond[1] + 3, 0, rnd, { kind: 'fountain' })); k.pond = null; }
  } else if (sp < 0.08) {
    k.type = 'plaza'; k.items = [];
    const rr = Math.max(7, Math.min(13, m * 0.2));
    k.items.push(makeBuilding(k.mx - rr, k.my - rr, k.mx + rr, k.my + rr, 1, rnd, { wild: 1, pick: pickWild(rnd, true), ws: 1.5, H: lerp(3, 7, rnd()) }));
    for (const [fx, fy] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9], [0.5, 0.06], [0.5, 0.94]]) if (rnd() < 0.8) k.items.push(tr(x0 + k.w * fx, y0 + k.d * fy, lerp(1.8, 2.8, rnd())));
  } else if (sp < 0.1 && m > 30) {
    k.type = 'stadium'; k.items = [];
    const r = m / 2 - 2;
    k.items.push(makeBuilding(k.mx - r, k.my - r, k.mx + r, k.my + r, 1, rnd, { kind: 'stadium' }));
    for (let q = 0; q < 10; q++) { const x = lerp(x0 + 2, x1 - 2, rnd()), y = lerp(y0 + 2, y1 - 2, rnd()); if (Math.hypot(x - k.mx, y - k.my) > r + 3) k.items.push(tr(x, y, lerp(1.6, 2.6, rnd()))); }
  } else if (sp < 0.12) {
    k.type = 'shrine'; k.items = [];
    k.items.push(makeBuilding(k.mx - 3.4, y0 + 2, k.mx + 3.4, y0 + 8.8, 0, rnd, { kind: 'torii' }));
    k.items.push(makeBuilding(k.mx - 7, k.my - 4, k.mx + 7, k.my + 10, 0, rnd, { kind: 'pagoda' }));
    for (let q = 0; q < 16; q++) { const x = lerp(x0 + 3, x1 - 3, rnd()), y = lerp(y0 + 3, y1 - 3, rnd()); if (Math.abs(x - k.mx) > 10) k.items.push(tr(x, y, lerp(1.8, 3.4, rnd()))); }
  } else k.tree = subdiv(x0 + 1.3, y0 + 1.3, x1 - 1.3, y1 - 1.3, rnd, dist);
  return k;
}

function getBlock(i, j) {
  const key = (i + 32768) * 65536 + (j + 32768);
  let k = blocks.get(key);
  if (!k) { k = genBlock(i, j); blocks.set(key, k); }
  k.seen = frame; return k;
}

function drawTree(n) {
  if (n.leaf) { drawBuilding(n.leaf); return; }
  if ((n.ax ? R.cy : R.cx) < n.pos) { drawTree(n.b); drawTree(n.a); } else { drawTree(n.a); drawTree(n.b); }
}

const TW = { style: 1, fh: 2.8, pitch: 2.1, seed: 1, blink: 5 };

function roadSeg(a, i, s0, s1) {
  const c = R.ctx, kind = gkind(a, i), ctr = gl(a, i), t = R.t;
  const P = (s, o) => (a === 0 ? proj(ctr + o, s, 0) : proj(s, ctr + o, 0));
  const fine = P(s0, 0)[2] > 2.1 * R.u;
  if (kind === 2 && fine) {
    c.beginPath();
    for (let s = Math.ceil(s0 / 6) * 6; s < s1; s += 6) { const p = P(s, 0), q = P(s + 2.6, 0); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    c.stroke();
  }
  if (kind === 3) {
    c.beginPath();
    for (const o of [-1.1, 1.1]) { const p = P(s0, o), q = P(s1, o); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    if (fine) for (let s = Math.ceil(s0 / 2.4) * 2.4; s < s1; s += 2.4) { const p = P(s, -1.8), q = P(s, 1.8); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    c.stroke(); c.lineWidth = R.lw;
    const sp = 520, off = hash(i, 77) * sp + t * 26 * (i & 1 ? 1 : -1);
    for (let n = Math.floor((s0 - off) / sp) - 1; n * sp + off < s1 + 80; n++) for (let q = 0; q < 5; q++) {
      const sc = n * sp + off - q * 13.3; if (sc < s0 || sc >= s1) continue;
      box(ctr - 1.5, sc - 6.2, ctr + 1.5, sc + 6.2, 0.4, 3.6, { shade: 2, seed: n + q });
      for (let f = 0; f < 4; f++) if (B.vis[f] && f & 1) windows(f, 0.4, 3.6, TW);
    }
    c.lineWidth = R.lw * 0.6;
    return;
  }
  if (kind === 0 || !fine) return;
  c.lineWidth = R.lw * 0.8;
  for (let d = -1; d <= 1; d += 2) {
    const o = d * (kind === 2 ? 3.6 : 1.9), sp = kind === 2 ? 24 : 40, v = (kind === 2 ? 11 : 7) * (1 + hash(i, a, d) * 0.5), off = hash(i, a, d + 5) * sp + d * t * v;
    for (let n = Math.ceil((s0 - off) / sp); ; n++) {
      const s = n * sp + off; if (s >= s1) break;
      const hh = hash(n, i * 2 + a, d); if (hh > 0.62) continue;
      const len = hh < 0.07 ? 3.6 : 1.9, top = hh > 0.45 ? 6 : hh > 0.3 ? 2 : 0, o2 = top ? { top } : null, z = hh < 0.07 ? 2.3 : 1.3;
      if (a === 0) box(ctr + o - 0.95, s - len, ctr + o + 0.95, s + len, 0, z, o2); else box(s - len, ctr + o - 0.95, s + len, ctr + o + 0.95, 0, z, o2);
    }
  }
  c.lineWidth = R.lw * 0.6;
}

function drawGround(k) {
  const c = R.ctx;
  c.lineWidth = R.lw * 0.6;
  planePath(k.x0, k.y0, k.x1, k.y1, 0); c.stroke();
  const road = R.Wd.road || roadSeg;
  road(0, k.i, gl(1, k.j) - gw(1, k.j) / 2, gl(1, k.j + 1) - gw(1, k.j + 1) / 2, k);
  road(1, k.j, gl(0, k.i) + gw(0, k.i) / 2, gl(0, k.i + 1) - gw(0, k.i + 1) / 2, k);
  if (R.Wd.ground) { R.Wd.ground(k); c.lineWidth = R.lw; return; }
  if (k.type === 'park') {
    const a = proj(k.x0, k.y0, 0), b = proj(k.x1, k.y1, 0), d = proj(k.x1, k.y0, 0), e = proj(k.x0, k.y1, 0), m = proj(k.mx + 5, k.my - 4, 0);
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.moveTo(d[0], d[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); c.stroke();
    if (k.pond) { gcircle(k.pond[0], k.pond[1], k.pond[2]); c.fillStyle = R.wash; c.fill(); c.stroke(); gcircle(k.pond[0], k.pond[1], k.pond[2] * (0.25 + 0.6 * fract(R.t * 0.12))); c.stroke(); }
  } else if (k.type === 'plaza') {
    const r = Math.min(k.w, k.d) * 0.44, p = gcircle(k.mx, k.my, r); c.stroke();
    gcircle(k.mx, k.my, r * 0.8); c.stroke();
    const rx = r * p[2], ry = (rx * R.camH * p[2]) / R.F; c.beginPath();
    for (let q = 0; q < 32; q++) { const an = (q / 32) * TAU, ca = Math.cos(an), sa = Math.sin(an); c.moveTo(p[0] + ca * rx * 0.8, p[1] + sa * ry * 0.8); c.lineTo(p[0] + ca * rx, p[1] + sa * ry); }
    c.stroke();
  } else if (k.type === 'shrine') {
    const a = proj(k.mx - 1.5, k.y0, 0), b = proj(k.mx + 1.5, k.y0, 0), d = proj(k.mx + 1.5, k.my - 5, 0), e = proj(k.mx - 1.5, k.my - 5, 0);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.moveTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke();
  }
  c.lineWidth = R.lw;
}

function drawLots(k) {
  if (k.tree) { drawTree(k.tree); return; }
  const it = k.items, sn = R.sin, cs = R.cos;
  it.sort((p, q) => q.mx * sn + q.my * cs - (p.mx * sn + p.my * cs));
  for (let q = 0; q < it.length; q++) drawBuilding(it[q]);
}

const vis = [], cs = [];
export function drawCity() {
  frame++; PX = R.ch.pitchX || R.ch.pitch; PY = R.ch.pitchY || R.ch.pitch; PITCH = Math.max(PX, PY);
  const vN = R.D * 0.66, vF = R.vF + PITCH * 0.3, uN = (R.pw * vN) / (2 * R.F) + PITCH, uF = (R.pw * vF) / (2 * R.F) + PITCH;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [u, v] of [[-uN, vN], [uN, vN], [-uF, vF], [uF, vF]]) {
    const x = R.cx + u * R.cos + v * R.sin, y = R.cy - u * R.sin + v * R.cos;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const order = (a, lo, hi, cam) => {
    let ic = Math.floor(cam / PA(a)); while (gl(a, ic) > cam) ic--; while (gl(a, ic + 1) <= cam) ic++;
    const out = [];
    for (let i = lo; i < Math.min(ic, hi + 1); i++) out.push(i);
    for (let i = hi; i > Math.max(ic, lo - 1); i--) out.push(i);
    if (ic >= lo && ic <= hi) out.push(ic);
    out.ic = ic; return out;
  };
  const cols = order(0, Math.floor(x0 / PX) - 1, Math.floor(x1 / PX) + 1, R.cx), rows = order(1, Math.floor(y0 / PY) - 1, Math.floor(y1 / PY) + 1, R.cy);
  vis.length = 0; cs.length = 0;
  for (const i of cols) {
    cs.push(vis.length);
    const mx = (gl(0, i) + gl(0, i + 1)) / 2 - R.cx;
    for (const j of rows) {
      const my = (gl(1, j) + gl(1, j + 1)) / 2 - R.cy, v = mx * R.sin + my * R.cos;
      if (v < vN - PITCH * 0.5 || v > vF + PITCH * 0.5) continue;
      if (Math.abs(mx * R.cos - my * R.sin) > (R.pw * v) / (2 * R.F) + PITCH * 0.8) continue;
      vis.push(getBlock(i, j));
    }
  }
  cs.push(vis.length);
  for (let q = 0; q < vis.length; q++) drawGround(vis[q]);
  R.ctx.lineWidth = R.lw;
  // column by column; a world can paint things that live in the gaps between columns (the El) in between
  for (let ci = 0; ci < cols.length; ci++) {
    for (let q = cs[ci]; q < cs[ci + 1]; q++) drawLots(vis[q]);
    if (R.Wd.afterCol) R.Wd.afterCol(cols[ci], cols.ic, y0, y1);
  }
  if (frame % 240 === 0) for (const [key, k] of blocks) if (k.seen < frame - 900) blocks.delete(key);
  return vis.length;
}
