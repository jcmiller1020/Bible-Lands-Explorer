// The traveler you play: a finer figure than the townspeople, dressed from what you have chosen and earned (journey.js), and your colt.
import * as THREE from 'three';
import { surface, ball, tube } from './people.js';
import { makeMaterial } from './gfx.js';
import { buildAnimal } from './animals.js';
import { buildPerson, rng, movePerson } from './people.js';
const mix = (a, b, t) => a + (b - a) * t, PI = Math.PI, TAU = PI * 2;
const SKIN = { light: '#c99a72', olive: '#b0804f', brown: '#8f5f3c', deep: '#5f3d28' }, HAIR = { black: '#1b130e', brown: '#3a281a', chestnut: '#6a4528', grey: '#8d867c' };
const ROBE = { blue: '#3e5b7a', sand: '#d2c2a0', olive: '#767b52', rust: '#96523a', indigo: '#27386b', linen: '#f3eddf', purple: '#5d2b62', green: '#3f6b58' };
const MANTLE = { cream: '#c9b79a', brown: '#6b4a35', striped: '#e8dcc0', colors: '#b5462f', gold: '#efe3c6', travel: '#7a5f48', greek: '#f2ede2', ink: '#26313f' };
const TRIM = { plain: null, red: ['#8e3b2e', '#e2cf9c'], gold: ['#d9a93a', '#7a2f4a'], blue: ['#2f5f9a', '#f3eddf'] }, SASH = { leather: '#5a3d26', red: '#a5392c', stitched: '#2f4a7a' };
const COAT = ['#b5462f', '#d9a93a', '#2f5f8a', '#e6dcc6', '#5f7a3a', '#7a3f6d', '#d98a3a', '#3f7a7a'];
// the cloth of each mantle, as a color for every point
const WEAVE = {
  striped: (u, t) => { const k = (t * 42) % 10.5; return k < 1.2 ? '#2f3f5a' : k > 3 && k < 4 ? '#8e3b2e' : '#e8dcc0'; },
  colors: (u, t) => { const k = Math.floor(t * 41.99), s = Math.floor(k / 3); return k % 3 === 2 ? '#e9dcbc' : COAT[s % 8]; },
  gold: (u, t) => t > 0.93 ? '#d9a93a' : t > 0.88 && t < 0.905 ? '#d9a93a' : '#efe3c6',
  greek: (u, t) => t > 0.93 ? '#2f5f8a' : t > 0.89 && t < 0.905 ? '#2f5f8a' : '#f2ede2',
  ink: (u, t) => t > 0.94 ? '#d9b46a' : '#26313f',
  travel: (u, t) => t > 0.95 ? '#4f3b2b' : '#7a5f48',
};
export const robeColor = k => ROBE[k], mantleColor = k => MANTLE[k];

// sewn on over the robe: borders, a knotted sash, bags and instruments. S(angle, height, out) gives a point on the clothed body; angle 0 is the front.
function dressing(w) {
  return (put, S, o, seed) => {
    const ride = o.pose === 'ride', T = TRIM[w.trim], at = (a, y, out, k = 0.3) => S(a, y, out, k);
    // neckline
    put.push(surface(56, 4, (u, t) => { const p = at(u * TAU, mix(1.522, 1.494, t), 0.004 + 0.005 * Math.sin(t * PI)); return p; }, T ? (u, t) => Math.round(u * 56) % 4 < 2 ? T[0] : T[1] : '#' + new THREE.Color(o.robe).multiplyScalar(0.72).getHexString(), true));
    put.push(surface(3, 8, (u, t) => at((u - 0.5) * 0.16, mix(1.495, 1.405, t), 0.0065), T ? T[0] : '#' + new THREE.Color(o.robe).multiplyScalar(0.72).getHexString()));
    if (T && !ride) { // embroidered hem: two lines with a row of diamonds between them
      const n = 88, hem = o.hem, line = (y0, y1, c) => put.push(surface(n, 2, (u, t) => at(u * TAU, mix(y0, y1, t), 0.0045, undefined), c, true));
      line(hem + 0.014, hem + 0.002, T[0]); line(hem + 0.078, hem + 0.068, T[0]); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; put.push(surface(2, 4, (u, t) => { const q = 1 - Math.abs(t - 0.5) * 2; return at(a + (u - 0.5) * 0.15 * q, hem + 0.02 + t * 0.042, 0.005, undefined); }, i % 2 ? T[0] : T[1])); }
    }
    // the sash: a knot and two fringed ends
    const sc = o.belt, sx = -0.34; if (w.sash !== 'leather') {
      const thread = w.sash === 'stitched' ? '#e2bd5a' : '#e9d3a4'; put.push(surface(96, 2, (u, t) => at(u * TAU, mix(1.072, 1.058, t), 0.0175), (u) => Math.round(u * 96) % 4 < 2 ? thread : sc, true));
      const k = at(sx, 1.064, 0.03); put.push(ball(0.026, 0.024, 0.02, k[0], k[1], k[2], sc, 12, 8));
      if (!ride) for (const [d, L] of [[-0.06, 0.3], [0.07, 0.36]]) { put.push(surface(3, 10, (u, t) => { const p = at(sx + d * (0.5 + t) + (u - 0.5) * 0.13, mix(1.05, 1.05 - L, t), 0.03 + 0.004 * Math.sin(t * 7)); return p; }, (u, t) => t > 0.72 && t < 0.92 ? thread : sc)); for (let i = 0; i < 5; i++) { const p = at(sx + d * 1.5 + (i / 4 - 0.5) * 0.12, 1.05 - L, 0.032); put.push(tube([[p[0], p[1] + 0.004, p[2]], [p[0], p[1] - 0.02, p[2] + 0.002], [p[0] + (i - 2) * 0.001, p[1] - 0.04, p[2]]], 0.0026, thread, 4, 4)); } }
    } else { const b = at(-0.12, 1.064, 0.022); put.push(surface(20, 6, (u, t) => { const a = u * TAU, r = 0.021 + 0.004 * Math.cos(t * TAU); return [b[0] + Math.sin(a) * r, b[1] + Math.cos(a) * r * 1.1, b[2] + 0.004 * Math.sin(t * TAU), 1]; }, '#b98d3e', true)); }
    const strap = (a0, a1, y0, y1, c, side, r = 0.011, via = 1.475) => { // over one shoulder and down to the other hip, front and back
      for (const back of [0, 1]) put.push(surface(2, 24, (u, t) => { const q = Math.min(1, t * 1.02), a = mix(a0, a1, q), y = mix(via, y1, Math.pow(q, 0.92)) + (u - 0.5) * r * 2.4, p = at(back ? PI - a : a, y, 0.034 + (o.cloak ? 0.012 : 0)); p[3] = 0.9 + 0.12 * Math.abs(u - 0.5) * 2; return p; }, c)); };
    if (w.bag === 'satchel') { // a leather bag at the right hip
      strap(-0.95, 1.45, 1.47, 0.98, '#6b4326', 1); const c = at(1.52, 0.9, 0.075), X = c[0] + 0.012, Y = 0.88, Z = c[2] + 0.02, sq = v => Math.sign(v) * Math.pow(Math.abs(v), 0.55);
      put.push(surface(28, 14, (u, t) => { const a = u * TAU, k = Math.pow(Math.sin(mix(0.12, PI - 0.05, t)), 0.35); return [X + sq(Math.sin(a)) * 0.043 * k, Y + mix(0.105, -0.11, t), Z + sq(Math.cos(a)) * 0.125 * k, 0.88 + 0.12 * Math.sin(a * 3)]; }, '#7d5232', true));
      put.push(surface(14, 10, (u, t) => { const z = (u - 0.5) * 0.25 * (1 - 0.18 * t * t), b = Math.min(1, t * 2.4); return [X + mix(-0.03, 0.05, Math.sin(b * PI / 2)), Y + 0.112 - Math.max(0, t - 0.3) * 0.2, Z + z, 1]; }, (u, t) => t > 0.9 || u < 0.08 || u > 0.92 ? '#4f3320' : '#8d5f3b')); put.push(ball(0.008, 0.013, 0.013, X + 0.056, Y - 0.012, Z, '#c99a3e', 10, 8));
    }
    if (w.belt === 'gourd') { const c = at(-1.35, 0.98, 0.07), P = [[0, -0.17], [0.05, -0.165], [0.078, -0.12], [0.07, -0.06], [0.036, -0.02], [0.04, 0.012], [0.036, 0.035], [0.016, 0.055], [0.014, 0.085]]; put.push(surface(20, 24, (u, t) => { const q = t * (P.length - 1.001), i = Math.floor(q), r = mix(P[i][0], P[i + 1][0], q - i), y = mix(P[i][1], P[i + 1][1], q - i); return [c[0] + Math.sin(u * TAU) * r, 0.985 + y, c[2] + Math.cos(u * TAU) * r, 0.9 + 0.12 * Math.sin(u * 20 + y * 30)]; }, '#b98a4a', true)); put.push(ball(0.016, 0.014, 0.016, c[0], 1.075, c[2], '#5a3d26', 10, 6)); put.push(tube([[c[0], 0.97, c[2] + 0.036], [c[0] + 0.02, 1.0, c[2] + 0.03], [c[0] + 0.045, 1.06, c[2]]], 0.0045, '#5a3d26', 8, 5)); }
    if (w.belt === 'scribe') { const c = at(-0.95, 1.03, 0.04), r = -0.95; const B = (w2, h, d, dx, dy, dz, col) => { const g = new THREE.BoxGeometry(w2, h, d); g.rotateY(r); g.translate(c[0] + dx, c[1] + dy, c[2] + dz); const n = g.toNonIndexed(), m = n.attributes.position.count, a = new Float32Array(m * 3), k = new THREE.Color(col); for (let i = 0; i < m; i++) a.set([k.r, k.g, k.b], i * 3); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n; }; put.push(B(0.055, 0.27, 0.016, 0, -0.04, 0, '#8a6440'), B(0.03, 0.15, 0.006, 0.008 * Math.sin(r), -0.03, 0.009, '#3a2a1c')); for (const i of [-1, 0, 1]) put.push(tube([[c[0] + i * 0.009, c[1] - 0.02, c[2] + 0.014], [c[0] + i * 0.011, c[1] + 0.06, c[2] + 0.014], [c[0] + i * 0.013, c[1] + 0.135, c[2] + 0.012]], 0.0032, '#d2b06a', 6, 5)); put.push(ball(0.017, 0.012, 0.01, c[0] - 0.004, c[1] - 0.13, c[2] + 0.012, '#15110e', 10, 6)); }
    if (w.back === 'case') { strap(0.95, -1.45, 1.47, 1.0, '#5a3d26', -1); const A = [-0.16, 1.03, -0.235], B = [0.13, 1.44, -0.215]; const lerp = t => A.map((v, i) => mix(v, B[i], t)); put.push(surface(20, 22, (u, t) => { const a = u * TAU, c = lerp(mix(-0.06, 1.06, t)), e = t < 0.02 || t > 0.98 ? 0 : 1, band = (t > 0.1 && t < 0.15) || (t > 0.8 && t < 0.85), r = (0.046 + (band ? 0.005 : 0)) * e, n = [0.82, -0.57]; return [c[0] + Math.sin(a) * r * n[0], c[1] + Math.sin(a) * r * n[1], c[2] - Math.cos(a) * r, 0.9 + 0.1 * Math.cos(a)]; }, (u, t) => (t > 0.08 && t < 0.16) || (t > 0.78 && t < 0.87) ? '#c99a3e' : '#7a4a2c', true)); }
    if (w.back === 'lyre') { strap(0.95, -1.45, 1.47, 1.0, '#5a3d26', -1); const Z = -0.205, r = 0.35, R = (x, y) => [x * Math.cos(r) - y * Math.sin(r), 1.26 + x * Math.sin(r) + y * Math.cos(r)], V = (x, y, z = 0) => [...R(x, y), Z + z]; put.push(surface(26, 10, (u, t) => { const a = u * TAU, b = (t - 0.5) * PI, x = Math.sin(a) * Math.cos(b) * 0.125, y = -0.14 + Math.sin(b) * 0.085; return V(x, y, Math.cos(a) * Math.cos(b) * 0.032); }, '#8d5a32', true)); for (const s of [-1, 1]) put.push(tube([V(s * 0.1, -0.12), V(s * 0.15, 0.02), V(s * 0.125, 0.15), V(s * 0.155, 0.24)], 0.012, '#8d5a32', 16, 8)); put.push(tube([V(-0.175, 0.2), V(0, 0.205), V(0.175, 0.2)], 0.012, '#6b4226', 8, 8)); for (let i = 0; i < 7; i++) put.push(tube([V(-0.055 + i * 0.018, -0.13, -0.035), V(-0.065 + i * 0.022, 0.03, -0.02), V(-0.078 + i * 0.026, 0.2, -0.013)], 0.0016, '#f0e2c0', 4, 4)); }
  };
}
export function heroLook(w, pose) {
  const f = w.figure === 'woman', head = w.head === 'hood' ? 'scarf' : w.head, cloak = w.mantle === 'none' ? null : MANTLE[w.mantle];
  return { female: f, fine: true, skin: SKIN[w.skin], hairColor: HAIR[w.hair], beard: !f && w.beard !== 'none', beardLength: w.beard === 'full' ? 0.06 : 0.016, young: true, robe: ROBE[w.robe], cloak, weave: WEAVE[w.mantle] || null, belt: SASH[w.sash], head, hairLong: f && head === 'bare', headColor: w.head === 'hood' ? MANTLE.travel : w.head === 'turban' ? '#efe6d0' : w.head === 'veil' ? '#d9c6a0' : w.head === 'cap' ? '#6b4a2f' : '#e6dcc6', stripes: w.robe === 'linen' ? '#3c5a86' : null, tassels: w.robe === 'linen' ? 0.09 : 0, hem: f ? 0.09 : 0.24, girth: 1, longSleeves: f, scale: f ? 0.97 : 1.01, pose, dress: dressing(w), seed: 4242 };
}
const box = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
// a small golden book: the prize for finding every scroll
export function goldCodex(W) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#e0ad3c', metalness: 0.9, roughness: 0.28, envMapIntensity: 1.3, emissive: '#5a3a08', emissiveIntensity: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: '#a8741c', metalness: 0.85, roughness: 0.4 }), page = new THREE.MeshStandardMaterial({ color: '#f3e8cc', roughness: 0.9 }), gem = new THREE.MeshStandardMaterial({ color: '#9c2434', metalness: 0.2, roughness: 0.15 });
  for (const s of [-1, 1]) box(g, new THREE.BoxGeometry(0.17, 0.23, 0.008), gold, 0, 0, s * 0.024); box(g, new THREE.CylinderGeometry(0.027, 0.027, 0.23, 14, 1, false, PI, PI), gold, -0.083, 0, 0); box(g, new THREE.BoxGeometry(0.16, 0.218, 0.038), page, 0.002, 0, 0);
  for (const s of [-1, 1]) { box(g, new THREE.BoxGeometry(0.014, 0.13, 0.006), dark, 0, 0.012, s * 0.03); box(g, new THREE.BoxGeometry(0.086, 0.014, 0.006), dark, 0, 0.034, s * 0.03); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, new THREE.SphereGeometry(0.008, 12, 8), gem, a * 0.068, b * 0.098, s * 0.03); for (const a of [-1, 1]) { box(g, new THREE.BoxGeometry(0.004, 0.216, 0.003), dark, a * 0.078, 0, s * 0.029); box(g, new THREE.BoxGeometry(0.156, 0.004, 0.003), dark, 0, a * 0.108, s * 0.029); } }
  return g;
}
export function buildHero(W, w, pose) {
  const cloth = W.heroCloth ||= makeMaterial('#ffffff', 'cloth', { vertexColors: true, rough: 0.9, env: 0.6, side: THREE.DoubleSide, local: true, bump: 0.035 }), skin = W.skinMat || W.figure({}) && W.skinMat;
  const g = buildPerson(heroLook(w, pose), rng(4242), cloth, skin, () => {}); g.userData.detail(); const u = g.userData; u.hero = true;
  if (!pose && w.hand === 'staff') { const s = u.staff = new THREE.Group(), wood = W.mat('#7a5433', { kind: 'wood' }); const P = [[0, -1.02, 0], [0.008, -0.4, 0.004], [-0.004, 0.25, 0], [0.004, 0.62, 0], [0.03, 0.74, 0.01], [0.09, 0.79, 0.02], [0.125, 0.73, 0.02], [0.1, 0.67, 0.02]].map(p => new THREE.Vector3(...p)); box(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.0145, 9), wood, 0, 0, 0); box(s, new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10), W.mat('#4a3020', { kind: 'cloth' }), 0, 0, 0); s.position.set(0.004, -0.29, 0.03); u.eR.add(s); }
  if (w.hand === 'codex' && !pose) { const c = u.codex = goldCodex(W); c.position.set(0.035, -0.235, 0.02); c.rotation.set(0.1, PI / 2, 0.05); u.eL.add(c); }
  return g;
}
// after the usual walking joints: a staff is planted step by step, a book is held against the chest
export function poseHero(u, ph, act) {
  if (u.staff) { const s = act === 'walk' ? Math.sin(ph) : 0; u.aR.rotation.x = -0.5 + s * 0.24; u.eR.rotation.x = -0.72 - s * 0.1; u.aR.rotation.z = 0.2; u.staff.rotation.set(-(u.aR.rotation.x + u.eR.rotation.x) + s * 0.12, 0, -0.2); }
  if (u.codex) { u.aL.rotation.x = -0.42; u.eL.rotation.x = -1.35; u.aL.rotation.z = -0.02; u.aL.rotation.y = 0.5; }
}
export const buildColt = (W, w) => { const old = W.hideMat || (W.animal('sheep'), W.hideMat); return buildAnimal('colt', old, {}, { coat: w.coat, cloth: { red: '#8e3b2e', blue: '#2f4a7a', purple: '#5d2b62', green: '#4f6a3a' }[w.cloth], edge: w.cloth === 'purple' ? '#d9a93a' : '#e2cf9c', garland: w.gear === 'garland', bells: w.gear === 'bells', tassels: w.gear === 'tassels' }); };
