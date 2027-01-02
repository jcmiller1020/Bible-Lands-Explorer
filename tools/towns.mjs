// Lists the town tour narration and people's lines to record.
// Usage: node --import ./tools/three-addons.mjs tools/towns.mjs   (run `npm install` once first)
import fs from 'fs';
import { createTown, npcVoice } from '../src/scene.js';
import { SCENES, WHO } from '../src/cutscenes.js';
import { EVIDENCE, spoken } from '../src/evidence.js';
import { INTROS } from '../src/intros.js';
import { SCROLLS } from '../src/scrolls.js';
import { VERSES } from '../src/verses.js';
import { TEXT } from '../src/stands.js';
const here = p => new URL(p, import.meta.url);
globalThis.innerWidth = 1200; globalThis.innerHeight = 800; globalThis.matchMedia = () => ({ matches: false });
globalThis.window = { addEventListener(){}, removeEventListener(){} };
const q = () => ({ textContent:'', hidden:false, style:{}, addEventListener(){}, removeEventListener(){}, setPointerCapture(){}, getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}, setAttribute(){}, classList:{toggle(){}} });
const host = { innerHTML:'', classList:{toggle(){},add(){},remove(){}}, insertAdjacentHTML(){}, querySelector: q, querySelectorAll: () => [] };
new Function('window', fs.readFileSync(here('../src/content.js'), 'utf8'))(globalThis.window);
const B = globalThis.window.BLE, meta = JSON.parse(fs.readFileSync(here('../public/data/meta.json'), 'utf8'));
const COAST = new Set(['caesarea', 'joppa', 'tyre', 'zarephath', 'paphos', 'malta', 'ephesus', 'thessalonica', 'alexandria', 'patmos', 'eziongeber']);
const H = meta.holy; const inside = (lat, lon) => lat >= H.lat0 && lat <= H.lat1 && lon >= H.lon0 && lon <= H.lon1;
function greenAt(si) { if (inside(si.lat, si.lon)) return Math.max(0, Math.min(1, (si.lat - 30.9) / 1.6)) * (si.lon < 35.5 ? 1 : 0.55); if (si.lon > 38.5 || si.lat < 31) return 0.15; if (si.lat > 36) return 0.7; return 0.5; }
function seedOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const quotes = [], out = new Map(), add = (v, t, s) => out.set(v + '|' + t, { v, t, s: s || (v === 'af_sky' ? 1.08 : 0.96) });
for (const p of B.periods) for (const st of p.stops) {
  if (!st.scene) continue; const si = B.sites[st.site];
  const v = createTown(st.scene, { site: st.site, name: si.name, style: st.scene, era: p.id, seed: seedOf(st.site + p.id), green: greenAt(si), coast: COAST.has(st.site), cave: st.site === 'bethlehem' && p.id === 'jesus', jesus: p.id === 'jesus' ? st.site : '', canvas: q() }, host);
  for (const poi of v.W.pois) {
    add('af_heart', poi.title + '. ' + poi.text); if (poi.tryit) add('af_heart', poi.tryit[1]);
    for (const [t, ref, who] of poi.say || []) { quotes.push([st.site + ', ' + poi.title, t, ref]); add(who ? who[1] : 'am_michael', t, 0.88); }
  }
  for (const n of v.W.npcs) { if (n.animal || !n.name) continue; if (n.q) n.lines.forEach((t, i) => quotes.push([st.site + ', ' + n.name, t, n.refs[i]])); const vo = npcVoice(n); for (const l of (n.lines || ['Shalom!'])) add(vo.kv, l, n.him ? 0.88 : 0); }
}
for (const sc of SCENES) for (const sh of sc.shots) for (const [who, t, ref] of sh.say) { quotes.push(['scene: ' + sc.title, t, ref]); add(WHO[who].kv, t, who === 'jesus' ? 0.88 : 0.96); }
for (const d of Object.values(EVIDENCE)) for (const g of d.pages) { if (g.quote) quotes.push(['evidence: ' + g.t, ...g.quote]); for (const t of spoken(g)) add('af_heart', t); }
for (const s of SCROLLS) for (const [t, ref] of s.say) { quotes.push(['scroll: John ' + s.ch, t, ref]); add('af_heart', t); }
for (const [k, [t, ref]] of Object.entries(VERSES)) { quotes.push(['verse: ' + k, t, ref]); add('af_heart', t); }
for (const [t, x] of Object.values(TEXT)) add('af_heart', t + '. ' + x);
for (const l of Object.values(INTROS).flat()) add('af_heart', l);
const arr = [...out.values()];
fs.writeFileSync(here('towns.json'), JSON.stringify(arr));
fs.writeFileSync(here('quotes.json'), JSON.stringify(quotes)); // for check-words.mjs
console.log(arr.length, 'clips', arr.filter(a => a.v === 'af_heart').length, 'narration');
