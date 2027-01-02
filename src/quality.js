// Decides how sharply a town is drawn. In Auto it waits for steady slowness before giving up any sharpness,
// gives it back once things run smoothly, and never goes below LEVELS' last entry.
export const LEVELS = [[1, true], [0.85, true], [0.85, false], [0.7, false]]; // [share of full sharpness, soft shading in corners]
const SLOW = 28, FINE = 20, LAST = LEVELS.length - 1; // milliseconds per picture: under 36 a second is slow, over 50 is fine

export function makeQuality(pick = 'auto') {
  const q = { pick, level: 0, capped: false };
  let n, sum, skip, slow, fine, hold, first, raised;
  const go = l => { q.level = l; n = sum = slow = fine = 0; skip = 400; return true; };
  // a new town starts at full sharpness, and is given a moment to finish loading
  q.start = () => { hold = 10; first = 0; raised = 99; go(q.pick === 'smooth' ? LAST : 0); skip = 2500; };
  q.choose = p => { q.pick = p; q.capped = false; q.start(); skip = 400; };
  // ms: time since the last picture. Returns true when the level changed.
  q.tick = ms => {
    if (q.pick !== 'auto' || ms > 1000) return false; // a long gap is a hidden tab, not a slow machine
    if (skip > 0) { skip -= ms; return false; }
    sum += ms; n++; if (sum < 1000) return false;
    const avg = sum / n; n = sum = 0; raised++; // judged once a second
    slow = avg > SLOW ? slow + 1 : 0; fine = avg < FINE ? fine + 1 : 0;
    if (q.level === 0 && slow) first = avg;
    if (slow && !q.capped) {
      if (raised < 15 && slow >= 2) { raised = 99; hold = Math.min(hold * 3, 300); return go(q.level + 1); } // going back up didn't work: wait longer next time
      if (slow >= (q.level ? 3 : 5)) {
        if (q.level < LAST) return go(q.level + 1);
        if (avg > first * 0.88) { q.capped = true; return go(0); } // less sharpness didn't help (a phone in low-power mode is held to 30), so keep the good picture
      }
    }
    if (fine >= hold && q.level) { raised = 0; return go(q.level - 1); }
    return false;
  };
  q.start(); return q;
}
