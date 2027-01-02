// Finds clear, level, reachable spots for the working people in each town and writes them to src/trade-spots.js.
// Run it again after changing a town's layout or its list in src/trade-list.js:
//   node --import ./tools/three-addons.mjs tools/trades.mjs            (all towns, a few at a time)
//   node --import ./tools/three-addons.mjs tools/trades.mjs jesus:cana (only these towns; the others keep their spots)
import fs from 'fs';
import { spawn } from 'child_process';
import os from 'os';
const here = p => new URL(p, import.meta.url);
globalThis.innerWidth = 1200; globalThis.innerHeight = 800; globalThis.matchMedia = () => ({ matches: false });
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const q = () => ({ textContent: '', hidden: false, style: {}, addEventListener() {}, removeEventListener() {}, setPointerCapture() {}, getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }, setAttribute() {}, classList: { toggle() {} } });
const host = { innerHTML: '', classList: { toggle() {}, add() {}, remove() {} }, insertAdjacentHTML() {}, querySelector: q, querySelectorAll: () => [] };
const { WORK } = await import('../src/trade-list.js'), { SPOTS } = await import('../src/trade-spots.js');
const args = process.argv.slice(2), child = args[0] === '--child', keys = child ? args.slice(1) : args.length ? args : Object.keys(WORK);

if (!child) { // share the towns among a few workers
  const n = Math.min(Math.max(2, os.cpus().length), keys.length), out = { ...(args.length ? SPOTS : {}) };
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise(ok => { let s = ''; const p = spawn(process.execPath, ['--import', './tools/three-addons.mjs', here('trades.mjs').pathname, '--child', ...keys.filter((_, j) => j % n === i)], { cwd: here('..').pathname, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', d => s += d); p.on('close', () => { for (const l of s.split('\n')) if (l.startsWith('{')) Object.assign(out, JSON.parse(l)); else if (l) console.log(l); ok(); }); })));
  fs.writeFileSync(here('../src/trade-spots.js'), '// Written by tools/trades.mjs: [which one in the town’s list, x, z, turn, path for people who walk].\nexport const SPOTS = {\n' + Object.keys(WORK).filter(k => out[k]).map(k => `  '${k}': ${JSON.stringify(out[k])},`).join('\n') + '\n};\n');
  process.exit();
}

const { createTown } = await import('../src/scene.js'), { TRADES } = await import('../src/trades.js'), { SCENES, stageOf } = await import('../src/cutscenes.js'), { rng } = await import('../src/people.js');
new Function('window', fs.readFileSync(here('../src/content.js'), 'utf8'))(globalThis.window);
const B = globalThis.window.BLE, H = JSON.parse(fs.readFileSync(here('../public/data/meta.json'), 'utf8')).holy, COAST = new Set(['caesarea', 'joppa', 'tyre', 'zarephath', 'paphos', 'malta', 'ephesus', 'thessalonica', 'alexandria', 'patmos', 'eziongeber']);
const inside = (lat, lon) => lat >= H.lat0 && lat <= H.lat1 && lon >= H.lon0 && lon <= H.lon1;
const greenAt = si => inside(si.lat, si.lon) ? Math.max(0, Math.min(1, (si.lat - 30.9) / 1.6)) * (si.lon < 35.5 ? 1 : 0.55) : si.lon > 38.5 || si.lat < 31 ? 0.15 : si.lat > 36 ? 0.7 : 0.5;
const seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// doors and other places to keep clear: [x, z, how far]
const AVOID = { 'church:joppa': [[-9, 43, 9]], 'exodus:goshen': [[86, -38, 8]], 'exodus:sinai': [[2, 6, 16], [18, 6, 16], [33, 6, 16]], 'exodus:shiloh': [[34, -14, 14], [18, -14, 14], [2, -14, 14]], 'monarchy:shiloh': [[32, -18, 15], [18, -18, 15], [4, -18, 15]], 'monarchy:bethlehem': [[1, 36, 8]], 'monarchy:engedi': [[-52, 64, 14]], 'monarchy:hazor': [[-37, 6, 14]], 'kingdoms:babylon': [24, 32, 40, 48, 56, 64, 72, 80].map(z => [0, z, z === 24 ? 17 : 7]), 'kingdoms:susa': [[0, -12, 12]], 'monarchy:jerusalem': [[20, -160, 45]], 'monarchy:tyre': [[-14, 4, 16]], 'monarchy:gath': [[42, 44, 12]] };
// nobody sells, washes or plays in a holy place or a king’s house
const HOLY = /temple(?! gate)|\baltar|tent for god|god’s tent|house of the lord|calls samuel|jachin|bronze sea|ziggurat|moon god|house of atum|golden calf|standing stones|mesha stele|the ark goes|palace|king’s (house|cupbearer|feast)|hundred peoples|a hall with|burned|\bcave\b|corner of the robe|gate of darius|synagogue|church/i;
const seg = (x, z, [a, b], [c, d]) => { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)) : 0; return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); };

for (const key of keys) {
  const [era, site] = key.split(':'), st = B.periods.find(p => p.id === era).stops.find(s => s.site === site), si = B.sites[site];
  const W = createTown(st.scene, { site, name: si.name, style: st.scene, era, seed: seedOf(site + era), green: greenAt(si), coast: COAST.has(site), cave: false, jesus: era === 'jesus' ? site : '', canvas: q(), noTrades: true }, host).W, r = rng(seedOf(key) + 5), S = W.start, [g, ...list] = WORK[key], low = WORK[key].low ?? 1e9;
  // everything that stands between ankle and head height, in half-meter squares
  const full = new Set(), hard = new Set(), C = 0.5, cell = (x, z) => Math.floor(x / C) * 20011 + Math.floor(z / C), tops = new Map(), top = (x, z) => { const k = cell(x, z); let t = tops.get(k); if (t === undefined) tops.set(k, t = W.heightAt(x, z, 200)); return t; }, mark = (x, y, z) => { if (Math.abs(x - S.x) > 190 || Math.abs(z - S.z) > 190) return; const t = top(x, z); if (y > t + 0.22 && y < t + 2.6 || wet && y > t - 0.5 && y < t + 3) full.add(cell(x, z)); else if (y > t - 0.04 && y <= t + 0.22) hard.add(cell(x, z)); }; let wet = false;
  const people = new Set(W.npcs.map(n => n.mesh)), small = new Set((W.small || []).map(s => s.mesh)); W.scene.updateMatrixWorld(true);
  const visit = o => { if (people.has(o) || small.has(o)) return; if (o.isInstancedMesh) { const e = o.instanceMatrix.array; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const R = Math.min(1, o.geometry.boundingSphere.radius * 0.35); for (let i = 0; i < o.count; i++) { const x = e[i * 16 + 12], z = e[i * 16 + 14]; for (const a of [-R, 0, R]) for (const b of [-R, 0, R]) mark(x + a, top(x + a, z + b) + 0.5, z + b); } }
    else if (o.isMesh && !o.geometry.attributes.color) { const mt = o.material; wet = mt && mt.roughness <= 0.16 && !(mt.metalness > 0.3) && mt.color && mt.color.g > mt.color.r * 1.25; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, m = o.matrixWorld.elements; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (o.geometry.attributes.uv && Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 1200) { for (const c of o.children) visit(c); return; }
      const P = k => { const i = ix ? ix.getX(k) : k, x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
      for (let k = 0; k + 2 < n; k += 3) { const a = P(k), b = P(k + 1), c = P(k + 2), L = Math.max(Math.hypot(a[0] - b[0], a[2] - b[2], a[1] - b[1]), Math.hypot(a[0] - c[0], a[2] - c[2], a[1] - c[1]), Math.hypot(c[0] - b[0], c[2] - b[2], c[1] - b[1])), s = Math.max(1, Math.min(160, Math.ceil(L / 0.45))); for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, w = 1 - u - v; mark(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v); } } }
    for (const c of o.children) visit(c); };
  for (const o of W.scene.children) visit(o);
  // where a visitor can walk to from the start
  const reach = new Map(), K = (i, j) => i * 2003 + j, todo = [[0, 0, W.heightAt(S.x, S.z, 200)]]; reach.set(K(0, 0), todo[0][2]); const free = (x, z, y, rad = 0.45) => { const p = { x, z }; W.collide(p, rad, y); return Math.hypot(p.x - x, p.z - z) < 0.02; };
  while (todo.length) { const [i, j, y] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, k = K(I, J); if (reach.has(k) || Math.abs(I) > 180 || Math.abs(J) > 180) continue; const x = S.x + I, z = S.z + J, h = W.heightAt(x, z, y); if (Math.abs(h - y) > 0.9 || W.waterLevel != null && h < W.waterLevel + 0.15 || !free(x, z, h)) continue; reach.set(k, h); todo.push([I, J, h]); } }
  const ok = (x, z) => { const k = K(Math.round(x - S.x), Math.round(z - S.z)), h = reach.get(k); return h !== undefined && h < low && Math.abs(h - top(x, z)) < 0.6 && !full.has(cell(x, z)); };
  const holy = p => era !== 'jesus' && era !== 'church' ? HOLY.test(p.title) : /synagogue|temple of|altar/i.test(p.title), pois = W.pois.flatMap(p => [[p.x, p.z, holy(p) ? 13 : 5.6], ...(p.from ? [[...p.from, 2.2]] : []), ...(p.him ? [[...p.him, 3]] : [])]), lines = W.pois.filter(p => p.from).map(p => [p.from, [p.x, p.z]]), walks = W.npcs.filter(n => n.path).flatMap(n => n.path.map((a, i) => [a, n.path[(i + 1) % n.path.length]])), him = W.jesus && W.jesus.npc.mesh.position, acts = SCENES.filter(s => stageOf(W, s)).map(s => [s.at[0] + stageOf(W, s).ox, s.at[1] + stageOf(W, s).oz, 11]);
  const ahead = d => [S.x + Math.sin(S.yaw) * d, S.z + Math.cos(S.yaw) * d];
  const put = [], fits = (x, z, R, field, wide) => {
    if (wide < 3 && seg(x, z, [S.x, S.z], ahead(55)) < R + 1.5) return false; // leave the way in open
    if (Math.hypot(x - S.x, z - S.z) < R + 4 || him && Math.hypot(x - him.x, z - him.z) < R + 8) return false;
    for (const [a, b, d] of pois) if (Math.hypot(x - a, z - b) < R + d - (d === 5.6 ? 0.6 : 0)) return false; for (const [a, b, d] of acts) if (Math.hypot(x - a, z - b) < R + d) return false;
    for (const u of W.under || []) if (Math.abs(x - u.x) < u.hw + R + 1 && Math.abs(z - u.z) < u.hd + R + 7) return false; for (const [a, b, d] of AVOID[key] || []) if (Math.hypot(x - a, z - b) < R + d) return false;
    for (const l of lines) if (seg(x, z, ...l) < R + 0.4) return false; for (const l of walks) if (seg(x, z, ...l) < R + 0.6) return false;
    for (const n of W.npcs) if (!n.path && Math.hypot(n.mesh.position.x - x, n.mesh.position.z - z) < R + 0.9) return false; for (const p of put) if (Math.hypot(p.x - x, p.z - z) < R + p.R + 1.1) return false;
    let lo = 1e9, hi = -1e9; for (let a = -R - 0.6; a <= R + 0.6; a += 0.5) for (let b = -R - 0.6; b <= R + 0.6; b += 0.5) { const d = Math.hypot(a, b); if (d > R + 0.6) continue; if (!ok(x + a, z + b) || field && hard.has(cell(x + a, z + b))) return false; if (d < R) { const h = top(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    if (field && Math.abs(top(x, z) - W.gy(x, z)) > 0.1) return false; return hi - lo < (field ? 0.9 : 0.6) && hi - lo; };
  const wallNear = (x, z, R) => { let n = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = R + 2; if (!ok(x + Math.sin(a) * d, z + Math.cos(a) * d)) n++; } return n / 12; };
  const spots = W.pois.filter(p => !holy(p)).filter(p => reach.has(K(Math.round(p.x - S.x), Math.round(p.z - S.z))) || p.from).map(p => p.from || [p.x, p.z]).sort((a, b) => Math.hypot(a[0] - S.x, a[1] - S.z) - Math.hypot(b[0] - S.x, b[1] - S.z)), close = spots.filter(a => Math.hypot(a[0] - S.x, a[1] - S.z) < 85), anchors = [ahead(15), ahead(26), ...(close.length > 2 ? close : spots.slice(0, 5)), ahead(40)].filter(Boolean), out = []; let market = null;
  list.forEach((e, i) => { const name = (typeof e === 'string' ? e : e[0]), [t, kind] = name.split(':'); if (!TRADES[t]) return; const { r: R, field } = TRADES[t]; let best = null;
    for (const wide of [1, 1.8, 3.2]) { const near = kind && market ? [market] : i < 2 ? anchors.slice(0, 2) : wide > 1 ? anchors : [anchors[(i * 2) % anchors.length], anchors[(i * 2 + 1) % anchors.length], anchors[(i * 2 + 3) % anchors.length]];
      for (let k = 0; k < 2600; k++) { const A = near[k % near.length], a = r() * 6.283, d = (2 + r() * 17) * wide, x = A[0] + Math.sin(a) * d, z = A[1] + Math.cos(a) * d; if (!ok(x, z)) continue; const wn = kind || !field ? Math.min(0.5, wallNear(x, z, R)) * 9 : -wallNear(x, z, R) * 6, crowd = put.reduce((s, p) => s + Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 22), 0), score = -d * (kind && market ? 1 : 0.35) / wide + wn - (kind ? 0 : crowd * 4) + r() * 2; if (best && score <= best.score) continue; const slope = fits(x, z, R, field, wide); if (slope === false) continue; const sc = score - Math.max(0, slope - 0.12) * (field ? 14 : 34); if (best && sc <= best.score) continue; best = { x, z, R, score: sc, A }; } if (best) break; }
    if (!best) { console.log('no room:', key, name); return; } put.push(best); if (kind && !market) market = [best.x, best.z];
    // face the way a visitor comes from, choosing the most open side
    const to = Math.atan2(best.A[0] - best.x, best.A[1] - best.z); let rot = to, bs = -1e9; for (let n = 0; n < 16; n++) { const a = n / 16 * 6.283; let open = 0; for (let d = R + 0.8; d < R + 7; d += 0.8) { if (!ok(best.x + Math.sin(a) * d, best.z + Math.cos(a) * d)) break; open++; } const sc = open + Math.cos(a - to) * 2.6; if (sc > bs) { bs = sc; rot = a; } }
    out.push([i, +best.x.toFixed(1), +best.z.toFixed(1), +rot.toFixed(2)]); });
  list.forEach((e, i) => { const name = (typeof e === 'string' ? e : e[0]); if (TRADES[name.split(':')[0]]) return; let best = null; // people who walk to and fro
    for (let k = 0; k < 9000; k++) { const A = anchors[k % anchors.length], a = r() * 6.283, d = r() * 20, x = A[0] + Math.sin(a) * d, z = A[1] + Math.cos(a) * d, b = r() * 6.283, L = 12 + r() * 26, u = x + Math.sin(b) * L, v = z + Math.cos(b) * L; if (!ok(x, z) || !ok(u, v) || best && L < best.L) continue; const P = [[x, z], [u, v]]; if (put.some(p => p.path ? p.path.some(c => seg(...c, ...P) < 1.6) || P.some(c => seg(...c, ...p.path) < 1.6) : seg(p.x, p.z, ...P) < p.R + 0.7) || him && seg(him.x, him.z, ...P) < 7 || W.npcs.some(n => !n.path && seg(n.mesh.position.x, n.mesh.position.z, ...P) < 1) || acts.some(s => seg(s[0], s[1], ...P) < s[2])) continue; let good = true, y = top(x, z); for (let t = 0; t <= L && good; t += 0.4) { const X = x + (u - x) * t / L, Z = z + (v - z) * t / L, h = top(X, Z); for (const o of [-0.5, 0, 0.5]) if (!ok(X + Math.cos(b) * o, Z - Math.sin(b) * o)) good = false; if (Math.abs(h - y) > 0.45) good = false; y = h; } if (good) best = { L, path: P, x, z, R: 0.5 }; }
    if (!best) { console.log('no path:', key, name); return; } put.push(best); out.push([i, ...[best.x, best.z].map(n => +n.toFixed(1)), 0, best.path.map(p => p.map(n => +n.toFixed(1)))]); });
  console.log(JSON.stringify({ [key]: out }));
}
process.exit();
