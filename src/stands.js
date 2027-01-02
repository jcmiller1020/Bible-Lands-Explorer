// The small wooden stands for the two games: a scribe's stand (write Hebrew or Greek) in towns where that was read and written,
// and a stand with a verse to learn in every town. They only appear for a visitor with a journey, and they are imagined (see sources.js).
import * as THREE from 'three';
import { clearSpot } from './hunt.js';
import { ABC, strokes, ink } from './glyphs.js';
import { VERSES } from './verses.js';
// where each language has a stand, and why there
export const WRITE = {
  hebrew: { 'exodus:sinai': 'The tablets of the law were given here.', 'exodus:shechem': 'Joshua wrote the law on stones near here.', 'monarchy:shiloh': 'Priests served at the tabernacle here.', 'monarchy:bethlehem': 'David’s home town.', 'monarchy:hebron': 'David was king here first.', 'monarchy:jerusalem': 'King David had his own scribes.', 'monarchy:gezer': 'One of the oldest pieces of Hebrew writing, the Gezer calendar, was found here.', 'kingdoms:samaria': 'Short Hebrew notes on broken pots were found here.', 'kingdoms:lachish': 'Letters written in Hebrew on broken pots were found here.', 'kingdoms:arad': 'Hebrew letters to the fort’s commander were found here.', 'kingdoms:jerusalem': 'Workers carved a Hebrew inscription in Hezekiah’s tunnel.', 'kingdoms:babylon': 'Daniel, a Jewish exile, read the scriptures here.', 'kingdoms:susa': 'Nehemiah, who rebuilt Jerusalem, served the king here.', 'jesus:nazareth': 'Jesus read from the scroll of Isaiah in the synagogue.', 'jesus:capernaum': 'The scriptures were read in the synagogue every Sabbath.', 'jesus:magdala': 'A synagogue from the time of Jesus was found here.', 'jesus:jerusalem': 'Scribes and teachers of the law taught in the Temple courts.', 'jesus:qumran': 'The Dead Sea Scrolls were found in caves near here. Most are in Hebrew.', 'church:jerusalem': 'Scribes and teachers of the law taught in the Temple courts.' },
  greek: { 'jesus:caesarea': 'Greek was the everyday language of this harbor city.', 'jesus:gadara': 'This was one of the Greek cities of the Decapolis.', 'church:caesarea': 'Greek was the everyday language of this harbor city.', 'church:antioch': 'Believers here first told the good news to Greek speakers.', 'church:tarsus': 'Paul grew up in this Greek-speaking city.', 'church:paphos': 'Greek was spoken across Cyprus.', 'church:philippi': 'Paul wrote to the church here in Greek.', 'church:thessalonica': 'Paul wrote to the church here in Greek.', 'church:athens': 'The home of Greek learning.', 'church:corinth': 'Paul wrote to the church here in Greek.', 'church:ephesus': 'Greek was spoken here, and books of magic were burned here.', 'church:rome': 'Paul’s letter to the Romans was written in Greek.', 'church:patmos': 'John wrote Revelation in Greek.', 'church:laodicea': 'Greek was spoken here, and letters were read aloud in church.' },
};
const AT = { 'jesus:jerusalem': [121, -205], 'church:jerusalem': [121, -205] }; // by Solomon's Portico, on the Temple platform
export const TEXT = { // read aloud: re-record when changed
  hebrew: ['A place to write Hebrew', 'A scribe’s stand, with pens, ink and an open scroll. Try writing the letters of the Hebrew alphabet. When you know them all, you can write words from the Bible.'],
  greek: ['A place to write Greek', 'A scribe’s stand, with pens, ink and an open scroll. Try writing the letters of the Greek alphabet. When you know them all, you can write words from the New Testament.'],
  verse: ['A verse to learn', 'A short passage that fits this place. Read it, practice it once or twice, and then say it from memory.'],
};
const M = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
function page(l) { // the written sheet
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'); if (!x) return null; x.fillStyle = '#eddcb4'; x.fillRect(0, 0, 512, 320); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(130,90,40,${Math.random() * 0.06})`; x.fillRect(Math.random() * 512, Math.random() * 320, 40, 1.5); }
  x.strokeStyle = '#2b1d10'; if (l === 'verse') { x.lineWidth = 3; for (let r = 0; r < 9; r++) { let p = 40; while (p < 460) { const w = 14 + Math.random() * 44; x.beginPath(); x.moveTo(p, 42 + r * 29); x.lineTo(Math.min(472, p + w), 42 + r * 29); x.stroke(); p += w + 12; } } } else { const A = ABC[l].first, k = 0.56; A.forEach((c2, i) => { const col = i % 6, row = Math.floor(i / 6); x.setTransform(k, 0, 0, k, ABC[l].rtl ? 426 - col * 77 : 32 + col * 77, 14 + row * 72); for (const s of strokes(l, c2)) ink(x, l, s); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function build(W, l) {
  const g = new THREE.Group(), wood = W.mat('#6b4a2f', { kind: 'wood' }), dark = W.mat('#4a3020', { kind: 'wood' }), roll = W.mat('#e6d3a8', { kind: 'cloth' }), clay = W.mat('#a5674a', { kind: 'plaster' }), t = page(l), sheet = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }); g.userData.own = [sheet, t];
  const tilt = 0.42, H = l === 'verse' ? 1.05 : 0.92, w = l === 'verse' ? 0.62 : 0.94, B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) M(g, B(0.055, H - 0.05, 0.055), wood, a * (w / 2 - 0.05), (H - 0.05) / 2, b * 0.19); for (const a of [-1, 1]) M(g, B(0.04, 0.05, 0.4), dark, a * (w / 2 - 0.05), 0.2, 0); M(g, B(w - 0.1, 0.05, 0.04), dark, 0, 0.2, 0);
  const top = new THREE.Group(); top.position.set(0, H, 0); top.rotation.x = tilt; g.add(top); M(top, B(w, 0.035, 0.52), wood); M(top, B(w, 0.05, 0.03), dark, 0, 0.03, 0.26); const pw = l === 'verse' ? 0.4 : 0.52; M(top, new THREE.PlaneGeometry(pw, 0.36).rotateX(-Math.PI / 2), sheet, 0, 0.024, 0); for (const s of [-1, 1]) { M(top, new THREE.CylinderGeometry(0.032, 0.032, 0.37, 14).rotateX(Math.PI / 2), roll, s * (pw / 2 + 0.012), 0.046, 0); M(top, new THREE.CylinderGeometry(0.01, 0.01, 0.47, 8).rotateX(Math.PI / 2), dark, s * (pw / 2 + 0.012), 0.046, 0); }
  if (l !== 'verse') { M(g, B(0.3, 0.03, 0.3), wood, w / 2 + 0.12, H - 0.16, 0); M(g, B(0.05, H - 0.17, 0.05), wood, w / 2 + 0.2, (H - 0.17) / 2, 0); const pot = new THREE.LatheGeometry([[0.001, 0], [0.045, 0], [0.055, 0.03], [0.04, 0.065], [0.026, 0.075], [0.033, 0.085]].map(p => new THREE.Vector2(...p)), 18); M(g, pot, clay, w / 2 + 0.1, H - 0.145, 0.06); M(g, pot, W.mat('#3a2c24', { kind: 'plaster' }), w / 2 + 0.19, H - 0.145, -0.06); for (const [x, z, r] of [[0.06, -0.05, 0.3], [0.1, -0.08, 0.1]]) M(g, new THREE.CylinderGeometry(0.005, 0.005, 0.2, 6).rotateX(Math.PI / 2).rotateY(r), W.mat('#c9a65e', { kind: 'wood' }), w / 2 + x, H - 0.138, z); }
  return g;
}
export class Stands {
  constructor(v) {
    const W = v.W, key = v.opt.key; this.g = new THREE.Group(); this.own = []; if (!key || typeof document === 'undefined') return; const st = W.start, list = []; for (const l of ['hebrew', 'greek']) if (WRITE[l][key]) list.push([l, AT[key] || [st.x, st.z], 2.1]); if (VERSES[key]) list.push(['verse', [st.x, st.z], 5.2]);
    const taken = [];
    for (const [l, [x, z], turn] of list) {
      const free = s => { const a = Math.atan2(c[0] - s[0], c[1] - s[2]), q = { x: s[0] + Math.sin(a) * 1.5, z: s[2] + Math.cos(a) * 1.5 }, f = { ...q }; W.collide(f, 0.4, s[1]); return Math.hypot(f.x - q.x, f.z - q.z) < 0.02 && Math.abs(W.heightAt(q.x, q.z, s[1] + 0.7) - s[1]) < 0.6 && taken.every(t => Math.hypot(t[0] - s[0], t[2] - s[2]) > 2.6) && !W.pois.some(t => Math.hypot(t.x - s[0], t.z - s[2]) < 2); };
      let at = null, c = null; const ring = [5, 9, 14].flatMap(r => [0, 1, 2, 3, 4, 5].map(i => [x + Math.sin(i * 1.05) * r, z + Math.cos(i * 1.05) * r])); // where the start is crowded or steep, look a little farther out, then near the sights
      for (c of [[x, z], ...ring, ...W.pois.map(q => q.from || [q.x, q.z])]) { const y = W.heightAt(c[0], c[1], 200); for (let i = 0; i < 9 && !at; i++) { const s = clearSpot(W, c[0], c[1], y, turn + i * 0.7); if (s && free(s)) at = s; } if (at) break; } if (!at) { console.warn('no room for the', l, 'stand', key); continue; }
      taken.push(at); const g = build(W, l), a = Math.atan2(c[0] - at[0], c[1] - at[2]); g.position.set(at[0], at[1], at[2]); g.rotation.y = a; this.own.push(...g.userData.own); this.g.add(g);
      W.pois.push({ x: at[0], z: at[2], y: at[1] + 0.6, title: TEXT[l][0], text: TEXT[l][1], ref: l === 'verse' ? VERSES[key][1] + ' (CSB).' : WRITE[l][key], from: [at[0] + Math.sin(a) * 1.5, at[2] + Math.cos(a) * 1.5], game: l, key });
    }
    W.scene.add(this.g);
  }
  dispose() { for (const o of this.own) o && o.dispose(); }
}
