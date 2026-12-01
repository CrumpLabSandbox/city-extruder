// Things that pass over the whole panel now and then: a flock of birds, a sky whale.
import { R, tone, star } from './render.js';
import { TAU, fract, hash } from './util.js';

function flock(t) {
  const per = 53, k = Math.floor(t / per), f = fract(t / per);
  if (f > 0.42) return;
  const c = R.ctx, u = f / 0.42, s = R.u, dir = hash(k, 3) < 0.5 ? 1 : -1;
  const x = R.px + R.pw * (dir > 0 ? -0.15 + 1.3 * u : 1.15 - 1.3 * u), y = R.py + R.ph * (0.2 + 0.5 * hash(k, 9)) - u * R.ph * 0.12, n = 7 + ((hash(k, 5) * 7) | 0);
  c.lineWidth = R.lw * 1.3; c.beginPath();
  for (let i = 0; i < n; i++) {
    const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, bx = x - dir * row * 30 * s, by = y + sd * row * 15 * s + Math.sin(t * 2 + i) * 4 * s, fl = Math.sin(t * 7 + i * 1.3) * 5 * s, w = 10 * s;
    c.moveTo(bx - w, by - fl); c.quadraticCurveTo(bx - w * 0.4, by - 3 * s - fl * 0.3, bx, by); c.quadraticCurveTo(bx + w * 0.4, by - 3 * s - fl * 0.3, bx + w, by - fl);
  }
  c.stroke(); c.lineWidth = R.lw;
}

function whale(t) {
  const per = 190, k = Math.floor((t + 150) / per), f = fract((t + 150) / per);
  if (f > 0.36) return;
  const c = R.ctx, u = f / 0.36, L = Math.min(R.pw, R.ph) * 0.62;
  const x = R.px + R.pw * (1.35 - 1.7 * u), y = R.py + R.ph * (0.3 + 0.25 * hash(k, 4)) + Math.sin(t * 0.5) * L * 0.03, wag = Math.sin(t * 1.1) * 0.035;
  c.save(); c.translate(x, y); c.rotate(-0.12 + Math.sin(t * 0.5 + 1) * 0.04); c.scale(L, L); c.lineWidth = (R.lw * 1.5) / L; R.ls = L;
  const fin = Math.sin(t * 0.9) * 0.03;
  const body = () => {
    c.beginPath(); c.moveTo(-0.5, 0); c.bezierCurveTo(-0.42, -0.13, -0.15, -0.17, 0.05, -0.14); c.bezierCurveTo(0.2, -0.12, 0.33, -0.06, 0.4, -0.02 + wag * 0.5);
    c.lineTo(0.52, -0.1 + wag); c.quadraticCurveTo(0.46, wag, 0.52, 0.1 + wag); c.lineTo(0.4, 0.03 + wag * 0.5);
    c.bezierCurveTo(0.3, 0.04, 0.15, 0.1, 0, 0.12); c.bezierCurveTo(-0.2, 0.15, -0.42, 0.12, -0.5, 0); c.closePath();
  };
  body(); c.fillStyle = R.paper; c.fill(); c.stroke();
  c.save(); c.clip(); c.beginPath(); c.rect(-0.6, -0.3, 1.3, 0.2); tone(7); c.restore();
  c.lineWidth = (R.lw * 0.7) / L; c.beginPath();
  for (let j = 0; j < 7; j++) { c.moveTo(-0.47, 0.03 + 0.012 * j); c.quadraticCurveTo(-0.25, 0.06 + 0.017 * j, -0.02 - 0.03 * j, 0.055 + 0.011 * j); }
  c.moveTo(-0.5, 0); c.quadraticCurveTo(-0.33, 0.035, -0.2, 0); c.stroke();
  c.lineWidth = (R.lw * 1.5) / L;
  c.beginPath(); c.moveTo(-0.12, 0.08); c.quadraticCurveTo(-0.02, 0.22 + fin, 0.12, 0.2 + fin); c.quadraticCurveTo(0, 0.12, -0.04, 0.09); c.closePath(); c.fillStyle = R.paper; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0.15, -0.125); c.quadraticCurveTo(0.21, -0.18, 0.25, -0.1); c.stroke();
  c.beginPath(); c.arc(-0.2, -0.015, 0.008, 0, TAU); c.fillStyle = R.ink; c.fill();
  for (let i = 0; i < 7; i++) { const g = fract(t * 0.12 + i / 7); star(-0.27 + (hash(i, k) - 0.5) * 0.12 * g * 3 + g * 0.1, -0.16 - g * 0.22, 0.02 * (1 - g) + 0.004); }
  c.restore(); R.ls = 0; c.lineWidth = R.lw;
}

export function drawSky() { flock(R.t); whale(R.t); }
