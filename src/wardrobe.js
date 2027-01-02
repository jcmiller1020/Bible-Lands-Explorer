// The dressing room: your traveler and your colt on a small stage, drawn with the same renderer as the map and the towns.
import * as THREE from 'three';
import { makeMaterial } from './gfx.js';
import { movePerson } from './people.js';
import { moveAnimal } from './animals.js';
import { buildHero, buildColt, poseHero, robeColor, mantleColor } from './hero.js';
import { journey, SLOTS } from './journey.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DOT = { skin: { light: '#c99a72', olive: '#b0804f', brown: '#8f5f3c', deep: '#5f3d28' }, hair: { black: '#1b130e', brown: '#3a281a', chestnut: '#6a4528', grey: '#8d867c' }, coat: { grey: '#8f857b', brown: '#6b4a34', cream: '#cdbd9f' }, cloth: { red: '#8e3b2e', blue: '#2f4a7a', green: '#4f6a3a', purple: '#5d2b62' }, sash: { leather: '#5a3d26', red: '#a5392c', stitched: '#2f4a7a' } };
const dot = (s, v) => s === 'robe' ? robeColor(v) : s === 'mantle' ? (v === 'none' ? null : mantleColor(v)) : DOT[s] && DOT[s][v];

export class Wardrobe {
  constructor(renderer, tab, done) {
    this.done = done; this.tab = tab || 'you'; this.turn = 0.35; this.t = 0; const S = this.scene = new THREE.Scene(); S.background = new THREE.Color('#cdbb9a');
    const W = this.W = { mats: new Map(), mat(c, o = {}) { const k = c + JSON.stringify([o.kind, o.side]); if (!this.mats.has(k)) this.mats.set(k, makeMaterial(c, o.kind || 'plain', { ...o, local: true })); return this.mats.get(k); } };
    W.skinMat = makeMaterial('#ffffff', 'plain', { vertexColors: true, rough: 0.72, env: 0.5, side: THREE.DoubleSide, local: true }); W.hideMat = makeMaterial('#ffffff', 'plain', { vertexColors: true, rough: 0.95, env: 0.45, side: THREE.DoubleSide, local: true });
    const sky = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; void main(){ float y = normalize(p).y; vec3 c = mix(vec3(0.42,0.33,0.23), vec3(0.95,0.9,0.8), smoothstep(-0.2,0.5,y)); c += vec3(2.2,1.9,1.4) * smoothstep(0.9,1.0,dot(normalize(p), normalize(vec3(0.5,0.6,0.7)))); gl_FragColor = vec4(c, 1.0); }' })); sky.add(dome);
    const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(sky, 0.03); pm.dispose(); dome.geometry.dispose(); dome.material.dispose(); S.environment = this.env.texture; S.environmentIntensity = 0.7;
    S.add(new THREE.HemisphereLight('#fff6e4', '#8a7350', 1.0)); const L = this.sun = new THREE.DirectionalLight('#ffe6bd', 3.1); L.position.set(3.2, 5.2, 4.2); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); const c = L.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; L.shadow.normalBias = 0.02; S.add(L); const rim = new THREE.DirectionalLight('#bcd2ff', 1.0); rim.position.set(-3, 3, -4); S.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), makeMaterial('#c9b48c', 'rubble', { rough: 1 })); floor.receiveShadow = true; S.add(floor); S.fog = new THREE.Fog('#cdbb9a', 6, 11);
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40); this.build(); this.panel();
  }
  drop(m) { if (!m) return; this.scene.remove(m); m.traverse(o => o.geometry && o.geometry.dispose()); }
  build(part) {
    const w = journey.wear; if (part !== 'colt') { this.drop(this.hero); this.hero = buildHero(this.W, w); this.hero.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.scene.add(this.hero); }
    if (part !== 'you') { this.drop(this.colt); this.colt = buildColt(this.W, w); this.scene.add(this.colt); } this.place();
  }
  place() { const c = this.tab === 'colt'; this.hero.position.set(c ? 0.95 : 0, 0, c ? -0.55 : 0); this.hero.visible = !c; this.colt.visible = c; }
  panel() {
    const el = this.el = document.createElement('div'); el.className = 'wr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Dressing room'); document.body.append(el); document.body.classList.add('in-wr'); this.fill();
    el.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; const [a, s, v] = b.dataset.w.split(':'); if (a === 'x') return this.close(); if (a === 'tab') { this.tab = s; this.turn = 0.35; this.place(); this.fill(); el.querySelector(`[data-w="tab:${s}"]`).focus(); return; } const g = journey.lock(s, v); if (!journey.open_(s, v)) { const m = el.querySelector('.wr-m'); m.textContent = `Locked. ${g.t}: ${g.p}`; return; } journey.put(s, v); this.build(this.tab); this.fill(); const f = el.querySelector(`[data-w="set:${s}:${v}"]`); f && f.focus({ preventScroll: true }); });
    let d = null; el.addEventListener('pointerdown', e => { if (e.target.closest('.wr-p')) return; d = e.clientX; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', e => { if (d == null) return; this.turn += (e.clientX - d) * 0.011; d = e.clientX; this.held = true; }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { d = null; });
    for (const k of ['keydown', 'keyup']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keyup') return; if (e.code === 'Escape') this.close(); else if (e.code === 'ArrowLeft') this.turn -= 0.3; else if (e.code === 'ArrowRight') this.turn += 0.3; else if (e.code === 'Tab') { const f = [...el.querySelectorAll('button')], a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });
    el.querySelector('button').focus({ preventScroll: true });
  }
  fill() {
    const w = journey.wear, top = this.el.querySelector('.wr-l'), y = top ? top.scrollTop : 0, same = this.was === this.tab; this.was = this.tab;
    const rows = Object.entries(SLOTS).filter(([k, s]) => s[0] === this.tab && !(k === 'beard' && w.figure === 'woman')).map(([k, [, name, opts]]) => `<div class="wr-r" role="group" aria-label="${esc(name)}"><b>${esc(name)}</b><div>${opts.map(([v, t]) => { const ok = journey.open_(k, v), c = dot(k, v); return `<button data-w="set:${k}:${v}" aria-pressed="${w[k] === v}" class="${ok ? '' : 'no'}"${ok ? '' : ` aria-label="${esc(t)}, locked"`}>${ok ? c ? `<i style="background:${c}"></i>` : '' : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}${esc(t)}</button>`; }).join('')}</div></div>`).join('');
    this.el.innerHTML = `<div class="wr-p"><div class="wr-h"><div class="jn-t"><button data-w="tab:you" aria-pressed="${this.tab === 'you'}">You</button><button data-w="tab:colt" aria-pressed="${this.tab === 'colt'}">Your colt</button></div><button class="go" data-w="x">Done</button></div><p class="wr-m" role="status">Drag the picture to turn. Goals unlock more.</p><div class="wr-l">${rows}<p class="ev-r">Clothes and gear are informed guesses from texts and finds. The coat of many colors, the gold and the fine trims are for fun.</p></div></div>`; if (same) this.el.querySelector('.wr-l').scrollTop = y;
  }
  render(r, dt) {
    this.t += dt; if (!this.held) this.turn += Math.sin(this.t * 0.5) * 0.0012; const w = innerWidth, h = innerHeight, wide = w > 760 || w > h * 1.1, P = this.el.querySelector('.wr-p').getBoundingClientRect(), vw = wide ? w - P.width : w, vh = wide ? h : h - P.height, colt = this.tab === 'colt';
    movePerson(this.hero.userData, this.t, 'stand'); poseHero(this.hero.userData, this.t, 'stand'); moveAnimal(this.colt.userData, this.t, 0, false); this.hero.rotation.y = this.turn; this.colt.rotation.y = this.turn - 1.1;
    const c = this.cam, tall = this.hero.userData.staff ? 2.12 : 2.0, half = Math.tan(c.fov * Math.PI / 360), need = colt ? Math.max(2.05 / half / 2, 1.95 / half / 2 / (vw / vh)) : Math.max(tall / half / 2, 1.15 / half / 2 / (vw / vh)), D = need * 1.06; c.position.set(0, colt ? 1.2 : 1.25, D); c.lookAt(0, colt ? 0.76 : 0.98, 0);
    const pr = r.getPixelRatio(); c.aspect = vw / vh; c.updateProjectionMatrix(); this.scene.fog.near = D + 1; this.scene.fog.far = D + 7;
    r.shadowMap.enabled = r.shadowMap.needsUpdate = true; r.setScissorTest(false); r.setViewport(0, 0, w, h); r.setClearColor('#cdbb9a', 1); r.clear(); r.setViewport(0, wide ? 0 : h - vh, vw, vh); r.setScissor(0, wide ? 0 : h - vh, vw, vh); r.setScissorTest(true); const e = r.toneMappingExposure, tm = r.toneMapping; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.render(this.scene, c); r.toneMapping = tm; r.toneMappingExposure = e; r.setScissorTest(false); r.setViewport(0, 0, w, h);
  }
  close() { if (this.over) return; this.over = true; this.el.remove(); document.body.classList.remove('in-wr'); this.scene.traverse(o => o.geometry && o.geometry.dispose()); for (const m of [...this.W.mats.values(), this.W.skinMat, this.W.hideMat, this.W.heroCloth]) m && m.dispose(); this.env.dispose(); this.sun.dispose(); this.done(); }
}
