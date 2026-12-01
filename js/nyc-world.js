// The New York world: a Manhattan grid (long blocks between avenues, narrow cross streets), lots that live
// through history, parks and fairgrounds, yellow cabs, an elevated line with painted cars, pigeons,
// banner planes and airships overhead, and a deco frame round the panel.
import { R, B, proj, box, windows, planePath, gcircle, local, unlocal, fs, tone, puff, star } from './render.js';
import { PI, TAU, clamp, lerp, fract, hash, mulberry, smooth, ease, wpick } from './util.js';
import { KINDS, makeBuilding } from './buildings.js';
import { pickWild } from './wild.js';
import { gl, gkind } from './city.js';
import { F, piece, steamStack } from './nyc-kit.js';
import { NY_KINDS } from './nyc-buildings.js';

const DIST = [
  { ny_dutch: 5, ny_federal: 9, ny_brown: 22, ny_tenement: 16, ny_church: 3, ny_castiron: 4, ny_bodega: 8, ny_diner: 2, ny_theater: 1.5, ny_deco: 6, ny_office: 2, ptree: 2, lot: 2.5 },
  { ny_brown: 6, ny_tenement: 14, ny_castiron: 9, ny_warehouse: 8, ny_church: 2, ny_flatiron: 3, ny_theater: 4, ny_bodega: 5, ny_diner: 2, ny_deco: 16, ny_wedding: 6, ny_office: 7, ny_glass: 3, ny_gugg: 0.8, ny_pencil: 1.2, ny_crown: 1.5, lot: 1.5 },
  { ny_deco: 14, ny_wedding: 13, ny_crown: 6, ny_empire: 4, ny_woolworth: 4, ny_slab: 6, ny_glass: 8, ny_office: 9, ny_taper: 3, ny_pencil: 6, ny_flatiron: 3, ny_vessel: 0.8, ny_theater: 2, ny_castiron: 2 },
];
const GW = [6, 9, 15, 15]; // (unused), street, avenue / wide street, elevated avenue
const ERAS = [['Old New York', 1790], ['Gilded Age', 1890], ['Jazz Age', 1929], ['Mid-century', 1960], ['Skyline now', 2012]];
const THEMES = [['park', 'park-lovers’ city'], ['legend', 'tall-tale city'], ['fair', 'world’s-fair city'], ['street', 'block-party city']];

function roll(seed, vary) {
  const ch = {
    vary, label: 'New York No. ' + seed, pitchX: 190, pitchY: 66, jit: 2.5, pRail: 0.14, pWide: 0.12, bias: 0, wildP: 0.085,
    cat: { park: 1, legend: 1, fair: 1, street: 1 }, fav: {}, spec: 1, kH: 1.3, th: 0.66, fw: 5.2, tempo: 1, hist: 0.75,
    wave: 0, wavePeriod: 30, waveDuty: 0.3, waveLen: 400, wdx: 1, wdy: 0, wcx: 0, wcy: 0, wash: R.S.washes[0],
  };
  if (!vary) return ch;
  const r = mulberry((seed * 2654435761) >>> 0), tags = [];
  ch.pitchX = lerp(165, 230, r()); ch.pitchY = lerp(58, 74, r()); ch.jit = lerp(0.5, 5, r());
  ch.pRail = r() < 0.3 ? 0 : lerp(0.08, 0.26, r()); ch.pWide = lerp(0.05, 0.2, r());
  ch.bias = (r() - 0.5) * 0.4; if (ch.bias > 0.1) tags.push('high-rise'); else if (ch.bias < -0.1) tags.push('low-rise');
  ch.wildP = lerp(0.04, 0.2, r() ** 2);
  if (r() < 0.7) { const t = THEMES[(r() * 4) | 0]; for (const k in ch.cat) ch.cat[k] = 0.4; ch.cat[t[0]] = 4.5; tags.unshift(t[1]); } else tags.unshift('mixed city');
  if (r() < 0.75) {
    const E = ERAS[(r() * ERAS.length) | 0];
    for (const k in NY_KINDS) { const d = (NY_KINDS[k].era - E[1]) / 42; ch.fav[k] = lerp(0.2, 3.6, Math.exp(-d * d)); }
    tags.unshift(E[0]);
  }
  ch.hist = lerp(0.35, 1, r());
  ch.spec = lerp(0.5, 2.3, r()); ch.kH = lerp(1.12, 1.5, r()); ch.th = lerp(0.5, 0.82, r()); ch.fw = lerp(4, 7, r()); ch.tempo = lerp(0.7, 1.4, r());
  if (r() < 0.4) {
    ch.wave = 1 + ((r() * 3) | 0); ch.wavePeriod = lerp(22, 40, r()); ch.waveDuty = lerp(0.15, 0.4, r()); ch.waveLen = lerp(220, 600, r());
    const a = r() * TAU; ch.wdx = Math.cos(a); ch.wdy = Math.sin(a); tags.push(['', 'rolling', 'rippling', 'chequered'][ch.wave]);
  }
  ch.wash = R.S.washes[(r() * R.S.washes.length) | 0];
  ch.label = 'New York No. ' + seed + ' — ' + tags.join(', ');
  return ch;
}

// a lot that lives through history: the building it starts as, plus a few others it will become, in date order
function post(b, rnd, dist, o) {
  if (o.kind || b.wild || R.onlyKind || !NY_KINDS[b.kind] || rnd() > R.ch.hist) return;
  const r = b.R, lg = Math.max(b.w, b.d), ar = lg / (2 * r), tab = {};
  for (const k in DIST[dist]) { const K = NY_KINDS[k]; if (!K || k === b.kind || (K.fit && !K.fit(r, lg, ar))) continue; tab[k] = DIST[dist][k] * (R.ch.fav[k] || 1); }
  const pick = [b.kind], n = 1 + ((rnd() * 3) | 0);
  for (let i = 0; i < n; i++) { if (!Object.keys(tab).length) break; const k = wpick(rnd, tab); pick.push(k); delete tab[k]; }
  if (pick.length < 2) return;
  pick.sort((p, q) => NY_KINDS[p].era - NY_KINDS[q].era);
  b.lo = 0;
  b.seq = pick.map((k) => {
    if (k === b.kind) return b;
    const s = makeBuilding(b.x0, b.y0, b.x1, b.y1, dist, rnd, { kind: k });
    s.period = b.period; s.phase = b.phase; s.rise = b.rise; s.duty = b.duty; s.lo = 0; return s;
  });
}

function block(k, rnd, sp) {
  const { x0, y0, x1, y1 } = k, m = Math.min(k.w, k.d), long = k.w >= k.d;
  const tr = (x, y, r) => makeBuilding(x - r, y - r, x + r, y + r, 0, rnd, { kind: 'ptree' });
  const mb = (cx, cy, r, kind, o = {}) => makeBuilding(cx - r, cy - r, cx + r, cy + r, 1, rnd, { kind, ...o });
  const trees = (n, avoid) => { for (let q = 0; q < n; q++) { const x = lerp(x0 + 3, x1 - 3, rnd()), y = lerp(y0 + 3, y1 - 3, rnd()); if (avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) continue; k.items.push(tr(x, y, lerp(1.7, 3.2, rnd()))); } };
  const along = (f) => (long ? [lerp(x0, x1, f), k.my] : [k.mx, lerp(y0, y1, f)]);
  k.items = [];
  if (sp < 0.03) {
    k.type = 'park';
    k.pond = [...along(lerp(0.25, 0.75, rnd())), Math.min(m * 0.3, lerp(7, 12, rnd()))];
    const av = [[k.pond[0], k.pond[1], k.pond[2] + 2]];
    if (rnd() < 0.6) { const [cx, cy] = along(k.pond[0] > k.mx || k.pond[1] > k.my ? 0.15 : 0.85); k.items.push(mb(cx, cy, Math.min(7, m * 0.15), 'ny_carousel')); av.push([cx, cy, 9]); }
    else { const [cx, cy] = along(0.12); k.items.push(mb(cx, cy, 3.4, 'fountain')); av.push([cx, cy, 6]); }
    trees(Math.round((k.w * k.d) / 130), av);
  } else if (sp < 0.06) {
    k.type = 'plaza';
    const rr = Math.max(7, Math.min(13, m * 0.2));
    k.items.push(makeBuilding(k.mx - rr, k.my - rr, k.mx + rr, k.my + rr, 1, rnd, { wild: 1, pick: pickWild(rnd, true), ws: 1.5, H: lerp(3, 7, rnd()) }));
    for (const f of [0.08, 0.2, 0.8, 0.92]) for (const sd of [-1, 1]) if (rnd() < 0.8) { const [x, y] = along(f); k.items.push(tr(x + (long ? 0 : sd * m * 0.32), y + (long ? sd * m * 0.32 : 0), lerp(1.8, 2.6, rnd()))); }
  } else if (sp < 0.072) {
    k.type = 'fair';
    const r = Math.min(15, m * 0.34); k.ring = r * 1.25;
    k.items.push(mb(k.mx, k.my, r, rnd() < 0.55 ? 'ny_unisphere' : 'ny_trylon'));
    trees(14, [[k.mx, k.my, k.ring + 3]]);
  } else if (sp < 0.082) {
    k.type = 'coney';
    const r = Math.min(13, m * 0.32), sd = rnd() < 0.5;
    const [ax, ay] = along(sd ? 0.22 : 0.78), [bx, by] = along(0.5), [cx, cy] = along(sd ? 0.8 : 0.2);
    k.items.push(mb(ax, ay, r, 'ferris'), mb(bx, by, r * 0.8, 'ny_parachute'), makeBuilding(cx - r * 1.5 * (long ? 1 : 0.7), cy - r * 0.9 * (long ? 0.7 : 1.5), cx + r * 1.5 * (long ? 1 : 0.7), cy + r * 0.9 * (long ? 0.7 : 1.5), 1, rnd, { kind: 'ny_cyclone' }));
  } else if (sp < 0.09) {
    k.type = 'harbor';
    k.items.push(mb(k.mx, k.my, Math.min(12, m * 0.3), 'ny_liberty'));
  } else if (sp < 0.1 && m > 34) {
    k.type = 'ballpark';
    const r = m / 2 - 2; k.items.push(mb(k.mx, k.my, r, 'stadium'));
    trees(10, [[k.mx, k.my, r + 3]]);
  } else { k.items = null; return false; }
  return true;
}

// ---- streets --------------------------------------------------------------------------
const CAR = [];
function road(a, i, s0, s1) {
  const c = R.ctx, kind = gkind(a, i), ctr = gl(a, i), w = GW[kind], t = R.t;
  const P = (s, o) => (a === 0 ? proj(ctr + o, s, 0) : proj(s, ctr + o, 0));
  if (P((s0 + s1) / 2, 0)[2] < 2 * R.u) return;
  c.lineWidth = R.lw * 0.55; c.beginPath();
  const hw = w / 2 - 0.7;
  for (const se of [s0 + 0.5, s1 - 2.9]) for (let o = -hw; o <= hw + 0.01; o += 1.15) { const p = P(se, o), q = P(se + 2.4, o); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
  if (kind >= 2) for (const o of [-w / 4, 0, w / 4]) for (let s = Math.ceil(s0 / 7) * 7 + 4; s < s1 - 5; s += 7) { const p = P(s, o), q = P(s + 2.6, o); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
  c.stroke();
  if (kind === 3) { c.fillStyle = R.ink; for (let s = Math.ceil(s0 / 9) * 9; s < s1; s += 9) for (const o of [-w * 0.36, w * 0.36]) { const p = P(s, o); c.fillRect(p[0] - 0.5 * p[2], p[1] - 0.3 * p[2], p[2], 0.6 * p[2]); } }
  c.lineWidth = R.lw * 0.8;
  const dir = hash(i, a, 41 + R.seed) < 0.5 ? 1 : -1, lanes = kind >= 2 ? [-w * 0.32, -w * 0.11, w * 0.11, w * 0.32] : [-1.6, 1.6];
  CAR.length = 0;
  for (let L = 0; L < lanes.length; L++) {
    const sp = kind >= 2 ? 15 : 26, v = (kind >= 2 ? 11 : 7) * (1 + hash(i, a, L + 3) * 0.4), off = hash(i, a, L + 7) * sp + dir * t * v;
    for (let n = Math.ceil((s0 - off) / sp); ; n++) {
      const s = n * sp + off; if (s >= s1 - 1) break; if (s < s0 + 3) continue;
      const hh = hash(n, i * 4 + a * 2 + L, 77); if (hh > 0.62) continue;
      const bus = hh < 0.05 && kind >= 2, cab = !bus && hh < 0.34, len = bus ? 5.6 : 2, z = bus ? 3.2 : 1.35;
      CAR.push([lanes[L], s, len, z, bus ? R.C.teal : cab ? R.C.cab : hh > 0.5 ? R.C.dark : R.paper, cab]);
    }
  }
  // far cars first
  const key = (q) => (a === 0 ? (ctr + q[0]) * R.sin + q[1] * R.cos : q[1] * R.sin + (ctr + q[0]) * R.cos);
  CAR.sort((p, q) => key(q) - key(p));
  for (const [o, s, len, z, fill, cab] of CAR) {
    const x = ctr + o;
    if (a === 0) box(x - 0.95, s - len, x + 0.95, s + len, 0, z, { fill }); else box(s - len, x - 0.95, s + len, x + 0.95, 0, z, { fill });
    if (cab) { const p = proj(a === 0 ? x : s, a === 0 ? s : x, z); c.fillStyle = R.ink; c.fillRect(p[0] - 0.4 * p[2], p[1] - 0.45 * p[2], 0.8 * p[2], 0.45 * p[2]); }
  }
  c.lineWidth = R.lw * 0.6;
  if (kind === 1 && hash(i, a, 7 + R.seed) < 0.3) { const s = lerp(s0 + 8, s1 - 8, hash(i, a, 9)); steamStack(a === 0 ? ctr + 1.2 : s, a === 0 ? s : ctr + 1.2, 1, t, i * 7 + a); }
}

// the elevated line runs down the gap between two columns of blocks, so it is painted between them
function afterCol(col, ic, y0, y1) {
  const L = col < ic ? col + 1 : col > ic ? col : null;
  if (L === null || gkind(0, L) !== 3) return;
  const x = gl(0, L), c = R.ctx, span = 18, zd = 5, hw = 3.8, t = R.t, steel = R.C.steel;
  if (proj(x, R.cy + R.D, 0)[2] < 1.2 * R.u) return;
  const spans = []; for (let s = Math.floor(y0 / span) * span; s < y1; s += span) spans.push(s);
  spans.sort((p, q) => Math.abs(q + span / 2 - R.cy) - Math.abs(p + span / 2 - R.cy));
  const tracks = R.cx < x ? [1.9, -1.9] : [-1.9, 1.9];
  // an open steel trestle: bents with X-bracing, a girder under each track, ties across
  for (const s of spans) {
    c.lineWidth = R.lw * 0.7; c.beginPath();
    for (const o of [-hw, hw]) { const p = proj(x + o, s, 0), q = proj(x + o, s, zd); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    const a = proj(x - hw, s, 0.8), d = proj(x + hw, s, zd - 0.4), e = proj(x + hw, s, 0.8), f = proj(x - hw, s, zd - 0.4), g = proj(x - hw, s, zd), h = proj(x + hw, s, zd);
    c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.moveTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.moveTo(g[0], g[1]); c.lineTo(h[0], h[1]); c.stroke(); c.lineWidth = R.lw;
    for (const o of tracks) box(x + o - 0.9, s, x + o + 0.9, s + span, zd, zd + 0.9, { fill: steel, front: 5, shade: 5, seed: s + o * 10 });
    if (proj(x, s, zd)[2] > 2 * R.u) { c.lineWidth = R.lw * 0.5; c.beginPath(); for (let y = s + 0.8; y < s + span; y += 1.5) { const p = proj(x - hw + 0.4, y, zd + 0.9), q = proj(x + hw - 0.4, y, zd + 0.9); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); c.lineWidth = R.lw; }
  }
  // trains: one each way, a string of painted cars
  const cars = [];
  for (const [o, dir] of [[-1.9, 1], [1.9, -1]]) {
    const per = 700, head = fract(hash(L, dir + 3, R.seed) + (dir * t * 15) / per) * per - per / 2 + R.cy;
    for (let k = 0; k < 6; k++) { const ys = head - dir * k * 9.6; if (ys < y0 - 10 || ys > y1 + 10) continue; cars.push([x + o, ys, k + L * 10 + (dir > 0 ? 0 : 50)]); }
  }
  cars.sort((p, q) => Math.abs(q[1] - R.cy) - Math.abs(p[1] - R.cy) || Math.abs(q[0] - R.cx) - Math.abs(p[0] - R.cx));
  for (const [cx, cy, sd] of cars) {
    box(cx - 1.45, cy - 4.6, cx + 1.45, cy + 4.6, zd + 0.9, zd + 4.3, { fill: steel, seed: sd, shade: 9 });
    const k = B.vis[1] ? 1 : B.vis[3] ? 3 : -1;
    if (k >= 0) { if (hash(sd, R.seed, 3) < 0.75) piece(k, (hash(sd, R.seed) * 1e6) | 0, zd + 1.5, 1.7); windows(k, zd + 0.9, zd + 4.3, { style: 1, fh: 1.7, pitch: 1.6, seed: sd, blink: 5 }); }
  }
}

// ---- ground marks for special blocks --------------------------------------------------------
function ground(k) {
  const c = R.ctx; c.lineWidth = R.lw * 0.6;
  if (k.type === 'park') {
    const a = proj(k.x0, k.y0, 0), b = proj(k.x1, k.y1, 0), d = proj(k.x1, k.y0, 0), e = proj(k.x0, k.y1, 0), m = proj(k.mx + 7, k.my - 5, 0);
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.moveTo(d[0], d[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); c.stroke();
    if (k.pond) {
      gcircle(k.pond[0], k.pond[1], k.pond[2]); c.fillStyle = R.wash; c.fill(); c.stroke();
      for (let i = 0; i < 2; i++) { const a2 = R.t * 0.07 + i * PI, p = proj(k.pond[0] + Math.cos(a2) * k.pond[2] * 0.55, k.pond[1] + Math.sin(a2) * k.pond[2] * 0.55, 0); c.beginPath(); c.ellipse(p[0], p[1], 0.9 * p[2], 0.35 * p[2], 0, 0, PI); fs(R.C.red); }
    }
  } else if (k.type === 'plaza') {
    const r = Math.min(k.w, k.d) * 0.44, p = gcircle(k.mx, k.my, r); c.stroke(); gcircle(k.mx, k.my, r * 0.8); c.stroke();
    const rx = r * p[2], ry = (rx * R.camH * p[2]) / R.F; c.beginPath();
    for (let q = 0; q < 24; q++) { const an = (q / 24) * TAU; c.moveTo(p[0] + Math.cos(an) * rx * 0.8, p[1] + Math.sin(an) * ry * 0.8); c.lineTo(p[0] + Math.cos(an) * rx, p[1] + Math.sin(an) * ry); }
    c.stroke();
  } else if (k.type === 'fair') {
    gcircle(k.mx, k.my, k.ring); c.fillStyle = R.wash; c.fill(); c.stroke();
    for (let i = 0; i < 3; i++) { gcircle(k.mx, k.my, k.ring * (0.5 + 0.5 * fract(R.t * 0.1 + i / 3))); c.stroke(); }
    c.beginPath(); for (let q = 0; q < 12; q++) { const an = (q / 12) * TAU, p = proj(k.mx + Math.cos(an) * k.ring * 1.2, k.my + Math.sin(an) * k.ring * 1.2, 0); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 6 * p[2]); } c.stroke();
    for (let q = 0; q < 12; q++) { const an = (q / 12) * TAU, p = proj(k.mx + Math.cos(an) * k.ring * 1.2, k.my + Math.sin(an) * k.ring * 1.2, 6), wv = Math.sin(R.t * 3 + q) * 0.3; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 1.8 * p[2], p[1] + (0.4 + wv) * p[2]); c.lineTo(p[0], p[1] + 1 * p[2]); c.closePath(); fs(q % 3 === 0 ? R.C.red : q % 3 === 1 ? R.C.gold : R.C.teal); }
  } else if (k.type === 'coney') {
    const long = k.w >= k.d, sx = long ? 0 : k.w * 0.25, sy = long ? k.d * 0.25 : 0;
    planePath(k.x0, k.y0, long ? k.x1 : k.x0 + k.w * 0.25, long ? k.y0 + k.d * 0.25 : k.y1, 0); tone(7, 0, 0);
    planePath(k.x0 + sx, k.y0 + sy, (long ? k.x1 : k.x0 + sx + 4), (long ? k.y0 + sy + 4 : k.y1), 0); c.fillStyle = R.C.brown; c.fill(); c.stroke();
  } else if (k.type === 'harbor') {
    planePath(k.x0 + 2, k.y0 + 2, k.x1 - 2, k.y1 - 2, 0); c.fillStyle = R.C.glass; c.fill(); c.stroke();
    c.beginPath();
    for (let q = 0; q < 40; q++) { const x = lerp(k.x0 + 4, k.x1 - 4, hash(q, 1, k.seed)), y = lerp(k.y0 + 4, k.y1 - 4, fract(hash(q, 2, k.seed) + R.t * 0.01)), p = proj(x, y, 0); c.moveTo(p[0] - p[2], p[1]); c.quadraticCurveTo(p[0], p[1] - 0.5 * p[2], p[0] + p[2], p[1]); }
    c.stroke();
  }
}

// ---- sky ---------------------------------------------------------------------------------
function pigeons(t) {
  const per = 47, k = Math.floor(t / per), f = fract(t / per); if (f > 0.4) return;
  const c = R.ctx, u = f / 0.4, s = R.u, dir = hash(k, 3) < 0.5 ? 1 : -1, n = 10 + ((hash(k, 5) * 10) | 0);
  const x = R.px + R.pw * (dir > 0 ? -0.15 + 1.3 * u : 1.15 - 1.3 * u), y = R.py + R.ph * (0.25 + 0.4 * hash(k, 9)) + Math.sin(u * 5) * R.ph * 0.04;
  for (let i = 0; i < n; i++) {
    const bx = x + (hash(k, i, 1) - 0.5) * 220 * s - dir * Math.sin(t * 0.7 + i) * 8 * s, by = y + (hash(k, i, 2) - 0.5) * 120 * s, fl = Math.sin(t * 9 + i * 1.7), w = 9 * s;
    c.beginPath(); c.ellipse(bx, by, 4 * s, 2.4 * s, dir * 0.2, 0, TAU); fs(R.C.steel);
    c.beginPath(); c.moveTo(bx - 1.5 * s, by); c.quadraticCurveTo(bx - w * 0.6, by - (6 + fl * 6) * s, bx - w * 1.1, by - fl * 7 * s); c.lineTo(bx + 1 * s, by - 0.5 * s); c.closePath(); fs(R.C.steel);
    c.beginPath(); c.arc(bx + dir * 4.2 * s, by - 1.2 * s, 1.7 * s, 0, TAU); fs(R.C.steel);
  }
}
const BANNERS = ['SEE THE FAIR!', 'EAT AT THE AUTOMAT', 'TONIGHT · JAZZ', 'SWIM AT CONEY', 'BIG APPLE', 'DANCE TILL DAWN', 'RIDE THE EL'];
function plane(t) {
  const per = 151, k = Math.floor((t + 40) / per), f = fract((t + 40) / per); if (f > 0.34) return;
  const c = R.ctx, u = f / 0.34, s = R.u * 1.1, dir = hash(k, 7) < 0.5 ? 1 : -1, x = R.px + R.pw * (dir > 0 ? -0.35 + 1.7 * u : 1.35 - 1.7 * u), y = R.py + R.ph * (0.12 + 0.18 * hash(k, 8)) + Math.sin(t * 0.8) * 4 * s;
  const txt = BANNERS[(hash(k, 9) * BANNERS.length) | 0];
  c.save(); c.translate(x, y); c.scale(dir, 1); c.lineWidth = R.lw;
  c.font = `${18 * s}px ${F.sign}`; const tw = c.measureText(txt).width + 24 * s, bx = -40 * s - tw;
  c.beginPath(); c.moveTo(-26 * s, 0); c.lineTo(bx + tw, 0); c.stroke();
  c.beginPath(); for (let i = 0; i <= 12; i++) { const xx = bx + (tw * i) / 12, wv = Math.sin(t * 5 + i * 0.8) * 2 * s; if (i) c.lineTo(xx, -12 * s + wv); else c.moveTo(xx, -12 * s + wv); } for (let i = 12; i >= 0; i--) { const xx = bx + (tw * i) / 12, wv = Math.sin(t * 5 + i * 0.8) * 2 * s; c.lineTo(xx, 12 * s + wv); } c.closePath(); fs(R.C.cream);
  c.save(); if (dir < 0) { c.scale(-1, 1); c.translate(-2 * bx - tw, 0); } c.fillStyle = R.C.red; c.textBaseline = 'middle'; c.fillText(txt, bx + 12 * s, 1 * s); c.restore();
  c.beginPath(); c.ellipse(-8 * s, 0, 20 * s, 5 * s, 0, 0, TAU); fs(R.C.red);
  c.beginPath(); c.rect(-14 * s, -16 * s, 10 * s, 3 * s); c.rect(-14 * s, 10 * s, 10 * s, 3 * s); fs(R.C.cream);
  c.beginPath(); c.moveTo(-13 * s, -13 * s); c.lineTo(-13 * s, 10 * s); c.moveTo(-6 * s, -13 * s); c.lineTo(-6 * s, 10 * s); c.stroke();
  c.beginPath(); c.ellipse(12 * s, 0, 1.5 * s, 9 * s * Math.abs(Math.sin(t * 40)), 0, 0, TAU); c.stroke();
  c.restore();
}
function airship(t) {
  const per = 233, k = Math.floor((t + 120) / per), f = fract((t + 120) / per); if (f > 0.45) return;
  const c = R.ctx, u = f / 0.45, L = Math.min(R.pw, R.ph) * 0.34, x = R.px + R.pw * (1.3 - 1.6 * u), y = R.py + R.ph * (0.18 + 0.2 * hash(k, 2)) + Math.sin(t * 0.4) * L * 0.02;
  c.save(); c.translate(x, y); c.scale(L, L); c.lineWidth = (R.lw * 1.3) / L; R.ls = L;
  c.beginPath(); c.moveTo(-0.5, 0); c.bezierCurveTo(-0.45, -0.13, 0.3, -0.14, 0.5, 0); c.bezierCurveTo(0.3, 0.14, -0.45, 0.13, -0.5, 0); fs(R.C.steel);
  c.save(); c.clip(); c.lineWidth = (R.lw * 0.6) / L; c.beginPath(); for (let i = 1; i < 10; i++) { const xx = -0.5 + i * 0.1; c.moveTo(xx, -0.15); c.lineTo(xx, 0.15); } c.stroke(); c.beginPath(); c.rect(-0.6, 0.02, 1.2, 0.2); tone(2); c.restore();
  c.beginPath(); c.moveTo(-0.44, -0.02); c.lineTo(-0.56, -0.12); c.lineTo(-0.5, -0.01); c.moveTo(-0.44, 0.02); c.lineTo(-0.56, 0.12); c.lineTo(-0.5, 0.01); fs(R.C.red);
  c.beginPath(); c.rect(-0.08, 0.1, 0.16, 0.045); fs(R.C.cream);
  c.restore(); R.ls = 0; c.lineWidth = R.lw;
}
function searchlights(t) {
  const c = R.ctx; c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = R.px + R.pw * (0.15 + 0.23 * i), a = -PI / 2 + Math.sin(t * 0.21 + i * 1.9) * 0.5, L = R.ph * 1.2, w = 0.035;
    const g = c.createLinearGradient(x, R.py + R.ph, x + Math.cos(a) * L, R.py + R.ph + Math.sin(a) * L); g.addColorStop(0, 'rgba(255,220,140,0.16)'); g.addColorStop(1, 'rgba(255,220,140,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x, R.py + R.ph); c.lineTo(x + Math.cos(a - w) * L, R.py + R.ph + Math.sin(a - w) * L); c.lineTo(x + Math.cos(a + w) * L, R.py + R.ph + Math.sin(a + w) * L); c.closePath(); c.fill();
  }
  c.restore();
}
function sky() { if (R.S.night) searchlights(R.t); pigeons(R.t); plane(R.t); airship(R.t); }

// ---- deco frame -------------------------------------------------------------------------
function border() {
  const c = R.ctx, x0 = R.px, y0 = R.py, x1 = R.px + R.pw, y1 = R.py + R.ph, m = R.px, g = R.C.gold;
  c.lineCap = 'butt'; c.strokeStyle = R.ink; c.lineWidth = R.lw * 2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
  const o = m * 0.3; c.lineWidth = R.lw * 0.8; c.strokeRect(x0 - o, y0 - o, x1 - x0 + 2 * o, y1 - y0 + 2 * o);
  // stepped corner blocks
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) {
    for (let i = 0; i < 3; i++) { const s = m * (0.55 - i * 0.15); c.beginPath(); c.rect(sx > 0 ? cx - o : cx + o - s, sy > 0 ? cy - o : cy + o - s, s, s); c.fillStyle = i % 2 ? R.paper : g; c.fill(); c.stroke(); }
  }
  // sunburst at the top
  const cx = (x0 + x1) / 2, r = m * 0.95; c.beginPath(); c.arc(cx, y0, r, PI, TAU); c.closePath(); c.fillStyle = R.paper; c.fill(); c.stroke();
  c.beginPath(); for (let i = 0; i <= 12; i++) { const a = PI + (i / 12) * PI; c.moveTo(cx + Math.cos(a) * r * 0.3, y0 + Math.sin(a) * r * 0.3); c.lineTo(cx + Math.cos(a) * r * 0.92, y0 + Math.sin(a) * r * 0.92); } c.stroke();
  c.beginPath(); c.arc(cx, y0, r * 0.3, PI, TAU); c.closePath(); c.fillStyle = g; c.fill(); c.stroke();
  // the city's name in the bottom margin
  const fsz = Math.max(8, m * 0.36); c.font = `${fsz}px ${F.thin}`; c.fillStyle = R.ink; c.textBaseline = 'middle';
  const txt = R.ch.label.toUpperCase().split('').join(' '); let tw = c.measureText(txt).width;
  if (tw > R.pw * 0.8) { c.font = `${fsz * (R.pw * 0.8) / tw}px ${F.thin}`; tw = R.pw * 0.8; }
  const ty = y1 + o + (m - o) * 0.5; c.fillStyle = R.paper; c.fillRect(cx - tw / 2 - m * 0.3, ty - fsz * 0.7, tw + m * 0.6, fsz * 1.4);
  c.fillStyle = R.ink; c.textAlign = 'center'; c.fillText(txt, cx, ty); c.textAlign = 'start';
  c.beginPath(); c.moveTo(cx - tw / 2 - m * 0.3, ty - fsz * 0.7); c.lineTo(cx - tw / 2 - m * 0.3, ty + fsz * 0.7); c.moveTo(cx + tw / 2 + m * 0.3, ty - fsz * 0.7); c.lineTo(cx + tw / 2 + m * 0.3, ty + fsz * 0.7); c.stroke();
}

export const NYC = { roll, dist: DIST, GW, gkind: (a, i) => (a === 0 ? (hash(i, 5, 31 + R.seed) < R.ch.pRail ? 3 : 2) : hash(i, 1, 23 + R.seed) < R.ch.pWide ? 2 : 1), lots: [[9, 18], [12, 26], [16, 36]], fallback: (d, r, lg) => (d === 0 && r <= 9 && lg >= 11 ? 'ny_brown' : r >= 4.5 && r <= 12 && d < 2 ? 'ny_tenement' : 'ny_deco'), wildBase: 'ny_deco', post, block, road, ground, afterCol, sky, border };
