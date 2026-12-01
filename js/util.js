// Small math + deterministic randomness helpers.
export const PI = Math.PI, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const fract = (x) => x - Math.floor(x);
export const seg = (x, a, b) => clamp((x - a) / (b - a));
export const smooth = (a, b, x) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
export const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const back = (x, c = 1.6) => { x = clamp(x); const y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };

// Integer hash -> [0,1)
export function hash(a, b = 0, c = 0) {
  let h = (Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)) + 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise in [0,1]
export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

// Weighted pick from {name: weight}
export function wpick(rnd, table) {
  let tot = 0;
  for (const k in table) tot += table[k];
  let r = rnd() * tot;
  for (const k in table) { r -= table[k]; if (r <= 0) return k; }
  for (const k in table) return k;
}
