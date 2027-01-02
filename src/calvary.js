// The place of the cross and the garden tomb, shared by Jerusalem and the Golgotha scene, so both show the same ground.
// Local coordinates: x is east, -z is north, and (0, 0) lies just south of the low hill. `o` holds where that is in each scene.
import * as THREE from 'three';
import { surface, rng } from './people.js';
import { oldOlive, sprig, instances } from './garden.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const CROSSES = [[0, -8], [-4.6, -7.2], [4.6, -7.2]]; // Jesus in the middle
// The tomb: cut into the old quarry face, opening east. DOOR: half width and height. The room behind it has one bench, on the north side.
export const TOMB = { x: -33, z: -16, half: 0.5, high: 1.5, deep: 3.9, side: 1.5, tall: 2.05, bench: [-35.4, -17.05], benchY: 0.56, r: 0.86, shut: -16, open: -13.9 };

// how high the ground is above the quarry floor: the low hill of rock, with a walk up from the south
export function rise(x, z) {
  const a = Math.atan2(z + 9, x * 0.8), d = Math.hypot(x * 0.8, z + 9) + 0.55 * Math.sin(a * 5 + 1) * ss(5, 8, Math.hypot(x, z + 9)) + 0.3 * Math.sin(a * 11), south = ss(0.25, 0.75, Math.sin(a));
  const k = ss(mix(10.4, 12.6, south), 5, d), n = 3.2, f = Math.floor(k * n), ledge = Math.min(1, (f + ss(0.25, 0.75, k * n - f)) / n); // rock ledges on the steep sides, an easy slope on the south
  return 2.3 * mix(mix(k, ledge, 0.85), k, south);
}
// 1 inside the garden and round the hill, falling to 0 outside: where the ground follows this plan instead of the land around
export const near = (x, z) => ss(66, 50, Math.hypot(x + 10, z + 8));
export const AREA = [-58, 40, -50, 36];

// The wide ground is drawn in big squares, too coarse for a small hill. Draw it a little lower here, and lay a fine piece on top.
export function makeGroundAround(W, ox, oz, make) {
  const g = W.groundFn, [x0, x1, z0, z1] = AREA;
  W.groundFn = (x, z) => { const e = Math.min(x - ox - x0, x1 - x + ox, z - oz - z0, z1 - z + oz); return g(x, z) - 1.6 * ss(1, 8, e); };
  make(); W.groundFn = g;
}
function finePatch(W, ox, oz, soil, green, rockCol) {
  const [x0, x1, z0, z1] = AREA, step = 0.55, nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos = [], col = [], a = new THREE.Color(soil), b = new THREE.Color(green), r = new THREE.Color(rockCol), dark = new THREE.Color('#8d8267'), c = new THREE.Color(), ids = [[], []];
  const rocky = (x, z) => ss(0.12, 0.7, rise(x, z)) ;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, k = rocky(x, z), edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const flat = CROSSES.some(([p, q]) => Math.hypot(x - p, z - q) < 1.3) ? 0.15 : 1, n = hash(Math.round(x * 1.1), Math.round(z * 1.1)), w = Math.sin(x * 2.1 + z) * Math.cos(z * 1.7 - x * 0.6);
    pos.push(x + ox, W.gy(x + ox, z + oz) + 0.03 - (edge < 0.1 ? 0.6 : 0) + k * flat * ((n - 0.6) * 0.1 + w * 0.04), z + oz);
    const grass = ss(0.35, 0.75, 0.5 + 0.3 * Math.sin(x * 0.31 + z * 0.17) + 0.3 * Math.sin(z * 0.43 - x * 0.21)) * (x < -19 && z < 4 ? 1 : 0.35);
    c.copy(a).lerp(b, grass * 0.8).lerp(dark, hash(i, j) * 0.14).lerp(r, k); if (k > 0.5) c.multiplyScalar(0.88 + n * 0.16); col.push(c.r, c.g, c.b);
    if (i < nx && j < nz) { const t = j * (nx + 1) + i, q = k > 0.45 ? 1 : 0; ids[q].push(t, t + nx + 1, t + 1, t + 1, t + nx + 1, t + nx + 2); }
  }
  ids.forEach((idx, q) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(q ? g.toNonIndexed() : g, W.mat('#ffffff', q ? { kind: 'plaster', bump: 1.5, size: 2.4, vertexColors: true } : { kind: 'ground', vertexColors: true, env: 0.6 })); if (q) m.geometry.computeVertexNormals(); m.receiveShadow = true; m.castShadow = !!q; W.scene.add(m);
  });
}

// An old quarry face: a wall of rock with the square cuts that stone-cutters left. It runs from a to b and looks to its left (side 1) or right (-1).
export function quarryFace(W, a, b, { h = 5, back = 7, side = 1, col = '#b9ad93', seed = 1, door } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = dz * side, nz = -dx * side;
  // tall panels of different depth, and a ledge or two, each with crisp edges
  const panels = [0]; for (let u = 1.4 + hash(seed, 2) * 2; u < L - 1; u += 1.7 + hash(u, seed) * 2.7) if (!door || Math.abs(u - door.u) > 2.9) panels.push(u); panels.push(L + 1);
  const us = [], ys = [-0.8, 0]; const cut = e => [e - 0.03, e + 0.03];
  for (let u = 0; u < L; u += 0.55) if (!panels.some(p => Math.abs(p - u) < 0.2)) us.push(u); us.push(L); panels.slice(1, -1).forEach(p => us.push(...cut(p)));
  for (let y = 0.35; y < h; y += 0.4) ys.push(y); ys.push(h);
  if (door) { us.push(door.u - door.half, door.u + door.half); ys.push(door.high); }
  us.sort((p, q) => p - q); ys.sort((p, q) => p - q);
  const which = u => { let i = 0; while (u > panels[i + 1]) i++; return i; }, pos = [], idx = [], W0 = us.length;
  const inset = (u, y) => { const i = which(u), d = hash(i, seed) * 0.75, l1 = 1.2 + hash(i, seed + 3) * 2.2, l2 = l1 + 0.9 + hash(i, seed + 5) * 1.4; return d + 0.34 * ss(l1 - 0.2, l1 + 0.2, y) * hash(i, seed + 8) + 0.5 * ss(l2 - 0.2, l2 + 0.2, y); };
  const put = (u, y, off) => pos.push(a[0] + dx * u + nx * off, y, a[1] + dz * u + nz * off);
  const base = (a[2] ?? 0), crest = u => Math.sin(u * 0.45 + seed) * 0.35 + (hash(which(u), seed + 1) - 0.5) * 0.7;
  ys.forEach(y => us.forEach(u => {
    const clear = door ? ss(1.5, 2.8, Math.hypot((u - door.u - 0.9) * 0.8, Math.max(0, y - 1.2) * 1.3)) : 1, top = ss(h - 1.6, h, y);
    put(u, base + y + top * crest(u), (-inset(u, y) + 0.05 * Math.sin(u * 2.9 + y * 2.3) + 0.04 * Math.sin(u * 7.1 - y * 5)) * clear - top * 0.25);
  }));
  const B = 7; for (let k = 1; k <= B; k++) us.forEach(u => { const t = k / B, e = Math.min(1, Math.min(u, L - u) / 3); put(u, base + h + crest(u) * (1 - t) - t * t * 2.2 * (1.3 - e * 0.5) + 0.25 * Math.sin(u * 1.3 + k * 2), -1.4 - t * back); });
  us.forEach(u => put(u, base - 1.5, -1.4 - back - 1.4));
  const rows = ys.length + B + 1;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < W0 - 1; i++) {
    if (door && j < ys.length - 1) { const u = (us[i] + us[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (Math.abs(u - door.u) < door.half && y > -0.05 && y < door.high) continue; }
    const p = j * W0 + i; if (side < 0) idx.push(p, p + 1, p + W0, p + 1, p + W0 + 1, p + W0); else idx.push(p, p + W0, p + 1, p + 1, p + W0, p + W0 + 1);
  }
  for (const i of [0, W0 - 1]) for (let j = 1; j < rows - 2; j++) { const p = i, q = j * W0 + i, r = (j + 1) * W0 + i; if ((i === 0) === (side < 0)) idx.push(p, q, r); else idx.push(p, r, q); } // the two ends
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  W.add(g, W.mat(col, { kind: 'plaster', bump: 1.9, size: 3.2 }));
  // what you bump into, leaving the doorway open
  const solid = (u0, u1, o0, o1) => { const u = (u0 + u1) / 2, o = (o0 + o1) / 2; W.colliders.push({ x: a[0] + dx * u + nx * o, z: a[1] + dz * u + nz * o, hw: (u1 - u0) / 2, hd: Math.abs(o1 - o0) / 2, rot: -Math.atan2(dz, dx), top: base + h + 1 }); };
  if (door) { solid(0, door.u - 0.66, 0, -back); solid(door.u + 0.66, L, 0, -back); } else solid(0, L, 0, -back);
}

function rock(W, x, y, z, a, b, c, rot, col = '#b0a387') {
  W.add(surface(18, 12, (u, t) => { const A = u * TAU, B = (t - 0.5) * Math.PI, X = Math.cos(A) * Math.cos(B), Y = Math.sin(B), Z = Math.sin(A) * Math.cos(B), k = 1 + 0.13 * Math.sin(X * 4 + x) * Math.cos(Z * 5 + z) + 0.08 * Math.sin(Y * 9 + X * 6 + z); return [X * k * a, Math.min(Y * k, 0.72) * b, Z * k * c]; }, col, true), W.mat(col, { kind: 'plaster', bump: 2.2, size: 2.2 }), x, y + b * 0.12, z, rot);
}

// Builds the hill, the quarry, the garden and the tomb. G: the height of the quarry floor. lush: how many leaves and flowers to draw.
export function buildCalvary(W, ox, oz, { soil = '#a8a18c', green = '#7d8257', stone = '#b3a78c', G = 0 } = {}) {
  const r = rng(57), T = TOMB, y = (x, z) => W.gy(x + ox, z + oz), box = (w, h, d, m, x, yy, z, rot, solid) => W.box(w, h, d, m, x + ox, yy, z + oz, rot, solid);
  finePatch(W, ox, oz, soil, green, stone);
  // loose rock round the steep sides of the hill
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + r() * 0.3, q = 0.86 + r() * 0.3, x = Math.cos(a) * 13 * q, z = -9 + Math.sin(a) * 10 * q; if ((z > -4 && Math.abs(x) < 11) || r() < 0.3) continue; const k = 0.3 + r() ** 2 * 1.5; rock(W, x + ox, y(x, z), z + oz, k * (0.9 + r() * 0.5), k * (0.6 + r() * 0.5), k * (0.8 + r() * 0.4), r() * 6); }
  for (let i = 0; i < 34; i++) { const x = -17 + r() * 52, z = -30 + r() * 58; if (Math.hypot(x, z + 9) < 13) continue; rock(W, x + ox, y(x, z), z + oz, 0.2 + r() * 0.4, 0.15 + r() * 0.25, 0.2 + r() * 0.35, r() * 6); }
  // the quarry faces: one to the north behind the hill, one to the west with the tomb in it
  const at = (x, z) => [x + ox, z + oz, G];
  quarryFace(W, at(-36, -34), at(30, -38), { h: 6.4, back: 9, seed: 3, side: -1, col: '#b7ab90' });
  quarryFace(W, at(T.x, -31), at(T.x, 2), { h: 4.6, back: 9, seed: 5, side: 1, col: '#bcb096', door: { u: T.z + 31, half: T.half, high: T.high } });
  for (let i = 0; i < 5; i++) { const x = 8 + i * 4.2, z = -31 + (i % 2) * 1.6; box(1.9, 1.0, 1.1, W.mat('#c0b499', { kind: 'plaster', bump: 2, size: 2.4 }), x, G - 0.1, z, r() * 0.7, true); } // blocks the quarrymen left
  // ---- the tomb ----
  const wall = W.mat('#a99d83', { kind: 'plaster', bump: 2, size: 2.2 }), smooth = W.mat('#bfb398', { kind: 'plaster', bump: 1.4, size: 1.6 }), X = T.x, D = T.deep, S = T.side, x0 = X - 0.75, x1 = X - D, cx = (x0 + x1) / 2, H = T.tall;
  const slab = (w, h, d, m, x, yy, z) => box(w, h, d, m, x, G + yy, z, 0);
  slab(D + 0.5, 0.25, S * 2 + 0.3, smooth, X - D / 2 + 0.1, -0.22, T.z); slab(x0 - x1, 0.2, S * 2, wall, cx, H, T.z); slab(0.2, H, S * 2, wall, x1 - 0.1, 0, T.z);
  for (const s of [-1, 1]) { slab(x0 - x1, H, 0.2, wall, cx, 0, T.z + s * (S + 0.1)); slab(0.2, H, S - T.half + 0.03, wall, x0 + 0.1, 0, T.z + s * (S + T.half + 0.01) / 2); slab(0.72, T.high, 0.24, smooth, X - 0.34, 0, T.z + s * (T.half + 0.12)); }
  slab(0.19, H - T.high, T.half * 2 + 0.06, wall, x0 + 0.1, T.high, T.z); slab(0.72, 0.3, T.half * 2 + 0.48, smooth, X - 0.34, T.high, T.z);
  // the bench for the body, left standing when the room was cut, under a shallow arch
  slab(x0 - x1, T.benchY, 0.92, smooth, cx, 0, T.z - S + 0.46); slab(0.34, 0.1, 0.5, smooth, x1 + 0.35, T.benchY, T.z - S + 0.45);
  { const g = new THREE.CylinderGeometry(1.25, 1.25, 0.16, 26, 1, false, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 0.72, 1); W.add(g, W.mat('#8f846c', { kind: 'plaster', bump: 2, size: 2, side: THREE.DoubleSide }), cx + ox, G + 1.0, T.z - S + 0.1 + oz); }
  W.colliders.push({ x: cx + ox, z: T.z - S + 0.4 + oz, hw: (x0 - x1) / 2, hd: 0.5, rot: 0, top: G + 2 }, { x: cx + ox, z: T.z + S + 0.4 + oz, hw: (x0 - x1) / 2, hd: 0.4, rot: 0, top: G + 2 }, { x: x1 - 0.4 + ox, z: T.z + oz, hw: 0.4, hd: S, rot: 0, top: G + 2 });
  // a dressed border round the low doorway, and the track the stone rolls in: cut down into the floor, with a lip in front
  for (const s of [-1, 1]) slab(0.14, T.high + 0.24, 0.26, smooth, X + 0.07, 0, T.z + s * (T.half + 0.13)); slab(0.14, 0.26, T.half * 2 + 0.52, smooth, X + 0.07, T.high, T.z);
  const t0 = T.shut - 1.15, t1 = T.open + 1.15; slab(0.2, 0.3, t1 - t0, smooth, X + 0.72, -0.1, (t0 + t1) / 2); slab(0.5, 0.06, t1 - t0, W.mat('#8f846c', { kind: 'plaster' }), X + 0.37, -0.02, (t0 + t1) / 2); slab(0.62, 0.55, 0.3, smooth, X + 0.42, -0.1, t1);
  // the stone: a thick disc standing in its track, resting on the floor
  const st = new THREE.Group(), disc = surface(44, 9, (u, t) => { const a = u * TAU, k = t < 0.12 || t > 0.88 ? 0 : 1, e = 1 + 0.018 * Math.sin(a * 5 + 1) + 0.012 * Math.sin(a * 11), R = (t <= 0.01 || t >= 0.99 ? 0 : k ? 1 : 0.94) * T.r * e, w = 0.17; return [t < 0.5 ? (k ? -w * mix(0.86, 0.2, (t - 0.12) / 0.38) : -w) : (k ? w * mix(0.2, 0.86, (t - 0.5) / 0.38) : w), Math.cos(a) * R, Math.sin(a) * R]; }, '#c2b699', true);
  const dm = new THREE.Mesh(disc, W.mat('#c2b699', { kind: 'plaster', bump: 2.4, size: 1.5, side: THREE.DoubleSide })); dm.castShadow = dm.receiveShadow = true; st.add(dm);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, c = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.34, 0.05), W.mat('#8d8269', { kind: 'plaster' })); c.position.set(0.17, Math.cos(a) * 0.5, Math.sin(a) * 0.5); c.rotation.x = -a; st.add(c); } // tool marks, so you can see it turn
  W.scene.add(st); st.position.set(X + 0.38 + ox, G + T.r + 0.04, T.open + oz);
  const lamp = new THREE.PointLight('#ffb36a', 0, 7, 1.8); lamp.position.set(cx + 0.5 + ox, G + 1.35, T.z + 0.5 + oz); W.scene.add(lamp);
  const block = { x: X + 0.38 + ox, z: T.open + oz, hw: 0.25, hd: 0.85, rot: 0, top: G + 1.7 }; W.colliders.push(block);
  W.calvary = { ox, oz, G, lamp, stone: st, roll(k) { st.position.z = mix(T.open, T.shut, k) + oz; st.rotation.x = (T.shut - T.open) * k / T.r; block.z = st.position.z; } };
  (W.rooms ||= []).push({ x: X - D / 2 + ox, z: T.z + oz, hw: D / 2 + 0.5, hd: S, y: G, dist: 1.5 });
  // ---- the garden: low walls, old olives, a fig, beds of herbs, and a path to the tomb ----
  const wl = '#a89a7e', fence = (a, b, c, d) => W.fence(a + ox, b + oz, c + ox, d + oz, wl, 0.85);
  fence(-19, -31, -19, -19); fence(-19, -13, -19, 3); fence(-32.6, 3, -19, 3);
  for (const [z, s] of [[-19, 1], [-13, 1]]) box(0.55, 1.15, 0.55, '#b5a88c', -19, y(-19, z) - 0.2, z, 0);
  const leaves = [];
  for (const [x, z, s] of [[-22.5, -25.5, 0.95], [-29, -26.8, 0.85], [-23, -5.5, 1.05], [-29.3, -2.2, 0.9], [-14, 9, 1.1], [18, -22, 1.05], [26, -14, 1], [-20, 24, 1.1], [14, 27, 1.05]]) oldOlive(W, x + ox, z + oz, s, r, leaves);
  instances(W, sprig(r), W.mat('#fefefe', { kind: 'plain', side: THREE.DoubleSide }), leaves, '#66784e', '#9cab80', true).userData.hideAt = 170;
  for (let i = 0; i < 17; i++) { const t = i / 16, x = mix(-18.4, T.x + 2.3, t), z = -16 + Math.sin(t * 3.1) * 0.9; for (const e of [-0.5, 0.45]) { const g = new THREE.CylinderGeometry(0.4 + r() * 0.16, 0.5, 0.12, 8); W.add(g, W.mat('#b4a88e', { kind: 'plaster', bump: 2, size: 1.5 }), x + ox, y(x, z) + 0.01, z + e + (r() - 0.5) * 0.25 + oz, r() * 6); } }
  // herbs and flowers
  const two = { kind: 'plain', side: THREE.DoubleSide }, tuft = new THREE.BufferGeometry(), bloom = new THREE.BufferGeometry();
  { const p = [], n = []; for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.14 + (i % 3) * 0.06, c = Math.cos(a), s = Math.sin(a); p.push(c * 0.02 - s * 0.014, 0, s * 0.02 + c * 0.014, c * 0.02 + s * 0.014, 0, s * 0.02 - c * 0.014, c * 0.11, h, s * 0.11); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } tuft.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); }
  { const p = [], n = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.push(0, 0.2, 0, Math.cos(a + 0.5) * 0.06, 0.23, Math.sin(a + 0.5) * 0.06, Math.cos(a - 0.5) * 0.06, 0.23, Math.sin(a - 0.5) * 0.06); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } bloom.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bloom.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); }
  const grow = (n, x0, x1, z0, z1, s0, s1) => { const out = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); for (let k = 0; out.length < n && k < n * 6; k++) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()); if (rise(x, z) > 0.15 || (Math.abs(z + 16) < 1.3 && x < -17) || x < T.x + 1.6) continue; const s = mix(s0, s1, r()); out.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x + ox, y(x, z) + 0.02, z + oz), q.setFromAxisAngle(up, r() * 6.3).clone(), new THREE.Vector3(s, s, s)), c: r() }); } return out; };
  instances(W, tuft, W.mat('#fdfdfd', two), grow(5200, -32, -19.4, -31, 2.6, 0.8, 1.7), '#6c7f45', '#a9b27a').userData.hideAt = 50;
  instances(W, tuft, W.mat('#fdfdfd', two), grow(2600, -19, 38, -32, 34, 0.7, 1.4), '#85875a', '#b6ae80').userData.hideAt = 50;
  instances(W, bloom, W.mat('#fcfcfc', two), grow(420, -32, -19.4, -31, 2.6, 0.7, 1.3), '#c93d31', '#e2685a').userData.hideAt = 45;
  instances(W, bloom, W.mat('#fbfbfb', two), grow(420, -32, -19.4, -31, 2.6, 0.6, 1.1), '#f5f0e0', '#d6c8ec').userData.hideAt = 45;
  for (let b = 0; b < 3; b++) { const x = -23.4, z = -10.4 + b * 1.25; box(3.4, 0.16, 0.7, W.mat('#6f5a41', { kind: 'ground' }), x, y(x, z) - 0.03, z, 0); for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.16 + r() * 0.05, 1); W.add(g, W.mat(['#6f8a4a', '#87995c', '#5d7a4c'][b], { kind: 'leaf', flat: true }), x - 1.5 + i * 0.37 + ox, y(x, z) + 0.2, z + oz, r() * 6); } }
  for (const [x, z] of [[-20.2, -20.4], [-20.9, -20.2]]) W.jar(x + ox, z + oz, 0.7);
}
