// Four different places in Egypt: Memphis, Goshen, Rameses and Pithom. x is east, -z is north.
// Each has its own land, buildings and people; the shared pieces (pylons, statues, boats, vaults) come first.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, LIME = '#e6d9ba', MUD = '#a98c66', WHITE = '#efe8d8', BLUE = '#2d6f9e', RED = '#a8482f', OCHRE = '#cf9a3c', GREEN = '#4f8068', GRANITE = '#a9796a', WOOD = '#6b4a2f', DARK = '#1b1612';
const plain = (W, c, o) => W.mat(c, { kind: 'plain', rough: 0.7, ...o });
const V = (...a) => new THREE.Vector2(...a);

// ---------- shared pieces ----------
// a wall or tower whose faces lean inward toward the top, as Egyptian stone buildings do
function taper(W, w, h, d, col, x, y, z, lean = 0.1, solid = true) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 4, 1); g.translate(0, h / 2, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * t * h * lean); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * t * h * lean * 0.6); }
  g.computeVertexNormals(); W.add(g, col, x, y, z); if (solid) W.colliders.push({ x, z, hw: w / 2, hd: d / 2, rot: 0, top: y + h });
}
// the curved cornice along the top of Egyptian walls, striped in color when painted
function cornice(W, w, d, x, y, z, painted) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.08, 0.75, 0.6, 1.0); sh.lineTo(0.6, 1.25); sh.lineTo(-0.3, 1.25); sh.lineTo(-0.3, 0);
  const col = W.mat(LIME, { kind: 'plaster' });
  for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(sh, { depth: w + 1.1, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -(w + 1.1) / 2); g.rotateY(-s * Math.PI / 2); W.add(g, col, x, y, z + s * d / 2); }
  W.box(w + 1.1, 1.2, d, col, x, y, z); W.add(new THREE.CylinderGeometry(0.14, 0.14, w + 0.2, 8).rotateZ(Math.PI / 2), plain(W, painted ? RED : '#d2c39c'), x, y, z + d / 2 + 0.05);
  if (painted) { const n = Math.round(w / 0.8); for (let i = 0; i < n; i++) W.box(0.34, 0.85, 0.06, plain(W, [BLUE, RED, GREEN][i % 3]), x - w / 2 + (i + 0.5) * w / n, y + 0.16, z + d / 2 + 0.24); }
}
// outline of a striding king with raised arm, cut from a flat plate: for painted temple walls
function wallFigure(W, x, y, z, s, flip, crown, dress) {
  const put = (pts, col, dz = 0) => { const sh = new THREE.Shape(pts.map(([a, b]) => V(a * s * flip, b * s))); W.add(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), plain(W, col, { side: THREE.DoubleSide }), x, y, z + dz); };
  const skin = '#9c5236';
  put([[-0.95, 0], [-0.5, 0], [-0.5, 0.12], [-0.72, 0.16], [-0.3, 1.3], [-0.62, 1.3]], skin); put([[0.45, 0], [1.0, 0], [0.98, 0.1], [0.68, 0.16], [0.3, 1.3], [-0.05, 1.3]], skin); // legs
  put([[-0.66, 1.15], [0.62, 1.05], [0.3, 2.05], [-0.28, 2.05]], dress, 0.02); put([[-0.28, 2.0], [0.28, 2.0], [0.56, 2.95], [0.14, 3.08], [-0.14, 3.08], [-0.56, 2.95]], skin); // kilt, chest
  put([[0.3, 2.95], [0.56, 2.85], [1.2, 2.5], [1.25, 2.62], [0.6, 3.05]], skin); put([[-0.3, 2.95], [-0.56, 2.85], [-1.1, 3.3], [-0.72, 3.95], [-0.6, 3.9], [-0.88, 3.34]], skin); // arms
  put([[-0.24, 3.05], [0.2, 3.05], [0.22, 3.2], [0.34, 3.3], [0.24, 3.42], [0.2, 3.58], [-0.24, 3.58]], skin); put([[-0.34, 2.95], [-0.1, 2.95], [-0.02, 3.3], [0.05, 3.62], [-0.3, 3.62]], BLUE, 0.02); // head, headcloth
  put(crown ? [[-0.3, 3.58], [0.24, 3.58], [0.2, 3.9], [0.06, 4.35], [-0.08, 4.35], [-0.24, 3.9]] : [[-0.3, 3.58], [0.24, 3.58], [0.24, 3.74], [-0.3, 3.74]], crown ? '#efe7d2' : OCHRE, 0.02);
}
// two leaning towers with a gate between them; the way through is open
function pylon(W, x, z, o) {
  const { w, h, d, gap, painted, y = 0 } = o, col = painted ? W.mat('#eadfc2', { kind: 'plaster' }) : W.mat(LIME, { kind: 'ashlar' });
  for (const s of [-1, 1]) {
    const a = x + s * (gap / 2 + w / 2); taper(W, w, h, d, col, a, y, z, 0.07); cornice(W, w - h * 0.14, d - h * 0.084, a, y + h, z, painted);
    W.box(w + 0.3, 0.9, d + 0.3, W.mat('#8f8674', { kind: 'ashlar' }), a, y - 0.1, z);
    if (o.masts) for (const k of [-0.25, 0.25]) { // tall flagpoles standing in grooves, with pennants
      const mx = a + k * w, mz = z + d / 2 + 0.35, H = h * 1.32; W.cyl(0.12, 0.2, H, WOOD, mx, y, mz, 10); W.box(0.5, 0.4, 0.5, '#8f8674', mx, y, mz); W.cyl(0.16, 0.05, 0.35, plain(W, '#d8b04a', { metal: 0.6 }), mx, y + H, mz, 10);
      const g = new THREE.PlaneGeometry(2.4, 0.5, 10, 1); g.translate(1.2, 0, 0); const base = g.attributes.position.array.slice(), m = new THREE.Mesh(g, W.mat([RED, BLUE][k > 0 ? 1 : 0], { kind: 'cloth', side: THREE.DoubleSide })); m.position.set(mx, y + H - 0.5, mz); W.scene.add(m);
      W.anim.push(t => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = base[i * 3]; p.setZ(i, Math.sin(q * 2.6 - t * 5 + mx) * 0.16 * q * 0.5); p.setY(i, base[i * 3 + 1] * (1 - q * 0.25) + Math.sin(q * 2 - t * 4) * 0.05 * q); } p.needsUpdate = true; });
    }
    if (painted) { const tilt = h * 0.042; wallFigure(W, a, y + 1.4, z + d / 2 + 0.02 - tilt * 0.1, h / 6.2, -s, true, WHITE); for (const k of [0.95, h - 0.9]) W.box(w - 0.6 - k * 0.14, 0.24, 0.1, plain(W, [BLUE, RED][k > 2 ? 1 : 0]), a, y + k, z + d / 2 - k * 0.042); }
  }
  const gh = h * 0.74; for (const s of [-1, 1]) W.box(0.8, gh, d + 0.5, W.mat('#d8c9a2', { kind: 'ashlar' }), x + s * (gap / 2 - 0.3), y, z);
  W.box(gap + 1, 1.5, d + 0.4, W.mat('#d8c9a2', { kind: 'ashlar' }), x, y + gh, z); cornice(W, gap + 1, d + 0.4, x, y + gh + 1.5, z, painted);
  { const gy = y + gh + 0.75, gz = z + d / 2 + 0.24; W.add(new THREE.SphereGeometry(0.42, 18, 12).scale(1, 1, 0.3), plain(W, RED), x, gy, gz); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) W.box(1.25 - i * 0.25, 0.14, 0.06, plain(W, [BLUE, GREEN, OCHRE][i]), x + s * (0.95 - i * 0.08), gy + 0.14 - i * 0.16, gz, 0); } // winged sun over the gate
}
// a seated king carved from granite, hands on his knees
function seatedKing(W, x, z, s, rot, y = 0, col = GRANITE) {
  const m = W.mat(col, { kind: 'plaster', bump: 0.7 }), c = Math.cos(rot), q = Math.sin(rot), at = (g, a, b, d, mat = m) => W.add(g.scale(s, s, s), mat, x + (a * c + d * q) * s, y + b * s, z + (-a * q + d * c) * s, rot);
  const cap = (r, L) => new THREE.CapsuleGeometry(r, L, 6, 16), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  at(bx(2.0, 0.5, 2.9), 0, 0.25, 0.1); at(bx(1.5, 1.35, 1.35), 0, 1.15, -0.45); at(bx(1.5, 0.7, 0.3), 0, 2.1, -1.0); at(bx(0.7, 3.1, 0.3), 0, 2.2, -0.98);
  for (const e of [-1, 1]) {
    at(cap(0.21, 1.0), e * 0.3, 1.1, 0.72); at(bx(0.32, 0.2, 0.75), e * 0.3, 0.58, 0.95); at(cap(0.27, 0.85).rotateX(Math.PI / 2), e * 0.3, 1.86, 0.2); // shin, foot, thigh
    at(cap(0.15, 0.62).rotateZ(e * 0.14), e * 0.68, 2.72, -0.34); at(cap(0.13, 0.66).rotateX(Math.PI / 2 - 0.12), e * 0.56, 2.2, 0.14); at(bx(0.24, 0.1, 0.34), e * 0.45, 2.13, 0.62);
  }
  at(new THREE.LatheGeometry([[0.48, 0], [0.43, 0.3], [0.46, 0.65], [0.6, 1.05], [0.56, 1.22], [0.2, 1.34]].map(p => V(...p)), 22).scale(1, 1, 0.64), 0, 2.0, -0.4); at(bx(1.0, 0.24, 1.3), 0, 2.05, 0.05);
  kingHead(W, (g, a, b, d, mat) => at(g, a, b + 3.35, d - 0.36, mat), m, true);
  W.colliders.push({ x, z, hw: s, hd: s * 1.45, rot, top: y + 4 * s });
}
// striped royal headcloth with a calm face, false beard and, if asked, the tall double crown
function kingHead(W, at, m, crown) {
  at(new THREE.SphereGeometry(0.29, 22, 16).scale(0.9, 1.12, 0.95), 0, 0.3, 0.1);
  const sh = new THREE.Shape(); sh.moveTo(-0.3, 0.62); sh.quadraticCurveTo(0, 0.78, 0.3, 0.62); sh.quadraticCurveTo(0.42, 0.35, 0.62, 0.02); sh.lineTo(0.5, -0.42); sh.lineTo(0.26, -0.42); sh.lineTo(0.27, 0.45); sh.quadraticCurveTo(0, 0.56, -0.27, 0.45); sh.lineTo(-0.26, -0.42); sh.lineTo(-0.5, -0.42); sh.lineTo(-0.62, 0.02); sh.quadraticCurveTo(-0.42, 0.35, -0.3, 0.62);
  at(new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), 0, 0, -0.06); at(new THREE.SphereGeometry(0.36, 20, 14).scale(1, 1, 0.85), 0, 0.36, -0.1);
  at(new THREE.SphereGeometry(0.05, 10, 8).scale(0.8, 1.9, 1.2), 0, 0.28, 0.38); at(new THREE.SphereGeometry(0.08, 12, 8).scale(1.2, 0.4, 0.5), 0, 0.13, 0.35); at(new THREE.CylinderGeometry(0.07, 0.1, 0.42, 12), 0, -0.2, 0.3);
  for (const e of [-1, 1]) { at(new THREE.SphereGeometry(0.05, 12, 8).scale(1.3, 0.55, 0.5), e * 0.115, 0.35, 0.345); at(new THREE.SphereGeometry(0.06, 8, 8).scale(0.4, 1.3, 0.9), e * 0.29, 0.3, 0.12); at(new THREE.SphereGeometry(0.06, 10, 6).scale(1.5, 0.28, 0.5), e * 0.115, 0.43, 0.345); }
  if (crown) { at(new THREE.LatheGeometry([[0.3, 0], [0.34, 0.25], [0.42, 0.55], [0.3, 0.56], [0.27, 0.85], [0.13, 1.2], [0.16, 1.33], [0, 1.44]].map(p => V(...p)), 22), 0, 0.58, -0.06); at(new THREE.BoxGeometry(0.22, 0.75, 0.1), 0, 1.25, -0.42); }
}
function sphinx(W, x, z, s, rot, y = 0) {
  const m = W.mat('#d9c8a0', { kind: 'plaster', bump: 0.8 }), c = Math.cos(rot), q = Math.sin(rot), at = (g, a, b, d) => W.add(g.scale(s, s, s), m, x + (a * c + d * q) * s, y + b * s, z + (-a * q + d * c) * s, rot), cap = (r, L) => new THREE.CapsuleGeometry(r, L, 6, 16).rotateX(Math.PI / 2);
  at(new THREE.BoxGeometry(1.4, 0.7, 3.9), 0, 0.35, 0); at(cap(0.44, 1.6), 0, 1.15, -0.45); at(new THREE.SphereGeometry(0.5, 18, 12).scale(1, 1.15, 0.9), 0, 1.3, 0.55);
  for (const e of [-1, 1]) { at(cap(0.15, 1.5), e * 0.36, 0.88, 0.95); at(new THREE.SphereGeometry(0.42, 14, 10).scale(0.55, 0.95, 1.15), e * 0.42, 1.08, -1.05); at(cap(0.13, 0.6), e * 0.52, 0.85, -0.7); }
  kingHead(W, (g, a, b, d) => at(g, a, b + 1.75, d + 0.72), m, false); W.colliders.push({ x, z, hw: 0.75 * s, hd: 2 * s, rot, top: y + 2 * s });
}
function obelisk(W, x, z, h, y = 0) {
  const m = W.mat('#b07f6b', { kind: 'plaster', bump: 0.5 }), g = new THREE.CylinderGeometry(0.62, 0.95, h, 4); g.rotateY(Math.PI / 4); g.translate(0, h / 2, 0); W.add(g, m, x, y + 0.8, z); W.box(2.3, 0.9, 2.3, m, x, y - 0.1, z, 0, true);
  const t = new THREE.ConeGeometry(0.62, 1.3, 4); t.rotateY(Math.PI / 4); W.add(t, plain(W, '#e0bd62', { metal: 0.5, rough: 0.35 }), x, y + h + 1.45, z);
  for (let i = 0; i < 9; i++) { const k = (i + 0.7) / 10; W.box(0.34 - (i % 3) * 0.07, 0.3 + (i % 2) * 0.25, 0.05, plain(W, '#7d5346'), x, y + 0.8 + h * k, z + 0.672 - k * 0.235 + 0.01); }
}
// columns shaped like bundles of papyrus or closed lotus buds, painted near the top
function lotusColumns(W, list, r, h, painted) {
  const P = (pts, col, kind = 'plaster') => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => V(a * r, b * h)), 20); for (const [x, y, z] of list) W.add(g, W.mat(col, { kind }), x, y, z); };
  P([[1.5, 0], [1.5, 0.03], [1.3, 0.045], [0.8, 0.046]], '#cdbd98'); P([[0.82, 0.045], [1, 0.12], [0.98, 0.3], [0.84, 0.74]], '#e6d8b4'); P([[0.86, 0.74], [0.86, 0.8]], painted ? BLUE : '#d6c69c');
  P([[0.84, 0.8], [1.2, 0.84], [1.16, 0.9], [0.84, 0.965]], painted ? GREEN : '#e6d8b4'); for (const [x, y, z] of list) { W.box(r * 1.7, h * 0.036, r * 1.7, '#dccda6', x, y + h * 0.964, z); W.colliders.push({ x, z, r: r + 0.05, top: y + h, bottom: y }); }
}
// a straight mudbrick or plastered wall between two points, with shallow upright niches and a rounded top
function longWall(W, x0, z0, x1, z1, h, t, col, niches = true) {
  const L = Math.hypot(x1 - x0, z1 - z0), rot = -Math.atan2(z1 - z0, x1 - x0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  W.box(L, h, t, col, x, -0.2, z, rot, true); W.box(L, 0.35, t + 0.25, col, x, h - 0.25, z, rot);
  if (niches) for (let i = 0, n = Math.floor(L / 5); i < n; i++) { const k = -L / 2 + (i + 0.5) * L / n; W.box(2.6, h - 0.3, t + 0.7, col, x + ux * k, 0, z + uz * k, rot); }
}
const ringOf = (W, x0, x1, z0, z1, h, t, col, gates) => { // gates: [side, middle, width]
  for (const [side, a, b, f] of [['n', x0, x1, k => [k, z0]], ['s', x0, x1, k => [k, z1]], ['w', z0, z1, k => [x0, k]], ['e', z0, z1, k => [x1, k]]]) {
    let p = a; for (const g of gates.filter(g => g[0] === side).sort((u, v) => u[1] - v[1])) { longWall(W, ...f(p), ...f(g[1] - g[2] / 2), h, t, col); p = g[1] + g[2] / 2; } longWall(W, ...f(p), ...f(b), h, t, col);
  }
};
// a long store room with a rounded brick roof, door on the +z end
function vault(W, x, z, w, L, h, col, y = 0) {
  const sh = new THREE.Shape(), n = 14; sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, h); for (let i = 1; i <= n; i++) { const a = Math.PI - i / n * Math.PI; sh.lineTo(Math.cos(a) * w / 2, h + Math.sin(a) * w * 0.42); } sh.lineTo(w / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2); W.add(g, col, x, y - 0.2, z); W.colliders.push({ x, z, hw: w / 2, hd: L / 2, rot: 0, top: y + h });
  W.box(1.3, 2.1, 0.12, DARK, x, y, z + L / 2 + 0.03); W.box(1.9, 0.26, 0.3, WOOD, x, y + 2.1, z + L / 2 + 0.06); for (const s of [-1, 1]) W.box(0.28, 2.1, 0.22, W.mat('#e0d3b4', { kind: 'plaster' }), x + s * 0.78, y, z + L / 2 + 0.05); W.box(0.5, 0.3, 0.1, DARK, x, y + h + 0.15, z + L / 2 + 0.03);
}
// a beehive grain silo, filled from the top and emptied at the foot
function silo(W, x, z, r, h, col = '#d9ccb0') { W.add(new THREE.LatheGeometry([[r, -0.3], [r, h * 0.3], [r * 0.9, h * 0.58], [r * 0.62, h * 0.83], [r * 0.26, h * 0.97], [r * 0.24, h * 1.02], [0, h * 1.02]].map(p => V(...p)), 24), W.mat(col, { kind: 'plaster' }), x, W.gy(x, z), z); W.box(0.7, 0.8, 0.14, WOOD, x, W.gy(x, z) + 0.3, z + r + 0.01); W.colliders.push({ x, z, r: r + 0.1 }); }
const heap = (W, x, z, r, h, col) => W.add(new THREE.LatheGeometry([[r, -0.1], [r * 0.75, h * 0.35], [r * 0.35, h * 0.82], [0, h]].map(p => V(...p)), 14), W.mat(col, { kind: 'ground' }), x, W.gy(x, z), z);
// papyrus reeds: tall stems with feathery heads, drawn as one batch
export function papyrus(W, spots) {
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const stems = [], heads = []; // one clump of leaning stems, each with a feathery tuft of fine rays
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, r = 0.12 * Math.sqrt(k), h = 1.7 + (k * 37 % 10) / 10, lean = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16)).setPosition(Math.sin(a) * r, 0, Math.cos(a) * r);
    stems.push(new THREE.CylinderGeometry(0.014, 0.026, h, 4, 1, true).translate(0, h / 2, 0).applyMatrix4(lean));
    for (let i = 0; i < 9; i++) { const b = i * 0.7 + k, t = 0.35 + (i % 3) * 0.35; heads.push(new THREE.PlaneGeometry(0.035, 0.5).translate(0, 0.25, 0).rotateX(t).rotateY(b).translate(0, h, 0).applyMatrix4(lean)); }
  }
  const stem = mergeGeometries(stems), head = mergeGeometries(heads);
  for (const [geo, col] of [[stem, '#6f8d45'], [head, '#93a552']]) { const im = new THREE.InstancedMesh(geo, W.mat(col, { kind: 'leaf', side: THREE.DoubleSide }), spots.length); spots.forEach(([x, z, s], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, W.gy(x, z) - 0.1, z), q.setFromAxisAngle(up, i * 2.4), new THREE.Vector3(s, s, s)))); im.userData.hideAt = 110; im.castShadow = false; W.scene.add(im); }
}
// a river boat with upturned ends; sail: a square of linen on a mast
function nileBoat(W, x, z, rot, s, sail, y) {
  const sh = new THREE.Shape(); sh.moveTo(-4.6, 1.35); sh.quadraticCurveTo(-3.2, 0.05, 0, -0.1); sh.quadraticCurveTo(3.2, 0.05, 5, 1.75); sh.quadraticCurveTo(3, 0.75, 0, 0.6); sh.quadraticCurveTo(-3, 0.62, -4.6, 1.35);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -0.85); const c = Math.cos(rot), q = Math.sin(rot), at = (geo, a, b, d, col) => W.add(geo.scale(s, s, s), col, x + (a * c + d * q) * s, y + b * s, z + (-a * q + d * c) * s, rot);
  at(g, 0, -0.1, 0, W.mat('#9a7040', { kind: 'wood' })); at(new THREE.BoxGeometry(1.9, 1.0, 1.4), -1.5, 1.1, 0, W.mat('#c8ad6c', { kind: 'cloth' }));
  if (sail) { at(new THREE.CylinderGeometry(0.06, 0.09, 6.4, 8), 0.5, 3.6, 0, WOOD); const p = new THREE.PlaneGeometry(4.2, 3.6, 8, 6), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.5 * Math.cos(a.getX(i) / 2.1 * 1.5) * Math.cos(a.getY(i) / 1.8 * 1.2)); p.computeVertexNormals(); p.rotateY(Math.PI / 2); at(p, 0.6, 4.7, 0, W.mat('#efe6cf', { kind: 'cloth', side: THREE.DoubleSide })); for (const h of [2.9, 6.5]) at(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 6).rotateX(Math.PI / 2), 0.5, h, 0, WOOD); }
}
export function chariot(W, x, z, rot) {
  const c = Math.cos(rot), q = Math.sin(rot), at = (g, a, b, d, col) => W.add(g, col, x + a * c + d * q, W.gy(x, z) + b, z - a * q + d * c, rot), gold = plain(W, '#c99a45', { metal: 0.35, rough: 0.45 });
  for (const e of [-1, 1]) { at(new THREE.TorusGeometry(0.48, 0.035, 8, 28).rotateY(Math.PI / 2), e * 0.78, 0.5, 0, WOOD); at(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10).rotateZ(Math.PI / 2), e * 0.78, 0.5, 0, gold); for (let i = 0; i < 3; i++) at(new THREE.CylinderGeometry(0.018, 0.018, 0.94, 6).rotateX(i * Math.PI / 3), e * 0.78, 0.5, 0, WOOD); }
  at(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8).rotateZ(Math.PI / 2), 0, 0.5, 0, WOOD); at(new THREE.BoxGeometry(0.95, 0.06, 0.6), 0, 0.62, 0.18, W.mat('#a98a52', { kind: 'cloth' }));
  const body = new THREE.CylinderGeometry(0.48, 0.46, 0.72, 18, 3, true, -Math.PI / 2, Math.PI); at(body, 0, 1.0, 0.2, W.mat(RED, { kind: 'plain', side: THREE.DoubleSide })); at(new THREE.TorusGeometry(0.48, 0.03, 8, 20, Math.PI).rotateX(Math.PI / 2), 0, 1.37, 0.2, gold);
  at(new THREE.CylinderGeometry(0.03, 0.04, 2.3, 8).rotateX(Math.PI / 2 - 0.17), 0, 0.8, 1.55, WOOD); at(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8).rotateZ(Math.PI / 2), 0, 1.0, 2.65, gold); W.colliders.push({ x, z, r: 0.9 });
}
// whitewashed townhouses on a street grid, skipping reserved ground
function townBlocks(W, x0, x1, z0, z1, step, walls, skip) {
  for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) {
    if (skip(x, z) || W.r() < 0.12) continue; const w = W.rand(0.58, 0.76) * step, d = W.rand(0.58, 0.76) * step, h = W.r() < 0.35 ? W.rand(5, 6) : W.rand(2.8, 3.5), rot = W.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]); // some have two floors
    W.house(x, z, w, d, h, walls, '#cfc2a2', rot, { parapet: true, ladder: W.r() < 0.25 });
    if (W.r() < 0.5) { const a = x + W.rand(-1, 1), b = z; W.box(2.2, 0.08, 1.8, W.mat(W.pick(['#d8c48e', '#b9603f', '#e9dfc6']), { kind: 'cloth' }), a, W.gy(x, z) + h + 2.2, b); for (const [i, j] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) W.cyl(0.04, 0.04, 2.0, WOOD, a + i, W.gy(x, z) + h + 0.3, b + j, 5); } // shade on the roof
  }
}
// flat rows of mud bricks drying in the sun, drawn as one batch
function bricks(W, x, z, nx, nz) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), W.mat('#8c6e4e', { kind: 'ground' }), nx * nz), m = new THREE.Matrix4(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x + i * 0.62, b = z + j * 0.36; m.makeTranslation(a, W.gy(a, b) + 0.07, b); im.setMatrixAt(i * nz + j, m); } im.receiveShadow = true; im.userData.hideAt = 90; W.scene.add(im); }
function brickStack(W, x, z, rot = 0) { for (let r = 0; r < 5; r++) W.box(2.6 - r * 0.16, 0.19, 1.1, W.mat(r % 2 ? '#8c6e4e' : '#987a58', { kind: 'brick' }), x, W.gy(x, z) + r * 0.2, z, rot, r === 0); }
// the yard where bricks were made: mud pit, straw, rows of drying bricks and people at work
function brickyard(W, x, z, P, look, size = 1) {
  W.add(new THREE.CircleGeometry(4.2, 28).rotateX(-Math.PI / 2), W.mat('#5c4632', { kind: 'plain', rough: 0.25 }), x, W.gy(x, z) + 0.06, z); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; W.add(new THREE.SphereGeometry(0.55, 8, 6).scale(1, 0.45, 1), '#7a5f42', x + Math.cos(a) * 4.3, W.gy(x, z), z + Math.sin(a) * 4.3); }
  heap(W, x - 7, z - 2, 2.1, 1.7, '#d9bd6a'); heap(W, x - 8.5, z + 2.5, 1.6, 1.2, '#d9bd6a'); heap(W, x + 1, z - 7, 1.8, 1.1, '#6e553b');
  for (let k = 0; k < 2 * size; k++) bricks(W, x + 7 + (k % 2) * 11, z - 6 + Math.floor(k / 2) * 8, 14, 16); for (let i = 0; i < 4; i++) brickStack(W, x + 8 + i * 5, z + 2.5 + (size > 1 ? 10 : 0));
  const man = o => look(W, 'israelite', { robe: W.pick(['#c9b79a', '#a68d6c', '#7b6a57']), head: W.pick(['scarf', 'bare']), ...o });
  P(x - 2, z + 5.4, { name: 'Brickmaker', behavior: 'work', look: man(), lines: ['The same number of bricks as before, and now we gather our own straw!'], note: 'Exod 5:10-14.' });
  P(x + 5.4, z - 4, { name: 'Hebrew worker', behavior: 'work', look: man(), lines: ['Press the mud into the mold, lift it off, and start the next one. All day, every day.'], note: 'Exod 1:14: they made their lives bitter with hard work in mortar and brick.' });
  P(x - 6, z + 4, { name: 'Straw gatherer', behavior: 'walk', path: [[x - 6, z + 4], [x - 24, z + 20]], look: man({ carry: 'basket' }), lines: ['They give us no straw now. I have to find stubble in the fields.'], note: 'Exod 5:12.' });
  P(x + 5, z + 5.5, { name: 'Taskmaster', behavior: 'stand', look: look(W, 'egypt', { carry: 'staff' }), lines: ["Faster! The king's store city will not build itself."], note: 'Exod 1:11: they set taskmasters over them.' });
}
const townsfolk = (W, P, look, n, box, lines, note) => { for (let i = 0; i < n; i++) P(W.rand(box[0], box[1]), W.rand(box[2], box[3]), { name: 'Townsperson', behavior: 'wander', radius: 24, look: look(W, 'egypt', { female: W.r() < 0.5 }), lines, note }); };
const setup = (W, c) => { for (const k of [WHITE, '#e4dccb', '#dcc9a4', '#cfc2a2']) W.kinds[k] = 'plaster'; W.sky(...(c.sky || ['#8fbde0', '#f3ead8', '#efe6d4', 200, 1900])); W.lights('#fff2d0', '#d8e6f0', '#b8a070'); if (c.water !== undefined) W.water(c.water, '#4d8a8a', 6000); W.makeGround(W.groundColors(...c.ground)); };

// ---------- Memphis ----------
// The old capital on the west bank: a white-walled enclosure, a temple of Ptah, a busy harbor, and pyramids on the desert edge.
export function buildMemphis(W, o, look) {
  W.groundFn = (x, z) => -4.5 * ss(103, 122, x) + 0.6 * Math.sin(x * 0.03) * Math.sin(z * 0.027) * ss(150, 220, Math.hypot(x, z)) + Math.max(0, -250 - x) * 0.09;
  setup(W, { water: -1.6, ground: ['#8f9656', '#a9a165', '#c9b68a'] }); W.horizon('#dcc79c', 1500, 3200, 10, 55, [[0, 1.2, 0.1]]);
  const street = W.mat('#c3ad84', { kind: 'ground' }); W.box(200, 0.3, 9, street, -2, -0.27, 42); W.box(9, 0.3, 120, street, -60, -0.27, 90);
  // pyramids already centuries old: the stepped one at Saqqara and smooth ones beyond, along the western skyline
  const pale = W.mat('#d9c596', { kind: 'plaster' }); for (let i = 0; i < 6; i++) { const s = 62 - i * 9; W.box(s, 10.5, s * 0.88, pale, -900, 30 + i * 9.4, -60); } W.box(150, 9, 110, W.mat('#e3d4ab', { kind: 'plaster' }), -900, 24, -60);
  for (const [x, z, s, h] of [[-960, -250, 52, 36], [-1010, 150, 60, 42], [-1180, 560, 120, 88], [-1120, 760, 110, 80], [-1250, -900, 130, 104], [-1290, -1060, 128, 100]]) { const g = new THREE.ConeGeometry(s * 0.72, h, 4); g.rotateY(Math.PI / 4); W.add(g, pale, x, 26 + h / 2, z); }
  // the White Wall
  const white = W.mat('#f3eee2', { kind: 'plaster' }); ringOf(W, -165, 35, -130, 24, 9, 3.6, white, [['s', -60, 12], ['e', -20, 8]]);
  for (const s of [-1, 1]) { taper(W, 7, 12.5, 7.5, white, -60 + s * 9, -0.2, 24, 0.03); W.box(7, 0.7, 7.4, white, -60 + s * 9, 12.2, 24); W.box(7.4, 1, 7.9, W.mat('#8f8674', { kind: 'rubble' }), -60 + s * 9, -0.1, 24); W.box(4, 11, 6, white, 35, 0, -20 + s * 6, 0, true); }
  W.box(11.4, 0.7, 2.6, WOOD, -60, 8, 24); W.poi(-60, 34, 'The White Wall', 'Memphis was first called the White Wall, a name as old as the kings of Egypt. Its fortress and palace were whitewashed mudbrick. The prophets later called the city Noph.', 'Isa 19:13; Jer 46:19');
  // temple of Ptah, modest in this early age: a limestone gate, an open court with lotus columns, and a shrine behind
  const pave = W.mat('#d8caa4', { kind: 'paving' }); W.box(40, 0.4, 84, pave, -60, -0.34, -60); pylon(W, -60, -38, { w: 13, h: 12, d: 5, gap: 5 });
  const stone = W.mat(LIME, { kind: 'ashlar' }); for (const s of [-1, 1]) { W.box(1.6, 6.5, 52, stone, -60 + s * 16, -0.2, -66, 0, true); W.box(1.9, 0.4, 52, stone, -60 + s * 16, 6.2, -66); } W.box(33.6, 6.5, 1.6, stone, -60, -0.2, -92, 0, true);
  const cols = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cols.push([-60 + s * 10.5, 0, -47 - i * 5.5]); lotusColumns(W, cols, 0.72, 5.6, true); for (const s of [-1, 1]) { W.box(1.6, 0.7, 24.5, stone, -60 + s * 10.5, 5.6, -58); W.box(6.6, 0.4, 24.5, stone, -60 + s * 13, 6.3, -58); }
  taper(W, 20, 8.5, 15, stone, -60, -0.1, -82, 0.03); cornice(W, 19.4, 14.6, -60, 8.3, -82, true); W.box(3, 5, 0.3, DARK, -60, 0, -74.5); W.box(4.4, 0.8, 0.8, stone, -60, 5, -74.4); for (const s of [-1, 1]) { W.box(0.7, 5, 0.8, stone, -60 + s * 1.85, 0, -74.4); sphinx(W, -60 + s * 5.5, -27, 1, 0); }
  W.box(1.8, 1.1, 1.8, stone, -60, 0, -66, 0, true); W.poi(-60, -44, 'Temple of Ptah', 'Memphis was the city of Ptah, whom the Egyptians honored as the maker of all things and patron of craftsmen. One of his temple names, Hut-ka-Ptah, is widely thought to be where the word Egypt comes from.', 'Exod 12:12; Ezek 30:13');
  // the palace beside it, and granaries
  W.box(44, 7, 30, white, -128, -0.2, -76, 0, true); W.box(44.8, 0.5, 30.8, '#cfc2a2', -128, 6.8, -76); W.box(20, 9.5, 14, white, -134, 0, -80); W.box(20.7, 0.4, 14.7, '#cfc2a2', -134, 9.5, -80); for (let i = 0; i < 9; i++) W.box(1.1, 1.3, 0.16, DARK, -146 + i * 4.5, 4.3, -60.9);
  W.box(3, 4.2, 0.2, WOOD, -128, 0, -60.85); { const c = []; for (let i = 0; i < 6; i++) c.push([-140.5 + i * 5, 0, -56]); lotusColumns(W, c, 0.42, 4.6, true); W.box(30, 0.5, 6, white, -128, 4.6, -58); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) silo(W, -4 + i * 8, -100 + j * 9, 3.1, 6.4); W.poi(8, -70, 'Granaries', 'Beehive silos like these held the harvest. Workers climbed up to pour grain in at the top and opened a small hatch below to take it out. Joseph stored grain in the cities against seven years of famine.', 'Gen 41:47-49');
  for (let i = 0; i < 6; i++) { heap(W, -2 + i * 5, -72 + (i % 2) * 3, 0.9, 0.8, '#d6b65c'); } P0(W, look);
  // town between the wall and the river
  townBlocks(W, 48, 86, -120, 30, 12.5, [WHITE, '#e4dccb', '#dcc9a4'], (x, z) => Math.abs(z + 20) < 8); townBlocks(W, -150, 84, 58, 150, 12.5, [WHITE, '#e4dccb', '#dcc9a4', '#c4a57c'], (x, z) => Math.abs(x + 60) < 10);
  // harbor: a stone quay with steps, jars and boats
  W.box(8, 4, 190, W.mat('#c9b88f', { kind: 'ashlar' }), 101, -3.85, 10); W.surfaces.push({ x: 101, z: 10, hw: 4, hd: 95, y: 0.15 }); for (let i = 0; i < 5; i++) { nileBoat(W, 112 + (i % 2) * 2, -66 + i * 34, Math.PI / 2 + 0.06 * (i - 2), 1.15, i % 2 === 0, -1.5); W.cyl(0.2, 0.24, 1.1, WOOD, 104, 0, -60 + i * 34, 8); W.box(6, 0.12, 0.9, WOOD, 108, 0.02, -64 + i * 34); }
  for (let i = 0; i < 4; i++) nileBoat(W, 190 + i * 55, -160 + i * 95, 1.3 + i * 0.3, 1.3, true, -1.5); for (let i = 0; i < 26; i++) W.jar(98 + W.rand(-1.6, 1), W.rand(-70, 90), 1.2);
  for (let i = 0; i < 5; i++) W.stall(20 + i * 13, 48.5, Math.PI, ['#b5462f', '#d2a24a', '#3d6a8a', '#e2d7bd', '#7a3f6d'][i]); W.poi(92, 42, 'The Nile harbor', 'The Nile was the highway of Egypt. Boats drifted north with the current and sailed south with the wind, bringing grain, stone and timber to the quays of Memphis.', 'Gen 41:1-3');
  W.poi(-60, 118, 'Pyramids on the skyline', 'Look west. The step pyramid of King Djoser at Saqqara and the pyramids near it were already hundreds of years old when Abraham came to Egypt.', 'Gen 12:10');
  for (let i = 0; i < 34; i++) { const z = W.rand(-230, 230); W.tree('palm', z > 155 || z < -135 ? W.rand(-180, 92) : W.rand(90, 95), z); } { const s = []; for (let i = 0; i < 260; i++) { const z = W.r() < 0.5 ? W.rand(108, 260) : W.rand(-260, -90); s.push([W.rand(104, 114), z, W.rand(0.8, 1.3)]); } papyrus(W, s); }
  const P = (x, z, s) => W.npc(x, z, s);
  P(-56, -20, { name: 'Priest of Ptah', behavior: 'walk', path: [[-56, -20], [-58, 20]], look: look(W, 'egypt', { head: 'bare' }), lines: ['The river rises by the will of the gods. This year the flood was good.'], note: 'Egypt depended on the yearly Nile flood (Gen 41).' });
  P(98, 20, { name: 'Fisherman', behavior: 'work', look: look(W, 'egypt'), lines: ['Fish, papyrus, reeds for baskets. The river gives everything.'], note: 'Papyrus reeds grew thick along the Nile.' });
  P(97, -30, { name: 'Boatman', behavior: 'walk', path: [[97, -30], [97, 60]], look: look(W, 'egypt', { carry: 'jar' }), lines: ['North with the current, south with the wind. A boat is never idle on this river.'], note: 'The Nile flows north, while the wind mostly blows south.' });
  townsfolk(W, P, look, 9, [-40, 90, 38, 46], ['The Asiatic herdsmen in the east graze their flocks by the delta marshes.', "The grain in the king's storehouses fed the whole world in the famine."], 'Gen 46:34; Gen 41:57.'); for (let i = 0; i < 3; i++) P(40 + i * 9, 43, { animal: 'donkey', behavior: 'graze', radius: 4 });
  W.noPlants = (x, z) => x > -165 && x < 106 && z > -130 && z < 156; W.start = { x: -60, z: 78, yaw: Math.PI }; W.center.set(-30, 0, -20); W.overviewDist = 290;
}
const P0 = (W, look) => { W.npc(3, -66, { name: 'Scribe', behavior: 'stand', look: look(W, 'egypt', { carry: 'scroll' }), lines: ['So many sacks in, so many sacks out. Nothing leaves the granary until I write it down.'], note: 'Gen 41:49: Joseph stored up grain until they stopped measuring it.' }); W.npc(12, -64, { name: 'Grain carrier', behavior: 'walk', path: [[12, -64], [28, -24]], look: look(W, 'egypt', { carry: 'basket' }), lines: ['Up the ladder, pour it in, down again. My back knows every silo by name.'], note: 'Models found in Egyptian tombs show granary workers carrying sacks.' }); };

// ---------- Goshen ----------
// Green delta pasture with a winding branch of the Nile, herds, tents, and houses built the way people built them in Syria and Canaan.
export function buildGoshen(W, o, look) {
  const river = z => 92 + Math.sin(z * 0.016) * 22 + Math.sin(z * 0.041) * 7, side = z => -128 + Math.sin(z * 0.02 + 2) * 18, mound = (x, z) => 1.6 * ss(74, 48, Math.hypot(x - 6, (z + 6) * 1.1));
  W.groundFn = (x, z) => mound(x, z) + 0.5 * Math.sin(x * 0.035 + 1) * Math.sin(z * 0.03) * ss(60, 90, Math.hypot(x, z)) - 3.6 * ss(17, 9, Math.abs(x - river(z))) - 2.8 * ss(8, 3.5, Math.abs(x - side(z)));
  setup(W, { sky: ['#86bbe0', '#eef0e2', '#e6ecdc', 200, 1900], water: -1.3, ground: ['#6f8f45', '#8aa256', '#a8a866'] }); W.horizon('#9aa878', 1500, 3200, 4, 16);
  const mudB = W.mat('#b2956b', { kind: 'brick' }), plast = ['#d4bd92', '#c9ae80', '#dccba6'];
  // a house of Syrian plan: a long middle room with smaller rooms on both sides
  const middleHouse = (x, z, big) => { const y = W.gy(x, z), w = big ? 12.3 : 9, d = big ? 9.9 : 7.5, c = W.pick(plast); W.box(w * 0.4, 4.7, d, c, x, y - 0.4, z, 0, true); W.box(w * 0.4 + 0.3, 0.3, d + 0.3, '#8a7357', x, y + 4.3, z); for (const s of [-1, 1]) { W.box(w * 0.3, 3.3, d - 0.6, c, x + s * w * 0.35, y - 0.4, z, 0, true); W.box(w * 0.3 + 0.25, 0.28, d - 0.3, '#8a7357', x + s * w * 0.35, y + 2.9, z); W.box(0.4, 0.4, 0.1, DARK, x + s * w * 0.35, y + 2, z + d / 2 - 0.27); }
    W.box(1.3, 2.1, 0.14, DARK, x, y, z + d / 2 + 0.02); W.box(1.9, 0.24, 0.3, WOOD, x, y + 2.1, z + d / 2 + 0.08); for (const s of [-1, 1]) W.box(0.5, 0.35, 0.12, DARK, x + s * 1.2, y + 3.4, z + d / 2 + 0.02); W.jar(x + w * 0.3, z + d / 2 + 1, 1.1); W.cyl(0.35, 0.5, 0.7, '#8e6e4e', x - w * 0.34, y - 0.05, z + d / 2 + 1.5, 10); };
  for (const [x, z, b] of [[6, -14, 1], [-16, -8, 0], [28, -6, 0], [-9, -32, 0], [24, -30, 1], [-30, -26, 0], [44, -22, 0], [-26, 16, 0], [34, 18, 0], [4, -50, 0], [-4, 32, 0], [20, 36, 0]]) middleHouse(x, z, b);
  for (const [x0, z0, x1, z1] of [[-3, -2, 1, -2], [10, -2, 15, -2], [-3, -2, -3, -20], [15, -2, 15, -20], [-22, 24, -12, 24], [28, 26, 40, 26]]) W.fence(x0, z0, x1, z1, W.mat('#b2956b', { kind: 'brick' }), 1.5);
  W.poi(6, 4, 'A house from home', "At Tell el-Dab'a in the delta, archaeologists dug up houses built the way people built them in Syria, with a long middle room between smaller rooms. Settlers from Canaan and Syria lived here. The Bible calls the area Goshen.", 'Gen 46:28-34; Gen 47:27');
  for (const [x, z] of [[-34, 2], [-38, 4.5], [46, 2], [50, 0]]) { const g = new THREE.CylinderGeometry(1.1, 1.1, 3, 14, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); g.rotateX(0); const h = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1.15, 1.0, 1.9); W.add(h, mudB, x, W.gy(x, z) - 0.1, z); W.box(0.9, 0.9, 0.3, '#8f8674', x, W.gy(x, z) - 0.1, z + 1.8); W.colliders.push({ x, z, r: 1.6 }); g.dispose(); }
  W.poi(-36, 9, 'Graves beside the houses', 'Families here buried their dead close to home in small brick tombs, a custom from Canaan rather than Egypt. Some had donkeys buried at the entrance. Jacob asked not to be buried in Egypt but with his fathers.', 'Gen 47:29-31');
  // the family's tents and animals on the open pasture
  for (const [x, z, r, w] of [[-62, 52, 0.3, 9], [-76, 64, -0.2, 7.5], [-50, 70, 0.8, 7], [-84, 44, 0.9, 7], [-66, 82, -0.5, 7]]) W.tent(x, z, r, w, 4, 2.3); W.cyl(0.9, 1, 0.14, '#4b433c', -64, W.gy(-64, 61), 61, 14); for (let i = 0; i < 9; i++) W.rock(-64 + Math.cos(i * 0.7) * 1.2, 61 + Math.sin(i * 0.7) * 1.2, 0.24);
  W.poi(-58, 60, 'The tents of Jacob’s family', 'Jacob came with his sons, their families, flocks and herds. Joseph settled them here because shepherds were not welcome among the Egyptians, and because the land was good for grazing.', 'Gen 46:31-34; Gen 47:1-6, 11');
  W.flock(-95, 20, 14); W.flock(-40, 100, 12); W.flock(-80, -60, 14, ['sheep', 'sheep', 'sheep', 'goat']); W.flock(50, 90, 9, ['goat', 'goat', 'sheep']); for (const [x, z] of [[-54, 46], [-70, 50], [14, 12], [38, -10], [-20, 4]]) W.npc(x, z, { animal: 'donkey', behavior: 'graze', radius: 5 });
  // a fold of reeds, a well, garden plots with water channels
  for (let i = 0; i < 22; i++) { const a = 0.4 + i / 22 * 5.6; W.cyl(0.07, 0.09, 1.5, WOOD, -95 + Math.cos(a) * 15, W.gy(-95 + Math.cos(a) * 15, 20 + Math.sin(a) * 15) - 0.1, 20 + Math.sin(a) * 15, 6); const b = a + 0.127; W.box(4, 0.95, 0.12, W.mat('#a89a5a', { kind: 'cloth' }), -95 + Math.cos(b) * 15, W.gy(-95 + Math.cos(b) * 15, 20 + Math.sin(b) * 15) + 0.05, 20 + Math.sin(b) * 15, -b - Math.PI / 2); }
  W.well(-6, 12); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = 52 + i * 5.4 - 3, z = 34 + j * 5; if (Math.abs(x - river(z)) < 19) continue; W.box(4.6, 0.3, 4.2, W.mat('#6a523a', { kind: 'ground' }), x, W.gy(x, z) - 0.12, z); for (let k = 0; k < 4; k++) W.box(4.1, 0.42, 0.28, W.mat(['#5f8a3c', '#7a9a48'][k % 2], { kind: 'leaf' }), x, W.gy(x, z) + 0.15, z - 1.5 + k); }
  const s = []; for (let i = 0; i < 900; i++) { const z = W.rand(-260, 260), k = W.r() < 0.7, e = W.pick([-1, 1]); s.push([(k ? river(z) : side(z)) + e * (k ? W.rand(10.5, 15.5) : W.rand(3.6, 7)), z, W.rand(0.75, 1.3)]); } papyrus(W, s);
  nileBoat(W, river(20), 20, Math.PI / 2 - 0.2, 0.9, true, -1.2); nileBoat(W, river(-70) - 2, -70, Math.PI / 2 + 0.3, 0.8, false, -1.2); nileBoat(W, river(130), 130, Math.PI / 2, 0.9, true, -1.2); W.poi(68, 12, 'A branch of the Nile', 'Here the Nile split into branches that ran to the sea. Papyrus marsh, fish and wet black soil made the delta the best grazing in Egypt.', 'Gen 47:6; Num 11:5');
  for (let i = 0; i < 40; i++) { const z = W.rand(-240, 240); W.tree(W.r() < 0.6 ? 'palm' : 'tamarisk', river(z) + W.pick([-1, 1]) * W.rand(19, 34), z); } for (const [x, z] of [[-14, 6], [18, 8], [-38, -12], [-54, 36], [52, -40]]) W.tree('fig', x, z, 1.2);
  const P = (x, z, q) => W.npc(x, z, q), isr = q => look(W, 'israelite', q);
  P(-60, 57, { name: "One of Jacob's sons", behavior: 'stand', look: isr({ head: 'scarf', robe: '#8e3b2e', carry: 'staff' }), lines: ['We told Pharaoh the truth. We are shepherds, as our fathers were.'], note: 'Gen 47:3.' });
  P(-86, 30, { name: 'Shepherd', behavior: 'walk', path: [[-86, 30], [-76, -40]], look: isr({ head: 'scarf', carry: 'staff' }), lines: ['There is no grass left in Canaan. Here the sheep stand in it up to their knees.'], note: 'Gen 47:4: the famine was severe in Canaan.' }); P(-57, 65, { name: 'Woman at the tents', behavior: 'work', look: isr({ female: true }), lines: ['Seventy of us came down from Canaan. Now there is a new baby in every tent.'], note: 'Gen 46:27; Gen 47:27.' });
  P(10, 2, { name: 'Settler from Canaan', behavior: 'stand', look: look(W, 'canaanite'), lines: ['My grandfather came from Canaan to trade. He built this house the way they build at home.'], note: "Based on finds at Tell el-Dab'a." }); P(-4, 15, { name: 'Girl at the well', behavior: 'work', look: look(W, 'canaanite', { female: true, carry: 'jar' }), lines: ['The river water is brown this month. Well water is better.'], note: 'The Nile ran muddy in flood season.' });
  P(70, -20, { name: 'Egyptian official', behavior: 'walk', path: [[70, -20], [56, 20]], look: look(W, 'egypt', { carry: 'staff' }), lines: ["Some of these men look after the king's own cattle now."], note: "Gen 47:6: Pharaoh asks Joseph to put able men in charge of his livestock." });
  W.start = { x: -60, z: 98, yaw: Math.PI }; W.center.set(-10, 0, 10); W.overviewDist = 240;
}

// ---------- Rameses ----------
// The royal city of the delta: painted temple with colossal statues, a palace with blue tiles, stables and chariots, and brickyards.
export function buildRameses(W, o, look) {
  W.groundFn = (x, z) => -4.5 * ss(134, 152, x) + 0.5 * Math.sin(x * 0.03) * Math.sin(z * 0.027) * ss(190, 260, Math.hypot(x, z));
  setup(W, { water: -1.6, ground: ['#8b9a52', '#a3a262', '#c2b184'] }); W.horizon('#a8ab80', 1500, 3200, 4, 18);
  const pave = W.mat('#d6c8a2', { kind: 'paving' }); W.box(16, 0.4, 150, pave, 0, -0.33, 44); W.box(64, 0.4, 22, pave, 0, -0.335, -40); W.box(230, 0.3, 10, W.mat('#c3ad84', { kind: 'ground' }), 10, -0.28, 66);
  // the great temple
  pylon(W, 0, -62, { w: 23, h: 21, d: 8, gap: 7, painted: true, masts: true }); for (const a of [-20, -9.5, 9.5, 20]) seatedKing(W, a, -49.5, 2.05, 0); for (const s of [-1, 1]) obelisk(W, s * 9.5, -38, 17); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) sphinx(W, s * 11, -22 + i * 9.5, 1.15, -s * Math.PI / 2);
  const st = W.mat('#e6dab9', { kind: 'plaster' }); for (const s of [-1, 1]) { W.box(2, 10, 74, st, s * 25, -0.2, -103, 0, true); cornice(W, 2, 74, s * 25, 9.8, -103, false); } W.box(52, 10, 2, st, 0, -0.2, -140, 0, true); W.box(48, 0.4, 74, pave, 0, -0.32, -103);
  const c = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) c.push([s * 18.5, 0, -73 - i * 5.5]); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.push([(i - 1.5) * 10, 0, -107 - j * 8]); lotusColumns(W, c, 1.15, 8.6, true); for (const s of [-1, 1]) { W.box(2, 1, 26, st, s * 18.5, 8.6, -84); W.box(7, 0.5, 26, st, s * 21.5, 9.6, -84); } W.box(46, 1.2, 28, st, 0, 8.6, -116); W.box(46.5, 0.9, 0.3, plain(W, BLUE), 0, 8.7, -101.9);
  for (const s of [-1, 1]) { const l = new THREE.PointLight('#ffb066', 20, 22, 1.6); l.position.set(s * 8, 3.4, -116); W.scene.add(l); } W.poi(0, -28, 'The great temple', 'Ramesses the Second built his delta capital on a huge scale and set up giant statues of himself at its gates. The plagues were the Lord’s judgment on all the gods of Egypt.', 'Exod 12:12; Num 33:4');
  // the palace: white walls, blue glazed tiles around the door, a balcony for the king
  { const x = 86, z = -56, w = W.mat('#f3ecdc', { kind: 'plaster' }), t = plain(W, '#2b7fb0', { rough: 0.22 }), y2 = plain(W, '#e2b64c', { rough: 0.3 }); W.box(64, 8.5, 34, w, x, -0.2, z, 0, true); W.box(26, 13, 24, w, x, 0, z - 2); cornice(W, 64, 34, x, 8.2, z, true); cornice(W, 26, 24, x, 13, z - 2, true);
    for (const s of [-1, 1]) { W.box(2.4, 7, 0.5, t, x + s * 3.6, 0, z + 17.1); for (let i = 0; i < 9; i++) W.box(1.8, 0.16, 0.56, y2, x + s * 3.6, 0.5 + i * 0.75, z + 17.1); } W.box(9.6, 1.1, 0.5, t, x, 7, z + 17.1); W.box(4.8, 6, 0.3, WOOD, x, 0, z + 17); W.box(0.08, 6, 0.36, DARK, x, 0, z + 17);
    W.box(7, 0.5, 2.4, w, x, 9.2, z + 16); W.box(7, 1, 0.2, t, x, 9.7, z + 17.1); for (let i = 0; i < 14; i++) { const a = x - 29 + i * 4.46; if (Math.abs(a - x) < 6) continue; W.box(2.4, 1.1, 0.14, t, a, 0.9, z + 17.06); W.box(1.9, 0.16, 0.2, y2, a, 1.36, z + 17.06); W.box(0.9, 1.5, 0.14, DARK, a, 5, z + 17.05); }
    const p = []; for (let i = 0; i < 8; i++) p.push([x - 28 + i * 8, 0, z + 23]); lotusColumns(W, p.filter(q => Math.abs(q[0] - x) > 2), 0.55, 5.8, true); for (const s of [-1, 1]) W.box(26, 0.5, 6.5, w, x + s * 17.5, 5.8, z + 20.5); W.box(18, 0.3, 11, W.mat('#3f7f95', { kind: 'plain', rough: 0.08 }), x, -0.2, z + 42); for (const [a, b, e, f] of [[0, -5.9, 19.6, 0.8], [0, 5.9, 19.6, 0.8], [-9.4, 0, 0.8, 11], [9.4, 0, 0.8, 11]]) W.box(e, 0.5, f, pave, x + a, -0.1, z + 42 + b, 0, true); for (let i = 0; i < 6; i++) W.tree('palm', x - 25 + i * 10, z + 53 + (i % 2) * 2, 0.9);
    W.poi(x, z + 29, 'The palace', 'Brightly glazed tiles from a palace of Ramesses the Second were found at Qantir. In a royal palace like this, Moses and Aaron stood before Pharaoh.', 'Exod 5:1; Exod 7:10'); }
  // the royal stables: long roofed rows with a horse in each stall, and a yard of chariots
  { const mud = W.mat('#c4a57c', { kind: 'brick' }), lim = W.mat('#ddd0ae', { kind: 'paving' }); W.box(64, 0.35, 50, W.mat('#bfa67a', { kind: 'ground' }), -84, -0.3, -52); for (let r = 0; r < 2; r++) { const z = -72 + r * 26; W.box(62, 4.2, 0.8, mud, -84, -0.2, z - 5, 0, true); W.box(62.6, 0.3, 7.6, W.mat('#8a7357', { kind: 'plaster' }), -84, 4, z - 1.6); W.box(61, 0.38, 6, lim, -84, -0.28, z - 1.8);
      for (let i = 0; i <= 12; i++) { const x = -114 + i * 5; W.cyl(0.24, 0.3, 4, W.mat('#e6d8b4', { kind: 'plaster' }), x, 0, z + 1.8, 14, true); W.box(0.3, 1.5, 4.5, mud, x, 0, z - 2.6, 0, true); if (i < 12) { W.cyl(0.22, 0.28, 0.45, '#9d927c', x + 2.5, 0.05, z + 0.9, 10); W.box(1.6, 0.6, 0.6, lim, x + 2.5, 0.05, z - 4.2); if ((i + r) % 4 !== 3) W.npc(x + 2.5, z - 1.6, { animal: 'horse', behavior: 'stand', face: (i * 7 + r) % 3 ? 0 : 0.2 }); } } }
    for (let i = 0; i < 9; i++) chariot(W, -108 + i * 6, -31 + (i % 2) * 0.5, 0.05 * (i % 3) + Math.PI); for (const [a, b] of [[-106, -58], [-64, -56]]) W.npc(a, b, { animal: 'horse', behavior: 'graze', radius: 3 });
    W.poi(-84, -24, 'Royal stables and chariots', 'At Qantir archaeologists uncovered stables for hundreds of horses, with stones for tying them still in place, and workshops for chariots. Pharaoh sent six hundred chosen chariots after Israel.', 'Exod 14:6-9; Exod 15:1'); }
  townBlocks(W, -116, 116, 80, 150, 13, [WHITE, '#dcc9a4', '#c4a57c', '#e4dccb'], x => Math.abs(x) < 13); townBlocks(W, 32, 116, 20, 54, 13, [WHITE, '#dcc9a4'], () => false);
  const P = (x, z, s) => W.npc(x, z, s); brickyard(W, -80, 26, P, look, 2); W.poi(-72, 40, 'Brickmaking', 'Bricks were made of Nile mud mixed with straw, shaped in wooden molds and dried in the sun. Tomb paintings show foreign workers making bricks.', 'Exod 1:14; Exod 5:6-19');
  W.box(8, 4, 200, W.mat('#c9b88f', { kind: 'ashlar' }), 131, -3.85, 10); W.surfaces.push({ x: 131, z: 10, hw: 4, hd: 100, y: 0.15 }); for (let i = 0; i < 5; i++) nileBoat(W, 143, -70 + i * 38, Math.PI / 2, 1.2, i % 2 === 1, -1.5); { const s = []; for (let i = 0; i < 300; i++) s.push([W.rand(135, 144), W.r() < 0.5 ? W.rand(115, 270) : W.rand(-270, -95), W.rand(0.8, 1.3)]); papyrus(W, s); }
  W.poi(122, 66, 'The river port', 'The city stood on the Pelusiac branch, the easternmost arm of the Nile. Ships and armies set out from here for Canaan. Israel set out from Rameses too, on foot, the night after the Passover.', 'Exod 12:37; Num 33:3-5');
  for (let i = 0; i < 30; i++) W.tree('palm', W.r() < 0.5 ? W.rand(-240, -135) : W.rand(-110, 125), W.pick([W.rand(160, 250), W.rand(-250, -150)]));
  P(4, -20, { name: 'Priest', behavior: 'walk', path: [[4, -20], [4, 50]], look: look(W, 'egypt', { head: 'bare' }), lines: ['The river rises by the will of the gods. This year the flood was good.'], note: 'Egypt depended on the yearly Nile flood.' });
  P(-78, -34, { name: 'Groom', behavior: 'walk', path: [[-78, -34], [-106, -36]], look: look(W, 'egypt', { carry: 'basket' }), lines: ["Water, barley, straw, and again tomorrow. The king's horses eat better than I do."], note: 'Based on the stables dug up at Qantir.' }); P(-92, -27, { name: 'Chariot driver', behavior: 'stand', look: look(W, 'egypt', { carry: 'guard' }), lines: ['Two horses, a driver and an archer. Nothing on foot can outrun us.'], note: 'Exod 14:9: Pharaoh pursued with horses and chariots.' });
  P(80, -24, { name: 'Palace guard', behavior: 'stand', face: 0, look: look(W, 'egypt', { carry: 'guard' }), lines: ['Two old Hebrews keep coming to see the king. He sends them away every time.'], note: 'Exod 5:1-4; Exod 7:7.' });
  townsfolk(W, P, look, 9, [-60, 110, 62, 70], ['They say every stone in this city carries the name of the king.', 'The Hebrews build the store cities. There are more of them every year.'], 'Exod 1:11-12.');
  W.noPlants = (x, z) => x > -120 && x < 136 && z > -142 && z < 156; W.start = { x: 2, z: 62, yaw: Math.PI }; W.center.set(0, 0, -20); W.overviewDist = 300;
}

// ---------- Pithom ----------
// A walled store city in a dry valley on the road to Sinai: rows of vaulted storehouses, a canal, and a wall still being built.
export function buildPithom(W, o, look) {
  const canal = x => 128 + Math.sin(x * 0.012) * 10; W.groundFn = (x, z) => 0.9 * Math.sin(x * 0.03 + 1) * Math.sin(z * 0.025) * ss(105, 150, Math.max(Math.abs(x) * 0.9, Math.abs(z))) - 3.4 * ss(11, 5, Math.abs(z - canal(x))) + Math.max(0, Math.abs(z) - 190) * 0.05;
  const sand = W.groundColors('#d0b37e', '#c4a26c', '#dcc493'), wet = new THREE.Color('#77914a'); setup(W, { sky: ['#8ab6da', '#f5e6c8', '#f0dfc0', 200, 1900], water: -1.3, ground: ['#d0b37e', '#c4a26c', '#dcc493'] });
  { const g = W.scene.children.find(m => m.isMesh && m.geometry.attributes.color), p = g.geometry.attributes.position, k = g.geometry.attributes.color, c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const d = Math.abs(p.getZ(i) - canal(p.getX(i))); c.setRGB(k.getX(i), k.getY(i), k.getZ(i)).lerp(wet, ss(40, 14, d) * 0.9); k.setXYZ(i, c.r, c.g, c.b); } W.ground.colorFn = (x, z, y, q) => { sand(x, z, y, q); q.lerp(wet, ss(40, 14, Math.abs(z - canal(x))) * 0.9); }; } // green only beside the canal
  W.horizon('#c9a877', 1100, 2800, 25, 90, [[0, 0.5, 0.2], [Math.PI, 0.5, 0.2]]);
  const brick = W.mat(MUD, { kind: 'brick', size: 3 }), pl = W.mat('#d9c59c', { kind: 'plaster' });
  // fortress wall; the west side is still being built
  ringOf(W, -80, 80, -80, 70, 8.5, 5, brick, [['s', 0, 9], ['w', -5, 64]]); for (const [x, z] of [[-80, -80], [80, -80], [80, 70], [-80, 70], [80, -5], [0, -80], [-42, 70], [42, 70]]) { taper(W, 10, 11.5, 10, brick, x, -0.2, z, 0.025); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { W.box(1.1, 1, 0.8, brick, x - 3.6 + i * 2.4, 11.2, z + e * 4.2); if (i % 3) W.box(0.8, 1, 1.1, brick, x + e * 4.2, 11.2, z - 3.6 + i * 2.4); } }
  for (const s of [-1, 1]) { taper(W, 9, 14, 13, brick, s * 9, -0.2, 72, 0.025); W.box(9, 0.7, 12.6, pl, s * 9, 12.3, 72); for (let i = 0; i < 4; i++) W.box(1.2, 1.1, 12.2, brick, s * 9 - 3.3 + i * 2.2, 13.7, 72); W.box(0.9, 7, 13.4, W.mat(LIME, { kind: 'ashlar' }), s * 4.3, 0, 72); W.box(0.5, 1.8, 0.14, DARK, s * 9, 6.5, 78.4); } W.box(9.6, 1.5, 13.2, W.mat(LIME, { kind: 'ashlar' }), 0, 7, 72); W.box(9.4, 3.4, 9, brick, 0, 8.5, 72); W.box(8, 0.35, 20, W.mat('#cdb98e', { kind: 'paving' }), 0, -0.28, 74);
  W.poi(0, 90, 'The fortress gate', 'Pithom guarded the valley road from the delta toward Sinai. Scholars are divided over where it stood: Tell el-Retabeh and Tell el-Maskhuta are the two main choices. This gate and wall follow the fortress at Tell el-Retabeh.', 'Exod 1:11');
  for (let b = 0; b < 2; b++) for (let i = 0; i < 10; i++) { const x = 16 + i * 5.5; vault(W, x, -54 + b * 44, 5.5, 30, 2.8, pl); } for (const z of [-35.5, 8.5]) for (let i = 0; i < 9; i++) { const x = 17 + i * 6; for (let k = 0; k < 3; k++) W.jar(x + k * 0.6, z + (k % 2) * 0.5, 1.2); }
  for (const s of [-1, 1]) { W.box(58, 0.3, 1.2, pl, 41, 0, -32 + s * 1.5); } for (let i = 0; i < 6; i++) heap(W, 20 + i * 9, -32.2, 1.1, 0.9, '#d6b65c'); W.poi(41, -28, 'Storehouses', 'Long rooms with rounded brick roofs, built side by side, held grain, oil and wine for the army and the king. The Bible calls Pithom and Rameses store cities.', 'Exod 1:11');
  // small temple of Atum
  W.box(24, 0.35, 44, W.mat('#d8caa4', { kind: 'paving' }), -32, -0.28, -46); pylon(W, -32, -30, { w: 9, h: 10, d: 4, gap: 4, painted: true }); const ls = W.mat(LIME, { kind: 'ashlar' }); for (const s of [-1, 1]) W.box(1.4, 6, 34, ls, -32 + s * 10.5, -0.2, -49, 0, true); W.box(22.4, 6, 1.4, ls, -32, -0.2, -66, 0, true); lotusColumns(W, [-1, 1].flatMap(s => [0, 1, 2].map(i => [-32 + s * 6, 0, -38 - i * 5])), 0.6, 5, true); for (const s of [-1, 1]) W.box(7, 0.5, 14, ls, -32 + s * 7.6, 5, -43); taper(W, 15, 7, 11, ls, -32, -0.1, -59, 0.03); W.box(2.4, 4, 0.3, DARK, -32, 0, -53.5); sphinx(W, -38, -23, 0.9, 0); sphinx(W, -26, -23, 0.9, 0);
  W.poi(-32, -16, 'House of Atum', 'The name Pithom comes from the Egyptian Per-Atum, the house of the god Atum. A temple to him stood in a town of this valley.', 'Exod 1:11; Exod 12:12');
  // the unfinished wall with an earth ramp, scaffolding and builders
  for (let i = 0; i < 8; i++) { const z = -33 + i * 8, h = [5.5, 4.6, 3.6, 2.8, 2, 1.4, 0.9, 0.6][i]; W.box(5, h, 8.05, brick, -80, -0.2, z, 0, true); for (let k = 0; k < 3; k++) W.box(1.2, 0.2, 1.6, brick, -80 + (k - 1) * 1.5, h - 0.2, z + (k % 2) * 1.8 - 1); } for (let i = 0; i < 6; i++) for (const e of [-77, -74.6]) { W.cyl(0.07, 0.09, 6.4, WOOD, e, 0, -34 + i * 4, 6); } for (const h of [2.2, 4.4]) { W.box(2.6, 0.1, 21, WOOD, -75.8, h, -24); } { const sh = new THREE.Shape(); sh.moveTo(0, -0.2); sh.lineTo(16, -0.2); sh.lineTo(0, 3.6); const g = new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false }); g.translate(0, 0, -2.5); W.add(g, W.mat('#b79662', { kind: 'ground' }), -77.5, 0, -6); W.surfaces.push({ x: -69.5, z: -6, hw: 8, hd: 2.5, ramp: true, axis: 'x', y0: 3.5, y1: 0 }); }
  const P = (x, z, s) => W.npc(x, z, s); brickyard(W, -52, 26, P, look, 2); brickyard(W, -116, -20, P, look, 1); W.poi(-46, 40, 'Brickmaking', 'Bricks were made of Nile mud mixed with straw, shaped in wooden molds and dried in the sun. Tomb paintings show foreign workers making bricks.', 'Exod 1:14; Exod 5:6-19');
  for (let i = 0; i < 6; i++) { const z = -28 + i * 6; P(-71 + (i % 2) * 3, z, { name: 'Hebrew builder', behavior: i % 2 ? 'walk' : 'work', path: i % 2 ? [[-71, z], [-58, 22]] : undefined, look: look(W, 'israelite', { robe: W.pick(['#c9b79a', '#a68d6c', '#7b6a57']), head: 'scarf', carry: i % 2 ? 'basket' : undefined }), lines: ['We build and build, and none of it is ours.', 'God heard our fathers. Surely he hears us too.'], note: 'Exod 2:23-25: Israel groaned under slavery, and God heard.' }); }
  P(3, 84, { name: 'Gate guard', behavior: 'stand', face: 0, look: look(W, 'egypt', { carry: 'guard' }), lines: ['Everyone on the road to Sinai passes my gate, and I write down every name.'], note: 'Egyptian border officials kept records of people who passed.' }); P(30, -30, { name: 'Storehouse scribe', behavior: 'stand', look: look(W, 'egypt', { carry: 'scroll' }), lines: ['Forty jars of oil, sixty of wine. Seal the door and mark it.'], note: 'Storage jars from Egyptian stores were often marked with their contents.' }); for (const [x, z] of [[20, 20], [34, 26], [-6, 40]]) P(x, z, { animal: 'donkey', behavior: 'graze', radius: 6 });
  for (let i = 0; i < 9; i++) W.house(14 + (i % 5) * 12.5, 34 + Math.floor(i / 5) * 14, 8.5, 8, 3, ['#c4a57c', '#dcc9a4'], '#a98c66', 0, { parapet: true, ladder: i % 3 === 0 });
  W.poi(10, 112, 'Water in a dry valley', 'Water from the Nile reached into this dry valley, but only a narrow strip was green. Beyond it lay the desert that Israel would cross.', 'Exod 12:37; Exod 13:20'); nileBoat(W, 40, canal(40), 0.1, 0.8, false, -1.2); nileBoat(W, -50, canal(-50), -0.1, 0.8, true, -1.2);
  { const s = []; for (let i = 0; i < 420; i++) { const x = W.rand(-260, 260); s.push([x, canal(x) + W.pick([-1, 1]) * W.rand(6, 9.5), W.rand(0.6, 1.1)]); } papyrus(W, s); } for (let i = 0; i < 34; i++) { const x = W.rand(-250, 250); W.tree(W.r() < 0.6 ? 'palm' : 'tamarisk', x, canal(x) + W.pick([-1, 1]) * W.rand(12, 26)); }
  W.noPlants = (x, z) => Math.abs(x) < 90 && Math.abs(z) < 84; W.start = { x: 2, z: 104, yaw: Math.PI }; W.center.set(0, 0, 0); W.overviewDist = 240;
}
