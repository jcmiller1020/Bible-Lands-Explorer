// The 21 scrolls standing in Jerusalem (Life of Jesus): each on a small wooden stand in a soft golden light, near the place named in scrolls.js.
import * as THREE from 'three';
import { SCROLLS } from './scrolls.js';
import { journey } from './journey.js';
const M = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
// a clear, level bit of ground close to a place, where nothing and nobody stands
export function clearSpot(W, x, z, y, turn = 0) {
  const near = [...W.npcs.map(n => n.mesh.position), ...SCROLLS.filter(s => s.spot).map(s => ({ x: s.spot[0], y: s.spot[1], z: s.spot[2] }))];
  const open = (ax, ay, az, bx, bz) => { let h = ay; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35); for (let i = 1; i < n; i++) { const X = ax + (bx - ax) * i / n, Z = az + (bz - az) * i / n, k = W.heightAt(X, Z, h + 0.7), s = { x: X, z: Z }; if (Math.abs(k - h) > 0.65) return false; h = k; W.collide(s, 0.4, h); if (Math.hypot(s.x - X, s.z - Z) > 0.02) return false; } return true; }; // a straight walk with nothing in the way
  for (const [wide, r0, r1, any] of [[1, 4.6, 9], [0, 4, 9], [0, 1.9, 4], [0, 9, 16], [0, 1.2, 9, 1]]) for (let d = r0; d < r1; d += 0.6) for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + turn, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, h = W.heightAt(px, pz, y + 0.7), s = { x: px, z: pz }; if (Math.abs(h - y) > 2) continue; W.collide(s, wide ? 0.8 : 0.45, h); if (Math.hypot(s.x - px, s.z - pz) > 0.01) continue;
    if ([[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([u, v]) => Math.abs(W.heightAt(px + u, pz + v, h + 0.7) - h) > 0.13)) continue; if (near.some(q => Math.hypot(q.x - px, q.z - pz) < (wide ? 1.5 : 1) && Math.abs(q.y - h) < 3) || !(any || open(x, y, z, px, pz))) continue; return [px, h, pz];
  }
  return null;
}
const flat = t => t.replace(/[’']/g, "'"), placeOf = (W, s) => W.pois.find(p => flat(p.title) === flat(s.place));
export class Hunt {
  constructor(v) {
    this.v = v; const W = v.W; this.g = new THREE.Group(); this.list = []; this.t = 0; const wood = W.mat('#6b4a2f', { kind: 'wood' }), roll = W.mat('#eee0bd', { kind: 'cloth', side: THREE.DoubleSide }), knob = W.mat('#4a3020', { kind: 'wood' }), cord = W.mat('#9c2f26', { kind: 'cloth' });
    const beam = (() => { if (typeof document === 'undefined' || !document.createElement) return null; const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'); if (!x || !x.createImageData) return null; const d = x.createImageData(32, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 32; i++) { const u = Math.abs(i - 15.5) / 16, o = (j * 32 + i) * 4; d.data[o] = 255; d.data[o + 1] = 222; d.data[o + 2] = 150; d.data[o + 3] = 200 * (1 - u) ** 2 * (j / 127) ** 1.6; } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
    this.glow = new THREE.SpriteMaterial({ map: beam, color: '#ffe2a0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); this.glow.rotation = 0;
    const leg = new THREE.BoxGeometry(0.045, 0.86, 0.05), top = new THREE.BoxGeometry(0.5, 0.03, 0.34).rotateX(0.5), sheet = new THREE.PlaneGeometry(0.3, 0.25).rotateX(-Math.PI / 2 + 0.5), rod = new THREE.CylinderGeometry(0.034, 0.034, 0.27, 14).rotateX(Math.PI / 2 + 0.5), pin = new THREE.CylinderGeometry(0.011, 0.011, 0.37, 8).rotateX(Math.PI / 2 + 0.5), shut = new THREE.CylinderGeometry(0.045, 0.045, 0.3, 16).rotateZ(Math.PI / 2), pin2 = new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8).rotateZ(Math.PI / 2), tie = new THREE.TorusGeometry(0.047, 0.006, 6, 18).rotateY(Math.PI / 2), foot = new THREE.BoxGeometry(0.42, 0.05, 0.34);
    for (const s of SCROLLS) s.spot = null;
    for (const s of SCROLLS) {
      const q = placeOf(W, s) || { x: s.at[0], z: s.at[1] }, c = q.from || [q.x, q.z], y = W.heightAt(c[0], c[1], (q.y ?? s.at[2]) + 0.8), at = clearSpot(W, c[0], c[1], y, s.ch * 1.7); if (!at) { console.warn('no room for scroll', s.ch); continue; }
      s.spot = at; const g = new THREE.Group(); M(g, foot, wood, 0, 0.025, 0); M(g, leg, wood, 0, 0.45, 0); M(g, top, wood, 0, 0.9, 0);
      const open = new THREE.Group(), closed = new THREE.Group(); M(open, sheet, roll, 0, 0.926, 0.004); for (const k of [-1, 1]) { M(open, rod, roll, k * 0.165, 0.945, 0.008); M(open, pin, knob, k * 0.165, 0.945, 0.008); } M(closed, shut, roll, 0, 0.955, 0.02); M(closed, pin2, knob, 0, 0.955, 0.02); M(closed, tie, cord, 0, 0.955, 0.02);
      const b = new THREE.Sprite(this.glow); b.center.set(0.5, 0); b.scale.set(1.3, 3.1, 1); b.position.y = 0.72; g.add(open, closed, b); g.position.set(...at); g.rotation.y = Math.atan2(c[0] - at[0], c[1] - at[2]); this.g.add(g); this.list.push({ s, g, open, closed, b });
    }
    W.scene.add(this.g); this.mark();
  }
  mark() { for (const q of this.list) { const ok = journey.has('scroll', q.s.ch); q.open.visible = ok; q.closed.visible = q.b.visible = !ok; } }
  update(dt) {
    const v = this.v, p = v.player.position, walk = v.mode === 'walk'; this.t += dt; this.g.visible = !v.film; this.glow.opacity = 0.5 + Math.sin(this.t * 2) * 0.13; let best = null, bd = 2.7;
    for (const q of this.list) { const a = q.g.position, d = Math.hypot(a.x - p.x, a.z - p.z); q.g.visible = !walk || d < 130; if (walk && d < bd && Math.abs(a.y - p.y) < 1.6) { bd = d; best = q; } }
    if (best !== this.near) { this.near = best; const b = v.$('scScroll'); if (b) { b.hidden = !best; if (best && b.lastChild) b.lastChild.textContent = journey.has('scroll', best.s.ch) ? ' Read this scroll again' : ' Open the scroll'; } }
  }
  open() { if (!this.near) return false; journey.found(this.near.s.ch); this.mark(); this.near = null; return true; }
  // stand a little way off, at the named place
  close(s) { const q = this.list.find(x => x.s.ch === s.ch), v = this.v; if (!q) return; const P = placeOf(v.W, s), a = q.g.position, c = P && (P.from || [P.x, P.z]); if (v.tour != null) v.tourEnd(); const k = c && Math.hypot(c[0] - a.x, c[1] - a.z) > 2.8; v.stand(k ? c[0] : a.x + Math.sin(q.g.rotation.y) * 3, k ? c[1] : a.z + Math.cos(q.g.rotation.y) * 3, a.x, a.z, a.y + 0.7); v.cyaw = v.pyaw + Math.PI + 0.42; }
}
