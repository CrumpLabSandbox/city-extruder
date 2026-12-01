// Style presets: a world (which city gets built) plus a palette (how it gets inked).
// Picked with ?style=<id>; the on-screen Style menu and the S key switch between them.
import { R } from './render.js';

const SPRAY = ['#ff3d8b', '#16b4e8', '#8fd13a', '#ff8a1c', '#8b4fe0', '#ffd21f', '#ff4b3a'];

export const STYLES = [
  {
    id: 'tokyo', world: 'tokyo', name: 'Tokyo · ink', note: 'aerial manga linework',
    ink: '#1b2232', paper: '#ece3cf', red: '#c5452d', tex: 'aged',
    washes: [[88, 122, 166], [80, 132, 138], [124, 108, 160], [138, 118, 96], [88, 122, 166]], washA: 0.3,
  },
  {
    id: 'tokyo-night', world: 'tokyo', name: 'Tokyo · night', note: 'blueprint ink after dark',
    ink: '#dfe6ee', paper: '#172131', red: '#ef6a4a', lit: '#ffd77a', tex: 'night', night: true,
    washes: [[120, 170, 230], [110, 200, 200], [170, 150, 230]], washA: 0.22,
  },
  {
    id: 'nyc', world: 'nyc', name: 'New York · deco', note: 'jazz-age poster, spray paint',
    ink: '#17161c', paper: '#efe4c9', red: '#b8322a', tex: 'deco', zig: true,
    washes: [[200, 156, 60], [47, 111, 115], [184, 50, 42], [200, 156, 60]], washA: 0.26,
    C: { gold: '#d0a445', brick: '#c9805d', brown: '#a9765a', stone: '#e3d6b6', steel: '#d9dbd6', glass: '#a9c6cc', copper: '#86b9a3', teal: '#2f6f73', cab: '#f2c230', red: '#b8322a', cream: '#f7efdc', dark: '#2a2830', sky: '#efe4c9', spray: SPRAY },
  },
  {
    id: 'nyc-night', world: 'nyc', name: 'New York · night', note: 'gold on midnight, neon',
    ink: '#f0deb0', paper: '#131a2c', red: '#ff5a48', lit: '#ffd76a', tex: 'night', zig: true, night: true,
    washes: [[224, 180, 80], [60, 170, 176], [230, 80, 120]], washA: 0.2,
    C: { gold: '#e6b84e', brick: '#4a2a2c', brown: '#3d2b2b', stone: '#262d44', steel: '#3c4356', glass: '#1d3a55', copper: '#25574f', teal: '#2a8f95', cab: '#f2c230', red: '#e0483a', cream: '#33304a', dark: '#0b0f1a', sky: '#131a2c', spray: SPRAY },
  },
];

export function pickStyle(id) { return STYLES.find((s) => s.id === id) || STYLES[0]; }

export function applyStyle(S) {
  R.S = S; R.world = S.world;
  R.ink = S.ink; R.paper = S.paper; R.red = S.red; R.lit = S.lit || S.ink;
  R.C = S.C || { gold: '#c9a24a', brick: S.paper, brown: S.paper, stone: S.paper, steel: S.paper, glass: S.paper, copper: S.paper, teal: '#2f6f73', cab: S.paper, red: S.red, cream: S.paper, dark: S.ink, sky: S.paper, spray: SPRAY };
  const rs = document.documentElement.style;
  rs.setProperty('--paper', S.paper); rs.setProperty('--ink', S.ink);
  document.body.style.background = S.paper;
}
