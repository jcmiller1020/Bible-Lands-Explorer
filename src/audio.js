// Original generative background music, played in the browser with the Web Audio API.
// It is inspired by instruments of the ancient Near East and Mediterranean (lyre, reed pipe,
// frame drum, drone). Nobody knows exactly how this music sounded, so it is an evocation, not a recording.

import { newContext, ready, loud } from './sound.js';

const STYLES = {
  israel:  { root: 146.83, scale: [0, 1, 4, 5, 7, 8, 10], bpm: 84, drum: 'x..t..t.x.t.....', lyre: 0.55, flute: 0.5, drone: 0.35, reed: false },
  lament:  { root: 130.81, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 58, drum: 'x.......x.......', lyre: 0.15, flute: 0.6, drone: 0.45, reed: false },
  desert:  { root: 146.83, scale: [0, 3, 5, 7, 10], bpm: 66, drum: 'x.......t...t...', lyre: 0.25, flute: 0.75, drone: 0.45, reed: false },
  canaan:  { root: 164.81, scale: [0, 1, 4, 5, 7, 8, 10], bpm: 96, drum: 'x.t.t.x.x.t.t...', lyre: 0.6, flute: 0.35, drone: 0.3, reed: true },
  egypt:   { root: 164.81, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 90, drum: 'x...t.s.x...t.s.', lyre: 0.7, flute: 0.35, drone: 0.25, reed: false },
  meso:    { root: 138.59, scale: [0, 2, 3, 5, 7, 8, 10], bpm: 76, drum: 'x.....t.x...t...', lyre: 0.75, flute: 0.25, drone: 0.35, reed: false },
  greek:   { root: 146.83, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 88, drum: 'x...t...x.t.t...', lyre: 0.7, flute: 0.45, drone: 0.15, reed: true },
};

export class Music {
  constructor() { this.ctx = null; this.on = false; this.style = 'israel'; this.cache = new Map(); this.duckLevel = 1; }
  check() { if (!this.ctx || this.ctx.state !== 'closed') return; clearInterval(this.timer); this.ctx = this.drone = this.gale = null; this.on = false; } // lost for good: begin again
  init() {
    this.check(); if (this.ctx) return;
    const c = this.ctx = newContext(); if (!c) return;
    this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
    this.bus = c.createGain(); this.bus.gain.value = 1;
    // small room reverb from a generated impulse
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const rev = c.createConvolver(); rev.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.32; const dry = c.createGain(); dry.gain.value = 0.8;
    this.bus.connect(dry); this.bus.connect(rev); rev.connect(wet); dry.connect(this.master); wet.connect(this.master);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
  }
  async start(style) {
    this.init(); if (!this.ctx) return false;
    loud(); if (!await ready(this.ctx)) return false;
    if (style) this.setStyle(style);
    if (this.on) return true;
    this.on = true; this.step = 0; this.next = this.ctx.currentTime + 0.1; this.phrase = null;
    this.startDrone();
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(0.32 * this.duckLevel, this.ctx.currentTime, 0.8);
    clearInterval(this.timer); this.timer = setInterval(() => this.schedule(), 90);
    return true;
  }
  stop() {
    if (!this.ctx || !this.on) return; this.on = false; clearInterval(this.timer);
    const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0, t, 0.3);
    setTimeout(() => { if (!this.on && this.ctx) this.stopDrone(); }, 1500);
  }
  wind(k) { // a rushing wind made from noise, k = how strong; silent when the sound is off
    if (!this.ctx || (!this.on && k)) return; const c = this.ctx, t = c.currentTime;
    if (!this.gale) { if (!k) return; const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 300; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(c.destination); n.start(); this.gale = { f, g, n }; }
    this.gale.g.gain.setTargetAtTime(k * (0.2 + 0.05 * Math.sin(t * 2.3)), t, 0.25); this.gale.f.frequency.setTargetAtTime(260 + 420 * k + 160 * Math.sin(t * 1.7), t, 0.3); if (!k) { const q = this.gale; this.gale = null; q.n.stop(t + 1.6); }
  }
  setStyle(s) {
    if (!STYLES[s] || s === this.style) return; this.style = s;
    if (this.on) { this.stopDrone(); this.startDrone(); this.phrase = null; }
  }
  duck(on) { this.duckLevel = on ? 0.35 : 1; if (this.ctx && this.on) this.master.gain.setTargetAtTime(0.32 * this.duckLevel, this.ctx.currentTime, 0.25); }
  get S() { return STYLES[this.style]; }
  freq(deg, oct = 0) { const sc = this.S.scale, n = sc.length; const o = Math.floor(deg / n); const i = ((deg % n) + n) % n; return this.S.root * Math.pow(2, (sc[i] + 12 * (o + oct)) / 12); }
  startDrone() {
    const c = this.ctx, S = this.S; if (!S.drone) return;
    const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.055 * S.drone, c.currentTime, 1.5);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 0.5;
    const oscs = [[S.root / 2, 'sawtooth', 0], [S.root / 2, 'sawtooth', 5], [S.root * 0.75, 'triangle', -3]].map(([f, t, d]) => { const o = c.createOscillator(); o.type = t; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(); return o; });
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    lp.connect(g); g.connect(this.bus);
    this.drone = { oscs: [...oscs, lfo], g };
  }
  stopDrone() { const d = this.drone; if (!d) return; this.drone = null; const t = this.ctx.currentTime; d.g.gain.setTargetAtTime(0, t, 0.4); setTimeout(() => d.oscs.forEach(o => { try { o.stop(); } catch (e) {} }), 2500); }
  pluckBuf(f) {
    const key = Math.round(f * 10); if (this.cache.has(key)) return this.cache.get(key);
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * 2.2), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    const N = Math.max(2, Math.round(sr / f));
    let last = 0; for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; last = last * 0.5 + r * 0.5; d[i] = last; }
    for (let i = N; i < len; i++) d[i] = 0.4985 * (d[i - N] + d[i - N + 1]);
    this.cache.set(key, b); return b;
  }
  pluck(t, f, v = 0.5) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.pluckBuf(f);
    const g = c.createGain(); g.gain.value = v * 0.55; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    const pan = c.createStereoPanner ? c.createStereoPanner() : null; if (pan) pan.pan.value = -0.25;
    s.connect(lp); lp.connect(g); (pan ? (g.connect(pan), pan) : g).connect(this.bus); s.start(t); s.stop(t + 2.2);
  }
  blow(t, f, dur, v = 0.5, grace) {
    const c = this.ctx, reed = this.S.reed;
    const o = c.createOscillator(); o.type = reed ? 'sawtooth' : 'sine'; o.frequency.setValueAtTime(grace || f, t); if (grace) o.frequency.setValueAtTime(f, t + 0.07);
    const vib = c.createOscillator(); vib.frequency.value = 5.2; const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6); vib.connect(vg); vg.connect(o.frequency);
    const g = c.createGain(); const peak = v * (reed ? 0.05 : 0.13);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.06); g.gain.setValueAtTime(peak, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur);
    let out = g;
    if (reed) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 0.9; o.connect(bp); bp.connect(g); }
    else o.connect(g);
    // breath
    const n = c.createBufferSource(); n.buffer = this.noise; const nb = c.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = f * 2; nb.Q.value = 2; const ng = c.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(v * 0.02, t + 0.05); ng.gain.linearRampToValueAtTime(0, t + dur); n.connect(nb); nb.connect(ng);
    const pan = c.createStereoPanner ? c.createStereoPanner() : null; if (pan) pan.pan.value = 0.3;
    (pan ? (out.connect(pan), ng.connect(pan), pan) : (ng.connect(this.bus), out)).connect(this.bus);
    o.start(t); vib.start(t); n.start(t, Math.random() * 0.5); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05); n.stop(t + dur + 0.05);
  }
  drum(t, kind) {
    const c = this.ctx;
    if (kind === 'x') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      const g = c.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.5);
    }
    const n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter();
    f.type = kind === 's' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 's' ? 6000 : kind === 'x' ? 400 : 1800; f.Q.value = 1;
    const g = c.createGain(); const v = kind === 'x' ? 0.08 : kind === 's' ? 0.05 : 0.11; const d = kind === 's' ? 0.18 : kind === 'x' ? 0.12 : 0.07;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(f); f.connect(g); g.connect(this.bus); n.start(t, Math.random() * 0.8); n.stop(t + d + 0.02);
  }
  schedule() {
    if (!this.on) return;
    const c = this.ctx, S = this.S, sixteenth = 60 / S.bpm / 4;
    while (this.next < c.currentTime + 0.35) {
      const t = this.next, st = this.step % 16, bar = Math.floor(this.step / 16);
      const d = S.drum[st]; if (d && d !== '.') this.drum(t + (Math.random() - 0.5) * 0.01, d);
      // lyre: a wandering pattern that leans on the root and fifth
      if (st % 2 === 0 && Math.random() < S.lyre * (st % 4 === 0 ? 0.9 : 0.45)) {
        this.ld = this.ld ?? 0; this.ld += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
        if (this.ld > 7) this.ld = 5; if (this.ld < -2) this.ld = 0;
        if (st === 0 && bar % 4 === 0) this.ld = 0;
        this.pluck(t, this.freq(this.ld, 0), 0.35 + Math.random() * 0.25);
        if (st === 0 && Math.random() < 0.5) this.pluck(t + 0.02, this.freq(this.ld - 3, 0), 0.25);
      }
      // reed flute phrases, with rests between them
      if (!this.phrase && st === 0 && Math.random() < S.flute) {
        const n = 3 + Math.floor(Math.random() * 5); let deg = 4 + Math.floor(Math.random() * 4); const notes = [];
        for (let i = 0; i < n; i++) { deg += [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]; notes.push([deg, [2, 2, 4, 4, 6, 8][Math.floor(Math.random() * 6)]]); }
        notes[notes.length - 1][0] = Math.random() < 0.5 ? 4 : 7; notes[notes.length - 1][1] = 8;
        this.phrase = { notes, i: 0, wait: 0 };
      }
      if (this.phrase) {
        const ph = this.phrase;
        if (ph.wait <= 0) {
          if (ph.i >= ph.notes.length) this.phrase = null;
          else { const [dg, len] = ph.notes[ph.i++]; const f = this.freq(dg, 1); this.blow(t, f, len * sixteenth * 0.95, 0.5, Math.random() < 0.3 ? this.freq(dg + 1, 1) : null); ph.wait = len; }
        }
        if (this.phrase) this.phrase.wait--;
      }
      this.next += sixteenth * (st % 2 ? 0.92 : 1.08); this.step++;
    }
  }
}

// Which music goes with each period and each 3D scene
export const PERIOD_MUSIC = { patriarchs: 'desert', exodus: 'egypt', monarchy: 'israel', kingdoms: 'israel', jesus: 'israel', church: 'greek' };
export const SCENE_MUSIC = { redsea: 'desert', memphis: 'egypt', goshen: 'desert', rameses: 'egypt', pithom: 'egypt', gethsemane: 'lament', golgotha: 'lament', galilee: 'israel', jerusalem: 'israel', iron: 'israel', judean: 'israel', nazareth: 'israel', bronze: 'canaan', camp: 'desert', tabernacle: 'desert', desert: 'desert', egypt: 'egypt', mesopotamia: 'meso', roman: 'greek', ephesus: 'greek', corinth: 'greek', athens: 'greek', rome: 'greek', jezreel: 'israel', shiloh: 'israel', ruthtown: 'israel', gibeah: 'israel', elah: 'israel', gath: 'canaan', engedi: 'desert', gilboa: 'lament', davidhebron: 'israel', davidcity: 'israel', gezer: 'israel', hazorgate: 'israel', tyre: 'canaan', ezion: 'desert', lachish: 'lament' };
