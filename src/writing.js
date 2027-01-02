// The writing game: first every letter of the alphabet (trace it, then write it without help), then longer and longer words from the Bible.
// The letters and the judge are in glyphs.js. Experience and what you have learned are kept by journey.js.
import { Panel, esc } from './panel.js';
import { ABC, BOX, letter, strokes, ink, word, onLine, covered, judge } from './glyphs.js';
import { bar, levelOf } from './skills.js';
import { journey } from './journey.js';
// [as written, how to say it, what it means, a verse that uses it in this form], short to long
export const WORDS = {
  hebrew: [
    ['אב', 'av', 'father', 'Malachi 1:6'], ['אם', 'em', 'mother', 'Genesis 3:20'], ['בן', 'ben', 'son', 'Genesis 17:19'], ['אל', 'el', 'God', 'Genesis 14:18'], ['לב', 'lev', 'heart', 'Psalm 51:10'], ['שם', 'shem', 'name', 'Proverbs 22:1'],
    ['אור', 'or', 'light', 'Genesis 1:3'], ['טוב', 'tov', 'good', 'Genesis 1:31'], ['מים', 'mayim', 'water', 'Genesis 1:6'], ['בית', 'bayit', 'house', '2 Samuel 7:11'], ['מלך', 'melekh', 'king', '1 Samuel 8:5'], ['דוד', 'David', 'David', '1 Samuel 16:13'], ['משה', 'Moshe', 'Moses', 'Exodus 2:10'], ['כהן', 'kohen', 'priest', 'Genesis 14:18'], ['ספר', 'sefer', 'scroll, book', 'Deuteronomy 31:26'], ['אמת', 'emet', 'truth', 'Psalm 119:160'], ['חסד', 'hesed', 'faithful love', 'Hosea 6:6'],
    ['שלום', 'shalom', 'peace', 'Numbers 6:26'], ['תורה', 'torah', 'teaching, law', 'Deuteronomy 33:4'], ['ברוך', 'barukh', 'blessed', 'Psalm 118:26'], ['נביא', 'navi', 'prophet', 'Deuteronomy 18:15'], ['משפט', 'mishpat', 'justice', 'Micah 6:8'],
    ['ישראל', 'Yisrael', 'Israel', 'Deuteronomy 6:4'], ['אברהם', 'Avraham', 'Abraham', 'Genesis 17:5'], ['אלהים', 'Elohim', 'God', 'Genesis 1:1'], ['אמונה', 'emunah', 'faithfulness', 'Deuteronomy 32:4'], ['ירושלם', 'Yerushalayim', 'Jerusalem', 'Psalm 122:6'], ['בראשית', 'bereshit', 'in the beginning', 'Genesis 1:1'],
    ['יהי אור', 'yehi or', 'let there be light', 'Genesis 1:3'], ['עיר דוד', 'ir David', 'the city of David', '2 Samuel 5:7'], ['בית לחם', 'bet lehem', 'Bethlehem', 'Micah 5:2'], ['חסד ואמת', 'hesed ve-emet', 'faithful love and truth', 'Psalm 25:10'], ['שמע ישראל', 'shema Yisrael', 'hear, Israel', 'Deuteronomy 6:4'], ['בראשית ברא אלהים', 'bereshit bara Elohim', 'in the beginning God created', 'Genesis 1:1'],
  ],
  greek: [
    ['εν', 'en', 'in', 'John 1:1'], ['φως', 'phos', 'light', 'John 8:12'], ['ζωη', 'zoe', 'life', 'John 14:6'], ['θεος', 'theos', 'God', 'John 1:1'], ['υιος', 'huios', 'son', 'Matthew 3:17'], ['οδος', 'hodos', 'way, road', 'John 14:6'],
    ['λογος', 'logos', 'word', 'John 1:1'], ['αγαπη', 'agape', 'love', '1 Corinthians 13:13'], ['χαρις', 'charis', 'grace', '2 Corinthians 12:9'], ['ελπις', 'elpis', 'hope', '1 Corinthians 13:13'], ['πιστις', 'pistis', 'faith', '1 Corinthians 13:13'], ['κυριος', 'kyrios', 'Lord', 'Philippians 2:11'], ['ιησους', 'Iesous', 'Jesus', 'John 11:35'], ['ειρηνη', 'eirene', 'peace', 'Philippians 4:7'], ['πνευμα', 'pneuma', 'spirit', 'John 4:24'],
    ['χριστος', 'Christos', 'Christ, Messiah', 'Matthew 16:16'], ['αληθεια', 'aletheia', 'truth', 'John 14:6'], ['σταυρος', 'stauros', 'cross', '1 Corinthians 1:17'], ['εκκλησια', 'ekklesia', 'church, assembly', 'Acts 9:31'], ['αναστασις', 'anastasis', 'resurrection', 'John 11:25'], ['ευαγγελιον', 'euangelion', 'good news', 'Romans 1:16'],
    ['εγω ειμι', 'ego eimi', 'I am', 'John 8:12'], ['ιησους χριστος', 'Iesous Christos', 'Jesus Christ', 'Hebrews 13:8'], ['κυριος ιησους χριστος', 'kyrios Iesous Christos', 'Jesus Christ is Lord', 'Philippians 2:11'], ['ο θεος αγαπη εστιν', 'ho theos agape estin', 'God is love', '1 John 4:8'],
  ],
};
const ABOUT = { hebrew: 'These are the square letters still used today. They were in use by the time of Jesus. In the days of David and the kings, Hebrew was written in an older script. Hebrew reads from right to left.', greek: 'These are the small letters printed in Greek New Testaments today. In Paul’s day scribes wrote in capital letters, with no accents and few spaces. Here the accents are left out too.' };
const NAME = { hebrew: 'Hebrew', greek: 'Greek' };

export class Writing extends Panel {
  constructor(lang, why, closed) {
    super(`Write ${NAME[lang]}`, 'gm', closed); this.l = lang; this.why = why; this.A = ABC[lang]; this.next(); this.view();
  }
  all() { return [...this.A.first, ...this.A.last]; }
  knows(c) { return journey.has(this.l, c); }
  // what to write next: the first letter you have not written, then the first word, then an old word again
  next() {
    const c = this.all().find(c => !this.knows(c)); if (c) return this.start(c); const W = WORDS[this.l], i = W.findIndex(w => !journey.has(this.l + '-word', w[0])); this.start(W[i >= 0 ? i : Math.max(0, W.length - 1 - Math.floor(Math.random() * 12))]);
  }
  start(t) { this.w = Array.isArray(t) ? t : null; this.text = this.w ? [...this.w[0]] : [t]; this.at = 0; this.helped = false; this.free = !!this.w; this.fresh = this.w ? !journey.has(this.l + '-word', this.w[0]) : !this.knows(t); this.wipe(); this.won = null; this.say = this.w ? 'Write each letter of the word.' : 'Follow the dots in order.'; this.mood = ''; }
  wipe() { this.lines = []; this.now = null; this.anim = 0; clearTimeout(this.demo); }
  get c() { return this.text[this.at]; }
  view(list) {
    const l = this.l, lv = levelOf(l, journey.xpOf(l)), learned = this.all().filter(c => this.knows(c)).length, sub = `Level ${lv.n} · ${lv.rank}`;
    if (list) {
      const ws = WORDS[l]; this.frame(`Write ${NAME[l]}`, sub, `${bar(l, journey.xpOf(l))}<h4>Letters</h4><div class="gm-l">${(this.A.rtl ? this.all() : this.all()).map(c => `<button data-p="to:${c}" class="${this.knows(c) ? 'ok' : ''}" aria-label="${esc(letter(l, c)[0])}${this.knows(c) ? ', learned' : ''}">${word(l, c, 44)}<small>${esc(letter(l, c)[0])}</small></button>`).join('')}</div><h4>Words</h4>${learned < this.all().length ? '<p>Write every letter once to open the words.</p>' : `<div class="gm-w">${ws.map((w, i) => `<button data-p="word:${i}" class="${journey.has(l + '-word', w[0]) ? 'ok' : ''}">${word(l, w[0], 30)}<small>${esc(w[2])}</small></button>`).join('')}</div>`}<p class="ev-r">${ABOUT[l]}</p>`, '<button class="go" data-p="play">Keep writing</button>'); this.cv = null; this.$('.go').focus(); return;
    }
    const L = letter(l, this.c === ' ' ? 'א' : this.c), w = this.w, n = this.all().indexOf(this.c);
    const info = w ? `<div class="gm-n"><div class="gm-t" aria-label="${esc(w[1])}">${word(l, w[0], 62, 'currentColor', i => i > this.at || (i === this.at && !this.won))}</div><b>${esc(w[1])}</b><span>${esc(w[2])} · ${esc(w[3])}</span></div>` : `<div class="gm-n"><div class="gm-t">${l === 'greek' && !this.won && !this.free ? '' : ''}${word(l, this.c, 62)}</div><b>${esc(L[0])}${L[4] ? ` <small>(capital ${esc(L[4])})</small>` : ''}</b><span>${L[1].startsWith('silent') ? 'Silent' + esc(L[1].slice(6)) : 'Sounds like: ' + esc(L[1])}</span></div>`;
    const foot = this.won ? '<button data-p="list">Letters and words</button><button class="go" data-p="next">Next</button>' : `<button data-p="list">Letters</button><button data-p="clear">Clear</button><button data-p="show">Show me</button>${this.free ? '<button class="go" data-p="check">Check</button>' : ''}`;
    this.frame(`Write ${NAME[l]}`, sub, `<div class="gm-g"><div>${info}<p class="gm-m ${this.mood}" role="status">${esc(this.say)}</p>${this.won ? `<div class="gm-x">${bar(l, journey.xpOf(l))}</div>` : `<p class="gm-tip">${esc(w ? `Letter ${this.text.slice(0, this.at + 1).filter(c => c !== ' ').length} of ${this.text.filter(c => c !== ' ').length}: ${L[0]}` : L[3])}</p>`}</div><canvas class="gm-c" role="img" aria-label="Writing box. Draw ${esc(L[0])} with your finger, a pen or the mouse."></canvas></div>${w ? '' : `<p class="ev-r gm-o">Letter ${n + 1} of ${this.all().length}. ${learned} learned.</p>`}`, foot);
    this.cv = this.$('canvas'); this.bind(); this.size(); const f = this.$('.ev-f .go') || this.$('.ev-f button'); if (this.won || !this.el.contains(document.activeElement)) f.focus({ preventScroll: true });
  }
  // only the words change, so the picture stays where it is while you draw
  tell(t, mood = '') { this.say = t; this.mood = mood; const m = this.$('.gm-m'); if (m) { m.textContent = t; m.className = 'gm-m ' + mood; } }
  size() { const c = this.cv, r = c.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); c.width = Math.round(r.width * d); c.height = Math.round(r.width * BOX[1] / BOX[0] * d); this.draw(); }
  bind() {
    const c = this.cv, at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BOX[0], (e.clientY - r.top) / r.height * BOX[1]]; };
    c.addEventListener('pointerdown', e => { if (this.won || this.now || this.wait) return; e.preventDefault(); this.anim = 0; clearTimeout(this.demo); try { c.setPointerCapture(e.pointerId); } catch (x) {} this.pid = e.pointerId; this.now = [at(e)]; this.draw(); });
    c.addEventListener('pointermove', e => { if (!this.now || e.pointerId !== this.pid) return; for (const q of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const p = at(q), z = this.now[this.now.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.7) this.now.push(p); } this.draw(); });
    for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { if (this.now && e.pointerId === this.pid) { const s = this.now; this.now = null; this.stroke(s); } });
    this.onSize ||= () => this.cv && this.size(); removeEventListener('resize', this.onSize); addEventListener('resize', this.onSize);
  }
  stroke(s) {
    const { l, c } = this; if (s.length < 2 || Math.hypot(...[0, 1].map(k => Math.max(...s.map(p => p[k])) - Math.min(...s.map(p => p[k])))) < 5) { this.draw(); return; }
    if (this.free) { this.lines.push(s); if (judge(l, c, this.lines).ok && covered(l, c, this.lines).length) return this.right(); this.draw(); return; }
    if (!onLine(l, c, s)) { this.bad = s; this.draw(); this.tell('That line left the letter. Try that line again.', 'no'); setTimeout(() => { this.bad = null; if (this.cv) this.draw(); }, 650); return; }
    this.lines.push(s); const k = covered(l, c, this.lines), left = k.filter(v => v < 0.87).length; if (!left) return this.right(); this.draw(); this.tell(k.length > 1 ? `Good. ${left} more ${left > 1 ? 'lines' : 'line'} to go.` : 'Good. Finish the line.', 'yes');
  }
  check() {
    if (!this.lines.length) return this.tell('Draw the letter in the box first.'); const j = judge(this.l, this.c, this.lines); if (j.ok) return this.right(); const n = letter(this.l, this.c)[0];
    this.helped = true; this.free = false; this.wipe(); this.say = j.like ? `That looks more like ${letter(this.l, j.like)[0].toLowerCase()}. Here is ${n.toLowerCase()} again. Trace it.` : `Not quite ${n.toLowerCase()} yet. Here it is again. Trace it.`; this.mood = 'no'; this.view();
  }
  right() {
    const traced = !this.free; this.lines = []; this.neat = 1; this.draw();
    if (!this.w) {
      if (traced && !this.again) { this.again = true; this.pause(() => { this.free = true; this.neat = 0; this.say = this.helped ? 'Now try again without the dots.' : 'Well done. Now write it without help.'; this.mood = 'yes'; this.view(); }); return; }
      const c = this.c, first = journey.note(this.l, c), up = journey.addXp(this.l, first ? 10 : 3), full = this.all().every(x => this.knows(x)); this.again = false; this.won = true;
      this.say = (first ? `You wrote ${letter(this.l, c)[0].toLowerCase()}! +10 XP.` : `Right again. +3 XP.`) + (up ? ` Level ${up}!` : '') + (first && full ? ' You know every letter. Now come the words.' : first && c === this.A.first[this.A.first.length - 1] ? (this.l === 'hebrew' ? ' That is all 22. Five letters change shape at the end of a word. They come next.' : ' That is all 24. Sigma changes shape at the end of a word. That comes next.') : ''); this.mood = 'yes'; this.pause(() => this.view()); return;
    }
    do this.at++; while (this.text[this.at] === ' ');
    if (this.at < this.text.length) { this.free = true; this.pause(() => { this.neat = 0; this.say = 'Good. Next letter.'; this.mood = 'yes'; this.view(); }, 380); return; }
    const n = this.text.filter(c => c !== ' ').length, first = journey.note(this.l + '-word', this.w[0]), gain = first ? n * 5 : n * 2, up = journey.addXp(this.l, gain); this.at = this.text.length - 1; this.won = true; this.say = `You wrote “${this.w[2]}.” +${gain} XP.${up ? ` Level ${up}!` : ''}`; this.mood = 'yes'; this.pause(() => this.view());
  }
  pause(f, t = 620) { this.wait = setTimeout(() => { this.wait = 0; if (!this.over) f(); }, t); }
  draw() {
    const c = this.cv; if (!c) return; const g = c.getContext('2d'), k = c.width / BOX[0], l = this.l; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#f4e8c9'; g.fillRect(0, 0, 100, BOX[1]);
    g.strokeStyle = 'rgba(130,90,40,.33)'; g.lineWidth = 0.5; for (const y of l === 'hebrew' ? [20, 83] : [37, 79]) { g.beginPath(); g.moveTo(5, y); g.lineTo(95, y); g.stroke(); }
    const S = strokes(l, this.c), inkC = '#2b1d10'; if (this.neat || this.won) { g.strokeStyle = this.won ? '#7a4d08' : inkC; for (const s of S) ink(g, l, s); return; }
    if (!this.free) { g.strokeStyle = '#dcc08c'; for (const s of S) ink(g, l, s, 1.15); }
    g.strokeStyle = inkC; for (const s of this.lines) ink(g, l, s); if (this.now) ink(g, l, this.now); if (this.bad) { g.strokeStyle = '#b3261e'; ink(g, l, this.bad, 0.7); }
    if (this.anim) { let n = this.anim; g.strokeStyle = '#2f5f9a'; for (const s of S) { if (n <= 0) break; ink(g, l, s.slice(0, Math.max(1, Math.round(n)))); n -= s.length + 9; } return; }
    if (!this.free && !this.now) { const K = covered(l, this.c, this.lines), next = K.findIndex(v => v < 0.87); S.forEach((s, i) => { if (K[i] >= 0.87) return; const p = s[0], q = s[Math.min(7, s.length - 1)], on = i === next, a = Math.atan2(q[1] - p[1], q[0] - p[0]); g.globalAlpha = on ? 1 : 0.45; g.strokeStyle = g.fillStyle = '#9c2f26'; g.lineWidth = 1.1; if (on) { const e = [p[0] + Math.cos(a) * 15, p[1] + Math.sin(a) * 15]; g.beginPath(); g.moveTo(...p); g.lineTo(...e); g.stroke(); g.beginPath(); g.moveTo(e[0] + Math.cos(a) * 3.5, e[1] + Math.sin(a) * 3.5); g.lineTo(e[0] + Math.cos(a + 2) * 3, e[1] + Math.sin(a + 2) * 3); g.lineTo(e[0] + Math.cos(a - 2) * 3, e[1] + Math.sin(a - 2) * 3); g.fill(); } g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 5.6px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, p[0], p[1] + 0.3); g.globalAlpha = 1; }); }
  }
  show() { // write it slowly in blue
    this.lines = []; this.anim = 1; const total = strokes(this.l, this.c).reduce((s, x) => s + x.length + 9, 0), step = () => { if (!this.cv || this.over) return; this.anim += 1.5; this.draw(); if (this.anim < total) this.demo = setTimeout(step, 22); else this.demo = setTimeout(() => { this.anim = 0; this.draw(); }, 900); }; clearTimeout(this.demo); step(); if (this.free) this.helped = true;
  }
  press(a) {
    if (a === 'x') return this.close(); if (this.wait) return; if (a === 'list') return this.view(true); if (a === 'next') { this.neat = 0; this.next(); return this.view(); } if (a === 'play') { this.neat = 0; if (this.won) this.next(); return this.view(); }
    if (a === 'clear') { this.wipe(); this.draw(); return this.tell(this.free ? 'Write it in the box.' : 'Follow the dots in order.'); } if (a === 'show') return this.show(); if (a === 'check') return this.check();
    this.neat = 0; this.again = false; if (a.startsWith('to:')) { this.start(a.slice(3)); return this.view(); } if (a.startsWith('word:')) { this.start(WORDS[this.l][+a.slice(5)]); return this.view(); }
  }
  end() { clearTimeout(this.demo); clearTimeout(this.wait); removeEventListener('resize', this.onSize); }
}
