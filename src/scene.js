// Street-level reconstructions: procedural low-poly towns you can fly over or walk through.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMaterial, guessKind, makeSky, envFromSky, makePost, HIGH } from './gfx.js';
import { buildPerson, movePerson, rng } from './people.js';
import { addJesus } from './jesus.js';
import { buildAnimal, moveAnimal } from './animals.js';
import { PROPS } from './kit.js';
import { buildJezreel, buildShiloh, buildBethlehem, buildGibeah, buildElah, buildGath, buildEngedi } from './judges.js';
import { buildGilboa, buildHebron, buildDavidsCity, buildGezer, buildHazor, buildTyre, buildEzion } from './kings.js';
import { buildEphesus, buildCorinth, buildAthens, buildRome } from './paul.js';
import { buildMemphis, buildGoshen, buildRameses, buildPithom } from './egypt.js';
import { buildGarden } from './garden.js';
import { buildGolgotha, cross } from './golgotha.js';
import { buildTemple, kidron, kept } from './temple.js';
import { Explore } from './explore.js';
import { buildHero, buildColt, poseHero } from './hero.js';
import { Hunt } from './hunt.js';
import { Stands } from './stands.js';
import { WEAR } from './journey.js';
import { Evidence } from './evidence.js';
import { Film, sceneById, stageOf } from './cutscenes.js';
import { buildSea } from './sea.js';
import { romanJerusalem, romanVillage } from './rome.js';
import { buildCity } from './cities.js';
import { buildUr, buildHarran, buildNineveh, buildBabylon, buildSusa } from './east.js';
import { buildShechemDivided, buildDanDivided, buildSamaria, buildJezreelRoyal, buildZarephath, buildDibon, buildDamascus, buildJerusalemKings, buildAradFort, buildCarmel } from './divided.js';
import { buildShechemAbram, buildSodom, buildSalem, buildJerichoJoshua, buildAi, buildGibeon, buildHazorJoshua, buildShechemJoshua, buildBethelJacob, buildMamre, buildBeershebaWells, buildPeniel, buildDothan, buildShilohTent, buildSinai, buildKadesh, buildNebo } from './canaan.js';
import { buildCapernaum, buildMagdala, buildBethsaida, buildChorazin, buildGadara, buildCana, buildSychar, buildBethanyVillage, buildEmmausRoad, buildJordanBaptism, buildQumran, buildGazaRoad, buildPatmosIsle } from './gospel.js';
import { buildBethlehem as buildBethlehemNight } from './bethlehem.js';
import { CROSSES, rise, near, makeGroundAround, buildCalvary } from './calvary.js';
import { addTrades, clearFor } from './trades.js';
import { Intro } from './intro.js';

// ---------- small helpers ----------
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { return vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, z * 4.3) * 0.17; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = c => new THREE.Color(c);

// ---------- palettes ----------
const PAL = {
  limestone: ['#d9cbb0', '#cfbf9f', '#e2d6bd'], basalt: ['#4a4744', '#55514c', '#3f3c39'],
  mud: ['#b99a72', '#c4a57c', '#a98c66'], white: ['#ece6d8', '#e4dccb', '#f2ede2'],
  roofMud: '#8a7357', roofTile: '#a0553a', wood: '#6b4a2f', dark: '#1b1612', linen: '#f1ece0',
  gold: '#d8b04a', marble: '#eeeae2', tent: '#2b2420', water: '#3f7f95', reed: '#a89a5a',
};
const KINDS = {
  '#d9cbb0': 'rubble', '#cfbf9f': 'rubble', '#e2d6bd': 'rubble', '#4a4744': 'rubble', '#55514c': 'rubble', '#3f3c39': 'rubble',
  '#b99a72': 'brick', '#c4a57c': 'brick', '#a98c66': 'brick', '#ece6d8': 'plaster', '#e4dccb': 'plaster', '#f2ede2': 'plaster',
  '#8a7357': 'plaster', '#a0553a': 'tile', '#6b4a2f': 'wood', '#1b1612': 'plain', '#f1ece0': 'cloth', '#d8b04a': 'metal', '#eeeae2': 'marble',
  '#2b2420': 'cloth', '#7a6242': 'wood', '#6e5a44': 'wood', '#5b4632': 'wood', '#8e6e4e': 'brick', '#b0764a': 'brick', '#5a4a2a': 'wood', '#a88a3a': 'metal',
};
const ROBES = {
  israelite: ['#d9ccb2', '#a68d6c', '#7b6a57', '#c9b79a', '#8e3b2e', '#3e5b7a', '#cbbfa8'],
  canaanite: ['#b5462f', '#d2a24a', '#3d6a8a', '#e2d7bd', '#7a3f6d', '#9a6a3a'],
  roman: ['#f0ead8', '#b23a2a', '#d7cfb6', '#6e6a62', '#c9b27a'],
  egypt: ['#f4f0e6', '#ece6d4', '#e8dfc8'], meso: ['#c9a66b', '#8a5a3a', '#e0cfa8', '#5a6e8a', '#a04a32'],
  priest: ['#f7f5ee'],
};

// ---------- world ----------
class World {
  constructor(opt) {
    this.opt = opt; this.r = rng(opt.seed || 7);
    this.scene = new THREE.Scene();
    this.statics = new Map(); // material -> geometries
    this.colliders = []; this.surfaces = []; this.npcs = []; this.pois = []; this.anim = [];
    this.groundFn = () => 0; this.size = 700; this.start = { x: 0, z: 30, yaw: Math.PI };
    this.matCache = new Map();
    this.waterLevel = null; this.center = new THREE.Vector3(0, 0, 0); this.overviewDist = 260;
    this.kinds = {}; this.exposure = 0.82; this.groundTint = '#a08a66';
  }
  mat(color, opt = {}) {
    const kind = opt.kind || this.kinds[color] || KINDS[color] || guessKind(color);
    const key = color + kind + JSON.stringify(opt);
    if (!this.matCache.has(key)) this.matCache.set(key, makeMaterial(color, kind, { flat: kind === 'leaf', ...opt }));
    return this.matCache.get(key);
  }
  pick(arr) { return arr[Math.floor(this.r() * arr.length)]; }
  rand(a, b) { return a + (b - a) * this.r(); }
  // add a static geometry (merged later)
  add(geo, color, x = 0, y = 0, z = 0, rotY = 0, opt) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1));
    const g = geo.clone(); g.applyMatrix4(m);
    if (this.opt.debugBoxes) { g.computeBoundingBox(); this.dbg = this.dbg || []; this.dbg.push({ b: g.boundingBox.clone(), c: typeof color === 'string' ? color : 'mat', st: new Error().stack.split('\n')[3] }); }
    const mat = typeof color === 'string' ? this.mat(color, opt) : color;
    if (!this.statics.has(mat)) this.statics.set(mat, []);
    this.statics.get(mat).push(g);
    return g;
  }
  // box with bottom at y
  // a solid box standing on sloping ground is carried down to the lowest ground under it, so nothing floats
  box(w, h, d, color, x, y, z, rotY = 0, collide = false) {
    if (collide) { const low = this.footMin(x, z, w, d, rotY), gap = y - low; if (gap > -0.1 && gap < 3.5) { h += gap + 0.3; y -= gap + 0.3; } }
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    this.add(g, color, x, y, z, rotY);
    if (collide) this.colliders.push({ x, z, hw: w / 2, hd: d / 2, rot: rotY, top: y + h });
  }
  cyl(rt, rb, h, color, x, y, z, seg = 8, collide = false) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(0, h / 2, 0);
    this.add(g, color, x, y, z);
    if (collide) this.colliders.push({ x, z, r: Math.max(rt, rb), top: y + h });
  }
  gy(x, z) { return this.groundFn(x, z); }
  heightAt(x, z, fromY = Infinity) {
    let h = this.groundFn(x, z);
    for (const s of this.floorGrid ? this.floorGrid.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || [] : this.surfaces) {
      const dx = x - s.x, dz = z - s.z;
      const c = Math.cos(-(s.rot || 0)), sn = Math.sin(s.rot || 0);
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      if (Math.abs(lx) <= s.hw && Math.abs(lz) <= s.hd) {
        let sh = s.y;
        if (s.ramp) { const t = s.axis === 'x' ? (lx + s.hw) / (2 * s.hw) : (lz + s.hd) / (2 * s.hd); sh = lerp(s.y0, s.y1, t); }
        if (sh <= fromY + 0.9 && sh > h) h = sh;
      }
    }
    return h;
  }
  collide(p, rad, y) {
    for (const c of this.wallGrid ? this.wallGrid.get(Math.floor(p.x / 16) * 4096 + Math.floor(p.z / 16)) || [] : this.colliders) {
      if (c.top !== undefined && y > c.top - 0.2) continue;
      if (c.bottom !== undefined && y + 1.6 < c.bottom) continue;
      if (c.r !== undefined) {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
        if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
      } else if (c.ring) {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
        const ang = Math.atan2(dz, dx);
        let inGap = false;
        for (const g of c.gaps || []) { let da = Math.abs(((ang - g[0]) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (da < g[1]) inGap = true; }
        if (!inGap && Math.abs(d - c.R) < c.t / 2 + rad && d > 1e-5) {
          const target = d < c.R ? c.R - c.t / 2 - rad : c.R + c.t / 2 + rad;
          p.x = c.x + dx / d * target; p.z = c.z + dz / d * target;
        }
      } else {
        const co = Math.cos(-c.rot), si = Math.sin(c.rot);
        const dx = p.x - c.x, dz = p.z - c.z;
        let lx = dx * co - dz * si, lz = dx * si + dz * co;
        const ex = c.hw + rad, ez = c.hd + rad;
        if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
          // a platform whose floor is one step up does not block: the top of its stairs leads onto it
          if (c.top !== undefined && c.top - y < 0.95) { const ix = Math.max(0.1 - c.hw, Math.min(c.hw - 0.1, lx)), iz = Math.max(0.1 - c.hd, Math.min(c.hd - 0.1, lz)), k = Math.cos(c.rot), j = Math.sin(-c.rot); if (this.heightAt(c.x + ix * k - iz * j, c.z + ix * j + iz * k, y) > c.top - 0.35) continue; }
          const px = ex - Math.abs(lx), pz = ez - Math.abs(lz);
          if (px < pz) lx = Math.sign(lx || 1) * ex; else lz = Math.sign(lz || 1) * ez;
          const c2 = Math.cos(c.rot), s2 = Math.sin(-c.rot);
          p.x = c.x + lx * c2 - lz * s2; p.z = c.z + lx * s2 + lz * c2;
        }
      }
    }
  }
  // extra: { say: [[words, reference, [name, voice]?]], him: [x, z], play: [scene ids], go: [site, label], tryit: [label, text, reference, fn], from: [x, z], look: [x, z], y }
  poi(x, z, title, text, ref, extra) { this.pois.push({ x, z, title, text, ref, ...extra }); }

  // ---------- terrain ----------
  makeGround(colorFn, size = this.size, seg = 160) {
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3); const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = this.groundFn(x, z);
      p.setY(i, y);
      colorFn(x, z, y, c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, makeMaterial('#ffffff', 'ground', { vertexColors: true, env: 0.6 }));
    m.receiveShadow = true; this.scene.add(m);
    this.ground = { size, colorFn, seg };
  }
  groundColors(base, alt, dry) {
    const a = C(base), b = C(alt), d = C(dry);
    return (x, z, y, c) => {
      const n = fbm(x * 0.02, z * 0.02), n2 = vnoise(x * 0.15, z * 0.15);
      c.copy(a).lerp(b, n).lerp(d, sstep(0.55, 0.85, n2) * 0.5);
      if (this.waterLevel !== null && y < this.waterLevel + 0.6) c.lerp(C('#cdbb95'), 0.75);
    };
  }
  horizon(color, rMin = 900, rMax = 2200, hMin = 40, hMax = 220, gaps = []) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 96, 6, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i); const ang = Math.atan2(z, x);
      let h = lerp(hMin, hMax, fbm(ang * 2.5 + 10, 3.3));
      for (const gp of gaps) { let da = Math.abs(((ang - gp[0]) + Math.PI * 3) % (Math.PI * 2) - Math.PI); h *= lerp(gp[2] || 0.15, 1, sstep(0, gp[1], da)); }
      const r = lerp(rMax, rMin, y);
      p.setXYZ(i, x * r, y * h - 6, z * r);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: C(color), roughness: 1, flatShading: true, side: THREE.DoubleSide, envMapIntensity: 0.5 }));
    this.scene.add(m);
    this.farGround(rMax);
  }
  // the height of the ground as it is drawn: flat triangles between points a few steps apart
  drawnGround(x, z) {
    const { size, seg } = this.ground || {}; if (!size || Math.max(Math.abs(x), Math.abs(z)) > size / 2 - 1) return this.gy(x, z);
    const s = size / seg, i = Math.floor((x + size / 2) / s), j = Math.floor((z + size / 2) / s), u = (x + size / 2) / s - i, v = (z + size / 2) / s - j, g = (a, b) => this.groundFn(a * s - size / 2, b * s - size / 2), b = g(i, j + 1), d = g(i + 1, j);
    if (u + v < 1) { const a = g(i, j); return a + (d - a) * u + (b - a) * v; } const c = g(i + 1, j + 1); return c + (b - c) * (1 - u) + (d - c) * (1 - v);
  }
  // Carries the ground on from its square edge to the distant hills, so no sky shows between them.
  farGround(rOut) {
    if (!this.ground) return;
    const half = this.ground.size / 2, A = 240, R = 8, edge = [];
    for (let i = 0; i < A; i++) { const a = i / A * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), r = half / Math.max(Math.abs(cx), Math.abs(cz)) * 0.995; edge.push({ cx, cz, r, y: this.groundFn(cx * r, cz * r) }); }
    const pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i < A; i++) {
      const e = edge[i]; let avg = 0; for (let k = -5; k <= 5; k++) avg += edge[(i + k + A) % A].y / 11;
      for (let j = 0; j <= R; j++) {
        const f = j / R, r = lerp(e.r, Math.max(rOut, e.r + 50), f * f), x = e.cx * r, z = e.cz * r, y = lerp(e.y, avg, Math.min(1, f * 2)) - 0.25;
        pos.push(x, y, z); this.ground.colorFn(x, z, y, c); col.push(c.r, c.g, c.b);
        if (j < R) { const a = i * (R + 1) + j, b = ((i + 1) % A) * (R + 1) + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.6 })));
  }
  water(level, color = PAL.water, size = 6000) {
    this.waterLevel = level;
    const g = new THREE.PlaneGeometry(size, size, 60, 60); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: C(color).multiplyScalar(0.7), roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.88, envMapIntensity: 1.2 }));
    m.position.y = level; m.receiveShadow = true; this.scene.add(m);
    const base = Float32Array.from(g.attributes.position.array);
    this.anim.push(t => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.setY(i, Math.sin(x * 0.05 + t * 1.2) * 0.12 + Math.cos(z * 0.07 + t) * 0.1); }
      p.needsUpdate = true;
    });
  }
  sky(top, bottom, fogColor, fogNear = 180, fogFar = 1500) {
    this.skyArgs = [top, bottom]; this.fogArgs = [fogColor, fogNear, fogFar];
    this.scene.fog = new THREE.Fog(C(fogColor), fogNear * 1.4, fogFar * 1.5);
  }
  lights(sunColor = '#fff2d8', sky = '#cfe3f2', ground = '#a08a66', az = 0.9, el = 0.9) {
    // a lower, warmer sun than noon gives long shadows and modelled stone
    el = Math.min(el, 0.62);
    this.groundTint = ground;
    this.scene.add(new THREE.HemisphereLight(C(sky), C(ground), 0.35));
    const s = new THREE.DirectionalLight(C(sunColor).lerp(C('#ffd9a8'), 0.35), 4.2);
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    s.position.copy(dir).multiplyScalar(220);
    s.castShadow = true; const ms = HIGH ? 4096 : 2048; s.shadow.mapSize.set(ms, ms);
    const sc = s.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.near = 1; sc.far = 700;
    s.shadow.bias = -0.0004; s.shadow.normalBias = 0.35; s.shadow.radius = 3;
    this.scene.add(s); this.scene.add(s.target); this.sun = s; this.sunOffset = s.position.clone(); this.sunDir = dir;
  }
  finalize() {
    const [top, bottom] = this.skyArgs || ['#8ab8d8', '#efe9da'];
    const sky = makeSky(top, bottom, this.sunDir || new THREE.Vector3(0.5, 0.6, 0.3), this.night); this.scene.add(sky); this.skyMesh = sky;
    // Pieces with the same material are joined per neighborhood, so the graphics chip can skip the parts of town outside the view.
    const CELL = 110, c = new THREE.Vector3();
    for (const [mat, geos] of this.statics) {
      const groups = new Map(), split = geos.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0) > 4500;
      for (let g of geos) {
        if (g.index) g = g.toNonIndexed();
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        if (!g.attributes.normal) g.computeVertexNormals();
        let key = 0; if (split) { g.computeBoundingBox(); g.boundingBox.getCenter(c); key = Math.floor(c.x / CELL) + ',' + Math.floor(c.z / CELL); }
        groups.has(key) ? groups.get(key).push(g) : groups.set(key, [g]);
      }
      for (const list of groups.values()) for (let i = 0; i < list.length; i += 400) {
        const merged = mergeGeometries(list.slice(i, i + 400), false); if (!merged) continue;
        const m = new THREE.Mesh(merged, mat); m.castShadow = mat.blending !== THREE.AdditiveBlending; m.receiveShadow = true; this.scene.add(m);
      }
    }
    this.splitInstances(); this.index();
    this.statics.clear();
  }

  // the same for plants, stones and columns; items with userData.hideAt also disappear beyond that many meters
  splitInstances() {
    this.small = []; const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (const im of this.scene.children.filter(o => o.isInstancedMesh)) {
      const g = im.geometry, hideAt = im.userData.hideAt, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!hideAt && tris * im.count < 3000) continue;
      const size = hideAt ? 24 : 70, groups = new Map();
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); const k = Math.floor(m4.elements[12] / size) + ',' + Math.floor(m4.elements[14] / size); groups.has(k) ? groups.get(k).push(i) : groups.set(k, [i]); }
      for (const ids of groups.values()) {
        const p = new THREE.InstancedMesh(g, im.material, ids.length);
        ids.forEach((id, n) => { im.getMatrixAt(id, m4); p.setMatrixAt(n, m4); if (im.instanceColor) { im.getColorAt(id, col); p.setColorAt(n, col); } });
        p.castShadow = im.castShadow; p.receiveShadow = im.receiveShadow; p.computeBoundingSphere(); this.scene.add(p);
        if (hideAt) this.small.push({ mesh: p, c: p.boundingSphere.center, d: (hideAt + p.boundingSphere.radius) ** 2 });
      }
      this.scene.remove(im); im.dispose();
    }
  }
  // a lookup of walls and floors by 16 m square, so each walking person checks only what is next to them
  index() {
    for (const u of this.under || []) for (const c of this.colliders) if (!c.deep && c.top > u.y + 0.1 && c.z < u.z + u.hd + 2 && c.z > u.z - u.hd - 2 && Math.abs(c.x - u.x) < u.hw + (c.hw || c.r || 0) + 1) c.bottom = u.y - 0.3; // things standing above a passage do not block it
    const put = (list, reach) => {
      const grid = new Map();
      list.forEach((o, n) => { const e = reach(o); for (let a = Math.floor((o.x - e) / 16); a <= Math.floor((o.x + e) / 16); a++) for (let b = Math.floor((o.z - e) / 16); b <= Math.floor((o.z + e) / 16); b++) { const k = a * 4096 + b; grid.has(k) ? grid.get(k).push(o) : grid.set(k, [o]); } });
      return grid;
    };
    this.floorGrid = put(this.surfaces, s => Math.hypot(s.hw, s.hd) + 0.1);
    this.wallGrid = put(this.colliders, c => (c.r ?? (c.ring ? c.R + c.t : Math.hypot(c.hw, c.hd))) + 3);
  }

  // ---------- props ----------
  footMin(x, z, w, d, rot) {
    const s = Math.sin(rot), c = Math.cos(rot); let mn = Infinity;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const lx = a * w / 2, lz = b * d / 2; mn = Math.min(mn, this.gy(x + lx * c + lz * s, z - lx * s + lz * c)); }
    return mn;
  }
  house(x, z, w, d, h, wallCols, roof, rot = 0, opt = {}) {
    const y = opt.y ?? this.gy(x, z) - 0.3;
    const wc = typeof wallCols === 'string' ? wallCols : this.pick(wallCols);
    const fm = this.footMin(x, z, w, d, rot);
    if (fm < y - 0.05) this.box(w + 0.3, y - fm + 0.35, d + 0.3, this.foundColor || '#b5a68a', x, fm - 0.35, z, rot);   // terraced foundation on a slope
    this.box(w, h + 0.3, d, wc, x, y, z, rot, true);
    this.box(w + 0.35, 0.28, d + 0.35, roof, x, y + h + 0.3, z, rot);
    { // roof beams poking out under the roof and a door lintel
      const s = Math.sin(rot), c = Math.cos(rot), n = Math.max(2, Math.round(w / 2));
      for (let i = 0; i < n; i++) { const lx = -w / 2 + (i + 0.5) * w / n, lz = d / 2 + 0.12; this.box(0.16, 0.16, 0.3, PAL.wood, x + lx * c + lz * s, y + h + 0.1, z - lx * s + lz * c, rot); }
    }
    if (opt.parapet) {
      const ph = 0.6, t = 0.22, yy = y + h + 0.58;
      const s = Math.sin(rot), c = Math.cos(rot);
      const put = (lx, lz, ww, dd) => this.box(ww, ph, dd, wc, x + lx * c + lz * s, yy, z - lx * s + lz * c, rot);
      put(0, d / 2 + 0.05, w + 0.35, t); put(0, -d / 2 - 0.05, w + 0.35, t); put(w / 2 + 0.05, 0, t, d + 0.35); put(-w / 2 - 0.05, 0, t, d + 0.35);
    }
    // door on the +z face (local), and a small window
    const s = Math.sin(rot), c = Math.cos(rot);
    const dx = opt.doorX || 0;
    this.box(1.0, 1.8, 0.1, PAL.dark, x + dx * c + (d / 2 + 0.02) * s, y + 0.3, z - dx * s + (d / 2 + 0.02) * c, rot);
    this.box(1.5, 0.22, 0.3, PAL.wood, x + dx * c + (d / 2 + 0.08) * s, y + 2.1, z - dx * s + (d / 2 + 0.08) * c, rot);
    this.box(0.9, 1.7, 0.08, '#5e4128', x + (dx + 0.32) * c + (d / 2 + 0.04) * s, y + 0.32, z - (dx + 0.32) * s + (d / 2 + 0.04) * c, rot + 0.9);
    if (w > 4 && !opt.noWindow) this.box(0.5, 0.45, 0.1, PAL.dark, x + (-w / 4) * c + (d / 2 + 0.02) * s, y + h - 0.6, z - (-w / 4) * s + (d / 2 + 0.02) * c, rot);
    if (opt.ladder) {
      const lx = w / 2 - 0.6, lz = d / 2 + 0.35;
      for (const o of [-0.25, 0.25]) { const px = x + (lx + o) * c + lz * s, pz = z - (lx + o) * s + lz * c, gy = Math.min(y, this.gy(px, pz)); this.box(0.08, h + 0.4 + (y - gy), 0.08, PAL.wood, px, gy, pz, rot); }
      for (let k = 1; k < 5; k++) this.box(0.5, 0.05, 0.05, PAL.wood, x + lx * c + lz * s, y + k * (h + 0.3) / 5, z - lx * s + lz * c, rot);
    }
  }
  courtyardHouse(x, z, S, walls, roof, rot = 0, opt = {}) {
    // rooms on three sides of a courtyard, wall with gate on the fourth (+z local)
    const s = Math.sin(rot), c = Math.cos(rot), y = this.gy(x, z) - 0.3;
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const rd = S * 0.32, h = opt.h || 2.8;
    const wc = typeof walls === 'string' ? walls : this.pick(walls);
    let [a, b] = P(0, -S / 2 + rd / 2); this.house(a, b, S, rd, h, wc, roof, rot, { y, parapet: opt.parapet, ladder: true });
    [a, b] = P(-S / 2 + rd / 2, rd / 2 + 0.2); this.house(a, b, rd, S - rd - 0.4, h, wc, roof, rot, { y, parapet: opt.parapet, noWindow: true });
    if (this.r() < 0.7) { [a, b] = P(S / 2 - rd / 2, rd / 2 + 0.2); this.house(a, b, rd, S - rd - 0.4, h * 0.9, wc, roof, rot, { y, noWindow: true }); }
    // front wall with gap
    const fw = (S - 1.4) / 2;
    [a, b] = P(-S / 2 + fw / 2, S / 2); { const fm = Math.min(y, this.footMin(a, b, fw, 0.45, rot) - 0.2); this.box(fw, 1.7 + y - fm, 0.45, wc, a, fm, b, rot, true); }
    [a, b] = P(S / 2 - fw / 2, S / 2); { const fm = Math.min(y, this.footMin(a, b, fw, 0.45, rot) - 0.2); this.box(fw, 1.7 + y - fm, 0.45, wc, a, fm, b, rot, true); }
    // oven & quern in courtyard
    [a, b] = P(S * 0.12, S * 0.12); this.cyl(0.35, 0.5, 0.7, '#8e6e4e', a, y + 0.3, b, 8);
    if (this.r() < 0.6) { [a, b] = P(-S * 0.05, S * 0.25); this.jar(a, b); }
    if (this.r() < 0.35) { [a, b] = P(S * 0.2, S * 0.3); this.tree('fig', a, b, 0.6); }
  }
  jar(x, z, s = 1) {
    const y = this.gy(x, z);
    const g = new THREE.SphereGeometry(0.28 * s, 7, 5); g.scale(1, 1.3, 1); g.translate(0, 0.35 * s, 0);
    this.add(g, '#b0764a', x, y, z);
  }
  tree(kind, x, z, s = 1) {
    const y = this.gy(x, z) - 0.1, r = this.r;
    const blob = (R, detail = 1) => { const g = new THREE.IcosahedronGeometry(R, detail); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * hash2(p.getX(i) * 3.1 + x, p.getZ(i) * 2.7 + p.getY(i) + z); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
    if (kind === 'palm') {
      const h = (7 + r() * 5) * s; const lean = (r() - 0.5) * 0.6;
      for (let i = 0; i < 8; i++) this.cyl(0.19 * s - i * 0.006, 0.25 * s - i * 0.006, h / 8 + 0.05, '#7a6242', x + lean * i * 0.25, y + i * h / 8, z, 8);
      const tx = x + lean * 2, ty = y + h;
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2 + r() * 0.2, L = (3.2 + r()) * s, droop = 0.35 + r() * 0.5;
        const g = new THREE.PlaneGeometry(0.9 * s, L, 1, 6); const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const t = (p.getY(k) / L + 0.5); p.setXYZ(k, p.getX(k) * (1 - t * 0.8), 0, t * L); p.setY(k, -t * t * L * droop + t * 0.6); }
        g.computeVertexNormals(); g.rotateY(a);
        this.add(g, this.mat('#5f7a3a', { kind: 'leaf', side: THREE.DoubleSide }), tx, ty, z);
      }
      this.add(blob(0.35 * s, 0), '#6b5a30', tx, ty - 0.1, z);
      this.colliders.push({ x, z, r: 0.35 });
    } else if (kind === 'cypress') {
      this.cyl(0.12 * s, 0.2 * s, 1.2 * s, '#5b4632', x, y, z, 6);
      const g = new THREE.CylinderGeometry(0.05, 1.0 * s, 8 * s, 10, 6); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) / (8 * s) + 0.5, k = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * (1 + 0.15 * hash2(i, x)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals(); g.translate(0, 4 * s + 1, 0); this.add(g, '#3f5a32', x, y, z);
      this.colliders.push({ x, z, r: 0.5 * s });
    } else {
      const olive = kind === 'olive';
      const trunkH = (olive ? 1.5 : 2.4) * s, twist = (r() - 0.5) * 0.8;
      // gnarled trunk in leaning segments, with two or three limbs
      let px = x, pz = z, py = y;
      for (let i = 0; i < 3; i++) { const nx = px + Math.sin(twist * (i + 1)) * 0.25 * s, nz = pz + Math.cos(twist * 2 + i) * 0.15 * s; const seg = trunkH / 3; const g = new THREE.CylinderGeometry((0.22 - i * 0.03) * s, (0.3 - i * 0.03) * s, seg + 0.1, 7); g.translate(0, seg / 2, 0); g.rotateZ((nx - px) * 0.4); this.add(g, olive ? '#6e5a44' : '#5b4632', px, py, pz); px = nx; pz = nz; py += seg; }
      const col = olive ? '#7f8c64' : kind === 'fig' ? '#5f7f3e' : kind === 'tamarisk' ? '#7f8d6a' : '#4f6a36';
      const n = kind === 'oak' ? 7 : olive ? 6 : 5, R = (kind === 'oak' ? 2.4 : olive ? 1.45 : 1.6) * s;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + r(), d = R * (i === 0 ? 0 : 0.6 + r() * 0.35);
        const cx = px + Math.cos(a) * d, cz = pz + Math.sin(a) * d, cy = py + R * (0.35 + r() * 0.5) - (i === 0 ? 0 : d * 0.25);
        if (i > 0 && i < 4) { const l = new THREE.CylinderGeometry(0.06 * s, 0.1 * s, d + 0.2, 5); l.translate(0, (d + 0.2) / 2, 0); l.rotateZ(-Math.PI / 2 + 0.5); l.rotateY(-a); this.add(l, '#6e5a44', px, py - 0.2, pz); }
        this.add(blob(R * (0.62 + r() * 0.35)), this.mat(col, { kind: 'leaf', flat: true }), cx, cy, cz, r() * 6);
      }
      this.colliders.push({ x, z, r: 0.45 * s });
    }
  }
  // scatter of shrubs, grass tufts and stones as instanced meshes, skipping anything built or walled
  scatter(n, area, opt = {}) {
    const [x0, x1, z0, z1] = area; const r = this.r;
    const shrubG = new THREE.IcosahedronGeometry(0.7, 1), grassG = new THREE.ConeGeometry(0.35, 0.7, 5, 1, true), stoneG = new THREE.DodecahedronGeometry(0.45, 0);
    shrubG.scale(1, 0.62, 1); grassG.translate(0, 0.3, 0); stoneG.scale(1, 0.55, 1);
    const kinds = [[shrubG, this.mat(opt.shrub || '#7d8456', { kind: 'leaf', flat: true }), 0.45], [grassG, this.mat(opt.grass || '#9a9560', { kind: 'leaf', flat: true, side: THREE.DoubleSide }), 0.35], [stoneG, this.mat(opt.stone || '#b2a386', { kind: 'rubble' }), 0.2]];
    const mats = kinds.map(() => []); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, r()), z = lerp(z0, z1, r()); const g = this.gy(x, z);
      if (this.heightAt(x, z, g + 50) > g + 0.15) continue;
      if (opt.skip && opt.skip(x, z)) continue;
      if (this.waterLevel !== null && g < this.waterLevel + 0.4) continue;
      let blocked = false; for (const c of this.colliders) { if (c.ring) continue; if (c.r !== undefined ? Math.hypot(x - c.x, z - c.z) < c.r + 1 : Math.abs(x - c.x) < c.hw + 1 && Math.abs(z - c.z) < c.hd + 1 && !c.rot) { blocked = true; break; } } if (blocked) continue;
      const k = r() < kinds[0][2] ? 0 : r() < 0.75 ? 1 : 2; const s = 0.6 + r() * 1.1;
      q.setFromAxisAngle(v.set(0, 1, 0), r() * 6.28); sc.set(s, s * (0.8 + r() * 0.5), s); if (this.clear && this.clear(x, z)) continue;
      m4.compose(v.set(x, g - 0.05, z), q, sc); mats[k].push(m4.clone());
    }
    kinds.forEach(([geo, mat], k) => { if (!mats[k].length) return; const im = new THREE.InstancedMesh(geo, mat, mats[k].length); mats[k].forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = k === 0; im.receiveShadow = true; this.scene.add(im); });
  }
  rock(x, z, s = 1, col = '#a49378') {
    const g = new THREE.DodecahedronGeometry(s, 0); g.scale(1, 0.6, 1);
    this.add(g, col, x, this.gy(x, z) + s * 0.2, z, this.r() * 6);
    if (s > 0.8) this.colliders.push({ x, z, r: s * 0.8 });
  }
  tent(x, z, rot, w = 7, d = 4, h = 2.2) {
    const y = this.footMin(x, z, w * 0.9, d * 0.9, rot) + 0.02;
    const shape = new THREE.Shape(); shape.moveTo(-d / 2, 0); shape.lineTo(-d / 2 + 0.3, h * 0.7); shape.lineTo(0, h); shape.lineTo(d / 2 - 0.3, h * 0.7); shape.lineTo(d / 2, 0); shape.lineTo(-d / 2, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    this.add(g.toNonIndexed ? g : g, PAL.tent, x, y, z, rot);
    // open front curtain (lighter)
    const s = Math.sin(rot), c = Math.cos(rot);
    this.box(w * 0.5, 0.06, 1.6, '#3a312a', x + 1.2 * s, y + h * 0.75, z + 1.2 * c, rot);
    for (const o of [-w / 4, w / 4]) this.cyl(0.05, 0.05, h * 0.75, PAL.wood, x + o * c + 1.9 * s, y, z - o * s + 1.9 * c, 4);
    this.colliders.push({ x, z, hw: w / 2, hd: d / 2, rot });
  }
  well(x, z) {
    const y = this.gy(x, z);
    this.cyl(1.1, 1.25, 1.8, '#a39176', x, y - 1, z, 10, true);
    this.cyl(0.8, 0.8, 0.05, '#203845', x, y + 0.8, z, 10);
    this.box(2.4, 0.4, 0.6, '#8f7f66', x + 2.2, y, z, 0.3, true);
  }
  cistern(x, z) { const y = this.gy(x, z); this.cyl(0.6, 0.7, 0.5, '#9d8e75', x, y, z, 8, true); }
  fence(x0, z0, x1, z1, col = '#8a6a44', h = 1.1) {
    const len = Math.hypot(x1 - x0, z1 - z0), rot = -Math.atan2(z1 - z0, x1 - x0);
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    this.box(len, h, 0.3, col, x, this.gy(x, z) - 0.2, z, rot, true);
  }
  // solid flight of steps along an axis, from coordinate c0 (bottom, height ya) to c1 (top, height yb)
  stairs(axis, c0, c1, other, w, ya, yb, n, col, walk = true) {
    const L = Math.abs(c1 - c0), dir = Math.sign(c1 - c0), run = L / n;
    for (let i = 0; i < n; i++) {
      const c = c0 + dir * run * (i + 0.5), top = ya + (yb - ya) * (i + 1) / n;
      const x = axis === 'x' ? c : other, z = axis === 'x' ? other : c;
      const g = Math.min(this.gy(x - (axis === 'z' ? w / 2 : 0), z - (axis === 'x' ? w / 2 : 0)), this.gy(x + (axis === 'z' ? w / 2 : 0), z + (axis === 'x' ? w / 2 : 0)), ya) - 0.6;
      if (axis === 'x') this.box(run + 0.02, top - g, w, col, x, g, z); else this.box(w, top - g, run + 0.02, col, x, g, z);
    }
    if (walk) {
      const mid = (c0 + c1) / 2;
      if (axis === 'x') this.surfaces.push({ x: mid, z: other, hw: L / 2, hd: w / 2, ramp: true, axis: 'x', y0: dir > 0 ? ya : yb, y1: dir > 0 ? yb : ya });
      else this.surfaces.push({ x: other, z: mid, hw: w / 2, hd: L / 2, ramp: true, y0: dir > 0 ? ya : yb, y1: dir > 0 ? yb : ya });
    }
  }
  // a wall slab with an arched opening cut from its foot; width along local x, thickness along local z
  archWall(W_, H, T, oW, oH, col, x, y, z, rot = 0, collide = true) {
    const sh = new THREE.Shape(); const r = oW / 2;
    sh.moveTo(-W_ / 2, 0); sh.lineTo(-r, 0); sh.lineTo(-r, oH); sh.absarc(0, oH, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.lineTo(W_ / 2, 0); sh.lineTo(W_ / 2, H); sh.lineTo(-W_ / 2, H); sh.lineTo(-W_ / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -T / 2);
    this.add(g, col, x, y, z, rot);
    if (collide) { const pw = (W_ - oW) / 2, c = Math.cos(rot), s = Math.sin(rot); for (const sd of [-1, 1]) { const lx = sd * (oW / 2 + pw / 2); this.colliders.push({ x: x + lx * c, z: z - lx * s, hw: pw / 2, hd: T / 2, rot, top: y + H }); } }
  }
  // filled arch silhouette (for dark doorways and recesses), facing local +z
  archShape(w, h, col, x, y, z, rot = 0, depth = 0.2) {
    const sh = new THREE.Shape(), r = w / 2; sh.moveTo(-r, 0); sh.lineTo(-r, h - r); sh.absarc(0, h - r, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.lineTo(-r, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -depth / 2);
    this.add(g, col, x, y, z, rot);
  }
  // triangular roof prism, ridge along local x
  gable(len, width, h, col, x, y, z, rot = 0) {
    const sh = new THREE.Shape(); sh.moveTo(-width / 2, 0); sh.lineTo(width / 2, 0); sh.lineTo(0, h); sh.lineTo(-width / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2);
    this.add(g, col, x, y, z, rot);
  }
  ringWall(cx, cz, R, t, h, col, gates = [], towers = 10, y0 = null) {
    const seg = Math.ceil(R * 2 * Math.PI / 6);
    for (let i = 0; i < seg; i++) {
      const a = (i + 0.5) / seg * Math.PI * 2;
      let skip = false; for (const g of gates) { let da = Math.abs(((a - g[0]) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (da < g[1]) skip = true; }
      if (skip) continue;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; const L = R * 2 * Math.PI / seg + 0.3;
      const y = y0 ?? this.gy(x, z) - 1;
      const dip = Math.max(0, y - this.footMin(x, z, t, L, -a)) + 0.2; this.box(t, h + 1 + dip, L, col, x, y - dip, z, -a);
    }
    for (let i = 0; i < towers; i++) {
      const a = i / towers * Math.PI * 2 + 0.2;
      let skip = false; for (const g of gates) { let da = Math.abs(((a - g[0]) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (da < g[1] + 0.05) skip = true; }
      if (skip) continue;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; const y = y0 ?? this.gy(x, z) - 1;
      this.box(t * 2.2, h + 3, t * 2.2, col, x, y, z, -a, true);
    }
    this.colliders.push({ ring: true, x: cx, z: cz, R, t: t + 0.4, gaps: gates.map(g => [g[0], g[1] * 0.75]) });
  }
  columnGeo(r, h, order = 'corinthian') {
    // plinth, moulded base, tapering shaft, a capital and an abacus
    const P = [];
    const pl = new THREE.BoxGeometry(r * 2.7, r * 0.45, r * 2.7); pl.translate(0, r * 0.225, 0); P.push(pl.toNonIndexed());
    const base = new THREE.LatheGeometry([[r * 1.2, 0], [r * 1.22, r * 0.12], [r * 1.05, r * 0.28], [r * 1.12, r * 0.38], [r * 0.98, r * 0.5], [r, r * 0.55]].map(([a, b]) => new THREE.Vector2(a, b)), 12); base.translate(0, r * 0.45, 0); P.push(base.toNonIndexed());
    const sh0 = r * 1.0, shH = h - r * 1.0 - (order === 'corinthian' ? r * 1.9 : r * 0.9);
    const shaft = new THREE.CylinderGeometry(r * 0.86, r, shH, 16, 2, true); const sp = shaft.attributes.position;
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i) / shH + 0.5, a = Math.atan2(sp.getZ(i), sp.getX(i)); const k = 1 + Math.sin(y * Math.PI) * 0.025; sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k); }
    shaft.computeVertexNormals(); shaft.translate(0, sh0 + shH / 2, 0); P.push(shaft.toNonIndexed());
    const y0 = sh0 + shH;
    if (order === 'corinthian') {
      const bell = new THREE.LatheGeometry([[r * 0.9, 0], [r * 0.95, r * 0.5], [r * 1.15, r * 1.2], [r * 1.45, r * 1.7], [r * 1.5, r * 1.75]].map(([a, b]) => new THREE.Vector2(a, b)), 12); bell.translate(0, y0, 0); P.push(bell.toNonIndexed());
      for (let i = 0; i < 8; i++) { const lf = new THREE.SphereGeometry(r * 0.38, 4, 3); lf.scale(0.8, 1.6, 0.5); const a = i / 8 * Math.PI * 2; lf.translate(Math.cos(a) * r * 1.0, y0 + r * 0.55, Math.sin(a) * r * 1.0); P.push(lf.toNonIndexed()); }
      for (let i = 0; i < 4; i++) { const v = new THREE.SphereGeometry(r * 0.3, 4, 2); const a = i / 4 * Math.PI * 2 + Math.PI / 4; v.translate(Math.cos(a) * r * 1.4, y0 + r * 1.5, Math.sin(a) * r * 1.4); P.push(v.toNonIndexed()); }
      const ab = new THREE.BoxGeometry(r * 3.1, r * 0.25, r * 3.1); ab.translate(0, y0 + r * 1.78, 0); P.push(ab.toNonIndexed());
    } else if (order === 'ionic') { // a pair of scrolls on each face
      const e = new THREE.LatheGeometry([[r * 0.88, 0], [r * 1.08, r * 0.2], [r * 1.0, r * 0.34]].map(([a, b]) => new THREE.Vector2(a, b)), 16); e.translate(0, y0, 0); P.push(e.toNonIndexed());
      const bar = new THREE.BoxGeometry(r * 2.3, r * 0.34, r * 1.86); bar.translate(0, y0 + r * 0.55, 0); P.push(bar.toNonIndexed());
      for (const s of [-1, 1]) for (const [q, d] of [[0.46, 1.9], [0.26, 2.04]]) { const v = new THREE.CylinderGeometry(r * q, r * q, r * d, 14); v.rotateX(Math.PI / 2); v.translate(s * r * 1.16, y0 + r * 0.36, 0); P.push(v.toNonIndexed()); }
      const ab = new THREE.BoxGeometry(r * 2.5, r * 0.18, r * 2.1); ab.translate(0, y0 + r * 0.81, 0); P.push(ab.toNonIndexed());
    } else {
      const ech = new THREE.LatheGeometry([[r * 0.88, 0], [r * 1.25, r * 0.4], [r * 1.3, r * 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 16); ech.translate(0, y0, 0); P.push(ech.toNonIndexed());
      const ab = new THREE.BoxGeometry(r * 2.8, r * 0.4, r * 2.8); ab.translate(0, y0 + r * 0.5, 0); P.push(ab.toNonIndexed());
    }
    for (const q of P) { if (q.attributes.uv) q.deleteAttribute('uv'); if (q.attributes.uv1) q.deleteAttribute('uv1'); }
    return mergeGeometries(P);
  }
  columns(list, r, h, color, order = 'corinthian') {
    const geo = this.columnGeo(r, h, order);
    const mesh = new THREE.InstancedMesh(geo, this.mat(color, { kind: 'marble' }), list.length);
    const m = new THREE.Matrix4();
    list.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); mesh.setMatrixAt(i, m); if (p[3]) this.colliders.push({ x: p[0], z: p[2], r: r + 0.05, top: p[1] + h, bottom: p[1] }); });
    mesh.castShadow = true; mesh.receiveShadow = true; this.scene.add(mesh);
  }
  boat(x, z, rot, y = null) {
    const yy = y ?? Math.max(this.waterLevel ?? 0, this.gy(x, z));
    const shape = new THREE.Shape(); shape.moveTo(-4.1, 0.5); shape.quadraticCurveTo(0, -0.9, 4.1, 0.5); shape.lineTo(3.6, 1.1); shape.lineTo(-3.6, 1.1); shape.lineTo(-4.1, 0.5);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false }); g.translate(0, 0, -1.1);
    this.add(g, '#6a4a32', x, yy - 0.2, z, rot);
    this.cyl(0.07, 0.09, 6, PAL.wood, x + Math.cos(rot) * -0.8, yy + 0.6, z - Math.sin(rot) * -0.8, 5);
  }
  nets(x, z, rot) {
    const y = this.gy(x, z);
    const s = Math.sin(rot), c = Math.cos(rot);
    for (const o of [-2, 2]) this.cyl(0.06, 0.06, 2, PAL.wood, x + o * c, y, z - o * s, 4);
    const g = new THREE.PlaneGeometry(4, 1.5, 6, 3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.2) * 0.15);
    g.translate(0, 1.1, 0);
    this.add(g, new THREE.MeshLambertMaterial({ color: C('#8f8a72'), side: THREE.DoubleSide, transparent: true, opacity: 0.75 }), x, y, z, rot);
  }
  stall(x, z, rot, cloth = '#b5462f') {
    const y = this.gy(x, z);
    this.box(2.2, 0.9, 1.0, PAL.wood, x, y, z, rot, true);
    const s = Math.sin(rot), c = Math.cos(rot);
    for (const [a, b] of [[-1, -0.5], [1, -0.5], [-1, 0.9], [1, 0.9]]) this.cyl(0.05, 0.05, 2.2, PAL.wood, x + a * c + b * s, y, z - a * s + b * c, 4);
    this.box(2.6, 0.06, 1.8, cloth, x + 0.2 * s, y + 2.2, z + 0.2 * c, rot);
    for (let i = 0; i < 4; i++) this.jar(x + (i - 1.5) * 0.45 * c, z - (i - 1.5) * 0.45 * s, 0.5);
  }

  // ---------- people & animals ----------
  figure(o = {}) { // see people.js
    const cloth = this.clothMat || (this.clothMat = makeMaterial('#ffffff', 'cloth', { vertexColors: true, rough: 0.92, env: 0.6, side: THREE.DoubleSide }));
    const skin = this.skinMat || (this.skinMat = makeMaterial('#ffffff', 'plain', { vertexColors: true, rough: 0.72, env: 0.5, side: THREE.DoubleSide }));
    this.figN = (this.figN || 0) + 1;
    return buildPerson(o, rng(o.seed || (this.opt.seed || 7) * 131 + this.figN * 7919), cloth, skin, (n, u) => this.carried(o.carry, n, u));
  }
  carried(kind, n, u) { // things in people's hands or on their heads
    const M = (geo, c, x, y, z, parent = n, opt) => { const m = new THREE.Mesh(geo, this.mat(c, opt)); m.position.set(x, y, z); parent.add(m); return m; };
    if (kind === 'jar') { const pts = [[0.02, 0], [0.1, 0.03], [0.16, 0.14], [0.15, 0.25], [0.07, 0.34], [0.06, 0.38], [0.08, 0.41]].map(([a, b]) => new THREE.Vector2(a, b)); M(new THREE.LatheGeometry(pts, 18), '#b0764a', 0, 1.78, 0); u.aR.rotation.z = Math.PI * 0.82; u.eR.rotation.z = 1.05; }
    if (kind === 'basket') { M(new THREE.CylinderGeometry(0.22, 0.15, 0.2, 16), '#a98a52', 0, 1.88, 0, n, { kind: 'wood' }); u.aL.rotation.z = -Math.PI * 0.82; u.eL.rotation.z = -1.05; }
    if (kind === 'staff') M(new THREE.CylinderGeometry(0.016, 0.02, 1.7, 8), PAL.wood, 0.34, 0.85, 0.16);
    if (kind === 'spear0') { M(new THREE.CylinderGeometry(0.015, 0.017, 2.1, 8), '#5b4632', 0.34, 1.05, 0.16); M(new THREE.ConeGeometry(0.024, 0.2, 8), '#a8743a', 0.34, 2.2, 0.16); }
    if (PROPS[kind]) PROPS[kind](M, n, u);
    if (kind === 'spear') {
      M(new THREE.CylinderGeometry(0.015, 0.017, 2.1, 8), '#5b4632', 0.34, 1.05, 0.16); M(new THREE.ConeGeometry(0.024, 0.2, 8), '#9a9a94', 0.34, 2.2, 0.16);
      const sh = M(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 14, 1, true, -0.75, 1.5), '#9c3226', 0.06, 0.98, -0.06); sh.rotation.y = -0.95; sh.material = this.mat('#9c3226', { side: THREE.DoubleSide });
      M(new THREE.SphereGeometry(0.06, 12, 8), '#c9b27a', 0, 0, 0.42, sh);
    }
    if (kind === 'guard') { // an Egyptian soldier's spear and tall hide shield, round at the top
      M(new THREE.CylinderGeometry(0.015, 0.017, 2.0, 8), '#6b4a2f', 0.34, 1.0, 0.16); M(new THREE.ConeGeometry(0.035, 0.22, 8), '#b08a4a', 0.34, 2.1, 0.16);
      const s = new THREE.Shape(); s.moveTo(-0.25, 0); s.lineTo(0.25, 0); s.lineTo(0.27, 0.62); s.quadraticCurveTo(0.24, 0.96, 0, 0.98); s.quadraticCurveTo(-0.24, 0.96, -0.27, 0.62); s.lineTo(-0.25, 0);
      const sh = M(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 2 }), '#e3d6bd', -0.36, 0.42, 0.2, n, { kind: 'plain' }); sh.rotation.y = -0.5;
      for (const [a, b, r, q] of [[-0.1, 0.7, 0.11, 1.3], [0.12, 0.45, 0.1, 0.9], [-0.08, 0.2, 0.12, 0.8]]) { const d = M(new THREE.CircleGeometry(r, 14), '#5a3a26', a, b, 0.046, sh, { kind: 'plain' }); d.scale.y = q; }
    }
    if (kind === 'scroll') { for (const y of [-0.055, 0.055]) { const sc = M(new THREE.CylinderGeometry(0.022, 0.022, 0.27, 12), '#e8dcc0', 0, -0.3, 0.05 + y, u.eL); sc.rotation.z = Math.PI / 2; } }
  }
  animal(kind) { // see animals.js
    const mat = this.hideMat || (this.hideMat = makeMaterial('#ffffff', 'plain', { vertexColors: true, rough: 0.95, env: 0.45, side: THREE.DoubleSide }));
    return buildAnimal(kind, mat, this.herd || (this.herd = {}));
  }
  // npc: {role, fig opts, behavior: 'walk'|'work'|'talk'|'sit'|'stand'|'graze'|'follow', path, lines, name}
  npc(x, z, spec) {
    const mesh = spec.animal ? this.animal(spec.animal) : this.figure({ ...(spec.look || {}), sit: spec.behavior === 'sit' });
    const y = this.heightAt(x, z, spec.y ?? 100);
    mesh.position.set(x, y, z); mesh.rotation.y = spec.face ?? this.r() * 6.28;
    this.scene.add(mesh);
    const n = { mesh, ...spec, x, z, phase: this.r() * 10, t: 0, target: null, wait: this.r() * 3, home: { x, z }, speed: spec.speed || (spec.animal ? 0.5 : 1.1) };
    if (n.path) { n.pi = 0; }
    this.npcs.push(n); return n;
  }
  flock(x, z, n, kinds = ['sheep', 'sheep', 'goat']) {
    for (let i = 0; i < n; i++) this.npc(x + this.rand(-8, 8), z + this.rand(-8, 8), { animal: this.pick(kinds), behavior: 'graze', radius: 10 });
  }
}

// ---------- NPC people presets ----------
// woven stripes in a darker or contrasting shade of the robe
const dye = robe => ({ '#d9ccb2': '#7a3b34', '#c9b79a': '#6b4636', '#cbbfa8': '#4c5f78', '#a68d6c': '#5d4028', '#7b6a57': '#43352a', '#8e3b2e': '#4f201b', '#3e5b7a': '#22344a', '#f0ead8': '#7a2f3a' }[robe]);
function look(world, culture, o = {}) {
  const robes = ROBES[culture] || ROBES.israelite;
  const female = o.female ?? false;
  const base = { robe: world.pick(robes), skin: world.pick(['#a9774f', '#9b6a45', '#b8865c', '#8c5e3c']), female };
  if (culture === 'roman' && !female) return { ...base, stripes: dye(o.robe || base.robe), head: o.head || 'bare', beard: false, ...o };
  if (culture === 'egypt') return { ...base, head: female ? 'wig' : world.pick(['wig', 'bare']), skin: world.pick(['#9b6a45', '#8c5e3c']), ...o };
  if (female) return { ...base, head: 'veil', headColor: world.pick(['#cbbfa8', '#8e3b2e', '#3e5b7a', '#d9ccb2']), ...o };
  if (culture === 'israelite') Object.assign(base, { tassels: 0.07, stripes: dye(base.robe) });
  return { ...base, head: world.pick(['scarf', 'scarf', 'cap', 'bare']), beard: world.r() < 0.8, cloak: world.r() < 0.35 ? world.pick(robes) : null, ...o };
}

// ---------- scene styles ----------
const STYLES = {};

STYLES.galilee = (W, o) => {
  // Capernaum-like lakeside basalt village. Lake to the south (+z).
  const shore = 46;
  W.groundFn = (x, z) => Math.min(14, (shore - z) * 0.045) + (fbm(x * 0.03, z * 0.03) - 0.5) * 1.2 + Math.max(0, -z - 150) * 0.08;
  W.water(0, '#3e7e92');
  W.sky('#7fb2d6', '#e9ece4', '#dfe4dc', 150, 1700);
  W.lights();
  W.makeGround(W.groundColors('#8b8a55', '#a49a62', '#6e6a45'));
  W.horizon('#8d8f73', 1500, 3200, 60, 260, [[Math.PI / 2, 1.3, 0.05]]);
  const walls = PAL.basalt, roof = PAL.roofMud;
  // street grid
  const blocks = [];
  for (let bx = -3; bx <= 3; bx++) for (let bz = -4; bz <= 0; bz++) blocks.push([bx * 30 + (bx > 0 ? 6 : bx < 0 ? -6 : 0), bz * 28 + 10]);
  for (const [bx, bz] of blocks) {
    if (Math.abs(bx) < 7 && (bz === -46 || bz === -18)) continue; // synagogue & Peter's house blocks
    if (W.r() < 0.12) continue;
    for (const [ox, oz] of [[-7, -6], [7, -6], [-7, 7], [7, 7]]) {
      if (W.r() < 0.18) continue;
      W.courtyardHouse(bx + ox + W.rand(-0.6, 0.6), bz + oz, W.rand(10, 12.5), walls, roof, W.pick([0, Math.PI]), {});
    }
  }
  // synagogue (1st-century basalt foundation; the visible white synagogue is later)
  const sy = W.gy(8, -46);
  W.box(18.6, 1.2, 24.4, '#4a4744', 8, sy - 0.5, -46, 0, true);
  W.box(18.6, 7.5, 24.4, '#56514b', 8, sy + 0.6, -46, 0, true);
  W.box(19.4, 0.5, 25.2, PAL.roofMud, 8, sy + 8.1, -46, 0);
  W.box(3.2, 3.4, 0.2, PAL.dark, 8, sy + 0.7, -46 + 12.25, 0);
  W.box(1.4, 2.6, 0.2, PAL.dark, 3, sy + 0.7, -46 + 12.25, 0); W.box(1.4, 2.6, 0.2, PAL.dark, 13, sy + 0.7, -46 + 12.25, 0);
  if (W.opt.name && W.opt.name !== 'Capernaum') W.poi(8, -32, 'The synagogue', 'Jesus taught in the synagogues all over Galilee. First-century synagogues were plain halls with stone benches round the walls, where the Scriptures were read on the Sabbath. One dug at Magdala, with a carved stone in the middle, stood in his lifetime.', 'Matt 4:23; Luke 4:16-21'); else W.poi(8, -32, 'The synagogue', 'Under the white limestone synagogue visitors see today (4th–5th century) lies a black basalt floor and walls of an earlier building, probably the synagogue where Jesus taught. Luke says a Roman centurion built a synagogue here.', 'Mark 1:21-28; Luke 7:1-5');
  // Peter's house: an insula with a large room later venerated
  W.courtyardHouse(8, -18, 14, walls, roof, 0, {});
  const cap = !W.opt.name || W.opt.name === 'Capernaum'; // the other lake towns share these buildings, but not their stories
  if (cap) W.poi(8, -9, "Peter's house", "Excavators found a house whose largest room was plastered and covered with Christian graffiti by the 2nd–4th centuries, and later enclosed by an octagonal church. Many scholars think it was Simon Peter's home.", 'Mark 1:29-34; Mark 2:1-4');
  // harbor, boats, nets
  W.box(4, 1.4, 34, '#4a4744', 45, -1.2, shore + 14, 0, false);
  W.surfaces.push({ x: 45, z: shore + 14, hw: 2, hd: 17, y: 0.2 });
  W.boat(36, shore + 22, 0.2); W.boat(54, shore + 26, -0.4); W.boat(-10, shore + 4, 1.4, 0.3); W.boat(8, shore + 30, 2.6);
  W.nets(-2, shore - 8, 0.1); W.nets(20, shore - 10, -0.2); W.nets(-24, shore - 6, 0.3);
  for (let i = 0; i < 6; i++) { const x = W.rand(-40, 60); W.jar(x, shore - W.rand(2, 10), 0.7); }
  W.poi(45, shore + 2, 'The harbor', 'A stone pier and breakwaters sheltered fishing boats. The Galilee Boat, found near Magdala in 1986, is about 27 feet long, the kind of boat the disciples fished from.', 'Luke 5:1-11');
  // road and customs booth to the east (toward Philip's territory)
  W.stall(118, -20, Math.PI / 2, '#6b4a2f');
  if (cap) W.poi(114, -20, 'The toll booth', 'Capernaum sat on a road near the border of Herod Antipas\'s Galilee and Philip\'s territory across the Jordan. Goods passing through paid toll here, which is where Jesus called Levi.', 'Mark 2:13-17');
  // trees
  for (let i = 0; i < 30; i++) { const x = W.rand(-160, 160), z = W.rand(-260, -130); W.tree('olive', x, z); }
  for (let i = 0; i < 12; i++) { const x = W.rand(-110, 110), z = W.rand(shore - 12, shore - 3); if (Math.abs(x - 45) > 6) W.tree('palm', x, z); }
  for (let i = 0; i < 10; i++) W.rock(W.rand(-250, 250), W.rand(-250, -100), W.rand(0.4, 1.2), '#4a4642');
  // people
  const P = (x, z, s) => W.npc(x, z, s);
  P(-2, shore - 6.5, { name: 'Fisherman', behavior: 'work', look: look(W, 'israelite', { head: 'bare' }), face: 0,
    lines: ['We fished all night with the trammel net. Now we wash and mend it before the sun gets high.', 'Musht, barbels, sardines. The sardines go to Magdala to be salted.'], note: 'Luke 5:2, 5: they had toiled all night and were washing their nets.' });
  P(20, shore - 8.5, { name: 'Net mender', behavior: 'sit', look: look(W, 'israelite'), face: Math.PI, lines: ['A torn net loses the catch. My father taught me to knot these before I could swim.'], note: 'Mark 1:19: James and John were in their boat mending the nets.' });
  P(36, shore + 20, { name: 'Boatman', behavior: 'work', y: 1.4, look: look(W, 'israelite', { head: 'bare' }), lines: ['When the wind drops down off the hills, the lake turns wild in minutes.'], note: 'Mark 4:37: a great windstorm arose on the lake.' });
  P(-18, -20, { name: 'Woman at the millstone', behavior: 'work', look: look(W, 'israelite', { female: true }), lines: ['Every day begins at the millstone. Barley for us, wheat when we can afford it.', 'These basalt querns come from right here. The stone is hard and grinds well.'], note: 'Matt 24:41: two women grinding at the mill.' });
  P(-30, 30, { name: 'Water carrier', behavior: 'walk', path: [[-30, 30], [-30, -40], [-2, -40], [-2, 38]], look: look(W, 'israelite', { female: true, carry: 'jar' }), lines: ['First job of the day: fill the jars for the household.'], note: 'Women carried water jars on the head or shoulder (Gen 24:15; John 4:7).' });
  P(112, -20, { name: 'Toll collector', behavior: 'stand', face: -Math.PI / 2, look: look(W, 'israelite', { robe: '#5a4a7a', cloak: '#c9b79a' }), lines: ['Fish to Tiberias, oil from the hills, goods from Damascus: everything pays here. Herod gets his share, and so do I.'], note: 'Toll collectors were despised as collaborators and often as cheats (Luke 19:8).' });
  P(104, -10, { name: 'Soldier', behavior: 'walk', path: [[104, -10], [104, -60], [60, -60], [60, -10]], look: look(W, 'roman', { robe: '#a8433a', head: 'helmet', carry: 'aux', stripes: null }), lines: ['The centurion? A strange one for a Roman. He loves this nation, and he paid for their synagogue.'], note: 'Luke 7:4-5. Antipas\'s troops were not Roman legionaries, but a centurion commanded a local garrison.' });
  P(-2, -30, { name: 'Elder', behavior: 'talk', face: 0, look: look(W, 'israelite', { robe: '#d9ccb2', cloak: '#3e5b7a', head: 'turban' }), lines: ['On the Sabbath we hear the Law and the Prophets read here. A visiting teacher may be invited to speak.'], note: 'Luke 4:16-21; Acts 13:15: after the reading, anyone with a word of exhortation could speak.' });
  P(0, -28.5, { name: 'Elder', behavior: 'talk', face: Math.PI, look: look(W, 'israelite', { head: 'turban' }), lines: ['They say the teacher from Nazareth healed a man with an unclean spirit right here, in the middle of the reading.'], note: 'Mark 1:23-28.' });
  for (let i = 0; i < 4; i++) P(W.rand(-30, 30), W.rand(-10, 20), { name: 'Child', behavior: 'wander', radius: 14, speed: 2.2, look: { ...look(W, 'israelite', { head: 'bare' }), scale: 0.62 }, lines: ['We played the flute for you, and you didn\'t dance! Want to play weddings?', 'My father says the big fish hide in the deep water by the hot springs.'], note: 'Matt 11:16-17: children in the marketplace calling to their playmates.' });
  const sh = P(-70, -170, { name: 'Shepherd', behavior: 'wander', radius: 20, look: look(W, 'israelite', { carry: 'staff' }), lines: ['They know my voice. Watch: if I call, they come.'], note: 'John 10:3-4.' });
  W.flock(-70, -170, 9);
  P(140, -40, { name: 'Trader with donkey', behavior: 'walk', path: [[140, -40], [-140, -40]], look: look(W, 'israelite', { cloak: '#7b6a57' }), lines: ['Salted fish from Magdala, olive oil from the hills. This road runs from Damascus to the sea.'], note: 'The international road the Gospels call "the way of the sea" (Matt 4:15) passed through this region.' });
  P(142, -42, { animal: 'donkey', behavior: 'walk', path: [[142, -42], [-138, -42]], speed: 1.1 });
  for (let i = 0; i < 6; i++) P(W.rand(-60, 60), W.rand(-60, 30), { name: 'Villager', behavior: 'wander', radius: 25, look: look(W, 'israelite', { female: W.r() < 0.5 }), lines: ['Shalom!', 'Have you heard? The crowds were so thick at Simon\'s house last night you couldn\'t reach the door.', 'My cousin in Chorazin says it will be a good olive year.'], note: 'Mark 1:33: the whole city was gathered together at the door.' });
  W.start = { x: 8, z: 30, yaw: Math.PI };
  W.center.set(10, 0, -10); W.overviewDist = 170;
};

STYLES.jerusalem = (W, o) => {
  // Herodian Temple Mount. x = east, -z = north. South wall at z = 0, platform top y = 30.
  const TOP = 30, S = 0, N = -470, Wx = -140, Ex = 140;
  const GX = -420, GZ = -560, GY = 33; // where Golgotha is, and the height of the old quarry's floor
  W.size = 1600;
  W.groundFn = (x, z) => {
    let h = 0;
    if (z > S) h -= (z - S) * 0.06;                            // Ophel slopes down to the south
    h += kidron(x);                                            // the Kidron valley, then the Mount of Olives
    if (x < Wx - 60) h += Math.min(28, (Wx - 60 - x) * 0.12);  // upper city rises to the west
    if (z < N) h += Math.min(14, (N - z) * 0.08);
    h += (fbm(x * 0.02, z * 0.02) - 0.5) * 2;
    const px = Math.abs(x + 30), pz = Math.abs(z - 600);
    { const bx = Math.abs(x - 60), bz = Math.abs(z + 650), k = Math.max(0, Math.min(1, (80 - bx) / 12, (72 - bz) / 12)); if (k > 0) { h += (13 - h) * k; if (bx < 50 && bz > 4 && bz < 46) h -= Math.min(3.2, Math.min(50 - bx, bz - 4, 46 - bz) * 0.8); } } // the two pools of Bethesda
    if (Math.abs(x) < 58 && z > -100 && z < 24) h = Math.min(h, z > 0 ? -0.5 : -1.4); // under the passages of the Huldah Gates
    if (px < 36 && pz < 28) { const e = Math.min(36 - px, 28 - pz); h -= Math.min(2.6, e * 0.2); }
    { const k = Math.max(0, Math.min(1, (80 - Math.abs(x + 10)) / 10, (20 - Math.abs(z - 60)) / 10)); if (k > 0) h += (-7.5 - h) * k; } // dug out under the pavement with the ritual baths
    const k = near(x - GX, z - GZ); if (k > 0) h += (GY + rise(x - GX, z - GZ) - h) * k; // the quarry with the cross and the tomb
    return h;
  };
  W.sky('#86b5d8', '#efe9dc', '#e6e1d4', 250, 2200);
  W.lights('#fff0d0', '#d4e4f0', '#b09878', 0.5, 0.95);
  { const base = W.groundColors('#b8a888', '#c9b899', '#9d9272'), g = C('#868c58'), g2 = C('#a39a66'), wild = (x, z, y, c) => { base(x, z, y, c); const e = Math.max(0, Math.min(1, (x - 165) / 70)), n = z < -335 ? Math.min(1, (-335 - z) / 60) * 0.7 : 0, k = Math.max(e, x < 140 ? n : 0); if (k) c.lerp(fbm(x * 0.03 + 9, z * 0.03) > 0.5 ? g : g2, k * (0.45 + 0.4 * fbm(x * 0.06, z * 0.06 + 4))); }; // greener slopes outside the walls in spring
    makeGroundAround(W, GX, GZ, () => W.makeGround(wild, 1600, 220)); }
  W.horizon('#a99f83', 1400, 3000, 40, 160);
  // Mount of Olives
  { const g = new THREE.SphereGeometry(1, 20, 10); g.scale(260, 110, 520); g.translate(930, -25, -200); W.add(g, '#8e8e66'); }
  // ---- the platform: retaining walls of huge drafted ashlars, filled solid down to bedrock ----
  const ash = '#e0d4b8';
  Object.assign(W.kinds, { '#e0d4b8': 'ashlar', '#e3dccb': 'ashlar', '#eae3d2': 'ashlar', '#d8cdb4': 'ashlar', '#d2c5a6': 'ashlar', '#cbbd9d': 'ashlar', '#e1d6bc': 'paving', '#d9cdb0': 'paving', '#e7e0cf': 'paving', '#ded2b6': 'paving', '#ebe5d6': 'ashlar', '#eee8da': 'ashlar', '#dcd3bf': 'paving', '#cfc6b2': 'rubble', '#d7cbad': 'ashlar', '#dccfae': 'ashlar', '#ece5d4': 'plaster', '#cfc2a4': 'ashlar', '#d8ccb0': 'ashlar', '#b5a68a': 'rubble' });
  // two passages climb through it from the Huldah Gates and come up in the open court
  W.box(122, 0.5, 9.4, '#e1d6bc', 0, -0.7, 4.7); W.surfaces.push({ x: 0, z: 4.7, hw: 61, hd: 4.7, y: -0.2 }); // paving in front of the gates
  W.under = [-40, 40].map(x => ({ x, z: -42, hw: 11, hd: 43, y: TOP }));
  const TUN = [[-46, -34, [-43.5, -36.5]], [30.5, 49.5, [33, 40, 47]]], tz0 = -8, tz1 = -84, fy = z => z > tz0 ? -0.2 : lerp(-0.2, TOP, (tz0 - z) / (tz0 - tz1)), open = -66;
  { const strips = [[Wx, TUN[0][0]], [TUN[0][1], TUN[1][0]], [TUN[1][1], Ex]], all = [[Wx, Ex]];
    const each = (xs, a, b, f) => xs.forEach(([p, q]) => f((p + q) / 2, (a + b) / 2, q - p, a - b));
    const rock = (x, z, w, d) => { W.box(w, TOP + 22, d, ash, x, -22, z, 0, true); W.colliders[W.colliders.length - 1].top = TOP - 0.5; };
    const floor = (x, z, w, d) => { W.surfaces.push({ x, z, hw: w / 2, hd: d / 2, y: TOP }); W.box(w, 0.06, d, '#dcd3bf', x, TOP, z); };
    each(strips, S, tz1, rock); each(all, tz1, N, rock); each(all, S, open, floor); each(strips, open, tz1, floor); each(all, tz1, N, floor);
    for (const [a, b, arches] of TUN) { const x = (a + b) / 2, w = b - a, n = 84, run = (tz0 - tz1) / n;
      W.box(w, 1, -tz0, '#d9cdb0', x, -1.2, tz0 / 2); for (let i = 0; i < n; i++) W.box(w, 1.2, run + 0.02, '#e1d6bc', x, fy(tz0 - run * (i + 1)) - 1.2, tz0 - run * (i + 0.5));
      W.surfaces.push({ x, z: tz0 / 2, hw: w / 2, hd: -tz0 / 2, y: -0.2 }, { x, z: (tz0 + tz1) / 2, hw: w / 2, hd: (tz0 - tz1) / 2, ramp: true, y0: TOP, y1: -0.2 });
      for (let z = 0; z > open + 0.1;) { const d = z ? Math.min(4, z - open) : 8, y = z ? fy(z) + 6 : 8.6; W.box(w, TOP - y - 0.03, d, '#d8ccb0', x, y, z - d / 2); z -= d; } // the ceiling rises with the steps
      for (const g of arches) W.archWall(7, 9, 1.7, 5, 4.9, W.mat('#cdbf9e', { kind: 'ashlar' }), g, -0.2, -0.75, 0, true);
      for (let z = -12; z > open; z -= 9) for (const sd of [-1, 1]) { const X = x + sd * (w / 2 - 0.2), y = fy(z) + 2.5; W.box(0.4, 0.12, 0.5, '#a88a3a', X, y, z); W.add(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.6, 1), W.mat('#ffb95e', { kind: 'plain', emissive: '#ff9a3a' }), X - sd * 0.05, y + 0.3, z); } // oil lamps on brackets
    }
  }
  // pilasters and string courses on the upper outer walls, as on Herod's enclosure at Hebron
  { const pil = '#d8cdb4';
    const face = (axis, c0, c1, at, out, skip = []) => { for (let c = c0 + 2; c < c1 - 1; c += 3.2) { if (skip.some(([a, b]) => c > a && c < b)) continue; if (axis === 'x') W.box(1.3, 17, 0.5, pil, c, TOP - 6.5, at + out * 0.25); else W.box(0.5, 17, 1.3, pil, at + out * 0.25, TOP - 6.5, c); } };
    face('x', Wx, Ex, S, 1); face('x', Wx, Ex, N, -1, [[Wx - 5, Wx + 100]]); face('z', N, S, Wx, -1, [[-40, -20]]); face('z', N, S, Ex, 1);
    for (const [y, h, o] of [[TOP - 7.3, 0.8, 0.7], [TOP + 10.4, 0.9, 0.9]]) {
      W.box(Ex - Wx + 2 * o, h, o, pil, 0, y, S + o / 2); W.box(Ex - Wx + 2 * o, h, o, pil, 0, y, N - o / 2);
      W.box(o, h, S - N, pil, Wx - o / 2, y, (S + N) / 2); W.box(o, h, S - N, pil, Ex + o / 2, y, (S + N) / 2); }
  }
  // Royal Stoa along the south edge: four rows of Corinthian columns, a tall central nave
  const stoaZ0 = -34, stoaZ1 = -4, colH = 11;
  const cols = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 40; i++) cols.push([Wx + 6 + i * 6.9, TOP, stoaZ0 + 2 + row * 8.6, true]);
  W.columns(cols, 0.75, colH, PAL.marble);
  W.box(Ex - Wx, 1.4, 32, '#cfc2a4', 0, TOP + colH, (stoaZ0 + stoaZ1) / 2);
  W.box(Ex - Wx, 0.5, 33, '#d8cdb4', 0, TOP + colH + 1.4, (stoaZ0 + stoaZ1) / 2);
  W.box(Ex - Wx, 8, 10, '#d8ccb0', 0, TOP + colH + 1.9, (stoaZ0 + stoaZ1) / 2);
  for (let i = 0; i < 38; i++) W.archShape(2.2, 3.6, PAL.dark, Wx + 8 + i * 7.2, TOP + colH + 4.6, (stoaZ0 + stoaZ1) / 2 - 5.02, 0, 0.1);
  W.box(Ex - Wx, 0.6, 11, '#d8cdb4', 0, TOP + colH + 9.9, (stoaZ0 + stoaZ1) / 2);
  W.gable(Ex - Wx, 11.4, 3.2, PAL.roofTile, 0, TOP + colH + 10.5, (stoaZ0 + stoaZ1) / 2);
  for (const dz of [-8.2, 8.2]) W.box(Ex - Wx, 0.5, 11.5, PAL.roofTile, 0, TOP + colH + 1.9, (stoaZ0 + stoaZ1) / 2 + dz);
  W.box(Ex - Wx, colH + 2, 1.2, ash, 0, TOP, -1.4, 0, true);
  // the "pinnacle": the high southeast corner over the Kidron valley
  W.box(14, 28, 14, ash, Ex - 7, TOP, S - 7.5, 0, true); W.box(15, 0.8, 15, '#d8cdb4', Ex - 7, TOP + 28, S - 7.5);
  W.poi(Ex - 16, -12, 'The pinnacle of the Temple', 'The southeast corner of the Temple Mount rose high above the Kidron valley. Many think this is the "pinnacle" where the devil set Jesus during his temptation.', 'Matt 4:5-7; Luke 4:9');
  // porticoes on west, north and east (Solomon's Portico on the east)
  const pc = [];
  for (let i = 0; i < 64; i++) { const z = stoaZ0 - 8 - i * 7; if (z < N + 6) break; pc.push([Wx + 6, TOP, z, true], [Wx + 14, TOP, z, true], [Ex - 6, TOP, z, true], [Ex - 14, TOP, z, true]); }
  for (let i = 0; i < 38; i++) { const x = Wx + 20 + i * 7; if (x > Ex - 20) break; pc.push([x, TOP, N + 6, true], [x, TOP, N + 14, true]); }
  W.columns(pc, 0.52, 9, PAL.marble);
  for (const [x, z, w, d] of [[Wx + 10, (stoaZ0 - 8 + N) / 2, 14, (stoaZ0 - 8 - N)], [Ex - 10, (stoaZ0 - 8 + N) / 2, 14, (stoaZ0 - 8 - N)], [0, N + 10, Ex - Wx - 40, 14]]) {
    W.box(w, 0.9, d, '#d8cdb4', x, TOP + 9, z); W.box(w + 0.6, 0.5, d + 0.6, PAL.roofTile, x, TOP + 9.9, z);
  }
  W.box(1.2, 11, S - N - 40, ash, Wx + 0.6, TOP, (stoaZ0 - 8 + N) / 2, 0, true);
  W.box(1.2, 11, S - N - 40, ash, Ex - 0.6, TOP, (stoaZ0 - 8 + N) / 2, 0, true);
  W.box(Ex - Wx, 11, 1.2, ash, 0, TOP, N + 0.6, 0, true);
  for (const [x, a, b] of [[Ex - 0.6, -42, -13], [Wx + 0.6, -42, -37.4], [Wx + 0.6, -22.6, 0]]) W.box(1.2, 11, b - a, ash, x, TOP, (a + b) / 2, 0, true); // the ends of the Royal Stoa, open only to the stair over the street
  W.poi(Ex - 18, -220, "Solomon's Portico", 'The colonnade along the east side, where Jesus walked at the Feast of Dedication and where the first believers gathered after Pentecost.', 'John 10:22-23; Acts 3:11; Acts 5:12');

  // ---- the inner courts, raised on a terrace and enclosed by high walls and gatehouses ----
  const icx0 = -85, icx1 = 85, icz0 = -315, icz1 = -205, icm = (icz0 + icz1) / 2, icw = icx1 - icx0, icd = icz1 - icz0;
  const Y1 = TOP + 6, Y2 = TOP + 9, Y3 = TOP + 12, iw = '#eae3d2', mid = '#e3dccb';
  W.box(icw, 6, icd, mid, 0, TOP, icm, 0, true); W.colliders[W.colliders.length - 1].top = Y1;
  W.box(icw + 1, 0.5, icd + 1, '#d8cdb4', 0, Y1 - 0.5, icm);
  W.surfaces.push({ x: (30 + icx1) / 2, z: icm, hw: (icx1 - 30) / 2, hd: icd / 2, y: Y1 });
  W.box(30 - icx0 - 2.5, 3, icd - 5, mid, (30 + icx0) / 2 + 1.25, Y1, icm, 0, true); W.colliders[W.colliders.length - 1].top = Y2;
  W.surfaces.push({ x: (30 + icx0) / 2, z: icm, hw: (30 - icx0) / 2 - 1.3, hd: icd / 2 - 2.5, y: Y2 });
  // walls: segments between gatehouses; each gatehouse is a thick arched block
  const gateAt = [];
  const wallRun = (axis, c0, c1, other, y, gates) => {
    const h = 20, t = 2.5; let c = c0;
    const cuts = gates.map(g => [g - 8, g + 8]).sort((a, b) => a[0] - b[0]);
    for (const [a, b] of [...cuts, [c1, c1]]) { if (a > c + 0.1) { const L = a - c, m = (a + c) / 2; if (axis === 'x') W.box(L, h, t, iw, m, y, other, 0, true); else W.box(t, h, L, iw, other, y, m, 0, true); } c = b; }
    for (const g of gates) { if (axis === 'x') W.archWall(16, 24, 7, 6, 8, iw, g, y, other, 0); else W.archWall(16, 24, 7, 6, 8, iw, other, y, g, Math.PI / 2); gateAt.push([axis, g, other, y]); }
    if (axis === 'x') W.box(c1 - c0 + 1, 0.7, t + 0.8, '#d8cdb4', (c0 + c1) / 2, y + h, other); else W.box(t + 0.8, 0.7, c1 - c0 + 1, '#d8cdb4', other, y + h, (c0 + c1) / 2);
  };
  wallRun('x', icx0, icx1, icz0 + 1.25, Y1, [57.5, -20]); wallRun('x', icx0, icx1, icz1 - 1.25, Y1, [57.5, -20]);
  wallRun('z', icz0, icz1, icx0 + 1.25, Y1, []); wallRun('z', icz0, icz1, icx1 - 1.25, Y1, [icm]); wallRun('z', icz0 + 2.5, icz1 - 2.5, 30, Y1, [icm]);
  for (const [axis, g, other, y] of gateAt) { const tall = 24; if (axis === 'x') W.box(17, 0.8, 8, '#d8cdb4', g, y + tall, other); else W.box(8, 0.8, 17, '#d8cdb4', other, y + tall, g); }
  // the -20 gates of the Court of Israel stay shut: bronze doors fill them
  for (const z of [icz0 + 1.25, icz1 - 1.25]) { W.box(6, 8, 0.4, '#a88a3a', -20, Y1, z); W.archShape(6, 11, '#a88a3a', -20, Y1, z, 0, 0.5); W.colliders.push({ x: -20, z, hw: 3, hd: 3.5, rot: 0, top: Y1 + 11 }); }
  // the Beautiful Gate: bronze doors folded back
  for (const sd of [-1, 1]) W.box(3, 8, 0.25, '#a88a3a', icx1 - 2.2, Y1, icm + sd * 2.8, 0);
  // the floor inside the two open gateways, from the top step to the court beyond
  W.surfaces.push({ x: icx1 + 0.5, z: icm, hw: 1, hd: 7, y: Y1 }, { x: 30.2, z: icm, hw: 2, hd: 9, y: Y2 });
  // steps up to the open gates
  W.stairs('x', icx1 + 13, icx1 + 1, icm, 14, TOP, Y1, 12, '#e1d6bc');
  for (const [zs, ze] of [[icz1 + 12, icz1], [icz0 - 12, icz0]]) W.stairs('z', zs, ze, 57.5, 12, TOP, Y1, 12, '#e1d6bc');
  // Nicanor Gate and the fifteen curved steps up into the Court of Israel
  W.stairs('x', 40, 32, icm, 18, Y1, Y2, 15, '#e7e0cf');
  for (const sd of [-1, 1]) W.box(0.35, 8, 3.2, PAL.gold, 29.1, Y2, icm + sd * 4.4, 0);
  // court of the priests: a low rail, then the altar and the sanctuary
  W.box(1, 1.2, icd - 8, '#d8cdb4', 22, Y2, icm, 0, true);
  W.box(16, 7.5, 16, '#cfc6b2', 8, Y2, icm, 0, true);
  W.box(17, 0.5, 17, '#cfc6b2', 8, Y2 + 7.5, icm);
  for (const [dx, dz] of [[-7.8, -7.8], [7.8, -7.8], [-7.8, 7.8], [7.8, 7.8]]) W.box(1.2, 1.2, 1.2, '#cfc6b2', 8 + dx, Y2 + 8, icm + dz);
  { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(16, 0); sh.lineTo(0, 7.5); sh.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(8 - 3, Y2, icm + 8 + 16); g.rotateY(0); W.add(g, '#cfc6b2'); }
  const smoke = new THREE.Mesh(new THREE.ConeGeometry(5, 34, 12, 1, true), new THREE.MeshBasicMaterial({ color: C('#d8d4cc'), transparent: true, opacity: 0.16, depthWrite: false }));
  smoke.position.set(8, Y2 + 8 + 17, icm); smoke.rotation.x = Math.PI; W.scene.add(smoke);
  W.anim.push(t => { smoke.rotation.y = t * 0.15; smoke.scale.x = smoke.scale.z = 1 + Math.sin(t * 0.7) * 0.12; });
  { const fire = new THREE.PointLight(C('#ff9a4a'), 30, 24, 2); fire.position.set(8, Y2 + 9, icm); W.scene.add(fire); W.anim.push(t => { fire.intensity = 26 + Math.sin(t * 9) * 4 + Math.sin(t * 23) * 3; }); }
  // sanctuary: a porch 100 cubits wide and high, gilded, with a great open doorway
  const sx = -22, white = '#ebe5d6';
  W.box(64, 3, 34, '#e3dccb', -45, Y2, icm, 0, true); W.colliders[W.colliders.length - 1].top = Y3;
  // the same base carried out under the porch, which was wider than the building behind it (Middot 4:6-7)
  W.box(16, 3, 54, '#e3dccb', -21, Y2, icm, 0, true); W.colliders[W.colliders.length - 1].top = Y3;
  W.stairs('x', -5, -13, icm, 24, Y2, Y3, 12, '#e7e0cf'); W.surfaces.push({ x: -15, z: icm, hw: 2.1, hd: 26.5, y: Y3 });
  W.box(46, 40, 30, white, -51, Y3, icm, 0, true);
  W.box(10, 50, 50, '#eee8da', sx, Y3, icm, 0, true);
  for (const [y, h] of [[Y3 + 17, 0.8], [Y3 + 34, 0.8], [Y3 + 49, 1.2]]) W.box(10.8, h, 50.8, y > Y3 + 48 ? PAL.gold : '#e9e2cf', sx, y, icm);
  W.box(46.8, 1, 30.8, PAL.gold, -51, Y3 + 40, icm);
  W.box(0.3, 30, 11, PAL.dark, sx + 5.05, Y3, icm); W.box(0.2, 28, 9, '#8a6e2e', sx + 4.9, Y3, icm);
  W.columns([[sx + 5.9, Y3, icm - 10.5], [sx + 5.9, Y3, icm + 10.5], [sx + 5.9, Y3, icm - 19], [sx + 5.9, Y3, icm + 19]], 1.3, 32, white);
  for (let i = 0; i < 26; i++) { const g = new THREE.IcosahedronGeometry(0.65, 0); W.add(g, PAL.gold, sx + 5.3, Y3 + 30.6 + Math.sin(i * 1.3) * 0.6, icm - 6.5 + i * 0.52); }
  for (let i = 0; i < 30; i++) W.cyl(0.08, 0.02, 1.2, PAL.gold, sx + (i % 2 ? 3 : -3), Y3 + 50.2, icm - 24 + i * 1.65, 4);
  // priests' chambers along the inner walls
  for (const z of [icz0 + 6, icz1 - 6]) W.box(100, 7, 6, '#e9e2cf', -30, Y2, z, 0, true);
  // the soreg: a low stone lattice around the terrace, with gaps at the stairs
  const sx0 = icx0 - 14, sx1 = icx1 + 20, sz0 = icz0 - 14, sz1 = icz1 + 14, lattice = '#d9cfb8';
  const rail = (x0, z0, x1, z1, col, h) => { const ax = x1 !== x0, L = Math.abs(ax ? x1 - x0 : z1 - z0); W.box(ax ? L : 0.3, h, ax ? 0.3 : L, col, (x0 + x1) / 2, TOP, (z0 + z1) / 2, 0, true); };
  rail(sx0, sz0, 50, sz0, lattice, 1.4); rail(65, sz0, sx1, sz0, lattice, 1.4);
  rail(sx0, sz1, 50, sz1, lattice, 1.4); rail(65, sz1, sx1, sz1, lattice, 1.4);
  rail(sx0, sz0, sx0, sz1, lattice, 1.4); rail(sx1, sz0, sx1, icm - 9, lattice, 1.4); rail(sx1, icm + 9, sx1, sz1, lattice, 1.4);
  for (const [a, b] of TUN) for (const [x0, z0, x1, z1] of [[a - 0.3, open + 0.3, b + 0.3, open + 0.3], [a - 0.3, open, a - 0.3, tz1 + 1], [b + 0.3, open, b + 0.3, tz1 + 1]]) rail(x0, z0, x1, z1, lattice, 1.2); // railings where the passages come up
  W.box(0.6, 2.2, 1.4, '#efe8d6', sx1 + 1.2, TOP, icm - 12, 0);
  W.poi(sx1 + 4, icm - 12, 'The warning on the barrier', 'Stone notices in Greek and Latin on this low barrier warned non-Jews not to go further, on pain of death. One complete notice and one fragment have been found. Jewish worshipers went on up the steps.', 'Acts 21:27-30; Eph 2:14');
  W.poi(icx1 + 16, icm + 8, 'The Temple', 'The sanctuary faced east. Its porch was about 100 cubits (150 feet) wide and high, and Josephus says its gold plates flashed like the sun. Inside were the Holy Place and the Most Holy Place, behind the veil.', 'Mark 13:1; Matt 27:51');
  // Antonia fortress at the NW corner, built up from the rock
  { const ax = Wx + 30, az = N - 18, ag = W.gy(ax, az) - 1;
    W.box(90, TOP + 24 - ag, 45, '#d2c5a6', ax, ag, az, 0, true);
    for (const [dx, dz, h] of [[-40, -20, 44], [40, -20, 38], [-40, 20, 38], [40, 20, 38]]) { const tg = W.gy(ax + dx, az + dz) - 1; W.box(12, TOP + h - 6 - tg, 12, '#cbbd9d', ax + dx, tg, az + dz, 0, true); W.box(13, 0.8, 13, '#d8cdb4', ax + dx, TOP + h - 6, az + dz); }
    for (let i = 0; i < 14; i++) W.archShape(1.2, 2.2, PAL.dark, ax - 36 + i * 5.5, TOP + 12, az + 22.6, 0, 0.1);
    W.poi(ax, N + 10, 'The Antonia Fortress', 'Herod\'s fortress, named for Mark Antony, overlooked the Temple courts. Roman soldiers watched the crowds from here at the feasts and ran down the steps to rescue Paul.', 'Acts 21:31-40');
  }
  // south: southern steps, Huldah gates, plaza, ritual baths
  W.box(120, 3.5, 30, '#d9cdb0', 0, -3.7, 24, 0);
  W.surfaces.push({ x: 0, z: 24, hw: 60, hd: 15, y: -0.2 }); for (const sd of [-1, 1]) W.stairs('x', sd * 68, sd * 60, 24, 30, Math.min(W.gy(sd * 68, 39), W.gy(sd * 68, 9)) - 0.2, -0.2, 9, '#e1d6bc'); // and steps at both ends of the terrace
  for (let i = 0; i < 10; i++) { const top = -3.6 + i * (3.1 / 9); W.box(110, top + 6, 1.25, '#e1d6bc', 0, -6, 48.6 - i * 1.2, 0); }
  W.surfaces.push({ x: 0, z: 43, hw: 55, hd: 6, ramp: true, y0: -0.2, y1: -3.8 });
  W.poi(-40, 10, 'The Huldah Gates', 'Worshipers entered through a double gate and a triple gate in the south wall, then climbed through tunnels up into the Temple courts. Go in through an arch and climb up as they did. Rabbis taught on the broad steps outside.', 'Luke 2:46; Acts 3:1-2');
  { // a pavement with five stepped baths cut into it; you go down the steps into the water
    const y = -3.2, bot = -5.65, z0 = 47.9, z1 = 56, z2 = 64, z3 = 78, pav = '#dccfb2', slab = (a, b, c, d, t = 3.2) => { W.box(b - a, t, d - c, pav, (a + b) / 2, y - t, (c + d) / 2, 0); W.surfaces.push({ x: (a + b) / 2, z: (c + d) / 2, hw: (b - a) / 2, hd: (d - c) / 2, y }); };
    slab(-90, 70, z0, z1); slab(-90, 70, z2, z3); const water = new THREE.MeshStandardMaterial({ color: '#3f8a94', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.74, envMapIntensity: 1.2 });
    for (let i = 0; i < 5; i++) { const x = -70 + i * 30; slab(i ? x - 27.5 : -90, x - 2.5, z1, z2); if (i === 4) slab(x + 2.5, 70, z1, z2); W.stairs('z', 60.4, z2, x, 5, bot + 0.25, y, 8, '#e1d6bc'); W.box(5, 1, 4.5, '#cbbd9d', x, bot - 1, 58.2, 0); W.surfaces.push({ x, z: 58.2, hw: 2.5, hd: 2.25, y: bot }); W.box(0.22, 0.3, 3.4, '#cbbd9d', x - 0.35, bot + 1.2, 62.2, 0);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.6).rotateX(-Math.PI / 2), water); w.position.set(x, -4.3, 59.3); w.receiveShadow = true; w.userData.live = true; W.scene.add(w); for (const [a, c, d, e] of [[x, z1 - 0.2, 5.8, 0.4], [x - 2.7, 60, 0.4, 8], [x + 2.7, 60, 0.4, 8]]) W.box(d, 0.16, e, '#efe6d0', a, y, c, 0); }
    W.stairs('z', 83, z3, -10, 160, -5.9, y, 8, '#e1d6bc');
  }
  W.poi(-10, 60, 'Ritual baths (mikvaot)', 'Dozens of stepped immersion pools have been found by the southern steps. Pilgrims purified themselves before going up to the Temple. Some think the 3,000 baptized at Pentecost used pools like these.', 'Acts 2:41; John 11:55');
  // Robinson's Arch: a great arch over the street, carrying a stairway down from the Royal Stoa
  { const az = -30, ax = Wx - 8, g0 = Math.min(W.gy(Wx - 16, az), W.gy(Wx, az)) - 1;
    W.archWall(16, TOP - g0, 15, 12.5, TOP - g0 - 12, ash, ax, g0, az, 0, true);
    W.surfaces.push({ x: ax, z: az, hw: 8, hd: 7.5, y: TOP });
    W.box(9, TOP - g0, 15, ash, Wx - 20.5, g0, az, 0, true);
    W.surfaces.push({ x: Wx - 20.5, z: az, hw: 4.5, hd: 7.5, y: TOP });
    W.box(25, 1.2, 15.6, '#d8cdb4', Wx - 12.5, TOP - 1.2, az);
    for (const [x, z, w, d] of [[Wx - 12.5, az - 7.5, 25, 0.5], [Wx - 8, az + 7.5, 16, 0.5], [Wx - 24.9, az, 0.5, 15]]) W.box(w, 1.2, d, '#d8cdb4', x, TOP, z, 0, true); // parapets along the bridge and its stair
    for (let i = 0; i < 24; i++) { const z = 50.4 - i * 3.1, y = lerp(W.gy(Wx - 20.5, 52) - 0.2, TOP, (52 - z) / 74.5); for (const sd of [-1, 1]) W.box(0.4, 2.6, 3.12, '#d8cdb4', Wx - 20.5 + sd * 3.95, y - 0.9, z, 0, true); }
    const sx_ = Wx - 20.5; W.stairs('z', 52, az + 7.5, sx_, 8, W.gy(sx_, 52) - 0.2, TOP, 48, '#ded2b6');
    for (let i = 0; i < 6; i++) { const z = -14 + i * 11, top = TOP * (1 - (z + 22.5) / 74.5) - 4; if (top < 4) continue; for (const sd of [-1, 1]) W.archShape(6, Math.max(3, top - W.gy(sx_, z)), '#9d9075', sx_ + sd * 4.05, W.gy(sx_, z) - 0.4, z + 5, Math.PI / 2, 0.08); }
    W.poi(Wx - 20, 60, "Robinson's Arch stairway", 'A great arch at the southwest corner carried a staircase from the street up into the Royal Stoa. Its spring stones still jut from the wall. Climb it to reach the Temple courts.', 'Neh 12:37 (an earlier stair); Ps 122:1-2');
  }
  // the paved street along the western wall, with shops built against it
  for (let z = -200; z < 40; z += 10) { const gy = W.gy(Wx - 10, z); W.box(16, 0.4, 10.05, '#d9cdb0', Wx - 9, gy - 0.3, z + 5); }
  for (let z = -195; z < 30; z += 6.5) { if (z > -40 && z < -18) continue; const gy = W.gy(Wx - 3, z) - 0.2; W.box(4, 4.5, 6, '#d2c6a8', Wx - 2, gy, z, 0, true); W.archShape(2.6, 3.2, PAL.dark, Wx - 4.02, gy, z, -Math.PI / 2, 0.1); W.box(1.6, 0.06, 5, W.pick(['#b5462f', '#3e5b7a', '#d2a24a', '#e2d7bd']), Wx - 4.8, gy + 3.4, z); for (let k = 0; k < 3; k++) W.jar(Wx - 5, z - 1.5 + k * 1.5, 0.6); }
  // street along the west wall (Tyropoeon) with shops
  for (let i = 0; i < 12; i++) { const z = 20 - i * 14; W.house(Wx - 36, z, 9, 7, 3.2, PAL.limestone, PAL.roofMud, Math.PI / 2, {}); }
  W.stall(Wx - 30, 60, 0); W.stall(Wx - 26, 75, 0.2, '#3e5b7a');
  // lower city: courtyard houses packed along lanes stepping down the ridge; upper city: larger plastered mansions
  { const dens = HIGH ? 0.62 : 0.4, cell = 13;
    for (let gx = -200; gx < 160; gx += cell) for (let gz = 84; gz < 560; gz += cell) {
      if (W.r() > dens) continue;
      const x = gx + W.rand(-1.5, 1.5), z = gz + W.rand(-1.5, 1.5);
      if ((Math.abs(x) < 70 && z < 120) || Math.abs(x + 30) < 13 || (z > 540 && Math.abs(x + 30) < 60) || (Math.abs(x + 160) < 20 && z < 140) || kept(x, z)) continue;
      W.courtyardHouse(x, z, W.rand(9.5, 11.5), PAL.limestone, PAL.roofMud, W.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), { parapet: W.r() < 0.5 });
    }
    for (let gx = -480; gx < -215; gx += 17) for (let gz = -290; gz < 260; gz += 17) {
      if (W.r() > dens + 0.1) continue;
      const x = gx + W.rand(-2, 2), z = gz + W.rand(-2, 2);
      if ((Math.abs(x + 560) < 85 && z < 0) || (z < -260 && x > -420) || Math.abs(x + 250) < 10 || kept(x, z)) continue;
      W.courtyardHouse(x, z, W.rand(13, 15.5), PAL.white, PAL.roofMud, W.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), { h: 4.4, parapet: true });
      if (W.r() < 0.35) W.tree(W.pick(['cypress', 'olive', 'fig', 'palm']), x + W.rand(-3, 3), z + W.rand(-3, 3), 0.8);
    }
    // olive groves on the Mount of Olives and in the Kidron, gardens in the Hinnom valley
    for (let i = 0; i < (HIGH ? 300 : 170); i++) { const near = i % 3 === 0, x = near ? W.rand(284, 440) : W.rand(284, 690), z = near ? W.rand(-340, -40) : W.rand(-560, 260), s = W.rand(0.8, 1.2); if (Math.abs(z + 168) < 24 || (x < 324 && Math.abs(z + 245) < 40) || (x < 300 && Math.abs(z) < 46)) continue; W.tree('olive', x, z, s); }
    for (let i = 0; i < 40; i++) W.tree(W.pick(['olive', 'fig', 'cypress']), W.rand(-420, 160), W.rand(570, 680), W.rand(0.8, 1.1));
  }
  // people
  const P = (x, z, s) => W.npc(x, z, s);
  for (let i = 0; i < 10; i++) P(W.rand(-50, 50), W.rand(14, 34), { name: 'Pilgrim', behavior: 'wander', radius: 30, look: look(W, 'israelite', { female: W.r() < 0.4 }), lines: ['We came up from Galilee for the feast, singing the psalms of ascent on the road.', 'I have never seen so many people. They say a quarter of a million come for Passover.', 'Shalom! Have you washed? The pools are just below the steps.'], note: 'Ps 122:1; Luke 2:41-44.' });
  P(-12, 33, { name: 'Teacher', behavior: 'talk', face: Math.PI, look: look(W, 'israelite', { head: 'turban', robe: '#efe8d6', cloak: '#3e5b7a', carry: 'scroll' }), lines: ['Sit. Tell me, which commandment is first of all?', 'Here on the steps we read and argue over the Law. Even the boys ask good questions.'], note: 'Mark 12:28; Luke 2:46: Jesus as a boy sitting among the teachers.' });
  for (let i = 0; i < 4; i++) P(-14 + i * 1.6, 30.5, { name: 'Student', behavior: 'sit', face: 0, look: look(W, 'israelite', { head: 'cap' }), lines: ['Our teacher can recite the whole of Deuteronomy.'], note: 'Acts 22:3: Paul was educated "at the feet of Gamaliel".' });
  P(-40, 46, { name: 'Woman at the pools', behavior: 'stand', look: look(W, 'israelite', { female: true }), lines: ['Everyone immerses before going up. The steps go down on one side and up on the other.'], note: 'Stepped pools by the Temple were used for ritual purity.' });
  for (let i = 0; i < 8; i++) P(W.rand(38, 78), W.rand(icz0 + 10, icz1 - 10), { name: 'Worshiper', behavior: 'wander', radius: 12, y: Y1, look: look(W, 'israelite', { female: W.r() < 0.5 }), lines: ['I put my offering in the trumpet chest. The Lord sees what is given in secret.', 'The Levites stand on the fifteen steps and sing the songs of ascents.', 'Anna the prophetess prayed here night and day, they say.'], note: 'Luke 2:36-38; Mark 12:41-44.' });
  for (let i = 0; i < 4; i++) P(W.rand(24, 29), W.rand(icz0 + 14, icz1 - 14), { name: 'Worshiper', behavior: 'stand', face: -Math.PI / 2, y: Y2, look: look(W, 'israelite', { female: false, cloak: '#e9e2cf' }), lines: ['From here we watch the priests at the altar and pray at the hour of incense.'], note: 'Luke 1:10: the whole multitude praying outside at the hour of incense.' });
  for (let i = 0; i < 12; i++) P(W.rand(-110, 110), W.rand(-440, -60), { name: 'Worshiper', behavior: 'wander', radius: 40, y: TOP, look: look(W, 'israelite', { female: W.r() < 0.35 }), lines: ['The Levites sing at the evening sacrifice. Stay and listen.', 'My son is bringing a lamb for the Passover.'], note: 'Luke 1:10: the people praying outside at the hour of incense.' });
  for (let i = 0; i < 5; i++) P(4 + i * 3, icm + 12 + (i % 2) * 3, { name: 'Priest', behavior: 'wander', radius: 6, y: Y2, look: look(W, 'priest', { barefoot: true, long: true, head: 'turban', robe: '#f7f5ee', belt: '#3e5b7a', beard: true }), lines: ['My division serves this week. The lot may fall on me to burn the incense.', 'We serve barefoot on the stones, even in winter.'], note: 'Luke 1:8-9: Zechariah chosen by lot to burn incense.' });
  P(sx1 + 6, icm - 14, { name: 'Greek visitor', behavior: 'stand', y: TOP, face: -Math.PI / 2, look: look(W, 'roman', { robe: '#f0ead8' }), lines: ['This is as far as I may go. The sign warns us Gentiles, yet I came to worship the God of Israel.'], note: 'John 12:20-21: some Greeks who had gone up to worship.' });
  P(Wx + 24, N + 8, { name: 'Roman soldier', behavior: 'walk', y: TOP, path: [[Wx + 24, N + 8], [Wx + 24, -120]], look: look(W, 'roman', { robe: '#a8433a', head: 'helmet', carry: 'aux', stripes: null }), lines: ['At the feasts we watch from the porticoes. Crowds like this turn into riots.'], note: 'Josephus describes soldiers posted on the portico roofs at festivals; compare Acts 21:31-32.' });
  P(icx1 + 12, icm - 9, { name: 'Lame beggar', behavior: 'sit', y: TOP, face: Math.PI / 2, look: look(W, 'israelite', { robe: '#7b6a57' }), lines: ['Alms! Have pity! I\'ve been carried to this gate every day since I was a boy.'], note: 'Acts 3:1-10: the man lame from birth at the Beautiful Gate.' });

  // ---- the wider city ----
  const SX = -30;
  for (let z = 84; z < 568; z += 3) { const y = W.gy(SX, z); W.box(8, 0.5, 3.1, '#d8ccb0', SX, y - 0.35, z, 0); }
  W.poi(SX, 300, "The pilgrims' road", 'A broad stepped street of the 1st century climbed about 600 yards from the Pool of Siloam to the Temple Mount. Archaeologists have uncovered long stretches of it under the City of David. Pilgrims walked it going up to the feasts.', 'Ps 122:1-4; John 7:10');
  // Pool of Siloam: a large stepped pool at the foot of the City of David
  { const pz = 600, py = W.gy(SX - 36, pz);
    for (let i = 0; i < 5; i++) { const w = 72 - i * 6, d = 56 - i * 6, top = py - 0.2 - i * 0.55, t = 3.1;
      W.box(w, 3, t, '#d9cdb0', SX, top - 3, pz - d / 2 + t / 2, 0); W.box(w, 3, t, '#d9cdb0', SX, top - 3, pz + d / 2 - t / 2, 0);
      W.box(t, 3, d - 2 * t, '#d9cdb0', SX - w / 2 + t / 2, top - 3, pz, 0); W.box(t, 3, d - 2 * t, '#d9cdb0', SX + w / 2 - t / 2, top - 3, pz, 0); }
    W.box(40, 0.3, 24, '#4f8694', SX, py - 3.0, pz, 0);
    W.colliders.push({ x: SX, z: pz, hw: 19, hd: 11, rot: 0 });
    W.npc(SX - 14, pz - 13, { name: 'Man washing', behavior: 'work', look: look(W, 'israelite', { head: 'bare' }), lines: ['Living water, straight from the spring. Pilgrims wash here before going up to the Temple.'], note: 'The pool lay at the start of the pilgrims\' road up to the Temple.' });
    W.npc(SX + 10, pz + 14, { name: 'Woman filling jars', behavior: 'work', look: look(W, 'israelite', { female: true, carry: 'jar' }), lines: ['On the last day of the Feast of Booths the priests come down here with a golden pitcher to draw water.'], note: 'The water ceremony of Sukkot; compare John 7:37-38.' });
    for (let i = 0; i < 4; i++) W.npc(SX + W.rand(-20, 20), pz - W.rand(40, 120), { name: 'Pilgrim', behavior: 'walk', path: [[SX - 2 + i, pz - 40], [SX - 2 + i, 70]], look: look(W, 'israelite', { female: i % 2 === 1 }), lines: ['"I was glad when they said to me, Let us go to the house of the LORD!"'], note: 'Ps 122:1.' });
  }
  // Herod's palace and its three towers on the western hill
  { const hx = -560, hz = -160, hy = W.gy(hx, hz);
    W.box(130, 4, 280, '#d7cbad', hx, hy - 1, hz, 0, true); W.colliders[W.colliders.length - 1].top = hy + 3;
    W.surfaces.push({ x: hx, z: hz, hw: 65, hd: 140, y: hy + 3 });
    W.box(8, 3, 16, '#d7cbad', hx + 69, hy - 1, hz + 40, 0); W.surfaces.push({ x: hx + 69, z: hz + 40, hw: 4, hd: 8, y: hy + 1.5 });
    for (const dz of [-80, 80]) { W.box(56, 14, 70, '#ece5d4', hx, hy + 3, hz + dz, 0, true); W.box(58, 0.6, 72, PAL.roofMud, hx, hy + 17, hz + dz, 0); }
    const pc = []; for (let i = 0; i < 10; i++) pc.push([hx - 40 + i * 9, hy + 3, hz - 30, true], [hx - 40 + i * 9, hy + 3, hz + 30, true]); W.columns(pc, 0.5, 7, PAL.marble);
    for (let i = 0; i < 10; i++) W.tree(i % 3 ? 'palm' : 'olive', hx + W.rand(-50, 50), hz + W.rand(-20, 20));
    W.box(22, 0.4, 32, '#e3dccb', hx + 40, hy + 3, hz, 0); W.box(20, 0.06, 30, '#4f8694', hx + 40, hy + 3.4, hz, 0);
    for (const [tx, h] of [[-40, 46], [0, 38], [40, 32]]) W.box(18, h, 18, '#dccfae', hx + tx, hy - 1, hz - 160, 0, true);
    W.poi(hx + 75, hz + 40, "Herod's palace", "Herod's great palace on the western hill, with gardens, pools and banquet halls, guarded by three towers named Phasael, Hippicus and Mariamne. Many scholars think Pilate stayed here at the feasts and judged Jesus at this praetorium; others prefer the Antonia Fortress.", 'Mark 15:16; John 18:28; John 19:13');
    W.npc(hx + 72, hz + 32, { name: 'Roman guard', behavior: 'stand', face: Math.PI / 2, look: look(W, 'roman', { robe: '#a8433a', head: 'helmet', carry: 'aux', stripes: null }), lines: ['The governor comes up from Caesarea for the Jewish feasts. More soldiers, more trouble.'], note: 'Pilate normally lived at Caesarea and came to Jerusalem at festivals.' });
    W.npc(hx + 74, hz + 48, { name: 'Roman guard', behavior: 'walk', path: [[hx + 74, hz + 48], [hx + 74, hz - 40]], look: look(W, 'roman', { robe: '#a8433a', head: 'helmet', carry: 'aux', stripes: null }), lines: ['Keep away from the gate, Jew.'], note: 'Matt 27:27: the governor\'s soldiers in the praetorium.' });
  }
  // the First Wall, from the towers to the Temple Mount, with a gate
  { const x0 = -551, z0 = -325, x1 = -150, z1 = -300, n = 26;
    for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n; if (i === 10) continue; const xa = x0 + (x1 - x0) * f0, za = z0 + (z1 - z0) * f0, xb = x0 + (x1 - x0) * f1, zb = z0 + (z1 - z0) * f1; W.fence(xa, za, xb, zb, '#d2c5a5', 9); }
    const gx = x0 + (x1 - x0) * 10.5 / n, gz = z0 + (z1 - z0) * 10.5 / n;
    for (const d of [-9, 9]) W.box(7, 12, 9, '#cdbf9c', gx + d, W.gy(gx + d, gz) - 1, gz, 0, true);
    W.poi(gx, gz + 10, 'A gate in the city wall', 'Jesus was led out through a gate to be crucified outside the wall, just north of here. Hebrews draws the lesson: he "suffered outside the gate".', 'John 19:17; Heb 13:12-13');
  }
  // Golgotha and the garden tomb, in an old quarry outside the wall (traditional site)
  buildCalvary(W, GX, GZ, { G: GY, soil: '#b8a888', green: '#8d9160', stone: '#c0b294' });
  if (o && o.jesus) CROSSES.forEach(([x, z], i) => { cross(W, GX + x, W.gy(GX + x, GZ + z), GZ + z, i === 1 ? 0.3 : i === 2 ? -0.3 : 0, i === 0); W.colliders.push({ x: GX + x, z: GZ + z, r: 0.3 }); }); // empty: the people are in the Golgotha scene
  W.poi(GX, GZ + 7, 'Golgotha, the Place of the Skull', 'In AD 30 this was a disused quarry just outside the city wall, beside a road. Most archaeologists think the Church of the Holy Sepulchre, which stands here today, keeps the true place. Others prefer the Garden Tomb, north of the city.', 'John 19:17-20; Heb 13:12', { play: ['burial'], go: ['golgotha', 'Hear what was said at the cross that day'], from: [GX + 1.5, GZ + 10], look: [GX, GZ - 8] });
  W.poi(GX - 25, GZ - 15.5, 'The garden tomb cut in the rock', 'John says there was a garden here, with a new tomb in it. Rich families had tombs like this: a low doorway, a room with a bench for the body, and a stone to close it. Most closing stones were square plugs. Round rolling stones are known from only a few fine tombs of this time.', 'John 19:41-42; Mark 15:46', { play: ['race', 'mary'], explore: ['shroud', 'facts'], from: [GX - 25.5, GZ - 14.6], look: [GX - 33, GZ - 16] });
  // Pool of Bethesda: twin pools with five porticoes, north of the Temple
  { const bx = 60, bz = -650, by = W.gy(bx, bz);
    const cols = [];
    for (let i = 0; i <= 12; i++) { const x = bx - 54 + i * 9; cols.push([x, by, bz - 50, true], [x, by, bz + 50, true], [x, by, bz, true]); }
    for (let j = 1; j < 11; j++) { const z = bz - 50 + j * 9.1; if (Math.abs(z - bz) < 4) continue; cols.push([bx - 54, by, z, true], [bx + 54, by, z, true]); }
    W.columns(cols, 0.5, 6.5, PAL.marble);
    for (const dz of [-25, 25]) { W.box(100, 0.3, 44, '#4f8694', bx, by - 2.2, bz + dz, 0); W.colliders.push({ x: bx, z: bz + dz, hw: 50, hd: 21, rot: 0 }); }
    for (const [x, z, w, d] of [[bx, bz - 50, 112, 7], [bx, bz + 50, 112, 7], [bx, bz, 112, 5], [bx - 54, bz, 7, 106], [bx + 54, bz, 7, 106]]) W.box(w, 0.6, d, PAL.roofMud, x, by + 7, z, 0);
    for (let i = 0; i < 5; i++) W.npc(bx - 44 + i * 18, bz + 53, { name: 'Sick man', behavior: 'sit', face: 0, look: look(W, 'israelite', { robe: '#9d8e75' }), lines: ['I have no one to put me into the pool when the water is stirred.'], note: 'John 5:7.' });
    W.npc(bx + 20, bz + 56, { name: 'Attendant', behavior: 'wander', radius: 10, look: look(W, 'israelite', { female: true }), lines: ['People come here every day hoping to be healed.'], note: 'John 5:3: a multitude of invalids lay in the colonnades.' });
  }
  buildTemple(W, look, o);
  W.start = { x: 0, z: 30, yaw: Math.PI };
  W.center.set(0, 20, -200); W.overviewDist = 620;
};

function townBase(W, o, pal) {
  const green = o.green ?? 0.5;
  W.sky('#8ab8d8', '#efe9da', '#e4e0d2', 160, 1600);
  W.lights();
  const g1 = green > 0.55 ? '#8d8b58' : green > 0.3 ? '#aca074' : '#c8b48a', g2 = green > 0.55 ? '#a49a62' : '#c2b086', g3 = green > 0.55 ? '#6e6a45' : '#a08a68';
  W.makeGround(W.groundColors(g1, g2, g3));
  W.horizon(green > 0.5 ? '#8d8f73' : '#b3a283', 1200, 2600, 40, 200);
  return green;
}

// A Canaanite tower temple on the plan dug up at Shechem: about 21 by 26 m, walls about 5 m thick, two entrance towers,
// two rows of three columns, and an altar and standing stone in the court. x, z: its middle; y: the floor. The door faces +z.
export function towerTemple(W, x, z, y) {
  const brick = W.mat('#bd9c6e', { kind: 'brick', size: 4.2 }), plaster = W.mat('#d8c29a', { kind: 'plaster', bump: 1.3, size: 3.4 }), stone = W.mat('#a89c86', { kind: 'rubble' }), pale = W.mat('#cfc3a8', { kind: 'rubble', size: 2 }), wood = W.mat('#5f432b', { kind: 'wood' }), floor = W.mat('#cdb88f', { kind: 'plaster', bump: 0.8 });
  const B = (w, h, d, m, a, b, c, solid) => W.box(w, h, d, m, x + a, y + b, z + c, 0, solid), HW = 10.5, HD = 13, T = 4.6, H = 11, door = 1.9;
  // walls: rough stone at the foot, mudbrick above, a plastered band and a parapet
  const wall = (w, d, a, c, h = H) => { B(w + 0.5, 2.6, d + 0.5, stone, a, -1.3, c); B(w, h, d, brick, a, 0, c, true); B(w + 0.24, 0.5, d + 0.24, plaster, a, h - 0.9, c); B(w + 0.1, 0.35, d + 0.1, wood, a, h * 0.52, c); };
  wall(T, HD * 2, -HW + T / 2, 0); wall(T, HD * 2, HW - T / 2, 0); wall(HW * 2 - T * 2, T, 0, -HD + T / 2);
  for (const s of [-1, 1]) wall(HW - T - door, T, s * (door + (HW - T - door) / 2), HD - T / 2);
  B(door * 2, H - 5, T, brick, 0, 5, HD - T / 2); B(door * 2 + 1.6, 0.5, T + 0.3, wood, 0, 4.7, HD - T / 2); // wall over the door, on a timber lintel
  // shallow upright niches break up the long side walls
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B(0.35, H - 1.6, 2.2, brick, s * (HW + 0.15), 0.4, -10.4 + i * 4.5);
  for (let i = 0; i < 4; i++) B(2.2, H - 1.6, 0.35, brick, -7.5 + i * 5, 0.4, -HD - 0.15);
  // flat roof: beams, reeds and mud plaster, with a low parapet
  B(HW * 2 - T * 2 + 0.4, 0.35, HD * 2 - T * 2 + 0.4, W.mat('#8a7357', { kind: 'plaster' }), 0, 8.4, 0);
  for (let i = 0; i < 9; i++) B(HW * 2 - T * 2 + 0.3, 0.3, 0.3, wood, 0, 8.1, -7.4 + i * 1.85);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) B(0.9, 0.9, 1.2, brick, s * (HW - 0.45), H, -12.2 + i * 1.95); for (let i = 0; i < 10; i++) B(1.2, 0.9, 0.9, brick, -9.2 + i * 2.05, H, -HD + 0.45);
  // the two towers, with window slits for the stairs, timber bands and stepped tops
  for (const s of [-1, 1]) {
    const a = s * 7, c = HD + 1.6; B(7.5, 2.8, 7.5, stone, a, -1.4, c); B(7, 15, 7, brick, a, 0, c, true);
    for (const h of [4.6, 9.2]) B(7.12, 0.34, 7.12, wood, a, h, c); B(7.3, 0.6, 7.3, plaster, a, 13.6, c);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { B(1.05, 1, 0.9, brick, a - 2.97 + i * 1.98, 15, c + e * 3.05); if (i % 3) B(0.9, 1, 1.05, brick, a + e * 3.05, 15, c - 2.97 + i * 1.98); }
    for (const [h, o] of [[2.9, -1.2], [6.6, 1.2], [11, 0]]) { B(0.9, 1.7, 0.12, plaster, a + o, h - 0.2, c + 3.5); B(0.45, 1.3, 0.16, PAL.dark, a + o, h, c + 3.52); }
    for (const e of [-1.9, 1.9]) B(1.1, 13.4, 0.3, brick, a + e, 0.2, c + 3.55);
    for (let i = 0; i < 4; i++) B(0.24, 0.24, 0.9, wood, a - 2.4 + i * 1.6, 8.5, c + 3.7); // beam ends
    B(0.7, 5.2, T + 0.5, pale, s * (door + 0.02), 0, HD - T / 2 + 0.1); // stone door posts
    // a tall wooden door standing open against the passage wall
    B(0.14, 4.3, 1.55, wood, s * (door - 0.42), 0.1, HD + 0.4); for (const h of [0.9, 2.3, 3.7]) B(0.2, 0.14, 1.5, W.mat('#8c6a3a', { kind: 'metal' }), s * (door - 0.42), h, HD + 0.4);
    W.colliders.push({ x: x + s * (door - 0.1), z: z + HD - T / 2, hw: 0.4, hd: 2.6, rot: 0 });
  }
  // floor, threshold and court
  B(HW * 2 - T * 2, 1.1, HD * 2 - T * 2, floor, 0, -1.02, 0); B(door * 2, 1.15, T + 0.6, pale, 0, -1.05, HD - T / 2); B(26, 1.2, 15.5, floor, 0, -1.14, HD + 12.5); B(6.4, 1.25, 7.4, pale, 0, -1.13, HD + 1.8);
  // inside: two rows of three wooden columns on stone bases, benches, offering stands, and a stepped platform at the back
  for (const s of [-1, 1]) for (const c of [-4.5, 0, 4.5]) { W.cyl(0.62, 0.7, 0.35, pale, x + s * 2.6, y + 0.05, z + c, 18); W.cyl(0.34, 0.4, 7.5, wood, x + s * 2.6, y + 0.4, z + c, 18); W.cyl(0.55, 0.36, 0.35, wood, x + s * 2.6, y + 7.75, z + c, 18); W.colliders.push({ x: x + s * 2.6, z: z + c, r: 0.5 }); }
  for (const s of [-1, 1]) B(0.8, 0.5, 11, plaster, s * 5.4, 0.06, 0.6);
  B(5.4, 0.45, 2.6, pale, 0, 0.05, -6.9, true); B(4.2, 0.45, 1.8, pale, 0, 0.5, -7.3); B(1.5, 2.5, 0.3, W.mat('#8f8674', { kind: 'plaster', bump: 2 }), 0, 0.95, -7.7);
  const turn = (pts, col, a, c, h = 0.06, n = 24) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); W.add(g, W.mat(col, { kind: 'plaster', side: THREE.DoubleSide }), x + a, y + h, z + c); };
  const stand = [[0.24, 0], [0.2, 0.1], [0.12, 0.35], [0.1, 0.7], [0.13, 0.85], [0.3, 1.0], [0.28, 1.02], [0.08, 0.92]], jar = [[0.02, 0], [0.1, 0.02], [0.24, 0.3], [0.3, 0.58], [0.27, 0.82], [0.13, 0.95], [0.11, 1.05], [0.15, 1.1], [0.12, 1.1]];
  for (const s of [-1, 1]) turn(stand, '#a8643f', s * 1.9, -5.1); for (const [a, c] of [[-4.5, 6.9], [-3.9, 7.4], [4.6, 7], [-4.6, -7.6], [4.5, -7.4], [3.9, -7.9]]) turn(jar, '#b5794f', a, c);
  // lamps and a low fire so you can see inside
  for (const [a, c, k] of [[0, -4.8, 16], [0, 4.5, 9]]) { const l = new THREE.PointLight('#ffb066', k, 15, 1.7); l.position.set(x + a, y + 3.1, z + c); W.scene.add(l); W.anim.push(t => { l.intensity = k * (0.92 + Math.sin(t * 8 + c) * 0.06 + Math.sin(t * 21) * 0.04); }); }
  const flame = new THREE.MeshBasicMaterial({ color: '#ffc069' }); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), flame); f.scale.y = 1.9; f.position.set(x + s * 1.9, y + 1.12, z - 5.1); W.scene.add(f); W.anim.push(t => { f.scale.y = 1.8 + Math.sin(t * 11 + s) * 0.35; }); }
  // court: the altar 6.5 m from the door, and the great standing stone to the south-east of it in its stone socket
  W.noPlants = (a, b) => Math.abs(a - x) < 14 && b > z - 15 && b < z + 35;
  const ac = HD + 5.4 + 6.5; B(2.9, 0.18, 2.4, pale, 0, 0.05, ac); B(2.2, 0.55, 1.65, stone, 0, 0.2, ac, true); B(1.9, 0.06, 1.35, W.mat('#4b433c', { kind: 'plaster' }), 0, 0.74, ac);
  B(2.3, 0.6, 1.3, pale, 5, 0.03, ac + 2, true); { const sh = new THREE.Shape(); sh.moveTo(-0.74, 0); sh.lineTo(-0.72, 1.7); sh.quadraticCurveTo(-0.6, 2.35, 0.05, 2.45); sh.quadraticCurveTo(0.68, 2.3, 0.73, 1.6); sh.lineTo(0.75, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -0.15); W.add(g, W.mat('#d6ccb6', { kind: 'plaster', bump: 2.4, size: 2 }), x + 5, y + 0.55, z + ac + 2); }
}

// tell-based walled town: used by "iron" (Israelite) and "bronze" (Canaanite)
function tellTown(W, o, kind) {
  const R = 80, TH = kind === 'bronze' ? 16 : 10;
  W.groundFn = (x, z) => { const r = Math.hypot(x, z); return TH * sstep(R + (kind === 'bronze' ? 38 : 26), R - 4, r) + (fbm(x * 0.02, z * 0.02) - 0.5) * 3 * (kind === 'bronze' ? sstep(0, 10, Math.max(Math.abs(x) - 14, Math.abs(z + 20) - 28)) : 1) + (r > 200 ? (r - 200) * 0.05 : 0); };
  const green = townBase(W, o);
  const walls = kind === 'bronze' ? PAL.mud : PAL.limestone, roof = PAL.roofMud;
  const gateA = Math.PI / 2; // south
  W.ringWall(0, 0, R, 2.4, kind === 'bronze' ? 7 : 5.5, kind === 'bronze' ? '#a98c66' : '#cbbd9e', [[gateA, 0.09]], 12, TH - 1);
  // gate complex
  const gz = R, gy = TH;
  for (const s of [-1, 1]) { W.box(6, 9, 14, kind === 'bronze' ? '#a98c66' : '#c2b391', s * 6.5, gy - 1, gz, 0, true); }
  if (kind === 'iron') for (const s of [-1, 1]) for (const k of [-4.2, 0, 4.2]) W.box(1.2, 4, 1.2, '#b8a985', s * 3.2, gy, gz + k, 0, true);
  W.poi(0, gz + 12, kind === 'iron' ? 'The city gate' : 'The gate', kind === 'iron' ? 'Israelite gates had side chambers where elders sat to judge cases, witness sales of land and hear the news. Six-chambered gates like this one were found at Hazor, Megiddo and Gezer.' : 'Middle Bronze Age cities had steep earthen ramparts and gates flanked by towers with inner piers. Shechem, Hazor and Dan had gates like this.', kind === 'iron' ? 'Ruth 4:1-11; 2 Sam 18:24' : 'Josh 2:5');
  // houses ringed inside the wall (Iron Age houses were often built into the casemate wall)
  const n = kind === 'iron' ? 26 : 22;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.12; if (Math.abs(((a - gateA) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.28) continue;
    const r = R - 9, x = Math.cos(a) * r, z = Math.sin(a) * r;
    W.house(x, z, W.rand(8, 10), W.rand(9, 11), W.rand(2.6, 3.2), walls, roof, -a - Math.PI / 2, { y: TH - 0.3, parapet: kind === 'iron', ladder: W.r() < 0.5 });
  }
  // inner blocks
  for (let i = 0; i < 14; i++) {
    const a = W.rand(0, Math.PI * 2), r = W.rand(22, 52), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 30 && Math.abs(x) < 14) continue;
    if (kind === 'bronze' && Math.abs(x) < 21 && z > -52 && z < 8) continue; // the temple and its court
    W.house(x, z, W.rand(7, 10), W.rand(7, 10), W.rand(2.6, 3.4), walls, roof, W.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), { y: TH - 0.3, parapet: kind === 'iron', ladder: W.r() < 0.4 });
  }
  // central building: palace/temple
  if (kind === 'bronze') {
    towerTemple(W, 0, -28, TH);
    W.poi(0, -3, 'Tower temple (migdal)', 'Canaanite cities had thick-walled "tower temples", like those dug up at Shechem and Megiddo. Stairs climbed inside the two towers, and rows of columns held up the roof. An altar and a tall standing stone stood in the court. Here the gods of Canaan, El, Baal and Asherah, were worshiped. This one shows the type; not every city has had one found.', 'Judg 9:46; 1 Kgs 18:21');
  } else {
    W.box(20, 6, 14, '#cbbd9e', -4, TH - 0.3, -28, 0, true);
    for (let i = 0; i < 3; i++) W.house(24, -18 + i * 9, 18, 7, 3.6, '#c6b794', PAL.roofMud, 0, { y: TH - 0.3 });
    W.poi(24, -4, 'Storehouses', 'Long pillared buildings stored grain, wine and oil collected as taxes, or stabled horses. Solomon and later kings built "store cities".', '1 Kgs 9:19; 2 Chr 32:27-28');
    W.cistern(-14, 8); W.poi(-14, 11, 'Cistern and olive press', 'Plastered cisterns cut in the rock caught winter rain. Olive oil was pressed with a beam press and stone weights.', 'Deut 6:11; Jer 2:13');
  }
  W.cistern(10, 20);
  // countryside
  for (let i = 0; i < 40; i++) { const a = W.rand(0, 6.28), r = W.rand(130, 320); W.tree(green > 0.35 ? W.pick(['olive', 'olive', 'oak']) : 'tamarisk', Math.cos(a) * r, Math.sin(a) * r); }
  for (let i = 0; i < 20; i++) { const a = W.rand(0, 6.28), r = W.rand(120, 330); W.rock(Math.cos(a) * r, Math.sin(a) * r, W.rand(0.5, 1.6)); }
  // people
  const cult = kind === 'bronze' ? 'canaanite' : 'israelite';
  const P = (x, z, s) => W.npc(x, z, s);
  P(-4, gz - 3, { name: 'Elder in the gate', behavior: 'sit', face: 0, look: look(W, cult, { head: 'turban', cloak: '#7b6a57' }), lines: kind === 'iron' ? ['We elders sit here in the gate. Come, witness this sale of a field.', 'If a man has a complaint against his neighbor, he brings it to us here.'] : ['Traders from Egypt came through the gate this morning. The harvest tax is due to the king.'], note: kind === 'iron' ? 'Ruth 4:1-2; Deut 21:19.' : 'Canaanite city-states each had their own king (Josh 12:7-24).' });
  P(4, gz - 3, { name: 'Elder', behavior: 'sit', face: 0, look: look(W, cult, { head: 'turban' }), lines: ['Judgment belongs in the gate.'], note: 'Amos 5:15: "establish justice in the gate".' });
  P(-20, 30, { name: 'Potter', behavior: 'work', look: look(W, cult, { head: 'bare' }), lines: ['Clay from the valley, a turn of the wheel, a day in the kiln. Every house needs jars for grain, wine and oil.'], note: 'Jer 18:1-6.' });
  P(18, 34, { name: 'Woman at the loom', behavior: 'work', look: look(W, cult, { female: true }), lines: ['Wool from our own sheep. I spin in the evenings and weave by day.'], note: 'Prov 31:13, 19.' });
  P(-30, -10, { name: 'Woman grinding grain', behavior: 'work', look: look(W, cult, { female: true }), lines: ['Barley bread again. The wheat harvest comes after Passover.'], note: 'Exod 11:5; the handmill was part of every household.' });
  P(0, R + 30, { name: 'Farmer', behavior: 'walk', path: [[0, R + 30], [0, R - 6], [-20, 10], [0, R + 30], [40, 160]], look: look(W, cult, { carry: 'staff' }), lines: ['The early rains have come. Time to plough before the ground hardens.'], note: 'Deut 11:14: the early and the late rain.' });
  P(2, R + 30, { animal: 'donkey', behavior: 'walk', path: [[2, R + 30], [2, R - 6], [-18, 10], [2, R + 30], [42, 160]], speed: 1.1 });
  const wa = 2.2; P(Math.cos(wa) * (R + 1), Math.sin(wa) * (R + 1), { name: 'Watchman', behavior: 'stand', y: TH + 6, look: look(W, cult, { carry: 'spear', robe: '#8e3b2e' }), lines: ['Watchman, what of the night? All quiet on the road from the coast.'], note: 'Isa 21:11-12; Ezek 33:2-6.' });
  for (let i = 0; i < 3; i++) P(W.rand(-30, 30), kind === 'bronze' ? W.rand(8, 40) : W.rand(-30, 30), { name: 'Child', behavior: 'wander', radius: 18, speed: 2, look: { ...look(W, cult, { head: 'bare' }), scale: 0.62 }, lines: ['Have you seen the new lambs?'], note: 'Zech 8:5: boys and girls playing in the streets.' });
  for (let i = 0; i < 5; i++) P(W.rand(-40, 40), kind === 'bronze' ? W.rand(6, 44) : W.rand(-40, 40), { name: kind === 'bronze' ? 'Townsman' : 'Villager', behavior: 'wander', radius: 30, look: look(W, cult, { female: W.r() < 0.5 }), lines: kind === 'bronze' ? ['Pharaoh\'s officials want more grain this year.', 'A merchant from Byblos says cedar is dear.'] : ['Shalom!', 'My son is up on the roof drying the flax.'], note: kind === 'bronze' ? 'The Amarna letters show Canaanite cities paying tribute to Egypt.' : 'Josh 2:6: Rahab hid the spies under flax on her roof.' });
  P(-120, 120, { name: 'Shepherd', behavior: 'wander', radius: 20, look: look(W, cult, { carry: 'staff' }), lines: ['A lion or a bear comes, I go after it. The sheep are my father\'s.'], note: '1 Sam 17:34-35.' });
  W.flock(-120, 120, 10);
  W.start = { x: 0, z: R + 40, yaw: Math.PI };
  W.center.set(0, TH, 0); W.overviewDist = 230;
}
STYLES.iron = (W, o) => tellTown(W, o, 'iron');
STYLES.bronze = (W, o) => tellTown(W, o, 'bronze');

STYLES.camp = (W, o) => {
  W.groundFn = (x, z) => (fbm(x * 0.008, z * 0.008) - 0.5) * 18 + (fbm(x * 0.04, z * 0.04) - 0.5) * 2;
  const green = townBase(W, o);
  const tents = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3, r = W.rand(18, 30); tents.push([Math.cos(a) * r, Math.sin(a) * r, -a + Math.PI / 2]); }
  for (const [x, z, rot] of tents) W.tent(x, z, rot, W.rand(6, 9), W.rand(3.5, 4.5));
  W.tree(green > 0.3 ? 'oak' : 'tamarisk', 4, -2, 1.5);
  W.poi(4, 4, green > 0.3 ? 'The great tree' : 'The tamarisk', green > 0.3 ? 'Abraham camped by the oaks (or terebinths) of Mamre. Great trees marked holy places and gave shade for the tent door.' : 'Abraham planted a tamarisk at Beersheba and called on the name of the LORD.', green > 0.3 ? 'Gen 18:1-8' : 'Gen 21:33');
  W.well(-40, 16);
  W.poi(-40, 20, 'The well', 'In dry country a well meant life. Herdsmen fought over wells, and treaties were sworn over them.', 'Gen 26:17-33; Gen 29:2-10');
  W.cyl(0.6, 0.7, 0.3, '#2d2119', 10, W.gy(10, 8), 8, 8);
  W.poi(10, 11, 'Black goat-hair tents', 'Herders lived in tents woven from black goat hair, which swells in the rain and keeps water out. The women wove and set them up.', 'Song 1:5; Heb 11:9');
  for (let i = 0; i < 30; i++) { const a = W.rand(0, 6.28), r = W.rand(50, 300); W.rock(Math.cos(a) * r, Math.sin(a) * r, W.rand(0.4, 1.6)); if (green > 0.3 && W.r() < 0.4) W.tree('oak', Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r, W.rand(0.7, 1.1)); }
  const P = (x, z, s) => W.npc(x, z, s);
  P(1, 4, { name: 'Elder at the tent door', behavior: 'sit', face: Math.PI / 2, look: look(W, 'israelite', { head: 'turban', cloak: '#8e3b2e', beard: true }), lines: ['Sit in the shade, stranger. Let a little water be brought, and wash your feet.'], note: 'Gen 18:1-5: hospitality at the tent door in the heat of the day.' });
  P(8, 10, { name: 'Woman baking', behavior: 'work', look: look(W, 'israelite', { female: true }), lines: ['Quick, three measures of fine flour! Cakes on the hot stones for the guests.'], note: 'Gen 18:6.' });
  P(14, -8, { name: 'Weaver', behavior: 'work', look: look(W, 'israelite', { female: true }), lines: ['The strips of goat hair are sewn together. A good tent lasts for years, patched a little each season.'], note: 'Exod 35:26: women spun goats\' hair.' });
  P(-38, 14, { name: 'Servant at the well', behavior: 'work', look: look(W, 'israelite', { carry: 'jar', female: true }), lines: ['Water the flocks first, then the household.'], note: 'Gen 24:15-20; Exod 2:16-17.' });
  P(-80, -60, { name: 'Shepherd boy', behavior: 'wander', radius: 25, look: { ...look(W, 'israelite', { carry: 'staff', head: 'scarf' }), scale: 0.8 }, lines: ['I lead them to the grass in the wadis after the rain, and to the stubble after harvest.'], note: 'Gen 37:12-17; Ps 23:2.' });
  W.flock(-80, -60, 14); W.flock(60, -80, 10);
  P(-10, 30, { animal: 'donkey', behavior: 'graze', radius: 6 }); P(-14, 32, { animal: 'donkey', behavior: 'graze', radius: 6 });
  for (let i = 0; i < 3; i++) P(W.rand(-20, 20), W.rand(-20, 20), { name: 'Child', behavior: 'wander', radius: 15, speed: 2, look: { ...look(W, 'israelite', { head: 'bare' }), scale: 0.6 }, lines: ['Grandfather says God promised us more children than the stars!'], note: 'Gen 15:5.' });
  W.start = { x: 0, z: 50, yaw: Math.PI }; W.overviewDist = 130;
};

STYLES.judean = (W, o) => {
  // Jewish hill village of the Roman period: limestone courtyard houses on terraces
  W.groundFn = (x, z) => -z * 0.08 + (fbm(x * 0.01, z * 0.01) - 0.5) * 14 + Math.floor(-z / 12) * 0.2;
  const green = townBase(W, o);
  for (let i = 0; i < 22; i++) { const x = W.rand(-80, 80), z = W.rand(-70, 60); W.courtyardHouse(x, z, W.rand(9, 12), PAL.limestone, PAL.roofMud, W.pick([0, Math.PI / 2, Math.PI]), {}); }
  // terraces with olives and vines
  for (let t = 0; t < 8; t++) { const z = 80 + t * 14; W.fence(-150, z, 150, z, '#b9a886', 0.9); for (let i = 0; i < 10; i++) W.tree(W.r() < 0.6 ? 'olive' : 'fig', W.rand(-140, 140), z + 6, W.rand(0.7, 1)); }
  // winepress, watchtower, mikveh
  W.box(4, 0.4, 4, '#cbbd9e', 60, W.gy(60, 100), 100, 0); W.box(2, 0.3, 2, '#6a3b3b', 60, W.gy(60, 100) + 0.2, 100, 0);
  W.cyl(2.2, 2.6, 6, '#c9bb98', -60, W.gy(-60, 110) - 0.5, 110, 8, true);
  W.poi(-60, 114, 'Watchtower in the vineyard', 'Farmers built stone towers to guard the harvest, as in Jesus\'s parable of the vineyard.', 'Isa 5:1-2; Mark 12:1');
  W.poi(60, 104, 'Winepress', 'Grapes were trodden in a rock-cut treading floor, and the juice ran into a collecting vat below.', 'Isa 63:2-3; Matt 21:33');
  W.box(4, 0.2, 3, '#5a7a86', 20, W.gy(20, -20) - 0.05, -20, 0);
  W.poi(20, -16, 'Ritual bath (mikveh)', 'Stepped immersion pools and stone vessels show how seriously Jewish villagers kept purity laws in Jesus\'s day.', 'John 2:6; Mark 7:3-4');
  if (o.cave) { W.box(8, 4, 0.3, '#3a2f25', -20, W.gy(-20, -75) - 0.3, -74, 0); W.box(2, 0.7, 0.7, '#a39176', -18, W.gy(-18, -73), -73, 0); W.poi(-20, -70, 'A cave-stable and manger', 'Many village homes used caves or a lower area at the back for animals, with stone or carved feeding troughs. An early tradition (Justin Martyr, 2nd century) says Jesus was born in a cave.', 'Luke 2:7'); }
  const P = (x, z, s) => W.npc(x, z, s);
  P(10, 10, { name: 'Builder (tekton)', behavior: 'work', look: look(W, 'israelite', { head: 'bare' }), lines: ['Stone, timber, roofs, yokes, doors: a tekton does whatever the village needs.'], note: 'Mark 6:3: "Is not this the carpenter?" Greek tektōn means a builder or craftsman.' });
  P(-10, 0, { name: 'Woman baking', behavior: 'work', look: look(W, 'israelite', { female: true }), lines: ['A little leaven works through the whole batch of dough.'], note: 'Matt 13:33.' });
  P(0, 90, { name: 'Olive picker', behavior: 'work', look: look(W, 'israelite', { carry: 'basket' }), lines: ['Beat the branches, gather the olives, but leave some for the widow and the stranger.'], note: 'Deut 24:20.' });
  P(-100, 150, { name: 'Shepherd', behavior: 'wander', radius: 20, look: look(W, 'israelite', { carry: 'staff' }), lines: ['If one of them strays, I leave the ninety-nine and go after it.'], note: 'Luke 15:4-6.' });
  W.flock(-100, 150, 10);
  for (let i = 0; i < 6; i++) P(W.rand(-50, 50), W.rand(-50, 50), { name: 'Villager', behavior: 'wander', radius: 25, look: look(W, 'israelite', { female: W.r() < 0.5 }), lines: ['Shalom!', 'The tax collectors came again this week.', 'We go up to Jerusalem for Passover next month.'], note: 'Luke 2:41.' });
  W.start = { x: 0, z: 70, yaw: Math.PI }; W.overviewDist = 180;
};

STYLES.roman = (W, o) => buildCity(W, o, look); // see cities.js

STYLES.mesopotamia = (W, o) => {
  W.groundFn = (x, z) => { const h = (fbm(x * 0.01, z * 0.01) - 0.5) * 3, c = Math.max(0, Math.min(1, (x - 112) / 14)); return Math.max(h, -0.15 + h * 0.12) * (1 - c) + (h - 1.5) * c; }; // the town stays dry; the canal runs along its east side
  W.sky('#9cc0d8', '#f0e6d2', '#ebe1cc', 160, 1500); W.lights('#fff0cc', '#d8e4ee', '#b09868');
  W.water(-0.8, '#5d8a8e', 6000);
  W.makeGround(W.groundColors('#c7b38a', '#b9a57a', '#9a9a62'));
  W.horizon('#c2b08a', 1400, 3000, 8, 30);
  // ziggurat
  const zy = W.gy(0, -60);
  W.box(62, 11, 43, '#b48a5e', 0, zy - 0.5, -60, 0, true); W.box(38, 7, 26, '#ad8457', 0, zy + 10.5, -62, 0); W.box(20, 6, 14, '#a97f52', 0, zy + 17.5, -63, 0);
  W.box(6, 0.5, 6, '#3f5d8a', 0, zy + 23.5, -63, 0);
  W.box(5, 11, 20, '#a98052', 0, zy - 0.5, -30, 0); W.surfaces.push({ x: 0, z: -30, hw: 2.5, hd: 10, ramp: true, y0: zy + 10.5, y1: zy });
  W.poi(0, -22, 'The ziggurat', 'A stepped temple tower of mudbrick with a shrine on top. At Ur it served the moon god Nanna; at Babylon it was Etemenanki, "house of the foundation of heaven and earth".', 'Gen 11:1-9; Josh 24:2');
  for (let i = 0; i < 50; i++) { const x = W.rand(-140, 110), z = W.rand(-160, 120); if (Math.abs(x) < 40 && z < -25 && z > -95) continue; W.courtyardHouse(x, z, W.rand(9, 13), PAL.mud, PAL.roofMud, W.pick([0, Math.PI / 2, Math.PI]), { h: 3.2 }); }
  W.ringWall(0, -20, 175, 4, 9, '#b0875a', [[Math.PI / 2, 0.06], [0, 0.05]], 16);
  for (let i = 0; i < 40; i++) W.tree('palm', W.rand(125, 240), W.rand(-250, 250));
  const P = (x, z, s) => W.npc(x, z, s);
  P(10, 20, { name: 'Scribe', behavior: 'work', look: look(W, 'meso', { head: 'bare', robe: '#e0cfa8' }), lines: ['I learned the wedge-signs in the tablet house. Contracts, letters, omens: nothing is done without a scribe.'], note: 'Cuneiform writing began in Sumer around 3200 BC.' });
  P(-20, -10, { name: 'Temple servant', behavior: 'walk', path: [[-20, -10], [0, -25], [20, -10]], look: look(W, 'meso', { head: 'bare', robe: '#f0e6d2' }), lines: ['We bring the god his meals each day, as the priests command.'], note: 'Josh 24:2: "Your fathers lived beyond the River... and they served other gods."' });
  P(109, 0, { name: 'Farmer by the canal', behavior: 'work', look: look(W, 'meso', { head: 'scarf' }), lines: ['No rain to speak of here. Everything grows from the river and the canals.'], note: 'Mesopotamia means "between the rivers" (Tigris and Euphrates).' });
  P(40, 60, { name: 'Merchant', behavior: 'wander', radius: 30, look: look(W, 'meso', { cloak: '#5a6e8a' }), lines: ['Copper from Magan, lapis from the eastern mountains, cloth from our own looms.'], note: 'The Standard of Ur shows goods and animals being brought in procession.' });
  for (let i = 0; i < 8; i++) P(W.rand(-60, 60), W.rand(-10, 100), { name: 'Townsperson', behavior: 'wander', radius: 30, look: look(W, 'meso', { female: W.r() < 0.5 }), lines: ['The moon festival is coming.', 'My brother went north to Harran with a caravan.'], note: 'Ur and Harran were both centers of moon-god worship.' });
  W.start = { x: 0, z: 100, yaw: Math.PI }; W.center.set(0, 0, -30); W.overviewDist = 260;
};

// Egypt: see egypt.js
for (const [k, f] of Object.entries({ jezreel: buildJezreel, shiloh: buildShiloh, ruthtown: buildBethlehem, gibeah: buildGibeah, elah: buildElah, gath: buildGath, engedi: buildEngedi, gilboa: buildGilboa, davidhebron: buildHebron, davidcity: buildDavidsCity, gezer: buildGezer, hazorgate: buildHazor, tyre: buildTyre, ezion: buildEzion, ephesus: buildEphesus, corinth: buildCorinth, athens: buildAthens, rome: buildRome })) STYLES[k] = (W, o) => f(W, o, look);
STYLES.redsea = (W, o) => buildSea(W, o, look);
STYLES.memphis = (W, o) => buildMemphis(W, o, look); STYLES.goshen = (W, o) => buildGoshen(W, o, look); STYLES.rameses = (W, o) => buildRameses(W, o, look); STYLES.pithom = (W, o) => buildPithom(W, o, look);

STYLES.tabernacle = (W, o) => {
  W.groundFn = (x, z) => (fbm(x * 0.006, z * 0.006) - 0.5) * 10 + (z < -250 ? (-250 - z) * 0.6 : 0);
  W.sky('#86b3d6', '#f0e4cf', '#ece0ca', 200, 2400); W.lights('#fff0d0', '#d8e4ee', '#b79a72');
  W.makeGround(W.groundColors('#c9ad82', '#b89874', '#a88a66'), 900, 160);
  W.horizon('#8e6f58', 900, 2400, 80, 320, []);
  { const g = new THREE.ConeGeometry(420, 520, 9, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * (0.85 + hash2(i, 3) * 0.3)); p.setZ(i, p.getZ(i) * (0.85 + hash2(i, 5) * 0.3)); } g.computeVertexNormals(); g.translate(0, 200, -900); W.add(g, '#8a5e48'); }
  // tabernacle court: 100 x 50 cubits (about 150 x 75 feet), gate on the east (+x)
  const cx = 0, cz = -40, L = 46, D = 23, y = W.gy(cx, cz);
  const lin = '#f4efe2';
  W.box(L, 2.3, 0.2, lin, cx, y, cz - D / 2, 0, true); W.box(L, 2.3, 0.2, lin, cx, y, cz + D / 2, 0, true);
  W.box(0.2, 2.3, D, lin, cx - L / 2, y, cz, 0, true);
  W.box(0.2, 2.3, 7, lin, cx + L / 2, y, cz - 7.5, 0, true); W.box(0.2, 2.3, 7, lin, cx + L / 2, y, cz + 7.5, 0, true);
  W.box(0.25, 2.3, 9, '#5a4a8a', cx + L / 2 + 0.3, y, cz, 0);
  W.box(14, 4.6, 4.6, '#2d2622', cx - 12, y, cz, 0, true); W.box(14.4, 0.2, 5, '#8e3b2e', cx - 12, y + 4.6, cz, 0);
  W.box(2.3, 1.4, 2.3, '#9a7a4a', cx + 8, y, cz, 0, true); W.cyl(0.6, 0.6, 0.9, '#b08a4a', cx + 2, y, cz, 10);
  const cloud = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: C('#f4f2ee'), transparent: true, opacity: 0.35, depthWrite: false }));
  cloud.position.set(cx - 12, y + 66, cz); W.scene.add(cloud);
  W.anim.push(t => { cloud.rotation.y = t * 0.05; });
  W.poi(cx + L / 2 + 6, cz, 'The tabernacle', 'A portable sanctuary: a linen courtyard about 150 by 75 feet with the bronze altar and basin, and the tent of meeting covered with goat hair and skins. The cloud of the LORD rested over it.', 'Exod 25:8-9; Exod 27:9-18; Exod 40:34-38');
  // camp of the tribes in four groups
  for (const [ox, oz] of [[0, -110], [0, 60], [110, -40], [-110, -40]]) for (let i = 0; i < 14; i++) W.tent(cx + ox + W.rand(-40, 40), cz + oz + W.rand(-25, 25), W.rand(0, 3), W.rand(5, 7), W.rand(3, 4));
  W.poi(70, -40, 'The camp of Israel', 'The tribes camped in four groups around the tabernacle, each under its banner, with the Levites closest.', 'Num 2:1-34');
  for (let i = 0; i < 30; i++) { const a = W.rand(0, 6.28), r = W.rand(160, 420); W.rock(Math.cos(a) * r, Math.sin(a) * r, W.rand(0.6, 2.4), '#8e6f58'); }
  const P = (x, z, s) => W.npc(x, z, s);
  P(cx + L / 2 + 3, cz + 4, { name: 'Levite', behavior: 'stand', face: Math.PI / 2, look: look(W, 'priest', { barefoot: true, long: true, head: 'turban', robe: '#f7f5ee', beard: true }), lines: ['We carry the tabernacle when the cloud lifts, and set it up again where it rests.'], note: 'Num 9:17-18; Num 4.' });
  for (let i = 0; i < 4; i++) P(W.rand(40, 90), W.rand(0, 40), { name: 'Woman gathering manna', behavior: 'work', look: look(W, 'israelite', { female: true, carry: 'basket' }), lines: ['Like coriander seed, white, and it tastes like wafers made with honey. Gather before the sun gets hot!'], note: 'Exod 16:14-31.' });
  P(60, 90, { name: 'Elder', behavior: 'wander', radius: 20, look: look(W, 'israelite', { head: 'turban', carry: 'staff' }), lines: ['Forty years of sandals that did not wear out.'], note: 'Deut 29:5.' });
  for (let i = 0; i < 8; i++) P(W.rand(-100, 100), W.rand(-100, 80), { name: 'Israelite', behavior: 'wander', radius: 30, look: look(W, 'israelite', { female: W.r() < 0.5 }), lines: ['Shalom!', 'When the trumpets sound, we break camp.'], note: 'Num 10:1-10.' });
  W.flock(150, 60, 14);
  W.start = { x: 70, z: 30, yaw: Math.PI * 0.75 }; W.center.set(0, 0, -40); W.overviewDist = 220;
};

STYLES.desert = (W, o) => {
  const green = o.green ?? 0.2;
  W.groundFn = (x, z) => (fbm(x * 0.005, z * 0.005) - 0.5) * 40 + (fbm(x * 0.03, z * 0.03) - 0.5) * 4;
  if (o.coast || o.lake) W.water(-12, '#3f7f9a');
  townBase(W, o);
  for (let i = 0; i < 60; i++) { const x = W.rand(-300, 300), z = W.rand(-300, 300); W.rock(x, z, W.rand(0.4, 2.6), green > 0.4 ? '#9a8f76' : '#b39570'); }
  for (let i = 0; i < (green > 0.4 ? 50 : 14); i++) { const x = W.rand(-300, 300), z = W.rand(-300, 300); W.tree(green > 0.4 ? W.pick(['oak', 'olive']) : W.pick(['tamarisk', 'palm']), x, z, W.rand(0.6, 1.1)); }
  const P = (x, z, s) => W.npc(x, z, s);
  P(10, -10, { name: 'Shepherd', behavior: 'wander', radius: 25, look: look(W, 'israelite', { carry: 'staff' }), lines: ['In the wilderness you learn to find water and to trust the One who gives it.'], note: 'Ps 63:1; Isa 35:6.' });
  W.flock(10, -10, 12);
  P(-20, 20, { name: 'Traveler', behavior: 'walk', path: [[-200, 20], [200, 20]], look: look(W, 'israelite', { cloak: '#7b6a57', carry: 'staff' }), lines: ['It\'s a long road. Keep to the path and watch for robbers.'], note: 'Luke 10:30.' });
  W.start = { x: 0, z: 40, yaw: Math.PI }; W.overviewDist = 200;
};


STYLES.lachish = (W, o) => {
  // Lachish in 701 BC: Judah's second city under Assyrian siege. Gate and siege ramp on the southwest (-x, +z).
  const R = 105, TH = 22, SW = Math.PI * 0.75;
  W.size = 900;
  W.groundFn = (x, z) => { const r = Math.hypot(x, z); return TH * sstep(R + 45, R - 2, r) + (fbm(x * 0.015, z * 0.015) - 0.5) * 5; };
  W.sky('#93a9b8', '#e2d8c6', '#ddd3c2', 180, 1500);
  W.lights('#ffe6c0', '#cfdbe4', '#a08a66', 2.4, 0.7);
  W.makeGround(W.groundColors('#ada077', '#bfae84', '#8f8660'), 900, 170);
  W.horizon('#a39a78', 1100, 2500, 40, 150);
  const lime = '#cbbd9e';
  // outer revetment wall on the slope and the main city wall
  W.ringWall(0, 0, R + 16, 2, 4, '#bfb08f', [[SW, 0.07]], 0);
  W.ringWall(0, 0, R, 3, 7, lime, [[SW, 0.08]], 14, TH - 1);
  const gx = Math.cos(SW) * R, gz = Math.sin(SW) * R;
  for (const d of [-1, 1]) { const a = SW + d * 0.07; W.box(10, 11, 12, '#c2b391', Math.cos(a) * R, TH - 1, Math.sin(a) * R, -SW, true); }
  W.poi(gx * 1.05, gz * 1.05, 'The gate complex', 'An outer gate on the slope and a great inner six-chambered gate guarded the road up into Lachish. In the guardroom of the later gate, excavators found the Lachish letters of 588 BC.', 'Jer 34:7; 2 Chr 11:5-9');
  // palace-fort on its raised platform
  W.box(60, 6, 60, '#c8b995', 6, TH - 1, -6, 0, true); W.colliders[W.colliders.length - 1].top = TH + 5;
  W.surfaces.push({ x: 6, z: -6, hw: 30, hd: 30, y: TH + 5 });
  W.box(40, 10, 40, '#d2c4a2', 6, TH + 5, -6, 0, true);
  W.surfaces.push({ x: 6, z: 30, hw: 5, hd: 6, ramp: true, y0: TH + 5, y1: TH });
  W.poi(6, 36, 'The palace-fort', 'The largest Iron Age building known in Judah: the governor\'s residence and fortress on a raised platform in the middle of the city, with storerooms and stables beside it.', '2 Kgs 14:19; Mic 1:13');
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + 0.1; if (Math.abs(((a - SW) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.3) continue; const r = R - 11; W.house(Math.cos(a) * r, Math.sin(a) * r, 9, 10, 3, PAL.limestone, PAL.roofMud, -a - Math.PI / 2, { y: TH - 0.3, parapet: true }); }
  for (let i = 0; i < 10; i++) { const a = W.rand(0, 6.28), r = W.rand(48, 70); W.house(Math.cos(a) * r, Math.sin(a) * r, 8, 8, 3, PAL.limestone, PAL.roofMud, W.pick([0, Math.PI / 2]), { y: TH - 0.3, parapet: true }); }
  // the Assyrian siege ramp against the southwest corner
  const rampA = SW + 0.2, rx = Math.cos(rampA), rz = Math.sin(rampA);
  const rl = 70;
  { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(rl, 0); shape.lineTo(rl, 1); shape.lineTo(0, TH + 6); shape.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 40, bevelEnabled: false }); g.translate(0, 0, -20);
    const rot = -Math.atan2(rz, rx);
    W.add(g, '#a8987a', rx * R, 0, rz * R, rot);
    W.surfaces.push({ x: rx * (R + rl / 2), z: rz * (R + rl / 2), hw: 18, hd: rl / 2, rot: -rampA + Math.PI / 2, ramp: true, y0: TH + 6, y1: 1 });
  }
  W.poi(rx * (R + 60), rz * (R + 60), 'The siege ramp', 'The only Assyrian siege ramp ever found: thousands of tons of stones piled against the city wall so battering rams could reach it. Inside the city, the defenders built a counter-ramp. Hundreds of arrowheads and sling stones were found here.', '2 Kgs 18:13-14; Isa 36:1-2');
  // battering-ram engines on the ramp
  for (const k of [-10, 10]) {
    const d = R + 12, px = rx * d - rz * k, pz = rz * d + rx * k, y = W.heightAt(px, pz, 100);
    W.box(5, 4, 7, '#6b4a2f', px, y, pz, -rampA + Math.PI / 2, true); W.box(3, 3, 3, '#7a5a3a', px, y + 4, pz, -rampA + Math.PI / 2);
    W.box(0.6, 0.6, 9, '#4a3322', px - rx * 3, y + 2, pz - rz * 3, -rampA + Math.PI / 2);
  }
  // fires and smoke on the towers
  const smokes = [];
  for (const a of [SW - 0.25, SW + 0.35, SW - 0.6]) {
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(10, 2, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color: C('#5a5550'), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    sm.position.set(Math.cos(a) * R, TH + 30, Math.sin(a) * R); W.scene.add(sm); smokes.push(sm);
  }
  W.anim.push(t => smokes.forEach((m, i) => { m.rotation.y = t * 0.3 + i; m.scale.x = m.scale.z = 1 + Math.sin(t * 0.7 + i) * 0.15; }));
  // the Assyrian camp and Sennacherib's throne on a rise
  const cx = rx * (R + 190), cz = rz * (R + 190);
  for (let i = 0; i < 24; i++) { const a = rampA + W.rand(-0.5, 0.5), r = R + W.rand(150, 260); W.tent(Math.cos(a) * r, Math.sin(a) * r, W.rand(0, 3), 5, 4, 2.4); }
  const thx = rx * (R + 150) + rz * 70, thz = rz * (R + 150) - rx * 70;
  W.box(8, 1.2, 8, '#b7a27a', thx, W.gy(thx, thz), thz, 0, true); W.box(2, 2.4, 2, '#d8b04a', thx, W.gy(thx, thz) + 1.2, thz, 0);
  W.poi(thx, thz + 8, "Sennacherib's camp", 'The Lachish reliefs show the king on his throne outside the city, receiving the spoil and the captives. From here he sent his officials to demand Jerusalem\'s surrender.', '2 Kgs 18:14, 17; 2 Chr 32:9');
  // people
  const P = (x, z, s) => W.npc(x, z, s);
  const assyr = { robe: '#8a5a3a', head: 'helmet', beard: true, skin: '#a9774f' };
  for (let i = 0; i < 10; i++) { const k = -24 + i * 5.3, d = R + 44, x = rx * d - rz * k, z = rz * d + rx * k; P(x, z, { name: i % 3 ? 'Assyrian archer' : 'Shield bearer', behavior: 'work', face: Math.atan2(-rx, -rz), look: { ...assyr, carry: i % 3 ? 'staff' : 'spear' }, lines: i % 3 ? ['Keep the defenders\' heads down while the rams work the wall!'] : ['Stay behind my shield, archer.'], note: 'The reliefs show archers working in pairs with tall shield bearers.' }); }
  for (let i = 0; i < 4; i++) { const k = -30 + i * 20, d = R + 70, x = rx * d - rz * k, z = rz * d + rx * k; P(x, z, { name: 'Slinger', behavior: 'work', face: Math.atan2(-rx, -rz), look: { ...assyr, head: 'cap', robe: '#c9a66b' }, lines: ['A good sling stone flies as far as an arrow.'], note: 'Sling stones of flint were found by the hundreds at Lachish.' }); }
  for (let i = 0; i < 6; i++) { const a = SW - 0.35 + i * 0.12; P(Math.cos(a) * (R - 1), Math.sin(a) * (R - 1), { name: 'Defender on the wall', behavior: 'work', y: TH + 7, face: -a + Math.PI / 2, look: look(W, 'israelite', { carry: 'spear', robe: '#7b6a57' }), lines: ['Burning torches on the rams! Hold the wall!', 'King Hezekiah says the LORD our God is with us.'], note: '2 Chr 32:7-8; the reliefs show defenders throwing torches onto the siege engines.' }); }
  for (let i = 0; i < 6; i++) P(rx * (R + 30) + rz * (40 + i * 3), rz * (R + 30) - rx * (40 + i * 3), { name: 'Captive', behavior: 'walk', path: [[gx * 1.2 + rz * 20, gz * 1.2 - rx * 20], [thx + rz * 10, thz - rx * 10]], speed: 0.6, look: look(W, 'israelite', { female: i % 2 === 0, carry: i % 3 === 0 ? 'basket' : null }), lines: ['They are taking us away to Assyria. Remember us.'], note: 'The reliefs show families leaving the city with their belongings; 2 Kgs 18:11 describes deportation from Israel.' });
  W.start = { x: rx * (R + 120) + rz * 20, z: rz * (R + 120) - rx * 20, yaw: Math.atan2(-rx, -rz) };
  W.center.set(0, TH, 0); W.overviewDist = 330;
};

STYLES.nazareth = (W, o) => {
  // Nazareth: a small village on a hillside, houses partly cut into the rock, spring in the valley below.
  W.groundFn = (x, z) => -z * 0.14 + (fbm(x * 0.012, z * 0.012) - 0.5) * 10 + Math.floor(-z / 10) * 0.35;
  townBase(W, { ...o, green: 0.7 });
  for (let i = 0; i < 18; i++) {
    const x = W.rand(-70, 70), z = W.rand(-60, 30);
    W.courtyardHouse(x, z, W.rand(8, 11), PAL.limestone, PAL.roofMud, Math.PI, { h: 2.6 });
    W.box(3, 2.2, 0.3, '#3a2f25', x + 2, W.gy(x, z - 6) - 0.3, z - 6, 0);
  }
  W.poi(0, 10, 'A house of Jesus\'s day', 'In 2009 archaeologists found a simple 1st-century house near the Church of the Annunciation: two rooms and a courtyard, with a cistern and a hidden cave. Nazareth was a village of perhaps a few hundred people.', 'Luke 2:39-40; Matt 2:23');
  // spring at the foot of the slope
  const sz = 90; W.well(-20, sz);
  W.poi(-20, sz - 6, 'The spring', 'The village drew its water from a spring at the foot of the hill, still shown today as Mary\'s Well. Every trip for water was a walk down and a climb back up.', 'Luke 1:26-28');
  // terraces, winepress, olive press, tombs, quarry
  for (let t = 0; t < 6; t++) { const z = -90 - t * 12; W.fence(-140, z, 140, z, '#b9a886', 0.9); for (let i = 0; i < 8; i++) W.tree(W.r() < 0.6 ? 'olive' : 'fig', W.rand(-130, 130), z - 6, W.rand(0.7, 1)); }
  W.box(4, 0.4, 4, '#cbbd9e', 60, W.gy(60, -100), -100, 0); W.box(2, 0.3, 2, '#6a3b3b', 60, W.gy(60, -100) + 0.2, -100, 0);
  W.poi(60, -96, 'Winepress and terraces', 'Nazareth\'s hillsides were terraced for vines and olives. A rock-cut winepress and watchtower of the period were found at the edge of the village.', 'Isa 5:1-2; Mark 12:1');
  for (let i = 0; i < 4; i++) W.box(1, 1.2, 0.3, PAL.dark, 100 + i * 2, W.gy(100, -20) + 0.2, -20, 0);
  W.box(12, 4, 2, '#b8a985', 103, W.gy(103, -22) - 1, -22, 0, true);
  W.poi(103, -14, 'Tombs at the village edge', 'Rock-cut Jewish tombs with burial niches (kokhim) ring the ancient village. Tombs were kept outside where people lived, so they mark how small Nazareth was.', 'John 11:38; Matt 27:60');
  const P = (x, z, s) => W.npc(x, z, s);
  P(12, 6, { name: 'Builder (tekton)', behavior: 'work', look: look(W, 'israelite', { head: 'bare' }), lines: ['Beams, yokes, doors, stonework. A tekton builds whatever the village needs. There is work at Sepphoris too, an hour\'s walk north.'], note: 'Mark 6:3; Matt 13:55.' });
  P(-18, sz - 3, { name: 'Woman at the spring', behavior: 'work', look: look(W, 'israelite', { female: true, carry: 'jar' }), lines: ['Down with empty jars, up with full ones. Every morning and every evening.'], note: 'Gen 24:11: women went out to draw water in the evening.' });
  P(-22, sz - 18, { name: 'Girl with a water jar', behavior: 'walk', path: [[-22, sz - 4], [-10, 0]], speed: 0.9, look: { ...look(W, 'israelite', { female: true, carry: 'jar' }), scale: 0.8 }, lines: ['Shalom! Mother is waiting for this water.'], note: 'Carrying water was children\'s work too.' });
  P(-4, -20, { name: 'Elder', behavior: 'sit', face: Math.PI, look: look(W, 'israelite', { head: 'turban', cloak: '#3e5b7a' }), lines: ['We all know each other here. The son of the builder reads well in the synagogue.'], note: 'Luke 4:16-22.' });
  P(0, -100, { name: 'Olive picker', behavior: 'work', look: look(W, 'israelite', { carry: 'basket' }), lines: ['Leave some for the widow and the stranger, as the Law says.'], note: 'Deut 24:20.' });
  P(-100, -140, { name: 'Shepherd', behavior: 'wander', radius: 20, look: look(W, 'israelite', { carry: 'staff' }), lines: ['From the ridge you can see all the way to Mount Tabor and the Jezreel valley.'], note: 'Luke 4:29: the brow of the hill on which the town was built.' });
  W.flock(-100, -140, 10);
  for (let i = 0; i < 4; i++) P(W.rand(-40, 40), W.rand(-40, 20), { name: 'Villager', behavior: 'wander', radius: 25, look: look(W, 'israelite', { female: W.r() < 0.5 }), lines: ['Shalom!', 'Can anything good come out of Nazareth? Ha! Let them come and see.'], note: 'John 1:46.' });
  W.start = { x: -10, z: 70, yaw: Math.PI };
  W.center.set(0, 0, -20); W.overviewDist = 190;
};

STYLES.gethsemane = W => buildGarden(W); // see garden.js
STYLES.golgotha = W => buildGolgotha(W); // see golgotha.js

// ---------- voices: each person keeps one voice, chosen from who they are ----------
export const KV = { women: ['af_bella', 'af_nicole', 'af_sarah', 'af_aoede', 'af_kore'], men: ['am_michael', 'am_adam', 'am_eric', 'am_liam', 'am_onyx', 'bm_george', 'bm_lewis', 'am_fenrir'], child: 'af_sky' };
export function npcVoice(n) {
  if (n.kv) return { kv: n.kv, voice: 'rounded', pitch: 0.9, rate: 0.9 };
  const lk = n.look || {}, child = (lk.scale || 1) < 0.9, fem = !!lk.female;
  let h = 0; for (const ch of (n.name || '') + '|' + ((n.lines || [])[0] || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (child) return { kv: KV.child, voice: 'airy', rate: 1.12, pitch: 1.5 };
  if (fem) return { kv: KV.women[h % KV.women.length], voice: h % 2 ? 'airy' : 'glassy', pitch: 1.2 };
  return { kv: KV.men[h % KV.men.length], voice: h % 2 ? 'rounded' : 'buttery', pitch: 0.82 + (h % 5) * 0.04, rate: 0.95 };
}

// ---------- public API ----------
export const STYLE_NAMES = { gethsemane: 'Garden on the Mount of Olives', golgotha: 'Outside the city wall', galilee: 'Galilean lakeside village', jerusalem: "Herod's Temple Mount", iron: 'Israelite walled town', bronze: 'Canaanite city', camp: "Herdsmen's tent camp", judean: 'Jewish hill village', roman: 'Greco-Roman city', mesopotamia: 'Mesopotamian city', memphis: 'Memphis, old capital of Egypt', goshen: 'Goshen, in the Nile delta', rameses: 'Rameses, royal city of the delta', redsea: 'The crossing of the sea', pithom: 'Pithom, a store city', tabernacle: 'Wilderness camp and tabernacle', desert: 'Open country', lachish: 'Lachish under Assyrian siege, 701 BC', ephesus: 'Ephesus in Paul\'s day', corinth: 'Corinth in Paul\'s day', athens: 'Athens in Paul\'s day', rome: 'Rome when Paul came, about AD 60', jezreel: 'The Jezreel Valley in the days of the judges', shiloh: 'The house of the LORD at Shiloh', ruthtown: 'Bethlehem at the barley harvest', gibeah: 'Saul\'s hometown', elah: 'The Valley of Elah', gath: 'Gath of the Philistines', engedi: 'The oasis of En-gedi', gilboa: 'Mount Gilboa', davidhebron: 'Hebron, David\'s first capital', davidcity: 'The City of David and Solomon\'s Temple', gezer: 'Gezer, Solomon\'s gate city', hazorgate: 'Hazor under Solomon', tyre: 'Tyre, the island city', ezion: 'Solomon\'s harbor on the Red Sea', nazareth: 'The village of Nazareth' };

// places with a plan of their own, by period:site; `scene` in content.js still says what family they belong to
const PLACE = {
  'patriarchs:ur': [buildUr, 'Ur of the Chaldeans, about 2000 BC'], 'patriarchs:harran': [buildHarran, 'Harran, the caravan city'], 'kingdoms:nineveh': [buildNineveh, 'Nineveh, capital of Assyria'], 'kingdoms:babylon': [buildBabylon, 'Babylon of Nebuchadnezzar'], 'kingdoms:susa': [buildSusa, 'Susa, the Persian royal city'],
  'kingdoms:shechem': [buildShechemDivided, 'Shechem, where the kingdom split'], 'kingdoms:dan': [buildDanDivided, 'Dan and its high place'], 'kingdoms:samaria': [buildSamaria, 'Samaria, Israel’s royal capital'], 'kingdoms:jezreel': [buildJezreelRoyal, 'Jezreel, Ahab’s royal fort'], 'kingdoms:zarephath': [buildZarephath, 'Zarephath, a Phoenician port'], 'kingdoms:dibon': [buildDibon, 'Dibon, Mesha’s city in Moab'], 'kingdoms:damascus': [buildDamascus, 'Damascus, capital of Aram'], 'kingdoms:jerusalem': [buildJerusalemKings, 'Jerusalem in the days of Hezekiah'], 'kingdoms:arad': [buildAradFort, 'The fort of Arad'], 'kingdoms:carmel': [buildCarmel, 'Mount Carmel, the day of the fire'],
  'patriarchs:shechem': [buildShechemAbram, 'Shechem and the oak of Moreh'], 'patriarchs:sodom': [buildSodom, 'A town of the plain, like Sodom'], 'patriarchs:jerusalem': [buildSalem, 'Salem, the town of Melchizedek'], 'patriarchs:bethel': [buildBethelJacob, 'Bethel, Jacob’s resting place'], 'patriarchs:hebron': [buildMamre, 'The great trees of Mamre'], 'patriarchs:beersheba': [buildBeershebaWells, 'The wells of Beersheba'], 'patriarchs:peniel': [buildPeniel, 'Peniel, the ford of the Jabbok'], 'patriarchs:dothan': [buildDothan, 'The pastures of Dothan'],
  'exodus:jericho': [buildJerichoJoshua, 'Jericho in the days of Joshua'], 'exodus:ai': [buildAi, 'Ai, a small hill fort'], 'exodus:gibeon': [buildGibeon, 'Gibeon, city of wine'], 'exodus:hazor': [buildHazorJoshua, 'Hazor, greatest city of Canaan'], 'exodus:shechem': [buildShechemJoshua, 'Between Ebal and Gerizim'], 'exodus:shiloh': [buildShilohTent, 'Shiloh, where the tent came to rest'], 'exodus:sinai': [buildSinai, 'The camp at Mount Sinai'], 'exodus:kadesh': [buildKadesh, 'The oasis of Kadesh-barnea'], 'exodus:nebo': [buildNebo, 'The view from Mount Nebo'],
  'jesus:capernaum': [buildCapernaum, 'Capernaum, town of black stone'], 'jesus:magdala': [buildMagdala, 'Magdala, harbor of the salted fish'], 'jesus:bethsaida': [buildBethsaida, 'Bethsaida, by the mouth of the Jordan'], 'jesus:chorazin': [buildChorazin, 'Chorazin, on the hill above the lake'], 'jesus:gadara': [buildGadara, 'The far shore, land of the Gadarenes'], 'jesus:bethlehem': [buildBethlehemNight, 'Bethlehem when Jesus was born'], 'jesus:cana': [buildCana, 'Cana, a wedding in Galilee'], 'jesus:sychar': [buildSychar, 'Jacob’s well near Sychar'], 'jesus:bethany': [buildBethanyVillage, 'Bethany, home of Martha and Mary'], 'jesus:emmaus': [buildEmmausRoad, 'The road to Emmaus'], 'jesus:bethanyjd': [buildJordanBaptism, 'Bethany beyond the Jordan'], 'jesus:qumran': [buildQumran, 'Qumran, home of the scrolls'],
  'church:gaza': [buildGazaRoad, 'The desert road to Gaza'], 'church:patmos': [buildPatmosIsle, 'The island of Patmos'],
};
export const placeName = (style, era, site) => (PLACE[era + ':' + site] || [])[1] || STYLE_NAMES[style] || '';

export function createTown(style, opt, host) {
  const W = new World(opt), own = PLACE[opt.era + ':' + opt.site]; if (!opt.noTrades) W.clear = clearFor(opt.era + ':' + opt.site);
  if (own) own[0](W, opt, look); else (STYLES[style] || STYLES.desert)(W, opt);
  if (!W.noScatter) { const g = opt.green ?? 0.5, h = W.size * 0.45; W.scatter(HIGH ? 2600 : 1400, [-h, h, -h, h], { skip: W.noPlants, shrub: g > 0.55 ? '#6f7d48' : g > 0.3 ? '#7f8456' : '#8f8a62', grass: g > 0.55 ? '#8e9a58' : '#a39a66' }); }
  if (style === 'jerusalem') romanJerusalem(W, opt, look); else romanVillage(W, opt, look);
  if (opt.jesus) addJesus(W, opt.jesus);
  if (!opt.noTrades) addTrades(W, opt.era + ':' + opt.site, look);
  W.finalize();
  for (const n of W.npcs) if (n.behavior === 'wander') for (let i = 0; i < 4; i++) W.collide(n.mesh.position, 0.5, n.mesh.position.y); // nobody starts inside a wall
  return new Viewer(W, host, opt);
}

const NOTE = 'A reconstruction: buildings follow excavated plans and ancient descriptions, but the people, the layout and many details are informed guesses.';
let PACE = 0; // kept while you move from town to town
class Viewer {
  constructor(W, host, opt) {
    this.W = W; this.opt = opt; this.host = host;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 5000); W.cam = this.camera; W.move = (m, ph, act) => this.animFig(m, ph, act);
    this.mode = 'fly'; this.yaw = 0.6; this.pitch = 0.5; this.dist = W.overviewDist; this.auto = true;
    this.keys = {}; this.joy = { x: 0, y: 0 }; this.t = 0; this.talkN = 0;
    // player
    this.player = buildHero(W, this.wear());
    const st = W.start; this.player.position.set(st.x, W.heightAt(st.x, st.z, 200), st.z); this.player.rotation.y = st.yaw;
    this.pyaw = st.yaw; this.vy = 0;
    W.scene.add(this.player); this.player.visible = false; this.setPace(PACE);
    this.cyaw = st.yaw + Math.PI; this.cpitch = 0.28; this.cdist = 5.5;
    this.near = null; this.tour = null;
    if (opt.site === 'jerusalem' && opt.jesus && opt.journey) this.hunt = new Hunt(this); if (opt.journey) this.stands = new Stands(this);
    this.buildUI();
    this.bind(); this.setPace(PACE);
  }
  buildUI() {
    const h = this.host; h.innerHTML = '';
    h.insertAdjacentHTML('beforeend', `
      <div class="sc-top"><button class="sc-back" id="scBack">‹ <span class="lg-only">Back to map</span><span class="sm-only">Map</span></button><div class="sc-title"><b id="scName"></b><span id="scStyle"></span></div><button class="sc-places" id="scPlaces" aria-expanded="false" aria-haspopup="true">Places <span aria-hidden="true">▾</span></button><button class="sc-tourb" id="scTour"><span class="lg-only">Guided tour</span><span class="sm-only">Tour</span></button><button class="sc-mode" id="scMode">Walk the streets</button><button class="sc-music" id="scMusic" aria-label="Music on or off"></button><button class="sc-music" id="scLook" aria-label="Picture quality" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button></div>
      <div class="sc-pins" id="scPins"></div><div class="sc-menu" id="scMenu" role="group" aria-label="Places" hidden></div>
      <div class="sc-look" id="scLookBox" role="group" aria-label="Picture quality" hidden><b>Picture quality</b><button data-look="auto"><b>Auto</b><span>Sharp, and eases off only if movement stays slow</span></button><button data-look="sharp"><b>Sharper</b><span>Always full detail; big towns may feel slower</span></button><button data-look="smooth"><b>Smoother</b><span>A little softer, easier on your device</span></button></div>
      <button class="sc-why" id="scWhy">Why it looks this way</button><div class="sc-pace" id="scPace" role="group" aria-label="Your speed" hidden><button data-pace="0">Walk</button><button data-pace="1">Run</button><button data-pace="2">Ride a colt</button></div><button class="sc-jesus" id="scJesus" hidden>Go to Jesus</button><button class="sc-jn" id="scJourney" aria-label="Your profile: character, levels, goals and collection"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="7.5" r="4"/><path d="M4 21c0-4.6 3.4-7.5 8-7.5s8 2.9 8 7.5"/></g></svg><span>Profile</span></button><button class="sc-scroll" id="scScroll" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h9v1a3 3 0 0 0 3 3M7 4a2 2 0 0 0-2 2v10"/></svg><span></span></button>
      <div class="sc-src" id="scSrc" hidden><button class="sc-x" id="scSrcX" aria-label="Close">×</button><div id="scSrcB"></div></div>
      <div class="sc-card" id="scCard" hidden><button class="sc-min" id="scMin"></button><b id="scCardT"></b><div class="sc-more" id="scMore"></div><p id="scCardP"></p><p class="sc-ref" id="scCardR"></p><button id="scTalk">Talk</button>
        <div class="sc-nav" id="scNav" hidden><button id="scPrev" aria-label="Previous stop">‹</button><span id="scCount"></span><button id="scNext" aria-label="Next stop">›</button><button id="scListen" class="ghost" hidden>Listen</button><button id="scEnd" class="ghost">End tour</button></div></div>
      <div class="sc-joy" id="scJoy" hidden><div id="scKnob"></div></div>
      <div class="sc-hint" id="scHint"></div>`);
    this.$ = id => h.querySelector('#' + id);
    this.$('scName').textContent = this.opt.name || '';
    this.$('scStyle').textContent = placeName(this.opt.style, this.opt.era, this.opt.site);
    this.musicLabel();
    this.cardSmall(false);
    this.evidence = new Evidence(this); this.explore = new Explore(this); this.hint();
  }
  cardSmall(on) { this.small = on; const c = this.$('scCard'), b = this.$('scMin'); c.classList.toggle('small', on); b.textContent = on ? '+' : '–'; b.setAttribute('aria-label', on ? 'Open this again' : 'Make this small'); b.setAttribute('aria-expanded', String(!on)); }
  hint() {
    const touch = matchMedia('(pointer: coarse)').matches;
    this.$('scHint').textContent = this.mode === 'fly' ? (touch ? 'Drag to turn · pinch to zoom' : 'Drag to turn · scroll to zoom') : (touch ? 'Left thumb: walk · drag elsewhere: look' : 'WASD or arrows to walk · 1 2 3 for speed · drag to look · E to talk');
    const sm = innerWidth < 760; this.$('scMode').textContent = this.mode === 'fly' ? (sm ? 'Walk' : 'Walk the streets') : (sm ? 'Fly' : 'Fly over');
    this.$('scJoy').hidden = !(this.mode === 'walk' && touch);
  }
  // how fast you go: 0 walk, 1 run, 2 riding a colt
  setPace(p) {
    PACE = this.pace = p; const W = this.W;
    if (p === 2 && !this.colt) {
      this.colt = buildColt(W, this.wear()); this.rider = buildHero(W, this.wear(), 'ride'); W.scene.add(this.colt, this.rider); this.ride = 0;
    }
    if (p === 2) this.colt.rotation.y = this.pyaw;
    this.cdist = p === 2 ? Math.max(this.cdist, 6.5) : Math.min(this.cdist, 5.5); this.showPlayer();
    if (this.$) this.host.querySelectorAll('[data-pace]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.pace === p)));
  }
  wear() { return this.opt.journey ? this.opt.journey.wear : WEAR; }
  dress() { // after the dressing room: the same traveler in new clothes
    const W = this.W, swap = (a, b) => { b.position.copy(a.position); b.rotation.copy(a.rotation); b.visible = a.visible; W.scene.remove(a); a.traverse(o => o.geometry && o.geometry.dispose()); W.scene.add(b); return b; };
    this.player = swap(this.player, buildHero(W, this.wear())); if (this.colt) { this.colt = swap(this.colt, buildColt(W, this.wear())); this.rider = swap(this.rider, buildHero(W, this.wear(), 'ride')); }
  }
  note(kind, id) { if (this.opt.journey) this.opt.journey.note(kind, id); }
  showPlayer() { const on = this.mode === 'walk', r = this.pace === 2; this.player.visible = on && !r; if (this.colt) this.colt.visible = this.rider.visible = on && r; }
  setMode(m) {
    if (m === 'walk' && this.tour != null) this.tourEnd();
    this.mode = m; this.showPlayer(); this.$('scPace').hidden = m !== 'walk'; this.auto = m === 'fly';
    if (m === 'walk') { this.cyaw = this.pyaw + Math.PI; }
    this.hint();
  }
  bind() {
    const el = this.canvas = this.opt.canvas;
    this.on = [];
    const L = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); this.on.push([t, ev, fn, o]); };
    L(this.$('scMode'), 'click', () => this.setMode(this.mode === 'fly' ? 'walk' : 'fly'));
    L(this.$('scBack'), 'click', () => this.opt.onExit && this.opt.onExit());
    this.host.querySelectorAll('[data-pace]').forEach(b => L(b, 'click', () => { this.setPace(+b.dataset.pace); if (b.dataset.pace === '2') this.note('ride'); b.blur(); }));
    { const box = this.$('scLookBox'), btn = this.$('scLook'), show = on => { box.hidden = !on; btn.setAttribute('aria-expanded', String(on)); this.host.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === (this.opt.look ? this.opt.look() : 'auto')))); };
      L(btn, 'click', () => show(box.hidden)); L(el, 'pointerdown', () => { if (!box.hidden) show(false); });
      this.host.querySelectorAll('[data-look]').forEach(b => L(b, 'click', () => { if (this.opt.setLook) this.opt.setLook(b.dataset.look); show(false); })); }
    this.explore.bind(L);
    L(this.$('scTalk'), 'click', () => this.talk());
    L(this.$('scJesus'), 'click', () => this.goToJesus()); L(this.$('scJourney'), 'click', () => this.opt.journey && this.opt.journey.open('wardrobe', 'profile')); L(this.$('scScroll'), 'click', () => this.hunt && this.hunt.open()); if (this.opt.journey) this.opt.journey.badge();
    L(this.$('scTour'), 'click', () => this.tourGo(0));
    L(this.$('scNext'), 'click', () => this.tourGo(this.tour + 1));
    L(this.$('scPrev'), 'click', () => this.tourGo(this.tour - 1));
    L(this.$('scEnd'), 'click', () => this.tourEnd());
    L(this.$('scWhy'), 'click', () => { this.$('scSrcB').innerHTML = `<p class="sc-n2">${NOTE}</p>` + (this.opt.sourcesHTML ? this.opt.sourcesHTML() : ''); this.$('scSrc').hidden = false; this.$('scSrc').scrollTop = 0; });
    L(this.$('scMin'), 'click', () => this.cardSmall(!this.small));
    L(this.$('scSrcX'), 'click', () => { this.$('scSrc').hidden = true; });
    L(this.$('scMusic'), 'click', () => { if (this.opt.toggleMusic) this.opt.toggleMusic().then(() => this.musicLabel()); });
    L(this.$('scListen'), 'click', () => { const q = this.W.pois[this.tour]; if (q && this.opt.speak) this.opt.speak(q.title + '. ' + q.text); });
    L(window, 'keydown', e => { if (e.target.tagName === 'INPUT') return; if (this.evidence.on) { if (e.code === 'Escape') this.evidence.close(); return; } if (this.film) { if (e.code === 'Escape') this.film.close(); else if (e.code === 'Space') { e.preventDefault(); this.film.pause(); } return; } this.keys[e.code] = true; if (e.code === 'KeyE') { if (this.hunt && this.hunt.near) { this.hunt.open(); return; } this.talk(); } const pace = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (pace >= 0 && this.mode === 'walk') { this.setPace(pace); if (pace === 2) this.note('ride'); } });
    L(window, 'keyup', e => { this.keys[e.code] = false; });
    const ptrs = new Map(); let pinch0 = 0, dist0 = 0, tap = null;
    L(el, 'pointerdown', e => { if (this.film) return; tap = ptrs.size ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); this.auto = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = this.mode === 'fly' ? this.dist : this.cdist; } });
    L(el, 'pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) { const k = pinch0 / d; if (this.mode === 'fly') this.dist = THREE.MathUtils.clamp(dist0 * k, 30, 900); else this.cdist = THREE.MathUtils.clamp(dist0 * k, 2.5, 14); } return; }
      if (this.mode === 'fly') { this.yaw -= dx * 0.005; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.08, 1.35); }
      else { this.cyaw -= dx * 0.006; this.cpitch = THREE.MathUtils.clamp(this.cpitch + dy * 0.004, -0.3, 1.2); }
    });
    const up = e => { if (tap && e.type === 'pointerup' && performance.now() - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 9) this.explore.tap(e.clientX, e.clientY); tap = null; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
    L(el, 'pointerup', up); L(el, 'pointercancel', up);
    L(el, 'wheel', e => { e.preventDefault(); const k = Math.exp(e.deltaY * 0.001); if (this.mode === 'fly') this.dist = THREE.MathUtils.clamp(this.dist * k, 30, 900); else this.cdist = THREE.MathUtils.clamp(this.cdist * k, 2.5, 14); }, { passive: false });
    // joystick
    const joy = this.$('scJoy'), knob = this.$('scKnob'); let jid = null, jc = null;
    L(joy, 'pointerdown', e => { e.stopPropagation(); jid = e.pointerId; joy.setPointerCapture(jid); const r = joy.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width / 2 }; });
    L(joy, 'pointermove', e => { if (e.pointerId !== jid) return; let dx = e.clientX - jc.x, dy = e.clientY - jc.y; const d = Math.hypot(dx, dy); if (d > jc.R) { dx *= jc.R / d; dy *= jc.R / d; } this.joy.x = dx / jc.R; this.joy.y = dy / jc.R; knob.style.transform = `translate(${dx}px,${dy}px)`; });
    const jup = e => { if (e.pointerId !== jid) return; jid = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; };
    L(joy, 'pointerup', jup); L(joy, 'pointercancel', jup);
  }
  tourGo(i) {
    const P = this.W.pois.filter(q => !q.game); if (!P.length) return;
    this.tour = (i + P.length) % P.length; const q = P[this.tour];
    if (this.mode !== 'fly') this.setMode('fly');
    this.auto = false;
    this.flyC = { a: this.W.center.clone(), b: new THREE.Vector3(q.x, this.W.heightAt(q.x, q.z, 200) + 3, q.z), d0: this.dist, d1: 75, t: 0 };
    this.$('scCardT').textContent = q.title; this.$('scCardP').textContent = q.text; this.$('scCardR').textContent = q.ref || '';
    this.cardSmall(false); this.$('scTalk').hidden = true; this.explore.more(q); this.$('scNav').hidden = false; this.$('scCount').textContent = `${this.tour + 1} of ${P.length}`;
    this.$('scListen').hidden = !this.opt.speak; this.$('scCard').hidden = false; this.near = null;
    if (this.opt.speak && this.opt.narrate && this.opt.narrate()) this.opt.speak(q.title + '. ' + q.text);
  }
  musicLabel() { const on = this.opt.musicOn && this.opt.musicOn(); const b = this.$('scMusic'); b.innerHTML = on ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M3 3l18 18"/></svg>'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  voiceFor(n) { return npcVoice(n); }
  tourEnd() { this.tour = null; this.flyC = null; this.$('scNav').hidden = true; this.$('scCard').hidden = true; this.$('scTalk').hidden = false; if (this.opt.stopSpeak) this.opt.stopSpeak(); }
  fitCard(dt) { // on upright phones, slide the picture and the walking control above the card so neither is covered
    const [w, h] = this.size || [0, 0], card = this.$('scCard'), on = w && w < 760 && h > w && this.mode === 'walk' && !card.hidden, ch = on ? card.offsetHeight : 0;
    this.lift = (this.lift || 0) + (ch / 2 - (this.lift || 0)) * Math.min(1, dt * 6);
    if (this.lift > 0.5) this.camera.setViewOffset(w, h, 0, this.lift, w, h); else if (this.camera.view) { this.camera.clearViewOffset(); this.lift = 0; }
    if (ch !== this.cardH) { this.cardH = ch; this.$('scJoy').style.bottom = ch ? ch + 24 + 'px' : ''; }
  }
  stand(x, z, tx, tz, y = 200) { // put the walker somewhere, looking at something
    this.setMode('walk'); this.player.position.set(x, this.W.heightAt(x, z, y), z); this.vy = 0; this.pyaw = Math.atan2(tx - x, tz - z); this.player.rotation.y = this.pyaw; this.cyaw = this.pyaw + Math.PI + 0.25; this.cpitch = 0.2; if (this.colt) this.colt.rotation.y = this.pyaw;
  }
  playScene(id) {
    this.evidence.close();
    const d = sceneById(id); const K = d && stageOf(this.W, d); if (!d || this.film) return; if (!K) { if (this.opt.goStop) this.opt.goStop(d.site, id); return; }
    if (this.tour != null) this.tourEnd(); if (this.opt.stopSpeak) this.opt.stopSpeak(); this.keys = {}; this.joy.x = this.joy.y = 0; this.$('scCard').hidden = true; this.near = null; if (this.camera.view) this.camera.clearViewOffset(); this.lift = 0;
    this.film = new Film(this, d, () => { this.film = null; const at = ([x, z]) => [x + K.ox, z + K.oz]; this.stand(...at(d.stand), ...at(d.look)); });
  }
  playIntro() { // the short film that opens a town (intro.js)
    const o = this.opt.intro; if (!o || this.film) return; this.evidence.close(); if (this.tour != null) this.tourEnd(); if (this.opt.stopSpeak) this.opt.stopSpeak(); this.keys = {}; this.joy.x = this.joy.y = 0; this.$('scCard').hidden = true; this.near = null; if (this.camera.view) this.camera.clearViewOffset(); this.lift = 0;
    const m = this.mode; this.film = new Intro(this, o.key, o, () => { this.film = null; this.showPlayer(); if (m === 'walk') this.camera.position.set(this.player.position.x + Math.sin(this.cyaw) * this.cdist, this.player.position.y + 3, this.player.position.z + Math.cos(this.cyaw) * this.cdist); });
  }
  goToJesus() { // walk mode, standing a few steps in front of him
    const j = this.W.jesus; if (!j) return; const [x, z] = j.from, q = j.npc.mesh.position;
    this.setMode('walk'); this.player.position.set(x, this.W.heightAt(x, z, j.y ?? 200), z); this.vy = 0;
    this.pyaw = Math.atan2(q.x - x, q.z - z); this.player.rotation.y = this.pyaw; const [turn, tilt] = j.view || [0.3, 0.2]; this.cyaw = this.pyaw + Math.PI + turn; this.cpitch = tilt; this.near = null; if (this.colt) this.colt.rotation.y = this.pyaw;
  }
  talk() {
    const n = this.near; if (!n) return;
    const card = this.$('scCard');
    this.explore.more(n.title ? n : null);
    if (n.title) { if (this.opt.speak) this.opt.speak(n.title + '. ' + n.text); return; }
    if (n.him) this.note('heard', this.opt.site); else this.note('met', this.opt.site + '|' + n.name);
    const lines = n.lines || ['Shalom!']; const line = lines[(n.said = (n.said ?? -1) + 1) % lines.length];
    this.$('scCardT').textContent = n.name;
    this.$('scCardP').textContent = '“' + line + '”';
    this.$('scCardR').textContent = n.refs ? n.refs[n.said % lines.length] + ' (CSB). ' + (n.note || '') : n.notes ? n.notes[n.said % lines.length] : n.note || '';
    this.$('scTalk').textContent = n.refs ? (lines.length > 1 ? 'Hear more' : 'Hear again') : lines.length > 1 ? 'Ask more' : 'Talk again'; card.scrollTop = 0;
    card.hidden = false; n.talking = n.refs ? Math.max(4, line.length / 13) : 4; if (!n.him) n.mesh.lookAt(this.player.position.x, n.mesh.position.y, this.player.position.z);
    const said = this.opt.speak && this.opt.speak(line, this.voiceFor(n)), at = n.said;
    // a long prayer carries on by itself while you stay near
    if (n.flow && said && said.then) said.then(ok => { if (ok && n.said === at && at < lines.length - 1) setTimeout(() => { if (!this.disposed && this.near === n && n.said === at && this.mode === 'walk') this.talk(); }, 900); });
  }
  updateNear() {
    const p = this.player.position; let best = null, bd = this.mode === 'walk' ? 4 : 0;
    if (this.tour !== null && this.tour !== undefined) { this.$('scJesus').hidden = true; return; }
    if (this.mode !== 'walk') { this.$('scCard').hidden = true; this.near = null; this.$('scJesus').hidden = !this.W.jesus; return; }
    for (const n of this.W.npcs) { if (!n.name) continue; const d = Math.hypot(n.mesh.position.x - p.x, n.mesh.position.z - p.z); if (d < bd) { bd = d; best = n; } }
    const him = this.W.jesus, hd = him ? Math.hypot(him.npc.mesh.position.x - p.x, him.npc.mesh.position.z - p.z) : 99;
    if (him) { this.$('scJesus').hidden = hd < 12; if (hd < 6.5 && !(best && bd < 2.2 && bd < hd)) best = him.npc; }
    let poi = null, pd = 9;
    for (const q of this.W.pois) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < (q.game ? Math.min(pd, 3.4) : pd)) { pd = d; poi = q; } }
    const card = this.$('scCard'), was = this.near; if (this.small && (best || poi) && (best || poi) !== was) this.cardSmall(false); // something new opens in full
    if (best && best !== this.near) this.explore.more(null);
    if (best && best !== this.near && this.opt.warm) { const l = best.lines || ['Shalom!']; best.title ? this.opt.warm(best.title + '. ' + best.text) : this.opt.warm(l[((best.said ?? -1) + 1) % l.length], this.voiceFor(best)); } // ready before you tap
    if (best && best.him && best !== this.near) { const first = !best.heard; best.heard = true; this.near = best; if (first) { this.talk(); return; } this.$('scCardT').textContent = best.name; this.$('scCardP').textContent = 'Stay and listen.'; this.$('scCardR').textContent = best.note; this.$('scTalk').hidden = false; this.$('scTalk').textContent = 'Listen'; card.hidden = false; }
    else if (best && best !== this.near) {
      this.near = best; this.$('scCardT').textContent = best.name; this.$('scCardP').textContent = 'Say hello?'; this.$('scCardR').textContent = ''; this.$('scTalk').hidden = false; this.$('scTalk').textContent = 'Talk'; card.hidden = false;
    } else if (!best && poi) {
      if (this.near !== poi) { this.near = poi; if (!poi.game) this.note('place', this.opt.site + '|' + poi.title); poi.said = undefined; this.explore.more(poi); card.scrollTop = 0; this.$('scCardT').textContent = poi.title; this.$('scCardP').textContent = poi.text; this.$('scCardR').textContent = poi.ref || ''; this.$('scTalk').hidden = !this.opt.speak; this.$('scTalk').textContent = 'Listen'; card.hidden = false; }
    } else if (!best && !poi && this.near) { this.near = null; card.hidden = true; }
  }
  setQuality(ratio, ao) { this.q = [ratio, ao]; if (this.post) this.post.setQuality(ratio, ao); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.size = [w, h]; if (this.post) this.post.setSize(w, h); }
  render(r) {
    const W = this.W;
    if (!this.envDone) {
      this.envDone = true;
      try { W.scene.environment = this.env = envFromSky(r, W.skyMesh, W.groundTint); } catch (e) { console.warn(e); }
      makePost(r, W.scene, this.camera).then(p => { if (this.disposed) { p && p.dispose(); return; } this.post = p; if (p && this.size) p.setSize(...this.size); if (p && this.q) p.setQuality(...this.q); }).catch(e => console.warn('post', e));
    }
    const tm = r.toneMapping, te = r.toneMappingExposure;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = W.exposure;
    r.shadowMap.autoUpdate = false; this.frames = (this.frames || 0) + 1; // shadows are redrawn every second frame; nobody can tell
    if (this.frames < 4 || this.frames % 2 === 0) r.shadowMap.needsUpdate = true;
    if (this.post) this.post.comp.render(); else r.render(W.scene, this.camera);
    r.toneMapping = tm; r.toneMappingExposure = te;
  }
  update(dt) {
    const W = this.W; this.t += dt;
    for (const f of W.anim) f(this.t, this.camera);
    if (this.film) { this.film.update(dt); if (W.skyMesh) { W.skyMesh.position.copy(this.camera.position); W.skyMesh.material.uniforms.time.value = this.t; } const eye = this.camera.position; for (const s of W.small) s.mesh.visible = s.c.distanceToSquared(eye) < s.d; this.updateNPCs(dt); this.explore.update(); return; }
    // player
    if (this.mode === 'walk') {
      let fx = 0, fz = 0; const k = this.keys;
      if (k.KeyW || k.ArrowUp) fz -= 1; if (k.KeyS || k.ArrowDown) fz += 1; if (k.KeyA || k.ArrowLeft) fx -= 1; if (k.KeyD || k.ArrowRight) fx += 1;
      fx += this.joy.x; fz += this.joy.y;
      const mag = Math.min(1, Math.hypot(fx, fz));
      const p = this.player.position;
      if (mag > 0.05) {
        const a = Math.atan2(fx, fz) + this.cyaw;
        const spd = (k.ShiftLeft || k.ShiftRight || mag > 0.95 && this.joy.x ** 2 + this.joy.y ** 2 > 0.9 ? [4.6, 8, 13] : [2.2, 5.5, 9])[this.pace] * mag, wide = this.pace === 2 ? 0.6 : 0.35;
        // several small steps, so going fast never carries you through a wall
        for (let n = Math.ceil(spd * dt / 0.2), i = 0, d = spd * dt / n; i < n; i++) {
          const np = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d };
          W.collide(np, wide, p.y);
          const nh = W.heightAt(np.x, np.z, p.y);
          if (nh - p.y < 1.0) { p.x = np.x; p.z = np.z; if (nh > p.y) p.y = nh; }
        }
        const lim = W.size / 2 - 5; p.x = THREE.MathUtils.clamp(p.x, -lim, lim); p.z = THREE.MathUtils.clamp(p.z, -lim, lim);
        this.pyaw = a; this.player.rotation.y = THREE.MathUtils.lerp(this.player.rotation.y, a, 1);
        this.going = spd; this.stride = (this.stride || 0) + dt * (this.pace === 2 ? 4 + spd * 0.75 : Math.min(spd * 2.6, 9 + spd * 0.6)); this.animFig(this.player, this.stride, 'walk');
      } else { this.going = 0; this.animFig(this.player, 0, 'stand'); }
      const gh = W.heightAt(p.x, p.z, p.y);
      p.y = gh > p.y ? gh : Math.max(gh, p.y - 9 * dt);
      if (W.waterLevel !== null && p.y < W.waterLevel - 0.6) p.y = W.waterLevel - 0.6;
      if (this.pace === 2) { // the colt turns and leans with the ground; the rider sits on its back
        const c = this.colt, want = this.pyaw; let da = ((want - c.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (this.going) c.rotation.y += da * Math.min(1, dt * 9);
        const s = Math.sin(c.rotation.y), co = Math.cos(c.rotation.y), lift = W.heightAt(p.x - s * 0.45, p.z - co * 0.45, p.y) - W.heightAt(p.x + s * 0.45, p.z + co * 0.45, p.y), tilt = Math.max(-0.4, Math.min(0.4, Math.atan2(lift, 0.9)));
        c.rotation.order = 'YXZ'; c.position.copy(p); c.rotation.x += (tilt - c.rotation.x) * Math.min(1, dt * 8); this.ride += dt;
        moveAnimal(c.userData, this.going ? this.stride : this.ride, this.going, false);
        const R = this.rider; R.rotation.copy(c.rotation); R.rotation.x *= 0.4; R.position.set(p.x - s * 0.06, p.y + 0.3 + (c.userData.bob || 0) * 1.15, p.z - co * 0.06); this.animFig(R, this.ride, 'ride');
      }
      // camera; inside a small room it comes in close
      const room = (W.rooms || []).find(q => Math.abs(p.x - q.x) < q.hw && Math.abs(p.z - q.z) < q.hd && Math.abs(p.y - q.y) < 2); if (room && !this.going) this.animFig(this.player, this.t, 'stand');
      const D = room ? Math.min(this.cdist, room.dist) : this.cdist;
      const tgt = new THREE.Vector3(p.x, p.y + 1.6, p.z);
      const cp = new THREE.Vector3(p.x + Math.sin(this.cyaw) * Math.cos(this.cpitch) * D, p.y + 1.6 + Math.sin(this.cpitch) * D * (room ? 0.3 : 1), p.z + Math.cos(this.cyaw) * Math.cos(this.cpitch) * D);
      const gmin = W.heightAt(cp.x, cp.z, cp.y) + 0.4; if (cp.y < gmin) cp.y = gmin;
      this.camera.position.lerp(cp, 1 - Math.exp(-dt * 12)); this.camera.lookAt(tgt);
      if (W.sun) { W.sun.position.copy(p).add(W.sunOffset); W.sun.target.position.copy(p); }
    } else {
      if (this.auto) this.yaw += dt * 0.06;
      if (this.flyC) { const f = this.flyC; f.t = Math.min(1, f.t + dt / 1.6); const e = f.t < 0.5 ? 2 * f.t * f.t : 1 - (-2 * f.t + 2) ** 2 / 2; W.center.lerpVectors(f.a, f.b, e); this.dist = f.d0 + (f.d1 - f.d0) * e; this.pitch += (0.6 - this.pitch) * Math.min(1, dt * 2); this.yaw += dt * 0.08; if (f.t >= 1) this.flyC = null; }
      else if (this.tour != null) this.yaw += dt * 0.05;
      const c = W.center;
      this.camera.position.set(c.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist, c.y + Math.sin(this.pitch) * this.dist, c.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist);
      const gmin = W.heightAt(this.camera.position.x, this.camera.position.z) + 3; if (this.camera.position.y < gmin) this.camera.position.y = gmin;
      this.camera.lookAt(c);
      if (W.sun) { W.sun.position.copy(c).add(W.sunOffset); W.sun.target.position.copy(c); const sc = W.sun.shadow.camera; const e = Math.min(260, this.dist * 0.6); if (sc.right !== e) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.updateProjectionMatrix(); } }
    }
    if (this.mode === 'walk' && W.sun) { const sc = W.sun.shadow.camera; if (sc.right !== 70) { sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.updateProjectionMatrix(); } }
    if (W.skyMesh) { W.skyMesh.position.copy(this.camera.position); W.skyMesh.material.uniforms.time.value = this.t; }
    const eye = this.camera.position; for (const s of W.small) s.mesh.visible = s.c.distanceToSquared(eye) < s.d;
    this.updateNPCs(dt);
    this.updateNear(); this.fitCard(dt); this.camera.updateMatrixWorld(); this.explore.update(); if (this.hunt) this.hunt.update(dt);
  }
  animFig(m, ph, act) {
    const u = m.userData; if (!u) return;
    if (u.animal) { moveAnimal(u, ph, act === 'walk' ? 1 : 0, act === 'feed'); return; }
    movePerson(u, ph, act); if (u.hero) poseHero(u, ph, act);
  }
  updateNPCs(dt) {
    const W = this.W, cam = this.camera.position;
    for (const n of W.npcs) {
      const m = n.mesh; const d2 = m.position.distanceToSquared(cam), far = d2 > 250 * 250;
      if (m.userData.lod) m.userData.lod(d2 < (m.userData.near && m.userData.near.visible ? 44 * 44 : 36 * 36)); // detailed body only when close
      if (n.film) continue; // moved by the scene that is playing
      if (!this.film || this.film.free) m.visible = d2 < 240 * 240; // too small to see beyond this
      n.phase += dt;
      if (n.talking > 0) { n.talking -= dt; if (n.talking <= 0 && n.act && n.face !== undefined) m.rotation.set(0, n.face, 0); this.animFig(m, n.him ? n.phase * 1.4 : n.phase * 3, 'talk'); continue; } // praying and sleeping people keep their pose (people.js)
      const b = n.behavior;
      let moving = false;
      if (b === 'walk' || b === 'wander' || b === 'graze') {
        if (!n.target || n.wait > 0) {
          n.wait -= dt;
          if (n.wait <= 0 || !n.target) {
            if (b === 'walk' && n.path) { n.pi = ((n.pi ?? 0) + 1) % n.path.length; n.target = { x: n.path[n.pi][0], z: n.path[n.pi][1] }; n.wait = 0; }
            else { const r = n.radius || 10; n.target = { x: n.home.x + (W.r() - 0.5) * 2 * r, z: n.home.z + (W.r() - 0.5) * 2 * r }; n.wait = 0; }
          }
        }
        if (n.target && n.wait <= 0) {
          const dx = n.target.x - m.position.x, dz = n.target.z - m.position.z, d = Math.hypot(dx, dz);
          const spd = b === 'graze' ? 0.45 : n.speed;
          if (d < 0.5) { n.target = null; n.wait = b === 'walk' ? 0.5 : 1 + W.r() * (b === 'graze' ? 6 : 4); }
          else {
            const np = { x: m.position.x + dx / d * spd * dt, z: m.position.z + dz / d * spd * dt };
            W.collide(np, 0.3, m.position.y);
            const moved = Math.hypot(np.x - m.position.x, np.z - m.position.z);
            if (moved < spd * dt * 0.2) { n.stuck = (n.stuck || 0) + dt; if (n.stuck > 1.2) { n.target = null; n.wait = 0.5; n.stuck = 0; } }
            m.position.x = np.x; m.position.z = np.z;
            const y = W.heightAt(m.position.x, m.position.z, m.position.y); m.position.y = y;
            const want = Math.atan2(dx, dz); let da = ((want - m.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; m.rotation.y += da * Math.min(1, dt * 6);
            moving = true;
          }
        }
        if (!far) this.animFig(m, n.phase * (n.speed || 1) * 3, moving ? 'walk' : b === 'graze' ? 'feed' : 'stand');
      } else if (!far) this.animFig(m, n.phase * 2, n.act ? n.act : b === 'work' ? 'work' : b === 'talk' || b === 'teach' ? 'talk' : b === 'sit' ? 'sit' : b === 'dance' ? 'dance' : 'stand');
      if (b === 'sit') m.position.y = W.heightAt(m.position.x, m.position.z, m.position.y + 0.5 - (n.seat || 0)) - 0.42 + (n.seat || 0);
    }
  }
  dispose() {
    if (this.stands) this.stands.dispose(); this.evidence.close(); if (this.film) this.film.close(true); this.disposed = true; if (this.post) this.post.dispose(); if (this.env) this.env.dispose();
    for (const [t, ev, fn, o] of this.on) t.removeEventListener(ev, fn, o);
    this.W.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const m of this.W.matCache.values()) m.dispose(); if (this.W.heroCloth) this.W.heroCloth.dispose();
    this.host.innerHTML = '';
  }
}
