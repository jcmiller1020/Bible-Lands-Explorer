// The Garden of Gethsemane at night: old olive trees on the slope facing the Temple, under a Passover full moon.
// x is east, -z is north. The Temple Mount stands across the Kidron valley to the west.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { HIGH } from './gfx.js';
import { surface, rng } from './people.js';

const mix = (a, b, t) => a + (b - a) * t;

// An old olive: a hollowed, twisted trunk, heavy limbs, and thousands of small silver-green leaves.
export function oldOlive(W, x, z, s, r, leaves) {
  const y = W.gy(x, z) - 0.15, p1 = r() * 6, p2 = r() * 6, H = 1.9 * s, lean = (r() - 0.5) * 0.5, leanZ = (r() - 0.5) * 0.5, bark = '#6d5f4e';
  const wood = W.mat(bark, { kind: 'plaster', side: THREE.DoubleSide, bump: 2.4, size: 1.6 });
  W.add(surface(36, 14, (u, t) => {
    const a = u * Math.PI * 2, flare = Math.exp(-t * 6) * 0.42, top = t * t * 0.16;
    const ridge = 1 + 0.16 * Math.sin(a * 5 + p1 + t * 3.2) + 0.1 * Math.sin(a * 9 + p2 - t * 4.5) + 0.07 * Math.sin(a * 2 + t * 7 + p2), R = (0.46 + flare * (1 + 0.5 * Math.sin(a * 4 + p2)) + top) * s * ridge;
    return [Math.cos(a) * R + lean * t * t * s, t * H, Math.sin(a) * R + leanZ * t * t * s];
  }, bark, true), wood, x, y, z);
  const n = 5 + Math.floor(r() * 2), tx = lean * s, tz = leanZ * s;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * 0.6, out = (1.3 + r() * 0.9) * s, up = (1.0 + r() * 0.9) * s;
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(tx, H * 0.8, tz), new THREE.Vector3(tx + Math.cos(a) * out * 0.35, H + up * 0.25, tz + Math.sin(a) * out * 0.35), new THREE.Vector3(tx + Math.cos(a + 0.25) * out * 0.75, H + up * 0.55, tz + Math.sin(a + 0.25) * out * 0.75), new THREE.Vector3(tx + Math.cos(a) * out, H + up, tz + Math.sin(a) * out)]);
    const fr = c.computeFrenetFrames(10, false);
    W.add(surface(8, 10, (u, t) => { const k = Math.round(t * 10), P = c.getPointAt(t), b = u * Math.PI * 2, R = mix(0.24, 0.05, t) * s * (1 + 0.15 * Math.sin(b * 3 + t * 9)), N = fr.normals[k], B = fr.binormals[k]; return [P.x + (N.x * Math.cos(b) + B.x * Math.sin(b)) * R, P.y + (N.y * Math.cos(b) + B.y * Math.sin(b)) * R, P.z + (N.z * Math.cos(b) + B.z * Math.sin(b)) * R]; }, bark, true), wood, x, y, z);
    clump(W, x + tx + Math.cos(a) * out, y + H + up + 0.25 * s, z + tz + Math.sin(a) * out, (1.05 + r() * 0.35) * s, r, leaves);
  }
  clump(W, x + tx, y + H + 1.75 * s, z + tz, 1.35 * s, r, leaves);
  W.colliders.push({ x, z, r: 0.75 * s });
}
function clump(W, x, y, z, R, r, leaves) {
  const g = new THREE.IcosahedronGeometry(R * 0.66, 1); g.scale(1, 0.72, 1); W.add(g, W.mat('#3f4a36', { kind: 'leaf', flat: true }), x, y, z, r() * 6);
  const n = Math.round((HIGH ? 62 : 40) * R * R), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, c = r() * 2 - 1, d = R * (0.68 + r() * 0.42), k = Math.sqrt(1 - c * c);
    v.set(x + Math.cos(a) * k * d, y + c * d * 0.74, z + Math.sin(a) * k * d); q.setFromEuler(e.set(r() * 6.28, r() * 6.28, r() * 6.28)); const s = 0.8 + r() * 0.6; sc.set(s, s, s);
    leaves.push({ m: new THREE.Matrix4().compose(v, q, sc), c: r() });
  }
}
export function sprig(r) { // a twig's worth of narrow leaves
  const pos = [], nor = [];
  for (let i = 0; i < 13; i++) {
    const t = i / 13, a = i * 2.4, L = 0.2 + r() * 0.1, w = 0.032, b = new THREE.Vector3(0, t * 0.6 - 0.3, 0), d = new THREE.Vector3(Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8).normalize(), sd = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(w), mid = b.clone().addScaledVector(d, L * 0.5), tip = b.clone().addScaledVector(d, L), N = new THREE.Vector3().crossVectors(d, sd).normalize();
    for (const p of [b, mid.clone().add(sd), tip, b, tip, mid.clone().sub(sd)]) { pos.push(p.x, p.y, p.z); nor.push(N.x, N.y, N.z); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
export function instances(W, geo, mat, list, c0, c1, shadow) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
  list.forEach((l, i) => { im.setMatrixAt(i, l.m); im.setColorAt(i, c.copy(a).lerp(b, l.c)); }); im.castShadow = !!shadow; im.receiveShadow = true; W.scene.add(im); return im;
}

export function buildGarden(W) {
  const r = rng(33), TOP = 8;
  W.size = 700; W.night = true; W.noScatter = true; W.exposure = 1.3;
  W.groundFn = (x, z) => {
    const e = Math.exp(-(x * x) / 420);
    let h = x > -75 ? x * 0.18 - 0.13 * x * e : -13.5 + Math.min(75, -75 - x) * 0.15;      // down to the Kidron, then up to the city
    if (x > 60) h += (x - 60) * 0.1;                                                     // the Mount of Olives behind
    return h + (Math.sin(x * 0.11 + z * 0.05) * 0.5 + Math.sin(z * 0.09 - x * 0.04) * 0.7) * (1 - e * 0.8);
  };
  W.sky('#0a1430', '#3a5078', '#2c3c5a', 90, 760);
  W.lights('#a9c0ee', '#6f88bc', '#2c3040', Math.PI / 2 - 0.75, 0.6);
  W.sun.color.set('#b7ccf5'); W.sun.intensity = 3.1;
  W.makeGround(W.groundColors('#76794f', '#8d8660', '#5c5c40'));
  W.horizon('#4a5468', 700, 1500, 30, 120);

  // ---- across the valley: the Temple in the moonlight ----
  const wall = '#d9cfb6', gx = -262, gz = -6;
  W.box(220, 46, 330, wall, gx, TOP - 46, gz, 0, true);
  W.box(221, 1, 331, '#c8bd9f', gx, TOP - 0.2, gz);
  const cols = []; for (let z = gz - 158; z <= gz + 158; z += 6) cols.push([gx + 106, TOP, z, true]);
  W.columns(cols, 0.6, 6, '#e9e4d6'); W.box(13, 1.2, 326, '#a9574a', gx + 102, TOP + 6, gz); W.box(0.6, 3, 326, '#d9cfb6', gx + 109.4, TOP, gz);
  W.box(118, 7, 78, '#e3dccb', gx + 26, TOP, gz); W.box(120, 1, 80, '#cfc4a8', gx + 26, TOP + 7, gz);
  W.box(8, 46, 46, '#f6f3ea', gx + 48, TOP, gz); W.box(46, 46, 30, '#f2eee2', gx + 22, TOP, gz);
  W.box(8.6, 1.6, 47, '#d8b04a', gx + 48, TOP + 45, gz); W.box(47, 1.4, 31, '#d8b04a', gx + 22, TOP + 45, gz);
  W.box(0.5, 21, 11, '#1d1712', gx + 52.2, TOP + 3, gz); for (const s of [-1, 1]) W.box(0.9, 22, 1.4, '#d8b04a', gx + 52.4, TOP + 3, gz + s * 6.2); W.box(0.9, 1.6, 14, '#d8b04a', gx + 52.4, TOP + 25, gz);
  W.box(34, 34, 34, '#cfc4a8', gx - 70, TOP, gz - 180); for (const [a, b] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) W.box(9, 42, 9, '#d9cfb6', gx - 70 + a, TOP, gz - 180 + b); // the Antonia fortress
  W.box(34, 46, 34, '#cfc4a8', gx - 70, TOP - 46, gz - 180); W.box(130, 40, 40, wall, gx - 10, TOP - 46, gz - 180);
  // houses of the lower city, south of the Temple, with lamps in some windows
  const lamp = [];
  for (let i = 0; i < 90; i++) { const x = -175 - r() * 150, z = 215 + r() * 130, h = 4 + r() * 5, w = 8 + r() * 7, y = W.gy(x, z) - 2 + Math.max(0, (-190 - x) * 0.08); W.box(w, h + 2, w, ['#bfb294', '#cdbf9f', '#b3a586'][i % 3], x, y, z, 0); if (r() < 0.6) lamp.push(x + w / 2 + 0.3, y + h * 0.6, z + (r() - 0.5) * w * 0.6); }
  for (let i = 0; i < 26; i++) lamp.push(gx + 96, TOP + 5, gz - 150 + r() * 300);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lamp, 3));
  W.scene.add(new THREE.Points(lg, new THREE.PointsMaterial({ color: '#ffb765', size: 2.6, sizeAttenuation: false, fog: false })));
  // the altar fire, always burning
  const fire = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffa04a', fog: false })); fire.position.set(gx + 72, TOP + 9.5, gz); W.scene.add(fire);
  W.anim.push(t => fire.scale.set(1, 0.9 + Math.sin(t * 7) * 0.15 + Math.sin(t * 17) * 0.08, 1));

  // ---- the garden ----
  const leaves = [], trees = [[-4, -9.5, 1.25], [7.5, 9.5, 1.3], [11, -7, 1.15], [-11, 12, 1.05], [2, 18, 1.1], [-15, -13, 1.1], [5, -18, 1.2], [19, 3, 1.15], [22, 17, 1.05], [14, 26, 1.1], [-5, 29, 1.15], [-20, 22, 1], [-27, -4, 0.95], [-28, -24, 1.05], [-11, -28, 1.1], [30, -6, 1.2], [33, 11, 1.1], [34, 28, 1.1], [-31, 34, 1], [16, 42, 1.15], [-12, 46, 1.05], [44, -2, 1.1], [46, 20, 1.15], [8, -36, 1.05], [-36, 12, 0.95], [40, -36, 1.15]];
  for (const [x, z, s] of trees) oldOlive(W, x, z, s, r, leaves);
  instances(W, sprig(r), W.mat('#fefefe', { kind: 'plain', side: THREE.DoubleSide }), leaves, '#58684a', '#95a384', true);
  for (let i = 0; i < 40; i++) { const x = 70 + r() * 200, z = -220 + r() * 440; W.tree('olive', x, z, 0.9 + r() * 0.4); }
  for (let i = 0; i < 16; i++) W.tree('olive', -60 - r() * 45, -130 + r() * 330, 0.8 + r() * 0.3);
  for (const [x, z] of [[-40, -46], [-44, -38], [52, 40], [55, 32]]) W.tree('cypress', x, z, 1);
  // low stone walls round the garden and along its terrace, with a way in from the south-east
  W.fence(-42, -48, 50, -48, '#a89a7e', 1.1); W.fence(-42, -48, -42, 52, '#a89a7e', 1.1); W.fence(-42, 52, 22, 52, '#a89a7e', 1.1); W.fence(30, 52, 50, 52, '#a89a7e', 1.1); W.fence(50, -48, 50, 52, '#a89a7e', 1.1);
  W.fence(25, -44, 25, -12, '#9c8e73', 0.7); W.fence(25, 22, 25, 36, '#9c8e73', 0.7);
  // a path of flat stones from the gate to the clearing
  for (let i = 0; i < 34; i++) {
    const t = i / 33, px = mix(26, 3, t) + Math.sin(t * 5) * 3, pz = mix(52, 4, t);
    for (const o of [-0.55, 0.55]) {
      const x = px + o + (r() - 0.5) * 0.3, z = pz + (r() - 0.5) * 0.5, g = new THREE.CylinderGeometry(0.42 + r() * 0.2, 0.5, 0.12, 9); g.rotateY(r() * 6);
      const up = new THREE.Vector3(W.gy(x - 0.5, z) - W.gy(x + 0.5, z), 1, W.gy(x, z - 0.5) - W.gy(x, z + 0.5)).normalize();
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)); // lie flush with the slope
      W.add(g, W.mat('#9c927b', { kind: 'plaster', bump: 2, size: 1.6 }), x, W.gy(x, z) - 0.015, z);
    }
  }
  // the rock where he kneels, and others lying about
  const rock = (x, z, a, b, c, rot, col = '#b3a78f') => { let g = new THREE.IcosahedronGeometry(1, 5); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + 0.1 * Math.sin(X * 4 + x) * Math.cos(Z * 5 + z) + 0.06 * Math.sin(Y * 9 + X * 6); p.setXYZ(i, X * k * a, Math.min(Y * k, 0.72) * b, Z * k * c); } g.computeVertexNormals(); W.add(g, W.mat(col, { kind: 'plaster', bump: 2.2, size: 2.4 }), x, W.gy(x, z) + b * 0.12, z, rot); };
  rock(-4.5, 0.9, 1.5, 0.72, 1.05, 0.5); W.colliders.push({ x: -4.5, z: 0.9, r: 1.1 });
  for (const [x, z, s] of [[-7.4, -1.4, 0.5], [-6.6, 3.6, 0.42], [4.5, -4.4, 0.45], [13, 13, 0.6], [-14, 3, 0.7], [-20, -8, 0.8], [27, -14, 0.9], [-24, 12, 0.6]]) rock(x, z, s * 1.3, s, s, r() * 6);
  // the olive-press cave
  const cx = 20, cz = -27, cy = W.gy(cx, cz);
  rock(cx, cz - 6, 8.5, 6.6, 5.4, 0, '#a2957c'); rock(cx - 6.6, cz - 3.6, 3.4, 4.2, 3.2, 1, '#9c8f77'); rock(cx + 6.4, cz - 3.4, 3.6, 4.6, 3.3, 2, '#a89b82'); W.colliders.push({ x: cx, z: cz - 5, r: 6.5 });
  { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.quadraticCurveTo(-2.1, 2.9, 0, 3.1); s.quadraticCurveTo(2.1, 2.9, 1.9, 0); const g = new THREE.ShapeGeometry(s, 12), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3b2110' })); m.position.set(cx, cy - 0.1, cz - 0.1); W.scene.add(m);
    for (let i = 0; i < 11; i++) { const a = Math.PI * i / 10, g2 = new THREE.DodecahedronGeometry(0.55, 0); W.add(g2, '#9c8f77', cx + Math.cos(a) * 2.25, cy + Math.sin(a) * 3.1, cz, a); } }
  const py = W.gy(cx - 4.2, cz + 3.4);
  W.cyl(1.25, 1.35, 0.85, '#b9ad92', cx - 4.2, py - 0.3, cz + 3.4, 24, true); W.cyl(1.0, 1.0, 0.08, '#4a3d2c', cx - 4.2, py + 0.53, cz + 3.4, 24);
  { const g = new THREE.CylinderGeometry(0.62, 0.62, 0.4, 20); g.rotateZ(Math.PI / 2); W.add(g, W.mat('#a89b82', { kind: 'rubble' }), cx - 4.0, py + 1.15, cz + 3.4, 0.5); const b = new THREE.CylinderGeometry(0.07, 0.09, 3.4, 8); b.rotateZ(Math.PI / 2); W.add(b, '#6b4a2f', cx - 3.4, py + 1.15, cz + 3.1, 0.5); }
  for (const [x, z] of [[2.8, 2.4], [3.6, 3.2], [3.3, 1.5]]) W.jar(cx + x, cz + z, 0.7);
  // ---- small warm lights ----
  const light = (x, y, z, k, d) => { const l = new THREE.PointLight('#ff9d4d', k, d, 2); l.position.set(x, y, z); W.scene.add(l); const f = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd28a' })); f.scale.y = 1.7; f.position.set(x, y - 0.12, z); W.scene.add(f); const ph = r() * 9; W.anim.push(t => { l.intensity = k * (0.88 + 0.08 * Math.sin(t * 8 + ph) + 0.06 * Math.sin(t * 19 + ph)); }); };
  const lx = 8.4, lz = 5.6; W.cyl(0.09, 0.06, 0.07, '#a8623c', lx, W.gy(lx, lz) + 0.12, lz, 12); rock(lx, lz, 0.3, 0.16, 0.26, 0); light(lx, W.gy(lx, lz) + 0.36, lz, 7, 11);
  light(cx, cy + 1.2, cz + 0.7, 16, 15);
  { const f = new THREE.PointLight('#a9c2ff', 7, 9, 2); f.position.set(-6.2, W.gy(-5, 2) + 2.6, 2.2); W.scene.add(f); } // a little moonlight on his face
  // ---- grass and spring flowers ----
  const tuft = (() => { const p = [], n = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, h = 0.11 + (i % 3) * 0.05, c = Math.cos(a), s = Math.sin(a); const A = [c * 0.03 - s * 0.012, 0, s * 0.03 + c * 0.012], B = [c * 0.03 + s * 0.012, 0, s * 0.03 - c * 0.012], T = [c * 0.1, h, s * 0.1]; p.push(...A, ...B, ...T, ...B, ...A, ...T); for (let k = 0; k < 6; k++) n.push(0, 1, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; })();
  const flower = (() => { const p = [], n = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = a + 0.5, c = a - 0.5; p.push(0, 0.2, 0, Math.cos(b) * 0.05, 0.225, Math.sin(b) * 0.05, Math.cos(a) * 0.075, 0.24, Math.sin(a) * 0.075, 0, 0.2, 0, Math.cos(a) * 0.075, 0.24, Math.sin(a) * 0.075, Math.cos(c) * 0.05, 0.225, Math.sin(c) * 0.05); for (let k = 0; k < 6; k++) n.push(0, 1, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; })();
  const grow = (n, R, smin) => { const out = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); while (out.length < n) { const a = r() * 6.283, d = R * Math.pow(r(), 0.7), x = Math.cos(a) * d, z = Math.sin(a) * d + 3; if (W.colliders.some(c => c.r && Math.hypot(x - c.x, z - c.z) < c.r * 0.9)) { continue; } const s = smin + r() * 0.8; out.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, W.gy(x, z) - 0.02, z), q.setFromAxisAngle(up, r() * 6.28).clone(), new THREE.Vector3(s, s, s)), c: r() }); } return out; };
  const two = { kind: 'plain', side: THREE.DoubleSide };
  instances(W, tuft, W.mat('#fdfdfd', { kind: 'plain' }), grow(HIGH ? 22000 : 10000, 42, 0.7), '#6c7d48', '#a5ae78').userData.hideAt = 55;
  instances(W, flower, W.mat('#fcfcfc', two), grow(HIGH ? 1100 : 650, 34, 0.4), '#c8372c', '#d8574a').userData.hideAt = 45; instances(W, flower, W.mat('#fbfbfb', two), grow(HIGH ? 700 : 400, 34, 0.35), '#f3efe0', '#d9cfee').userData.hideAt = 45;

  W.poi(8, 6, 'The sleeping disciples', 'Jesus asked Peter, James and John to stay awake with him. When he came back from praying, he found them asleep. Luke says they were worn out from grief.', 'Matt 26:37-45; Luke 22:45');
  W.poi(cx - 2, cz + 5, 'The olive-press cave', "Gethsemane most likely means 'oil press'. A cave beside today's garden held an olive press in ancient times. Some scholars think Jesus and his disciples sheltered here, and that this is where he was arrested.", 'Matt 26:36; John 18:1-2');
  W.poi(-22, 1, 'Across the Kidron valley', 'The Temple stood straight across the valley. It was Passover, when the moon is full, so its white walls would have been bright in the night. John says Jesus often came to this garden with his disciples.', 'John 18:1-2; Mark 14:26');
  W.start = { x: 20, z: 40, yaw: Math.PI + 0.5 }; W.center.set(-4, 2.5, 2); W.overviewDist = 34;
}
