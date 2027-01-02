// Checks that every line in src/jesus.js, and every quotation (q: true) in the other towns, is word for word from the Christian Standard Bible.
// Run tools/towns.mjs first: it writes the other towns' quotations to tools/quotes.json.
// Usage: node --import ./tools/three-addons.mjs tools/check-words.mjs verses.json
// verses.json is {"Matt 13:3": "the verse", ...}, copied from an official CSB text. It is not kept here because the text is copyrighted.
import fs from 'fs';
globalThis.matchMedia = () => ({ matches: false }); globalThis.innerWidth = 1200;
const { PLACES } = await import('../src/jesus.js');
const V = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); let bad = 0, n = 0;
const flat = s => s.replace(/[“”]/g, '').replace(/\s+/g, ' ').trim();
const Q = JSON.parse(fs.readFileSync(new URL('./quotes.json', import.meta.url), 'utf8')), SHORT = { Judges: 'Judg', '1 Samuel': '1 Sam', '2 Samuel': '2 Sam', '1 Kings': '1 Kgs', Psalm: 'Ps', Romans: 'Rom', '1 Corinthians': '1 Cor', Ephesians: 'Eph', Philippians: 'Phil', Genesis: 'Gen', Exodus: 'Exod', Numbers: 'Num', Deuteronomy: 'Deut', Joshua: 'Josh', '2 Kings': '2 Kgs', '2 Chronicles': '2 Chr', Esther: 'Esth', Proverbs: 'Prov', Isaiah: 'Isa', Jeremiah: 'Jer', Lamentations: 'Lam', Micah: 'Mic', Nahum: 'Nah', Matthew: 'Matt', Galatians: 'Gal', '1 Thessalonians': '1 Thess', '1 Timothy': '1 Tim', '2 Timothy': '2 Tim', Hebrews: 'Heb', Revelation: 'Rev' };
// only what is said aloud, leaving out tags such as 'Jesus told him'
const speech = s => flat(s.replace(/,”([^“”]*)\.\s*“/g, '. ').replace(/”([^“”]*)“/g, ' ').replace(/^[^“”]*“/, '').replace(/”[^“”]*$/, '')).replace(/— /g, '—').toLowerCase();
const all = [...Object.entries(PLACES).flatMap(([site, p]) => [...[p, ...p.with].flatMap(x => x.words), ...(p.also || []).filter(a => a.refs).flatMap(a => a.lines.map((l, i) => [l, a.refs[i]]))].map(w => [site, ...w])), ...Q];
for (const [site, t, ref] of all) {
  n++; const m = ref.match(/^(.+?) (\d+):(\d+)(?:-(\d+))?/), b = SHORT[m[1]] || m[1], list = [];
  for (let i = +m[3]; i <= +(m[4] || m[3]); i++) list.push(V[`${b} ${m[2]}:${i}`] || '?');
  const text = flat(list.join(' ')).toLowerCase().replace(/, (?:he replied|achish said to his servants|they said)([.,])/g, (_, c) => c === '.' ? '.' : ''); // leave out who is speaking
  const ours = flat(t).toLowerCase().replace(/[.,;!?—]+$/, '');
  if (!text.includes(ours) && !speech(list.join(' ')).includes(ours)) { bad++; console.log('DIFFERENT', site, ref, '\n  ours :', t, '\n  Bible:', text); }
}
console.log(n, 'lines checked,', bad, 'different'); process.exit(bad ? 1 : 0);
