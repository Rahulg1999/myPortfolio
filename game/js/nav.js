/* Move between buttons with arrow keys or a gamepad, by where things sit on screen. */
const see = e => { if (e.disabled || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; };
function layer() { const p = [...document.querySelectorAll('.panel.on')].at(-1); return p || document.getElementById(document.body.dataset.screen); }
export function move(dx, dy) {
  const box = layer(); if (!box) return false; const all = [...box.querySelectorAll('button,a[href],input,select')].filter(see); if (!all.length) return false;
  const now = document.activeElement; if (!all.includes(now)) { (box.querySelector('.go:not(:disabled)') || all[0]).focus(); return true; }
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; }, [x, y, a] = mid(now); let best = null, score = 1e9;
  for (const e of all) { if (e === now) continue; const [ex, ey, b] = mid(e), along = dx ? (ex - x) * dx : (ey - y) * dy; if (along < 4) continue; const gap = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), off = dx ? Math.abs(ey - y) : Math.abs(ex - x), s = along + (gap && 250 + gap * 4) + off * .3; /* the next one in the same row comes before a nearer one outside it */ if (s < score) { score = s; best = e; } }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } return true;
}
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
export function arrow(e) { const k = KEYS[e.key]; if (!k || e.target.matches?.('select') || (e.target.matches?.('input[type=range]') && k[0])) return; if (move(...k)) e.preventDefault(); }
let was = [], hold = 0;
/* A picks, B goes back, the stick or pad moves */
export function pad(back) {
  const g = navigator.getGamepads?.().find?.(q => q && q.connected && q.mapping === 'standard'); if (!g) return null;
  const b = g.buttons.map(q => q.pressed), old = was, e = i => b[i] && !old[i], [ax, ay] = g.axes, dx = b[15] || ax > .55 ? 1 : b[14] || ax < -.55 ? -1 : 0, dy = b[13] || ay > .55 ? 1 : b[12] || ay < -.55 ? -1 : 0, t = performance.now();
  if (dx || dy) { if (t > hold) { move(dy ? 0 : dx, dy); hold = t + (hold ? 170 : 380); } } else hold = 0;
  const first = old.length === 0; was = b; if (first) return b; if (e(0)) { if (layer()?.contains(document.activeElement)) document.activeElement.click(); else move(0, 1); } if (e(1) || e(9)) back(); return b;
}
export const settle = b => { was = b; };
