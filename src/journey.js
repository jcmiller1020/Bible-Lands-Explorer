// Your journey: what you have read, watched and found (kept only on this device), the goals it adds up to, what each goal earns,
// the 21 scrolls of John, and the panel that shows it all. The traveler and the colt are built in hero.js; the dressing room is in wardrobe.js.
import { SCENES } from './cutscenes.js';
import { EVIDENCE } from './evidence.js';
import { SCROLLS } from './scrolls.js';
import { levelOf } from './skills.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- what you can wear ----------
export const WEAR = { figure: 'man', skin: 'olive', hair: 'brown', beard: 'short', robe: 'blue', mantle: 'cream', head: 'scarf', trim: 'plain', sash: 'leather', bag: 'none', belt: 'none', back: 'none', hand: 'none', coat: 'grey', cloth: 'red', gear: 'none' };
export const SLOTS = { // tab, name, [value, label]; anything in GOALS as a prize starts locked
  figure: ['you', 'Traveler', [['man', 'Man'], ['woman', 'Woman']]], skin: ['you', 'Skin', [['light', 'Light'], ['olive', 'Olive'], ['brown', 'Brown'], ['deep', 'Deep brown']]], hair: ['you', 'Hair', [['black', 'Black'], ['brown', 'Brown'], ['chestnut', 'Chestnut'], ['grey', 'Grey']]], beard: ['you', 'Beard', [['none', 'None'], ['short', 'Short'], ['full', 'Full']]],
  robe: ['you', 'Robe', [['blue', 'Blue'], ['sand', 'Undyed wool'], ['olive', 'Olive'], ['rust', 'Rust'], ['indigo', 'Deep blue'], ['linen', 'White linen with tassels'], ['purple', 'Royal purple'], ['green', 'Deep green']]],
  mantle: ['you', 'Mantle', [['none', 'None'], ['cream', 'Cream'], ['brown', 'Brown'], ['striped', 'Striped'], ['colors', 'Coat of many colors'], ['travel', 'Traveler’s cloak'], ['gold', 'Gold-edged'], ['ink', 'Ink blue'], ['greek', 'White Greek cloak']]],
  head: ['you', 'Head', [['scarf', 'Headcloth'], ['bare', 'Bare'], ['veil', 'Veil'], ['cap', 'Cap'], ['turban', 'Turban'], ['hood', 'Dark headcloth']]], trim: ['you', 'Borders', [['plain', 'Plain'], ['red', 'Red embroidery'], ['gold', 'Gold embroidery'], ['blue', 'Blue embroidery']]], sash: ['you', 'Belt', [['leather', 'Leather'], ['red', 'Red sash'], ['stitched', 'Stitched sash']]],
  bag: ['you', 'Bag', [['none', 'None'], ['satchel', 'Leather satchel']]], belt: ['you', 'On the belt', [['none', 'Nothing'], ['gourd', 'Water gourd'], ['scribe', 'Scribe’s pen case']]], back: ['you', 'On the back', [['none', 'Nothing'], ['lyre', 'Lyre'], ['case', 'Scroll case']]], hand: ['you', 'In the hand', [['none', 'Nothing'], ['staff', 'Shepherd’s staff'], ['codex', 'Golden book']]],
  coat: ['colt', 'Coat', [['grey', 'Grey'], ['brown', 'Brown'], ['cream', 'Cream']]], cloth: ['colt', 'Blanket', [['red', 'Red'], ['blue', 'Blue'], ['green', 'Green'], ['purple', 'Purple and gold']]], gear: ['colt', 'Finery', [['none', 'None'], ['tassels', 'Tassels'], ['garland', 'Garland'], ['bells', 'Bells']]],
};
const NOUN = { robe: ' robe', cloth: ' blanket', coat: ' colt' }, labelOf = ([slot, v]) => { const t = SLOTS[slot][2].find(x => x[0] === v)[1]; return v === 'linen' ? 'White robe with tassels' : v === 'gold' && slot === 'mantle' ? 'Gold-edged mantle' : v === 'striped' ? 'Striped mantle' : v === 'tassels' ? 'Colt tassels' : v === 'bells' ? 'Colt bells' : v === 'garland' ? 'Garland for your colt' : v === 'gold' && slot === 'trim' ? 'Gold embroidery' : v === 'ink' ? 'Ink-blue mantle' : v === 'red' && slot === 'trim' ? 'Red embroidery' : t + (NOUN[slot] || ''); };

// ---------- goals ----------
const per = (id, n) => s => [s.n('read', k => k.startsWith(id + ':')), n], sceneIds = () => SCENES.map(s => s.id);
const PERIODS = { patriarchs: 12, exodus: 12, monarchy: 14, kingdoms: 14, jesus: 21, church: 20 }; // stories in each period; app.js sets these from content.js
export const setCounts = c => Object.assign(PERIODS, c);
const all = id => s => per(id, PERIODS[id])(s);
export const GOALS = [
  { id: 'first', g: 'Stories', t: 'First steps', p: 'Open and read 3 stories.', f: s => [s.n('read'), 3], win: [['bag', 'satchel']] },
  { id: 'patriarchs', g: 'Stories', t: 'Family of promise', p: 'Read every story of the patriarchs.', f: all('patriarchs'), win: [['mantle', 'colors']], ref: 'Genesis 37:3' },
  { id: 'exodus', g: 'Stories', t: 'Out of Egypt', p: 'Read every story of the Exodus.', f: all('exodus'), win: [['hand', 'staff']], ref: 'Exodus 4:2' },
  { id: 'monarchy', g: 'Stories', t: 'Songs of David', p: 'Read every story of the judges and the first kings.', f: all('monarchy'), win: [['back', 'lyre']], ref: '1 Samuel 16:23' },
  { id: 'kingdoms', g: 'Stories', t: 'Kings and prophets', p: 'Read every story of the two kingdoms.', f: all('kingdoms'), win: [['robe', 'purple']], ref: 'Esther 8:15' },
  { id: 'jesus', g: 'Stories', t: 'Follow me', p: 'Read every story in the Life of Jesus.', f: all('jesus'), win: [['robe', 'linen']], ref: 'Numbers 15:38-39' },
  { id: 'church', g: 'Stories', t: 'To the ends of the earth', p: 'Read every story of the early church.', f: all('church'), win: [['mantle', 'travel'], ['head', 'hood']], ref: '2 Timothy 4:13' },
  { id: 'scene1', g: 'Scenes', t: 'I was there', p: 'Watch a scene to the end.', f: s => [s.n('scene'), 1], win: [['sash', 'red']] },
  { id: 'scene5', g: 'Scenes', t: 'Eyewitness', p: 'Watch 5 different scenes.', f: s => [s.n('scene'), 5], win: [['mantle', 'striped']] },
  { id: 'acts', g: 'Scenes', t: 'Friends of Paul', p: 'Watch the council in Jerusalem and Paul at the Areopagus.', f: s => [s.n('scene', k => k === 'council' || k === 'areopagus'), 2], win: [['robe', 'indigo']] },
  { id: 'sceneall', g: 'Scenes', t: 'The whole story', p: 'Watch every scene.', f: s => [s.n('scene', k => sceneIds().includes(k)), sceneIds().length], win: [['trim', 'gold']] },
  { id: 'ride', g: 'Exploring', t: 'In the saddle', p: 'Ride the colt.', f: s => [s.n('ride'), 1], win: [['cloth', 'blue']] },
  { id: 'town5', g: 'Exploring', t: 'Traveler', p: 'Visit 5 places in 3D.', f: s => [s.n('town'), 5], win: [['trim', 'red']] },
  { id: 'town20', g: 'Exploring', t: 'Far traveler', p: 'Visit 20 places in 3D.', f: s => [s.n('town'), 20], win: [['coat', 'brown']] },
  { id: 'spot15', g: 'Exploring', t: 'Curious eyes', p: 'Walk up to 15 places of interest.', f: s => [s.n('place'), 15], win: [['belt', 'gourd']] },
  { id: 'met10', g: 'Exploring', t: 'Good company', p: 'Talk with 10 people.', f: s => [s.n('met'), 10], win: [['sash', 'stitched']] },
  { id: 'heard5', g: 'Exploring', t: 'Ears to hear', p: 'Listen to Jesus in 5 places.', f: s => [s.n('heard'), 5], win: [['gear', 'garland']], ref: 'John 12:12-13' },
  { id: 'evidence', g: 'Exploring', t: 'Examine everything', p: 'Finish both “Explore the evidence” sets at the empty tomb.', f: s => [s.n('ev', k => EVIDENCE[k]), Object.keys(EVIDENCE).length], win: [['belt', 'scribe']] },
  { id: 'hebrew', g: 'Learning', t: 'Alef to tav', p: 'Write all 22 letters of the Hebrew alphabet.', f: s => [s.n('hebrew', c => !'ךםןףץ'.includes(c)), 22], win: [['mantle', 'ink']] },
  { id: 'greek', g: 'Learning', t: 'Alpha to omega', p: 'Write all 24 letters of the Greek alphabet.', f: s => [s.n('greek', c => c !== 'ς'), 24], win: [['mantle', 'greek']] },
  { id: 'words', g: 'Learning', t: 'A ready pen', p: 'Write 15 words in Hebrew or Greek.', f: s => [s.n('hebrew-word') + s.n('greek-word'), 15], win: [['trim', 'blue']], ref: 'Psalm 45:1' },
  { id: 'verse10', g: 'Learning', t: 'Treasured in the heart', p: 'Recite 10 verses from memory.', f: s => [s.n('verse'), 10], win: [['robe', 'green']], ref: 'Psalm 119:11' },
  { id: 'scroll1', g: 'Scrolls', t: 'A first scroll', p: 'Find one of the 21 scrolls in Jerusalem.', f: s => [s.n('scroll'), 1], win: [['cloth', 'green']] },
  { id: 'scroll7', g: 'Scrolls', t: 'Seven scrolls', p: 'Find 7 scrolls.', f: s => [s.n('scroll'), 7], win: [['back', 'case']] },
  { id: 'scroll14', g: 'Scrolls', t: 'Fourteen scrolls', p: 'Find 14 scrolls.', f: s => [s.n('scroll'), 14], win: [['coat', 'cream'], ['gear', 'bells'], ['gear', 'tassels']] },
  { id: 'scroll21', g: 'Scrolls', t: 'The golden book', p: 'Find all 21 scrolls.', f: s => [s.n('scroll'), 21], win: [['hand', 'codex'], ['mantle', 'gold'], ['cloth', 'purple']] },
];
export { labelOf };
const PRIZE = {}; for (const g of GOALS) for (const [s, v] of g.win) PRIZE[s + ':' + v] = g;

// ---------- the record, kept on this device ----------
const KEY = 'ble-journey';
class Journey {
  constructor() {
    this.d = { log: {}, got: [], wear: {} }; this.queue = []; this.opt = {};
    try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.log) this.d = { log: j.log, got: j.got || [], wear: j.wear || {}, xp: j.xp || {}, name: j.name || '' }; } catch (e) {}
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) {} }
  n(kind, ok) { const l = this.d.log[kind] || []; return ok ? l.filter(ok).length : l.length; }
  has(kind, id) { return (this.d.log[kind] || []).includes(String(id)); }
  note(kind, id = '1') {
    id = String(id); if (this.has(kind, id)) return false; (this.d.log[kind] ||= []).push(id); this.check(); this.save(); this.badge(); if (this.el && this.tab === 'goals') this.show(); return true;
  }
  // experience in hebrew, greek and memory (skills.js); adding some gives back the new level if you reached one
  xpOf(k) { return (this.d.xp && this.d.xp[k]) || 0; }
  addXp(k, n) { const was = levelOf(k, this.xpOf(k)).n; (this.d.xp ||= {})[k] = this.xpOf(k) + n; this.save(); const now = levelOf(k, this.xpOf(k)).n; return now > was ? now : 0; }
  practice(kind, arg) { this.close(); if (this.opt.practice) this.opt.practice(kind, arg); }
  check() { for (const g of GOALS) if (!this.d.got.includes(g.id)) { const [a, b] = g.f(this); if (a >= b) { this.d.got.push(g.id); this.queue.push(g); } } setTimeout(() => this.toast(), 60); }
  open_(slot, v) { const g = PRIZE[slot + ':' + v]; return !g || this.d.got.includes(g.id); } // is this choice unlocked?
  lock(slot, v) { return PRIZE[slot + ':' + v]; }
  get wear() { const w = { ...WEAR }; for (const k in w) { const v = this.d.wear[k]; if (v && SLOTS[k][2].some(x => x[0] === v) && this.open_(k, v)) w[k] = v; } return w; }
  put(slot, v) { if (!this.open_(slot, v)) return false; this.d.wear[slot] = v; this.save(); return true; }
  get done() { return this.d.got.length; }
  badge() { if (typeof document === 'undefined' || !document.querySelectorAll) return; for (const b of document.querySelectorAll('[data-jn]')) b.textContent = `${this.done}/${GOALS.length}`; }

  // ----- a note when something is earned; it waits while a scene is playing or a panel is open -----
  toast() {
    if (typeof document === 'undefined' || !document.body || !document.body.append || this.tEl || !this.queue.length) return; if (document.querySelector('.filming,.sc-ev,.wr')) { clearTimeout(this.wait); this.wait = setTimeout(() => this.toast(), 900); return; }
    const g = this.queue.shift(), el = this.tEl = document.createElement('div'); el.className = 'jt'; el.setAttribute('role', 'status'); el.innerHTML = `<i aria-hidden="true">${STAR}</i><div><b>${esc(g.t)}</b><span>You earned: ${g.win.map(w => esc(labelOf(w))).join(', ')}</span></div><button data-wear>Wear it</button><button class="jt-x" aria-label="Close">×</button>`;
    const end = () => { clearTimeout(t); el.remove(); this.tEl = null; setTimeout(() => this.toast(), 350); }, t = setTimeout(end, 8000); el.querySelector('.jt-x').onclick = end; el.querySelector('[data-wear]').onclick = () => { for (const [s, v] of g.win) if (!g.win.slice(0, g.win.findIndex(w => w[1] === v)).some(w => w[0] === s)) this.put(s, v); end(); this.open('wardrobe', SLOTS[g.win[0][0]][0]); }; document.body.append(el);
  }

  // ----- the panel -----
  open(tab = 'goals', arg) {
    if (tab === 'wardrobe') { this.close(); this.opt.wardrobe && this.opt.wardrobe(arg); return; }
    if (!this.el) {
      this.from = document.activeElement; const el = this.el = document.createElement('div'); el.className = 'sc-ev jn'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Goals and collection');
      el.addEventListener('click', e => { if (e.target === el) return this.close(); const b = e.target.closest('[data-j]'); if (b) this.press(b.dataset.j); });
      for (const k of ['keydown', 'keyup']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keyup') return; if (e.code === 'Escape') this.close(); else if (e.code === 'Tab') { const f = [...el.querySelectorAll('button:not([disabled]),a')], a = document.activeElement; if (e.shiftKey && (a === f[0] || !f.includes(a))) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });
      document.body.append(el); if (this.opt.hold) this.opt.hold();
    }
    this.hush(); this.tab = tab; this.arg = arg; this.show(); const h = this.el.querySelector('h3,[aria-pressed=true]'); if (h) h.focus({ preventScroll: true });
  }
  close() { if (!this.el) return; this.hush(); this.el.remove(); this.el = null; const f = this.from; this.from = null; if (f && f.isConnected && f !== document.body && f.focus) f.focus(); this.toast(); }
  press(a) {
    if (a === 'x') return this.close(); if (a === 'goals' || a === 'scrolls' || a === 'codex') return this.open(a); if (a === 'profile') return this.open('wardrobe', 'profile'); if (a === 'listen') return this.listen(); if (a === 'jerusalem') { this.close(); return this.opt.jerusalem(); }
    if (a.startsWith('read:')) return this.open('scroll', +a.slice(5)); if (a.startsWith('near:')) { const s = SCROLLS[+a.slice(5) - 1]; this.close(); return this.opt.nearScroll && this.opt.nearScroll(s); }
    if (a === 'wear') { for (const [s, v] of GOALS.find(g => g.id === 'scroll21').win) this.put(s, v); this.open('wardrobe', 'you'); }
  }
  show() {
    const t = this.tab, k = this.n('scroll'), tabs = t === 'scroll' ? '' : `<div class="jn-t">${[['goals', 'Goals'], ['scrolls', 'Scrolls'], ...(k >= 21 ? [['codex', 'Golden book']] : []), ['profile', 'Profile']].map(([a, n]) => `<button data-j="${a}" aria-pressed="${a === t}">${n}</button>`).join('')}</div>`, old = this.el.querySelector('.ev-b'), top = old && this.was === t ? old.scrollTop : 0; this.was = t;
    const head = t === 'scroll' ? [`John ${this.arg}`, SCROLLS[this.arg - 1].t] : ['Goals and collection', `${this.done} of ${GOALS.length} goals reached`]; let body = '', foot = '';
    if (t === 'goals') body = this.goals(); else if (t === 'scrolls') body = this.scrolls(); else if (t === 'codex') body = this.codex(); else { body = this.scroll(); foot = `<div class="ev-f">${this.opt.speak && this.opt.speak() ? '<button data-j="listen">Listen</button>' : ''}<button data-j="${k >= 21 ? 'codex' : 'scrolls'}">${k >= 21 ? 'Golden book' : 'All scrolls'}</button><button class="go" data-j="x">Done</button></div>`; }
    this.el.innerHTML = `<div class="ev-box"><div class="ev-h"><div><b>${esc(head[0])}</b><span>${esc(head[1])}</span></div><button class="ev-x" data-j="x" aria-label="Close">×</button></div>${tabs}<div class="ev-b">${body}</div>${foot}</div>`; this.el.querySelector('.ev-b').scrollTop = top;
  }
  goals() {
    const groups = [...new Set(GOALS.map(g => g.g))]; return groups.map(x => `<h4>${x}</h4>` + GOALS.filter(g => g.g === x).map(g => { const ok = this.d.got.includes(g.id), [a, b] = g.f(this), n = Math.min(a, b); return `<div class="jn-g${ok ? ' ok' : ''}"><i aria-hidden="true">${ok ? STAR : LOCK}</i><div><b>${esc(g.t)}</b><span>${esc(g.p)}</span><div class="jn-p" role="progressbar" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${ok ? b : n}" aria-label="${esc(g.t)}"><u style="width:${(ok ? 1 : n / b) * 100}%"></u></div><small>${ok ? 'Earned' : `${n} of ${b}`} · ${g.win.map(w => esc(labelOf(w))).join(', ')}${g.ref ? ` (see ${esc(g.ref)})` : ''}</small></div></div>`; }).join('')).join('') + '<p class="ev-r">Your progress is kept only on this device, in this browser.</p>';
  }
  scrolls() {
    const here = this.opt.inJerusalem && this.opt.inJerusalem(), k = this.n('scroll'); return `<h3 tabindex="-1">${k} of 21 scrolls found</h3><p>A scroll waits in Jerusalem for each chapter of John’s Gospel. Look for a soft golden light, walk up to it, and open it. Find all 21 to earn a golden book of John.</p>${here ? '' : '<button class="jn-go" data-j="jerusalem">Go to Jerusalem</button>'}<ol class="jn-s">${SCROLLS.map(s => { const ok = this.has('scroll', s.ch); return `<li class="${ok ? 'ok' : ''}"><i>${s.ch}</i><div><b>${ok ? esc(s.t) : 'Not found yet'}</b><span>${ok ? 'John ' + s.ch + ' · ' + esc(s.place) : esc(s.clue)}</span></div>${ok ? `<button data-j="read:${s.ch}">Read</button>` : here ? `<button data-j="near:${s.ch}">Take me close</button>` : ''}</li>`; }).join('')}</ol><p class="ev-r">The hunt is imagined: John wrote his Gospel later, and no one hid scrolls in the city. The words are John’s own, from the CSB.</p>`;
  }
  scroll() { const s = SCROLLS[this.arg - 1]; return `<div class="jn-r"><h3 tabindex="-1">${esc(s.t)}</h3>${s.say.map(([t, r]) => `<p>${esc(t)}</p><cite>${esc(r)} (CSB)</cite>`).join('')}</div><p class="ev-r"><b>Why here?</b> ${esc(s.why)}</p><p class="ev-r">${this.n('scroll')} of 21 scrolls found.</p>`; }
  codex() {
    return `<div class="jn-c">${BOOK}<h3 tabindex="-1">The Gospel of John</h3><p>You found all 21 scrolls. This golden book is yours to carry.</p><button class="jn-go" data-j="wear">Carry the golden book</button></div>
    <h4>A real piece of John</h4><div class="jn-f"><figure><img src="photos/p52-front.jpg" width="349" height="549" alt="A small brown scrap of papyrus with seven lines of Greek letters, the front of P52"><figcaption>Front: John 18:31-33</figcaption></figure><figure><img src="photos/p52-back.jpg" width="349" height="549" alt="The other side of the same scrap of papyrus, with more lines of Greek letters"><figcaption>Back: John 18:37-38</figcaption></figure></div>
    <p>This is Papyrus 52, often called P52. It is about the size of a credit card, and it is often called the oldest known piece of the New Testament. It has writing on both sides, so it came from a book with pages, not a scroll. The back comes from the lines where Pilate asks, “What is truth?”</p>
    <p>It was bought in Egypt in 1920 and is kept in the John Rylands Library in Manchester, England. C. H. Roberts published it in 1935.</p>
    <p><b>How old is it?</b> No date is written on it, so scholars compare the handwriting. Many say about AD 125, or somewhere from 100 to 150. Others, such as Brent Nongbri, say handwriting cannot be dated that closely, and that the later 100s or even the early 200s are possible.</p>
    <p class="ev-r">Photos: courtesy of the John Rylands University Library, public domain, from <a href="https://commons.wikimedia.org/wiki/File:P52_recto.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>. Read more: <a href="https://www.cambridge.org/core/journals/harvard-theological-review/article/use-and-abuse-of-p52-papyrological-pitfalls-in-the-dating-of-the-fourth-gospel/676A4EA909EB03046F89DB8CE1F050BE" target="_blank" rel="noopener">Nongbri, “The Use and Abuse of P52,” Harvard Theological Review, 2005</a>. The golden book itself is an imagined prize.</p>
    <h4>Read it again</h4><div class="jn-ch">${SCROLLS.map(s => `<button data-j="read:${s.ch}" aria-label="John ${s.ch}, ${esc(s.t)}">${s.ch}</button>`).join('')}</div>`;
  }
  async listen() {
    const b = this.el.querySelector('[data-j=listen]'); if (this.playing) return this.hush(); const sp = this.opt.speak && this.opt.speak(); if (!sp) return; const me = this.playing = {}; if (b) b.textContent = 'Stop';
    for (const [t] of SCROLLS[this.arg - 1].say) { await sp(t); if (this.playing !== me) return; } this.hush();
  }
  hush() { if (this.playing) { this.playing = null; if (this.opt.stopSpeak) this.opt.stopSpeak(); } const b = this.el && this.el.querySelector('[data-j=listen]'); if (b) b.textContent = 'Listen'; }
  // opening a scroll you have walked up to
  found(ch) { const fresh = this.note('scroll', ch), last = fresh && this.n('scroll') >= 21; this.open('scroll', ch); this.listen(); if (last) { const f = this.el.querySelector('.ev-f .go'); f.textContent = 'See your golden book'; f.dataset.j = 'codex'; const m = this.el.querySelector('.ev-f [data-j=codex]:not(.go)'); if (m) m.remove(); } return fresh; }
}
const STAR = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" fill="currentColor"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const BOOK = '<svg viewBox="0 0 200 240" width="150" height="180" role="img" aria-label="A golden book"><defs><linearGradient id="jb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".35" stop-color="#d9a63a"/><stop offset=".6" stop-color="#f6d981"/><stop offset="1" stop-color="#a8741c"/></linearGradient></defs><path d="M28 30l142-8v196l-142-6z" fill="#f3e8cc" stroke="#b99a5a"/><path d="M18 22q0-8 8-8h132q8 0 8 8v192q0 8-8 8H26q-8 0-8-8z" fill="url(#jb)" stroke="#7c5410" stroke-width="2"/><path d="M34 14v208" stroke="#7c5410" stroke-width="2" opacity=".6"/><rect x="46" y="28" width="106" height="180" rx="3" fill="none" stroke="#8a5e14" stroke-width="2"/><rect x="52" y="34" width="94" height="168" rx="2" fill="none" stroke="#8a5e14"/><path d="M95 66h8v34h26v8h-26v62h-8v-62H69v-8h26z" fill="#8a5e14"/><g fill="#9c2434" stroke="#7c5410"><circle cx="60" cy="42" r="5"/><circle cx="138" cy="42" r="5"/><circle cx="60" cy="194" r="5"/><circle cx="138" cy="194" r="5"/></g></svg>';
export const journey = new Journey();
