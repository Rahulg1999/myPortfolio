/* Keyboard, mouse, touch and gamepad, folded into one small state each frame. */
import { opt, clamp, isTouch } from './core.js';
import { spot } from './stage.js';
export class Input {
  constructor(canvas, onPause) {
    this.keys = new Set(); this.dx = this.dy = 0; this.hits = {}; this.fire = false; this.canvas = canvas; this.stick = [0, 0]; this.t = {}; this.touch = isTouch; this.onPause = onPause; this.live = false; this.pad = [];
    addEventListener('keydown', e => { if (!this.live) return; const c = e.code; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft'].includes(c) || (e.ctrlKey && !e.metaKey)) e.preventDefault(); if (e.repeat) return; this.keys.add(c); if (c === 'Space') this.hits.jump = true; if (c === 'ShiftLeft' || c === 'ShiftRight') this.hits.dash = true; if (c === 'KeyQ') this.hits.swap = 1; if (/^Digit[123]$/.test(c)) this.hits.gun = +c[5]; });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.drop());
    /* the browser can lose a button release (Control-click on a Mac, letting go outside the window), so every mouse event also says whether the left button is really down */
    for (const k of ['mousemove', 'mousedown', 'mouseup']) addEventListener(k, e => { if (!(e.buttons & 1)) this.fire = false; }, true);
    canvas.addEventListener('mousedown', e => { if (!this.live) return; if (this.locked === false && document.pointerLockElement !== canvas && !this.touch) this.lock(); if (e.button === 0) this.fire = true; if (e.button === 2) this.hits.line = true; e.preventDefault(); });
    canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('contextmenu', e => { if (this.live) e.preventDefault(); });
    addEventListener('mousemove', e => { if (!this.live || document.pointerLockElement !== canvas) return; if (Math.abs(e.movementX) > 420 || Math.abs(e.movementY) > 420) return; this.dx += e.movementX; this.dy += e.movementY; });
    addEventListener('wheel', e => { if (this.live && Math.abs(e.deltaY) > 4 && performance.now() - (this.wheelT || 0) > 160) { this.wheelT = performance.now(); this.hits.swap = Math.sign(e.deltaY); } }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; if (on && !this.live) { this.locked = false; document.exitPointerLock(); return; } /* the lock can arrive after the run has ended */ if (this.locked && !on && this.live) onPause(); this.locked = on; }); this.locked = false; this.touches();
  }
  lock() { if (this.touch) return; try { const p = this.canvas.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch (e) { /* the mouse still works through a click */ } }); } catch (e) { this.canvas.requestPointerLock?.(); } }
  free() { if (document.pointerLockElement) { this.locked = false; document.exitPointerLock(); } }
  drop() { this.keys.clear(); this.fire = false; this.hits = {}; this.stick = [0, 0]; this.t = {}; this.dx = this.dy = 0; }
  touches() {
    const S = document.getElementById('stick'), knob = S.firstElementChild, L = document.getElementById('lookpad'); let sid = null, ox = 0, oy = 0, lid = null, lx = 0, ly = 0;
    const cap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } };
    S.addEventListener('pointerdown', e => { sid = e.pointerId; [ox, oy] = spot(e); cap(S, e); S.classList.add('on'); S.style.setProperty('--kx', ox - S.offsetLeft + 'px'); S.style.setProperty('--ky', oy - S.offsetTop + 'px'); });
    S.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const [cx, cy] = spot(e), dx = cx - ox, dy = cy - oy, l = Math.hypot(dx, dy) || 1, m = Math.min(l, 52); this.stick = [dx / l * clamp((m - 6) / 34), -dy / l * clamp((m - 6) / 34)]; knob.style.transform = `translate(${dx / l * m}px,${dy / l * m}px)`; });
    const up = e => { if (e.pointerId !== sid) return; sid = null; this.stick = [0, 0]; S.classList.remove('on'); knob.style.transform = ''; S.style.removeProperty('--kx'); S.style.removeProperty('--ky'); }; S.addEventListener('pointerup', up); S.addEventListener('pointercancel', up);
    const look = (el) => { el.addEventListener('pointerdown', e => { lid = e.pointerId; [lx, ly] = spot(e); cap(el, e); }); el.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; const [cx, cy] = spot(e); this.dx += (cx - lx) * 2.7; this.dy += (cy - ly) * 2.3; lx = cx; ly = cy; }); }; look(L);
    for (const b of document.querySelectorAll('#touch button')) { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (opt.haptic) navigator.vibrate?.(9); cap(b, e); if (k === 'pause') return this.onPause(); if (k === 'swap') this.hits.swap = 1; else { this.hits[k] = true; this.t[k] = true; } lid = e.pointerId; [lx, ly] = spot(e); }); b.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; const [cx, cy] = spot(e); this.dx += (cx - lx) * 2.7; this.dy += (cy - ly) * 2.3; lx = cx; ly = cy; }); const off = () => { b.classList.remove('on'); this.t[k] = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  }
  read(live) {
    const k = this.keys, on = c => k.has(c), h = this.hits; let x = (on('KeyD') || on('ArrowRight') ? 1 : 0) - (on('KeyA') || on('ArrowLeft') ? 1 : 0) + this.stick[0], y = (on('KeyW') || on('ArrowUp') ? 1 : 0) - (on('KeyS') || on('ArrowDown') ? 1 : 0) + this.stick[1]; const s = .00009 * opt.sens; let dx = this.dx * s, dy = this.dy * s * (opt.invert ? -1 : 1);
    let jump = on('Space') || this.t.jump, duck = on('KeyC') || on('ControlLeft') || this.t.duck, fire = this.fire || this.autofire || this.t.fire; const hit = { ...h }; const g = navigator.getGamepads?.().find?.(q => q && q.connected && q.mapping === 'standard');
    if (g) { const d = v => Math.abs(v) < .16 ? 0 : v, B = g.buttons.map(b => b.pressed), was = this.pad; x += d(g.axes[0]); y -= d(g.axes[1]); const c = v => Math.sign(v) * v * v; dx += c(d(g.axes[2])) * .062 * opt.sens / 24; dy += c(d(g.axes[3])) * .046 * opt.sens / 24 * (opt.invert ? -1 : 1); jump ||= B[0]; duck ||= B[1]; fire ||= B[7]; const e = i => B[i] && !was[i]; if (e(0)) hit.jump = true; if (e(2) || e(5)) hit.dash = true; if (e(6) || e(4)) hit.line = true; if (e(3)) hit.swap = 1; if (e(9)) this.onPause(); this.pad = B; }
    this.dx = this.dy = 0; this.hits = {}; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (!live) return { x: 0, y: 0, dx: 0, dy: 0 }; return { x, y, dx, dy, jump, duck, fire, jumpHit: !!hit.jump, dashHit: !!hit.dash, lineHit: !!hit.line, swap: hit.swap || 0, gun: hit.gun || 0 };
  }
}
