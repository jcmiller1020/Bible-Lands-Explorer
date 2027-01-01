// Lists the map tour narration to record. Usage: node tools/stops.mjs
import fs from 'fs';
const here = p => new URL(p, import.meta.url);
globalThis.window = {}; const src = fs.readFileSync(here('../src/content.js'), 'utf8'); (new Function('window', src))(globalThis.window);
const B = globalThis.window.BLE;
const out = [];
for (const p of B.periods) p.stops.forEach((st, i) => { const si = B.sites[st.site]; out.push({ v: 'af_heart', t: `Stop ${i + 1}: ${si.name}. ${st.txt} ${st.see}` }); });
fs.writeFileSync(here('stops.json'), JSON.stringify(out));
console.log(out.length, out[0].t);
