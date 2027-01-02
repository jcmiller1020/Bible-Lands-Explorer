// Sharper squares of the map, loaded only around the place you are looking at.
// Made by tools/detail.py and stored in public/data/detail/. Each square replaces that part of the main map.
import * as THREE from 'three';

const DIR = 'data/detail/';
const NEAR = { holy: 110, world: 900 };          // start loading when the camera is closer than this (km)
const DROP = { holy: 1.5, world: 25 };           // how far each square's hidden side walls go down (km)
let index = null;
fetch(DIR + 'index.json').then(r => r.ok ? r.json() : null).then(j => { index = j; }).catch(() => {});

// t is the main map's terrain from loadTerrain(); floor is its lowest height in meters
export function addDetail(t, floor, max, anisotropy) {
  const have = new Map(); let m = null, mask = null, loading = 0, used = 0, shown = true;
  const key = t.key;

  function start() {
    m = index[key]; m.set = new Set(m.have);
    mask = new THREE.DataTexture(new Uint8Array(m.nx * m.ny * 4), m.nx, m.ny); mask.needsUpdate = true;
    // the main map leaves a hole wherever a sharp square is showing
    t.mesh.material.onBeforeCompile = s => {
      s.uniforms.detailMask = { value: mask };
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D detailMask;\nvoid main() {\n if (texture2D(detailMask, vec2(vMapUv.x, 1.0 - vMapUv.y)).r > 0.5) discard;');
    };
    t.mesh.material.needsUpdate = true;
  }
  const setHole = (d, on) => { mask.image.data[(d.j * m.nx + d.i) * 4] = on ? 255 : 0; mask.needsUpdate = true; };

  async function load(id, i, j) {
    const d = { id, i, j, used: ++used, state: 'loading' }; have.set(id, d); loading++;
    try {
      const pic = ext => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(id)); im.src = `${DIR}${key}_${id}.${ext}`; }).then(im => im.decode().then(() => im));
      const [hr, im] = await Promise.all([fetch(`${DIR}${key}_${id}.png`), pic('webp')]);
      if (!hr.ok) throw new Error(id);
      const bmp = await createImageBitmap(await hr.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const cv = document.createElement('canvas'); cv.width = cv.height = m.n; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
      const px = cx.getImageData(0, 0, m.n, m.n).data; d.h = new Int16Array(m.n * m.n);
      for (let k = 0; k < d.h.length; k++) d.h[k] = px[k * 4] * 256 + px[k * 4 + 1] - 32768;
      const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy; tex.needsUpdate = true;
      build(d, tex); d.state = 'ready'; t.mesh.add(d.mesh); d.mesh.visible = shown; setHole(d, shown);
    } catch (e) { d.state = 'failed'; }
    loading--;
  }

  // a grid of heights with two extra rows of points all round: a narrow lip that laps over the main map, then a wall that hangs down.
  // Together they hide any crack at the edges.
  function build(d, tex) {
    const n = m.n, M = n + 4, pos = new Float32Array(M * M * 3), uv = new Float32Array(M * M * 2), idx = new Uint32Array((M - 1) * (M - 1) * 6);
    const west = (m.lon0 + d.i * m.deg - t.lonc) * t.m.kmx, north = -(m.lat1 - d.j * m.deg - t.latc) * t.m.kmy, w = m.deg * t.m.kmx, l = m.deg * t.m.kmy;
    let q = 0;
    for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
      const k = b * M + a, u = Math.min(n - 1, Math.max(0, a - 2)) / (n - 1), v = Math.min(n - 1, Math.max(0, b - 2)) / (n - 1);
      const ox = a < 2 ? -1 : a > M - 3 ? 1 : 0, oz = b < 2 ? -1 : b > M - 3 ? 1 : 0;
      pos[k * 3] = west + u * w + ox * w * 0.004; pos[k * 3 + 2] = north + v * l + oz * l * 0.004; uv[k * 2] = u; uv[k * 2 + 1] = 1 - v;
      if (a < M - 1 && b < M - 1) { idx[q++] = k; idx[q++] = k + M; idx[q++] = k + 1; idx[q++] = k + M; idx[q++] = k + M + 1; idx[q++] = k + 1; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    d.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); raise(d);
  }
  function raise(d) {
    const n = m.n, M = n + 4, p = d.mesh.geometry.attributes.position, k = t.ex / 1000;
    for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
      const wall = a === 0 || b === 0 || a === M - 1 || b === M - 1, h = d.h[Math.min(n - 1, Math.max(0, b - 2)) * n + Math.min(n - 1, Math.max(0, a - 2))];
      p.array[(b * M + a) * 3 + 1] = Math.max(h, floor) * k - (wall ? DROP[key] : 0);
    }
    p.needsUpdate = true; d.mesh.geometry.computeBoundingSphere(); d.ex = t.ex;
  }
  function drop(d) { setHole(d, false); d.mesh.parent && d.mesh.parent.remove(d.mesh); d.mesh.geometry.dispose(); d.mesh.material.map.dispose(); d.mesh.material.dispose(); have.delete(d.id); }

  // call every frame: target is the point looked at, dist the camera's distance from it
  return function update(target, camera, dist) {
    if (!index || !index[key]) return; if (!m) start();
    const active = !!t.mesh.parent, show = active && dist < NEAR[key] * 2;
    if (show !== shown) { shown = show; for (const d of have.values()) if (d.state === 'ready') { d.mesh.visible = show; setHole(d, show); } }
    if (!active) return;
    for (const d of have.values()) if (d.state === 'ready' && d.ex !== t.ex) raise(d);
    if (dist > NEAR[key]) return;
    // squares nearest the middle of the view, leaning a little away from the camera because the map is tilted
    const fx = target.x + (target.x - camera.x) * 0.25, fz = target.z + (target.z - camera.z) * 0.25, w = m.deg * t.m.kmx, l = m.deg * t.m.kmy;
    const gi = (fx / t.m.kmx + t.lonc - m.lon0) / m.deg, gj = (m.lat1 - (t.latc - fz / t.m.kmy)) / m.deg, want = [];
    const reach = dist * 0.75;
    for (let j = Math.max(0, Math.floor(gj - 3)); j < Math.min(m.ny, gj + 4); j++) for (let i = Math.max(0, Math.floor(gi - 3)); i < Math.min(m.nx, gi + 4); i++) {
      if (!m.set.has(i + '_' + j)) continue;
      const ex = Math.max(0, Math.abs(i + 0.5 - gi) - 0.5) * w, ez = Math.max(0, Math.abs(j + 0.5 - gj) - 0.5) * l, e = Math.hypot(ex, ez);
      if (e <= reach) want.push({ id: i + '_' + j, i, j, o: Math.hypot((i + 0.5 - gi) * w, (j + 0.5 - gj) * l) });
    }
    want.sort((a, b) => a.o - b.o); want.length = Math.min(want.length, max);
    const ids = new Set(want.map(x => x.id));
    for (const x of want) { const d = have.get(x.id); if (d) d.used = ++used; else if (loading < 2) { load(x.id, x.i, x.j); } }
    if (have.size > max + 2) { const old = [...have.values()].filter(d => d.state === 'ready' && !ids.has(d.id)).sort((a, b) => a.used - b.used)[0]; if (old) drop(old); }
  };
}
