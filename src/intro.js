// The short film that opens a town the first time you visit: a wide view, the people in the streets, then the places the Bible tells of.
// The words are in intros.js. The camera finds its own clear views, so every town gets one without hand-made shots.
import * as THREE from 'three';
import { INTROS } from './intros.js';

const CHARS = 14.5, TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
const words = s => new Set(String(s).toLowerCase().replace(/[’']s\b/g, '').match(/[a-z]{4,}/g) || []);
const DULL = words('here this that with from they their them were there where when what which would could about after before people town city near stood house houses lived came come went into over upon some many most also made make told long years jesus lord bible story water hill stone road great small');
export const hasIntro = key => !!INTROS[key];

// can the camera at `a` see `b`? Steps along the line, asking the town's own walls and ground.
function clear(W, a, b, stop = 1.2) {
  const d = a.distanceTo(b), n = Math.ceil((d - stop) / 0.45), p = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    p.lerpVectors(a, b, i * 0.45 / d); if (W.heightAt(p.x, p.z, p.y - 1) > p.y - 0.25) return false; if (i % 3 === 0 && W.heightAt(p.x, p.z, 200) > p.y + 0.1) return false; // under a roof or an arch
    const q = { x: p.x, z: p.z }; W.collide(q, 0.25, p.y - 1.2); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.01) return false;
  }
  return true;
}

// A good place to look at (x, y, z) from, or null. `o.people`: who else may be in the picture; `o.face`: which way the person looks; `o.from`: where a visitor would stand.
const ray = new THREE.Raycaster(), GRID = [[0, 0], [-0.3, 0.03], [0.3, 0.03], [-0.13, 0.13], [0.13, -0.12]];
function* findView(W, solid, at, o) {
  const look = new THREE.Vector3(at.x, at.y, at.z), lim = W.size / 2 - 6, list = [];
  for (const D of o.dists) for (const H of o.heights) for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, P = (ang, d) => { const x = at.x + Math.sin(ang) * d, z = at.z + Math.cos(ang) * d, y = at.y + H; return new THREE.Vector3(x, Math.max(y, W.heightAt(x, z, y + 1) + 1.4, (W.waterLevel ?? -99) + 1.5), z); };
    const c0 = P(a, D), c1 = P(a + o.drift / D, D * 0.9); if (Math.abs(c0.x) > lim || Math.abs(c0.z) > lim || c0.y - at.y > H + 3 || !clear(W, c0, look) || !clear(W, c1, look)) continue;
    const f = look.clone().sub(c0).normalize(); let s = Math.random() * 0.3 - (f.x * o.sun.x + f.z * o.sun.z) * 0.8 - o.dists.indexOf(D) * 0.1; // light on the faces
    if (o.face !== undefined) s += Math.cos(a - o.face) * 1.1; if (o.from) s += Math.cos(a - Math.atan2(o.from[0] - at.x, o.from[1] - at.z)) * 0.8;
    for (const m of o.people) { const dx = m.x - c0.x, dz = m.z - c0.z, d = Math.hypot(dx, dz), k = (dx * f.x + dz * f.z) / (d * Math.hypot(f.x, f.z) || 1); if (d < 3 && k > 0.2) s -= 2; else if (d < 30 && k > 0.86) s += 0.16; }
    list.push({ s, a: c0, b: c1, la: look, lb: look, D });
  }
  list.sort((a, b) => b.s - a.s); let best = null;
  for (const v of list.slice(0, 6)) { yield; // look closely at the best few: nothing large in front, and something worth seeing
    const f = look.clone().sub(v.a).normalize(), r = new THREE.Vector3(-f.z, 0, f.x).normalize(), u = new THREE.Vector3().crossVectors(r, f), seen = new Set(); let bad = 0;
    for (const [x, y] of GRID) { ray.set(v.a, f.clone().addScaledVector(r, x).addScaledVector(u, y).normalize()); ray.near = 0.1; ray.far = 160; const h = ray.intersectObjects(solid, false)[0]; if (!h) continue; seen.add(h.object.id + ':' + Math.round(h.distance / 9)); if (h.distance < v.D * (x || y ? 0.5 : 0.8)) bad += x || y ? 1 : 3; }
    const s = v.s + seen.size * 0.4 - bad * 1.3; if (bad < 4 && (!best || s > best.s)) best = { ...v, s };
  }
  return best;
}

export class Intro {
  constructor(viewer, key, info, done) {
    const v = this.v = viewer, W = this.W = v.W, c = v.camera; this.free = true; this.lines = INTROS[key]; this.info = info; this.done = done; this.timers = []; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.hidden = [v.player, v.colt, v.rider, v.hunt && v.hunt.g].filter(m => m && m.visible); for (const m of this.hidden) m.visible = false; this.keep = { fov: c.fov };
    this.cuts = [[], [], []]; this.work = this.plan(); this.work.next(); this.ui(); this.part(0);
  }
  *plan() { // the first view at once; the others are found a little at a time while it plays, so nothing stutters
    const v = this.v, W = this.W, C = W.center, D = v.overviewDist || W.overviewDist, sun = W.sunOffset.clone().setY(0).normalize(), wide = (d, pitch, yaw) => { const p = new THREE.Vector3(C.x + Math.sin(yaw) * Math.cos(pitch) * d, C.y + Math.sin(pitch) * d, C.z + Math.cos(yaw) * Math.cos(pitch) * d); p.y = Math.max(p.y, W.heightAt(p.x, p.z) + 6); return p; };
    const y0 = v.yaw, la = C.clone(), W1 = { a: wide(D * 0.95, 0.46, y0 - 0.2), b: wide(D * 0.6, 0.3, y0 + 0.2), la, lb: la, big: D };
    const folk = W.npcs.filter(n => n.name && !n.animal && !n.him && !n.q), all = W.npcs.filter(n => !n.animal).map(n => n.mesh.position), used = [];
    const far = (x, z, d) => used.every(u => Math.hypot(u[0] - x, u[1] - z) > d), out = this.cuts; out[0].push(W1); yield;
    const solid = []; W.scene.updateMatrixWorld(); W.scene.traverse(m => { if (m.isMesh && m.visible && m !== W.skyMesh && !m.isSkinnedMesh) solid.push(m); }); for (const n of W.npcs) n.mesh.traverse(m => { const i = m.isMesh ? solid.indexOf(m) : -1; if (i >= 0) solid.splice(i, 1); });
    // the life of the place: people with others around them
    const crowd = folk.map(n => { const p = n.mesh.position; return { n, p, s: all.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 7).length + (n.behavior === 'work' ? 2.5 : 0) + (n.behavior === 'walk' ? -1.5 : 0) + Math.random() }; }).sort((a, b) => b.s - a.s);
    for (let i = 0, tries = 0; i < crowd.length && out[1].length < 2 && tries < 70; i++) { const { p } = crowd[i]; if (!far(p.x, p.z, 14) || W.waterLevel !== null && p.y < W.waterLevel + 0.1 || W.heightAt(p.x, p.z, 200) > p.y + 1) continue; tries++; yield; // not wading, not under a roof
      const f = yield* findView(W, solid, { x: p.x, y: p.y + 1.2, z: p.z }, { dists: [6, 8.5], heights: [0.5, 1.3], drift: 1.4, people: all, sun, face: crowd[i].n.mesh.rotation.y }); if (f) { out[1].push(f); used.push([p.x, p.z]); } }
    // the places in the story: those whose card shares words with the last line
    const story = words(this.lines[2]); for (const w of DULL) story.delete(w);
    const spots = W.pois.map((q, i) => { let s = 0; const ti = words(q.title), tx = words(q.text + ' ' + (q.ref || '')); for (const w of story) s += ti.has(w) ? 3 : tx.has(w) ? 1 : 0; return { q, s: s + (q.play ? 0.5 : 0) + (q.say ? 0.5 : 0) - i * 0.01 }; }).sort((a, b) => b.s - a.s);
    { let tries = 0; for (const { q } of spots) { if (out[2].length >= 3 || tries > 14) break; if (!far(q.x, q.z, 11)) continue; tries++; const y = W.heightAt(q.x, q.z, 200), f = yield* findView(W, solid, { x: q.x, y: y + 2, z: q.z }, { dists: [18, 27, 40], heights: [1.5, 4.5, 9], drift: 3.5, people: all, sun, from: q.from }); if (f) { out[2].push(f); used.push([q.x, q.z]); } } }
    if (!out[1].length && out[2].length > 1) out[1].push(out[2].pop());
    const low = k => ({ a: wide(D * (0.5 + k * 0.08), 0.34, y0 + 1.9 + k), b: wide(D * (0.42 + k * 0.08), 0.24, y0 + 2.3 + k), la, lb: la, big: D * 0.6 });
    if (!out[1].length) out[1].push(low(0)); if (out[2].length < 2) out[2].push(low(1.7));
  }
  part(i) {
    if (i >= 3) return this.close(); this.i = Math.max(0, i); this.t = 0; this.ending = 0; this.spoken = false; this.timers = []; const text = this.lines[this.i], id = this.token = (this.token || 0) + 1, time = text.length / CHARS + 1.4;
    this.len = time + 0.6; this.bar.style.width = this.i / 3 * 100 + '%'; this.cap.textContent = text; if (this.i === 2 && this.info.refs) { const s = document.createElement('span'); s.textContent = this.info.refs; this.cap.append(s); }
    if (this.v.opt.warm) for (const l of this.lines.slice(this.i + 1)) this.v.opt.warm(l, { kv: 'af_heart' });
    const next = () => { if (this.token === id && !this.shut) this.spoken = true; }, say = this.v.opt.speak, p = say && say(text, { kv: 'af_heart' });
    if (p && p.then) { p.then(ok => { if (this.token !== id) return; if (ok && !this.paused) next(); else if (!ok) this.timers.push({ s: Math.max(0.1, time - this.t), fn: next }); }); this.timers.push({ s: time * 2 + 3, fn: next }); } else this.timers.push({ s: time, fn: next });
  }
  pause() { this.paused = !this.paused; this.btnP.textContent = this.paused ? 'Play' : 'Pause'; if (this.paused) { this.token++; if (this.v.opt.stopSpeak) this.v.opt.stopSpeak(); } else { const t = this.t; this.part(this.i); this.t = Math.min(t, 0.7); } }
  skip(d) { this.token++; if (this.v.opt.stopSpeak) this.v.opt.stopSpeak(); if (this.paused) { this.paused = false; this.btnP.textContent = 'Pause'; } this.part(this.i + d); }
  update(dt) {
    if (this.shut) return; if (this.paused) dt = 0; this.t += dt; for (const q of this.timers) if (!q.done && (q.s -= dt) <= 0) { q.done = true; q.fn(); }
    if (this.work && this.work.next().done) this.work = null; if (this.work && this.i > 0) { while (!this.work.next().done); this.work = null; }
    const list = this.cuts[this.i], each = this.len / list.length, n = Math.min(list.length - 1, Math.floor(this.t / each)), s = list[n], at = this.t - n * each, k = this.still ? 0.5 : Math.min(1.25, at / each), e = Math.min(1, k) * 0.9 + k * 0.1, cam = this.v.camera, W = this.W, tall = cam.aspect < 1;
    cam.position.lerpVectors(s.a, s.b, e); const look = s.la.clone().lerp(s.lb, e); cam.fov = (s.big ? 50 : 42) * (tall ? 1.35 : 1); cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld();
    W.sun.position.copy(look).add(W.sunOffset); W.sun.target.position.copy(look); const sc = W.sun.shadow.camera, r = s.big ? Math.min(260, s.big * 0.6) : 45; if (sc.right !== r) { sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.updateProjectionMatrix(); }
    if (this.spoken && this.t > 2 && !this.ending) this.ending = 0.001; if (this.ending) this.ending += dt;
    const inn = this.i === 0 && n === 0 ? 1.4 : 0.35; this.black.style.opacity = Math.max(this.ending ? Math.min(1, this.ending / 0.5) : 0, 1 - at / inn, n < list.length - 1 ? 1 - (each - at) / 0.25 : 0);
    this.title.style.opacity = this.i === 0 ? Math.max(0, Math.min(1, this.t - 0.3, 6.2 - this.t)) : 0; if (this.ending > 0.55) this.part(this.i + 1);
  }
  ui() {
    const d = this.el = document.createElement('div'); d.className = 'sc-film sc-intro'; d.innerHTML = '<div class="fl-black"></div><div class="fl-title"><b></b><span></span><i>How it looked is an informed guess.</i></div><div class="fl-top"><button data-f="back" aria-label="Back one part">‹</button><button data-f="pause">Pause</button><button data-f="next" aria-label="Skip to the next part">›</button><button data-f="close">Skip</button></div><p class="fl-cap"></p><div class="fl-bar"><div></div></div>';
    this.v.host.append(d); const q = s => d.querySelector(s); this.black = q('.fl-black'); this.black.style.opacity = 1; this.title = q('.fl-title'); this.cap = q('.fl-cap'); this.bar = q('.fl-bar div'); this.btnP = q('[data-f=pause]'); q('.fl-title b').textContent = this.info.name; q('.fl-title span').textContent = this.info.when;
    d.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f; if (f === 'pause') this.pause(); else if (f === 'next') this.skip(1); else if (f === 'back') this.skip(this.t < 2 ? -1 : 0); else this.close(); });
    this.v.host.classList.add('filming');
  }
  close(quiet) {
    if (this.shut) return; this.shut = true; this.token++; if (this.v.opt.stopSpeak) this.v.opt.stopSpeak(); const c = this.v.camera; c.fov = this.keep.fov; c.updateProjectionMatrix(); for (const m of this.hidden) m.visible = true;
    this.el.remove(); this.v.host.classList.remove('filming'); this.done(quiet);
  }
}
