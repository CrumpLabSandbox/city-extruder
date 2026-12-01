// A city's character: a handful of city-wide settings rolled once per seed, so that
// one city is a low garden town that moves in waves and the next a haunted high-rise sprawl.
import { mulberry, lerp } from './util.js';
import { R } from './render.js';

const WASH = [[88, 122, 166], [80, 132, 138], [124, 108, 160], [138, 118, 96], [88, 122, 166]];
const THEMES = [['plant', 'garden city'], ['spirit', 'haunted city'], ['space', 'space-age city'], ['fest', 'festival city']];
const FAVS = ['house', 'shed', 'round', 'pagoda', 'spire', 'stack', 'site', 'mast', 'tank', 'towerN', 'sento', 'danchi', 'depato', 'capsule', 'arcade', 'silos', 'kanban', 'castle', 'spiral', 'stilts', 'twin', 'zig', 'cooling', 'slabs', 'drawers', 'geodome', 'spaceframe', 'lighthouse', 'yagura', 'ferris', 'circus'];

export function rollCharacter(seed, vary) {
  if (R.Wd.roll) return R.Wd.roll(seed, vary);
  const ch = {
    vary, label: 'No. ' + seed, pitch: 80, jit: 30, pAve: 0.22, pAlley: 0.38, pRail: 0.11, bias: 0, wildP: 0.085,
    cat: { plant: 1, spirit: 1, space: 1, fest: 1 }, fav: {}, spec: 1, kH: 1.3, th: 0.66, fw: 5.2, tempo: 1,
    wave: 0, wavePeriod: 30, waveDuty: 0.3, waveLen: 400, wdx: 1, wdy: 0, wcx: 0, wcy: 0, wash: WASH[0],
  };
  ch.wash = R.S.washes[0];
  if (!vary) return ch;
  const r = mulberry((seed * 2654435761) >>> 0), tags = [];
  ch.pitch = lerp(70, 106, r()); ch.jit = ch.pitch * 0.36;
  ch.pAve = lerp(0.1, 0.4, r()); ch.pAlley = lerp(0.2, 0.5, r()); ch.pRail = r() < 0.25 ? 0 : lerp(0.05, 0.24, r());
  ch.bias = (r() - 0.5) * 0.36; if (ch.bias > 0.09) tags.push('high-rise'); else if (ch.bias < -0.09) tags.push('low-rise');
  ch.wildP = lerp(0.04, 0.2, r() ** 2);
  if (r() < 0.7) { const t = THEMES[(r() * 4) | 0]; for (const k in ch.cat) ch.cat[k] = 0.4; ch.cat[t[0]] = 4.5; tags.unshift(t[1]); } else tags.unshift('mixed city');
  for (let i = 0; i < 3; i++) ch.fav[FAVS[(r() * FAVS.length) | 0]] = 6;
  ch.spec = lerp(0.5, 2.3, r()); ch.kH = lerp(1.12, 1.5, r()); ch.th = lerp(0.5, 0.82, r()); ch.fw = lerp(4, 7, r()); ch.tempo = lerp(0.7, 1.4, r());
  if (r() < 0.4) {
    ch.wave = 1 + ((r() * 3) | 0); ch.wavePeriod = lerp(22, 40, r()); ch.waveDuty = lerp(0.15, 0.4, r()); ch.waveLen = lerp(220, 600, r());
    const a = r() * 6.283; ch.wdx = Math.cos(a); ch.wdy = Math.sin(a); tags.push(['', 'rolling', 'rippling', 'chequered'][ch.wave]);
  }
  ch.wash = R.S.washes[(r() * R.S.washes.length) | 0];
  ch.label = 'No. ' + seed + ' — ' + tags.join(', ');
  return ch;
}
