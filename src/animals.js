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
  pig: { coat: '#4a3d36', belly: '#8a6f62', dark: '#241c18', nose: '#a07a6c', scale: 1.05 },
  sheep: { coat: '#e6dcc6', belly: '#d6cab2', dark: '#43382f' }, goat: { coat: '#2f2823', belly: '#463b32', dark: '#191512' },
  ibex: { coat: '#a8865f', belly: '#dccdb0', dark: '#4a372a', scale: 1.22 }, ox: { coat: '#8a5a38', belly: '#a87a52', dark: '#4a3020', nose: '#3a2a22' }, camel: { coat: '#bf9a66', belly: '#cbaa78', dark: '#7a5a38', nose: '#a88558' },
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
function load(kind, S) {
  const p = [], drape = (z0, z1, drop, col, lift, seed) => surface(34, 10, (u, t) => {
    const a = (u - 0.5) * 2 * drop, z = mix(z0, z1, t) + Math.sin(a * 5 + seed) * 0.012, rx = 0.232 + lift, ry = 0.25 + lift, w = Math.sin(z * 30 + a * 4 + seed) * 0.005, stripe = Math.abs(((t * 6) % 1) - 0.5) < 0.12 ? 0.62 : 1;
    const A = Math.min(Math.abs(a), 1.5) * Math.sign(a), over = Math.max(0, Math.abs(a) - 1.5);
    return [Math.sin(A) * (rx + w), 0.862 + Math.cos(A) * (ry + w) - over * 0.24, z, stripe * (0.95 + w * 12)];
  }, col);
  if (S && S.cloth) { // the rider's own colt: a patterned cloth with a border, and what has been earned
    const edge = (c, b) => (u, t) => { const e = Math.min(u, 1 - u) * 34, f = Math.min(t, 1 - t) * 10; return e < 1.5 || f < 1.2 ? b : (e < 3.5 && e > 2.4) ? b : (Math.round(u * 34) + Math.round(t * 10)) % 6 === 0 ? b : c; };
    const D = drape(-0.34, 0.28, 2.0, edge(S.cloth, S.edge || '#e2cf9c'), 0.015, 1), E = drape(-0.13, 0.11, 1.3, S.pad || '#d8c8a4', 0.03, 4); p.push(D, E);
    if (S.tassels) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -0.32 + i * 0.073, x = s * 0.25, y = 0.762; p.push(limb([[x, y, z, 0.007, 0.007], [x + s * 0.004, y - 0.03, z, 0.011, 0.011], [x + s * 0.006, y - 0.085, z, 0.013, 0.013], [x + s * 0.006, y - 0.09, z, 0.002, 0.002]], () => i % 2 ? '#d9a93a' : S.cloth, 7, 6)); }
  } else if (kind === 'colt') p.push(drape(-0.3, 0.26, 1.95, '#8e3b2e', 0.014, 1), drape(-0.2, 0.18, 1.6, '#d8c8a4', 0.03, 4));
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
    if (kind === 'ibex') { const H = [[0.024, 0.26, 0.13], [0.032, 0.4, 0.13], [0.046, 0.54, 0.06], [0.062, 0.62, -0.07], [0.076, 0.61, -0.21], [0.086, 0.52, -0.32]], w = [0.02, 0.019, 0.017, 0.014, 0.01, 0.003]; n.push(limb(H.map(([a, b, c], i) => [s * a, b, c, w[i], w[i] * 1.35]), () => '#5d4a38', 10, 26)); for (let i = 0; i < 10; i++) { const t = i / 11 * 5, k = Math.floor(t), q = H[k].map((v, j) => mix(v, H[k + 1][j], t - k)), r = mix(w[k], w[k + 1], t - k); n.push(ball(r * 1.15, r * 0.55, r * 1.5, s * q[0], q[1], q[2], '#75604a', 8, 5)); } } // long ridged horns sweeping back
    else if (!wool) n.push(limb([[s * 0.022, 0.27, 0.12, 0.014, 0.018], [s * 0.035, 0.35, 0.08, 0.012, 0.016], [s * 0.055, 0.39, 0.0, 0.009, 0.012], [s * 0.075, 0.37, -0.07, 0.002, 0.003]], () => '#7a6a55', 8, 14));
  }
  if (wool) n.push(ball(0.055, 0.035, 0.05, 0, 0.275, 0.1, coat, 12, 8)); else n.push(limb([[0, 0.125, 0.27, 0.012, 0.014], [0, 0.07, 0.27, 0.012, 0.012], [0, 0.02, 0.265, 0.002, 0.002]], () => dark, 8, 6)); // topknot, or a beard
  const leg = merge([limb([[0, 0.06, 0, 0.045, 0.055], [0, -0.03, 0, 0.04, 0.046], [0, -0.14, 0, 0.022, 0.026], [0, -0.24, 0, 0.023, 0.026], [0, -0.35, 0, 0.016, 0.019], [0, -0.4, 0.004, 0.02, 0.024]], (u, t) => wool ? blend(coat, dark, (t - 0.25) * 8) : coat, 10, 14), limb([[0, -0.395, 0.004, 0.022, 0.026], [0, -0.44, 0.012, 0.027, 0.033], [0, -0.442, 0.012, 0.002, 0.002]], () => '#1f1915', 10, 4)]);
  return { body: b, neck: n, pivot: [0, 0.64, 0.28], legs: [[-0.085, 0.44, 0.22, 0], [0.085, 0.44, 0.22, 0], [-0.09, 0.44, -0.27, 1], [0.09, 0.44, -0.27, 1]], thigh: [leg, leg], shin: null };
}

// a dark, bristly pig of the old Mediterranean kind, longer in the leg and snout than a farm pig today
function pigParts(k) {
  const { coat, belly, dark, nose } = k, tone = (up, t) => up > 0.93 ? dark : blend(belly, coat, (up + 0.95) * 1.5), b = [], n = [];
  b.push(limb([[0, 0.52, -0.52, 0.02, 0.03], [0, 0.51, -0.48, 0.13, 0.15], [0, 0.48, -0.32, 0.19, 0.22], [0, 0.45, -0.05, 0.205, 0.235], [0, 0.46, 0.2, 0.19, 0.23], [0, 0.5, 0.36, 0.15, 0.19], [0, 0.52, 0.44, 0.03, 0.04]], tone, 26, 28, (a, t) => 1 + 0.01 * Math.sin(a * 17 + t * 40)));
  b.push(limb(Array.from({ length: 9 }, (_, i) => [Math.sin(i * 0.95) * 0.026, 0.55 + Math.cos(i * 0.95) * 0.028 - i * 0.008, -0.51 - i * 0.013, 0.012 - i * 0.0012, 0.012 - i * 0.0012]), () => coat, 8, 24)); // curly tail
  for (const s of [-1, 1]) { b.push(limb([[s * 0.1, 0.6, -0.34, 0.03, 0.04], [s * 0.115, 0.5, -0.34, 0.09, 0.14], [s * 0.11, 0.36, -0.35, 0.06, 0.08], [s * 0.1, 0.27, -0.36, 0.035, 0.04]], tone, 14, 12), limb([[s * 0.09, 0.58, 0.24, 0.03, 0.04], [s * 0.105, 0.48, 0.25, 0.075, 0.11], [s * 0.1, 0.34, 0.25, 0.05, 0.065], [s * 0.095, 0.27, 0.25, 0.034, 0.038]], tone, 14, 12)); }
  for (let i = 0; i < 9; i++) b.push(ball(0.012, 0.03, 0.03, 0, 0.7 - Math.abs(i - 5) * 0.006, -0.25 + i * 0.07, dark, 6, 4)); // bristles along the back
  n.push(limb([[0, -0.02, -0.08, 0.13, 0.17], [0, 0, 0.04, 0.125, 0.155], [0, -0.02, 0.14, 0.1, 0.12], [0, -0.06, 0.24, 0.068, 0.078], [0, -0.1, 0.34, 0.05, 0.054], [0, -0.115, 0.4, 0.049, 0.05], [0, -0.12, 0.412, 0.004, 0.004]], (up, t) => t > 0.86 ? nose : blend(belly, coat, (up + 1.1) * 1.4), 20, 24));
  for (const s of [-1, 1]) { n.push(ball(0.008, 0.01, 0.005, s * 0.018, -0.113, 0.408, '#2a1a16', 8, 5), ball(0.011, 0.013, 0.014, s * 0.078, 0.03, 0.17, '#120c0a', 10, 7), surface(8, 8, (u, t) => { const a = (u - 0.5) * 2, w = 0.052 * (1 - t * 0.85); return [s * (0.07 + t * 0.05 + a * w * 0.5), 0.1 + t * 0.09 - t * t * 0.05, 0.06 + t * 0.06 + a * w * 0.6, 1]; }, coat)); }
  const leg = merge([limb([[0, 0.05, 0, 0.04, 0.046], [0, -0.06, 0, 0.032, 0.036], [0, -0.14, 0, 0.023, 0.026], [0, -0.21, 0.004, 0.022, 0.025]], () => coat, 10, 12), limb([[0, -0.2, 0.004, 0.023, 0.027], [0, -0.265, 0.014, 0.027, 0.033], [0, -0.267, 0.014, 0.002, 0.002]], () => '#191310', 10, 4)]);
  return { body: b, neck: n, pivot: [0, 0.55, 0.38], legs: [[-0.095, 0.267, 0.25, 0], [0.095, 0.267, 0.25, 0], [-0.1, 0.267, -0.36, 1], [0.1, 0.267, -0.36, 1]], thigh: [leg, leg], shin: null };
}

// cattle and camels share one plan: a body, a neck that swings, and four jointed legs
function bigParts(k, kind) {
  const { coat, belly, dark, nose } = k, ox = kind === 'ox', tone = (up, t) => blend(belly, coat, (up + 0.8) * 1.5), b = [], n = [];
  if (ox) {
    b.push(limb([[0, 1.05, -0.86, 0.03, 0.04], [0, 1.03, -0.8, 0.17, 0.2], [0, 1.0, -0.6, 0.27, 0.31], [0, 0.96, -0.25, 0.32, 0.36], [0, 0.95, 0.15, 0.31, 0.36], [0, 1.0, 0.48, 0.25, 0.34], [0, 1.05, 0.68, 0.17, 0.25], [0, 1.08, 0.78, 0.03, 0.05]], tone, 28, 30));
    b.push(limb([[0, 1.26, -0.8, 0.035, 0.035], [0, 1.1, -0.9, 0.026, 0.026], [0, 0.75, -0.92, 0.018, 0.018], [0, 0.5, -0.91, 0.045, 0.04], [0, 0.36, -0.9, 0.005, 0.005]], (u, t) => t > 0.6 ? dark : coat, 10, 16));
    for (const s of [-1, 1]) { b.push(limb([[s * 0.16, 1.24, -0.6, 0.04, 0.06], [s * 0.18, 1.1, -0.6, 0.13, 0.2], [s * 0.18, 0.86, -0.6, 0.11, 0.16], [s * 0.16, 0.66, -0.6, 0.06, 0.08]], tone, 16, 14), limb([[s * 0.14, 1.22, 0.44, 0.04, 0.06], [s * 0.16, 1.06, 0.45, 0.11, 0.16], [s * 0.15, 0.84, 0.46, 0.09, 0.12], [s * 0.14, 0.66, 0.46, 0.055, 0.065]], tone, 16, 14)); }
    n.push(limb([[0, -0.06, -0.14, 0.13, 0.22], [0, 0.03, 0.02, 0.15, 0.23], [0, 0.1, 0.2, 0.12, 0.17], [0, 0.14, 0.34, 0.09, 0.12]], tone, 20, 16), limb([[0, -0.02, 0.12, 0.02, 0.1], [0, -0.16, 0.06, 0.02, 0.09], [0, -0.26, -0.06, 0.01, 0.03]], () => belly, 10, 8)); // neck and dewlap
    n.push(limb([[0, 0.25, 0.28, 0.03, 0.03], [0, 0.24, 0.32, 0.115, 0.12], [0, 0.18, 0.44, 0.11, 0.125], [0, 0.07, 0.58, 0.075, 0.09], [0, -0.02, 0.69, 0.075, 0.07], [0, -0.05, 0.74, 0.03, 0.03]], (up, t) => t > 0.82 ? nose : coat, 22, 24));
    for (const s of [-1, 1]) { n.push(ball(0.02, 0.022, 0.026, s * 0.108, 0.2, 0.43, '#120c09', 12, 8), ball(0.014, 0.014, 0.02, s * 0.045, -0.02, 0.735, '#1a1210', 8, 6), limb([[s * 0.07, 0.31, 0.32, 0.035, 0.035], [s * 0.19, 0.36, 0.33, 0.03, 0.03], [s * 0.28, 0.46, 0.38, 0.022, 0.022], [s * 0.29, 0.6, 0.42, 0.004, 0.004]], (u, t) => t > 0.7 ? '#4a3c30' : '#d8c9a8', 10, 18), limb([[s * 0.1, 0.24, 0.3, 0.02, 0.03], [s * 0.2, 0.22, 0.27, 0.018, 0.055], [s * 0.3, 0.17, 0.25, 0.004, 0.008]], () => coat, 10, 10)); }
  } else {
    b.push(limb([[0, 1.42, -0.86, 0.03, 0.03], [0, 1.4, -0.8, 0.15, 0.17], [0, 1.4, -0.55, 0.23, 0.27], [0, 1.38, -0.1, 0.27, 0.33], [0, 1.38, 0.35, 0.25, 0.33], [0, 1.44, 0.65, 0.18, 0.25], [0, 1.48, 0.8, 0.03, 0.05]], tone, 28, 28), limb([[0, 1.58, -0.52, 0.06, 0.05], [0, 1.72, -0.3, 0.17, 0.2], [0, 1.82, -0.05, 0.17, 0.26], [0, 1.74, 0.2, 0.15, 0.18], [0, 1.6, 0.42, 0.06, 0.05]], (u, t) => blend(coat, dark, u > 0.5 ? 0.35 : 0), 22, 20, (a, t) => 1 + 0.03 * Math.sin(a * 9 + t * 30)));
    b.push(limb([[0, 1.5, -0.84, 0.03, 0.03], [0, 1.3, -0.92, 0.02, 0.02], [0, 1.0, -0.92, 0.03, 0.025], [0, 0.88, -0.9, 0.004, 0.004]], (u, t) => t > 0.6 ? dark : coat, 8, 12)); for (const s of [-1, 1]) for (const z of [-0.56, 0.5]) b.push(limb([[s * 0.15, 1.56, z, 0.04, 0.06], [s * 0.17, 1.4, z, 0.11, 0.17], [s * 0.16, 1.16, z, 0.085, 0.11], [s * 0.15, 0.98, z, 0.055, 0.06]], tone, 16, 14));
    b.push(surface(30, 8, (u, t) => { const a = (u - 0.5) * 3.4, z = mix(-0.42, 0.36, t), h = 0.3 * Math.exp(-((z + 0.05) ** 2) * 7); return [Math.sin(a) * 0.31, 1.42 + Math.cos(a) * (0.34 + h) * (Math.abs(a) > PI_2 ? 0.5 : 1), z, Math.abs(((t * 7) % 1) - 0.5) < 0.16 ? 0.6 : 1]; }, '#a8442f')); for (const s of [-1, 1]) b.push(ball(0.16, 0.26, 0.3, s * 0.42, 1.3, -0.05, '#7d5a3a', 16, 10)); // saddle cloth and packs
    n.push(limb([[0, 0.02, -0.14, 0.12, 0.17], [0, -0.06, 0.06, 0.125, 0.18], [0, -0.08, 0.28, 0.1, 0.13], [0, 0.06, 0.5, 0.085, 0.1], [0, 0.34, 0.64, 0.075, 0.085], [0, 0.6, 0.68, 0.068, 0.075], [0, 0.7, 0.7, 0.03, 0.04]], (u, t) => blend(coat, dark, u < -0.4 ? 0.25 : 0), 20, 30), limb([[0, 0.76, 0.6, 0.02, 0.02], [0, 0.76, 0.64, 0.075, 0.08], [0, 0.74, 0.76, 0.078, 0.085], [0, 0.68, 0.92, 0.056, 0.06], [0, 0.64, 1.04, 0.055, 0.058], [0, 0.61, 1.09, 0.02, 0.025]], (u, t) => blend(coat, nose, t * 1.4 - 0.5), 20, 22));
    for (const s of [-1, 1]) n.push(ball(0.018, 0.022, 0.026, s * 0.072, 0.765, 0.79, '#120c09', 12, 8), ball(0.03, 0.014, 0.04, s * 0.062, 0.79, 0.785, coat, 10, 6), ball(0.008, 0.006, 0.02, s * 0.025, 0.665, 1.075, '#3a2a1e', 8, 5), ball(0.02, 0.05, 0.028, s * 0.07, 0.85, 0.66, coat, 10, 8));
  }
  const H = ox ? 0.68 : 1.0, K = H * 0.5, w = ox ? 1.35 : 1.25, hoof = ox ? '#2a201a' : '#8a6a48', col = (u, t) => blend(coat, belly, t * 0.5);
  const thigh = limb([[0, 0.08, 0, 0.055 * w, 0.065 * w], [0, -K * 0.3, 0, 0.048 * w, 0.056 * w], [0, -K * 0.8, 0, 0.034 * w, 0.04 * w], [0, -K, 0, 0.04 * w, 0.045 * w], [0, -K - 0.05, 0, 0.03 * w, 0.034 * w]], col, 14, 14), shin = merge([limb([[0, 0.03, 0, 0.036 * w, 0.04 * w], [0, -K * 0.35, 0, 0.024 * w, 0.029 * w], [0, -K * 0.75, 0, 0.026 * w, 0.03 * w], [0, -K + 0.06, 0.01, 0.03 * w, 0.036 * w]], col, 14, 14), limb([[0, -K + 0.07, 0.01, 0.034 * w, 0.042 * w], [0, -K + 0.02, 0.03, (ox ? 0.046 : 0.075) * w, (ox ? 0.055 : 0.085) * w], [0, -K, 0.03, (ox ? 0.046 : 0.078) * w, (ox ? 0.055 : 0.088) * w], [0, -K - 0.002, 0.03, 0.002, 0.002]], () => hoof, 14, 8)]);
  const zf = ox ? 0.46 : 0.5, zb = ox ? -0.6 : -0.56, x = ox ? 0.15 : 0.15;
  return { body: b, neck: n, pivot: ox ? [0, 1.1, 0.7] : [0, 1.5, 0.66], legs: [[-x, H, zf, 0], [x, H, zf, 0], [-x, H, zb, 1], [x, H, zb, 1]], thigh: [thigh, thigh], shin: [shin, shin], knee: [-K, 0, 0] };
}
const PI_2 = Math.PI / 2;

// cache: shapes are made once per town and shared by the whole flock
export const COATS = { grey: {}, brown: { coat: '#6b4a34', belly: '#c9b096', dark: '#2b1d15', nose: '#dccbb5' }, cream: { coat: '#cdbd9f', belly: '#ece2cf', dark: '#8a7454', nose: '#f2eadb' } };
function collar(S) { // on the neck: a garland of leaves and flowers, or a strap with little bells
  const p = [], at = (a, r = 1) => { const x = Math.sin(a) * 0.104 * r, k = Math.cos(a) * 0.158 * r; return [x, 0.1 + k * 0.8, 0.075 - k * 0.56]; };
  if (S.garland) for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, [x, y, z] = at(a, 1.04 + (i % 3) * 0.03); p.push(ball(0.013, 0.03, 0.02, x, y, z + (i % 2 ? 0.014 : -0.014), ['#5f7a3a', '#7c9450', '#4d6a34'][i % 3], 7, 5)); if (i % 3 === 0) { const [X, Y, Z] = at(a, 1.16); p.push(ball(0.018, 0.018, 0.018, X, Y, Z, ['#c8402f', '#f0e2c4', '#d98a3a'][(i / 3) % 3], 8, 6), ball(0.007, 0.007, 0.007, ...at(a, 1.27), '#e8c04a', 6, 4)); } }
  if (S.bells) { p.push(surface(40, 4, (u, t) => { const [x, y, z] = at(u * TAU, 1.03), b = (t - 0.5) * 0.034; return [x, y + b * 0.56, z + b * 0.8, 1]; }, (u, t) => Math.round(u * 40) % 4 ? '#7a3226' : '#d9a93a', true)); for (let i = -4; i <= 4; i++) { const [x, y, z] = at(Math.PI + i * 0.27, 1.13); p.push(ball(0.016, 0.018, 0.016, x, y - 0.006, z, '#d9a93a', 10, 8), ball(0.006, 0.006, 0.006, x, y - 0.025, z, '#8a6420', 6, 4)); } }
  return p;
}
// style: the rider's own colt ({ coat, cloth, garland, bells, tassels }); give it a cache of its own
export function buildAnimal(kind, mat, cache, style) {
  const k = style ? { ...KINDS[kind], ...COATS[style.coat] } : KINDS[kind], big = kind === 'donkey' || kind === 'colt' || kind === 'horse'; let p = cache[kind];
  if (!p) {
    p = cache[kind] = kind === 'ox' || kind === 'camel' ? bigParts(k, kind) : big ? donkeyParts(k, kind) : kind === 'pig' ? pigParts(k) : flockParts(k, kind);
    if (k.horse) p.neck.push(...bridle().slice(0, 2)); else if (big) { p.body.push(...load(kind, style)); if (style) p.neck.push(...collar(style)); p.neck.push(...bridle().slice(0, kind === 'colt' ? 99 : 2)); }
    p.body = merge(p.body); p.neck = merge(p.neck);
  }
  const g = new THREE.Group(), mesh = geo => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const body = mesh(p.body), head = mesh(p.neck); head.position.set(...p.pivot); g.add(body, head);
  const legs = p.legs.map(([x, y, z, back]) => { const up = mesh(p.thigh[back]); up.position.set(x, y, z); let lo = null; if (p.shin) { lo = mesh(p.shin[back]); lo.position.set(0, p.knee[0], p.knee[1 + back]); up.add(lo); } g.add(up); return { up, lo, back }; });
  if (k.scale) g.scale.setScalar(k.scale);
  g.userData = { animal: true, kind, body, head, legs, graze: 0, py: p.pivot[1] };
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
  u.graze += ((feeding ? 1 : 0) - u.graze) * 0.04; const big = u.py > 0.9;
  u.head.position.y = u.py + bob - u.graze * 0.04; u.head.rotation.x = u.graze * (big ? 1.25 : 1.15) + (amp ? Math.sin(ph * 2) * 0.05 - (trot ? -0.12 : 0) : 0) + Math.sin(ph * 0.7) * 0.02; u.head.rotation.y = amp ? 0 : Math.sin(ph * 0.23) * 0.22 * (1 - u.graze);
}
