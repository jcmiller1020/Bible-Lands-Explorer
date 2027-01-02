// Golgotha, outside the city wall of Jerusalem: a low knoll of rock left standing in an old quarry, with a garden and tombs beside it.
// x is east, -z is north. The city wall is to the east. Nothing here is shown in a bloody way, on purpose.
import * as THREE from 'three';
import { rng } from './people.js';
import { CROSSES, TOMB, rise, near, makeGroundAround, buildCalvary } from './calvary.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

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
    const n = Math.sin(x * 0.13 + z * 0.07) * 0.25 + Math.sin(z * 0.17 - x * 0.05) * 0.2;
    return rise(x, z) + (1 - near(x, z)) * (n + ss(24, 60, x) * 3 + ss(60, 220, -z) * 10 + ss(40, 140, -x) * 6);
  };
  // darkness over the land from noon to three (Mark 15:33)
  W.sky('#151a24', '#6b6660', '#57534e', 60, 620);
  W.lights('#d8c3a0', '#7d86a0', '#4a4238', 0.95, 0.5); W.sun.intensity = 1.9; W.sun.color.set('#d6cbb6');
  makeGroundAround(W, 0, 0, () => W.makeGround(W.groundColors('#a8a18c', '#b9b19a', '#8c8570'))); W.horizon('#57544e', 700, 1500, 30, 130);

  buildCalvary(W, 0, 0, {});
  CROSSES.forEach(([x, z], i) => { const y = W.gy(x, z); cross(W, x, y, z, i === 1 ? 0.3 : i === 2 ? -0.3 : 0, i === 0); W.colliders.push({ x, z, r: 0.3 }); });
  signText(W, CROSSES[0][0], W.gy(0, -8) + 2.86, CROSSES[0][1] + 0.125);

  // the city wall with its gate, and the roofs and the Temple behind it
  const wx = 52, wall = W.mat('#cbc2aa', { kind: 'ashlar' });
  for (const [z0, z1] of [[-150, 12], [20, 150]]) { const L = z1 - z0, z = (z0 + z1) / 2; W.box(3.5, 14, L, wall, wx, 1, z, 0, true); for (let k = 0; k < L / 2.4; k++) W.box(3.5, 1.1, 1.3, wall, wx, 15, z0 + 0.7 + k * 2.4, 0); }
  W.box(3.5, 6, 8, wall, wx, 9, 16, 0); for (const z of [9, 23]) { W.box(8, 18, 8, '#c3b698', wx, 1, z + (z < 16 ? -1 : 1), 0, true); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) W.box(1.6, 1.3, 1.6, '#c3b698', wx + a, 19, z + (z < 16 ? -1 : 1) + b, 0); }
  W.surfaces.push({ x: wx, z: 16, hw: 2, hd: 4, y: W.gy(wx, 16) });
  for (let i = 0; i < 90; i++) { const x = 66 + r() * 130, z = -130 + r() * 260, h = 5 + r() * 6 + (x - 60) * 0.05, w = 8 + r() * 7; W.box(w, h + 3, w, ['#c9bc9d', '#bdb092', '#d3c7a9'][i % 3], x, W.gy(x, z) - 3, z, 0); }
  W.box(90, 26, 200, '#cfc4a8', 300, 0, -10, 0); W.box(9, 46, 46, '#efeade', 290, 26, -10, 0); W.box(40, 46, 30, '#e9e4d6', 268, 26, -10, 0); W.box(41, 1.6, 31, '#cfa847', 268, 71.5, -10, 0); W.box(9.6, 1.6, 47, '#cfa847', 290, 71.5, -10, 0);
  // the road from the gate: the place was near the city, and people passed by
  for (let i = 0; i < 70; i++) { const t = i / 69, x = 50 - t * 92, z = 16 + Math.sin(t * 3) * 6; for (let k = -1; k <= 1; k++) { const g = new THREE.CylinderGeometry(0.75 + r() * 0.25, 0.85, 0.16, 7); W.add(g, W.mat('#b9ad92', { kind: 'rubble' }), x + r() * 0.5, W.gy(x, z + k * 1.3) - 0.04, z + k * 1.3, r() * 6); } }

  for (const [x, z, k, sc] of [[-56, 22, 'olive', 1.1], [-64, 2, 'olive', 1], [30, 44, 'olive', 1], [-34, 40, 'fig', 0.9]]) W.tree(k, x, z, sc);

  W.poi(0, 9, 'Golgotha, the Place of the Skull', 'Jesus was crucified outside the city wall, close to a road where people passed by. Most archaeologists think the place lies under the Church of the Holy Sepulchre, in an old stone quarry. Others prefer the Garden Tomb, north of the city.', 'John 19:17-20; Matt 27:33; Heb 13:12', { play: ['burial'] });
  W.poi(-8.5, 1.5, 'Those who stayed near', 'His mother Mary stood by the cross with her sister, Mary the wife of Clopas, Mary Magdalene, and the disciple he loved. The Gospels do not tell us anything the women said.', 'John 19:25-27; Mark 15:40-41');
  W.poi(11, -1, 'What the crosses looked like', 'The Gospels do not describe the shape. A sign was fixed above his head, which fits an upright beam rising above the crossbar. Roman crosses were often low, with the feet not far from the ground.', 'Matt 27:37; John 19:19-20, 29');
  W.poi(-25, -15.5, 'A garden and a new tomb', 'There was a garden at the place, with a new tomb cut in the rock. Joseph of Arimathea and Nicodemus laid the body of Jesus there before the Sabbath began.', 'John 19:38-42; Matt 27:57-60', { play: ['race', 'mary'], explore: ['shroud', 'facts'], from: [-25.5, -14.6], look: [-33, -16] });
  W.scatter(700, [-120, 45, -30, 110], { shrub: '#6f7350', grass: '#8f8a66', skip: (x, z) => x > -46 && x < 34 && z > -46 && z < 30 });
  W.start = { x: 2, z: 24, yaw: Math.PI }; W.center.set(0, 3, -5); W.overviewDist = 36;
}
