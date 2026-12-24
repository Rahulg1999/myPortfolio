/* Menus and the in-game overlay. */
import { fest, today, picked, next, nameOf, FESTS, words } from './fest.js';
import { LEVELS, ENDLESS, byId } from './levels.js';
import { save, persist, opt, fmtTime, THREADS, diyaCount, isTouch, clamp } from './core.js';
import { play, levels, wake, score } from './sound.js';
import { CUT_BONUS } from './game.js';
import { GUNS, BASE, hasGun, carried } from './arms.js';
import { canFull, standalone } from './stage.js';
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
const $ = id => document.getElementById(id), MEDALS = ['Bronze', 'Silver', 'Gold', 'Neon'];
const pop = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
export const medalOf = l => save.best[l.id] ? l.medals.filter(m => save.best[l.id] <= m).length : 0;
export const isOpen = i => opt.all || i === 0 || !!save.cleared[LEVELS[i - 1].id] || !!save.cleared[LEVELS[i].id];
export class Ui {
  constructor() {
    this.pick = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, LEVELS.findIndex((l, i) => !save.cleared[l.id] && isOpen(i))))] || LEVELS[0]; this.stack = []; this.last = {};
    document.addEventListener('click', e => { const o = e.target.closest('[data-open]'), c = e.target.closest('[data-close]'); if (o) this.open(o.dataset.open); if (c) this.close(); if (e.target.closest('button')) play('ui'); });
    $('run').onclick = () => this.start(this.pick); $('endless').onclick = () => this.start(ENDLESS); $('resume').onclick = () => this.app.resume(); $('again2').onclick = $('again').onclick = () => { this.closeAll(); this.app.restart(); }; $('quit').onclick = $('home').onclick = () => { this.closeAll(); this.app.menu(); };
    $('next').onclick = () => { const i = LEVELS.indexOf(this.res.def); this.closeAll(); if (i >= 0 && i < LEVELS.length - 1) this.start(LEVELS[i + 1]); else this.app.menu(); };
    $('arms').onclick = () => this.room(carried()); $('gunsBack').onclick = () => this.leave(); $('gRun').onclick = () => this.start(this.pick); $('resGun').onclick = () => { const k = this.res.found.at(-1); this.closeAll(); this.app.menu(); this.room(k); };
    $('home-hint').hidden = !isTouch || canFull || standalone; this.keys(); this.settings(); this.words(); this.menu();
  }
  /* everything on the page that names the jammers, and the festival's own name under the title */
  words() { for (const e of document.querySelectorAll('[data-say]')) e.textContent = words(e.dataset.say); $('fest').textContent = today ? fest.greet : fest.name; $('fest').title = fest.hi; document.body.dataset.fest = fest.id; }
  screen(s) { document.body.dataset.screen = s; }
  start(def) { this.app.start(def); }
  open(id) { const p = $(id); this.back = this.back || []; this.back.push(document.activeElement); this.stack.push(id); p.classList.add('on'); if (id === 'set') this.settings(); (p.querySelector('.go') || p.querySelector('button'))?.focus({ preventScroll: true }); }
  close() { const id = this.stack.pop(); if (!id) return false; $(id).classList.remove('on'); this.back.pop()?.focus?.({ preventScroll: true }); if (this.stack.length === 0 && document.body.dataset.screen === 'menu') this.menu(); return true; }
  closeAll() { while (this.stack.length) $(this.stack.pop()).classList.remove('on'); this.back = []; }
  keys() { const K = isTouch ? [['Move', 'Left thumb'], ['Look', 'Right thumb'], ['Shoot', 'Automatic'], ['Jump', 'Jump, twice in the air'], ['Slide', 'Hold Slide'], ['Line', 'Aim and tap Line']] : [['Move', 'W A S D'], ['Jump, twice in the air', 'Space'], ['Dash', 'Shift'], ['Slide', 'C'], ['Shoot', 'Left click'], ['Throw the line', 'Right click'], ['Swap weapon', 'Q'], ['Restart level', 'R'], ['Pause', 'Esc']]; $('keys').innerHTML = K.map(([a, b]) => `<div><span>${a}</span><kbd>${b}</kbd></div>`).join(''); }
  settings() {
    const chosen = this.app?.game.stale ? opt.fest : picked; /* a link can open a festival that is not the saved one */
    const R = [['sens', 'Look speed', 4, 80], ['fov', 'Field of view', 65, 105], ['volume', 'Sound', 0, 100], ['music', 'Music', 0, 100]], T = [['invert', 'Invert vertical look'], ['motion', 'Camera movement'], ['lines', 'Speed lines'], ['ghost', 'Race my best run'], ['assist', 'Assist: no damage, slower time, no medals'], ['all', 'Open every level and weapon'], ...(isTouch && navigator.vibrate ? [['haptic', 'Vibrate on touch']] : [])];
    $('opts').innerHTML = R.map(([k, n, a, b]) => `<label><span>${n}</span><input type="range" data-k="${k}" min="${a}" max="${b}" value="${opt[k]}"><output>${opt[k]}</output></label>`).join('') + T.map(([k, n]) => `<label><span>${n}</span><input type="checkbox" data-k="${k}" ${opt[k] ? 'checked' : ''}></label>`).join('') + `<label><span>Graphics</span><select data-k="quality">${[['auto', 'Automatic'], ['high', 'Sharpest'], ['low', 'Fastest']].map(([v, n]) => `<option value="${v}" ${opt.quality === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label><span>Festival</span><select data-k="fest"><option value="auto">Next one: ${nameOf(next.id)}</option>${Object.keys(FESTS).map(k => `<option value="${k}" ${chosen === k ? 'selected' : ''}>${FESTS[k].name}</option>`).join('')}</select></label>`;
    for (const el of $('opts').querySelectorAll('[data-k]')) el.oninput = () => { const k = el.dataset.k; opt[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; if (el.type === 'range') el.nextElementSibling.value = el.value; levels(); if (k === 'quality') { this.app.game.ink.scale = 1; this.app.game.ink.resize(); } if (k === 'fest') { this.app.game.redress(); } persist(); };
    const n = diyaCount(); $('threads').innerHTML = THREADS.map((t, i) => `<button ${n < t.need ? 'disabled' : ''} aria-pressed="${save.thread === i}" data-i="${i}"><i style="background:#${t.col.toString(16).padStart(6, '0')}"></i>${t.name}${n < t.need ? `, ${t.need - n} more diyas` : ''}</button>`).join(''); for (const b of $('threads').children) b.onclick = () => { save.thread = +b.dataset.i; persist(); this.app.game.fx.thread(); this.settings(); };
  }
  /* The day hangs on one string: kites in January, baubles at Christmas. The colour is the medal; only the picked one says its name. */
  menu() {
    const at = LEVELS.indexOf(this.pick), open = isOpen(at), last = LEVELS[at - 1]; document.body.classList.toggle('fresh', !Object.keys(save.cleared).length && !save.endless && !opt.all);
    $('levels').innerHTML = LEVELS.map((l, i) => {
      const o = isOpen(i), b = save.best[l.id], m = medalOf(l), on = i === at, says = b ? 'best ' + fmtTime(b) + (m ? ', ' + MEDALS[m - 1].toLowerCase() : '') : o ? 'not run yet' : 'locked';
      return `<button data-i="${i}" ${o ? '' : 'data-shut'} aria-pressed="${on}" aria-label="${l.name}, ${l.when.toLowerCase()}, ${says}" style="--q:${(1 - ((i - 3) / 3.5) ** 2).toFixed(3)}"><svg class="kite k${m}" viewBox="0 0 48 78" aria-hidden="true"><g class="halo">${fest.icon}</g>${fest.icon}${fest.spar || ''}${o ? `<text x="24" y="33">${i + 1}</text>` : '<path class="bolt" d="M18 24h12v9H18zM20.5 24v-2.5a3.5 3.5 0 0 1 7 0V24"/>'}</svg>${on ? `<span class="tag"><b>${l.name}</b>${b ? `<span>${fmtTime(b)}</span>` : o ? '' : `<span>Finish ${last.name} first</span>`}</span>` : ''}</button>`;
    }).join('');
    for (const b of $('levels').children) b.onclick = () => { const l = LEVELS[+b.dataset.i]; this.pick = l; this.menu(); this.app.preview(l); $('levels').children[+b.dataset.i].focus({ preventScroll: true }); };
    $('run').disabled = !open; $('run').lastElementChild.textContent = open ? 'Run' : 'Locked'; $('run').setAttribute('aria-label', open ? 'Run ' + this.pick.name : 'Locked. Finish ' + last.name + ' first');
    const fresh = BASE.filter(k => save.cuts >= GUNS[k].need && !save.seen.includes(k)); $('arms').classList.toggle('new', !!fresh.length); $('arms').setAttribute('aria-label', 'Weapons, ' + (fresh.length ? 'new: ' + GUNS[fresh.at(-1)].name : 'carrying ' + GUNS[carried()].name)); $('endless').setAttribute('aria-label', 'Endless' + (save.endless ? ', best ' + save.endless + ' metres' : ''));
  }
  /* ---------- weapon room: one tap picks a gun, there is no second step ---------- */
  room(k) { this.app.game.room = k; this.gunAt = k; this.screen('guns'); this.show(k, true); $('gunStrip').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
  leave() { this.app.game.room = null; this.screen('menu'); this.menu(); $('arms').focus({ preventScroll: true }); }
  show(k, quiet) {
    const G = GUNS[k], own = hasGun(k), left = G.need - save.cuts, i = LEVELS.indexOf(this.pick); this.gunAt = this.app.game.room = k; if (own) { save.gun = k; if (!save.seen.includes(k)) save.seen.push(k); persist(); if (!quiet) play('item'); }
    $('cutCount').textContent = save.cuts; $('gKind').textContent = G.kind; $('gName').textContent = G.name; $('gLine').textContent = words(G.line);
    $('gStats').innerHTML = ['Power', 'Speed', 'Reach'].map((n, q) => `<div><dt>${n}</dt><dd role="img" aria-label="${G.stats[q]} of 5">${[1, 2, 3, 4, 5].map(v => `<i class="${v <= G.stats[q] ? 'on' : ''}"></i>`).join('')}</dd></div>`).join('');
    $('gRun').hidden = !own; $('gLock').hidden = own; const go = isOpen(i) ? this.pick : LEVELS[0]; $('gRunWhat').textContent = go.name; $('gRun').onclick = () => this.start(go);
    if (!own) { $('gNeed').textContent = words(`{Do} ${left} more {${left === 1 ? 'one' : 'many'}}`); $('gBar').style.transform = `scaleX(${save.cuts / G.need})`; }
    $('gunStrip').innerHTML = BASE.map(q => { const o = hasGun(q); return `<button data-k="${q}" ${o ? '' : 'data-shut'} aria-pressed="${q === k}"><span class="hi">${GUNS[q].kind}</span><b>${GUNS[q].name}</b><span class="best">${q === carried() ? '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>Carrying' : o ? 'Tap to carry' : LOCK + GUNS[q].need + words(' {many}')}</span></button>`; }).join('');
    for (const b of $('gunStrip').children) b.onclick = () => { this.show(b.dataset.k); const n = $('gunStrip').querySelector(`[data-k=${b.dataset.k}]`); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  }
  result(r) {
    this.res = r; const d = r.def; $('resGun').hidden = !r.found.length; if (r.found.length) $('resGun').firstChild.textContent = 'New weapon: ' + GUNS[r.found.at(-1)].name; $('resName').textContent = d.name + (r.assist ? ', with assist' : ''); $('medals').hidden = !!d.endless; $('next').hidden = !!d.endless; const ix = LEVELS.indexOf(d); $('next').firstChild.textContent = ix === LEVELS.length - 1 ? 'Back to the city' : 'Next: ' + (LEVELS[ix + 1]?.name || '');
    if (d.endless) { $('resTime').textContent = r.metres + ' m'; $('resNote').textContent = r.best && r.prev ? `New best, up ${r.metres - r.prev} m.` : r.best ? 'First distance on the board.' : `Your best is ${r.prev} m.`; }
    else { $('resTime').textContent = fmtTime(r.time); const n = d.medals[r.medal]; $('resNote').textContent = r.assist ? 'Turn assist off to save a time.' : r.best && r.prev ? `New best by ${(r.prev - r.time).toFixed(2)} s.` : n ? `${(r.time - n).toFixed(2)} s off ${MEDALS[r.medal].toLowerCase()}.` : 'Nothing left to win here. Beat your own time.'; $('medals').innerHTML = d.medals.map((m, i) => `<li class="${i < r.medal ? 'won' : ''}" style="--i:${i}"><i class="medal m${i + 1}"></i><b>${MEDALS[i]}</b>${fmtTime(m).slice(0, -3)}</li>`).join(''); for (let i = 0; i < r.medal; i++) setTimeout(() => play('medal'), 850 + i * 140); }
    $('resStats').innerHTML = [[words('{Many} {done}'), r.cuts], ['Best chain', r.combo], ...(d.endless ? [] : [['Falls', r.falls], ['Diyas', `${r.held ?? r.diyas} of ${r.total}`]])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); this.app.done(); this.open('result'); if (d.endless) $('again').focus({ preventScroll: true });
  }
  /* ---------- overlay ---------- */
  enter(d) { clearTimeout(this.tt); $('tip').classList.remove('on'); this.say(d.name, d.hi); }
  say(a, b = '') { const s = $('say'); s.children[0].textContent = a; s.children[1].textContent = b; pop(s, 'on'); }
  tip(t) { t = words(t); if (isTouch || this.app.game.touch) t = t.replace('<k>W A S D</k>', '<k>Left thumb</k>').replace('<k>Space</k>', '<k>Jump</k>').replace(/<k>Left click<\/k> to shoot \w+/, 'You shoot what you aim at').replace(/<k>Right click<\/k>/g, '<k>Line</k>').replace('Hold <k>C</k>', 'Hold <k>Slide</k>').replace('hold <k>W</k>', 'keep pushing forward').replace('<k>Shift</k> to dash', 'Tap <k>Dash</k>'); const e = $('tip'); e.innerHTML = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 4600); }
  relay(n, of) { if (n > 1) this.say(n === of ? 'Last relay' : 'Signal restored', ''); this.relays(); }
  relays() { const L = this.app.game.level; $('relays').innerHTML = L.def.endless ? '' : L.relays.map(r => `<i class="${r.on ? 'on' : ''}"></i>`).join(''); }
  hearts(n) { [...$('hearts').children].forEach((h, i) => h.classList.toggle('off', i >= n)); }
  gun(a) { const G = GUNS[a.gun]; $('gunName').textContent = G.name; $('gunAmmo').textContent = a.gun === 'pichkari' ? Math.round(a.tank * 100) + '%' : G.base ? '' : a.ammo[a.gun]; document.body.classList.toggle('can-fire', !!G.push); document.body.classList.toggle('can-swap', a.ammo.ladi > 0 || a.ammo.rocket > 0); }
  mark(r) { if (r) pop($('mark'), r === 'kill' ? 'kill' : 'hit'), $('mark').classList.remove(r === 'kill' ? 'hit' : 'kill'); }
  cut(n, line) { const c = $('combo'); c.innerHTML = (line ? fest.words.line : fest.words.hit) + (n > 1 ? `<small>${n} in a row</small>` : ''); pop(c, 'on'); if (!this.app.game.def.endless) { $('bonus').textContent = '−' + CUT_BONUS + ' s'; pop($('clock'), 'gain'); clearTimeout(this.gt); this.gt = setTimeout(() => $('clock').classList.remove('gain'), 800); } }
  boss(on) { $('bossbar').hidden = !on; }
  frame(g) {
    const t = g.def.endless ? Math.max(0, Math.round(8 - g.p.z)) + ' m' : fmtTime(g.shownTime); if (t !== this.last.t) $('time').textContent = this.last.t = t;
    [...$('dash').children].forEach((d, i) => { const f = g.p.dashes > i ? 1 : g.p.dashes === i ? g.p.dashFill / 1.15 : 0; if (d.f !== f) { d.f = f; d.style.setProperty('--f', f); } });
    const a = g.aimed = g.state === 'play' && !g.p.pull ? g.arms.lineTarget() : null; if (!!a !== this.last.a) { this.last.a = !!a; $('cross').classList.toggle('lock', !!a); }
    if (g.arms.gun === 'pichkari') { const w = Math.round(g.arms.tank * 100); if (w !== this.last.w) $('gunAmmo').textContent = (this.last.w = w) + '%'; }
    if (g.boss?.awake) $('bossfill').style.transform = `scaleX(${1 - g.boss.frac})`; if (g.er) $('relays').textContent = g.lag < 26 ? 'Static ' + Math.max(0, Math.round(g.lag)) + ' m behind' : '';
  }
}
