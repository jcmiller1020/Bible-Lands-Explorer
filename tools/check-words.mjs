// Checks that every line in src/jesus.js is word for word from the World English Bible.
// Usage: get the text once with `npm pack world-english-bible` and unpack it, then
//        node --import ./tools/three-addons.mjs tools/check-words.mjs path/to/package/json
import fs from 'fs';
globalThis.matchMedia = () => ({ matches: false }); globalThis.innerWidth = 1200;
const { PLACES } = await import('../src/jesus.js');
const BOOK = { Matt: 'matthew', Mark: 'mark', Luke: 'luke', John: 'john' }, dir = process.argv[2]; let bad = 0, n = 0;
const flat = s => s.replace(/[“”]/g, '').replace(/\s+/g, ' ').trim();
for (const [site, p] of Object.entries(PLACES)) for (const [t, ref] of [p, ...p.with].flatMap(x => x.words)) {
  n++; const m = ref.match(/^(\w+) (\d+):(\d+)(?:-(\d+))?/), v = JSON.parse(fs.readFileSync(`${dir}/${BOOK[m[1]]}.json`, 'utf8'));
  const text = flat(v.filter(x => x.value && x.chapterNumber === +m[2] && x.verseNumber >= +m[3] && x.verseNumber <= +(m[4] || m[3])).map(x => x.value).join(' '));
  if (!text.includes(flat(t))) { bad++; console.log('DIFFERENT', site, ref, '\n  ours :', t, '\n  Bible:', text); }
}
console.log(n, 'lines checked,', bad, 'different'); process.exit(bad ? 1 : 0);
