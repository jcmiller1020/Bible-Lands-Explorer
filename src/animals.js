// Donkeys, the colt you can ride, sheep and goats: original shapes built from simple math, no downloaded models.
// Each animal is a smooth body, a neck and head that move together, and jointed legs. It faces +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface, rng } from './people.js';

const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const C = c => new THREE.Color(c);
const merge = list => mergeGeometries(list.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));

// smooth curve through a list of rows, so a few measurements give a rounded shape
function curve(rows, t) {
  const n = rows.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), k = f - i, at = j => rows[Math.max(0, Math.min(n, j))], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * k + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * k * k + (3 * v - a[q] - 3 * c[q] + d[q]) * k * k * k));
}
// a body part along a path. rows: [x, y, z, half width, half height]; tint(side -1..1 top to bottom, t, x) => color
function limb(rows, tint, nu = 20, nv = 20, rough) {
  const g = surface(nu, nv, (u, t) => {
    const a = u * TAU, p = curve(rows, t), q = curve(rows, Math.min(1, t + 0.01)), o = curve(rows, Math.max(0, t - 0.01));
    const ty = q[1] - o[1], tz = q[2] - o[2], L = Math.hypot(ty, tz) || 1, ny = tz / L, nz = -ty / L, k = rough ? rough(a, t) : 1, h = Math.cos(a) * Math.max(0.001, p[4]) * k;
    return [p[0] + Math.sin(a) * Math.max(0.001, p[3]) * k, p[1] + ny * h, p[2] + nz * h, 1];
  }, '#ffffff', true);
  const col = g.attributes.color, pos = g.attributes.position; // colors by place on the limb
  const c = new THREE.Color(), tmp = {}; const rowsT = []; for (let j = 0; j <= nv; j++) rowsT.push(curve(rows, j / nv));
  for (let i = 0; i < col.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let best = 0, bd = 1e9;
    for (let j = 0; j <= nv; j++) { const r = rowsT[j], e = (y - r[1]) ** 2 + (z - r[2]) ** 2; if (e < bd) { bd = e; best = j; } }
    const r = rowsT[best], q = rowsT[Math.min(nv, best + 1)], o = rowsT[Math.max(0, best - 1)], ty = q[1] - o[1], tz = q[2] - o[2], L = Math.hypot(ty, tz) || 1;
    const up = ((y - r[1]) * tz / L - (z - r[2]) * ty / L) / Math.max(0.01, r[4]);
    c.set(tint(Math.max(-1, Math.min(1, up)), best / nv, x, tmp)); col.setXYZ(i, c.r, c.g, c.b);
  }
  return g;
}
const blend = (a, b, t) => '#' + C(a).lerp(C(b), Math.min(1, Math.max(0, t))).getHexString();
const ball = (rx, ry, rz, x, y, z, col, nu = 12, nv = 8) => surface(nu, nv, (u, t) => { const a = u * TAU, b = t * Math.PI; return [x + Math.sin(b) * Math.sin(a) * rx, y + Math.cos(b) * ry, z + Math.sin(b) * Math.cos(a) * rz, 1]; }, col, true);
// a leaf-shaped ear, hollow at the front
const ear = (s, x, y, z, L, w, lean, out, col, inner) => {
  const f = back => surface(8, 10, (u, t) => { const a = (u - 0.5) * 2, W = w * Math.sin(Math.min(1, t * 1.02 + 0.16) * Math.PI) ** 0.75, dx = a * W, dz = (a * a) * W * 0.85 + (back ? -0.008 : 0), yy = t * L;
    return [x + s * (out * t) + dx, y + yy * Math.cos(lean), z + dz + yy * Math.sin(lean), t > 0.82 && back ? 0.45 : 1]; }, back ? col : inner);
  return [f(true), f(false)];
};
const tuft = (x, y, z, h, w, col) => surface(4, 1, (u, t) => [x + (u - 0.5) * 2 * w * (1 - t * 0.5), y + t * h, z + (u - 0.5) * 0.02, 1], col);

const KINDS = {
  donkey: { coat: '#857c72', belly: '#d3cabb', dark: '#3c3530', nose: '#ddd5c8', scale: 1 },
  colt: { coat: '#8f8378', belly: '#ddd4c5', dark: '#40362f', nose: '#e6ded1', scale: 1.02 },
  horse: { coat: '#6d4128', belly: '#70452c', dark: '#1d1512', nose: '#33241c', scale: 1.36, horse: true },
  sheep: { coat: '#e6dcc6', belly: '#d6cab2', dark: '#43382f' }, goat: { coat: '#2f2823', belly: '#463b32', dark: '#191512' },
};

function donkeyParts(k, kind) {
  const { coat, belly, dark, nose, horse } = k, foal = kind === 'colt';
  // dark line along the back and across the shoulders, pale belly: the natural markings of a donkey
  const hide = (up, t, x) => horse ? blend(belly, coat, up + 0.6) : up > 0.9 && Math.abs(x) < 0.03 ? dark : t > 0.66 && t < 0.71 && up > 0.05 ? blend(coat, dark, 0.75) : blend(belly, coat, (up + 0.75) * 1.7);
  const body = [limb([[0, 0.94, -0.66, 0.02, 0.02], [0, 0.93, -0.62, 0.13, 0.15], [0, 0.91, -0.48, 0.2, 0.23], [0, 0.88, -0.26, 0.215, 0.235], [0, 0.85, 0, 0.225, 0.245], [0, 0.86, 0.24, 0.205, 0.245], [0, 0.89, 0.42, 0.17, 0.225], [0, 0.93, 0.54, 0.115, 0.16], [0, 0.95, 0.6, 0.02, 0.03]], hide, 28, 30)];
  body.push(limb([[0, 1.04, -0.62, 0.03, 0.03], [0, 0.95, -0.72, 0.022, 0.022], [0, 0.78, -0.75, 0.016, 0.016], [0, 0.62, -0.74, 0.014, 0.014], [0, 0.56, -0.74, 0.034, 0.034], [0, 0.44, -0.73, 0.03, 0.03], [0, 0.34, -0.72, 0.004, 0.004]].map((q, i) => horse ? [q[0], q[1], q[2], [0.03, 0.045, 0.06, 0.066, 0.06, 0.045, 0.006][i], [0.03, 0.04, 0.05, 0.055, 0.05, 0.04, 0.006][i]] : q), (u, t) => horse || t > 0.6 ? dark : coat, 10, 20)); // tail with a tuft
  for (const s of [-1, 1]) { // rounded haunch and shoulder over each leg
    body.push(limb([[s * 0.11, 1.03, -0.46, 0.03, 0.04], [s * 0.125, 0.94, -0.46, 0.098, 0.15], [s * 0.125, 0.8, -0.46, 0.092, 0.135], [s * 0.115, 0.66, -0.47, 0.065, 0.085], [s * 0.11, 0.58, -0.48, 0.05, 0.06]], (u, t) => blend(coat, belly, t > 0.85 ? 0.3 : 0), 16, 14));
    body.push(limb([[s * 0.1, 1.03, 0.33, 0.03, 0.04], [s * 0.112, 0.94, 0.34, 0.078, 0.11], [s * 0.112, 0.8, 0.35, 0.074, 0.095], [s * 0.1, 0.66, 0.34, 0.056, 0.065], [s * 0.1, 0.58, 0.34, 0.044, 0.05]], (u, t) => blend(coat, belly, t > 0.85 ? 0.3 : 0), 16, 14));
  }
  // neck and head, measured from the base of the neck at (0, .98, .46)
  const neck = [limb([[0, -0.12, -0.1, 0.1, 0.15], [0, 0.0, 0.0, 0.115, 0.175], [0, 0.14, 0.1, 0.088, 0.14], [0, 0.28, 0.19, 0.07, 0.11], [0, 0.4, 0.27, 0.062, 0.09], [0, 0.45, 0.31, 0.03, 0.05]], (up, t) => up < -0.2 ? blend(coat, belly, (-up - 0.2) * 1.3) : coat, 22, 20)];
  neck.push(limb([[0, 0.46, 0.2, 0.02, 0.02], [0, 0.46, 0.24, 0.074, 0.085], [0, 0.43, 0.32, 0.083, 0.105], [0, 0.375, 0.42, 0.072, 0.09], [0, 0.315, 0.52, 0.053, 0.066], [0, 0.27, 0.6, 0.05, 0.056], [0, 0.245, 0.65, 0.048, 0.05], [0, 0.232, 0.682, 0.016, 0.02]], (up, t) => blend(coat, nose, (t - 0.6) * 6), 22, 26));
  for (const s of [-1, 1]) {
    neck.push(ball(0.028, 0.03, 0.036, s * 0.064, 0.435, 0.37, horse ? coat : nose, 14, 10), ball(0.017, 0.021, 0.024, s * 0.077, 0.437, 0.376, '#17110d', 12, 8), ball(0.004, 0.005, 0.005, s * 0.092, 0.446, 0.386, '#f4efe6', 6, 4)); // pale ring, dark eye, glint
    neck.push(surface(10, 3, (u, t) => { const a = mix(-1.1, 1.1, u); return [s * (0.082 + t * 0.008), 0.437 + Math.cos(a) * (0.021 + t * 0.008), 0.376 + Math.sin(a) * 0.032, 1]; }, dark)); // eyelid
    neck.push(ball(0.009, 0.012, 0.014, s * 0.036, 0.262, 0.66, '#4a3f38', 10, 6));
    neck.push(...ear(s, s * 0.05, 0.5, 0.235, horse ? 0.13 : foal ? 0.27 : 0.25, horse ? 0.028 : 0.04, -0.12, 0.07, coat, '#cdbfae'));
  }
  neck.push(surface(10, 2, (u, t) => { const a = mix(-1.2, 1.2, u); return [Math.sin(a) * 0.049, 0.216 + t * 0.004 - Math.cos(a) * 0.003, 0.63 + Math.cos(a) * 0.045, 1]; }, '#5a4c42')); // mouth
  const r = rng(5); for (let i = 0; i < 46; i++) { const t = i / 45, y = mix(0.13, 0.52, t), z = mix(-0.085, 0.215, t); for (const s of [-1, 1]) neck.push(tuft(s * 0.008, y - 0.015, z + (r() - 0.5) * 0.012, 0.055 + r() * 0.035, 0.014, r() < 0.5 ? dark : blend(dark, coat, 0.2))); } // short upright mane
  if (horse) for (const s of [-1, 1]) neck.push(surface(30, 5, (u, t) => { const y = mix(0.12, 0.5, u), z = mix(-0.09, 0.2, u), d = t * (0.17 + 0.03 * Math.sin(u * 40)); return [s * (0.012 + 0.085 * Math.sin(t * 1.5)), y + 0.035 - d, z + d * 0.35 - 0.01, 0.8 + 0.35 * Math.sin(u * 90)]; }, dark)); // long mane falling to both sides
  // legs, each hung from its joint at the top: front and back
  const shin = back => [limb([[0, 0.03, 0, 0.034, 0.04], [0, -0.02, 0, 0.038, 0.044], [0, -0.07, 0, 0.026, 0.031], [0, -0.16, 0, 0.022, 0.027], [0, -0.215, 0, 0.029, 0.033], [0, -0.25, 0.012, 0.026, 0.03]].map(q => [q[0], q[1], q[2] - (back ? 0.012 : 0), q[3], q[4]]), (up, t) => blend(coat, belly, 0.35 + t * 0.4), 14, 14),
    limb([[0, -0.235, 0.012, 0.03, 0.034], [0, -0.262, 0.018, 0.036, 0.042], [0, -0.3, 0.026, 0.043, 0.051], [0, -0.302, 0.026, 0.002, 0.002]].map(q => [q[0], q[1], q[2] - (back ? 0.012 : 0), q[3], q[4]]), () => '#332a24', 14, 8)];
  const thigh = back => [limb(back ? [[0, 0.08, 0.02, 0.05, 0.07], [0, 0, 0, 0.056, 0.072], [0, -0.12, -0.02, 0.042, 0.052], [0, -0.24, -0.045, 0.032, 0.04], [0, -0.32, -0.05, 0.034, 0.042]] : [[0, 0.08, 0, 0.044, 0.056], [0, 0, 0, 0.046, 0.056], [0, -0.14, 0, 0.036, 0.042], [0, -0.26, 0, 0.032, 0.037], [0, -0.32, 0, 0.034, 0.04]], (up, t) => blend(coat, belly, t * 0.35), 14, 12)];
  return { body, neck, pivot: [0, 0.98, 0.46], legs: [[-0.105, 0.62, 0.34, 0], [0.105, 0.62, 0.34, 0], [-0.115, 0.62, -0.47, 1], [0.115, 0.62, -0.47, 1]], thigh: [merge(thigh(false)), merge(thigh(true))], shin: [merge(shin(false)), merge(shin(true))], knee: [-0.32, 0, -0.05] };
}
// woven cloth over the back; the colt carries folded cloaks (Matt 21:7), a pack donkey carries two baskets
function load(kind) {
  const p = [], drape = (z0, z1, drop, col, lift, seed) => surface(34, 10, (u, t) => {
    const a = (u - 0.5) * 2 * drop, z = mix(z0, z1, t) + Math.sin(a * 5 + seed) * 0.012, rx = 0.232 + lift, ry = 0.25 + lift, w = Math.sin(z * 30 + a * 4 + seed) * 0.005, stripe = Math.abs(((t * 6) % 1) - 0.5) < 0.12 ? 0.62 : 1;
    const A = Math.min(Math.abs(a), 1.5) * Math.sign(a), over = Math.max(0, Math.abs(a) - 1.5);
    return [Math.sin(A) * (rx + w), 0.862 + Math.cos(A) * (ry + w) - over * 0.24, z, stripe * (0.95 + w * 12)];
  }, col);
  if (kind === 'colt') p.push(drape(-0.3, 0.26, 1.95, '#8e3b2e', 0.014, 1), drape(-0.2, 0.18, 1.6, '#d8c8a4', 0.03, 4));
  else {
    p.push(drape(-0.3, 0.24, 1.7, '#a98a52', 0.014, 2));
    for (const s of [-1, 1]) { // woven baskets
      p.push(surface(28, 14, (u, t) => { const a = u * TAU, y = t, r = 0.13 + 0.04 * Math.sin(y * Math.PI * 0.8), weave = ((Math.round(u * 28) + Math.round(t * 14)) % 2) ? 0.78 : 1.05; return [s * 0.37 + Math.sin(a) * r, 0.66 + y * 0.32, Math.cos(a) * r * 1.5, weave]; }, '#a07c48', true));
      p.push(surface(16, 2, (u, t) => { const a = u * TAU, r = t * 0.155; return [s * 0.37 + Math.sin(a) * r, 0.965 + (1 - t) * 0.05, Math.cos(a) * r * 1.5, 0.9 + 0.15 * Math.sin(a * 5)]; }, '#c9a860', true), ball(0.13, 0.06, 0.18, s * 0.37, 0.67, 0, '#80623a', 16, 6));
    }
  }
  return p;
}
function bridle() { // a simple rope halter, with reins back to the rider
  const p = [], rope = (pts, r = 0.0065) => limb(pts.map(q => [...q, r, r]), () => '#5b4026', 6, 18);
  const ring = (y, z, rx, ry, lean) => p.push(surface(20, 5, (u, t) => { const a = u * TAU, b = t * TAU, R = 0.006; return [Math.sin(a) * (rx + Math.cos(b) * R), y + Math.cos(a) * (ry + Math.cos(b) * R) * Math.cos(lean) + Math.sin(b) * R * Math.sin(lean), z + Math.cos(a) * ry * Math.sin(lean) + Math.sin(b) * R, 1]; }, '#5b4026', true));
  ring(0.325, 0.5, 0.062, 0.076, 0.5); ring(0.44, 0.29, 0.087, 0.104, 0.3);
  for (const s of [-1, 1]) { p.push(rope([[s * 0.064, 0.33, 0.5], [s * 0.078, 0.38, 0.4], [s * 0.088, 0.44, 0.29]])); p.push(rope([[s * 0.062, 0.3, 0.49], [s * 0.1, 0.22, 0.3], [s * 0.125, 0.2, 0.05], [s * 0.11, 0.27, -0.16], [s * 0.1, 0.34, -0.26]])); }
  return p;
}
function flockParts(k, kind) {
  const { coat, belly, dark } = k, wool = kind === 'sheep', r = rng(9), b = [];
  const fluffy = wool ? (a, t) => 1 + 0.035 * Math.sin(a * 7 + t * 26) * Math.sin(t * 34 - a * 3) + 0.02 * Math.sin(a * 13 + t * 50) : (a, t) => 1 + 0.012 * Math.sin(a * 15 + t * 9), W = wool ? 1.16 : 0.92;
  b.push(limb([[0, 0.6, -0.42, 0.02, 0.02], [0, 0.59, -0.39, 0.11, 0.13], [0, 0.57, -0.26, 0.165, 0.18], [0, 0.55, -0.04, 0.175, 0.185], [0, 0.56, 0.18, 0.16, 0.175], [0, 0.59, 0.31, 0.12, 0.14], [0, 0.61, 0.38, 0.02, 0.02]].map(q => [q[0], q[1], q[2], q[3] * W, q[4] * W]), up => blend(belly, coat, (up + 0.9) * 1.6), 26, 28, fluffy));
  if (wool) b.push(limb([[0, 0.64, -0.4, 0.05, 0.04], [0, 0.56, -0.47, 0.075, 0.04], [0, 0.45, -0.47, 0.06, 0.035], [0, 0.38, -0.45, 0.01, 0.01]], () => coat, 12, 10, fluffy)); // broad tail, as sheep of this region have
  else b.push(limb([[0, 0.68, -0.38, 0.03, 0.02], [0, 0.74, -0.44, 0.03, 0.015], [0, 0.79, -0.46, 0.004, 0.004]], () => coat, 8, 8));
  const face = wool ? dark : coat, n = [limb([[0, -0.08, -0.08, 0.08, 0.1], [0, 0.02, 0.0, 0.085, 0.11], [0, 0.13, 0.09, 0.065, 0.08], [0, 0.2, 0.14, 0.045, 0.06]].map(q => [q[0], q[1], q[2], q[3] * W, q[4] * W]), () => coat, 16, 12, fluffy),
    limb([[0, 0.23, 0.07, 0.02, 0.02], [0, 0.23, 0.1, 0.055, 0.062], [0, 0.205, 0.17, 0.056, 0.066], [0, 0.16, 0.25, 0.042, 0.05], [0, 0.125, 0.31, 0.034, 0.036], [0, 0.11, 0.34, 0.01, 0.012]], (up, t) => t > 0.85 ? blend(face, '#6a5548', 0.5) : face, 16, 18)];
  for (const s of [-1, 1]) {
    n.push(ball(0.011, 0.013, 0.015, s * 0.053, 0.222, 0.185, '#c98f3a', 10, 6), ball(0.006, 0.006, 0.012, s * 0.061, 0.222, 0.187, '#0e0a08', 8, 5));
    n.push(surface(8, 8, (u, t) => { const a = (u - 0.5) * 2, w = 0.03 * Math.sin(Math.min(1, t + 0.15) * Math.PI); return [s * (0.05 + t * 0.045), 0.235 - t * 0.12 + a * a * 0.006, 0.115 + a * w, 1]; }, face)); // hanging ears
    if (!wool) n.push(limb([[s * 0.022, 0.27, 0.12, 0.014, 0.018], [s * 0.035, 0.35, 0.08, 0.012, 0.016], [s * 0.055, 0.39, 0.0, 0.009, 0.012], [s * 0.075, 0.37, -0.07, 0.002, 0.003]], () => '#7a6a55', 8, 14));
  }
  if (wool) n.push(ball(0.055, 0.035, 0.05, 0, 0.275, 0.1, coat, 12, 8)); else n.push(limb([[0, 0.125, 0.27, 0.012, 0.014], [0, 0.07, 0.27, 0.012, 0.012], [0, 0.02, 0.265, 0.002, 0.002]], () => dark, 8, 6)); // topknot, or a beard
  const leg = merge([limb([[0, 0.06, 0, 0.045, 0.055], [0, -0.03, 0, 0.04, 0.046], [0, -0.14, 0, 0.022, 0.026], [0, -0.24, 0, 0.023, 0.026], [0, -0.35, 0, 0.016, 0.019], [0, -0.4, 0.004, 0.02, 0.024]], (u, t) => wool ? blend(coat, dark, (t - 0.25) * 8) : coat, 10, 14), limb([[0, -0.395, 0.004, 0.022, 0.026], [0, -0.44, 0.012, 0.027, 0.033], [0, -0.442, 0.012, 0.002, 0.002]], () => '#1f1915', 10, 4)]);
  return { body: b, neck: n, pivot: [0, 0.64, 0.28], legs: [[-0.085, 0.44, 0.22, 0], [0.085, 0.44, 0.22, 0], [-0.09, 0.44, -0.27, 1], [0.09, 0.44, -0.27, 1]], thigh: [leg, leg], shin: null };
}

// cache: shapes are made once per town and shared by the whole flock
export function buildAnimal(kind, mat, cache) {
  const k = KINDS[kind], big = kind === 'donkey' || kind === 'colt' || kind === 'horse'; let p = cache[kind];
  if (!p) {
    p = cache[kind] = big ? donkeyParts(k, kind) : flockParts(k, kind);
    if (k.horse) p.neck.push(...bridle().slice(0, 2)); else if (big) { p.body.push(...load(kind)); p.neck.push(...bridle().slice(0, kind === 'colt' ? 99 : 2)); }
    p.body = merge(p.body); p.neck = merge(p.neck);
  }
  const g = new THREE.Group(), mesh = geo => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const body = mesh(p.body), head = mesh(p.neck); head.position.set(...p.pivot); g.add(body, head);
  const legs = p.legs.map(([x, y, z, back]) => { const up = mesh(p.thigh[back]); up.position.set(x, y, z); let lo = null; if (p.shin) { lo = mesh(p.shin[back]); lo.position.set(0, p.knee[0], p.knee[1 + back]); up.add(lo); } g.add(up); return { up, lo, back }; });
  if (k.scale) g.scale.setScalar(k.scale);
  g.userData = { animal: true, kind, body, head, legs, graze: 0 };
  return g;
}
// ph: this animal's running clock; speed in meters a second; feeding: head down in the grass
export function moveAnimal(u, ph, speed, feeding) {
  const trot = speed > 3, amp = speed < 0.05 ? 0 : trot ? Math.min(0.75, 0.42 + speed * 0.028) : 0.3;
  u.legs.forEach((l, i) => {
    const q = ph + (trot ? (i === 0 || i === 3 ? 0 : Math.PI) : [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i]), s = Math.sin(q), lift = Math.max(0, Math.cos(q));
    l.up.rotation.x = -s * amp; if (l.lo) l.lo.rotation.x = amp ? (l.back ? 0.06 : 0) + lift * amp * (l.back ? 1.25 : 1.6) : 0;
  });
  const bob = amp ? Math.abs(Math.sin(ph)) * (trot ? 0.045 : 0.014) : Math.sin(ph * 0.4) * 0.002; u.bob = bob; u.body.position.y = bob;
  u.graze += ((feeding ? 1 : 0) - u.graze) * 0.04; const big = u.kind === 'donkey' || u.kind === 'colt' || u.kind === 'horse';
  u.head.position.y = (big ? 0.98 : 0.64) + bob - u.graze * 0.04; u.head.rotation.x = u.graze * (big ? 1.25 : 1.15) + (amp ? Math.sin(ph * 2) * 0.05 - (trot ? -0.12 : 0) : 0) + Math.sin(ph * 0.7) * 0.02; u.head.rotation.y = amp ? 0 : Math.sin(ph * 0.23) * 0.22 * (1 - u.graze);
}
