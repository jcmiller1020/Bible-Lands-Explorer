// Finding your way: the Places menu, the markers you can click, and the extra buttons on a card
// (hear what Jesus said here, try something, play a scene, go to a linked place).
import { SCENES, stageOf } from './cutscenes.js';
import { EVIDENCE, evidenceOrder } from './evidence.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = { write: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l4-1L20 7a2 2 0 0 0-3-3L5 16z"/><path d="M14 6l4 4"/></svg>', play: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>', place: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>', him: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg>', talk: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/></svg>' };
let PINS = true; try { PINS = localStorage.getItem('ble-pins') !== 'off'; } catch (e) {}

export class Explore {
  constructor(v) {
    this.v = v; const W = v.W, on = s => stageOf(W, s); this.scenes = SCENES.filter(s => on(s) && (W.jesus || s.site !== 'golgotha')).map(s => ({ ...s, x: s.at[0] + on(s).ox, z: s.at[1] + on(s).oz }));
    this.pins = []; this.tick = 0; this.box = v.$('scPins'); this.menu = v.$('scMenu'); this.btn = v.$('scPlaces');
    if (!this.box || !this.box.append || typeof document === 'undefined' || !document.createElement) { this.off = true; return; }
    for (const s of this.scenes) this.pin('play', s, s.x, W.gy(s.x, s.z) + 2.7, s.z, s.title);
    for (const q of W.pois) this.pin(q.game ? 'write' : 'place', q, q.x, W.heightAt(q.x, q.z, 200) + 3.2, q.z, q.title);
    for (const n of W.npcs) if (n.name && !n.animal) this.pin(n.him ? 'him' : 'talk', n, 0, 0, 0, n.name);
    this.fill();
  }
  pin(kind, o, x, y, z, label) { this.pins.push({ kind, o, x, y, z, label }); }
  el(p) {
    if (p.el) return p.el; const b = p.el = document.createElement('button'); b.className = 'pin pin-' + p.kind; b.innerHTML = `<i>${ICON[p.kind]}</i><span>${esc(p.label)}</span>`; b.tabIndex = -1;
    b.addEventListener('click', e => { e.stopPropagation(); this.visit(p.kind, p.o); }); this.box.append(b); return b;
  }
  // ----- the menu -----
  fill() {
    const W = this.v.W, opt = this.v.opt, introOn = () => { try { return localStorage.getItem('ble-intro') !== '0'; } catch (e) { return true; } }, row = (id, icon, t, sub) => `<button data-go="${id}"><i class="mi mi-${icon}">${ICON[icon]}</i><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`; let h = '';
    if (opt.intro) h += row('f', 'play', 'Watch the opening film', 'The place, its people and its story'); if (W.pois.length) h += row('t', 'place', 'Take the guided tour'); if (opt.journey) h += row('q', 'place', 'Your profile', this.v.hunt ? 'Your character, levels, goals and the 21 scrolls' : 'Your character, levels and goals');
    const games = W.pois.map((q, i) => [q, i]).filter(([q]) => q.game); if (games.length) h += '<h4>Practice</h4>' + games.map(([q, i]) => row('p' + i, 'write', q.game === 'verse' ? 'Learn a verse' : 'Write ' + (q.game === 'greek' ? 'Greek' : 'Hebrew'), q.game === 'verse' ? q.ref.replace(' (CSB).', '') : 'The letters, then whole words')).join('');
    if (this.scenes.length) h += '<h4>Watch a scene</h4>' + this.scenes.map((s, i) => row('s' + i, 'play', s.title, s.ref)).join('');
    if (W.pois.some(q => q.explore)) h += '<h4>Explore the evidence</h4>' + evidenceOrder.map(k => row('e' + k, 'place', EVIDENCE[k].title, 'Following ' + EVIDENCE[k].by)).join('');
    const near = (opt.nearby || []); if (near.length) h += '<h4>Close by, as its own scene</h4>' + near.map((n, i) => row('n' + i, 'play', n.title, n.sub)).join('');
    const ppl = W.jesus ? [W.jesus.npc, ...W.npcs.filter(n => (n.gospel || n.q) && n.name)] : W.npcs.filter(n => n.q && n.name), seen = new Set(), list = ppl.filter(n => !seen.has(n.name) && seen.add(n.name));
    const says = W.pois.map((q, i) => [q, i]).filter(([q]) => !q.game), his = W.jesus ? says.filter(([q]) => q.say) : [], rest = says.filter(([q]) => !his.some(([p]) => p === q));
    if (his.length || W.jesus) h += '<h4>Hear Jesus</h4>' + (W.jesus ? row('j', 'him', W.jesus.npc.raise ? 'Stand before the cross' : 'Go to Jesus') : '') + his.map(([q, i]) => row('p' + i, 'him', q.title, q.say[0][1].split(',')[0])).join('');
    if (rest.length) h += '<h4>Places</h4>' + rest.map(([q, i]) => row('p' + i, 'place', q.title)).join('');
    const others = list.filter(n => !n.him).slice(0, 24); if (others.length) h += '<h4>People from the Bible</h4>' + others.map(n => row('m' + W.npcs.indexOf(n), 'talk', n.name)).join('');
    this.menu.innerHTML = `<div class="mh"><b>Where would you like to go?</b><button class="sc-x" data-go="x" aria-label="Close">×</button></div>${h}<label class="mt"><input type="checkbox" id="scPinsOn"${PINS ? ' checked' : ''}> Show markers you can click</label>${opt.intro ? `<label class="mt"><input type="checkbox" id="scIntroOn"${introOn() ? ' checked' : ''}> Open new towns with a short film</label>` : ''}`;
  }
  open(on = this.menu.hidden) { this.menu.hidden = !on; this.btn.setAttribute('aria-expanded', String(on)); if (on) this.menu.scrollTop = 0; }
  bind(L) {
    if (this.off) return; L(this.btn, 'click', () => this.open()); L(this.v.opt.canvas, 'pointerdown', () => this.open(false));
    L(this.menu, 'change', e => { if (e.target.id === 'scIntroOn') { try { localStorage.setItem('ble-intro', e.target.checked ? '1' : '0'); } catch (x) {} } if (e.target.id === 'scPinsOn') { PINS = e.target.checked; try { localStorage.setItem('ble-pins', PINS ? 'on' : 'off'); } catch (x) {} } });
    L(this.menu, 'click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go, i = +g.slice(1), W = this.v.W; this.open(false); b.blur(); if (g === 'q') this.v.opt.journey.open('wardrobe', 'profile'); else if (g === 'j') this.v.goToJesus(); else if (g === 'f') this.v.playIntro(); else if (g === 't') this.v.tourGo(0); else if (g[0] === 'e') this.v.evidence.open(g.slice(1)); else if (g[0] === 's') this.v.playScene(this.scenes[i].id); else if (g[0] === 'n') this.v.opt.goStop(this.v.opt.nearby[i].site, this.v.opt.nearby[i].play); else if (g[0] === 'p') this.visit('place', W.pois[i]); else if (g[0] === 'm') this.visit('talk', W.npcs[i]); });
    L(this.v.$('scMore'), 'click', e => { const b = e.target.closest('[data-do]'); if (b) { b.blur(); this.press(b.dataset.do); } });
  }
  // ----- going there -----
  visit(kind, o) {
    const v = this.v, W = v.W; if (kind === 'play') return v.playScene(o.id); if (kind === 'him') return v.goToJesus(); if (v.tour != null) v.tourEnd();
    if (kind === 'write') kind = 'place'; if (kind === 'talk') { const q = o.mesh.position, a = o.mesh.rotation.y; let best = null; for (const d of [2.2, 2.8]) for (const t of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.6, -2.6, Math.PI]) { const p = { x: q.x + Math.sin(a + t) * d, z: q.z + Math.cos(a + t) * d }, s = { ...p }; W.collide(s, 0.4, q.y); if (Math.hypot(s.x - p.x, s.z - p.z) < 0.05 && Math.abs(W.heightAt(p.x, p.z, q.y + 0.6) - q.y) < 0.8) { best = p; break; } if (best) break; } const p = best || { x: q.x + Math.sin(a) * 2.2, z: q.z + Math.cos(a) * 2.2 }; v.stand(p.x, p.z, q.x, q.z, q.y + 0.6); v.near = null; v.updateNear(); if (v.near === o && !o.him) v.talk(); return; }
    const y = W.heightAt(o.x, o.z, o.y ?? 200); let spot = o.from; if (!spot) { const S = o.look || [W.center.x, W.center.z], a0 = Math.atan2(o.x - S[0], o.z - S[1]); find: for (const d of [3.5, 2, 5.5, 0.5]) for (let i = 0; i < 10; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.62, p = { x: o.x + Math.sin(a) * d, z: o.z + Math.cos(a) * d }, s = { ...p }; W.collide(s, 0.5, y); if (Math.hypot(s.x - p.x, s.z - p.z) < 0.05 && Math.abs(W.heightAt(p.x, p.z, y + 1) - y) < 1.2) { spot = [p.x, p.z]; break find; } } spot ||= [o.x, o.z]; }
    const look = o.look || [o.x, o.z]; v.stand(spot[0], spot[1], look[0], look[1], (o.y ?? 200)); v.near = null; v.poi = o;
  }
  // ----- the extra buttons on a card -----
  more(o) {
    const box = this.v.$('scMore'); if (!box || this.off) return; let h = '';
    if (o && o.title) { if (o.say) h += `<button data-do="say">${ICON.him} ${o.say.every(s => s[2]) ? 'Hear what was said here' : 'Hear what Jesus said here'}</button>`; if (o.play) for (const id of o.play) { const s = this.scenes.find(s => s.id === id); if (s) h += `<button data-do="play:${id}">${ICON.play} ${esc(s.title)}</button>`; } if (o.explore) for (const k of o.explore) h += `<button class="ghost" data-do="ev:${k}">${esc(EVIDENCE[k].button)}</button>`; if (o.go && this.v.opt.goStop && this.v.opt.canGo(o.go[0])) h += `<button data-do="go">${ICON.play} ${esc(o.go[1])}</button>`; if (o.game) h += `<button data-do="game">${ICON.write} ${o.game === 'verse' ? 'Learn this verse' : 'Write ' + (o.game === 'greek' ? 'Greek' : 'Hebrew')}</button>`; if (o.tryit) h += `<button class="ghost" data-do="try">${esc(o.tryit[0])}</button>`; }
    if (this.html !== h) { this.html = h; box.innerHTML = h; } this.on = o;
  }
  press(d) {
    const v = this.v, o = this.on, W = v.W; if (!o) return; if (d.startsWith('play:')) return v.playScene(d.slice(5)); if (d.startsWith('ev:')) return v.evidence.open(d.slice(3)); if (d === 'game') return v.opt.journey.practice(o.game, o.game === 'verse' ? o.key : o.ref); if (d === 'go') return v.opt.goStop(o.go[0], o.go[2]);
    const T = v.$('scCardT'), P = v.$('scCardP'), R = v.$('scCardR');
    if (d === 'try') { P.textContent = o.tryit[1]; R.textContent = o.tryit[2] || ''; if (o.tryit[3]) o.tryit[3](W, v); if (v.opt.speak) v.opt.speak(o.tryit[1]); v.$('scCard').scrollTop = 0; return; }
    const i = o.said = ((o.said ?? -1) + 1) % o.say.length, [text, ref, who] = o.say[i], j = W.jesus;
    if (!who && j && o.him && !o.still && v.mode === 'walk') { this.bring(o); v.near = j.npc; j.npc.heard = true; j.npc.said = i - 1; v.talk(); this.more(null); return; } // he comes and stands here
    T.textContent = who ? who[0] : 'Jesus'; P.textContent = '“' + text + '”'; R.textContent = ref + ' (CSB).'; v.$('scCard').scrollTop = 0; const b = v.$('scMore').querySelector('[data-do=say]'); if (b && o.say.length > 1) b.innerHTML = ICON.him + ' Hear more'; if (v.opt.speak) v.opt.speak(text, { kv: who ? who[1] : 'am_michael', voice: 'rounded', rate: 0.9 });
  }
  bring(o) {
    const W = this.v.W, j = W.jesus, n = j.npc, m = n.mesh; if (!j.home) j.home = { p: m.position.clone(), r: m.rotation.y, from: j.from, y: j.y, view: j.view, lines: n.lines, refs: n.refs, note: n.note, b: n.behavior }; if (m.userData.sit) return;
    const [x, z] = o.him, y = W.heightAt(x, z, (o.y ?? 200)); m.position.set(x, y, z); const p = this.v.player.position; m.rotation.y = Math.atan2(p.x - x, p.z - z); j.from = o.from || [o.x, o.z]; j.y = o.y; j.view = null; n.lines = o.say.map(s => s[0]); n.refs = o.say.map(s => s[1]); n.note = o.sayNote || ''; n.behavior = 'teach'; j.spot = o;
  }
  restore() { const j = this.v.W.jesus; if (!j || !j.home) return; const n = j.npc, h = j.home; n.mesh.position.copy(h.p); n.mesh.rotation.y = h.r; n.lines = h.lines; n.refs = h.refs; n.note = h.note; n.behavior = h.b; n.said = undefined; n.heard = false; j.from = h.from; j.y = h.y; j.view = h.view; j.home = j.spot = null; }
  // ----- drawing the markers -----
  update() {
    if (this.off) return; const v = this.v, W = v.W, show = PINS && !v.film && this.menu.hidden && v.tour == null; if (this.shown !== show) { this.shown = show; this.box.hidden = !show; }
    const j = W.jesus; if (j && j.spot && v.mode === 'walk' && Math.hypot(v.player.position.x - j.spot.x, v.player.position.z - j.spot.z) > 45 && v.near !== j.npc) this.restore();
    if (!show || !v.size) return; const walk = v.mode === 'walk', p = v.player.position, c = v.camera, [w, h] = v.size, e = (this.tick++, c.matrixWorldInverse.elements), f = c.projectionMatrix.elements, out = [];
    for (const q of this.pins) {
      let { x, y, z } = q; const person = q.kind === 'talk' || q.kind === 'him'; q.s = null;
      if (person) { const m = q.o.mesh; if (!m.visible) { continue; } x = m.position.x; z = m.position.z; y = m.position.y + (q.o.behavior === 'sit' ? 1.75 : 2.15) + (q.o.raise ? 1.2 : 0); }
      const d = Math.hypot(x - p.x, z - p.z); if (walk ? d > (q.kind === 'talk' ? 17 : q.kind === 'him' ? 60 : q.kind === 'play' ? 110 : q.kind === 'write' ? 60 : 85) || (q.o === v.near && d < 9) : q.kind === 'talk') continue;
      const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if (Z > -1) continue;
      const sx = (f[0] * X + f[8] * Z) / -Z, sy = (f[5] * Y + f[9] * Z) / -Z; if (Math.abs(sx) > 1.02 || Math.abs(sy) > 1.02) continue;
      q.s = [(sx + 1) / 2 * w, (1 - sy) / 2 * h, d]; out.push(q);
    }
    const rank = { play: 0, him: 1, write: 2, place: 3, talk: 4 }; out.sort((a, b) => rank[a.kind] - rank[b.kind] || a.s[2] - b.s[2]); let talk = 0; const kept = [], boxes = [], top = w < 760 ? 170 : 120;
    for (const q of out) { const [x, y] = q.s; if (y < top || (q.kind === 'talk' && ++talk > 5) || kept.some(k => Math.hypot(k.s[0] - x, k.s[1] - y) < 34)) { q.s = null; continue; } kept.push(q); }
    for (const q of kept) { const b = this.el(q), [x, y] = q.s, W2 = 30 + q.label.length * 7.4, r = [x - 20, y - 18, x + W2, y + 18], lab = q.kind !== 'talk' && x + W2 < w - 4 && !boxes.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) && !kept.some(k => k !== q && k.s[0] > x && k.s[0] < r[2] && Math.abs(k.s[1] - y) < 26); if (lab) boxes.push(r); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (q.lab !== lab) { q.lab = lab; b.classList.toggle('lab', lab); } if (!q.on) { q.on = true; b.hidden = false; } }
    for (const q of this.pins) if (q.on && !q.s) { q.on = false; q.el.hidden = true; }
  }
  // a tap on someone in the picture
  tap(x, y) { const v = this.v; if (v.mode !== 'walk') return; let best = null, bd = 46; const c = v.camera, [w, h] = v.size, V = v.player.position.clone(); for (const q of this.pins) { if (q.kind !== 'talk' && q.kind !== 'him') continue; const m = q.o.mesh.position; if (!q.o.mesh.visible || Math.hypot(m.x - v.player.position.x, m.z - v.player.position.z) > 40) continue; V.set(m.x, m.y + 1.1, m.z).project(c); if (V.z > 1) continue; const d = Math.hypot((V.x + 1) / 2 * w - x, (1 - V.y) / 2 * h - y); if (d < bd) { bd = d; best = q; } } if (best) this.visit(best.kind, best.o); }
}
