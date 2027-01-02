// The people in the towns: original figures built from simple math, no downloaded models.
// Each person has a light body for a distance and a detailed one, made only when you come near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const C = c => new THREE.Color(c);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const bump = (x, y, sx, sy) => Math.exp(-(x * x) / (sx * sx) - (y * y) / (sy * sy));
const shade = (hex, k) => '#' + C(hex).multiplyScalar(k).getHexString();

// color: a hex color, or a function (x, y, z) => brightness added to it
function paint(geo, color, light) {
  geo = geo.index ? geo.toNonIndexed() : geo; if (geo.attributes.uv) geo.deleteAttribute('uv');
  const p = geo.attributes.position, a = new Float32Array(p.count * 3), c = C(color);
  for (let i = 0; i < p.count; i++) { const k = light ? light(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
// a smooth surface from a function (u, v in 0..1) => [x, y, z, brightness]
export function surface(nu, nv, fn, color, closed) {
  const each = typeof color === 'function', pos = new Float32Array((nu + 1) * (nv + 1) * 3), col = new Float32Array(pos.length), idx = []; let c = each ? null : C(color); // color can also be a function (u, v) => hex
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = (j * (nu + 1) + i) * 3, q = fn(closed && i === nu ? 0 : i / nu, j / nv), b = q[3] ?? 1; if (each) c = C(color(i / nu, j / nv));
    pos[k] = q[0]; pos[k + 1] = q[1]; pos[k + 2] = q[2]; col[k] = c.r * b; col[k + 1] = c.g * b; col[k + 2] = c.b * b;
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; idx.push(a, a + nu + 1, a + 1, a + nu + 1, a + nu + 2, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  const out = g.toNonIndexed(); return out;
}
export const ball = (rx, ry, rz, x, y, z, color, w = 12, h = 8) => { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); g.translate(x, y, z); return paint(g, color); };
export const tube = (pts, r, color, seg = 10, rad = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad), color);

// ---------- head: centered on the skull, looking along +z ----------
function skull(v, f) { // v is a unit direction; returns the skin surface there, f holds the person's own proportions
  let { x, y, z } = v; const front = ss(0, 0.5, z);
  let px = x * 0.077 * f.wide, py = y * 0.118, pz = z * (z > 0 ? 0.09 : 0.1);
  if (y < 0) { const d = -y; px *= 1 - 0.34 * f.jaw * d * d; if (z < 0) pz *= 1 - 0.45 * d; else pz *= 1 + 0.04 * d; }
  pz -= front * 0.0085 * (bump(px - 0.031, py - 0.016, 0.016, 0.011) + bump(px + 0.031, py - 0.016, 0.016, 0.011)); // eye sockets
  pz += front * 0.005 * bump(px, py - 0.036, 0.045, 0.009);                                                        // brow
  pz += front * 0.005 * (bump(px - 0.04, py + 0.02, 0.018, 0.018) + bump(px + 0.04, py + 0.02, 0.018, 0.018));     // cheekbones
  pz += front * 0.006 * bump(px, py + 0.092, 0.02, 0.016);                                                         // chin
  return [px, py, pz];
}
function shell(f, color, offset, w = 40, h = 30, light) { // the skull surface pushed in or out: used for hair, beards and headcloths
  return surface(w, h, (u, t) => {
    const a = u * Math.PI * 2 + Math.PI, b = Math.max(0.0001, Math.min(0.9999, t)) * Math.PI, v = new THREE.Vector3(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b));
    const p = skull(v, f), o = offset(v, p, a); return [p[0] + v.x * o[0], p[1] + v.y * o[0] - (o[1] || 0), p[2] + v.z * o[0], light ? light(v, p, a) : 1];
  }, color, true);
}
function headParts(o, f, r) {
  const skin = o.skin, parts = [], put = g => parts.push(g), blush = shade(skin, 0.86);
  put(shell(f, skin, () => [0], 40, 32, (v, p) => 1 - 0.16 * ss(0.3, 1, v.z) * (bump(p[0] - 0.031, p[1] - 0.014, 0.017, 0.01) + bump(p[0] + 0.031, p[1] - 0.014, 0.017, 0.01))));
  // nose
  put(surface(8, 8, (u, t) => { const a = (u - 0.5) * Math.PI, w = mix(0.0055, 0.0135 * f.nose, t * t), out = mix(0.002, 0.021 * f.noseOut, Math.pow(t, 1.25)) * (t > 0.9 ? 0.72 : 1); return [Math.sin(a) * w, mix(0.02, -0.03, t), 0.0825 + 0.003 * t + Math.cos(a) * out, 1]; }, shade(skin, 1.02)));
  put(ball(0.0095 * f.nose, 0.0075, 0.009, 0, -0.027, 0.0985 + 0.004 * (f.noseOut - 1), shade(skin, 1.0), 10, 8));
  for (const s of [-1, 1]) {
    put(ball(0.0065 * f.nose, 0.006, 0.008, s * 0.0095 * f.nose, -0.029, 0.0905, shade(skin, 0.94), 8, 6));
    put(ball(0.0115, 0.0098, 0.0105, s * 0.031, 0.013, 0.0685, '#efe9df', 14, 10));                          // eye
    put(ball(0.0056, 0.0056, 0.0035, s * 0.0305, 0.0128, 0.0772, o.eyes || '#3b2415', 10, 8));
    put(ball(0.0027, 0.0027, 0.002, s * 0.0305, 0.0128, 0.0796, '#0d0806', 8, 6));
    put(surface(10, 5, (u, t) => { const a = (u - 0.5) * 2.7, b = mix(-0.15, 1.15, t); return [s * 0.031 + Math.sin(a) * Math.cos(b) * 0.0128, 0.0155 + Math.sin(b) * 0.0105, 0.0683 + Math.cos(a) * Math.cos(b) * 0.0122, 1]; }, blush)); // upper lid
    put(surface(10, 3, (u, t) => { const a = (u - 0.5) * 2.5, b = mix(-0.95, -0.42, t); return [s * 0.031 + Math.sin(a) * Math.cos(b) * 0.0126, 0.013 + Math.sin(b) * 0.0105, 0.0682 + Math.cos(a) * Math.cos(b) * 0.0118, 1]; }, blush)); // lower lid
    put(tube([[s * 0.0135, 0.0315, 0.0845], [s * 0.031, 0.0375, 0.0805], [s * 0.05, 0.0305, 0.066]], o.female ? 0.0021 : 0.0034, o.hair, 8, 5));
    put(ball(0.008, 0.022, 0.013, s * 0.0765 * f.wide, 0.002, -0.006, shade(skin, 0.95), 8, 8));              // ear
  }
  const lip = '#' + C(skin).lerp(C('#8e3f35'), o.female ? 0.55 : 0.38).getHexString();
  put(tube([[-0.021, -0.0535, 0.0745], [-0.007, -0.0505, 0.0865], [0, -0.052, 0.087], [0.007, -0.0505, 0.0865], [0.021, -0.0535, 0.0745]], 0.0034, lip, 12, 6));
  put(tube([[-0.019, -0.0555, 0.0745], [0, -0.0592, 0.086], [0.019, -0.0555, 0.0745]], 0.0042, lip, 10, 6));
  if (o.fine) for (const s of [-1, 1]) { // lashes and a glint in the eye
    put(tube([[s * 0.0195, 0.0135, 0.0802], [s * 0.031, 0.0208, 0.0812], [s * 0.0425, 0.0138, 0.0752]], 0.0011, '#17100c', 10, 4)); put(ball(0.0011, 0.0011, 0.0008, s * 0.0305 - 0.0015, 0.0148, 0.0817, '#ffffff', 6, 4));
  }
  const hc = o.head, grain = (v, p, a) => 0.78 + 0.34 * Math.abs(Math.sin(a * 23 + p[1] * 60) * Math.sin(a * 9 + 1.3));
  if (o.beard) {
    const len = o.beardLength ?? 0.03;
    put(shell(f, o.hair, (v, p) => {
      const side = ss(0.028, 0.06, Math.abs(p[0])), top = mix(-0.034, 0.012, side);                          // up the cheeks to the ears
      let m = ss(top + 0.012, top - 0.012, p[1]) * ss(-0.35, 0.05, v.z);
      m *= 1 - bump(p[0], p[1] + 0.055, 0.021, 0.0085) * 1.15;                                                // leave the mouth clear
      return [mix(-0.012, 0.0095, Math.max(0, m)), Math.max(0, m) * len * ss(-0.05, -0.11, p[1])];
    }, 64, 48, grain));
  }
  // hair
  if (hc !== 'helmet' && hc !== 'veil') {
    const long = o.female || o.hairLong ? 1 : 0;
    put(shell(f, o.hair, (v, p) => {
      const line = mix(mix(0.072, 0.02, ss(0.035, 0.07, Math.abs(p[0]))), mix(-0.055, -0.1, long), ss(0.25, -0.35, v.z));
      const m = ss(line - 0.006, line + 0.014, p[1]); return [mix(-0.012, 0.014, m)];
    }, 52, 36, grain));
  }
  // headcloths; colors get folds from the brightness
  const col = o.headColor;
  const fold = a => 0.84 + 0.2 * (0.5 + 0.5 * Math.sin(a * 11 + 0.7) * Math.cos(a * 5));
  const cover = (edge, puff) => put(shell(f, col, (v, p) => { const m = ss(-0.01, 0.01, p[1] - mix(edge, -0.12, ss(0.45, 0.05, v.z))); return [mix(-0.014, puff, m)]; }, 48, 30, (v, p, a) => fold(a)));
  // cloth hanging from the head to the shoulders, open at the face
  const drape = (bottom, flare, open, nv) => put(surface(44, nv, (u, t) => {
    const a = mix(-Math.PI + open, Math.PI - open, u), back = Math.cos(a), y = mix(0.05, bottom, t), wave = Math.sin(a * 9) * 0.011 * t + Math.sin(a * 17 + 1) * 0.004 * t;
    const rx = mix(0.094, flare, ss(0, 0.9, t)) + wave, rz = mix(0.112, flare * 0.78, ss(0, 0.9, t)) + wave;
    return [Math.sin(a) * rx, y, -back * rz - 0.004, 0.86 + 12 * wave];
  }, col));
  if (hc === 'scarf') { cover(0.05, 0.02); drape(-0.24, 0.16, 0.95, 10); for (let k = 0; k < 2; k++) { const g = new THREE.TorusGeometry(0.098, 0.0085, 6, 30); g.scale(1, 1.17, 1.1); g.rotateX(Math.PI / 2 - 0.12); g.translate(0, 0.062 + k * 0.014, -0.004); put(paint(g, shade(col, 0.72))); } }
  else if (hc === 'veil') { cover(0.07, 0.02); drape(-0.44, 0.235, 0.82, 16); put(shell(f, o.hair, (v, p) => [mix(-0.012, 0.008, ss(0.056, 0.066, p[1]))], 40, 26)); }
  else if (hc === 'turban') { cover(0.06, 0.022); for (let k = 0; k < 4; k++) { const g = new THREE.TorusGeometry(0.092 - k * 0.011, 0.019, 8, 34); g.scale(1, 1.15, 1.05); g.rotateX(Math.PI / 2 + (k % 2 ? 0.16 : -0.14)); g.rotateY(k); g.translate(0, 0.062 + k * 0.016, -0.006); put(paint(g, col, (x, y, z) => 0.82 + 0.2 * Math.abs(Math.sin(Math.atan2(z, x) * 7 + k * 2)))); } }
  else if (hc === 'cap') cover(0.072, 0.019);
  else if (hc === 'helmet') {
    put(shell(f, o.metal || '#9a9a92', (v, p) => [mix(-0.014, 0.026, ss(0.045, 0.055, p[1] + ss(0.1, -0.4, v.z) * 0.09))], 44, 30));
    const br = new THREE.TorusGeometry(0.108, 0.006, 6, 30); br.scale(1, 1.15, 1); br.rotateX(Math.PI / 2 - 0.1); br.translate(0, 0.05, -0.004); put(paint(br, o.metal ? shade(o.metal, 0.8) : '#85857d'));
    for (const s of [-1, 1]) put(ball(0.006, 0.042, 0.03, s * 0.08, -0.03, 0.026, o.metal ? shade(o.metal, 0.92) : '#8f8f87', 8, 8));         // cheek pieces
    if (o.crest) put(surface(12, 3, (u, t) => { const a = mix(-0.9, 0.9, u) * 1.15; return [0, 0.0 + Math.cos(a) * (0.14 + t * 0.055), Math.sin(a) * (0.13 + t * 0.055), 1]; }, '#a8352a'));
  } else if (hc === 'feather') { // the tall feathered or reed headdress Egyptian carvings give the Philistines
    put(shell(f, '#5a3a26', (v, p) => [mix(-0.014, 0.02, ss(0.035, 0.045, p[1]))], 40, 26)); for (const [h, c] of [[0.045, '#b5823f'], [0.066, '#8e3b2e'], [0.086, '#b5823f']]) { const b = new THREE.TorusGeometry(0.101, 0.011, 6, 30); b.scale(1, 1.16, 1); b.rotateX(Math.PI / 2); b.translate(0, h, -0.006); put(paint(b, c)); }
    const R = 34; for (let i = 0; i < R; i++) { const q = i / R * Math.PI * 2; put(surface(2, 4, (u, t) => { const a = q + (u - 0.5) * 0.19, r = 0.1 + t * t * 0.05; return [Math.sin(a) * r, 0.08 + t * 0.2 - Math.abs(u - 0.5) * 0.03 * t, Math.cos(a) * r * 1.14 - 0.006, i % 2 ? 1 : 0.78]; }, '#e6d9ba')); }
  } else if (hc === 'wig') put(shell(f, '#17120f', (v, p) => { const open = ss(0.3, 0.62, v.z) * ss(0.058, 0.045, p[1]); return [mix(0.024, -0.014, open), (1 - open) * 0.05 * ss(-0.02, -0.09, p[1])]; }, 60, 36, (v, p, a) => 0.7 + 0.5 * Math.abs(Math.sin(a * 22))));
  return parts;
}

// ---------- body, standing with feet at y = 0 ----------
// half widths of the clothed body at each height: [y, side to side, front to back, how deep the folds are]
const SHAPE = {
  m: [[1.535, 0.062, 0.06, 0], [1.505, 0.11, 0.075, 0], [1.478, 0.19, 0.088, 0], [1.44, 0.222, 0.104, 0.05], [1.4, 0.226, 0.118, 0.1], [1.3, 0.208, 0.136, 0.25], [1.1, 0.172, 0.126, 0.35], [1.04, 0.166, 0.122, 0.2], [0.95, 0.19, 0.145, 0.5], [0.7, 0.215, 0.168, 0.8], [0.45, 0.232, 0.186, 1], [0.12, 0.255, 0.205, 1]],
  f: [[1.535, 0.056, 0.055, 0], [1.505, 0.1, 0.07, 0], [1.478, 0.168, 0.082, 0], [1.44, 0.196, 0.1, 0.05], [1.4, 0.2, 0.114, 0.1], [1.3, 0.186, 0.146, 0.25], [1.1, 0.152, 0.12, 0.35], [1.04, 0.152, 0.118, 0.2], [0.95, 0.192, 0.15, 0.5], [0.7, 0.225, 0.178, 0.8], [0.45, 0.25, 0.2, 1], [0.06, 0.29, 0.235, 1]],
};
function bodyAt(shape, a, y, out = 0, seed = 0, k = 1) { // a: angle, 0 = front
  let i = 0; while (i < shape.length - 2 && y < shape[i + 1][0]) i++;
  const p = shape[i], q = shape[i + 1], t = Math.min(1, Math.max(0, (p[0] - y) / (p[0] - q[0]))), rx = mix(p[1], q[1], t), rz = mix(p[2], q[2], t), d = mix(p[3], q[3], t) * k;
  const w = Math.sin(a * 8 + seed + Math.sin(a * 3 + seed) * 1.3) * 0.6 + Math.sin(a * 15 + seed * 2.1) * 0.4, f = w * 0.017 * d;
  return [Math.sin(a) * (rx + f + out), y, Math.cos(a) * (rz + f + out), 0.92 + w * 0.13 * d];
}
function robe(parts, o, seed, seg, rows) {
  const sh = SHAPE[o.female ? 'f' : 'm'], hem = o.hem, girth = o.girth;
  const bare = o.pose === 'cross';
  const S = (a, y, out, k) => { if (bare && k === undefined) k = 0.12; const p = bodyAt(sh, a, y, out, seed, k); p[0] *= girth; p[2] *= girth; return p; };
  const ys = []; for (let j = 0; j <= rows; j++) { const t = j / rows; ys.push(t < 0.3 ? mix(1.535, 1.38, t / 0.3) : mix(1.38, bare ? 0.86 : hem, (t - 0.3) / 0.7)); }
  parts.push(surface(seg, rows, (u, t) => { const y = ys[Math.round(t * rows)]; return S(u * Math.PI * 2, y, 0); }, bare ? o.skin : o.robe, true));
  return S;
}
function farBody(o, seed, f) {
  const parts = []; robe(parts, o, seed, 12, 9);
  if (o.cloak) { const S = (a, y) => { const p = bodyAt(SHAPE[o.female ? 'f' : 'm'], a, y, 0.022, seed, 0.5); return [p[0] * o.girth, p[1], p[2] * o.girth, 0.95]; }; parts.push(surface(12, 4, (u, t) => S(u * Math.PI * 2, mix(1.47, Math.max(o.hem + 0.14, 0.45), t)), o.cloak, true)); }
  const top = o.head === 'bare' || o.head === 'wig' ? o.hair : o.head === 'helmet' ? '#8e8e86' : o.headColor;
  parts.push(ball(0.08, 0.118, 0.092, 0, 1.655, 0.008, o.skin, 10, 8));
  const cap = new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * (o.head === 'veil' || o.head === 'scarf' ? 0.62 : 0.5)); cap.scale(0.95, 1.28, 1.08); cap.rotateX(-0.35); cap.translate(0, 1.668, -0.012); parts.push(paint(cap, top));
  if (o.beard) parts.push(ball(0.062, 0.06, 0.055, 0, 1.578, 0.05, o.hair, 8, 6));
  for (const s of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.05, 0.04, 0.58, 6), out = o.pose === 'cross'; arm.rotateZ(s * (out ? 1.78 : 0.13)); arm.translate(s * (out ? 0.48 : 0.245 * o.girth), out ? 1.5 : 1.17, 0.02); parts.push(paint(arm, out ? o.skin : o.cloak || o.robe));
    if (o.sit) { const th = new THREE.CylinderGeometry(0.08, 0.05, 0.55, 6); th.rotateX(Math.PI / 2); th.translate(s * 0.1, 0.86, 0.24); parts.push(paint(th, o.robe)); }
    else if (o.hem > 0.15) { const leg = new THREE.CylinderGeometry(0.045, 0.036, o.hem + 0.05, 6); leg.translate(s * 0.085, o.hem / 2, 0); parts.push(paint(leg, o.skin)); }
  }
  return mergeGeometries(parts.map(tidy));
}
const tidy = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
const merge = parts => mergeGeometries(parts.map(tidy));

function nearBody(o, seed) {
  const cloth = []; const S = robe(cloth, o, seed, o.fine ? 88 : 56, o.fine ? 40 : 26), skin = [];
  const neck = new THREE.CylinderGeometry(0.046, 0.056, 0.13, 12); neck.translate(0, 1.53, 0); cloth.push(paint(neck, shade(o.skin, 0.9)));
  if (o.head === 'helmet') cloth.push(surface(48, 16, (u, t) => { const a = u * Math.PI * 2, y = mix(1.5, 0.8, t), p = S(a, y, 0.014, 0.4); p[3] = 0.8 + 0.3 * ((Math.round(u * 48) + Math.round(t * 16)) % 2); return p; }, '#8b8b86', true));
  if (o.pose === 'cross') { // only a cloth round the waist
    cloth.push(surface(48, 8, (u, t) => S(u * Math.PI * 2, mix(1.0, 0.64, t), 0.006 + 0.01 * t, 1.6), '#d9cdb4', true));
    for (const s of [-1, 1]) cloth.push(surface(12, 6, (u, t) => { const a = u * Math.PI * 2, r = mix(0.082, 0.052, t); return [s * 0.085 + Math.sin(a) * r, mix(0.88, 0.47, t), Math.cos(a) * r, 1]; }, o.skin, true));
    return merge(cloth);
  }
  // belt: a wound sash with a hanging end
  cloth.push(surface(48, 4, (u, t) => { const p = S(u * Math.PI * 2, mix(1.095, 1.035, t), (o.head === 'helmet' ? 0.02 : 0.007) + 0.008 * Math.sin(t * Math.PI), 0.3); p[3] = 0.85 + 0.25 * Math.abs(Math.sin(t * 9 + Math.sin(u * 12))); return p; }, o.belt, true));
  if (!o.cloak) cloth.push(surface(3, 6, (u, t) => { const p = S(0.42 + u * 0.16, mix(1.05, 0.8, t), 0.016); return p; }, o.belt));
  // the two woven stripes (clavi) that run over each shoulder to the hem
  if (o.stripes) for (const s of [-1, 1]) for (const back of [0, 1]) cloth.push(surface(2, 26, (u, t) => { const y = mix(1.462, o.hem + 0.004, t), a0 = s * mix(0.72, 0.38, ss(0, 0.25, t)) + (u - 0.5) * 0.1, p = S(back ? Math.PI - a0 : a0, y, 0.0045); return p; }, o.stripes));
  // mantle: wrapped under the right arm and over the left shoulder
  if (o.cloak) {
    const top = a => { const k = 0.5 + 0.5 * Math.cos(a - 1.75); return mix(1.0, 1.475, ss(0.12, 0.82, k)); }, bot = a => o.hem + (o.female ? 0.16 : 0.1) + 0.11 * (0.5 - 0.5 * Math.cos(a + 0.9));
    cloth.push(surface(o.fine ? 96 : 64, o.fine ? 42 : 20, (u, t) => {
      const a = u * Math.PI * 2, y = mix(top(a), bot(a), t), p = S(a, y, 0.024 + 0.01 * ss(0, 0.06, t) - 0.008 * ss(0.94, 1, t), 1.1);
      const diag = Math.sin((y * 16 - Math.sin(a - 0.3) * 4.2) + seed) * ss(0.02, 0.2, t) * ss(0.75, 0.3, t); p[0] += Math.sin(a) * diag * 0.006; p[2] += Math.cos(a) * diag * 0.006; p[3] += diag * 0.09; return p;
    }, o.weave || o.cloak, true));
    cloth.push(surface(40, 3, (u, t) => { const a = u * Math.PI * 2, p = S(a, top(a) + 0.014 - t * 0.04, 0.03 + 0.012 * Math.sin(t * Math.PI), 0.8); p[3] = 0.8 + 0.3 * t; return p; }, o.cloak, true)); // rolled edge
    if (o.tassels) for (const a of [0.55, -0.75, 2.5, -2.4]) { const p = S(a, bot(a), 0.03); for (let k = -1; k <= 1; k++) cloth.push(tube([[p[0], p[1] + 0.01, p[2]], [p[0] + k * 0.004, p[1] - 0.05, p[2]], [p[0] + k * 0.009, p[1] - o.tassels, p[2]]], 0.0028, k ? '#efe8d6' : '#3c5a86', 4, 4)); }
  }
  if (o.dress) o.dress(cloth, S, o, seed);
  if (o.pose === 'pray') cloth.push(surface(20, 10, (u, t) => { const a = (u - 0.5) * Math.PI * 1.1, b = (t - 0.5) * Math.PI, w = Math.sin(a * 9 + seed) * 0.006; return [Math.sin(a) * Math.cos(b) * (0.24 + w), 0.52 + Math.sin(b) * 0.13, -0.05 - Math.cos(a) * Math.cos(b) * (0.52 + w), 0.92 + w * 14]; }, o.cloak || o.robe));
  if (o.pose === 'ride') for (const s of [-1, 1]) cloth.push(surface(18, 10, (u, t) => { // robe over each thigh, astride
    const a = u * Math.PI * 2, r = mix(0.125, 0.082, t) + Math.sin(a * 5 + t * 4 + seed) * 0.005, x = mix(0.07, 0.3, Math.sin(t * 1.5)), y = mix(0.9, 0.7, t * t), z = mix(-0.02, 0.27, t); return [s * x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r, z + Math.cos(a) * r * -0.5 * s * s, 0.94 + Math.sin(a * 5 + seed) * 0.06]; }, o.robe, true));
  if (o.sit) cloth.push(surface(20, 10, (u, t) => { const a = (u - 0.5) * Math.PI * 1.15, b = (t - 0.5) * Math.PI, w = Math.sin(a * 9 + seed) * 0.006; return [Math.sin(a) * Math.cos(b) * (0.25 + w), 0.86 + Math.sin(b) * 0.1, 0.02 + Math.cos(a) * Math.cos(b) * (0.42 + w), 0.92 + w * 14]; }, o.robe));
  return merge(cloth);
}
// an arm hangs from the shoulder; the elbow is a second joint
function armParts(o, side) {
  const bare = o.pose === 'cross', sleeve = bare ? o.skin : side > 0 && o.cloak ? o.cloak : o.robe, long = o.female || o.longSleeves, U = 0.285, F = 0.235;
  const wide = bare ? 0.03 : o.female ? 0.05 : 0.058;
  const up = [surface(16, 8, (u, t) => { const a = u * Math.PI * 2, w = Math.sin(a * 4 + 1) * 0.005 * t, r = mix(0.052, wide + 0.012, t) + w; return [Math.sin(a) * r, mix(0.03, -U - 0.01, t), Math.cos(a) * r * 1.05, 0.9 + w * 20]; }, sleeve, true), ball(0.052, 0.034, 0.056, 0, 0.02, 0, sleeve, 14, 8)];
  const lo = [surface(12, 6, (u, t) => { const a = u * Math.PI * 2, r = mix(0.039, 0.0255, t) + 0.004 * Math.sin(t * 2.6); return [Math.sin(a) * r, mix(0.01, -F, t), Math.cos(a) * r, 1]; }, o.skin, true), ball(0.041, 0.041, 0.041, 0, 0, 0, o.skin, 10, 8)];
  if (long) lo.push(surface(16, 6, (u, t) => { const a = u * Math.PI * 2, w = Math.sin(a * 5) * 0.005 * t, r = mix(0.055, 0.062, t) + w; return [Math.sin(a) * r, mix(0.03, -F + 0.035, t), Math.cos(a) * r, 0.9 + w * 20]; }, sleeve, true));
  lo.push(ball(0.016, 0.044, 0.034, 0, -F - 0.035, 0.002, o.skin, 12, 8));                                   // palm
  for (let k = 0; k < 4; k++) lo.push(tube([[0, -F - 0.066, 0.025 - k * 0.016], [side * -0.004, -F - 0.095 + Math.abs(k - 1.4) * 0.004, 0.027 - k * 0.0165], [side * -0.014, -F - 0.118 + Math.abs(k - 1.4) * 0.006, 0.027 - k * 0.016]], 0.0076, o.skin, 5, 6));
  lo.push(tube([[0, -F - 0.02, 0.03], [side * -0.006, -F - 0.045, 0.045], [side * -0.012, -F - 0.068, 0.046]], 0.0088, o.skin, 5, 6));
  return [merge(up), merge(lo), U];
}
function legGeo(o) { // hangs from the hip at 0.5, with a sandal
  const p = [], s = o.boots ? '#4a3323' : o.skin;
  p.push(surface(12, 9, (u, t) => { const a = u * Math.PI * 2, calf = Math.exp(-((t - 0.34) ** 2) / 0.05), r = mix(0.05, 0.031, t) + calf * 0.011; return [Math.sin(a) * r, mix(0, -0.43, t), Math.cos(a) * r - calf * 0.008, 1]; }, s, true));
  if (!o.barefoot) { const sole = new THREE.SphereGeometry(1, 14, 6); sole.scale(0.045, 0.012, 0.128); sole.translate(0, -0.488, 0.05); p.push(paint(sole, '#4d3422')); for (const z of [0.03, 0.095]) p.push(tube([[-0.041, -0.48, z], [0, -0.441 - (z - 0.03) * 0.25, z + 0.012], [0.041, -0.48, z]], 0.006, '#4d3422', 8, 5)); p.push(tube([[-0.036, -0.43, 0.01], [0, -0.43, 0.04], [0.036, -0.43, 0.01], [0, -0.43, -0.036], [-0.036, -0.43, 0.01]], 0.005, '#4d3422', 14, 5)); }
  p.push(ball(0.036, 0.03, 0.105, 0, -0.462, 0.05, s, 12, 8)); p.push(ball(0.032, 0.034, 0.036, 0, -0.452, -0.022, s, 10, 8));
  return merge(p);
}

// ---------- a person ----------
// o: robe, cloak, belt, skin, hair, beard, head (scarf, veil, turban, cap, helmet, wig, bare), headColor, female, carry, scale, sit...
// r: a random-number function that belongs to this person, so the town's own layout never changes
export function buildPerson(o, r, clothMat, skinMat, prop) {
  o = { ...o }; const g = new THREE.Group(), seed = r() * 20, old = r() < 0.18, f = { wide: 0.95 + r() * 0.1, jaw: 0.75 + r() * 0.45, nose: 0.88 + r() * 0.28, noseOut: 0.85 + r() * 0.35 };
  o.robe ||= '#d9ccb2'; o.skin ||= '#a9774f'; o.belt ||= '#5a3d26'; o.head ||= 'scarf';
  const pickHair = ['#1d140e', '#241910', '#2c1e14', '#3a281a'][Math.floor(r() * 4)];
  o.hair = o.hairColor || (old && !o.young ? '#8d867c' : pickHair);
  o.headColor ||= o.head === 'veil' ? '#cbbfa8' : o.head === 'cap' ? '#6b4a2f' : '#e6dcc6';
  const child = (o.scale || 1) < 0.9; if (child) { o.beard = false; o.young = true; }
  if (o.pose === 'slump') o.sit = true;
  if (o.sit || o.pose === 'ride') o.hem = 0.8; if (o.pose === 'pray') o.hem = 0.45; if (o.pose === 'cross') { o.hem = 0.6; o.cloak = null; o.barefoot = true; o.girth = 0.96; }
  o.hem ??= o.female ? 0.07 : o.long ? 0.1 : mix(0.3, 0.42, r());
  o.girth = o.girth || 0.95 + r() * 0.12; o.beardLength ??= old ? 0.055 : 0.012 + r() * 0.03;
  const far = new THREE.Mesh(farBody(o, seed, f), clothMat), down = o.sit ? -0.36 : o.pose === 'pray' ? -0.44 : 0, lie = m => { if (o.pose === 'lie') { m.rotation.x = -Math.PI / 2; m.position.y = 0.17; } }; far.position.y = down; lie(far); g.add(far);
  const u = g.userData = { far, near: null, carry: o.carry };
  u.detail = () => { // build the detailed body the first time someone comes close
    if (u.near) return; const n = u.near = new THREE.Group(), top = new THREE.Group(); top.position.y = down; n.add(top); lie(n); g.add(n); u.sit = !!o.sit; u.pose = o.pose;
    const body = u.body = new THREE.Mesh(nearBody(o, seed), clothMat); top.add(body);
    const head = u.head = new THREE.Mesh(merge(headParts(o, f, r)), skinMat); head.position.set(0, 1.655, 0.012); if (child) head.scale.setScalar(1.22); top.add(head);
    for (const s of [-1, 1]) {
      const [up, lo, U] = armParts(o, s), a = new THREE.Mesh(up, clothMat), e = new THREE.Mesh(lo, skinMat);
      a.position.set(s * (o.female ? 0.168 : 0.193) * o.girth, 1.412, 0); a.rotation.z = s * 0.1; e.position.y = -U; a.add(e); top.add(a);
      const L = new THREE.Mesh(legGeo(o), skinMat); L.position.set(s * 0.085, 0.5, 0); n.add(L);
      if (s < 0) { u.aL = a; u.eL = e; u.lL = L; } else { u.aR = a; u.eR = e; u.lR = L; }
    }
    if (o.pose === 'ride') for (const [L, s] of [[u.lL, -1], [u.lR, 1]]) { L.position.set(s * 0.31, 0.7, 0.28); L.rotation.set(0.2, 0, s * 0.04); }
    if (o.pose === 'pray') for (const L of [u.lL, u.lR]) { L.position.y = 0.06; L.rotation.x = 1.5; }
    if (o.carry) prop(n, u);
    n.traverse(m => { if (m.isMesh) m.castShadow = true; }); far.visible = false;
  };
  u.lod = close => { if (close) u.detail(); if (u.near) { u.near.visible = close; far.visible = !close; } };
  far.castShadow = true; g.scale.setScalar(o.scale || (0.96 + r() * 0.07)); return g;
}

// moves the joints. ph: a running clock for this person, act: what they're doing
export function movePerson(u, ph, act) {
  if (!u.near || !u.near.visible) return;
  const s = Math.sin(ph), free = { R: u.carry !== 'jar', L: u.carry !== 'basket' };
  const arm = (k, x, e, z) => { if (!free[k]) return; u['a' + k].rotation.x = x; u['a' + k].rotation.z = (k === 'R' ? 1 : -1) * (z ?? 0.1); u['e' + k].rotation.x = e; };
  const legs = (a, b) => { if (u.pose === 'pray') return; if (u.sit) a = b = -1.45; u.lL.rotation.x = a; u.lR.rotation.x = b; };
  if (u.pose === 'lie') { // asleep on his back, one arm across the chest, breathing slowly
    const b = Math.sin(ph * 0.5); u.lL.rotation.x = -0.12; u.lR.rotation.x = -0.3; u.aR.rotation.set(-0.3, -1.2, 0.1); u.eR.rotation.set(-1.45, 0, 0); u.aL.rotation.set(-0.05, 0.5, -0.14); u.eL.rotation.set(-0.3, 0, 0); u.head.rotation.y = 0.65; u.head.rotation.x = 0.12; u.near.scale.z = 1 + b * 0.012; return;
  }
  if (u.pose === 'ride') { const b = Math.sin(ph * 2) * 0.02; arm('R', -0.5 + b, -0.75, 0.1); arm('L', -0.5 - b, -0.75, 0.1); u.head.rotation.x = 0.04; u.head.rotation.y = Math.sin(ph * 0.35) * 0.2; return; }
  if (u.pose === 'cross') {
    const b = Math.sin(ph * 0.6); for (const k of ['R', 'L']) { const d = k === 'R' ? 1 : -1; u['a' + k].rotation.set(0.08, 0, d * 2.04); u['e' + k].rotation.set(-0.04, 0, d * 0.05); }
    u.lL.rotation.x = u.lR.rotation.x = 0.1; u.head.rotation.x = 0.38 + b * 0.03; u.head.rotation.z = 0.12; u.body.scale.z = 1 + b * 0.01; return;
  }
  if (u.pose === 'slump') { u.lL.rotation.x = u.lR.rotation.x = -1.45; arm('R', -0.35, -0.7, 0.05); arm('L', -0.3, -0.85, 0.02); u.head.rotation.x = 0.5 + Math.sin(ph * 0.5) * 0.02; u.head.rotation.y = 0.15; return; }
  if (u.pose === 'pray' && act === 'tend') { const b = Math.sin(ph) * 0.12; arm('R', -0.95 + b, -0.45, 0.05); arm('L', -0.9 - b, -0.5, 0.05); u.head.rotation.x = 0.5; u.head.rotation.y = 0; return; } // kneeling and busy with both hands
  if (u.pose === 'pray') u.near.rotation.x = act === 'peer' ? 0.34 : 0;
  if (u.pose === 'pray' && act === 'peer') { const b = Math.sin(ph * 0.5); arm('R', -1.25, -0.25, 0.2); arm('L', -0.7, -0.5, 0.15); u.head.rotation.x = -0.22; u.head.rotation.y = b * 0.2; return; } // crouching to look into a low place
  if (act === 'cheer') { const b = Math.sin(ph * 2.2) * 0.25; legs(0, 0); arm('R', -2.5 + b, -0.35, 0.15); arm('L', -0.35, -0.5, 0.1); u.head.rotation.x = -0.08; u.head.rotation.y = b * 0.3; return; } // waving a branch
  if (act === 'perch') { const b = Math.sin(ph * 0.5) * 0.02; for (const [L, k] of [[u.lL, -1], [u.lR, 1]]) { L.position.set(k * 0.1, 0.5, 0.4); L.rotation.x = 0.05; } arm('R', -0.62 + b, -0.72, 0.06); arm('L', -0.62 - b, -0.72, 0.06); u.head.rotation.x = 0.08; u.head.rotation.y = b; return; } // on a bench, feet down
  if (u.pose === 'pray' && act === 'weep') { const b = Math.sin(ph * 1.6) * 0.03; arm('R', -1.05 + b, -2.0, -0.12); arm('L', -1.05 - b, -2.0, -0.12); u.head.rotation.x = 0.4 + b; u.head.rotation.y = 0; return; }
  if (u.pose === 'pray') { const b = Math.sin(ph * 0.5) * 0.03; arm('R', -0.7 + b, -1.55, 0.12); arm('L', -0.7 - b * 0.6, -1.55, 0.12); u.head.rotation.x = -0.24 + Math.sin(ph * 0.3) * 0.05; u.head.rotation.y = 0; return; }
  u.near.position.y = 0; u.near.position.z = 0; u.near.rotation.x = 0; u.head.rotation.x = 0;
  if (act === 'run') { const f = Math.abs(Math.cos(ph)); legs(s * 0.85, -s * 0.85); arm('R', s * 0.75 - 0.1, -1.35, 0.12); arm('L', -s * 0.75 - 0.1, -1.35, 0.12); u.near.position.y = f * 0.07; u.near.rotation.x = 0.13; u.near.rotation.y = s * 0.09; u.head.rotation.x = -0.08; u.head.rotation.y = -s * 0.08; return; }
  if (act === 'bear') { legs(s * 0.34, -s * 0.34); arm('R', -0.28, -0.5, 0.16); arm('L', -0.28, -0.5, 0.16); u.near.position.y = Math.abs(Math.cos(ph)) * 0.012; u.near.rotation.y = 0; u.head.rotation.x = 0.16; u.head.rotation.y = 0; return; } // walking with a load held low in both hands
  if (act === 'hold') { legs(0, 0); arm('R', -0.95, -0.55, 0.06); arm('L', -0.95, -0.55, 0.06); u.near.rotation.y = 0; u.head.rotation.x = 0.28; u.head.rotation.y = 0; return; }
  if (act === 'reach') { legs(0, 0); arm('R', -2.35 + Math.sin(ph * 0.8) * 0.04, -0.3, 0.05); arm('L', -2.3 - Math.sin(ph * 0.8) * 0.04, -0.3, 0.05); u.near.rotation.y = 0; u.head.rotation.x = -0.4; u.head.rotation.y = 0; return; }
  if (act === 'push') { legs(0.55 + s * 0.12, -0.35 - s * 0.12); arm('R', -1.5, -0.2, 0.05); arm('L', -1.5, -0.2, 0.05); u.near.rotation.x = 0.38; u.near.rotation.y = 0; u.near.position.z = -0.3; u.head.rotation.x = -0.1; u.head.rotation.y = 0; return; }
  if (act === 'stoop') { legs(-0.5, -0.5); arm('R', -0.95, -0.35, 0.16); arm('L', -0.75, -0.5, 0.16); u.near.rotation.y = 0; u.near.rotation.x = 0.62; u.near.position.z = -0.45; u.head.rotation.x = -0.42; u.head.rotation.y = Math.sin(ph * 0.4) * 0.16; return; }
  if (act === 'weep') { const b = Math.sin(ph * 1.6) * 0.03; legs(0, 0); arm('R', -0.85 + b, -2.15, -0.1); arm('L', -0.85 - b, -2.15, -0.1); u.near.rotation.y = 0; u.near.rotation.x = 0.1 + b * 0.5; u.head.rotation.x = 0.42 + b; u.head.rotation.y = 0; return; }
  if (act === 'stretch') { legs(0.06, -0.06); arm('R', -2.05 + Math.sin(ph * 0.5) * 0.03, -0.12, 0.12); arm('L', -0.5, -0.7, 0.2); u.near.rotation.y = 0; u.head.rotation.x = -0.14; u.head.rotation.y = 0; return; } // a hand, or a staff, held out over the sea
  if (act === 'whirl') { legs(0.28, -0.3); const k = ph * 2; arm('R', -2.75 + Math.sin(k) * 0.13, -0.35 + Math.cos(k) * 0.12, 0.12 + Math.cos(k) * 0.1); arm('L', -1.15, -0.2, 0.25); u.near.rotation.y = 0.35; u.head.rotation.x = 0; u.head.rotation.y = -0.3; return; } // a sling going round overhead
  if (act === 'throw') { legs(-0.55, 0.4); arm('R', -1.35, -0.1, 0.05); arm('L', 0.35, -0.5, 0.2); u.near.rotation.y = -0.4; u.near.rotation.x = 0.16; u.head.rotation.x = -0.08; u.head.rotation.y = 0.35; return; }
  if (act === 'fall') { legs(0.12, -0.06); arm('R', -2.5, -0.25, 0.35); arm('L', -2.2, -0.5, 0.4); u.near.rotation.y = 0; u.head.rotation.x = -0.1; u.head.rotation.y = 0.5; return; }
  if (act === 'shout') { const b = Math.sin(ph * 1.6) * 0.1; legs(0.12, -0.12); arm('R', -0.3, -0.5, 0.2); arm('L', -2.1 + b, -0.5, 0.4); u.near.rotation.y = 0; u.head.rotation.x = -0.14; u.head.rotation.y = b; return; }
  if (act === 'plead') { const b = Math.sin(ph * 1.8) * 0.12; legs(0, 0); arm('R', -2.2 + b, -0.5, 0.25); arm('L', -2.1 - b, -0.55, 0.25); u.near.rotation.y = b * 0.4; u.head.rotation.x = -0.25; u.head.rotation.y = 0; return; }
  if (act === 'dance') { const q = Math.sin(ph * 2), b = Math.cos(ph * 2); legs(q * 0.32, -q * 0.32); arm('L', -2.5 + b * 0.1, -0.4, 0.42); arm('R', -2.2 - Math.max(0, b) * 0.2, -0.7 - Math.max(0, b) * 0.4, -0.05); u.near.position.y = Math.abs(q) * 0.05; u.near.rotation.y = Math.sin(ph) * 0.4; u.head.rotation.x = -0.1; u.head.rotation.y = Math.sin(ph) * 0.2; return; }
  if (act === 'still') { legs(0, 0); arm('R', -0.12, -0.5, 0.1); arm('L', -0.12, -0.5, 0.1); u.near.rotation.y = 0; u.head.rotation.x = 0.06 + Math.sin(ph * 0.5) * 0.02; u.head.rotation.y = 0; return; }
  if (act === 'walk') { legs(s * 0.5, -s * 0.5); arm('R', s * 0.38, -0.3 - Math.max(0, -s) * 0.25); arm('L', -s * 0.38, -0.3 - Math.max(0, s) * 0.25); u.near.position.y = Math.abs(Math.cos(ph)) * 0.018; u.near.rotation.y = s * 0.05; u.head.rotation.y = -s * 0.05; return; }
  u.near.rotation.y = 0; const slow = Math.sin(ph * 0.35);
  // everyday work (trades.js): each job has its own movement
  const lean = (k, z = 0) => { u.near.rotation.x = k; u.near.position.z = z || -k * 0.7; };
  if (act === 'hammer' || act === 'chisel') { const k = Math.pow(Math.abs(Math.sin(ph * 1.35)), 0.7), low = act === 'hammer'; legs(0.12, -0.1); arm('R', low ? -0.75 - k * 1.25 : -1.35 - k * 0.35, low ? -0.75 - k * 0.5 : -0.9 - k * 0.5, 0.05); arm('L', low ? -0.7 : -1.25, low ? -0.6 : -0.45, 0.12); if (low) lean(0.16); u.head.rotation.x = low ? 0.3 : 0.05; u.head.rotation.y = 0; return; }
  if (act === 'saw') { const k = Math.sin(ph * 1.5); legs(0.3, -0.25); arm('R', -0.45 - k * 0.38, -0.85 + k * 0.5, 0); arm('L', -0.95, -0.2, 0.1); lean(0.3); u.head.rotation.x = 0.2; u.head.rotation.y = 0; return; }
  if (act === 'hoe') { const k = Math.max(-0.35, Math.sin(ph * 0.9)); legs(0.28, -0.22); arm('R', -1.15 - k * 1.0, -0.35 - Math.max(0, k) * 0.5, -0.05); arm('L', -1.25 - k * 1.0, -0.3 - Math.max(0, k) * 0.5, 0.3); lean(0.34 - k * 0.24); u.head.rotation.x = 0.1; u.head.rotation.y = 0; return; }
  if (act === 'toss') { const k = Math.sin(ph * 1.0); legs(0.25, -0.2); arm('R', -1.1 - Math.max(0, k) * 0.95, -0.3, -0.05); arm('L', -1.25 - Math.max(0, k) * 0.95, -0.25, 0.3); lean(0.22 - k * 0.18); u.near.rotation.y = k * 0.2; u.head.rotation.x = -k * 0.15; u.head.rotation.y = 0; return; }
  if (act === 'knead') { const k = Math.sin(ph * 1.5); legs(0.1, -0.1); arm('R', -0.72 - k * 0.24, -0.5 + k * 0.3, 0.02); arm('L', -0.72 - k * 0.24, -0.5 + k * 0.3, 0.02); lean(0.24 + k * 0.05); u.head.rotation.x = 0.3; u.head.rotation.y = slow * 0.1; return; }
  if (act === 'stir') { const a = Math.sin(ph), b = Math.cos(ph); legs(0.12, -0.1); arm('R', -0.95 + a * 0.16, -0.55 + b * 0.12, b * 0.16 - 0.05); arm('L', -1.0 + a * 0.16, -0.65 + b * 0.12, 0.25 - b * 0.16); lean(0.15); u.near.rotation.y = b * 0.08; u.head.rotation.x = 0.28; u.head.rotation.y = 0; return; }
  if (act === 'weave') { const k = Math.sin(ph * 0.9), q = Math.cos(ph * 1.8) * 0.12; legs(0, 0); arm('R', -1.5 + k * 0.32, -0.55 + q, 0.12 + k * 0.1); arm('L', -1.5 - k * 0.32, -0.55 - q, 0.12 - k * 0.1); u.near.rotation.y = k * 0.07; u.head.rotation.x = 0.05; u.head.rotation.y = k * 0.16; return; }
  if (act === 'spin') { const k = Math.sin(ph * 1.1); legs(0, 0); arm('L', -1.05, -1.25, 0.2); arm('R', -0.62 + k * 0.06, -0.95 + k * 0.16, -0.05); u.head.rotation.x = 0.22; u.head.rotation.y = slow * 0.25; return; }
  if (act === 'sew') { const k = (Math.sin(ph * 1.1) + 1) / 2; legs(0, 0); arm('R', -0.7 - k * 0.75, -0.95 - k * 0.35, 0.02 + k * 0.25); arm('L', -0.68, -0.8, 0.02); lean(0.13); u.head.rotation.x = 0.36; u.head.rotation.y = 0; return; }
  if (act === 'tread') { const k = Math.sin(ph * 1.3); legs(Math.min(0, -k) * 0.75, Math.min(0, k) * 0.75); arm('R', -0.35, -0.7, 0.35); arm('L', -0.35, -0.7, 0.35); u.near.position.y = Math.abs(k) * 0.03; u.near.rotation.y = k * 0.06; u.head.rotation.x = 0.12; u.head.rotation.y = 0; return; }
  if (act === 'blow') { const k = Math.sin(ph * 0.7); legs(0.1, -0.1); arm('R', -1.4, -0.95 + k * 0.04, -0.02); arm('L', -1.3, -0.5 - k * 0.04, -0.06); u.head.rotation.x = 0.1; u.head.rotation.y = 0; return; }
  if (act === 'work') { legs(0, 0); arm('R', -0.75 - Math.sin(ph * 2) * 0.22, -0.8); arm('L', -0.75 + Math.sin(ph * 2) * 0.22, -0.8); u.head.rotation.x = 0.28; u.head.rotation.y = slow * 0.1; }
  else if (act === 'talk') { legs(0, 0); arm('R', -0.62 + Math.sin(ph * 1.1) * 0.22, -1.05 + Math.sin(ph * 1.7) * 0.25, 0.22); arm('L', -0.2 + Math.sin(ph * 0.8) * 0.1, -0.7 + Math.sin(ph * 1.3) * 0.15, 0.14); u.head.rotation.y = slow * 0.22; u.head.rotation.x = Math.sin(ph * 1.2) * 0.05; }
  else if (act === 'sit') { legs(-1.45, -1.45); arm('R', -0.55, -0.75 + s * 0.03, 0.2); arm('L', -0.55, -0.75 - s * 0.03, 0.2); u.head.rotation.y = slow * 0.3; }
  else { legs(0, 0); arm('R', 0.02, -0.28 + slow * 0.03); arm('L', 0.02, -0.28 - slow * 0.03); u.head.rotation.y = slow * 0.35; }
}
