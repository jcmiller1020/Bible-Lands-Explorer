// The Hebrew and Greek letters as pen strokes (our own drawing, no font needed), the reed pen that draws them,
// and the judge that decides whether what you drew is the right letter.
// The writing box is 100 wide and 116 tall. Each stroke is M (start), L (straight line) or Q (curve).
export const BOX = [100, 116];
// letter: [name, sound, strokes, a tip]
const H = {
  'א': ['Alef', 'silent', ['M24 24L78 78', 'M75 22Q77 41 58 56', 'M39 41Q24 54 27 78'], 'One long slanting line first, then an arm above it and a leg below.'],
  'ב': ['Bet', 'b or v', ['M27 25L60 25Q71 26 71 38L71 77', 'M20 78L84 78'], 'The bottom line sticks out on the right.'],
  'ג': ['Gimel', 'g', ['M40 24L54 24Q59 26 60 36L66 78', 'M62 58L36 79'], 'A standing line with one foot forward.'],
  'ד': ['Dalet', 'd', ['M20 25L82 25', 'M68 25L68 78'], 'The top line sticks out past the corner. Without that, it would be a resh.'],
  'ה': ['He', 'h', ['M22 25L66 25Q76 26 76 38L76 78', 'M32 48L31 78'], 'Leave a gap at the top of the left leg.'],
  'ו': ['Vav', 'v', ['M42 24L53 25Q58 27 58 38L58 78'], 'A hook: a short top and one long line down.'],
  'ז': ['Zayin', 'z', ['M34 25L68 25', 'M51 26Q48 48 51 78'], 'The top sticks out on both sides.'],
  'ח': ['Het', 'kh, in the throat', ['M22 25L66 25Q76 26 76 38L76 78', 'M31 26L31 78'], 'Like he, but the left leg touches the top.'],
  'ט': ['Tet', 't', ['M28 24Q22 42 24 62Q26 78 44 78L60 78Q77 76 77 54Q77 26 62 25Q51 26 50 40'], 'One line: down, along the bottom, up, and curl in.'],
  'י': ['Yod', 'y', ['M42 24L53 25Q59 28 57 38L53 50'], 'The smallest letter. It hangs at the top.'],
  'כ': ['Kaf', 'k or kh', ['M28 25L56 25Q76 26 76 46L76 57Q76 77 56 78L28 78'], 'Round on the right, like a cupped hand.'],
  'ל': ['Lamed', 'l', ['M32 3L32 25L66 25Q79 26 75 42Q70 60 46 79'], 'The tallest letter. Start high above the line.'],
  'מ': ['Mem', 'm', ['M22 23L34 40Q30 58 22 78', 'M34 40Q44 24 60 25Q78 27 78 48L78 78L48 78'], 'Leave it open at the bottom left.'],
  'נ': ['Nun', 'n', ['M44 24L57 25Q62 27 62 38L62 78L34 78'], 'A bent line with its foot to the left.'],
  'ס': ['Samekh', 's', ['M22 25L58 25Q78 27 78 50Q76 79 52 79Q28 79 27 50L31 26'], 'Closed and round at the bottom.'],
  'ע': ['Ayin', 'silent, deep in the throat', ['M74 24Q76 54 58 68Q46 77 24 84', 'M30 24Q34 48 57 68'], 'Two arms that meet at the bottom.'],
  'פ': ['Pe', 'p or f', ['M31 25L56 25Q76 26 76 46L76 57Q76 77 56 78L26 78', 'M31 25L30 48L48 50'], 'Like kaf, with a small tongue inside.'],
  'צ': ['Tsadi', 'ts', ['M26 24Q38 48 74 78L24 78', 'M74 24Q74 44 54 60'], 'A bent line with an arm, sitting on a base.'],
  'ק': ['Qof', 'q', ['M22 25L64 25Q79 26 76 44Q72 62 54 77', 'M33 44L33 104'], 'The left leg hangs below the line.'],
  'ר': ['Resh', 'r', ['M24 25L58 25Q74 27 74 46L74 78'], 'A round corner. With a sharp corner it would be a dalet.'],
  'ש': ['Shin', 'sh or s', ['M24 24Q26 52 34 78', 'M78 24Q80 64 34 78', 'M52 24Q54 48 31 62'], 'Three arms, like a flame.'],
  'ת': ['Tav', 't', ['M24 25L66 25Q76 26 76 38L76 78', 'M36 26L36 66Q36 78 20 78'], 'The left leg ends in a small foot.'],
  'ך': ['Final kaf', 'kh', ['M24 25L62 25Q74 26 74 40L74 105'], 'At the end of a word, kaf drops below the line.'],
  'ם': ['Final mem', 'm', ['M22 25L66 25Q77 26 77 38L77 78', 'M28 26L28 78L77 78'], 'At the end of a word, mem is closed like a box.'],
  'ן': ['Final nun', 'n', ['M42 24L52 25Q58 27 58 40L58 105'], 'At the end of a word, nun is a long straight line.'],
  'ף': ['Final pe', 'f', ['M30 25L58 25Q75 26 75 46L75 105', 'M30 25L29 48L47 50'], 'At the end of a word, pe drops below the line.'],
  'ץ': ['Final tsadi', 'ts', ['M26 24Q34 48 51 60L51 105', 'M76 24Q76 46 51 60'], 'At the end of a word, tsadi drops below the line.'],
};
const G = {
  'α': ['Alpha', 'a', ['M72 37Q60 64 46 75Q34 83 27 71Q21 58 27 47Q35 33 47 39Q58 47 64 63Q69 79 79 76'], 'One line, like a fish. Start at the top right.', 'Α'],
  'β': ['Beta', 'b', ['M31 105L31 32Q32 13 49 13Q65 14 64 28Q62 41 45 42Q71 43 71 61Q70 79 50 79Q38 78 31 68'], 'Start below the line and go up.', 'Β'],
  'γ': ['Gamma', 'g', ['M23 40Q36 32 43 54L51 82Q55 105 47 105Q40 102 49 81L75 37'], 'A loop that hangs below the line.', 'Γ'],
  'δ': ['Delta', 'd', ['M68 18Q54 8 42 17Q35 27 53 37Q75 49 73 63Q69 80 50 80Q27 79 27 60Q28 42 53 37'], 'A round body with a curved top.', 'Δ'],
  'ε': ['Epsilon', 'e, short', ['M70 43Q58 33 45 37Q33 43 38 51Q43 56 55 56Q33 57 30 68Q32 80 50 80Q63 79 72 71'], 'Two small bowls, one above the other.', 'Ε'],
  'ζ': ['Zeta', 'z', ['M34 15L67 15Q34 40 32 62Q32 76 50 79Q69 81 67 93Q62 103 51 102'], 'A flat top, then a long curve with a tail.', 'Ζ'],
  'η': ['Eta', 'e, long', ['M23 43Q32 33 35 46L35 78', 'M35 52Q46 35 58 38Q68 42 68 55L68 105'], 'Like an n with a long right leg.', 'Η'],
  'θ': ['Theta', 'th', ['M50 13Q29 15 29 46Q29 80 50 80Q71 80 71 46Q71 13 50 13', 'M29 46L71 46'], 'A tall ring with a bar across.', 'Θ'],
  'ι': ['Iota', 'i', ['M47 37L47 66Q48 81 62 76'], 'The smallest letter. No dot.', 'Ι'],
  'κ': ['Kappa', 'k', ['M33 37L33 78', 'M68 37L36 57L71 79'], 'A short line, then a bent one.', 'Κ'],
  'λ': ['Lambda', 'l', ['M30 15Q42 11 47 28L73 79', 'M52 42L27 79'], 'A long slanting line with one leg.', 'Λ'],
  'μ': ['Mu', 'm', ['M28 105L28 37', 'M28 60Q29 80 46 79Q64 76 65 56', 'M65 37L65 68Q66 81 78 76'], 'It starts with a tail below the line.', 'Μ'],
  'ν': ['Nu', 'n', ['M27 37L48 79Q70 58 72 37'], 'Like a v. Down and up.', 'Ν'],
  'ξ': ['Xi', 'ks', ['M34 15L67 15Q36 19 38 33Q42 43 62 43Q31 45 31 63Q33 77 50 79Q69 81 67 93Q62 103 51 102'], 'Like zeta, with an extra bend in the middle.', 'Ξ'],
  'ο': ['Omicron', 'o, short', ['M50 37Q28 37 28 58Q28 79 50 79Q72 79 72 58Q72 37 50 37'], 'A small round ring.', 'Ο'],
  'π': ['Pi', 'p', ['M21 43Q26 38 34 38L80 38', 'M39 38Q39 62 32 79', 'M63 38L63 68Q64 81 76 76'], 'A flat roof on two legs.', 'Π'],
  'ρ': ['Rho', 'r', ['M31 105L31 58Q33 37 52 37Q73 38 73 58Q72 79 52 79Q38 78 31 66'], 'Start below the line, then go round.', 'Ρ'],
  'σ': ['Sigma', 's', ['M79 38L50 38Q27 39 27 59Q28 79 48 79Q69 78 69 58Q68 44 54 38'], 'A ring with a flat top to the right.', 'Σ'],
  'τ': ['Tau', 't', ['M25 43Q30 38 38 38L76 38', 'M50 38L50 67Q51 81 65 76'], 'A roof on one leg.', 'Τ'],
  'υ': ['Upsilon', 'u', ['M24 41Q34 32 36 46L36 62Q38 79 52 79Q72 77 71 54Q71 44 66 37'], 'A round cup.', 'Υ'],
  'φ': ['Phi', 'ph', ['M40 38Q23 45 25 61Q30 79 50 79Q73 78 74 57Q73 38 60 37Q50 38 50 54L50 105'], 'A round shape with a line down through it.', 'Φ'],
  'χ': ['Chi', 'kh', ['M25 39Q36 32 43 47L61 92Q66 106 77 100', 'M75 37L27 105'], 'Two lines that cross.', 'Χ'],
  'ψ': ['Psi', 'ps', ['M23 41Q32 33 33 47Q33 77 51 77Q71 76 71 37', 'M52 16L52 105'], 'A cup with a long line through it.', 'Ψ'],
  'ω': ['Omega', 'o, long', ['M34 38Q21 46 23 62Q28 79 38 79Q50 78 50 58Q50 78 62 79Q73 78 77 61Q79 46 66 38'], 'Two round cups side by side.', 'Ω'],
  'ς': ['Final sigma', 's', ['M70 43Q58 33 46 37Q30 43 31 59Q33 73 50 77Q67 80 66 92Q61 102 51 101'], 'At the end of a word, sigma has this shape.', 'Σ'],
};
const order = s => [...s];
export const ABC = { hebrew: { first: order('אבגדהוזחטיכלמנסעפצקרשת'), last: order('ךםןףץ'), rtl: true, of: H }, greek: { first: order('αβγδεζηθικλμνξοπρστυφχψω'), last: order('ς'), rtl: false, of: G } };
export const letter = (l, c) => ABC[l].of[c];

// a stroke as evenly spaced points
const sample = d => {
  const c = d.match(/[MLQ][^MLQ]*/g), out = []; let x = 0, y = 0;
  for (const s of c) { const n = s.slice(1).trim().split(/[ ,]+/).map(Number); if (s[0] === 'M') { [x, y] = n; out.push([x, y]); continue; } const [a, b, p, q] = s[0] === 'L' ? [(x + n[0]) / 2, (y + n[1]) / 2, n[0], n[1]] : n, L = Math.hypot(a - x, b - y) + Math.hypot(p - a, q - b), k = Math.max(2, Math.round(L / 1.6)); for (let i = 1; i <= k; i++) { const t = i / k, u = 1 - t; out.push([u * u * x + 2 * u * t * a + t * t * p, u * u * y + 2 * u * t * b + t * t * q]); } x = p; y = q; }
  return out;
};
const CACHE = new Map();
export const strokes = (l, c) => { const k = l + c; if (!CACHE.has(k)) CACHE.set(k, letter(l, c)[2].map(sample)); return CACHE.get(k); };

// ----- the reed pen: a flat tip, so lines are thick one way and thin the other -----
const NIB = { hebrew: [11.5, 1.42, 0.42], greek: [8.5, 0.75, 0.5] }; // width, angle, thinnest part
export function ink(g, l, pts, k = 1) {
  const [w, a, min] = NIB[l]; g.lineCap = g.lineJoin = 'round'; if (pts.length === 1) { g.beginPath(); g.arc(pts[0][0], pts[0][1], w * 0.3 * k, 0, 7); g.fillStyle = g.strokeStyle; g.fill(); return; }
  let was = null; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (x0 === x1 && y0 === y1) continue; const t = w * k * (min + (1 - min) * Math.abs(Math.sin(Math.atan2(y1 - y0, x1 - x0) - a))); was = was == null ? t : was * 0.6 + t * 0.4; g.lineWidth = was; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
}
// a printed word as a picture, right to left for Hebrew
export function word(l, text, h = 54, color = 'currentColor', dim) {
  const rtl = ABC[l].rtl, cs = [...text], adv = c => { if (c === ' ') return 46; const xs = strokes(l, c).flat().map(p => p[0]); return Math.max(...xs) - Math.min(...xs) + 19; }, W = cs.reduce((s, c) => s + adv(c), 0) + 6; let x = rtl ? W - 3 : 3, out = '';
  cs.forEach((c, i) => { const a = adv(c); if (rtl) x -= a; if (c !== ' ') { const st = strokes(l, c), m = Math.min(...st.flat().map(p => p[0])), [w, an, mn] = NIB[l]; out += `<g transform="translate(${(x + 9.5 - m).toFixed(1)} 0)"${dim && dim(i) ? ' opacity=".28"' : ''}>`; for (const s of st) { for (let j = 0; j < s.length - 1; j += 2) { const e = s[Math.min(j + 2, s.length - 1)], t = w * (mn + (1 - mn) * Math.abs(Math.sin(Math.atan2(e[1] - s[j][1], e[0] - s[j][0]) - an))); out += `<path d="M${s[j].map(v => v.toFixed(1))}L${e.map(v => v.toFixed(1))}" stroke-width="${t.toFixed(1)}"/>`; } } out += '</g>'; } if (!rtl) x += a; });
  return `<svg viewBox="0 -4 ${W.toFixed(0)} 116" height="${h}" fill="none" stroke="${color}" stroke-linecap="round" aria-hidden="true" style="max-width:100%">${out}</svg>`;
}

// ----- the judge -----
const far = (p, list) => { let b = 1e9; for (const q of list) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
const even = pts => { const o = [pts[0]]; for (const p of pts) { let q = o[o.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]); while (d > 2) { q = [q[0] + (p[0] - q[0]) * 2 / d, q[1] + (p[1] - q[1]) * 2 / d]; o.push(q); d = Math.hypot(p[0] - q[0], p[1] - q[1]); } } return o; };
// while tracing: is this stroke on the letter, and how much of each stroke is covered so far?
export const onLine = (l, c, pts, tol = 9) => { const all = strokes(l, c).flat(), e = even(pts), d = e.map(p => far(p, all)); return d.filter(v => v <= tol).length / d.length > 0.86 && Math.max(...d) < tol * 2.1; };
export const covered = (l, c, lines, tol = 9) => { const all = lines.flatMap(even); return strokes(l, c).map(s => all.length ? s.filter(p => far(p, all) <= tol).length / s.length : 0); };
// from memory: slide and stretch what was drawn onto the letter, a little, then compare
const box = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
function fit(l, c, pts) {
  const T = strokes(l, c).flat(), a = box(pts), b = box(T), size = (u, v) => Math.max(0.62, Math.min(1.6, v > 14 && u > 4 ? v / u : 1)), sx = size(a[2] - a[0], b[2] - b[0]), sy = size(a[3] - a[1], b[3] - b[1]);
  const dy = (b[1] + b[3]) / 2 - (a[1] + a[3]) / 2, cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, P = pts.map(p => [(p[0] - cx) * sx + (b[0] + b[2]) / 2, (p[1] - cy) * sy + (b[1] + b[3]) / 2]);
  const d1 = P.map(p => far(p, T)), d2 = T.map(p => far(p, P)), mean = d => d.reduce((s, v) => s + v, 0) / d.length, over = d => d.filter(v => v > 10).length / d.length, part = Math.max(...strokes(l, c).map(s => over(s.map(p => far(p, P)))));
  const gap = l === 'hebrew' && 'הח'.includes(c) ? far([31.5, 37], P) : null; // he has a gap at the top of its left leg; het does not
  return { off: (mean(d1) + mean(d2)) / 2 + Math.max(0, Math.abs(dy) - 14) * 0.35 + Math.abs(Math.log(sx)) * 2.2 + Math.abs(Math.log(sy)) * 5, miss: gap != null && (c === 'ה' ? gap < 5 : gap > 6) ? 1 : Math.max(over(d1), over(d2), part * 0.5) };
}
// { ok, like }: like is another letter it looks more like
export function judge(l, c, lines) {
  const pts = lines.flatMap(even); if (pts.length < 6) return { ok: false }; const me = fit(l, c, pts); let like = null, best = me.off - 1.1;
  for (const o of [...ABC[l].first, ...ABC[l].last]) if (o !== c) { const f = fit(l, o, pts); if (f.off < best && f.miss < 0.12) { best = f.off; like = o; } }
  return { ok: me.off < 6.2 && me.miss < 0.13 && !like, like, off: me.off, miss: me.miss };
}
