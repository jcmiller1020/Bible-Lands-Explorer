// Big moving crowds drawn cheaply: each kind of person, animal or chariot is one shape drawn many times at once,
// and the graphics chip swings the arms, legs and wheels. Used for the crossing of the sea (sea.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// the triangles of an object as one list of points and colors, in the space of `root`
function soup(obj, root) {
  const pos = [], col = [], inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  const take = o => {
    if (!o.visible) return; if (o.isMesh) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, q = g.attributes.color, k = o.material.color; M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); c.copy(k); if (q && o.material.vertexColors) { c.r *= q.getX(i); c.g *= q.getY(i); c.b *= q.getZ(i); } col.push(c.r, c.g, c.b); } }
    for (const h of o.children) take(h);
  }; take(obj); return { pos, col };
}
// fewer triangles: points that share a small cell become one. swing: how this part moves (see SWING)
export function part(obj, root, cell, A = [0, 0, 0, 0], B = [0, 0, 0]) {
  const { pos, col } = soup(obj, root), ids = new Map(), sum = [], tri = [];
  for (let i = 0; i < pos.length; i += 9) { const t = []; for (let k = 0; k < 9; k += 3) { const x = pos[i + k], y = pos[i + k + 1], z = pos[i + k + 2], key = cell ? Math.round(x / cell) + ',' + Math.round(y / cell) + ',' + Math.round(z / cell) : x.toFixed(4) + ',' + y.toFixed(4) + ',' + z.toFixed(4); let n = ids.get(key); if (n === undefined) { n = sum.length; ids.set(key, n); sum.push([0, 0, 0, 0, 0, 0, 0]); } const s = sum[n]; s[0] += x; s[1] += y; s[2] += z; s[3] += col[i + k]; s[4] += col[i + k + 1]; s[5] += col[i + k + 2]; s[6]++; t.push(n); } if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) tri.push(...t); }
  const n = sum.length, P = new Float32Array(n * 3), K = new Float32Array(n * 3), a = new Float32Array(n * 4), b = new Float32Array(n * 3);
  sum.forEach((s, i) => { for (let k = 0; k < 3; k++) { P[i * 3 + k] = s[k] / s[6]; K[i * 3 + k] = s[3 + k] / s[6]; } a.set(A, i * 4); b.set(B, i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('swA', new THREE.BufferAttribute(a, 4)); g.setAttribute('swB', new THREE.BufferAttribute(b, 3)); g.setIndex(tri); g.computeVertexNormals(); return g;
}
export const join = list => mergeGeometries(list);
// a person in walking form
export function walker(W, look, cell = 0.045) {
  const g = W.figure(look), u = g.userData; g.scale.setScalar(look.scale || 1); u.detail(); u.far.visible = false; const s = g.scale.x, free = k => look.carry !== (k === 'R' ? 'jar' : 'basket'), out = [];
  if (free('R')) { u.aR.rotation.set(0, 0, 0.1); u.eR.rotation.x = -0.4; } if (free('L')) { u.aL.rotation.set(0, 0, -0.1); u.eL.rotation.x = -0.4; }
  out.push(part(u.lL, g, cell, [0.5 * s, 0, 0.5, 0]), part(u.lR, g, cell, [0.5 * s, 0, -0.5, 0]), part(u.aR, g, cell, [1.412 * s, 0, free('R') ? 0.38 : 0, 0]), part(u.aL, g, cell, [1.412 * s, 0, free('L') ? -0.38 : 0, 0]));
  for (const k of [u.lL, u.lR, u.aR, u.aL]) k.visible = false; out.push(part(g, g, cell)); const geo = join(out); g.traverse(o => o.geometry && o.geometry.dispose()); return geo;
}
// an animal; at: where it stands inside a bigger group (two horses before a chariot). trot: faster, longer steps
export function beast(W, kind, cell = 0.05, at = [0, 0, 0], trot = false) {
  const g = W.animal(kind), u = g.userData, s = g.scale.x, root = new THREE.Group(); root.add(g); g.position.set(...at); const out = [], amp = trot ? 0.72 : 0.3;
  u.legs.forEach((l, i) => { const p = l.up.position, off = trot ? [0, 0.5, Math.PI + 0.35, Math.PI - 0.15][i] : [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i], A = [p.y * s + at[1], p.z * s + at[2], -amp, off]; if (l.lo) { const lo = l.lo; out.push(part(lo, root, cell, A, [(p.y + lo.position.y) * s + at[1], (p.z + lo.position.z) * s + at[2], amp * (l.back ? 1.25 : 1.6)])); lo.visible = false; } out.push(part(l.up, root, cell, A)); l.up.visible = false; });
  out.push(part(root, root, cell)); return out;
}
// how the parts move: swA = [height and depth of the joint, size of the swing (over 50: a turning wheel), timing], swB = [knee height, knee depth, bend]
let mat = null;
function swingMat() {
  if (mat) return mat; mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.9, envMapIntensity: 0.6, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 swA; attribute vec3 swB; attribute vec2 iStep;').replace('#include <begin_vertex>', `#include <begin_vertex>
  if (swA.z > 50.0) { float a = iStep.x * 1.4, c = cos(a), q = sin(a); vec2 d = transformed.yz - swA.xy; transformed.yz = swA.xy + vec2(d.x * c - d.y * q, d.x * q + d.y * c); }
  else if (swA.z != 0.0) { float p = iStep.x + swA.w; if (swB.z != 0.0) { float a = max(0.0, cos(p)) * swB.z * iStep.y, c = cos(a), q = sin(a); vec2 d = transformed.yz - swB.xy; transformed.yz = swB.xy + vec2(d.x * c - d.y * q, d.x * q + d.y * c); } float a = sin(p) * swA.z * iStep.y, c = cos(a), q = sin(a); vec2 d = transformed.yz - swA.xy; transformed.yz = swA.xy + vec2(d.x * c - d.y * q, d.x * q + d.y * c); }`); };
  return mat;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
// many copies of one shape. Each frame: start(), put(...) for every one to show, end().
export class Herd {
  constructor(W, geo, max) {
    this.step = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.step.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iStep', this.step);
    const m = this.mesh = new THREE.InstancedMesh(geo, swingMat(), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.max = max; this.n = 0; W.scene.add(m);
  }
  start() { this.n = 0; }
  put(x, y, z, face, phase, amount = 1, size = 1, pitch = 0, roll = 0) { if (this.n >= this.max) return; const i = this.n++; _e.set(pitch, face, roll); this.mesh.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(size))); this.step.setXY(i, phase, amount); }
  end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; this.step.needsUpdate = true; }
}

// two Herds as one: the full shape close to the camera, a much simpler one beyond `far`, and nothing behind the camera
export class Pack {
  constructor(W, near, simple, max, far = 42) { this.W = W; this.a = new Herd(W, near, max); this.b = new Herd(W, simple, max); this.far = far; this.dir = new THREE.Vector3(); }
  start() { this.a.start(); this.b.start(); const c = this.W.cam; if (c) c.getWorldDirection(this.dir); }
  put(x, y, z, ...r) { const c = this.W.cam; if (!c) return this.a.put(x, y, z, ...r); const p = c.position, dx = x - p.x, dy = y - p.y, dz = z - p.z, d = dx * this.dir.x + dy * this.dir.y + dz * this.dir.z; if (d < -14) return; (dx * dx + dy * dy + dz * dz < this.far * this.far ? this.a : this.b).put(x, y, z, ...r); }
  end() { this.a.end(); this.b.end(); }
}
