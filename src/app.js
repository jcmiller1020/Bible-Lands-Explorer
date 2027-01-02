// These three set window.BLE and window.BLE_ART, so they must come first, in this order.
import './content.js';
import './art.js';
import './sources.js';
import './place-sources.js';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { journey, setCounts } from './journey.js';
import { Wardrobe } from './wardrobe.js';
import { Writing } from './writing.js';
import { Recite } from './recite.js';
import { VERSES } from './verses.js';
import { createTown, STYLE_NAMES, placeName } from './scene.js';
import { LEVELS, makeQuality } from './quality.js';
import { addDetail } from './detail.js';
import { hasIntro } from './intro.js';
import { newContext, wake, ready, loud } from './sound.js';
import { Music, PERIOD_MUSIC, SCENE_MUSIC } from './audio.js';

const B = window.BLE;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bg = ref => 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(ref) + '&version=ESV';
const isPhone = () => innerWidth < 760;

const TEASE = {
  patriarchs: 'Ur, Harran and the tents of Abraham, Isaac and Jacob',
  exodus: 'Egypt, the sea, Sinai and the walls of Jericho',
  monarchy: 'Deborah, Samuel, Saul, David and Solomon',
  kingdoms: 'Samaria, Elijah, Hezekiah, Babylon and the return',
  jesus: 'Bethlehem, Galilee, the lake and the Temple',
  church: 'Pentecost, Paul\'s journeys and the seven churches',
};
const ROUTES = {
  patriarchs: [["Abraham's journey", ['ur', 'harran', 'shechem', 'bethel', 'memphis', 'hebron', 'beersheba']]],
  exodus: [['The Exodus (one proposed route)', ['goshen', 'pithom', 'redsea', 'sinai', 'kadesh', 'nebo', 'jericho']]],
  church: [["Paul's first journey", ['antioch', 'paphos', 'pisantioch', 'lystra', 'antioch']], ["Paul's second and third journeys (simplified)", ['antioch', 'tarsus', 'lystra', 'philippi', 'thessalonica', 'athens', 'corinth', 'ephesus', 'caesarea', 'jerusalem']], ['Voyage to Rome', ['caesarea', 'malta', 'rome']]],
};
const COAST = new Set(['caesarea', 'joppa', 'tyre', 'zarephath', 'paphos', 'malta', 'ephesus', 'thessalonica', 'alexandria', 'patmos', 'eziongeber']);
const CONF = { sure: 'Location certain', likely: 'Location likely', debated: 'Location debated' };

// ---------- renderer ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ---------- map ----------
const map = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(50, 1, 0.1, 20000), terr: {}, view: 'world', exag: 1 };
map.scene.background = new THREE.Color('#cfe0ea');
map.scene.fog = new THREE.Fog('#cfe0ea', 1000, 4000);
map.scene.add(new THREE.AmbientLight('#ffffff', 3));
const controls = new MapControls(map.camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.32; controls.zoomToCursor = true; controls.screenSpacePanning = false;
const BASE_EXAG = { holy: 3, world: 18 };

const progress = (f, msg) => { const el = $('loadbar'); if (el) { el.style.width = Math.round(f * 100) + '%'; $('loadmsg').textContent = msg; } };

async function fetchBytes(url, onp) {
  const r = await fetch(url); const total = +r.headers.get('content-length') || 0;
  if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp && onp(got / total); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

async function loadTerrain(key, meta, weight, base) {
  const m = meta[key];
  const hb = await fetchBytes(`data/${key}_h.png`, f => progress(base + weight * 0.4 * f, 'Loading elevation'));
  // heights are packed in a PNG: meters + 32768, high byte in red, low byte in green
  const bmp = await createImageBitmap(new Blob([hb], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
  const px = cx.getImageData(0, 0, bmp.width, bmp.height).data;
  const h = new Int16Array(bmp.width * bmp.height);
  for (let i = 0; i < h.length; i++) h[i] = px[i * 4] * 256 + px[i * 4 + 1] - 32768;
  const tb = await fetchBytes(`data/${key}_tex.jpg`, f => progress(base + weight * (0.4 + 0.6 * f), 'Loading terrain'));
  const url = URL.createObjectURL(new Blob([tb], { type: 'image/jpeg' }));
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const wkm = (m.lon1 - m.lon0) * m.kmx, hkm = (m.lat1 - m.lat0) * m.kmy;
  const geo = new THREE.PlaneGeometry(wkm, hkm, m.w - 1, m.h - 1); geo.rotateX(-Math.PI / 2);
  // uv: PlaneGeometry puts v=1 at the north edge; the image's top row (north) maps there.
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
  const t = { key, m, h, mesh, geo, wkm, hkm, lonc: (m.lon0 + m.lon1) / 2, latc: (m.lat0 + m.lat1) / 2 };
  let hmin = 0; for (let i = 0; i < h.length; i++) if (h[i] < hmin) hmin = h[i];
  hmin = Math.max(hmin, key === 'world' ? -5 : -430);
  // skirt: side walls down to a base, so the block reads as a model
  const W = m.w, Hh = m.h, edge = [];
  for (let i = 0; i < W; i++) edge.push(i); for (let j = 1; j < Hh; j++) edge.push(j * W + W - 1);
  for (let i = W - 2; i >= 0; i--) edge.push((Hh - 1) * W + i); for (let j = Hh - 2; j >= 1; j--) edge.push(j * W);
  edge.push(0);
  const skPos = new Float32Array(edge.length * 2 * 3), skIdx = [];
  for (let e = 0; e < edge.length - 1; e++) { const a = e * 2; skIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const skGeo = new THREE.BufferGeometry(); skGeo.setAttribute('position', new THREE.BufferAttribute(skPos, 3)); skGeo.setIndex(skIdx);
  const sk = new THREE.Mesh(skGeo, new THREE.MeshBasicMaterial({ color: '#5e574a', side: THREE.DoubleSide })); mesh.add(sk);
  t.apply = ex => {
    const p = geo.attributes.position; const k = ex / 1000;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(h[i], key === 'world' ? -5 : -430) * k);
    p.needsUpdate = true; geo.computeBoundingSphere(); t.ex = ex;
    const base = hmin * k - (key === 'world' ? 12 : 1.2);
    edge.forEach((vi, e) => { skPos.set([p.getX(vi), p.getY(vi), p.getZ(vi)], e * 6); skPos.set([p.getX(vi), base, p.getZ(vi)], e * 6 + 3); });
    skGeo.attributes.position.needsUpdate = true; skGeo.computeBoundingSphere();
  };
  t.apply(BASE_EXAG[key]);
  t.detail = addDetail(t, key === 'world' ? -5 : -430, matchMedia('(pointer: coarse)').matches ? 8 : 14, tex.anisotropy); // fewer sharp squares at once on phones
  return t;
}
function xz(t, lat, lon) { return [(lon - t.lonc) * t.m.kmx, -(lat - t.latc) * t.m.kmy]; }
function inside(t, lat, lon) { return lat >= t.m.lat0 && lat <= t.m.lat1 && lon >= t.m.lon0 && lon <= t.m.lon1; }
function heightAt(t, x, z) {
  const m = t.m, gx = (x / t.wkm + 0.5) * (m.w - 1), gz = (z / t.hkm + 0.5) * (m.h - 1);
  const x0 = Math.max(0, Math.min(m.w - 2, Math.floor(gx))), z0 = Math.max(0, Math.min(m.h - 2, Math.floor(gz)));
  const fx = Math.min(1, Math.max(0, gx - x0)), fz = Math.min(1, Math.max(0, gz - z0));
  const H = (i, j) => Math.max(t.h[j * m.w + i], t.key === 'world' ? -5 : -430);
  const a = H(x0, z0), b = H(x0 + 1, z0), c = H(x0, z0 + 1), d = H(x0 + 1, z0 + 1);
  return ((a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz) * t.ex / 1000;
}

// ---------- state ----------
const S = { period: null, stop: null, tab: 'place', view: 'world', sheet: 'mid', mode: 'map', chats: {} };
const P = () => S.period;
const stopsIn = (p, view) => p.stops.filter(s => view === 'world' ? true : inside(map.terr.holy, B.sites[s.site].lat, B.sites[s.site].lon));

// ---------- labels ----------
const labelsEl = $('labels');
let markers = [];
function buildMarkers() {
  labelsEl.innerHTML = ''; markers = [];
  const t = map.terr[S.view], p = P(); if (!p) return;
  const regions = (p.regions[S.view] || []);
  for (const [name, lat, lon, sea] of regions) {
    if (!inside(t, lat, lon)) continue;
    const el = document.createElement('div'); el.className = 'rg' + (sea ? ' sea' : ''); el.textContent = name; labelsEl.appendChild(el);
    markers.push({ el, lat, lon, region: true, pri: 0 });
  }
  const list = stopsIn(p, S.view);
  list.forEach(st => {
    const si = B.sites[st.site];
    const el = document.createElement('button'); el.className = 'mk' + (st.featured ? ' feat' : ''); el.innerHTML = `<i></i><span>${esc(si.name)}</span>`;
    el.addEventListener('click', e => { e.stopPropagation(); selectStop(st); });
    labelsEl.appendChild(el);
    markers.push({ el, lat: si.lat, lon: si.lon, stop: st, pri: st.featured ? 3 : (st.view === 'world' ? 2 : 1) });
  });
  const see = document.createElement('button'); see.className = 'see3d'; see.hidden = true; see.addEventListener('click', e => { e.stopPropagation(); if (S.stop) openScene(S.stop); });
  labelsEl.appendChild(see); map.seeBtn = see;
  buildRoutes();
  placeMarkers(true);
}
let routeGroup = null;
function buildRoutes() {
  if (routeGroup) { map.scene.remove(routeGroup); routeGroup.traverse(o => o.geometry && o.geometry.dispose()); }
  routeGroup = new THREE.Group(); map.scene.add(routeGroup);
  const t = map.terr[S.view]; const rs = ROUTES[P().id] || [];
  const cols = ['#b5462f', '#2f5f8a', '#5a3d6e'];
  rs.forEach(([name, ids], ri) => {
    const pts = [];
    for (let i = 0; i < ids.length - 1; i++) {
      const a = B.sites[ids[i]], b = B.sites[ids[i + 1]];
      if (!inside(t, a.lat, a.lon) && !inside(t, b.lat, b.lon)) continue;
      for (let k = 0; k <= 24; k++) {
        const f = k / 24, lat = a.lat + (b.lat - a.lat) * f, lon = a.lon + (b.lon - a.lon) * f;
        const [x, z] = xz(t, lat, lon); const y = Math.max(0, heightAt(t, x, z)) + (S.view === 'world' ? 6 : 0.5) + Math.sin(f * Math.PI) * (S.view === 'world' ? 20 : 1.2);
        pts.push(new THREE.Vector3(x, y, z));
      }
    }
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, pts.length * 2, S.view === 'world' ? 3.2 : 0.22, 5, false);
    routeGroup.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[ri % 3], transparent: true, opacity: 0.85 })));
  });
  const leg = $('legend');
  leg.innerHTML = rs.map(([n], i) => `<span><i style="background:${cols[i % 3]}"></i>${esc(n)}</span>`).join('');
  leg.hidden = !rs.length;
}
const v3 = new THREE.Vector3();
function placeMarkers() {
  const t = map.terr[S.view]; if (!t) return;
  const W = innerWidth, H = innerHeight, occ = [];
  const camD = map.camera.position.distanceTo(controls.target);
  const order = markers.slice().sort((a, b) => (b.stop === S.stop ? 9 : b.pri) - (a.stop === S.stop ? 9 : a.pri));
  for (const mk of order) {
    const [x, z] = xz(t, mk.lat, mk.lon); v3.set(x, Math.max(0, heightAt(t, x, z)) + (mk.region ? 0 : 0.2), z);
    const d = v3.distanceTo(map.camera.position);
    v3.project(map.camera);
    const sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H;
    const vis = v3.z < 1 && sx > -80 && sx < W + 80 && sy > -40 && sy < H + 40 && d < camD * 3.2;
    if (!vis) { mk.el.style.display = 'none'; continue; }
    mk.el.style.display = '';
    mk.el.style.transform = `translate(${sx | 0}px,${sy | 0}px)`;
    const w = mk.region ? mk.el.textContent.length * 8 : mk.el.textContent.length * 7.2 + 18, h = mk.region ? 20 : 20;
    const r = mk.region ? [sx - w / 2, sy - h / 2, sx + w / 2, sy + h / 2] : [sx - 8, sy - 10, sx + w, sy + 10];
    const hit = occ.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
    mk.el.classList.toggle('hide-t', hit && mk.stop !== S.stop);
    if (mk.region) mk.el.style.opacity = hit ? 0 : '';
    if (!hit || mk.stop === S.stop) occ.push(r);
    if (mk.stop) mk.el.classList.toggle('on', mk.stop === S.stop);
    if (mk.stop && mk.stop === S.stop && map.seeBtn) { map.seeBtn.hidden = false; map.seeBtn.style.transform = `translate(${sx | 0}px,${(sy + 26) | 0}px)`; map.seeBtn.textContent = 'See it in 3D'; }
  }
  if (map.seeBtn && !S.stop) map.seeBtn.hidden = true;
}

// ---------- camera ----------
let fly = null;
function setView(view, keepTarget) {
  if (!map.terr[view]) return;
  if (map.terr[S.view]) map.scene.remove(map.terr[S.view].mesh);
  S.view = view; const t = map.terr[view];
  map.scene.add(t.mesh); t.apply(BASE_EXAG[view] * map.exag);
  const big = view === 'world';
  controls.minDistance = big ? 30 : 3; controls.maxDistance = big ? 4200 : 700;
  document.querySelectorAll('#viewsw button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  if (!keepTarget) frame(big ? [33.5, 33.0] : [31.85, 35.3], big ? 2300 : 330, 0.95, 0);
  buildMarkers();
}
function frame(latlon, dist, polar = 0.9, az = 0, anim = true) {
  const t = map.terr[S.view]; const [x, z] = xz(t, latlon[0], latlon[1]); const y = Math.max(0, heightAt(t, x, z));
  const to = new THREE.Vector3(x, y, z);
  const off = new THREE.Vector3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az)).multiplyScalar(dist);
  if (!anim) { controls.target.copy(to); map.camera.position.copy(to).add(off); controls.update(); return; }
  fly = { t: 0, dur: 1.4, a0: controls.target.clone(), p0: map.camera.position.clone(), a1: to, p1: to.clone().add(off) };
}
function stepFly(dt) {
  if (!fly) return; fly.t += dt; const k = Math.min(1, fly.t / fly.dur), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  controls.target.lerpVectors(fly.a0, fly.a1, e);
  const arc = Math.sin(k * Math.PI) * fly.a0.distanceTo(fly.a1) * 0.35;
  map.camera.position.lerpVectors(fly.p0, fly.p1, e); map.camera.position.y += arc;
  if (k >= 1) fly = null;
}

// ---------- periods & selection ----------
function setPeriod(id, opts = {}) {
  const p = B.periods.find(x => x.id === id) || B.periods[0];
  S.period = p; S.stop = null; S.tab = 'place';
  document.documentElement.style.setProperty('--pc', p.color);
  $('pername').textContent = p.name; $('perdates').textContent = p.dates;
  $('start').hidden = true; document.body.classList.remove('starting');
  music.setStyle(PERIOD_MUSIC[p.id]); if (musicWanted) music.start(PERIOD_MUSIC[p.id]).then(musicIcon);
  setView(opts.view || p.view);
  renderSide();
  try { if (location.hash !== '#' + p.id) history.replaceState(null, '', '#' + p.id); } catch (e) {}
  snap();
}
let reading = 0; // a story counts as read after a few seconds with it
function selectStop(st, fromSearch) {
  S.stop = st; const si = B.sites[st.site];
  const needWorld = !inside(map.terr.holy, si.lat, si.lon);
  if (needWorld && S.view !== 'world') setView('world', true);
  else if (!needWorld && S.view === 'world' && st.view !== 'world' && st.view !== 'both') setView('holy', true);
  const t = map.terr[S.view];
  frame([si.lat, si.lon], S.view === 'world' ? (needWorld ? 520 : 240) : 48, 0.85, S.view === 'world' ? 0 : 0.35);
  if (S.tab === 'ask') S.tab = 'place';
  renderSide(); if (isPhone() && S.sheet === 'min') setSheet('mid');
  snap(); clearTimeout(reading); const id = S.period.id + ':' + st.site; reading = setTimeout(() => { if (S.stop === st) journey.note('read', id); }, 4000);
}
function clearStop() { S.stop = null; renderSide(); snap(); }

// ---------- sidebar ----------
function tabsHTML() {
  const T = [['place', 'Place'], ['scripture', 'Scripture'], ['language', 'Language'], ['artifacts', 'Artifacts'], ['sources', 'Sources'], ['deeper', 'Go deeper'], ['ask', 'Ask']];
  return T.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${n}</button>`).join('');
}
// ---------- sources (the evidence) and go deeper (recommended reading) ----------
let RES = { categories: [], items: [] };
fetch('data/resources.json').then(r => r.ok ? r.json() : null).then(j => { if (j) { RES = j; if (S.tab === 'deeper') renderSide(); } }).catch(() => {});
function sourcesTab(p, st) {
  const SRC = B.sources; if (!SRC) return '<p class="hint">Sources are not loaded.</p>';
  if (st) return `<p class="hint">The evidence behind the 3D reconstruction of ${esc(B.sites[st.site].name)}. For reading of your own, see Go deeper.</p>` + SRC.html(st.scene, st.site, P().id);
  const own = s => SRC.places[p.id + ':' + s.site], box = (t, h) => `<details class="srcbox"><summary>${esc(t)}</summary>${h}</details>`, rest = p.stops.filter(s => !own(s)), seen = new Set();
  return `<p class="hint">Each town in this period is built from excavation reports, ancient writers and scholarly studies. Open one to see what each choice rests on.</p>` +
    [...new Set(rest.map(s => s.scene))].map(k => box((SRC.styles[k] || {}).title || STYLE_NAMES[k] || k, SRC.html(k))).join('') +
    p.stops.filter(s => own(s) && !seen.has(s.site) && seen.add(s.site)).map(s => box(own(s).title, SRC.html(s.scene, s.site, p.id))).join('');
}
function resourcesFor(p, st, scene) {
  const tags = new Set(['all']); if (p) tags.add(p.id); if (st) { tags.add(st.site); tags.add(st.scene); (st.art || []).forEach(a => tags.add(a)); } if (scene) tags.add(scene);
  return (RES.items || []).filter(it => (it.tags || []).some(t => tags.has(t)));
}
function resourceList(items) {
  if (!items.length) return '<p class="hint">Nothing on the reading list for this place yet.</p>';
  return (RES.categories || []).map(c => { const its = items.filter(i => i.category === c.id); if (!its.length) return '';
    return `<h3>${esc(c.name)}</h3><ul class="reslist">` + its.map(i => `<li>${/^https:\/\//.test(i.url || '') ? `<a href="${esc(i.url)}" target="_blank" rel="noopener"><b>${esc(i.title)}</b></a>` : `<b>${esc(i.title)}</b>`}<span class="resby">${esc(i.author)}${i.publisher ? ', ' + esc(i.publisher) : ''}${i.year ? ', ' + esc(i.year) : ''}${i.kind && i.kind !== 'book' ? ' · ' + esc(i.kind) : ''}</span>${i.about ? `<span>${esc(i.about)}</span>` : ''}</li>`).join('') + '</ul>'; }).join('');
}
function deeperHTML(p, st) {
  return `<p class="hint">Recommended reading and viewing to go further. This is a reading list, not the evidence behind the reconstruction; that is under Sources.</p>` + resourceList(resourcesFor(p, st));
}
function periodArtifacts(p) { const ids = []; for (const s of p.stops) for (const a of s.art || []) if (!ids.includes(a)) ids.push(a); return ids; }
function otherPeriods(siteId, exceptId) { return B.periods.filter(p => p.id !== exceptId && p.stops.some(s => s.site === siteId)); }
// A real photo of the artifact, with the credit its license requires. The picture loads only when the card is opened.
function artPhoto(a) {
  const p = a.photo; if (!p) return '';
  const out = (url, t) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  return `<figure class="photo"><img src="${esc(p.src)}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"><figcaption>${esc(p.shows)} Photo: ${esc(p.by)}, ${out(p.page, 'Wikimedia Commons')}, ${p.licenseUrl ? out(p.licenseUrl, p.license) : esc(p.license)}. Resized.</figcaption></figure>`;
}
function artCard(id) {
  const a = B.artifacts[id]; if (!a) return '';
  return `<details class="art"><summary>${artIcon(id)}<span><b>${esc(a.name)}</b><small>${esc(a.date)} · ${esc(a.holder.split(/[,(]/)[0])}</small></span></summary>
    ${artPhoto(a)}${window.BLE_ART && BLE_ART[id] ? `<figure class="draw">${BLE_ART[id]}<figcaption>Drawing, not to scale.${a.link && !a.photo ? ' Photos are on the museum\'s page.' : ''}</figcaption></figure>` : ''}
    <p>${esc(a.desc)}</p><p class="why">${esc(a.why)}</p>
    <dl><dt>Held at</dt><dd>${esc(a.holder)}</dd>${a.found ? `<dt>Found</dt><dd>${esc(a.found)}</dd>` : ''}</dl>
    ${(a.refs || []).map(r => `<a class="ref" href="${bg(r[0])}" target="_blank" rel="noopener">${esc(r[0])}</a> <span class="rn">${esc(r[1])}</span><br>`).join('')}
    <div class="row">${a.link ? `<a class="btn ghost" href="${esc(a.link)}" target="_blank" rel="noopener">See it on the museum's page</a>` : ''}<button class="btn ghost" data-tab="deeper">Go deeper</button></div></details>`;
}
function artIcon(id) {
  const k = /scroll|amulet|papyrus|p52|isaiah|ketef/.test(id) ? 'scroll' : /tablet|chronicle|letter|calendar|prism/.test(id) ? 'tablet' : /boat/.test(id) ? 'boat' : /ossuary|caiaphas|standard/.test(id) ? 'box' : /gate|arch/.test(id) ? 'gate' : /cyrus/.test(id) ? 'cyl' : /heel/.test(id) ? 'bone' : 'stele';
  const P = { scroll: '<rect x="8" y="6" width="16" height="20" rx="2"/><path d="M8 10h16M8 22h16"/>', tablet: '<rect x="8" y="5" width="16" height="22" rx="3"/><path d="M11 10h10M11 14h8M11 18h10M11 22h6"/>', boat: '<path d="M4 18h24l-4 6H8z"/><path d="M16 18V5M16 6l7 9h-7"/>', box: '<rect x="6" y="11" width="20" height="14" rx="1"/><path d="M6 11l3-4h14l3 4M11 17l3 3 3-3 3 3"/>', gate: '<path d="M5 27V9h22v18M11 27v-8a5 5 0 0110 0v8"/>', cyl: '<ellipse cx="16" cy="9" rx="8" ry="3"/><path d="M8 9v14c0 2 16 2 16 0V9"/>', bone: '<path d="M9 8a3 3 0 104 4l6 6a3 3 0 104 4 3 3 0 10-4-4l-6-6a3 3 0 10-4-4z"/>', stele: '<path d="M8 28V10a8 6 0 0116 0v18z"/><path d="M12 14h8M12 18h8M12 22h6"/>' };
  return `<svg viewBox="0 0 32 32" class="ai" aria-hidden="true">${P[k]}</svg>`;
}
function renderSide() {
  const p = P(); if (!p) return; const st = S.stop, si = st && B.sites[st.site];
  $('tabs').innerHTML = tabsHTML();
  const tourNav = S.tour && st ? `<div class="tournav"><button data-tour="-1" aria-label="Previous stop">‹</button><span>Tour · ${p.stops.indexOf(st) + 1} of ${p.stops.length}</span><button data-tour="1" aria-label="Next stop">›</button>${canSpeak() ? `<button class="ghost" id="tournar" aria-pressed="${S.narrate}">${S.narrate ? 'Narration on' : 'Narration off'}</button>` : ''}<button class="ghost" id="tourplay">${S.play ? 'Pause' : 'Auto-play'}</button><button class="ghost" id="tourend">End</button></div>` : '';
  $('shead').innerHTML = tourNav + (st
    ? `<button class="back" id="sback" aria-label="Back to ${esc(p.name)}">‹ ${esc(p.name)}</button><h2>${esc(si.name)}</h2><p class="sub">${esc(si.modern)} <span class="conf ${si.conf}">${CONF[si.conf]}</span></p>`
    : `<h2>${esc(p.name)}</h2><p class="sub">${esc(p.dates)} · ${esc(p.age)}</p>`);
  const b = $('sbody'); let h = '';
  if (S.tab === 'place') {
    if (!st) {
      h += `<p class="lead">${esc(p.intro)}</p><div class="row"><button class="btn" id="tourgo">Take the guided tour</button></div><details class="note"><summary>About the dates</summary><p>${esc(p.chron)}</p></details>`;
      h += `<h3>Places to visit</h3><ol class="stops">` + p.stops.map((s, i) => { const x = B.sites[s.site]; return `<li><button data-stop="${i}"><b>${esc(x.name)}</b><span>${esc(s.txt.split('. ')[0].replace(/\.$/, ''))}.</span>${s.featured ? '<em>Walkable 3D town</em>' : ''}</button></li>`; }).join('') + '</ol>';
    } else {
      h += `<p class="lead">${esc(st.txt)}</p>`;
      h += `<div class="looked"><h3>What it likely looked like</h3><p>${esc(st.see)}</p><div class="row"><button class="btn" id="go3d">See it in 3D</button><button class="btn ghost" id="walk3d">Walk the streets</button></div><small>${esc(placeName(st.scene, P().id, st.site))}: a reconstruction, not a photograph.</small><div class="row"><button class="btn ghost" data-tab="sources">Why it looks this way</button><button class="btn ghost" data-tab="deeper">Go deeper</button></div></div>`;
      const langs = si.lang.slice(0, 2);
      h += `<div class="names">` + langs.map(l => `<div><span class="scr" lang="${l[0] === 'Greek' ? 'grc' : l[0] === 'Latin' ? 'la' : 'he'}">${esc(l[1] || l[2])}</span><span>${esc(l[2])}${l[3] ? ' · ' + esc(l[3]) : ''}</span></div>`).join('') + `</div>`;
      const other = otherPeriods(st.site, p.id);
      if (other.length) h += `<h3>This place in other periods</h3><div class="chips">` + other.map(o => `<button data-jump="${o.id}">${esc(o.name)}</button>`).join('') + `</div>`;
      const idx = p.stops.indexOf(st);
      h += `<div class="prevnext">${idx > 0 ? `<button data-stop="${idx - 1}">‹ ${esc(B.sites[p.stops[idx - 1].site].name)}</button>` : '<span></span>'}${idx < p.stops.length - 1 ? `<button data-stop="${idx + 1}">${esc(B.sites[p.stops[idx + 1].site].name)} ›</button>` : ''}</div>`;
    }
  } else if (S.tab === 'scripture') {
    const groups = st ? [[si.name, st.refs]] : p.stops.map(s => [B.sites[s.site].name, s.refs]);
    h += `<p class="hint">Tap a passage to read it in the ESV on Bible Gateway.</p>`;
    h += groups.map(([n, refs]) => `${st ? '' : `<h3>${esc(n)}</h3>`}<ul class="refs">` + refs.map(r => `<li><a href="${bg(r[0])}" target="_blank" rel="noopener">${esc(r[0])}</a><span>${esc(r[1])}</span></li>`).join('') + '</ul>').join('');
  } else if (S.tab === 'language') {
    if (st) h += `<h3>Names of ${esc(si.name)}</h3>` + si.lang.map(l => `<div class="word"><span class="lg">${esc(l[0])}</span>${l[1] ? `<span class="scr big">${esc(l[1])}</span>` : ''}<b>${esc(l[2])}</b>${l[3] ? `<span>${esc(l[3])}</span>` : ''}</div>`).join('');
    const ph = p.lang.phrase;
    h += `<h3>${esc(p.lang.title)} in this period</h3><p>${esc(p.lang.text)}</p>`;
    h += `<div class="word phrase"><span class="lg">${esc(ph[0])}</span><span class="scr big">${esc(ph[1])}</span><b>${esc(ph[2])}</b><span>${esc(ph[3])}</span></div>`;
    h += `<p class="hint">Hebrew and Aramaic read right to left and are shown here without vowel points.</p>`;
  } else if (S.tab === 'artifacts') {
    const ids = st ? (st.art || []) : periodArtifacts(p);
    if (st && !ids.length) h += `<p class="hint">No artifact is linked to this stop yet. Here are the finds for the whole period.</p>`;
    h += (ids.length ? ids : periodArtifacts(p)).map(artCard).join('');
    h += `<p class="hint">Links open the holding museum's own collection page where one exists.</p>`;
  } else if (S.tab === 'sources') {
    h += sourcesTab(p, st);
  } else if (S.tab === 'deeper') {
    h += deeperHTML(p, st);
  } else if (S.tab === 'ask') {
    h += askHTML();
  }
  b.innerHTML = h; b.scrollTop = 0;
  if (S.tab === 'ask') wireAsk();
}
$('side').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.tab) { S.tab = t.dataset.tab; renderSide(); if (isPhone() && S.sheet === 'min') setSheet('mid'); return; }
  if (t.dataset.stop !== undefined) { selectStop(P().stops[+t.dataset.stop]); return; }
  if (t.dataset.jump) { const site = S.stop.site; setPeriod(t.dataset.jump); const st = P().stops.find(s => s.site === site); if (st) selectStop(st); return; }
  if (t.id === 'sback') { endTour(); clearStop(); return; }
  if (t.id === 'tourgo') { startTour(); return; }
  if (t.dataset.tour) { tourStep(+t.dataset.tour); return; }
  if (t.id === 'tourend') { endTour(); renderSide(); return; }
  if (t.id === 'tournar') { S.narrate = !S.narrate; setPref('narrate', S.narrate); if (S.narrate) speakStop(S.play); else { stopSpeak(); if (S.play) schedule(); } renderSideKeep(); return; }
  if (t.id === 'tourplay') { S.play = !S.play; if (S.play) { if (S.narrate) speakStop(true); else schedule(); } else { clearTimeout(S.timer); } renderSideKeep(); return; }
  if (t.id === 'go3d') { openScene(S.stop, 'fly'); return; }
  if (t.id === 'walk3d') { openScene(S.stop, 'walk'); return; }
  if (t.id === 'sheetbtn') { setSheet(S.sheet === 'max' ? 'min' : S.sheet === 'min' ? 'mid' : 'max'); }
});

// ---------- guided tour, narration and voices ----------
let tts = null, speaking = false;
const pref = (k, d) => { try { const v = localStorage.getItem('ble-' + k); return v === null ? d : v === '1'; } catch (e) { return d; } };
const setPref = (k, v) => { try { localStorage.setItem('ble-' + k, v ? '1' : '0'); } catch (e) {} };
S.narrate = pref('narrate', true);
const music = new Music(); let musicWanted = pref('music', true);
const canSpeak = () => true;
function startTour() { S.tour = true; S.play = false; S.tab = 'place'; selectStop(P().stops[0]); if (S.narrate) speakStop(false); }
function endTour() { S.tour = false; S.play = false; clearTimeout(S.timer); stopSpeak(); }
function tourStep(d) {
  const st = P().stops; let i = st.indexOf(S.stop) + d;
  if (i >= st.length) { endTour(); clearStop(); return; }
  if (i < 0) i = 0;
  stopSpeak(); S.tab = 'place'; selectStop(st[i]);
  if (S.narrate) speakStop(S.play); else if (S.play) schedule();
}
function schedule() { clearTimeout(S.timer); S.timer = setTimeout(() => { if (S.tour && S.play) tourStep(1); }, 16000); }
function stopText(st) { const p = P(), si = B.sites[st.site]; return `Stop ${p.stops.indexOf(st) + 1}: ${si.name}. ${st.txt} ${st.see}`; }
let sayId = 0;
// recorded voices: narration and people's lines made ahead of time, played through Web Audio
const VOICE = { keys: null, ctx: null, src: null, cache: new Map() };
const voiceList = fetch('audio/index.json').then(r => r.ok ? r.json() : []).then(k => { VOICE.keys = new Set(k); }).catch(() => {});
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
function vctx() { if (!VOICE.ctx || VOICE.ctx.state === 'closed') VOICE.ctx = newContext(); wake(VOICE.ctx); return VOICE.ctx; }
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(e, () => { if (!VOICE.ctx || VOICE.ctx.state === 'closed') vctx(); }, { capture: true, passive: true });
// the last clips are kept ready; older ones are let go, so that a long visit does not fill the memory
function clipBuf(key) {
  const c = VOICE.cache, had = c.get(key); if (had) { c.delete(key); c.set(key, had); return had; } const ctx = vctx();
  const p = fetch(`audio/${key}.mp3`).then(r => { if (!r.ok) throw new Error('no clip'); return r.arrayBuffer(); }).then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)));
  c.set(key, p); p.catch(() => { if (c.get(key) === p) c.delete(key); }); while (c.size > 14) c.delete(c.keys().next().value); return p;
}
const voiceKey = (text, o) => fnv(((o && o.kv) || 'af_heart') + '|' + text);
// gets a line ready before it is needed, so that it starts at once
function warm(text, o) { const key = voiceKey(text, o); if (VOICE.ctx && VOICE.keys && VOICE.keys.has(key)) clipBuf(key).catch(() => {}); }
// true: played (or replaced by something newer), null: there is a recording but sound is blocked, false: no recording
async function playClip(key, id) {
  let ctx = vctx(); if (!ctx) return false;
  let buf; try { buf = await clipBuf(key); } catch (e) { return false; }
  if (id !== sayId) return true;
  if (!await ready(ctx)) { return id === sayId ? null : true; }
  if (id !== sayId) return true;
  const src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = 1; src.connect(g).connect(ctx.destination); VOICE.src = src;
  // if the sound is cut off halfway, do not wait for ever and do not let it play later at the wrong moment
  await new Promise(res => { let left = buf.duration + 1.5; const t = setInterval(() => { if (!document.hidden) { left -= 0.5; wake(ctx); } if (left <= 0) { try { src.stop(); } catch (e) {} end(); } }, 500), end = () => { clearInterval(t); res(); }; src.onended = end; src.start(); });
  if (VOICE.src === src) VOICE.src = null;
  return true;
}
function bestSystemVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  const sc = v => (/premium|enhanced|neural|natural/i.test(v.name) ? 10 : 0) + (/samantha|ava|allison|zoe|serena|karen|moira|susan|victoria|jenny|aria|female/i.test(v.name) ? 5 : 0) + (/en-US/i.test(v.lang) ? 1 : 0);
  return vs.sort((a, b) => sc(b) - sc(a))[0] || null;
}
async function speak(text, o = {}) {
  stopSpeak(); const id = ++sayId;
  speaking = true; loud(); music.duck(true); if (S.tour) renderSideKeep();
  try {
    if (!VOICE.keys) { await Promise.race([voiceList, new Promise(r => setTimeout(r, 2500))]); if (id !== sayId) return true; }
    const key = voiceKey(text, o);
    if (VOICE.keys && VOICE.keys.has(key)) { const r = await playClip(key, id); if (r) return true; if (r === null) return false; }
    if (id !== sayId) return true;
    if (tts) { await tts.speak(text, { voice: o.voice || 'airy', ...(o.rate ? { rate: o.rate } : {}), language: 'en' }); return true; }
    if ('speechSynthesis' in window) {
      await new Promise((res, rej) => { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = o.rate || 0.97; u.pitch = o.pitch || 1; const bv = bestSystemVoice(); if (bv && !o.pitch) u.voice = bv; u.onend = res; u.onerror = rej; speechSynthesis.speak(u); });
      return true;
    }
    return false;
  } catch (e) { if (e && e.code === 'not_granted') tts = null; return false; }
  finally { if (id === sayId) { speaking = false; music.duck(false); if (S.tour) renderSideKeep(); } }
}
async function speakStop(advance) { if (!S.stop) return; const st = S.stop, all = P().stops, nx = S.tour && all[all.indexOf(st) + 1]; if (nx) setTimeout(() => { if (S.tour && S.stop === st) warm(stopText(nx)); }, 2500); const ok = await speak(stopText(st)); if (advance && S.tour && S.play && S.stop === st) { if (ok) setTimeout(() => { if (S.tour && S.play && S.stop === st) tourStep(1); }, 1500); else schedule(); } }
function stopSpeak() { sayId++; if (VOICE.src) { try { VOICE.src.stop(); } catch (e) {} VOICE.src = null; } if (tts) { try { tts.stop(); } catch (e) {} } if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} } if (speaking) { speaking = false; music.duck(false); } }
function renderSideKeep() { const y = $('sbody').scrollTop; renderSide(); $('sbody').scrollTop = y; }
async function toggleMusic() {
  if (music.on) { music.stop(); musicWanted = false; } else { musicWanted = true; await music.start(town ? SCENE_MUSIC[town.opt.style] : PERIOD_MUSIC[P()?.id] || 'desert'); }
  setPref('music', musicWanted); musicIcon();
}
function musicIcon() { const b = $('musicbtn'); if (b) { b.classList.toggle('off', !music.on); b.setAttribute('aria-pressed', music.on ? 'true' : 'false'); b.title = music.on ? 'Music on' : 'Music off'; } }
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(e, () => { music.check(); if (musicWanted && !music.on && P()) music.start(town ? SCENE_MUSIC[town.opt.style] : PERIOD_MUSIC[P()?.id] || 'desert').then(musicIcon); }, { capture: true, passive: true });

// ---------- ask ----------
let sample = null, sampleTried = false;
function ctxKey() { return P().id + ':' + (S.stop ? S.stop.site : 'all'); }
function askHTML() {
  const chat = S.chats[ctxKey()] || [];
  const topic = S.stop ? B.sites[S.stop.site].name + ', ' + P().name : P().name;
  const sugg = S.stop ? [`What would a visitor have seen at ${B.sites[S.stop.site].name}?`, 'Why does the location matter for the story?', 'What do archaeologists debate here?'] : [`What was daily life like in this period?`, 'How do we date these events?', 'What were the main trade roads?'];
  return `<p class="hint">Ask about <b>${esc(topic)}</b>. ${sample ? 'Claude answers from history, archaeology and Scripture, and says where scholars disagree.' : 'Asking Claude isn\'t available in this view, so your question searches the places and artifacts in this guide.'}</p>
  <div class="chat" id="chat">${chat.map(m => `<div class="msg ${m.role}">${esc(m.content).replace(/\n/g, '<br>')}</div>`).join('')}</div>
  ${chat.length ? '' : `<div class="chips">${sugg.map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}
  <form id="askf" class="askf"><input id="askq" placeholder="Ask a question" autocomplete="off" aria-label="Your question"><button class="btn">Ask</button></form>`;
}
function wireAsk() {
  $('askf').addEventListener('submit', e => { e.preventDefault(); const q = $('askq').value.trim(); if (q) ask(q); });
  $('sbody').querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => ask(b.dataset.q)));
  const c = $('chat'); if (c) c.scrollTop = c.scrollHeight;
}
function contextText() {
  const p = P(); let t = `Period: ${p.name} (${p.dates}, ${p.age}). ${p.intro}`;
  if (S.stop) { const s = S.stop, si = B.sites[s.site]; t += `\nPlace: ${si.name} (${si.modern}; identification ${si.conf}). ${s.txt} What it looked like: ${s.see} Key passages: ${s.refs.map(r => r[0]).join('; ')}.`; }
  return t;
}
async function ask(q) {
  const key = ctxKey(); const chat = S.chats[key] = S.chats[key] || [];
  chat.push({ role: 'user', content: q });
  if (!sample) { chat.push({ role: 'assistant', content: localAnswer(q) }); renderSide(); return; }
  const a = { role: 'assistant', content: '…' }; chat.push(a); renderSide();
  const pre = `You are the guide inside "Wandering the Word", a 3D map of the Bible lands. Answer the viewer's question about the historical geography, archaeology, culture and languages of the place and period below, and show how it connects to Scripture. Treat Scripture as the authoritative word of God and draw on sound evangelical and mainstream scholarship. Say plainly when a date or location is debated and give the main views fairly. Cite Bible references (book chapter:verse). Keep answers under 220 words unless asked for more. Plain text only: short paragraphs, no markdown, no headings.\n\nCONTEXT\n${contextText()}\n\nQUESTION\n`;
  const msgs = chat.slice(0, -1).map((m, i) => ({ role: m.role, content: i === 0 ? pre + m.content : m.content }));
  try {
    const r = await sample(msgs, { onText: ({ text }) => { a.content = text; const last = document.querySelector('#chat .msg:last-child'); if (last) { last.textContent = text; const c = $('chat'); c.scrollTop = c.scrollHeight; } }, cache: false });
    a.content = r.text || a.content;
  } catch (e) {
    if (e && e.code === 'not_granted') { sample = null; a.content = localAnswer(q); }
    else if (e && e.code === 'rate_limited') a.content = 'Too many questions in a row. Please wait a minute and try again.';
    else a.content = 'Something went wrong asking Claude. Please try again.';
  }
  if (S.tab === 'ask' && ctxKey() === key) renderSide();
}
function localAnswer(q) {
  const res = searchAll(q).slice(0, 5);
  if (!res.length) return 'I couldn\'t find that in this guide. Try a place name, a book of the Bible or an artifact.';
  return 'From this guide:\n' + res.map(r => `• ${r.title}${r.sub ? ' (' + r.sub + ')' : ''}: ${r.snip}`).join('\n');
}

// ---------- search ----------
function searchAll(q) {
  const words = q.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !['the', 'and', 'what', 'was', 'were', 'how', 'why', 'did', 'for', 'this', 'that', 'with', 'who', 'where'].includes(w));
  if (!words.length) return [];
  const out = [];
  B.periods.forEach(p => p.stops.forEach((s, i) => {
    const si = B.sites[s.site]; const hay = (si.name + ' ' + si.modern + ' ' + s.txt + ' ' + s.see + ' ' + s.refs.map(r => r.join(' ')).join(' ') + ' ' + si.lang.map(l => l.join(' ')).join(' ')).toLowerCase();
    let sc = 0; for (const w of words) { if (si.name.toLowerCase().includes(w)) sc += 5; if (hay.includes(w)) sc += 1; }
    if (sc > 0 && p === P()) sc += 0.5;
    if (sc > 0) out.push({ sc, kind: 'place', title: si.name, sub: p.name, snip: s.txt.split('. ')[0].replace(/\.$/, '') + '.', go: () => { if (P() !== p) setPeriod(p.id); selectStop(p.stops[i]); } });
  }));
  for (const [id, a] of Object.entries(B.artifacts)) {
    const hay = (a.name + ' ' + a.desc + ' ' + a.why + ' ' + a.holder + ' ' + (a.refs || []).map(r => r.join(' ')).join(' ')).toLowerCase();
    let sc = 0; for (const w of words) { if (a.name.toLowerCase().includes(w)) sc += 5; if (hay.includes(w)) sc += 1; }
    if (sc > 0) out.push({ sc, kind: 'artifact', title: a.name, sub: a.date, snip: a.why, go: () => { const p = B.periods.find(p => p.stops.some(s => (s.art || []).includes(id))) || P(); if (P() !== p) setPeriod(p.id); const st = p.stops.find(s => (s.art || []).includes(id)); if (st) selectStop(st); S.tab = 'artifacts'; renderSide(); const d = [...document.querySelectorAll('#sbody details.art')].find(x => x.textContent.includes(a.name)); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } } });
  }
  return out.sort((a, b) => b.sc - a.sc);
}
const sq = $('sq'), sres = $('sres');
function showResults() {
  const q = sq.value.trim(); if (!q) { sres.hidden = true; return; }
  const res = searchAll(q).slice(0, 7);
  sres.innerHTML = (sample ? `<button class="askrow" data-i="ask">Ask Claude: “${esc(q)}”</button>` : '') + res.map((r, i) => `<button data-i="${i}"><b>${esc(r.title)}</b><span>${r.kind === 'place' ? esc(r.sub) : 'Artifact · ' + esc(r.sub)}</span></button>`).join('') + (!res.length && !sample ? '<p>No matches in this guide.</p>' : '');
  sres.hidden = false; sres._res = res;
}
sq.addEventListener('input', showResults);
sq.addEventListener('focus', showResults);
sq.addEventListener('keydown', e => { if (e.key === 'Escape') { sres.hidden = true; sq.blur(); } });
$('sform').addEventListener('submit', e => { e.preventDefault(); const q = sq.value.trim(); if (!q) return; if (sample) { goAsk(q); } else { const r = searchAll(q)[0]; if (r) r.go(); } sres.hidden = true; sq.blur(); });
sres.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i === 'ask') goAsk(sq.value.trim()); else sres._res[+b.dataset.i].go(); sres.hidden = true; sq.value = ''; document.body.classList.remove('searching'); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#search')) sres.hidden = true; });
function goAsk(q) { S.tab = 'ask'; if (isPhone()) setSheet('max'); else if (S.small) sideSmall(false); renderSide(); ask(q); sq.value = ''; document.body.classList.remove('searching'); }
$('sopen').addEventListener('click', () => { document.body.classList.add('searching'); sq.focus(); });

// ---------- sheet (phone) ----------
function setSheet(s) { S.sheet = s; $('side').dataset.sheet = s; sideBtn(); }
// the – button: on a phone it lowers the sheet, on a larger screen it folds the panel down to the name of the place
function sideSmall(on) { S.small = on; $('side').classList.toggle('small', on); sideBtn(); }
function sideBtn() { const small = isPhone() ? S.sheet === 'min' : !!S.small, b = $('sidemin'); if (isPhone() && S.small) { S.small = false; $('side').classList.remove('small'); } b.textContent = small ? '+' : '–'; b.setAttribute('aria-label', small ? 'Open this panel again' : 'Make this small'); b.setAttribute('aria-expanded', String(!small)); }
$('sidemin').addEventListener('click', e => { e.stopPropagation(); if (isPhone()) setSheet(S.sheet === 'min' ? 'mid' : 'min'); else sideSmall(!S.small); });
{ let y0 = null, h0 = 0; const hd = $('grab');
  hd.addEventListener('pointerdown', e => { y0 = e.clientY; h0 = $('side').getBoundingClientRect().height; hd.setPointerCapture(e.pointerId); });
  hd.addEventListener('pointerup', e => { if (y0 === null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) < 8) { setSheet(S.sheet === 'min' ? 'mid' : S.sheet === 'mid' ? 'max' : 'min'); return; } const h = h0 - dy, H = innerHeight; setSheet(h < H * 0.25 ? 'min' : h < H * 0.65 ? 'mid' : 'max'); });
}

// ---------- controls ----------
$('viewsw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setView(b.dataset.v); if (S.stop) { const si = B.sites[S.stop.site]; if (inside(map.terr[S.view], si.lat, si.lon)) frame([si.lat, si.lon], S.view === 'world' ? 240 : 48, 0.85, 0.35); } } });
$('relief').addEventListener('input', e => { map.exag = +e.target.value; map.terr[S.view].apply(BASE_EXAG[S.view] * map.exag); buildRoutes(); });
$('reset').addEventListener('click', () => { const big = S.view === 'world'; frame(big ? [33.5, 33.0] : [31.85, 35.3], big ? 2300 : 330, 0.95, 0); });
$('brand').addEventListener('click', showStart);
$('musicbtn').addEventListener('click', toggleMusic);
$('perbtn').addEventListener('click', showStart);
function showStart() {
  $('start').hidden = false; document.body.classList.add('starting');
  $('pgrid').innerHTML = B.periods.map(p => `<button data-p="${p.id}" style="--c:${p.color}"><b>${esc(p.name)}</b><span class="d">${esc(p.dates)}</span><span>${esc(TEASE[p.id])}</span></button>`).join('');
}
$('pgrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPeriod(b.dataset.p); });

// ---------- 3D scene ----------
let town = null;
function greenAt(si) {
  if (inside(map.terr.holy, si.lat, si.lon)) return Math.max(0, Math.min(1, (si.lat - 30.9) / 1.6)) * (si.lon < 35.5 ? 1 : 0.55);
  if (si.lon > 38.5 || si.lat < 31) return 0.15; if (si.lat > 36) return 0.7; return 0.5;
}
function seedOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
// places that have a scene of their own but belong together, offered in the Places menu
const NEARBY = { jerusalem: [['gethsemane', 'The garden of Gethsemane', 'The night Jesus was arrested'], ['golgotha', 'Golgotha on that Friday', 'Hear what was said at the cross'], ['bethany', 'Bethany', 'Two miles away, over the Mount of Olives']], gethsemane: [['jerusalem', 'Back to Jerusalem', 'The Temple and the city'], ['golgotha', 'Golgotha on that Friday', 'Hear what was said at the cross']], golgotha: [['jerusalem', 'Back to Jerusalem', 'The Temple and the city'], ['gethsemane', 'The garden of Gethsemane', 'The night Jesus was arrested']], bethany: [['jerusalem', 'Jerusalem', 'The Temple and the city'], ['gethsemane', 'The garden of Gethsemane', 'The night Jesus was arrested']] };
const stopFor = site => P()?.stops.find(s => s.site === site && s.scene);
const nearbyStops = st => P()?.id === 'jesus' ? (NEARBY[st.site] || []).filter(([s]) => stopFor(s)).map(([site, title, sub]) => ({ site, title, sub })) : [];
function goStop(site, play) { const st = stopFor(site); if (!st) return; stopSpeak(); selectStop(st); openScene(st, 'walk', play); if (play && town) town.playScene(play); }
function openScene(st, mode = 'fly', play) {
  const si = B.sites[st.site];
  const key = P().id + ':' + st.site, opening = hasIntro(key) ? { key, name: si.name, when: P().name + ' · ' + P().dates, refs: st.refs.slice(0, 3).map(r => r[0]).join(' · ') } : null;
  closeScene(true); stopSpeak();
  S.mode = 'scene'; document.body.classList.add('in-scene');
  const host = $('scene');
  try {
    town = createTown(st.scene, { site: st.site, name: si.name, style: st.scene, era: P().id, seed: seedOf(st.site + P().id), green: greenAt(si), coast: COAST.has(st.site), cave: st.site === 'bethlehem' && P().id === 'jesus', jesus: P().id === 'jesus' ? st.site : '', canvas, onExit: () => closeScene(), speak: canSpeak() ? (t, o) => speak(t, o) : null, warm, stopSpeak, journey, intro: opening, key, narrate: () => S.narrate, toggleMusic, wind: k => music.wind(k), musicOn: () => music.on, nearby: nearbyStops(st), canGo: site => !!stopFor(site), goStop: (site, play) => goStop(site, play), look: () => quality.pick, setLook, sourcesHTML: () => (B.sources ? B.sources.html(st.scene, st.site, P().id) : '') + '<h3>Go deeper</h3>' + resourceList(resourcesFor(P(), st)) }, host);
  } catch (err) { console.error(err); closeScene(); return; }
  journey.note('town', P().id + ':' + st.site); town.resize(innerWidth, innerHeight);
  quality.start(); applyQuality();
  music.setStyle(SCENE_MUSIC[st.scene] || 'israel');
  controls.enabled = false;
  if (mode === 'walk') town.setMode('walk');
  // the first visit opens with a short film, unless a scene was asked for or films are turned off
  if (opening && !play && !journey.has('intro', key) && pref('intro', true)) { journey.note('intro', key); town.playIntro(); }
}
function closeScene(quiet) {
  if (town) { stopSpeak(); town.dispose(); town = null; renderer.setPixelRatio(FULL); pose = ''; }
  S.mode = 'map'; document.body.classList.remove('in-scene'); controls.enabled = true;
  if (P()) music.setStyle(PERIOD_MUSIC[P().id]); musicIcon();
}

// ---------- loop ----------
function viewOffset() {
  const w = innerWidth, h = innerHeight; let ox = 0, oy = 0;
  if (!document.body.classList.contains('starting')) {
    if (isPhone()) { const sh = $('side').getBoundingClientRect().height; oy = Math.min(sh, h * 0.6) / 2; }
    else if (!S.small) ox = ($('side').getBoundingClientRect().width + 12) / 2;
  }
  map.camera.setViewOffset(w, h, ox, oy, w, h);
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); map.camera.aspect = w / h; viewOffset(); map.camera.updateProjectionMatrix(); if (town) town.resize(w, h); sideBtn(); }
addEventListener('resize', resize);
let last = performance.now();
// How sharply towns are drawn: Auto, Sharper or Smoother, chosen with the picture button in a town (see quality.js).
const FULL = Math.min(devicePixelRatio, 2);
let savedLook = 'auto'; try { const v = localStorage.getItem('ble-look'); if (['auto', 'sharp', 'smooth'].includes(v)) savedLook = v; } catch (e) {}
const quality = makeQuality(savedLook);
function applyQuality() { const [share, shade] = LEVELS[quality.level], r = Math.max(Math.min(FULL, 0.75), FULL * share); renderer.setPixelRatio(r); if (town) town.setQuality(r, shade); }
function setLook(v) { quality.choose(v); applyQuality(); try { localStorage.setItem('ble-look', v); } catch (e) {} }
// The map only needs redrawing while something moves; at rest it is drawn a few times a second.
let pose = '', movedAt = 0, drawnAt = 0;
for (const ev of ['pointerdown', 'pointerup', 'keydown', 'wheel']) addEventListener(ev, () => { movedAt = performance.now(); }, { capture: true, passive: true });
function mapAtRest(now) {
  const e = map.camera.matrixWorldInverse.elements, c = controls.target, k = [map.camera.position.x, map.camera.position.y, map.camera.position.z, c.x, c.y, c.z, e[0], innerWidth, innerHeight, S.view, map.terr[S.view].ex].join();
  if (k !== pose) { pose = k; movedAt = now; }
  if (now - movedAt > 700 && now - drawnAt < 160) return true;
  drawnAt = now; return false;
}
// ---------- my journey: goals, scrolls and the dressing room ----------
let wardrobe = null, game = null, gameW = 0;
journey.opt = {
  // the writing game and the verse game; without a place, a verse you do not know yet is chosen, from this town or this period if possible
  practice: (kind, arg) => { journey.opt.hold(); gameW = innerWidth; const done = () => { game = null; movedAt = performance.now(); journey.toast(); }; if (kind !== 'verse') return game = new Writing(kind, arg, done); const here = P() ? P().id + ':' + (S.stop ? S.stop.site : '') : '', all = Object.keys(VERSES), free = all.filter(k => !journey.has('verse', k)); game = new Recite(VERSES[arg] ? arg : free.find(k => k === here) || free.find(k => P() && k.startsWith(P().id + ':')) || free[0] || all[Math.floor(Math.random() * all.length)], done); },
  speak: () => canSpeak() ? t => speak(t) : null, stopSpeak, hold: () => { if (town) { town.keys = {}; town.joy.x = town.joy.y = 0; } stopSpeak(); },
  inJerusalem: () => !!(town && town.hunt), nearScroll: s => town && town.hunt && town.hunt.close(s),
  jerusalem: () => { const p = B.periods.find(x => x.id === 'jesus'), st = p.stops.find(s => s.site === 'jerusalem'); if (town) closeScene(true); setPeriod('jesus'); selectStop(st); openScene(st, 'walk'); },
  wardrobe: tab => { if (wardrobe) return; stopSpeak(); if (town) { town.keys = {}; } const r = renderer.getPixelRatio(); renderer.setPixelRatio(FULL); wardrobe = new Wardrobe(renderer, tab, () => { wardrobe = null; renderer.setPixelRatio(town ? r : FULL); pose = ''; movedAt = performance.now(); if (town) { town.dress(); applyQuality(); } journey.toast(); }); },
};
setCounts(Object.fromEntries(B.periods.map(p => [p.id, new Set(p.stops.map(s => s.site)).size]))); journey.check(); journey.badge(); $('jnbtn').onclick = $('jnstart').onclick = () => journey.open('wardrobe', 'profile');
function loop(now) {
  const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
  if (wardrobe) { wardrobe.render(renderer, dt); requestAnimationFrame(loop); return; }
  if (game && gameW === innerWidth) { requestAnimationFrame(loop); return; } // the picture behind a game stands still, so writing stays smooth
  gameW = innerWidth;
  if (S.mode === 'scene' && town) { if (quality.tick(gap)) applyQuality(); town.update(dt); renderer.shadowMap.enabled = true; town.render(renderer); }
  else if (map.terr[S.view]) {
    if (document.body.classList.contains('starting')) { const a = now * 0.00003; const d = 2600; controls.target.set(300, 0, 80); map.camera.position.set(300 + Math.sin(a) * d * 0.6, d * 0.55, 80 + Math.cos(a) * d * 0.6); map.camera.lookAt(controls.target); }
    else { stepFly(dt); controls.update(); }
    if (mapAtRest(now)) { requestAnimationFrame(loop); return; }
    const d = map.camera.position.distanceTo(controls.target);
    for (const k in map.terr) map.terr[k].detail(controls.target, map.camera.position, d);
    map.camera.near = Math.max(0.05, d * 0.004); map.camera.far = d * 12 + 500; viewOffset(); map.camera.updateProjectionMatrix();
    map.scene.fog.near = d * 1.4; map.scene.fog.far = d * 5 + (S.view === 'world' ? 800 : 120);
    renderer.shadowMap.enabled = false;
    renderer.render(map.scene, map.camera);
    placeMarkers();
  }
  requestAnimationFrame(loop);
}

// ---------- hot reload state ----------
function snap() { try { window.claude?.hot?.snapshot(() => ({ p: S.period?.id, s: S.stop ? P().stops.indexOf(S.stop) : -1, v: S.view, t: S.tab })); } catch (e) {} }

// ---------- boot ----------
async function boot(saved = {}) {
  resize();
  progress(0.02, 'Loading map');
  const meta = await (await fetch('data/meta.json')).json();
  map.terr.world = await loadTerrain('world', meta, 0.45, 0.05);
  map.terr.holy = await loadTerrain('holy', meta, 0.45, 0.5);
  progress(1, 'Ready');
  $('loading').hidden = true;
  S.period = B.periods[0]; setView('world');
  requestAnimationFrame(loop);
  const hashP = location.hash.slice(1);
  const pid = saved.p || (B.periods.some(p => p.id === hashP) ? hashP : null);
  if (pid) {
    setPeriod(pid, { view: saved.v });
    if (saved.s >= 0 && P().stops[saved.s]) selectStop(P().stops[saved.s]);
    if (saved.t) { S.tab = saved.t; renderSide(); }
  } else { S.period = null; showStart(); }
  setSheet(isPhone() ? 'min' : 'mid');
  // capabilities light up later
  window.claude?.use?.('sample').then(s => { sample = s || null; if (S.tab === 'ask') renderSide(); }).catch(() => {});
  window.claude?.use?.('tts').then(t => { tts = t || null; if (S.tour) renderSideKeep(); }).catch(() => {});
  musicIcon();
}
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (B.periods.some(p => p.id === id) && (!P() || P().id !== id)) setPeriod(id); });
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(d => boot(d || {})); else boot(hot?.data || {});
