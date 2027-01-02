// The crossing of the sea (Exodus 14-15): walls of water, the pillar of cloud and fire, Israel walking through, and Pharaoh's chariots held back behind.
// x is east: Egypt is at -x, the wilderness at +x. The sea runs north to south between them, far narrower than any real lake or gulf so that both shores can be seen.
import * as THREE from 'three';
import { HIGH } from './gfx.js';
import { chariot, papyrus } from './egypt.js';
import { ss, hum, TAU, PI, WOOD, toward, cast, flame, plain } from './kit.js';
import { part, join, walker, beast, Herd, Pack } from './crowd.js';

const mix = (a, b, t) => a + (b - a) * t, HALF = 17, OUT = 20, BED = -9.6;
export const SHORE = 96;

// ---------- water ----------
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 9.1) * 0.15; }`;
function waterMat(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#1d6273', roughness: 0.1, metalness: 0.02, envMapIntensity: 1.1, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uRough; varying vec3 vW; varying float vSteep;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 w0 = (modelMatrix * vec4(position, 1.0)).xyz; float wv = sin(w0.x * 0.21 + uT * 1.3 + w0.y * 0.5) * 0.07 + sin(w0.z * 0.17 + w0.x * 0.06 + uT) * 0.09 + uRough * sin(w0.x * 0.5 + w0.z * 0.35 + uT * 3.1) * 0.45;
      transformed += objectNormal * wv; vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vSteep = 1.0 - abs(normalize(objectNormal).y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT, uRough; varying vec3 vW; varying float vSteep; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float st = smoothstep(0.25, 0.8, vSteep); vec2 pw = vec2(vW.x * 0.9 + sin(vW.y * 0.7) * 0.3, vW.y * 0.3 - uT * 0.55), pf = vW.xz * 0.5 + vec2(uT * 0.25, uT * 0.1);
      float streak = fb(pw * vec2(2.2, 1.0)), cap = fb(pf), far = smoothstep(260.0, 60.0, length(vViewPosition));
      float foam = mix(smoothstep(0.66 - uRough * 0.25, 0.82, cap) * 0.5, smoothstep(0.5, 0.78, streak) * 0.5, st) * far;
      foam += st * smoothstep(-2.2, 0.5, vW.y) * smoothstep(0.35, 0.6, fb(vW.xy * 1.3 + vec2(uT, -uT * 0.4))) * 0.75; // white along the top
      vec3 thin = mix(vec3(0.02, 0.13, 0.17), vec3(0.09, 0.42, 0.44), smoothstep(-9.0, 0.5, vW.y)); diffuseColor.rgb = mix(diffuseColor.rgb, thin, st * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.93, 0.94), clamp(foam, 0.0, 0.9));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.8, clamp(foam, 0.0, 1.0));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e = 0.12; vec2 q = mix(vW.xz * 0.7 + uT * 0.22, vec2(vW.x * 1.1, vW.y * 0.6 - uT * 0.7), step(0.5, st)); float n0 = fb(q), nx = fb(q + vec2(e, 0.0)) - n0, ny = fb(q + vec2(0.0, e)) - n0; vec3 d = mix(vec3(nx, 0.0, ny), vec3(nx, ny, 0.0), step(0.5, st)); normal = normalize(normal - (viewMatrix * vec4(d, 0.0)).xyz * 2.0 * far); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.02, 0.16, 0.17) * st * smoothstep(-8.0, 0.0, vW.y) * uGlow;').replace('uniform float uT, uRough;', 'uniform float uT, uRough, uGlow;');
  };
  return m;
}
// two walls that can open and close. open: 1 = the way through, 0 = calm sea
function makeSea(W) {
  const u = { uT: { value: 0 }, uRough: { value: 0 }, uGlow: { value: 1 } }, mat = waterMat(u), NX = 120, NV = 20, X0 = -118, X1 = 118, sides = [];
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NX + 1) * NV * 3), 3));
    for (let i = 0; i < NX; i++) for (let j = 0; j < NV - 1; j++) { const a = i * NV + j, b = a + NV; s > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; W.scene.add(m);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1200, 620, 110, 44).rotateX(-PI / 2).translate(0, 0, s * 310), mat); f.position.y = -0.03; f.receiveShadow = true; W.scene.add(f); sides.push({ s, g, f });
  }
  const sea = { u, half: HALF, fill: 0, open: 1, spray: 0, set(open) {
    if (this.open === open && this.made) return; this.open = open; this.made = true; const h0 = this.half = HALF * ss(0, 0.75, open), fill = this.fill = 1 - ss(0.1, 1, open);
    for (const { s, g, f } of sides) {
      const p = g.attributes.position; f.position.z = s * (h0 + OUT);
      for (let i = 0; i <= NX; i++) {
        const x = mix(X0, X1, i / NX), h = h0 + (0.9 * Math.sin(x * 0.11 + s) + 0.5 * Math.sin(x * 0.31 + s * 2)) * Math.min(1, h0 / 6), y = W.gy(x, s * h), D = Math.max(0, -y), y0 = D ? y - 0.3 + (D + 0.3) * fill : -0.1, rise = D * (1 - fill), crest = rise * (0.07 + 0.03 * Math.sin(x * 0.4 + s)), lean = rise * 0.34;
        for (let j = 0; j < NV; j++) { const t = (j - 1) / (NV - 2); let Y, Z; if (!j) { p.setXYZ(i * NV, x, D ? y0 - 0.7 : -0.1, 0); continue; } // the first row lies along the middle, so rising water has a surface
          if (t <= 0.65) { const a = t / 0.65 * PI / 2; Y = D ? mix(y0, crest, Math.sin(a)) : -0.1; Z = h + lean * (1 - Math.cos(a)); } else { const q = (t - 0.65) / 0.35; Y = mix(D ? crest : -0.1, 0, ss(0, 1, q)); Z = mix(h + lean, h0 + OUT + 0.5, q); } p.setXYZ(i * NV + j, x, Y, s * Z); }
      }
      p.needsUpdate = true; g.computeVertexNormals();
    }
    if (this.mist) { this.mist.uniforms.uHalf.value = h0; }
  } };
  return sea;
}

// ---------- cloud, spray and dust: soft round puffs, placed by the graphics chip ----------
function puffs(W, n, body, uniforms, blend = THREE.NormalBlending) {
  const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = W.r(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, ...uniforms }, transparent: true, depthWrite: false, blending: blend,
    vertexShader: `attribute vec4 seed; uniform float uT; ${Object.entries(uniforms).map(([k, v]) => `uniform ${typeof v.value === 'number' ? 'float' : 'vec3'} ${k};`).join(' ')} varying vec2 vQ; varying float vA; varying vec3 vC; void main(){ vec3 c = vec3(0.0), co = vec3(1.0); float sz = 1.0, al = 1.0; ${body} vQ = position.xy; vA = al; vC = co; float a = seed.w * 6.28 + uT * 0.1 * (seed.x - 0.5), ca = cos(a), sa = sin(a); vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += vec2(position.x * ca - position.y * sa, position.x * sa + position.y * ca) * sz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vQ; varying float vA; varying vec3 vC; ${NOISE} void main(){ float r = length(vQ), k = smoothstep(1.0, 0.05, r + (fb(vQ * 2.2 + vC.r * 5.0) - 0.5) * 0.55); float a = k * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC * (0.88 + 0.16 * vQ.y), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; W.scene.add(o); W.anim.push(t => { m.uniforms.uT.value = t; }); return { mesh: o, uniforms: m.uniforms };
}
function pillarOf(W) { // a tall column that turns slowly; uFire: 0 = cloud by day, 1 = fire by night
  const at = new THREE.Vector3(), q = puffs(W, HIGH ? 190 : 110, `float h = fract(seed.y + uT * 0.018), k = pow(h, 1.25), an = seed.x * 6.28 + uT * (0.35 - 0.2 * h) + k * 5.0, R = uR * (0.75 + 0.35 * sin(h * 9.0 + 1.0) * 0.5 + h * 0.5) * sqrt(0.2 + 0.8 * seed.z);
    c = uAt + vec3(cos(an) * R, k * uTall, sin(an) * R); sz = uR * mix(0.75, 1.25, seed.w) * (1.0 + h * 0.5); al = 0.34 * smoothstep(0.0, 0.05, h) * smoothstep(1.0, 0.7, h); float core = 1.0 - sqrt(seed.z), fl = 0.75 + 0.35 * sin(uT * 5.0 + seed.x * 30.0);
    vec3 day = mix(vec3(0.72, 0.74, 0.79), vec3(1.0, 0.97, 0.92), 0.35 + 0.65 * seed.w), night = mix(vec3(0.10, 0.10, 0.15), vec3(1.7, 0.5, 0.07) * fl, smoothstep(0.05, 0.6, core + 0.35 * (1.0 - h) * seed.w)); co = mix(day * uDay, night, uFire);`, { uAt: { value: at }, uR: { value: 11 }, uTall: { value: 105 }, uFire: { value: 0 }, uDay: { value: 1 } });
  const lamp = new THREE.PointLight('#ff9a4a', 0, 150, 1.6); W.scene.add(lamp);
  return { at, u: q.uniforms, lamp, set(x, z, fire = 0, r = 11, day = 1) { at.set(x, W.gy(x, z) - 2, z); q.uniforms.uFire.value = fire; q.uniforms.uR.value = r; q.uniforms.uDay.value = day; lamp.position.set(x + 14, 16, z); lamp.intensity = fire * 1500; } };
}

// ---------- chariots: body, wheels, two horses, a driver and an archer as one shape ----------
function chariotGeo(W, cell) {
  const g = new THREE.Group(), wheels = new THREE.Group(), fake = { gy: () => 0, colliders: [], mat: (...a) => W.mat(...a), add(geo, c, x, y, z, r = 0) { const m = new THREE.Mesh(geo, typeof c === 'string' ? W.mat(c) : c); m.position.set(x, y, z); m.rotation.y = r; (Math.abs(x) > 0.7 && y < 0.6 ? wheels : g).add(m); } }; chariot(fake, 0, 0, 0);
  const all = new THREE.Group(); all.add(g, wheels); const out = [part(wheels, all, 0, [0.5, 0, 99, 0])]; wheels.visible = false; out.push(part(all, all, 0)); // swing size over 50 = turning wheel
  const man = (look, x, z, pose) => { const f = W.figure(look), u = f.userData, r = new THREE.Group(); u.detail(); u.far.visible = false; r.add(f); f.position.set(x, 0.64, z); pose(u); out.push(part(r, r, cell * 0.72)); };
  const kilt = { robe: '#efe6d2', skin: '#9b6a45', head: 'wig', beard: false, hem: 0.45, scale: 1 };
  man(kilt, -0.2, 0.1, u => { u.aR.rotation.x = u.aL.rotation.x = -0.95; u.eR.rotation.x = u.eL.rotation.x = -0.5; }); man({ ...kilt, robe: '#d9c08a', head: 'helmet', metal: '#a9803f' }, 0.24, -0.02, u => { u.aR.rotation.x = -0.9; u.eR.rotation.x = -1.3; u.aL.rotation.x = -1.3; u.eL.rotation.x = -0.3; });
  for (const s of [-1, 1]) out.push(...beast(W, 'horse', cell, [s * 0.46, 0, 2.55], true)); return join(out);
}

// ---------- the place ----------
export function buildSea(W, o, look) {
  W.groundFn = (x, z) => { const s = SHORE + hum(x * 0.3, z) * 6 * ss(14, 60, Math.abs(z)), sea = ss(-s - 18, -s + 36, x) * ss(s + 18, s - 36, x), a = Math.abs(x); return 2.3 + hum(x, z) * 0.5 - (11.9 + hum(x * 2, z * 2) * 0.35) * sea + 7 * ss(150, 215, x) * ss(300, 226, x) * (0.75 + 0.25 * Math.sin(z * 0.03)) + 15 * ss(210, 430, a) * (0.6 + 0.4 * hum(x, z)) + 26 * ss(250, 430, x) * (0.6 + 0.4 * Math.sin(z * 0.013 + 1)) + hum(x * 4, z * 4) * 0.12; };
  W.size = 900; W.sky('#7fa9cf', '#f3dcc0', '#e6d2ba', 190, 1500); W.lights('#ffe2b8', '#d4e0ea', '#b99a70', 0.55, 0.5);
  const base = W.groundColors('#d0b184', '#c2a172', '#b59468'), bed = new THREE.Color('#a78f6c'), wet = new THREE.Color('#6f6350'), damp = new THREE.Color();
  W.makeGround((x, z, y, c) => { base(x, z, y, c); if (y < 1) { damp.copy(bed).lerp(wet, 0.45 * ss(HALF - 7, HALF + 1, Math.abs(z)) + 0.28 * Math.max(0, hum(x * 6, z * 7)) + 0.2 * Math.max(0, Math.sin(x * 1.9 + hum(x * 3, z * 5) * 4))); c.lerp(damp, ss(1, -1.4, y)); } }, 900, 230);
  W.horizon('#b08d6a', 900, 2200, 40, 190); W.noPlants = (x, z) => Math.abs(x) < SHORE + 14;
  const sea = makeSea(W), pillar = pillarOf(W); sea.set(1); pillar.set(-172, 0, 0);
  // white spray along the top and the foot of the walls
  const mist = sea.mist = puffs(W, HIGH ? 420 : 200, `float s = seed.x < 0.5 ? -1.0 : 1.0, top = step(0.4, seed.y), x = (fract(seed.z + uT * 0.006) - 0.5) * 170.0, d = smoothstep(96.0, 62.0, abs(x)) * 9.4, tt = fract(seed.w + uT * (0.25 + 0.2 * seed.y)); c = vec3(x, mix(-d + 0.2 + tt * 1.2, 0.3 + tt * (0.9 + uBurst * 7.0), top), s * (uHalf + mix(-0.2 - tt * 1.0, d * 0.34 - tt * 1.6, top))); sz = mix(0.5, 1.5, seed.y) * (0.7 + tt + uBurst * 2.5); al = (0.16 + uBurst * 0.3) * sin(tt * 3.14) * smoothstep(1.0, 4.0, d) * uOn; co = vec3(0.93, 0.97, 1.0) * uDay;`, { uHalf: { value: HALF }, uBurst: { value: 0 }, uOn: { value: 1 }, uDay: { value: 1 } });
  W.anim.push(t => { sea.u.uT.value = t; });
  // fish, seen as dark shapes in the walls of water
  { const f = new THREE.Shape(); f.moveTo(-0.5, 0); f.quadraticCurveTo(-0.1, 0.3, 0.42, 0.05); f.lineTo(0.68, 0.22); f.lineTo(0.62, 0); f.lineTo(0.68, -0.22); f.lineTo(0.42, -0.05); f.quadraticCurveTo(-0.1, -0.3, -0.5, 0); const n = 70, im = new THREE.InstancedMesh(new THREE.ShapeGeometry(f, 8), new THREE.MeshBasicMaterial({ color: '#06262e', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = Array.from({ length: n }, (_, i) => ({ s: i % 2 ? 1 : -1, x: W.rand(-60, 60), y: W.rand(0.18, 0.8), v: W.rand(0.5, 1.4) * (W.r() < 0.5 ? -1 : 1), k: W.rand(0.5, 1.5) })); im.frustumCulled = false; im.renderOrder = 2; W.scene.add(im);
    W.anim.push(t => { im.visible = sea.open > 0.97; if (im.visible) S.forEach((a, i) => { const x = ((a.x + t * a.v + 660) % 120) - 60, D = -W.gy(x, a.s * HALF), an = Math.asin(a.y), y = -D + D * 1.07 * a.y, h = HALF + 0.9 * Math.sin(x * 0.11 + a.s) + 0.5 * Math.sin(x * 0.31 + a.s * 2), z = h + D * 0.34 * (1 - Math.cos(an)) - 0.3; e.set(a.s * (an * 0.35), a.v > 0 ? PI : 0, 0.12 * Math.sin(t * 2 + i)); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y + 0.3 * Math.sin(t * 0.5 + i), a.s * z), q.setFromEuler(e), new THREE.Vector3(a.k, a.k, a.k))); }); im.instanceMatrix.needsUpdate = true; }); }
  // the sea bed: stones, shells and drying weed
  for (let i = 0; i < 46; i++) { const x = W.rand(-74, 74), z = (W.r() < 0.5 ? -1 : 1) * W.rand(9, 16.5); W.rock(x, z, W.rand(0.25, 0.95), W.pick(['#8b7c66', '#7a6d5b', '#9c8b70'])); }
  { const shell = new THREE.SphereGeometry(0.09, 8, 5, 0, TAU, 0, PI / 2), weed = new THREE.ConeGeometry(0.05, 0.9, 4, 2, true).rotateX(1.35), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (const [g, col, n] of [[shell, '#eadfca', 420], [weed, '#56623a', 520]]) { const im = new THREE.InstancedMesh(g, W.mat(col, { kind: 'plain', side: THREE.DoubleSide }), n); for (let i = 0; i < n; i++) { const x = W.rand(-80, 80), z = W.rand(-16.5, 16.5), s = W.rand(0.5, 1.5); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, W.gy(x, z) + 0.02, z), q.setFromEuler(e.set(0, W.rand(0, 6), 0)), new THREE.Vector3(s, s, s))); } im.userData.hideAt = 50; W.scene.add(im); } }
  { const spots = []; for (let i = 0; i < (HIGH ? 420 : 220); i++) { const s = W.r() < 0.5 ? -1 : 1, z = (W.r() < 0.5 ? -1 : 1) * (22 + 130 * W.r() ** 1.5), x = s * (SHORE - 6 + W.rand(-5, 9)); if (Math.abs(W.gy(x, z)) < 1.4) spots.push([x, z, W.rand(0.8, 1.4)]); } papyrus(W, spots); }
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = W.rand(-170, 170); if (Math.abs(z) > 34) W.tree(W.pick(['tamarisk', 'palm', 'tamarisk']), s * W.rand(SHORE + 22, SHORE + 60), z, W.rand(0.7, 1.1)); }
  for (let i = 0; i < 40; i++) { const a = W.rand(0, TAU), r = W.rand(150, 400), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > SHORE + 20 && Math.abs(z) > 24) W.rock(x, z, W.rand(0.5, 2.4), '#a98a64'); }
  for (const s of [-1, 1]) { W.colliders.push({ x: 0, z: s * (HALF + 1.4), hw: 74, hd: 1.6 }); for (const e of [-1, 1]) W.colliders.push({ x: e * (SHORE - 12), z: s * (HALF + 200), hw: 9, hd: 199 }); } // nobody walks into the water

  // ---------- Israel on the move ----------
  const robes = ['#c9b79a', '#a68d6c', '#8e3b2e', '#7b6a57', '#3e5b7a', '#cbbfa8'], L = [
    { robe: robes[0], cloak: '#8e3b2e', head: 'scarf', beard: true, carry: 'staff' }, { robe: robes[1], head: 'scarf', headColor: '#d9ccb2', beard: true, hem: 0.4 }, { robe: robes[3], cloak: '#cbbfa8', head: 'turban', beard: true, hairColor: '#8d867c', carry: 'staff' }, { robe: robes[5], head: 'bare', beard: true, hem: 0.42 }, { robe: '#9a6a3a', head: 'cap', beard: false, hem: 0.45 },
    { female: true, robe: robes[4], head: 'veil', headColor: '#d9ccb2', carry: 'basket' }, { female: true, robe: robes[2], head: 'veil', headColor: '#cbbfa8', carry: 'jar' }, { female: true, robe: '#6a7a4a', head: 'veil', headColor: '#8e3b2e' }, { female: true, robe: '#b08a5a', head: 'veil', headColor: '#3e5b7a', carry: 'basket' }, { robe: '#b5823f', head: 'bare', scale: 0.66, beard: false }, { female: true, robe: '#a5603f', head: 'veil', headColor: '#d9ccb2', scale: 0.72 }];
  const N = HIGH ? 330 : 160, kinds = L.map(l => ({ look: { scale: 1, ...l }, herd: new Pack(W, walker(W, { scale: 1, young: true, ...l }, l.scale ? 0.028 : 0.036), walker(W, { scale: 1, young: true, ...l }, 0.085), Math.ceil(N / L.length) + 2), live: [] }));
  const people = Array.from({ length: N }, (_, i) => ({ i, k: i % L.length, lane: W.rand(-1, 1), off: W.rand(0, 1), v: W.rand(0.9, 1.15), s: W.rand(0.94, 1.06), ph: W.rand(0, 6), a: W.r(), b: W.r(), phase: W.rand(0, 6) }));
  const flock = { sheep: new Herd(W, join(beast(W, 'sheep', 0.055)), 60), goat: new Herd(W, join(beast(W, 'goat', 0.05)), 30), donkey: new Herd(W, join(beast(W, 'donkey', 0.05)), 16), ox: new Herd(W, join(beast(W, 'ox', 0.06)), 12) }, stock = Array.from({ length: HIGH ? 84 : 44 }, (_, i) => ({ kind: i % 14 === 3 ? 'ox' : i % 7 === 0 ? 'donkey' : i % 3 === 1 ? 'goat' : 'sheep', lane: W.rand(-1, 1), off: (Math.floor(i / 12) + W.rand(0, 0.55)) / (HIGH ? 7 : 4), phase: W.rand(0, 6), a: W.r(), b: W.r(), i }));
  const X0 = -142, X1 = 216, LEN = X1 - X0, wide = x => mix(10.5, 30, ss(70, 130, Math.abs(x)));
  const cross = (p, t) => { const x = X0 + ((p.off * LEN + t * 1.12 * (p.v || 1)) % LEN), z = p.lane * wide(x) + Math.sin(x * 0.05 + p.i) * 0.8, dz = p.lane * (wide(x + 1) - wide(x)); return [x, z, Math.atan2(1, dz), 1]; };
  const LIVE = HIGH ? 24 : 9, show = { people: cross, stock: cross }; let last = null, near = [];
  const crowd = { show, people, stock, reset() { show.people = show.stock = cross; } };
  W.anim.push(t => {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last)), cam = W.cam && W.cam.position; last = t; for (const k of kinds) { k.herd.start(); k.used = 0; } near.length = 0;
    for (const p of people) { const q = show.people(p, t); if (!q) continue; const [x, z, r, go, act] = q; p.phase += dt * (go ? 4.9 * go * p.v : 0.9); p.q = q; p.y = W.gy(x, z) + (q[5] || 0); p.d = cam ? (cam.x - x) ** 2 + (cam.y - p.y) ** 2 + (cam.z - z) ** 2 : 1e9; if (p.d < 26 * 26) near.push(p); else kinds[p.k].herd.put(x, p.y + (go ? Math.abs(Math.cos(p.phase)) * 0.018 : 0), z, r, p.phase, go ? 1 : 0, p.s); }
    near.sort((a, b) => a.d - b.d); near.forEach((p, i) => { const [x, z, r, go, act] = p.q, k = kinds[p.k]; if (i >= LIVE || k.used > 3) { k.herd.put(x, p.y, z, r, p.phase, go ? 1 : 0, p.s); return; } let m = k.live[k.used]; if (!m) { m = k.live[k.used] = W.figure(k.look); m.userData.detail(); W.scene.add(m); } k.used++; m.visible = true; m.position.set(x, p.y, z); m.rotation.y = r; m.scale.setScalar(k.look.scale * p.s); W.move(m, p.phase, act || (go ? 'walk' : 'stand')); });
    for (const k of kinds) { k.herd.end(); for (let i = k.used; i < k.live.length; i++) k.live[i].visible = false; }
    for (const h of Object.values(flock)) h.start(); for (const a of stock) { const q = show.stock(a, t); if (!q) continue; a.phase += dt * (q[3] ? 5 * q[3] : 0); flock[a.kind].put(q[0], W.gy(q[0], q[1]), q[1], q[2], a.phase, q[3] ? 1 : 0); } for (const h of Object.values(flock)) h.end();
  });

  // ---------- Pharaoh's army, held back behind the cloud ----------
  const CN = HIGH ? 34 : 18, cars = new Pack(W, chariotGeo(W, 0.05), chariotGeo(W, 0.12), CN, 40), army = Array.from({ length: CN }, (_, i) => ({ i, row: Math.floor(i / 5), col: i % 5 - 2, jx: W.rand(-1.6, 1.6), jz: W.rand(-1, 1), phase: W.rand(0, 6), v: W.rand(0.95, 1.05) }));
  const wait = c => [-214 - c.row * 9 + c.jx, c.col * 7.5 + c.jz * 1.5 + (c.row % 2) * 3.5, PI / 2, 0]; let drive = wait, was = null;
  const dust = puffs(W, HIGH ? 130 : 60, 'float tt = fract(seed.w + uT * 0.35); c = uAt + vec3(-tt * 9.0 - seed.x * uLong, 0.3 + tt * 2.6, (seed.y - 0.5) * uWide); sz = 1.2 + tt * 3.4; al = uOn * 0.3 * sin(tt * 3.14); co = vec3(0.80, 0.69, 0.53) * uDay;', { uAt: { value: new THREE.Vector3() }, uLong: { value: 50 }, uWide: { value: 22 }, uOn: { value: 0 }, uDay: { value: 1 } });
  W.anim.push(t => { const dt = was === null ? 0 : Math.min(0.1, Math.max(0, t - was)); was = t; cars.start(); for (const c of army) { const q = drive(c, t); if (!q) continue; const [x, z, r, sp, tilt = 0, drop = 0] = q; c.phase += dt * sp * 1.15; const s = Math.sin(r), k = Math.cos(r), y = W.gy(x, z), f = W.gy(x + s * 2.4, z + k * 2.4); cars.put(x, y - drop + (sp ? Math.abs(Math.sin(c.phase * 1.3)) * 0.05 : 0), z, r, c.phase, sp ? 1 : 0.0, 1, -Math.atan2(f - y, 2.4), tilt); } cars.end(); });
  const egypt = { army, set drive(f) { drive = f || wait; }, dust, reset() { drive = wait; dust.uniforms.uOn.value = 0; } };

  // ---------- people to talk to ----------
  const { P, say, quote } = cast(W, look); const fol = { stripes: undefined, tassels: 0 };
  quote(-88.5, -12.5, 'Moses', { robe: '#cbbfa8', cloak: '#7a3b34', head: 'scarf', headColor: '#e6dcc6', beard: true, beardLength: 0.09, hairColor: '#b9b2a6', long: true, carry: 'staff', seed: 4101, ...fol }, [['Don’t be afraid. Stand firm and see the Lord’s salvation that he will accomplish for you today; for the Egyptians you see today, you will never see again.', 'Exod 14:13'], ['The Lord will fight for you, and you must be quiet.', 'Exod 14:14']], { face: -PI / 2 + 0.7, behavior: 'stand', kv: 'bm_george' });
  quote(122, 20, 'Miriam', { female: true, robe: '#8e3b2e', cloak: '#3e5b7a', head: 'veil', headColor: '#d9ccb2', hairColor: '#8d867c', carry: 'timbrel', seed: 4102 }, [['Sing to the Lord, for he is highly exalted; he has thrown the horse and its rider into the sea.', 'Exod 15:21']], { face: -PI / 2, kv: 'af_nova' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; P(130 + Math.cos(a) * 4, 27 + Math.sin(a) * 4, { name: 'Woman with a tambourine', behavior: 'dance', face: a + PI, look: look(W, 'israelite', { female: true, carry: 'timbrel' }), lines: [['My legs are shaking, and I cannot stop singing.', 'My mother hid my brother from the king’s men. Today that king’s son cannot touch us.'][i % 2]], note: ['Exod 15:20. Her words are imagined.', 'Exod 1:22. Her words are imagined.'][i % 2] }); }
  say(-84, 9, 'Father with his family', { robe: '#a68d6c', head: 'scarf', beard: true, carry: 'staff', ...fol }, ['Keep hold of my hand. Look at the sand under your feet, not at the water.', 'Last night we ate the lamb with our sandals on. Now I know why.'], 'Exod 12:11; Exod 14:22. His words are imagined.', { face: PI / 2 });
  P(-82.6, 10.2, { name: 'Child', behavior: 'stand', face: PI / 2 - 0.5, look: { ...look(W, 'israelite', { head: 'bare' }), scale: 0.62 }, lines: ['Father, there is a fish in the wall!'], note: 'Imagined. Exod 14:22 says only that the waters were like a wall.' });
  say(-30, 7, 'Old woman', { female: true, robe: '#7b6a57', hairColor: '#b9b2a6' }, ['All my life I carried mud for Pharaoh’s bricks. I never thought I would walk out.'], 'Exod 1:13-14. Her words are imagined.', { face: PI / 2 + 0.4 });
  say(24, -8, 'Young man with a bundle', { robe: '#c9b79a', head: 'bare', beard: false, carry: 'basket', ...fol }, ['Our dough had no time to rise. We wrapped the bowls in our cloaks and ran.'], 'Exod 12:34, 39. His words are imagined.', { face: PI / 2 });
  for (const [x, z, t, n] of [[-206, 8, 'I cannot see one hand in front of me. Their side is lit up, and ours is black.', 'Exod 14:20. His words are imagined.'], [-207, -9, 'Six hundred of the best chariots, and we are stopped by a cloud.', 'Exod 14:7, 20. His words are imagined.']]) P(x, z, { name: 'Egyptian soldier', behavior: 'stand', face: PI / 2, look: look(W, 'egypt', { carry: 'guard', head: 'wig', robe: '#efe6d2' }), lines: [t], note: n });

  // the coffin with the bones of Joseph, set down for a moment on the shore
  { const x = -108, z = 15, y = W.gy(x, z), w = W.mat('#b98a4a', { kind: 'plain', rough: 0.55 }), dark = W.mat('#3a5a6a', { kind: 'plain', rough: 0.6 }); for (const s of [-1, 1]) { W.add(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8).rotateZ(PI / 2), WOOD, x, y + 0.5, z + s * 0.36); for (const e of [-1, 1]) W.cyl(0.05, 0.05, 0.5, WOOD, x + e * 1.2, y, z + s * 0.36, 7); } const sh = new THREE.Shape(); sh.moveTo(-1, -0.2); sh.lineTo(-0.96, 0.2); sh.lineTo(0.45, 0.33); sh.lineTo(0.66, 0.2); sh.quadraticCurveTo(1.02, 0.2, 1.02, 0); sh.quadraticCurveTo(1.02, -0.2, 0.66, -0.2); sh.lineTo(0.45, -0.33); sh.closePath(); W.add(new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 3 }).rotateX(-PI / 2), w, x, y + 0.56, z); for (const a of [-0.6, -0.2, 0.2]) W.add(new THREE.BoxGeometry(0.09, 0.02, 0.5), dark, x + a, y + 1.035, z); W.add(new THREE.SphereGeometry(0.17, 16, 10).scale(1, 0.5, 0.9), w, x + 0.8, y + 1.03, z); W.colliders.push({ x, z, hw: 1.9, hd: 0.5 });
    say(x - 0.4, z + 1.6, 'Man of the tribe of Ephraim', { robe: '#8e3b2e', head: 'scarf', beard: true, ...fol }, ['These are the bones of Joseph. Our fathers swore an oath to carry him home, and tonight we keep it.'], 'Gen 50:24-26; Exod 13:19. His words are imagined.', { face: PI }); W.poi(x + 1, z - 2.6, 'The bones of Joseph', 'Joseph died in Egypt long before, and made his family swear to take his bones with them. Moses brought them out on this night. The Bible says Joseph was placed in a coffin in Egypt, so an Egyptian-style coffin is shown. He was later buried at Shechem.', 'Gen 50:24-26; Exod 13:19; Josh 24:32'); }
  // the camp on the far shore
  for (const [x, z] of [[150, -32], [161, -20], [156, 38], [168, 27], [146, 50], [172, -36]]) W.tent(x, z, toward(x, z, 110, 0), W.rand(5, 7), W.rand(3.4, 4.2));
  { const x = 140, z = -24; for (let i = 0; i < 9; i++) W.rock(x + Math.cos(i * 0.7) * 0.9, z + Math.sin(i * 0.7) * 0.9, 0.24, '#7a6d5b'); flame(W, x, W.gy(x, z) + 0.1, z, 0.9); }

  W.poi(-98, 2, 'The way through the sea', 'God told Moses to lift his staff and stretch out his hand over the sea. A powerful east wind drove the water back all night, and Israel walked through on dry ground. Walk down between the walls of water with them.', 'Exod 14:15-22', { play: ['exodus'], from: [-106, 0], look: [-60, 0] });
  W.poi(-4, 0, 'Waters like a wall', 'Exodus says the waters were like a wall on their right and on their left. The song in chapter 15 says the water stood firm like a dam. Nobody knows how high it was. The height, the width and the clear water here are guesses.', 'Exod 14:22, 29; Exod 15:8', { from: [-9, 0], look: [20, 6] });
  W.poi(-136, 17, 'The pillar of cloud and fire', 'The Lord led Israel with a pillar of cloud by day and a pillar of fire by night. When the chariots came close, it moved behind the people and stood between them and the Egyptians until morning.', 'Exod 13:21-22; Exod 14:19-20', { from: [-132, 20], look: [-172, 0] });
  W.poi(-200, 0, 'Pharaoh’s chariots', 'Pharaoh took six hundred of his best chariots, and all the others too. An Egyptian chariot was light and fast, with two horses, a driver and a fighter. On soft, wet ground its thin wheels could sink. Exodus says the wheels swerved and were hard to drive.', 'Exod 14:6-9, 23-25', { from: [-194, 5], look: [-220, -2] });
  W.poi(112, 14, 'The song of Moses and Miriam', 'Safe on the far shore, Moses and the people sang one of the oldest songs in the Bible. Miriam, the sister of Aaron, took a tambourine, and the women followed her with dancing.', 'Exod 15:1-21', { from: [114, 15], look: [126, 24] });
  W.poi(104, -18, 'Which sea was it?', 'The Hebrew name is Yam Suf. It is often translated Red Sea, and many scholars think it means Sea of Reeds. Some look for it at the marshy lakes along today’s Suez Canal. Others look to the Gulf of Suez or the Gulf of Aqaba. This scene does not settle it: the reeds and both shores are drawn close together so you can see the story.', 'Exod 13:18; Exod 15:4', { from: [108, -14], look: [90, -40] });

  W.stage = { id: 'redsea', ox: 0, oz: 0, G: 0, sea, mist, pillar, crowd, egypt, all: true, reset() { sea.set(1); sea.u.uRough.value = 0; sea.u.uGlow.value = 1; mist.uniforms.uBurst.value = 0; mist.uniforms.uDay.value = 1; mist.uniforms.uOn.value = 1; pillar.set(-172, 0, 0); crowd.reset(); egypt.reset(); dust.uniforms.uDay.value = 1; } };
  W.start = { x: -116, z: 4, yaw: PI / 2 }; W.center.set(0, -2, 0); W.overviewDist = 170;
}
