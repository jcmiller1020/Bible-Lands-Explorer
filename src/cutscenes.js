// Short scenes that play by themselves, like a film, with the Bible's own words read aloud.
// Rules: the words are only exact CSB text, each with its reference. Nothing bloody is shown, and nobody is given words the Gospels don't record.
// Places are in the local coordinates of calvary.js (x east, -z north, y above the quarry floor), so they play in Jerusalem and at Golgotha alike.
import * as THREE from 'three';
import { EVIDENCE, evidenceOrder } from './evidence.js';
import { surface } from './people.js';
import { HIM, PETER, JOHN } from './jesus.js';
import { TOMB as T, CROSSES } from './calvary.js';
import { PENTECOST, PENT_WHO, PENT_LIGHT, PENT_CAST, PENT_PROPS } from './pentecost.js';
import { COUNCIL_SCENE, AREOPAGUS, ACTS_WHO, ACTS_LIGHT, ACTS_CAST, ACTS_PROPS } from './acts.js';
import { EPIC_SCENES, EPIC_CAST, EPIC_PROPS, EPIC_WHO, EPIC_LIGHT } from './epics.js';

const mix = (a, b, t) => a + (b - a) * t, ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2, toward = (x, z, a, b) => Math.atan2(a - x, b - z);

// who reads each line
export const WHO = { n: { kv: 'af_heart' }, mary: { name: 'Mary Magdalene', kv: 'af_bella' }, jesus: { name: 'Jesus', kv: 'am_michael' }, angel: { name: 'The angels', kv: 'bm_lewis' } };

// the light for each time of day. sun: where it stands, as [east, up, south]
const LIGHT = {
  evening: { a: '#3c4f78', b: '#e9a873', sun: [-0.9, 0.2, 0.34], col: '#ffb476', k: 3.2, hemi: 0.95, env: 0.75, fog: '#c49a7c', exp: 0.98, night: 0 },
  dusk: { a: '#232f52', b: '#b57a62', sun: [-0.9, 0.16, 0.3], col: '#f0a07a', k: 2.1, hemi: 1.3, env: 0.7, fog: '#77606a', exp: 1.08, night: 0.3 },
  dark: { a: '#141f42', b: '#5f6a8c', sun: [-0.55, 0.5, 0.5], col: '#a9bfe8', k: 1.5, hemi: 0.9, env: 0.36, fog: '#4b5674', exp: 1.35, night: 0.7 },
  first: { a: '#38548c', b: '#e0a58c', sun: [0.93, 0.13, 0.2], col: '#ffc39a', k: 1.7, hemi: 1.35, env: 0.7, fog: '#a78d92', exp: 1.15, night: 0.25 },
  glow: { a: '#6a90c4', b: '#ffdcae', sun: [0.12, 0.34, 0.93], col: '#ffd9a6', k: 3.3, hemi: 1.3, env: 1.0, fog: '#e6c8a8', exp: 1.0, night: 0 }, // the same morning with the sun to one side, for faces
  dawn: { a: '#5b83bd', b: '#ffd2a0', sun: [0.93, 0.24, 0.24], col: '#ffcf96', k: 3.3, hemi: 1.25, env: 0.9, fog: '#e0bd9f', exp: 1.0, night: 0 },
};

// ---------- the people ----------
const old = { hairColor: '#8d867c', beardLength: 0.06 };
const CAST = {
  joseph: { robe: '#e6dcc6', cloak: '#5b3a52', head: 'turban', headColor: '#efe8d6', beard: true, tassels: 0.06, skin: '#a9774f', long: true, ...old },
  nicodemus: { robe: '#cbbfa8', cloak: '#22344a', head: 'turban', beard: true, tassels: 0.1, skin: '#9b6a45', long: true, ...old },
  servant: { robe: '#a68d6c', head: 'cap', headColor: '#5d4028', beard: true, skin: '#9b6a45', young: true, hem: 0.42 },
  servant2: { robe: '#8b7a63', head: 'scarf', beard: true, skin: '#a9774f', young: true, hem: 0.4 },
  magdalene: { female: true, robe: '#8e3b2e', cloak: '#cbb891', head: 'veil', headColor: '#d9c6a0', skin: '#a9774f', young: true },
  marymother: { female: true, robe: '#3e5b7a', head: 'veil', headColor: '#d9ccb2', skin: '#a9774f', belt: '#22344a' },
  othermary: { female: true, robe: '#a68d6c', head: 'veil', headColor: '#7a5a4a', skin: '#9b6a45' },
  peter: PETER, john: JOHN, jesus: { ...HIM, robe: '#f0e9da', cloak: '#dccfb2' },
  angel1: { robe: '#fffdf6', cloak: '#f7f3e8', head: 'bare', hairColor: '#4a3524', beard: false, skin: '#b8865c', young: true, long: true, sit: true, belt: '#e9dcb4', glow: 0.22 },
  angel2: { robe: '#fffdf6', cloak: '#f4efe2', head: 'bare', hairColor: '#2c1e14', beard: false, skin: '#a9774f', young: true, long: true, sit: true, belt: '#e9dcb4', glow: 0.22 },
};
for (const k of ['joseph', 'nicodemus', 'magdalene', 'marymother', 'john']) CAST[k + '-kneel'] = { ...CAST[k], pose: 'pray' };
for (const k of ['magdalene', 'othermary']) CAST[k + '-sit'] = { ...CAST[k], sit: true };

// ---------- linen ----------
const LINEN = '#efe7d6';
// a body wrapped in strips of linen, lying on its back with the head toward +z; `empty` is the same cloth with nobody in it
function wrapped(W, empty) {
  const P = [[0, 0.05, 0.05], [0.03, 0.085, 0.1], [0.1, 0.09, 0.08], [0.28, 0.14, 0.09], [0.5, 0.2, 0.115], [0.6, 0.19, 0.11], [0.78, 0.235, 0.135], [0.9, 0.23, 0.115], [0.97, 0.11, 0.08], [1, 0.06, 0.05]], g = new THREE.Group(), m = W.mat('#ffffff', { kind: 'cloth', vertexColors: true, side: THREE.DoubleSide });
  const at = t => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], k = (t - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; }, sag = empty ? 0.3 : 1;
  const body = new THREE.Mesh(surface(36, 64, (u, t) => { const a = u * TAU, [rx, ry] = at(t), w = Math.sin(t * 88 + Math.sin(a) * 2.2), e = empty ? 0.05 * Math.sin(t * 17 + a * 2) + 0.03 * Math.sin(t * 41) : 0, y = Math.sin(a) * ry * (1 + w * 0.05); return [Math.cos(a) * rx * (1 + w * 0.025 + e * 2), Math.max(-0.07, y * sag + (empty ? e * 0.5 - 0.045 : 0)), -0.86 + t * 1.5, 0.94 + w * 0.07]; }, LINEN, true), m);
  g.add(body);
  if (!empty) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18).scale(0.1, 0.125, 0.15).translate(0, 0.03, 0.72), W.mat('#f4eee0', { kind: 'cloth' })); g.add(head); for (const [z, e] of [[0.66, 0.35], [0.74, -0.2], [0.8, 0.15]]) { const k = Math.sqrt(1 - ((z - 0.72) / 0.15) ** 2), b = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 28), W.mat('#e2d8c2', { kind: 'cloth' })); b.scale.set(0.1 * k * 1.03, 0.125 * k * 1.03, 0.16); b.position.set(0, 0.03, z); b.rotation.x = e; g.add(b); }
    for (const t of [0.1, 0.34, 0.58, 0.8]) { const [rx, ry] = at(t), r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 6, 30), W.mat('#d9cdb4', { kind: 'cloth' })); r.scale.set(rx * 1.04, ry * 1.06, 0.2); r.position.z = -0.86 + t * 1.5; g.add(r); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}
// a linen sheet: flat on the ground, or drawn up over someone
function sheet(W, over) {
  const m = W.mat('#ffffff', { kind: 'cloth', vertexColors: true, side: THREE.DoubleSide });
  const g = surface(26, 40, (u, t) => { const x = (u - 0.5) * (over ? 1.25 : 1.5), z = -1.02 + t * (over ? 1.5 : 2.2), f = 0.012 * Math.sin(x * 13 + z * 3) + 0.01 * Math.sin(z * 9 - x * 4); if (!over) return [x, 0.015 + f, z, 0.95 + f * 5]; const b = Math.exp(-((x / 0.31) ** 4)), h = (0.18 + 0.12 * Math.exp(-((z + 0.88) ** 2) / 0.02) + 0.11 * Math.exp(-((z + 0.02) ** 2) / 0.07) + 0.05 * ease((z + 0.3) / 0.6)) * b; return [x, 0.02 + h + f, z, 0.93 + f * 5]; }, LINEN);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
const stick = (W, a, b, r, col = '#6b4a2f') => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), W.mat(col, { kind: 'wood' })); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; return m; };
const PROPS = {
  wrapped: W => wrapped(W), cloths: W => wrapped(W, true), under: W => sheet(W), over: W => sheet(W, true),
  folded: W => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34 - i * 0.02, 0.035, 0.26 - i * 0.015), W.mat('#f6f1e4', { kind: 'cloth' })); b.position.y = 0.02 + i * 0.036; b.rotation.y = i * 0.05; b.castShadow = true; g.add(b); } return g; },
  ladder: W => { const g = new THREE.Group(); for (const s of [-0.24, 0.24]) g.add(stick(W, [s, 0, 0], [s * 0.85, 3.3, 0], 0.035)); for (let i = 1; i < 10; i++) g.add(stick(W, [-0.25, i * 0.33, 0], [0.25, i * 0.33, 0], 0.022)); return g; },
  sling: W => { const g = new THREE.Group(); for (const s of [-0.34, 0.34]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1, 0.012).translate(0, -0.5, 0), W.mat(LINEN, { kind: 'cloth', side: THREE.DoubleSide })); m.position.x = s; m.castShadow = true; g.add(m); } return g; },
  slab: W => { const m = new THREE.Mesh(surface(20, 10, (u, t) => { const a = u * TAU, k = t < 0.5 ? 1 : 1 - (t - 0.5) * 2, R = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7); return [Math.cos(a) * 0.72 * R * k, Math.min(0.34, t * 0.72) - 0.05, Math.sin(a) * 1.3 * R * k]; }, '#c2b699', true), W.mat('#c2b699', { kind: 'plaster', bump: 2.4, size: 2, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; },
  bier: W => { const g = new THREE.Group(); for (const s of [-0.34, 0.34]) g.add(stick(W, [s, 0, -1.65], [s, 0, 1.65], 0.035)); const c = new THREE.Mesh(surface(10, 16, (u, t) => { const a = (u - 0.5) * 2; return [a * 0.34, -0.08 * (1 - a * a), -1 + t * 2, 0.96]; }, '#d9ccb0'), W.mat('#d9ccb0', { kind: 'cloth', side: THREE.DoubleSide })); c.castShadow = true; g.add(c); return g; },
  spices: W => { const g = new THREE.Group(), v = (...a) => a.map(p => new THREE.Vector2(...p)), L = (pts, c, x, z, s) => { const m = new THREE.Mesh(new THREE.LatheGeometry(v(...pts), 18), W.mat(c, { kind: 'plaster', side: THREE.DoubleSide })); m.position.set(x, 0, z); m.scale.setScalar(s); m.castShadow = true; g.add(m); }; const jar = [[0.02, 0], [0.11, 0.02], [0.19, 0.2], [0.18, 0.34], [0.08, 0.44], [0.07, 0.5], [0.1, 0.53]]; L(jar, '#d9ccb6', 0, 0, 0.9); L(jar, '#b9764a', 0.36, 0.1, 0.8); L([[0.02, 0], [0.16, 0.03], [0.24, 0.16], [0.22, 0.17], [0.14, 0.1], [0, 0.09]], '#a8693f', 0.15, 0.42, 1); return g; },
  sack: W => { const m = new THREE.Mesh(surface(18, 12, (u, t) => { const a = u * TAU, r = [0.16, 0.24, 0.26, 0.24, 0.17, 0.06, 0.09][Math.min(6, Math.floor(t * 6.99))]; return [Math.cos(a) * r, t * 0.55, Math.sin(a) * r * 0.85, 0.95 + 0.06 * Math.sin(a * 7)]; }, '#b39a6c', true), W.mat('#b39a6c', { kind: 'cloth', side: THREE.DoubleSide })); m.castShadow = true; return m; },
  seat: W => { const m = new THREE.Mesh(surface(16, 8, (u, t) => { const a = u * TAU, k = t < 0.55 ? 1 - t * 0.2 : (1 - (t - 0.55) / 0.45) * 0.89; return [Math.cos(a) * 0.95 * k, Math.min(t * 0.62, 0.32) - 0.04, Math.sin(a) * 0.4 * k]; }, '#b0a387', true), W.mat('#b0a387', { kind: 'plaster', bump: 2, size: 2, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; },
  lamp: W => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 8).scale(1, 0.5, 1.35), W.mat('#a8623c', { kind: 'plaster' })), f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: '#ffd28a' })); f.position.set(0, 0.06, 0.1); g.add(b, f); return g; },
};

// ---------- the three scenes ----------
// Each shot: cam [x, y, z] looking at `at`, moving to cam2/at2; or view(c): a camera worked out each moment. say: [who, words, reference]. go(c): moves people; c.t is seconds into the shot.
const [CX, CZ] = CROSSES[0], HILL = 2.3, SL = [-14.5, 0.3], BX = T.bench[0], BZ = T.z - T.side + 0.45;
const gate = [[-16.5, -15.9], [-20, -16], [-25, -16], [-30.6, -15.95]];
export const SCENES = [
  { id: 'burial', site: 'golgotha', title: 'Jesus is taken down and buried', ref: 'John 19:38-42', when: 'Friday, before sunset', at: [0, 5], stand: [1.5, 9], look: [0, -8], light: 'evening', stone: 0, shots: [
    { cam: [19, 3.6, 9], cam2: [14, 3.2, 5], at: [0, 3.6, -7], at2: [0, 3.4, -7.6], min: 12,
      say: [['n', 'After this, Joseph of Arimathea, who was a disciple of Jesus—but secretly because of his fear of the Jews—asked Pilate that he might remove Jesus’s body. Pilate gave him permission; so he came and took his body away.', 'John 19:38']],
      go: c => { c.onCross(0); c.women(); c.walk('joseph', [[5.5, 8], [3.5, 0], [1.3, -5.6]], 0.5, 1.15, 'walk', 'still', [CX, CZ]); c.walk('servant', [[7.6, 8.6], [5, 0.6], [2.6, -5.2]], 0.5, 1.12, 'walk', 'still', [CX, CZ]); c.walk('servant2', [[6.6, 11], [4.4, 2], [-0.9, -5]], 0.5, 1.15, 'walk', 'still', [CX, CZ]); c.prop('ladder', CX + 0.02, CZ - 1.05, 0, 0, 0.27); } },
    { cam: [9.5, 3.1, -5.4], cam2: [7.6, 3.3, -4.6], at: [0, 3.55, -7.7], at2: [0, 3.2, -7.4], min: 13,
      say: [['n', 'After he bought some linen cloth, Joseph took him down and wrapped him in the linen.', 'Mark 15:46']],
      go: c => { const k = ease((c.t - 2.5) / 8); c.onCross(k); c.women(); c.prop('ladder', CX + 0.02, CZ - 1.05, 0, 0, 0.27); const s = c.prop('sling', CX, CZ + 0.02, 0, HILL + 2.16); for (const b of s.children) b.scale.y = 0.72 + k * 0.5;
        c.put('servant', CX + 0.02, CZ - 0.62, 0, HILL + 1.25); c.act('servant', 'hold'); c.put('joseph', CX - 0.55, CZ + 0.95 + k * 0.12, 2.75); c.act('joseph', k < 0.75 ? 'reach' : 'hold'); c.put('nicodemus', CX + 0.62, CZ + 0.92 + k * 0.12, -2.75); c.act('nicodemus', k < 0.75 ? 'reach' : 'hold'); } },
    { view: c => { const p = c.along([[2.6, 11.5], [-5, 8.6], [-12.4, 2.4]], 1.5 + c.t * 1.02), k = ease(c.t / 9); return [[p.x - 2.6, 1.55, p.z + mix(3.6, 2.2, k)], [p.x + 0.5, 1.15, p.z + 0.2]]; }, min: 9,
      say: [['n', 'Nicodemus (who had previously come to him at night) also came, bringing a mixture of about seventy-five pounds of myrrh and aloes.', 'John 19:39']],
      go: c => { const p = [[2.6, 11.5], [-5, 8.6], [-12.4, 2.4]]; c.walk('nicodemus', p, 0, 1.2, 'bear', 'still', SL); c.load('nicodemus', 'sack', 0.27, 0.86); c.walk('servant2', p.map(([x, z]) => [x + 1.5, z + 0.9]), 0, 1.16, 'bear', 'still', SL); c.load('servant2', 'sack', 0.27, 0.86, 'b'); c.laid(0.86); c.put('joseph-kneel', SL[0] - 1.02, SL[1] + 0.35, Math.PI / 2); c.act('joseph-kneel', 'tend'); } },
    { cam: [-11.5, 1.5, 3.3], cam2: [-12.2, 1.25, 2.6], at: [-14.5, 0.55, 0.3], at2: [-14.5, 0.5, 0.1], min: 9,
      say: [['n', 'They took Jesus’s body and wrapped it in linen cloths with the fragrant spices,', 'John 19:40']],
      go: c => { c.laid(0.86 + 0.14 * ease((c.t - 1) / 5)); c.put('joseph-kneel', SL[0] - 1.02, SL[1] + 0.35, Math.PI / 2); c.act('joseph-kneel', 'tend'); c.put('nicodemus-kneel', SL[0] + 1.02, SL[1] - 0.55, -Math.PI / 2); c.act('nicodemus-kneel', 'tend'); c.prop('spices', SL[0] + 1.1, SL[1] + 0.35, 0.4); c.put('marymother-kneel', SL[0] + 0.1, SL[1] - 2.05, 0); c.act('marymother-kneel', 'weep'); } },
    { cam: [-17.2, 1.7, 2.9], cam2: [-16.6, 1.5, 2.5], at: [-14.4, 0.5, 0.2], at2: [-14.4, 0.5, 0], min: 6,
      say: [['n', 'according to the burial custom of the Jews.', 'John 19:40']],
      go: c => { c.laid(2); c.put('joseph-kneel', SL[0] - 1.02, SL[1] - 0.5, Math.PI / 2); c.act('joseph-kneel', 'tend'); c.put('nicodemus-kneel', SL[0] + 1.02, SL[1] + 0.1, -Math.PI / 2); c.act('nicodemus-kneel', 'tend'); c.prop('spices', SL[0] + 1.15, SL[1] + 0.95, 0.4); c.put('magdalene', SL[0] + 2.1, SL[1] - 1.9, toward(SL[0] + 2.1, SL[1] - 1.9, ...SL)); c.act('magdalene', 'weep'); c.put('servant', SL[0] + 2.9, SL[1] + 0.3, -1.4); c.act('servant', 'still'); } },
    { light: ['evening', 'dusk'], cam: [-24, 1.9, -11.2], cam2: [-26.4, 1.7, -11.6], at: [-17.5, 1.0, -16], at2: [-28.5, 0.95, -16], min: 11.5,
      say: [['n', 'There was a garden in the place where he was crucified. A new tomb was in the garden; no one had yet been placed in it.', 'John 19:41']],
      go: c => { const d = c.t * 0.95, h = c.along(gate, d), f = h.r; c.bearers(h.x, h.z, f); const w = c.along(gate, d - 4); c.put('magdalene', w.x, w.z + 0.5, f); c.act('magdalene', 'walk', 0.95); const v = c.along(gate, d - 4.8); c.put('othermary', v.x, v.z - 0.5, f); c.act('othermary', 'walk', 0.95); } },
    { light: 'dusk', lamp: ['#ffae62', 9], cam: [-34.05, 1.55, -14.75], cam2: [-34.3, 1.45, -14.85], at: [-35.5, 0.75, -17], at2: [-35.6, 0.68, -17], fov: 64, min: 9,
      say: [['n', 'They placed Jesus there because of the Jewish day of preparation and since the tomb was nearby.', 'John 19:42']],
      go: c => { c.prop('wrapped', BX + 0.08, BZ, -Math.PI / 2, T.benchY + 0.08); c.put('joseph-kneel', -36.05, -16.1, 2.85); c.act('joseph-kneel', 'tend', 0.5); c.put('nicodemus', -36.5, -15.05, 2.5); c.act('nicodemus', 'still'); c.prop('lamp', -36.5, -17.15, 0.6, T.benchY + 0.14); } },
    { light: 'dusk', cam: [-27.2, 1.75, -18.6], cam2: [-28.2, 1.6, -18.2], at: [-32.4, 0.9, -15], at2: [-32.6, 0.85, -15.6], min: 10,
      say: [['n', 'He left after rolling a great stone against the entrance of the tomb.', 'Matt 27:60']],
      go: c => { const k = ease((c.t - 1.2) / 6.5); c.stone(k); const z = mix(T.open, T.shut, k), busy = k > 0.01 && k < 0.99; for (const [n, x, dz] of [['joseph', T.x + 0.95, 1.12], ['servant', T.x + 0.4, 1.25]]) { c.put(n, x, z + dz, Math.PI + (n === 'joseph' ? 0.35 : 0)); c.act(n, busy ? 'push' : 'still', busy ? 1.1 : 0.4); } c.put('nicodemus', -30.2, -13.2, toward(-30.2, -13.2, T.x, T.z)); c.act('nicodemus', 'still'); } },
    { light: 'dusk', cam: [-25.2, 1.5, -10.6], cam2: [-24.2, 1.9, -10.1], at: [-29.6, 0.8, -14.2], at2: [-29.8, 0.9, -14.4], min: 8.5,
      say: [['n', 'Mary Magdalene and the other Mary were seated there, facing the tomb.', 'Matt 27:61']],
      go: c => { c.stone(1); c.watchers(); } },
  ] },
  { id: 'race', site: 'golgotha', title: 'Peter and John run to the tomb', ref: 'John 20:1-10', when: 'Sunday, very early', at: [-22.5, -17.2], stand: [-24.5, -15.4], look: [-33, -16], light: 'dark', stone: 0, shots: [
    { cam: [-26.5, 1.6, -11.5], cam2: [-28, 1.5, -12.3], at: [-21, 1.2, -16], at2: [-31.8, 1.0, -15.4], min: 10.5,
      say: [['n', 'On the first day of the week Mary Magdalene came to the tomb early, while it was still dark. She saw that the stone had been removed from the tomb.', 'John 20:1']],
      go: c => { c.walk('magdalene', [[-19.5, -16], [-25, -16], [-29.4, -15.7]], 0, 1.15, 'bear', 'still', [T.x, T.z + 0.6]); c.load('magdalene', 'spices', 0.3, 0.9, '', 0.5); } },
    { light: 'dark', cam: [12.6, 1.6, 22.4], cam2: [13.2, 1.6, 21.6], at: [16.4, 1.35, 18.2], at2: [16.6, 1.4, 18], min: 9,
      say: [['n', 'So she went running to Simon Peter and to the other disciple, the one Jesus loved, and said to them,', 'John 20:2'], ['mary', 'They’ve taken the Lord out of the tomb, and we don’t know where they’ve put him!', 'John 20:2']],
      go: c => { c.walk('magdalene', [[4.5, 15.5], [12, 17.4], [15.2, 18]], 0, 3, 'run', 'talk', [17.2, 18]); c.put('peter', 17.3, 17.5, toward(17.3, 17.5, 15, 18)); c.act('peter', 'stand'); c.put('john', 17.1, 18.9, toward(17.1, 18.9, 15, 18)); c.act('john', 'stand'); } },
    { light: ['dark', 'first'], view: c => { const p = c.along(c.run, 3 + c.t * 4.3), s = Math.sin(p.r), k = Math.cos(p.r), side = mix(3.4, 2.4, ease(c.t / 9)); return [[p.x + s * 5.4 + k * side, 1.45 + c.g(p.x, p.z), p.z + k * 5.4 - s * side], [p.x + s * 0.2, 1.05 + c.g(p.x, p.z), p.z + k * 0.2]]; }, min: 9,
      say: [['n', 'At that, Peter and the other disciple went out, heading for the tomb. The two were running together, but the other disciple outran Peter and got to the tomb first.', 'John 20:3-4']],
      go: c => { c.runner('john', 3 + c.t * 4.5, 0.4, 4.5); c.runner('peter', 3 + c.t * 3.95, -0.55, 3.95); } },
    { light: 'first', lamp: ['#cfd8ee', 2.2], cam: [-36.45, 1.35, -14.95], cam2: [-36.3, 1.3, -15.1], at: [-33.5, 0.85, -16.1], at2: [-33.4, 0.9, -16.1], fov: 62, min: 6.5,
      say: [['n', 'Stooping down, he saw the linen cloths lying there, but he did not go in.', 'John 20:5']],
      go: c => { c.cloths(); if (c.t < 1) { c.put('john', -31.4, -15.95, -Math.PI / 2); c.act('john', 'still'); } else { c.hide('john'); c.put('john-kneel', -31.75, -15.95, -Math.PI / 2); c.act('john-kneel', 'peer'); } } },
    { light: 'first', lamp: ['#dfe0ea', 4], cam: [-36.6, 1.5, -14.75], cam2: [-36.5, 1.42, -14.8], at: [-34.2, 1.0, -16.2], at2: [-34.9, 0.85, -16.7], fov: 64, min: 10,
      say: [['n', 'Then, following him, Simon Peter also came. He entered the tomb and saw the linen cloths lying there.', 'John 20:6']],
      go: c => { c.cloths(); c.walk('peter', [[-32.9, -16], [-34.3, -15.95], [-34.9, -15.85]], 0.5, 0.75, 'walk', 'still', [BX, BZ]); } },
    { light: 'first', lamp: ['#e6e4ea', 4.5], cam: [-34.75, 1.3, -16.0], cam2: [-35.2, 1.2, -16.15], at: [-36.3, 0.62, -17.15], at2: [-36.5, 0.62, -17.15], fov: 52, min: 7.5,
      say: [['n', 'The wrapping that had been on his head was not lying with the linen cloths but was folded up in a separate place by itself.', 'John 20:7']], go: c => c.cloths() },
    { light: 'first', lamp: ['#ecdfcf', 5], cam: [-36.5, 1.5, -14.8], cam2: [-36.4, 1.5, -14.95], at: [-34.6, 1.05, -16.3], at2: [-34.5, 1.1, -16.3], fov: 62, min: 8,
      say: [['n', 'The other disciple, who had reached the tomb first, then also went in, saw, and believed.', 'John 20:8']],
      go: c => { c.cloths(); c.put('peter', -35.1, -15.15, 2.9); c.act('peter', 'still'); c.walk('john', [[-33.2, -16], [-34.35, -15.95]], 0.3, 0.7, 'walk', 'still', [BX, BZ]); } },
    { light: ['first', 'dawn'], cam: [-30.2, 2.1, -19.6], cam2: [-29.4, 2.6, -20.6], at: [-27.5, 1.1, -15.6], at2: [-21, 1.2, -15.6], min: 9,
      say: [['n', 'For they did not yet understand the Scripture that he must rise from the dead. Then the disciples returned to the place where they were staying.', 'John 20:9-10']],
      go: c => { const p = [...gate].reverse(); c.walk('john', p.map(([x, z]) => [x, z + 0.35]), 0, 1.05, 'walk', 'still'); c.walk('peter', p.map(([x, z]) => [x - 1.3, z - 0.55]), 0, 1.05, 'walk', 'still'); } },
  ] },
  { id: 'mary', explore: true, site: 'golgotha', title: 'Mary and the angels at the tomb', ref: 'John 20:11-18', when: 'Sunday, at sunrise', at: [-29.2, -13.2], stand: [-28.6, -15.4], look: [-33, -16], light: 'dawn', stone: 0, shots: [
    { light: ['first', 'dawn'], cam: [-27.4, 1.5, -12.6], cam2: [-29, 1.35, -13.4], at: [-31, 1.1, -15.7], at2: [-31.9, 1.05, -15.9], min: 9,
      say: [['n', 'But Mary stood outside the tomb, crying. As she was crying, she stooped to look into the tomb.', 'John 20:11']],
      go: c => { const k = ease((c.t - 5) / 1.5); if (k < 1) { c.put('magdalene', mix(-30.7, -31.6, k), mix(-15.6, -15.95, k), -Math.PI / 2); c.act('magdalene', c.t < 5 ? 'weep' : 'walk'); } else { c.hide('magdalene'); c.put('magdalene-kneel', -31.75, -15.95, -Math.PI / 2); c.act('magdalene-kneel', 'peer'); } } },
    { lamp: ['#fff0d2', 5.5], cam: [-34.0, 1.45, -14.72], cam2: [-34.5, 1.35, -14.8], at: [-35.4, 0.95, -17], at2: [-35.4, 0.92, -17], fov: 66, min: 9,
      say: [['n', 'She saw two angels in white sitting where Jesus’s body had been lying, one at the head and the other at the feet.', 'John 20:12']], go: c => c.angels() },
    { lamp: ['#fff0d2', 5.5], cam: [-36.5, 1.4, -14.75], cam2: [-36.3, 1.35, -14.9], at: [-34, 1.0, -16.5], at2: [-33.9, 1.0, -16.5], fov: 64, min: 9,
      say: [['n', 'They said to her,', 'John 20:13'], ['angel', 'Woman, why are you crying?', 'John 20:13'], ['mary', 'Because they’ve taken away my Lord, and I don’t know where they’ve put him.', 'John 20:13']],
      go: c => { c.angels(1.4); c.put('magdalene-kneel', -31.75, -15.95, -Math.PI / 2); c.act('magdalene-kneel', 'peer'); } },
    { light: 'glow', cam: [-31.9, 1.6, -13.6], cam2: [-31.4, 1.6, -13.7], at: [-29.4, 1.2, -16], at2: [-28.4, 1.25, -16.3], min: 8,
      say: [['n', 'Having said this, she turned around and saw Jesus standing there, but she did not know it was Jesus.', 'John 20:14']],
      go: c => { c.put('magdalene', -30.6, -15.7, -Math.PI / 2 + ease((c.t - 1) / 2) * 3.0); c.act('magdalene', c.t > 1 && c.t < 3 ? 'walk' : 'still', 0.5); c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -30.6, -15.7)); c.act('jesus', 'still'); } },
    { light: 'glow', cam: [-30.0, 1.6, -14.5], cam2: [-29.8, 1.6, -14.7], at: [-27.4, 1.32, -16.45], at2: [-27.4, 1.38, -16.45], fov: 36, min: 7,
      say: [['jesus', 'Woman, why are you crying? Who is it that you’re seeking?', 'John 20:15']],
      go: c => { c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -30.6, -15.7)); c.act('jesus', 'talk', 0.6); c.put('magdalene', -30.6, -15.7, toward(-30.6, -15.7, -27.3, -16.5)); c.act('magdalene', 'still'); } },
    { light: 'glow', cam: [-26.4, 1.75, -17.7], cam2: [-26.6, 1.7, -17.5], at: [-30.6, 1.28, -15.7], at2: [-30.6, 1.34, -15.7], fov: 34, min: 8,
      say: [['n', 'Supposing he was the gardener, she replied,', 'John 20:15'], ['mary', 'Sir, if you’ve carried him away, tell me where you’ve put him, and I will take him away.', 'John 20:15']],
      go: c => { c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -30.6, -15.7)); c.act('jesus', 'still'); const a = toward(-30.6, -15.7, -27.3, -16.5); c.put('magdalene', -30.6, -15.7, a + 1.1 * ease((c.t - 7) / 1.5)); c.act('magdalene', 'talk', 0.6); } },
    { light: 'glow', cam: [-29.3, 1.6, -15.0], cam2: [-29.05, 1.6, -15.2], at: [-27.3, 1.5, -16.5], at2: [-27.3, 1.54, -16.5], fov: 32, min: 4.5,
      say: [['jesus', 'Mary.', 'John 20:16']], go: c => { c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -29.7, -15.3)); c.act('jesus', 'still'); } },
    { light: 'glow', cam: [-28.1, 1.5, -12.5], cam2: [-28.0, 1.4, -12.9], at: [-28.9, 1.1, -16.1], at2: [-28.0, 1.0, -16.2], fov: 46, min: 8,
      say: [['n', 'Turning around, she said to him in Aramaic, “Rabboni!”—which means “Teacher.”', 'John 20:16']],
      go: c => { c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -28.6, -16.1)); c.act('jesus', 'still'); const k = ease((c.t - 2.6) / 1.6); if (k < 1) { c.put('magdalene', mix(-30.6, -28.7, k), mix(-15.7, -16.1, k), toward(-30.6, -15.7, -27.3, -16.5)); c.act('magdalene', k > 0 ? 'walk' : 'still'); } else { c.hide('magdalene'); c.put('magdalene-kneel', -28.5, -16.1, toward(-28.5, -16.1, -27.3, -16.5)); c.act('magdalene-kneel', 'pray'); } } },
    { light: 'glow', cam: [-30.2, 1.3, -14.0], cam2: [-29.9, 1.25, -14.1], at: [-27.8, 1.12, -16.3], at2: [-27.7, 1.18, -16.3], fov: 42, min: 12,
      say: [['jesus', 'Don’t cling to me, since I have not yet ascended to the Father. But go to my brothers and tell them that I am ascending to my Father and your Father, to my God and your God.', 'John 20:17']],
      go: c => { c.put('jesus', -27.3, -16.5, toward(-27.3, -16.5, -28.5, -16.1)); c.act('jesus', 'talk', 0.6); c.put('magdalene-kneel', -28.5, -16.1, toward(-28.5, -16.1, -27.3, -16.5)); c.act('magdalene-kneel', 'pray'); } },
    { light: 'glow', view: c => { const p = c.along(c.away, c.t * 1.9), k = ease(c.t / 10); return [[mix(-29.5, -27, k), mix(1.7, 4.2, k), mix(-13, -11, k)], [p.x, 1.1, p.z]]; }, min: 10,
      say: [['n', 'Mary Magdalene went and announced to the disciples,', 'John 20:18'], ['mary', 'I have seen the Lord!', 'John 20:18'], ['n', 'And she told them what he had said to her.', 'John 20:18']],
      go: c => { c.walk('magdalene', c.away, 0, 1.9, 'run', 'run'); } },
  ] },
];
SCENES.push(PENTECOST, COUNCIL_SCENE, AREOPAGUS, ...EPIC_SCENES); Object.assign(CAST, EPIC_CAST, PENT_CAST, ACTS_CAST); Object.assign(PROPS, EPIC_PROPS, PENT_PROPS, ACTS_PROPS); Object.assign(WHO, EPIC_WHO, PENT_WHO, ACTS_WHO); Object.assign(LIGHT, EPIC_LIGHT, PENT_LIGHT, ACTS_LIGHT);
// where a scene can play in this town: the cross-and-tomb area, or a town's own stage
export const stageOf = (W, d) => d.site === 'golgotha' ? W.calvary : W.stage && W.stage.id === d.site ? W.stage : null;
export const sceneById = id => SCENES.find(s => s.id === id);

// ---------- the player ----------
const CHARS = 13.5; // about how many letters are read each second
export class Film {
  constructor(viewer, def, done) {
    const v = this.v = viewer, W = this.W = v.W, K = this.K = stageOf(W, def); this.def = def; this.done = done; this.ox = K.ox; this.oz = K.oz; this.G = K.G; this.figs = {}; this.props = {}; this.group = new THREE.Group(); W.scene.add(this.group);
    this.run = [[22, 20.5], [6, 15], [-8, 4.5], [-16, -6], [-18, -15], [-20, -16], [-30.9, -15.9]];
    this.away = [[-28, -16], [-20, -16], [-16.8, -14], [-15.5, -6], [-9, 4], [4, 15]];
    if (K.all) for (const n of W.npcs) n.mesh.visible = true;
    this.hidden = W.npcs.filter(n => def.hide ? def.hide.test(n.name || '') : n.mesh.visible && Math.hypot(n.mesh.position.x - K.ox, n.mesh.position.z - K.oz) < 75).map(n => n.mesh); for (const m of this.hidden) m.visible = false;
    for (const k of ['player', 'colt', 'rider']) if (v[k] && v[k].visible) { v[k].visible = false; this.hidden.push(v[k]); }
    const s = W.sun, u = W.skyMesh.material.uniforms, hemi = W.scene.children.find(o => o.isHemisphereLight), c = v.camera;
    this.keep = { sun: s.color.clone(), k: s.intensity, off: W.sunOffset.clone(), a: u.a.value.clone(), b: u.b.value.clone(), dir: u.sun.value.clone(), night: u.night.value, hemi: hemi.intensity, env: W.scene.environmentIntensity, fog: W.scene.fog.color.clone(), exp: W.exposure, near: c.near, fov: c.fov, cen: W.center.clone(), lamp: K.lamp ? K.lamp.intensity : 0 };
    this.hemi = hemi; c.near = 0.12; this.ui(); this.shot(0);
  }
  // ----- helpers the shots use -----
  g(x, z) { return this.W.gy(x + this.ox, z + this.oz) - this.G; }
  fig(name) {
    let m = this.figs[name]; if (m) { m.visible = true; return m; }
    const o = CAST[name]; m = this.figs[name] = this.W.figure({ ...o, scale: o.scale || (o.female ? 0.96 : 1) }); m.userData.detail();
    if (o.glow) m.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.emissive = new THREE.Color('#fff3d8'); q.material.emissiveIntensity = q.material.roughness > 0.8 ? o.glow : 0.12; q.castShadow = false; } });
    this.group.add(m); return m;
  }
  put(name, x, z, face, y) { const m = this.fig(name); m.position.set(x + this.ox, this.G + (y ?? this.g(x, z)), z + this.oz); m.rotation.y = face; m.moving = 0; return m; }
  act(name, what, rate = 1) { const m = this.figs[name]; this.v.animFig(m, this.t * (what === 'walk' || what === 'bear' ? 5.2 : what === 'run' ? 10.5 : what === 'push' ? 4 : 2) * rate + name.length, what); }
  hide(name) { if (this.figs[name]) this.figs[name].visible = false; }
  prop(kind, x, z, face = 0, y, tilt = 0, tag = '') { const k = kind + tag; let m = this.props[k]; if (!m) { m = this.props[k] = PROPS[kind](this.W); this.group.add(m); } m.visible = true; m.position.set(x + this.ox, this.G + (y ?? this.g(x, z)) + (tilt ? HILL - (y ?? this.g(x, z)) : 0), z + this.oz); m.rotation.set(tilt, face, 0, 'YXZ'); return m; }
  load(name, kind, out, up, tag = '', size = 1) { const m = this.figs[name], r = m.rotation.y; this.prop(kind, m.position.x - this.ox + Math.sin(r) * out, m.position.z - this.oz + Math.cos(r) * out, r, m.position.y - this.G + up, 0, tag + 'load').scale.setScalar(size); }
  along(pts, d) { // where you are after d meters along a path, and which way you face
    let i = 0, L; for (; i < pts.length - 1; i++) { L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (d <= L || i === pts.length - 2) break; d -= L; }
    const a = pts[i], b = pts[i + 1], over = d >= L, k = Math.min(1.0001, d / L), r = toward(a[0], a[1], b[0], b[1]), n = pts[i + 2]; let turn = 0; if (n && k > 0.75) { turn = toward(b[0], b[1], n[0], n[1]) - r; turn = ((turn + Math.PI * 3) % TAU) - Math.PI; turn *= (k - 0.75) * 2; }
    if (i > 0 && k < 0.25) { let q = r - toward(pts[i - 1][0], pts[i - 1][1], a[0], a[1]); q = ((q + Math.PI * 3) % TAU) - Math.PI; turn = -q * (0.25 - k) * 2; }
    return { x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), r: r + turn, over };
  }
  walk(name, pts, t0, speed, how, then, face) { const p = this.along(pts, Math.max(0, this.t - t0) * speed), stop = p.over || this.t < t0; const m = this.put(name, p.x, p.z, p.r); if (p.over && face) { m.turn = Math.min(1, (m.turn || 0) + this.dt * 2); let d = toward(p.x, p.z, ...face) - p.r; d = ((d + Math.PI * 3) % TAU) - Math.PI; m.rotation.y = p.r + d * ease(m.turn); } else m.turn = 0; this.act(name, stop ? then : how, stop ? 0.5 : how === 'run' ? 1 : speed); return p.over; }
  runner(name, d, side, speed) { const p = this.along(this.run, d); this.put(name, p.x + Math.cos(p.r) * side, p.z - Math.sin(p.r) * side, p.r); this.act(name, 'run', speed / 4.3); }
  stone(k) { if (this.K.roll) this.K.roll(k); }
  army(name, fn) { // move a whole group of the town's own people; fn(i, home) gives [x, z, face, act, rate]
    let i = 0; for (const n of this.W.npcs) if (n.name === name) { const m = n.mesh, h = n.was ||= { x: m.position.x, z: m.position.z, r: m.rotation.y, y: m.position.y }, q = fn(i++, h); n.film = true; m.position.set(q[0], this.W.gy(q[0], q[1]), q[1]); m.rotation.y = q[2]; this.v.animFig(m, this.t * (q[3] === 'run' ? 10 : q[3] === 'walk' ? 5.2 : 2) * (q[4] || 1) + i * 1.7, q[3]); }
  }
  freeArmies() { for (const n of this.W.npcs) if (n.film) { n.film = false; n.mesh.position.set(n.was.x, n.was.y, n.was.z); n.mesh.rotation.y = n.was.r; } if (this.K.reset) this.K.reset(); }
  onCross(k) { // Jesus on the cross (k = 0), then let down gently in the linen (k = 1)
    let m = this.figs.him; if (!m) { m = this.figs.him = this.W.figure({ ...HIM, pose: 'cross' }); m.userData.detail(); this.group.add(m); } m.visible = true;
    m.position.set(CX + this.ox, this.G + HILL + mix(0.42, 0.04, k), CZ + 0.17 + k * 0.34 + this.oz); m.rotation.set(0.1 * k, 0, 0); m.scale.setScalar(1);
    const u = m.userData, a = mix(2.04, 0.35, ease(k * 1.6)); u.aR.rotation.set(0.05, 0, a); u.aL.rotation.set(0.05, 0, -a); u.eR.rotation.set(-0.1, 0, 0); u.eL.rotation.set(-0.1, 0, 0); u.head.rotation.set(0.55, 0, 0.2); u.lL.rotation.x = u.lR.rotation.x = 0.06;
  }
  laid(k) { // lying on the linen; the sheet is drawn up over him as k goes to 1; 2 = wrapped
    const [x, z] = SL, y = this.g(x, z); this.prop('slab', x, z, 0, y); this.prop('under', x, z, 0, y + 0.3);
    if (k > 1) { this.prop('wrapped', x, z + 0.02, 0, y + 0.42); return; }
    let m = this.figs.him2; if (!m) { m = this.figs.him2 = this.W.figure({ ...HIM, pose: 'cross' }); m.userData.detail(); const u = m.userData; for (const q of ['aR', 'aL']) u[q].rotation.set(0.05, 0, q === 'aR' ? 0.06 : -0.06); u.eR.rotation.set(-0.15, 0, 0); u.eL.rotation.set(-0.15, 0, 0); u.head.rotation.set(0.05, 0, 0); this.group.add(m); }
    m.visible = true; m.position.set(x + this.ox, this.G + y + 0.46, z - 0.9 + this.oz); m.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ'); m.scale.setScalar(1);
    const o = this.prop('over', x, z, 0, y + 0.37), n = o.geometry.attributes.position.count; o.geometry.setDrawRange(0, Math.floor(40 * k) * (n / 40));
  }
  women() { for (const [n, x, z, a] of [['marymother', -4.3, -2.6, 'weep'], ['magdalene', -5.5, -2.9, 'still'], ['othermary', -6.4, -3.6, 'weep'], ['john', -3.3, -2.1, 'still']]) { this.put(n, x, z, toward(x, z, CX, CZ)); this.act(n, a); } }
  watchers() { for (const [n, x, z, s] of [['magdalene-sit', -27.5, -12.7, ''], ['othermary-sit', -26.6, -12.1, 'b']]) { const f = toward(x, z, T.x, T.z); this.prop('seat', x, z, f, undefined, 0, s); this.put(n, x + Math.sin(f) * 0.05, z + Math.cos(f) * 0.05, f, this.g(x, z) - 0.13); this.act(n, 'sit', 0.3); } }
  bearers(x, z, r) {
    const s = Math.sin(r), k = Math.cos(r), b = this.prop('bier', x, z, r, this.g(x, z) + 0.88 + Math.abs(Math.cos(this.t * 4.9)) * 0.01), w = this.prop('wrapped', x, z, r, this.g(x, z) + 0.9); w.position.y = b.position.y + 0.05;
    for (const [n, a, c, o] of [['joseph', -0.52, 1.25, 0], ['nicodemus', 0.52, 1.25, 1], ['servant', -0.52, -1.25, 2], ['servant2', 0.52, -1.25, 3]]) { const px = x + a * k + c * s, pz = z - a * s + c * k; this.put(n, px, pz, r); this.v.animFig(this.figs[n], this.t * 4.9 + o * 1.7, 'bear'); }
  }
  cloths() { this.prop('cloths', BX + 0.35, BZ, -Math.PI / 2, T.benchY + 0.075); this.prop('folded', BX - 1.05, BZ + 0.02, 0.15, T.benchY + 0.1); }
  angels(turn = 0) { this.cloths(); for (const [n, x, a] of [['angel1', -36.35, 0.55], ['angel2', -34.35, -0.35]]) { const m = this.put(n, x, BZ + 0.3, turn ? mix(a, toward(x, BZ + 0.3, -32.2, -16), 0.75) : a, T.benchY - 0.43); this.act(n, 'perch', 0.6); if (!m.userData.lap) { const g = surface(30, 14, (u, t) => { const a = u * Math.PI * 2, k = Math.min(1, t / 0.3), d = Math.max(0, (t - 0.3) / 0.7), w = 1 + 0.05 * Math.sin(a * 7) * d; return [Math.sin(a) * (0.2 + d * 0.03) * w, 0.52 + Math.cos(a) * 0.1 * (1 - d) - d * 0.45, 0.02 + k * 0.38 + (d ? 0.04 + Math.cos(a) * 0.17 * Math.min(1, d * 7) : 0), 1]; }, '#fffdf6', true); m.userData.lap = new THREE.Mesh(g, this.v.W.clothMat); m.add(m.userData.lap); } } }
  // ----- running it -----
  light(A, B = A, k = 0) {
    const a = LIGHT[A], b = LIGHT[B], W = this.W, u = W.skyMesh.material.uniforms, C = (o, p, q) => o.set(p).lerp(new THREE.Color(q), k), d = new THREE.Vector3(...a.sun).lerp(new THREE.Vector3(...b.sun), k).normalize(), n = key => mix(a[key], b[key], k);
    C(W.sun.color, a.col, b.col); W.sun.intensity = n('k'); C(u.a.value, a.a, b.a); C(u.b.value, a.b, b.b); u.sun.value.copy(d); u.night.value = n('night'); this.hemi.intensity = n('hemi'); W.scene.environmentIntensity = n('env'); C(W.scene.fog.color, a.fog, b.fog); W.exposure = n('exp'); W.sunOffset.copy(d).multiplyScalar(220);
  }
  shot(i) {
    const S = this.def.shots, v0 = this.v; if (i >= S.length) { this.finish(); return; } if (i < 0) i = 0;
    this.i = i; this.t = 0; this.dt = 0; this.ending = 0; this.saying = -1; this.spoken = false; for (const o of [...Object.values(this.figs), ...Object.values(this.props)]) { o.visible = false; o.turn = 0; }
    this.freeArmies(); if (v0.opt.wind) v0.opt.wind(0); this.stone(this.def.stone); const s = S[i], len = s.say.reduce((n, l) => n + l[1].length / CHARS + 0.9, 0); this.len = Math.max(s.min, len); this.bar.style.width = (i / S.length * 100) + '%'; this.line(0);
  }
  line(n) {
    const s = this.def.shots[this.i], l = s.say[n], id = this.token = (this.token || 0) + 1; this.now = n; if (!l) { this.spoken = true; return; }
    this.saying = id; const [who, text, ref] = l, w = WHO[who]; this.cap.innerHTML = ''; if (w.name) { const b = document.createElement('b'); b.textContent = w.name; this.cap.append(b); } this.cap.append(document.createTextNode(text)); const r = document.createElement('span'); r.textContent = ref + ' (CSB)'; this.cap.append(r); this.cap.hidden = false;
    const next = () => { if (this.saying === id && !this.over) { this.saying = -1; clearTimeout(this.guard); this.guard = setTimeout(() => this.wait(() => { if (this.saying === -1 && !this.over) this.line(n + 1); }), 450); } };
    const then = s.say[n + 1] || (this.def.shots[this.i + 1]?.say || [])[0]; if (then && this.v.opt.warm) this.v.opt.warm(then[1], { kv: WHO[then[0]].kv });
    const time = text.length / CHARS + 1.2, p = this.v.opt.speak && this.v.opt.speak(text, { kv: w.kv, voice: 'rounded', rate: 0.94 });
    if (p && p.then) { p.then(ok => ok ? next() : this.later(next, time)); this.later(next, time * 1.9 + 4); } else this.later(next, time);
  }
  later(fn, s) { (this.timers ||= []).push({ s, fn, i: this.i }); } // counted in scene time, so Pause holds them
  wait(fn) { if (this.paused) this.held = fn; else fn(); }
  pause() { this.paused = !this.paused; this.btnP.textContent = this.paused ? 'Play' : 'Pause'; if (this.paused) { this.resume = this.saying > 0; if (this.v.opt.stopSpeak) { this.saying = -2; this.v.opt.stopSpeak(); } } else { if (this.held) { const f = this.held; this.held = null; f(); } else if (this.resume) this.line(this.now); } }
  skip(d) { if (this.v.opt.stopSpeak) { this.saying = -2; this.v.opt.stopSpeak(); } this.timers = []; clearTimeout(this.guard); this.held = null; if (this.paused) { this.paused = false; this.btnP.textContent = 'Pause'; } this.shot(this.i + d); }
  update(dt) {
    if (this.over) return; if (this.paused) dt = 0; const s = this.def.shots[this.i], v = this.v, W = this.W; this.t += dt; this.dt = dt;
    for (const q of this.timers || []) { q.s -= dt; if (q.s <= 0 && !q.done) { q.done = true; if (q.i === this.i) q.fn(); } } if (this.timers) this.timers = this.timers.filter(q => !q.done); if (this.over) return;
    const k = Math.min(1, this.t / this.len), e = ease(k) * 0.5 + k * 0.5; s.go && s.go(this);
    const L = s.light || this.def.light; Array.isArray(L) ? this.light(L[0], L[1], k) : this.light(L);
    const lamp = this.K.lamp; if (!lamp) ; else if (s.lamp) { lamp.color.set(s.lamp[0]); lamp.intensity = s.lamp[1] * (s.lamp[0] === '#ffae62' ? 0.94 + 0.05 * Math.sin(this.t * 9) + 0.03 * Math.sin(this.t * 23) : 1); } else lamp.intensity = 0;
    const [c, a] = s.view ? s.view(this) : [s.cam.map((q, i) => mix(q, (s.cam2 || s.cam)[i], e)), s.at.map((q, i) => mix(q, (s.at2 || s.at)[i], e))], cam = v.camera, tall = cam.aspect < 1, up = s.rel ? this.g(...s.rel) : 0, P = (p, o) => o.set(p[0] + this.ox, p[1] + this.G + up, p[2] + this.oz), look = P(a, new THREE.Vector3());
    P(c, cam.position); const fov = s.fov || 44; cam.fov = tall ? Math.min(78, fov * 1.42) : fov; cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld();
    W.sun.position.copy(look).add(W.sunOffset); W.sun.target.position.copy(look); const sc = W.sun.shadow.camera, sr = s.sh || 17; if (sc.right !== sr) { sc.left = sc.bottom = -sr; sc.right = sc.top = sr; sc.updateProjectionMatrix(); }
    if (this.spoken && this.t >= s.min && !this.ending) this.ending = 0.001; if (this.ending) this.ending += dt;
    this.black.style.opacity = this.ending ? Math.min(1, this.ending / 0.5) : Math.max(0, 1 - this.t / 0.6); this.title.style.opacity = this.i === 0 ? Math.min(1, this.t * 2) * Math.max(0, Math.min(1, 5.5 - this.t)) : 0;
    if (this.ending > 0.55) this.shot(this.i + 1);
  }
  ui() {
    const d = document.createElement('div'); d.className = 'sc-film'; d.innerHTML = '<div class="fl-black"></div><div class="fl-title"><b></b><span></span><i>The words are read from the Christian Standard Bible. How it looked is an informed guess.</i></div><div class="fl-top"><button data-f="back" aria-label="Back one part">‹</button><button data-f="pause">Pause</button><button data-f="next" aria-label="Skip to the next part">›</button><button data-f="close">Close</button></div><p class="fl-cap" hidden></p><div class="fl-bar"><div></div></div><div class="fl-end" hidden></div>';
    this.v.host.append(d); this.el = d; const q = s => d.querySelector(s); this.black = q('.fl-black'); this.title = q('.fl-title'); this.cap = q('.fl-cap'); this.bar = q('.fl-bar div'); this.endEl = q('.fl-end'); this.btnP = q('[data-f=pause]'); q('.fl-title b').textContent = this.def.title; q('.fl-title span').textContent = this.def.ref + ' · ' + this.def.when;
    d.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f; if (f === 'pause') this.pause(); else if (f === 'next') this.skip(1); else if (f === 'back') this.skip(this.t < 2 ? -1 : 0); else if (f === 'close') this.close(); else if (f === 'again') { this.endEl.hidden = true; this.over = false; this.shot(0); } else if (f.startsWith('play:')) { const id = f.slice(5); this.close(true); this.v.playScene(id); } else if (f.startsWith('ev:')) { this.close(true); this.v.evidence.open(f.slice(3)); } });
    this.v.host.classList.add('filming');
  }
  finish() {
    this.over = true; this.v.note && this.v.note('scene', this.def.id); this.bar.style.width = '100%'; this.cap.hidden = true; this.black.style.opacity = 0.55; const own = SCENES.filter(s => s.site === this.def.site), nx = own[own.indexOf(this.def) + 1];
    this.endEl.innerHTML = `<b>${this.def.title}</b><p>${this.def.ref}</p>${nx ? `<button data-f="play:${nx.id}">▶ Next: ${nx.title}</button>` : ''}${this.def.explore ? '<span>Explore the evidence</span>' + evidenceOrder.map(k => `<button data-f="ev:${k}">${EVIDENCE[k].button}</button>`).join('') : ''}<button class="ghost" data-f="again">Watch again</button><button class="ghost" data-f="close">Look around here</button>`; this.endEl.hidden = false; const b = this.endEl.querySelector('button'); b && b.focus && b.focus();
  }
  close(quiet) {
    if (this.shut) return; this.shut = this.over = true; clearTimeout(this.guard); if (this.v.opt.stopSpeak) { this.saying = -2; this.v.opt.stopSpeak(); }
    const K = this.keep, W = this.W, u = W.skyMesh.material.uniforms, c = this.v.camera; W.sun.color.copy(K.sun); W.sun.intensity = K.k; W.sunOffset.copy(K.off); u.a.value.copy(K.a); u.b.value.copy(K.b); u.sun.value.copy(K.dir); u.night.value = K.night; this.hemi.intensity = K.hemi; W.scene.environmentIntensity = K.env; W.scene.fog.color.copy(K.fog); W.exposure = K.exp; if (this.K.lamp) this.K.lamp.intensity = K.lamp; c.near = K.near; c.fov = K.fov; c.updateProjectionMatrix(); this.freeArmies(); if (this.v.opt.wind) this.v.opt.wind(0); this.stone(0);
    for (const m of this.hidden) m.visible = true; this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); W.scene.remove(this.group); this.el.remove(); this.v.host.classList.remove('filming'); this.done(quiet);
  }
}
