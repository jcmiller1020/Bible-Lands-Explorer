// Golgotha, outside the city wall of Jerusalem: a low knoll of rock left standing in an old quarry, with a garden and tombs beside it.
// x is east, -z is north. The city wall is to the east. Nothing here is shown in a bloody way, on purpose.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './people.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const CROSSES = [[0, -8], [-4.6, -7.2], [4.6, -7.2]];   // Jesus in the middle

// one cross: an upright beam, a crossbar near the top, wedges at the foot
export function cross(W, x, y, z, rot, sign) {
  const c = Math.cos(rot), s = Math.sin(rot), at = (a, b) => [x + a * c + b * s, z - a * s + b * c], col = '#6a5138';
  W.box(0.2, 3.5, 0.17, col, x, y - 0.4, z, rot);
  { const [px, pz] = at(0, 0.03); W.box(2.05, 0.17, 0.15, '#745a40', px, y + 2.02, pz, rot); }
  for (const a of [-0.22, 0.22]) { const [px, pz] = at(a, 0.05); W.box(0.16, 0.22, 0.3, '#8f8369', px, y - 0.06, pz, rot + a); }
  if (sign) { const [px, pz] = at(0, 0.1); W.box(0.78, 0.36, 0.04, '#d9cba8', px, y + 2.68, pz, rot); }
}
// the charge in three languages (John 19:19-20)
function signText(W, x, y, z) {
  if (typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = 768; c.height = 352; const g = c.getContext('2d'); if (!g) return;
  g.fillStyle = '#d9cba8'; g.fillRect(0, 0, 768, 352); g.fillStyle = '#2a1c12'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [t, yy, f] of [['ישוע הנצרי מלך היהודים', 70, 62], ['IESVS NAZARENVS REX IVDAEORVM', 178, 42], ['ΙΗΣΟΥΣ Ο ΝΑΖΩΡΑΙΟΣ', 254, 42], ['Ο ΒΑΣΙΛΕΥΣ ΤΩΝ ΙΟΥΔΑΙΩΝ', 308, 42]]) { g.font = `600 ${f}px serif`; g.fillText(t, 384, yy, 730); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.35), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, y, z); W.scene.add(m);
}

export function buildGolgotha(W) {
  const r = rng(91);
  W.size = 700; W.exposure = 1.1; W.night = 0.49; W.noScatter = true; // 0.49: dark clouds, no stars
  W.groundFn = (x, z) => {
    const d = Math.hypot(x * 0.8, z + 9), knoll = 2.3 * ss(12.5, 5, d), n = Math.sin(x * 0.13 + z * 0.07) * 0.25 + Math.sin(z * 0.17 - x * 0.05) * 0.2;
    return knoll + n * (1 - ss(14, 6, d)) + ss(24, 60, x) * 3 + ss(60, 220, -z) * 10 + ss(40, 140, -x) * 6;
  };
  // darkness over the land from noon to three (Mark 15:33)
  W.sky('#151a24', '#6b6660', '#57534e', 60, 620);
  W.lights('#d8c3a0', '#7d86a0', '#4a4238', 0.95, 0.5); W.sun.intensity = 1.9; W.sun.color.set('#d6cbb6');
  W.makeGround(W.groundColors('#a8a18c', '#b9b19a', '#8c8570')); W.horizon('#57544e', 700, 1500, 30, 130);

  const rock = (x, z, a, b, c, rot, col = '#b0a387', up = 0.12) => { let g = new THREE.IcosahedronGeometry(1, 5); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + 0.12 * Math.sin(X * 4 + x) * Math.cos(Z * 5 + z) + 0.07 * Math.sin(Y * 9 + X * 6); p.setXYZ(i, X * k * a, Math.min(Y * k, 0.75) * b, Z * k * c); } g.computeVertexNormals(); W.add(g, W.mat(col, { kind: 'plaster', bump: 2.2, size: 2.6 }), x, W.gy(x, z) + b * up, z, rot); };
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, x = Math.cos(a) * 12.4, z = -9 + Math.sin(a) * 10; if (z > -2 && Math.abs(x) < 8) continue; rock(x, z, 1.5 + r() * 1.1, 1 + r() * 1.1, 1.2 + r() * 0.8, r() * 6); }
  for (let i = 0; i < 26; i++) rock(-45 + r() * 75, 8 + r() * 60, 0.25 + r() * 0.5, 0.2 + r() * 0.3, 0.3 + r() * 0.4, r() * 6);
  // old quarry faces to the north and west
  for (let i = 0; i < 9; i++) { const x = -34 + i * 7.4, h = 3.5 + r() * 2.5; W.box(7.8, h + 2, 6, W.mat(['#b9b09a', '#aea68f', '#c2b9a2'][i % 3], { kind: 'plaster', bump: 2.4, size: 4 }), x, W.gy(x, -36) - 2, -36 - r() * 2.5, 0, true); }

  CROSSES.forEach(([x, z], i) => { const y = W.gy(x, z); cross(W, x, y, z, i === 1 ? 0.3 : i === 2 ? -0.3 : 0, i === 0); W.colliders.push({ x, z, r: 0.3 }); });
  signText(W, CROSSES[0][0], W.gy(0, -8) + 2.86, CROSSES[0][1] + 0.125);

  // the city wall with its gate, and the roofs and the Temple behind it
  const wx = 52, wall = W.mat('#cbc2aa', { kind: 'ashlar' });
  for (const [z0, z1] of [[-150, 12], [20, 150]]) { const L = z1 - z0, z = (z0 + z1) / 2; W.box(3.5, 14, L, wall, wx, 1, z, 0, true); for (let k = 0; k < L / 2.4; k++) W.box(3.5, 1.1, 1.3, wall, wx, 15, z0 + 0.7 + k * 2.4, 0); }
  W.box(3.5, 6, 8, wall, wx, 9, 16, 0); for (const z of [9, 23]) { W.box(8, 18, 8, '#c3b698', wx, 1, z + (z < 16 ? -1 : 1), 0, true); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) W.box(1.6, 1.3, 1.6, '#c3b698', wx + a, 19, z + (z < 16 ? -1 : 1) + b, 0); }
  W.surfaces.push({ x: wx, z: 16, hw: 2, hd: 4, y: W.gy(wx, 16) });
  for (let i = 0; i < 90; i++) { const x = 66 + r() * 130, z = -130 + r() * 260, h = 5 + r() * 6 + (x - 60) * 0.05, w = 8 + r() * 7; W.box(w, h + 3, w, ['#c9bc9d', '#bdb092', '#d3c7a9'][i % 3], x, W.gy(x, z) - 3 + 3, z, 0); }
  W.box(90, 26, 200, '#cfc4a8', 300, 0, -10, 0); W.box(9, 46, 46, '#efeade', 290, 26, -10, 0); W.box(40, 46, 30, '#e9e4d6', 268, 26, -10, 0); W.box(41, 1.6, 31, '#cfa847', 268, 71.5, -10, 0); W.box(9.6, 1.6, 47, '#cfa847', 290, 71.5, -10, 0);
  // the road from the gate: the place was near the city, and people passed by
  for (let i = 0; i < 70; i++) { const t = i / 69, x = 50 - t * 92, z = 16 + Math.sin(t * 3) * 6; for (let k = -1; k <= 1; k++) { const g = new THREE.CylinderGeometry(0.75 + r() * 0.25, 0.85, 0.16, 7); W.add(g, W.mat('#b9ad92', { kind: 'rubble' }), x + r() * 0.5, W.gy(x, z + k * 1.3) - 0.04, z + k * 1.3, r() * 6); } }

  // a garden with a new tomb close by (John 19:41)
  const tx = -33, tz = -16;
  W.box(9, 6, 16, W.mat('#b9b09a', { kind: 'plaster', bump: 2.4, size: 4 }), tx - 4, W.gy(tx, tz) - 1, tz, 0, true); W.box(0.3, 1.7, 1.3, '#17110c', tx + 0.55, W.gy(tx, tz) + 0.1, tz, 0); W.box(0.5, 2.1, 0.35, '#a89b7e', tx + 0.6, W.gy(tx, tz), tz - 0.85, 0); W.box(0.5, 2.1, 0.35, '#a89b7e', tx + 0.6, W.gy(tx, tz), tz + 0.85, 0); W.box(0.5, 0.4, 2.1, '#a89b7e', tx + 0.6, W.gy(tx, tz) + 1.8, tz, 0);
  { const g = new THREE.CylinderGeometry(0.95, 0.95, 0.3, 28); g.rotateZ(Math.PI / 2); W.add(g, W.mat('#c2b597', { kind: 'plaster', bump: 2 }), tx + 1.0, W.gy(tx, tz) + 0.9, tz + 2.3); }
  W.fence(-26, -28, -26, -19, '#a89a7e', 0.8); W.fence(-26, -12, -26, 2, '#a89a7e', 0.8); W.fence(-44, 2, -26, 2, '#a89a7e', 0.8);
  for (const [x, z, k, s] of [[-29, -24, 'olive', 0.9], [-28.5, -6, 'fig', 0.9], [-33, -2, 'olive', 1], [-39, -3, 'fig', 0.8], [-48, 12, 'olive', 1.1], [-56, -8, 'olive', 1], [-20, 34, 'olive', 1], [14, 40, 'olive', 1], [30, 36, 'fig', 0.9]]) W.tree(k, x, z, s);

  W.poi(0, 9, 'Golgotha, the Place of the Skull', 'Jesus was crucified outside the city wall, close to a road where people passed by. Most archaeologists think the place lies under the Church of the Holy Sepulchre, in an old stone quarry. Others prefer the Garden Tomb, north of the city.', 'John 19:17-20; Matt 27:33; Heb 13:12');
  W.poi(-8.5, 1.5, 'Those who stayed near', 'His mother Mary stood by the cross with her sister, Mary the wife of Clopas, Mary Magdalene, and the disciple he loved. The Gospels do not tell us anything the women said.', 'John 19:25-27; Mark 15:40-41');
  W.poi(11, -1, 'What the crosses looked like', 'The Gospels do not describe the shape. A sign was fixed above his head, which fits an upright beam rising above the crossbar. Roman crosses were often low, with the feet not far from the ground.', 'Matt 27:37; John 19:19-20, 29');
  W.poi(-27, -15, 'A garden and a new tomb', 'There was a garden at the place, with a new tomb cut in the rock. Joseph of Arimathea and Nicodemus laid the body of Jesus there before the Sabbath began.', 'John 19:38-42; Matt 27:57-60');
  W.scatter(700, [-120, 45, -30, 110], { shrub: '#6f7350', grass: '#8f8a66', skip: (x, z) => Math.hypot(x, z + 4) < 24 || (x < -24 && x > -46 && z < 4) });
  W.start = { x: 2, z: 24, yaw: Math.PI }; W.center.set(0, 3, -5); W.overviewDist = 36;
}
