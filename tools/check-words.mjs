// Checks that every line in src/jesus.js is word for word from the Christian Standard Bible.
// Usage: node --import ./tools/three-addons.mjs tools/check-words.mjs verses.json
// verses.json is {"Matt 13:3": "the verse", ...}, copied from an official CSB text. It is not kept here because the text is copyrighted.
import fs from 'fs';
globalThis.matchMedia = () => ({ matches: false }); globalThis.innerWidth = 1200;
const { PLACES } = await import('../src/jesus.js');
const V = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); let bad = 0, n = 0;
const flat = s => s.replace(/[“”]/g, '').replace(/\s+/g, ' ').trim();
for (const [site, p] of Object.entries(PLACES)) for (const [t, ref] of [...[p, ...p.with].flatMap(x => x.words), ...(p.also || []).filter(a => a.refs).flatMap(a => a.lines.map((l, i) => [l, a.refs[i]]))]) {
  n++; const m = ref.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?/), list = [];
  for (let i = +m[3]; i <= +(m[4] || m[3]); i++) list.push(V[`${m[1]} ${m[2]}:${i}`] || '?');
  const text = flat(list.join(' ')).toLowerCase();
  if (!text.includes(flat(t).toLowerCase())) { bad++; console.log('DIFFERENT', site, ref, '\n  ours :', t, '\n  Bible:', text); }
}
console.log(n, 'lines checked,', bad, 'different'); process.exit(bad ? 1 : 0);
