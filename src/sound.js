// Keeps sound working on phones and tablets. An iPad only lets a page start sound when a finger lifts from the screen,
// and it cuts the sound off when it locks, when you switch apps or when the microphone is used. This wakes it again.
const list = new Set(), last = new WeakMap();
export const newContext = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const c = new AC(); list.add(c); return c; };
export const dropContext = c => { list.delete(c); try { c.close().catch(() => {}); } catch (e) {} };
const wait = ms => new Promise(r => setTimeout(r, ms));
const quiet = p => { if (p && p.catch) p.catch(() => {}); return p; };
// sometimes the sound says that it is running while its clock stands still
const stuck = c => { const l = last.get(c), now = performance.now(), t = c.currentTime; if (!l || t !== l.t || c.state !== 'running') { last.set(c, { t, now }); return false; } return now - l.now > 600; };
export function wake(c) {
  if (!c || c.state === 'closed') return;
  try { if (stuck(c)) { last.delete(c); quiet(c.suspend()).then(() => quiet(c.resume()), () => {}); } else if (c.state !== 'running') quiet(c.resume()); } catch (e) {}
}
// true when sound can really be heard, false when it is still blocked after a short wait
export async function ready(c, ms = 1200) { wake(c); for (let t = 0; c.state !== 'running' && t < ms; t += 60) await wait(60); return c.state === 'running'; }
const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} };
let ears = false;
export const loud = () => { if (!ears) session('playback'); }; // like a video: also heard when the side switch is on silent
export const listening = on => { if (ears === on) return; ears = on; session(on ? 'auto' : 'playback'); if (!on) setTimeout(() => list.forEach(wake), 300); }; // the microphone needs the normal setting
// some never come back: when touching the screen has not helped for a few seconds, they are closed, and their owner makes a new one
const since = new WeakMap(), touch = c => { const now = performance.now(); if (c.state === 'running') { since.delete(c); wake(c); return; } if (!since.has(c)) since.set(c, now); if (now - since.get(c) > 2500) dropContext(c); else wake(c); };
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, () => [...list].forEach(touch), { capture: true, passive: true });
const back = () => { if (!document.hidden) list.forEach(wake); };
document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); addEventListener('focus', back);
