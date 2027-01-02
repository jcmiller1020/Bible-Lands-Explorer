// A small window over everything else, shared by the writing game and the verse game: it keeps the keyboard inside, and closes with Escape.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export class Panel {
  constructor(label, cls, closed) {
    this.from = document.activeElement; this.closed = closed; const el = this.el = document.createElement('div'); el.className = 'sc-ev jn ' + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
    el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) this.press(b.dataset.p, b); });
    for (const k of ['keydown', 'keyup']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keyup') return; if (e.code === 'Escape') this.close(); else if (e.code === 'Tab') { const f = [...el.querySelectorAll('button:not([disabled]),a,textarea')].filter(b => b.offsetParent), a = document.activeElement; if (e.shiftKey && (a === f[0] || !f.includes(a))) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });
    document.body.append(el);
  }
  frame(title, sub, body, foot = '') { this.el.innerHTML = `<div class="ev-box"><div class="ev-h"><div><b>${esc(title)}</b><span>${esc(sub)}</span></div><button class="ev-x" data-p="x" aria-label="Close">×</button></div><div class="ev-b">${body}</div>${foot ? `<div class="ev-f">${foot}</div>` : ''}</div>`; }
  $(s) { return this.el.querySelector(s); }
  close() { if (this.over) return; this.over = true; this.end && this.end(); this.el.remove(); const f = this.from; if (f && f.isConnected && f !== document.body && f.focus) f.focus(); this.closed && this.closed(); }
}
