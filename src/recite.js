// The verse game: read a passage that fits the place, practice it with words missing, then recite it from memory:
// say it aloud (where the browser can listen), type it, or build it word by word. The passages are in verses.js.
import { Panel, esc } from './panel.js';
import { VERSES } from './verses.js';
import { bar, levelOf } from './skills.js';
import { journey } from './journey.js';
import { listening } from './sound.js';
const plain = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
// the passage as words, each with the marks around it
export const wordsOf = t => t.replace(/—/g, '— ').split(/\s+/).filter(Boolean).map(s => { const m = s.match(/^([^A-Za-z]*)(.*?)([^A-Za-z]*)$/); return { a: m[1], w: m[2], z: m[3], k: plain(m[2]) }; });
const edits = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
const same = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && edits(a, b) <= (Math.max(a.length, b.length) >= 8 ? 2 : 1)); // small slips in spelling are fine
// which words of the passage were remembered, in order
export function compare(words, said) {
  const A = words.map(w => w.k), B = said.replace(/[—-]/g, ' ').split(/\s+/).map(plain).filter(Boolean), n = A.length, m = B.length, T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = same(A[i], B[j]) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const got = A.map(() => false); let i = 0, j = 0; while (i < n && j < m) { if (same(A[i], B[j]) && T[i][j] === T[i + 1][j + 1] + 1) { got[i] = true; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  const right = got.filter(Boolean).length; return { got, part: right / Math.max(n, Math.min(m, n * 1.4)) };
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DULL = new Set('the a an and of to in is it that for with on at by as be he his i you my me so or not was were are who him they their them will has had have this from'.split(' '));
const Ears = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export class Recite extends Panel {
  constructor(key, closed) { super('Learn a verse', 'gm', closed); this.key = key; [this.text, this.ref, this.why] = VERSES[key]; this.words = wordsOf(this.text); this.rounds = 0; this.step = 'read'; this.view(); }
  get known() { return journey.has('verse', this.key); }
  hush() { this.playing = null; journey.opt.stopSpeak && journey.opt.stopSpeak(); }
  view() {
    const lv = levelOf('memory', journey.xpOf('memory')), s = this.step, sp = journey.opt.speak && journey.opt.speak(); let b = '', f = '';
    if (s === 'read') { b = `<div class="jn-r"><p>${esc(this.text)}</p><cite>${esc(this.ref)} (CSB)</cite></div><p class="ev-r"><b>Why here?</b> ${esc(this.why)}</p><p>Read it aloud two or three times. Then practice with some words missing.</p>${this.known ? '<p class="gm-m yes">You have learned this one. Reciting it again keeps it fresh.</p>' : ''}`; f = `${sp ? '<button data-p="hear">Listen</button>' : ''}${this.known ? '<button data-p="recite">Recite it</button>' : ''}<button class="go" data-p="gap">Practice</button>`; }
    else if (s === 'gap') { b = `<h3 tabindex="-1">Fill in the missing words</h3><div class="jn-r"><p class="rc-t">${this.words.map((w, i) => `<span>${esc(w.a)}${this.hole.includes(i) ? this.hole.indexOf(i) < this.at ? `<mark>${esc(w.w)}</mark>` : `<u class="${this.hole.indexOf(i) === this.at ? 'on' : ''}" aria-label="missing word">${'&nbsp;'.repeat(Math.max(4, w.w.length * 2))}</u>` : esc(w.w)}${esc(w.z)}</span>`).join(' ')}</p><cite>${esc(this.ref)} (CSB)</cite></div><p class="gm-m ${this.mood || ''}" role="status">${esc(this.say || 'Tap the word that fits the marked space.')}</p><div class="rc-b">${this.bank.map((w, i) => w == null ? '' : `<button data-p="w:${i}">${esc(w)}</button>`).join('')}</div>`; }
    else if (s === 'ready') { b = `<h3 tabindex="-1">Well done</h3><p>${this.rounds < 2 ? 'Practice once more with more words missing, or recite it now.' : 'Now recite it from memory.'}</p>${bar('memory', journey.xpOf('memory'))}`; f = `<button data-p="read">Read it again</button><button ${this.rounds < 2 ? '' : 'class="go" '}data-p="gap">Practice more</button><button ${this.rounds < 2 ? '' : ''}class="go" data-p="recite">Recite it</button>`; if (this.rounds >= 2) f = f.replace('class="go" data-p="gap"', 'data-p="gap"'); }
    else if (s === 'recite') b = `<h3 tabindex="-1">${esc(this.ref)}</h3><p>Recite it from memory. How would you like to do it?</p><div class="rc-o">${Ears ? '<button data-p="say"><b>Say it aloud</b><span>Your device listens and writes down your words. 30 XP</span></button>' : ''}<button data-p="type"><b>Type it</b><span>Capital letters, commas and small spelling slips don’t count. 30 XP</span></button><button data-p="build"><b>Build it word by word</b><span>Pick the next word each time. 15 XP</span></button></div>${Ears ? '<p class="ev-r">If you say it aloud, your browser may send the sound to its maker (such as Apple or Google) to turn it into words. This site does not keep it.</p>' : ''}`;
    else if (s === 'type') { b = `<h3 tabindex="-1">${esc(this.ref)}</h3><label class="rc-l">Type the verse from memory<textarea rows="5" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false"></textarea></label>`; f = '<button data-p="recite">Back</button><button class="go" data-p="done">Check</button>'; }
    else if (s === 'say') { b = `<h3 tabindex="-1">${esc(this.ref)}</h3><p class="gm-m" role="status">${esc(this.say)}</p><div class="jn-r rc-h"><p>${esc(this.heard || '…')}</p></div>`; f = '<button data-p="recite">Back</button><button class="go" data-p="done">I’m finished</button>'; }
    else if (s === 'build') { const so = this.words.slice(0, this.at).map((w, i) => `${esc(w.a)}${this.slips.has(i) ? `<u class="no">${esc(w.w)}</u>` : esc(w.w)}${esc(w.z)}`).join(' '); b = `<h3 tabindex="-1">${esc(this.ref)}</h3><div class="jn-r"><p class="rc-t">${so}${so ? ' ' : ''}<u class="on">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u></p></div><p class="gm-m ${this.mood || ''}" role="status">${esc(this.say || 'Which word comes next?')}</p><div class="rc-b">${this.bank.map((w, i) => `<button data-p="w:${i}">${esc(w)}</button>`).join('')}</div>`; }
    else { const r = this.res, pct = Math.round(r.part * 100); b = `<h3 tabindex="-1">${r.pass ? pct === 100 ? 'Every word!' : 'Well done' : 'Almost there'}</h3><p>${pct}% of the words right.${r.pass ? ` +${r.xp} XP.${r.up ? ` Level ${r.up}!` : ''}${r.first ? ' This verse is now in your profile.' : ''}` : ' You need 80%. The words you missed are marked. Practice once more and try again.'}</p><div class="jn-r"><p class="rc-t">${this.words.map((w, i) => `<span>${esc(w.a)}${r.got[i] ? esc(w.w) : `<u class="no">${esc(w.w)}</u>`}${esc(w.z)}</span>`).join(' ')}</p><cite>${esc(this.ref)} (CSB)</cite></div>${bar('memory', journey.xpOf('memory'))}`; f = `<button data-p="read">Read it again</button><button data-p="recite">Recite again</button>${r.pass ? '<button class="go" data-p="x">Done</button>' : '<button class="go" data-p="gap">Practice</button>'}`; }
    this.frame('Learn a verse', `Scripture memory: level ${lv.n} · ${lv.rank}`, b, f); const t = this.$('textarea'); if (t) t.focus(); else if (this.last !== s) { const h = this.$('h3') || this.$('.go'); h && h.focus({ preventScroll: true }); } else if (s === 'gap' || s === 'build') { const x = this.$('.rc-b button'); x && x.focus({ preventScroll: true }); } this.last = s; const on = this.$('u.on'); if (on) { const B = this.$('.ev-b'), d = on.getBoundingClientRect().bottom - B.getBoundingClientRect().bottom; if (d > -20 || s === 'build' && d > -160) B.scrollTop = B.scrollHeight; }
  }
  gaps() { // about a third of the words the first time, more than half after that
    const full = this.words.map((w, i) => i).filter(i => this.words[i].k), good = full.filter(i => !DULL.has(this.words[i].k)), want = Math.max(2, Math.round(full.length * (this.rounds ? 0.58 : 0.3))), pick = shuffle([...good]).slice(0, want); if (pick.length < want) pick.push(...shuffle(full.filter(i => !pick.includes(i))).slice(0, want - pick.length));
    this.hole = pick.sort((a, b) => a - b); this.at = 0; this.bank = shuffle(this.hole.map(i => this.words[i].w)); this.say = this.mood = ''; this.step = 'gap'; this.view();
  }
  choices() { const a = this.words[this.at].w, seen = new Set([plain(a)]), o = [a]; for (const w of shuffle(this.words.slice(this.at + 1).concat(this.words))) { if (o.length >= 6) break; if (w.k && !seen.has(w.k)) { seen.add(w.k); o.push(w.w); } } this.bank = shuffle(o); }
  pick(i) {
    const w = this.bank[i], build = this.step === 'build', a = this.words[build ? this.at : this.hole[this.at]]; if (w == null) return;
    if (plain(w) !== a.k) { this.say = `Not “${w}.” Try another.`; this.mood = 'no'; if (build) { this.slips.add(this.at); this.bank.splice(i, 1); } this.view(); return; }
    this.say = this.mood = ''; if (build) { do this.at++; while (this.at < this.words.length && !this.words[this.at].k); if (this.at >= this.words.length) { const got = this.words.map((_, k) => !this.slips.has(k)); return this.score({ got, part: got.filter(Boolean).length / got.length }, 15); } this.choices(); return this.view(); }
    this.bank[i] = null; this.at++; if (this.at >= this.hole.length) { this.rounds++; if (this.rounds < 3) journey.addXp('memory', 5); this.step = 'ready'; } this.view();
  }
  score(r, worth) { const pass = r.part >= 0.8; this.res = { ...r, pass }; if (pass) { const first = journey.note('verse', this.key); this.res.first = first; this.res.xp = first ? worth : Math.round(worth / 3); this.res.up = journey.addXp('memory', this.res.xp); } this.step = 'result'; this.view(); }
  listen() {
    this.hush(); this.heard = ''; this.kept = ''; this.say = 'Listening… say the verse.'; this.step = 'say'; this.view(); const R = this.ears = new Ears(); R.lang = 'en-US'; R.interimResults = true; R.continuous = true;
    R.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript + ' '; this.heard = (this.kept + ' ' + t).trim(); const p = this.$('.rc-h p'); if (p) p.textContent = this.heard; };
    R.onerror = e => { if (this.ears !== R || e.error === 'aborted') return; const m = this.$('.gm-m'), t = e.error === 'no-speech' ? 'I did not hear anything. Go back and try again.' : 'This device could not listen. You can type the verse instead.'; this.failed = true; if (m) { m.textContent = t; m.className = 'gm-m no'; } };
    R.onend = () => { if (this.ears !== R || this.failed) return; this.kept = this.heard; try { R.start(); } catch (e) {} }; // some phones stop after each pause
    this.failed = false; listening(true); try { R.start(); } catch (e) { R.onerror({ error: 'start' }); }
  }
  deaf() { const R = this.ears; this.ears = null; if (R) try { R.stop(); } catch (e) {} listening(false); }
  async hear() { const b = this.$('[data-p=hear]'), sp = journey.opt.speak(); if (this.playing) { this.hush(); b.textContent = 'Listen'; return; } const me = this.playing = {}; b.textContent = 'Stop'; await sp(this.text); if (this.playing === me) { this.playing = null; if (b.isConnected) b.textContent = 'Listen'; } }
  press(a) {
    if (a === 'x') return this.close(); if (a === 'hear') return this.hear(); this.hush(); if (a.startsWith('w:')) return this.pick(+a.slice(2)); if (a === 'gap') return this.gaps(); if (a === 'say') return this.listen();
    if (a === 'done') { const typed = this.step === 'type', t = typed ? this.$('textarea').value : this.heard || ''; if (!t.trim()) { if (typed) this.$('textarea').focus(); return; } this.deaf(); return this.score(compare(this.words, t), 30); } this.deaf();
    if (a === 'build') { this.at = 0; this.slips = new Set(); this.say = this.mood = ''; this.choices(); } this.step = a; this.view();
  }
  end() { this.hush(); this.deaf(); }
}
