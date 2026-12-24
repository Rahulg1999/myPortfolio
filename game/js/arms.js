/* What the runner carries: a popper, festival fireworks and the glowing line. */
import * as T from 'three';
import { Geo, S } from './mesh.js';
import { inkMaterial } from './ink.js';
import { C } from './kit.js';
import { clamp, damp, opt, save, TAU } from './core.js';
import { play } from './sound.js';

const K = { keep: true }, INK = 0x25122e, SKIN = 0x9a5f42, SLEEVE = 0xe0407a;
/* `base` guns never run out: you carry one, picked in the weapon room. The rest are found in levels. */
export const GUNS = {
  popper: { name: 'Popper', kind: 'Pocket pistol', base: true, need: 0, line: 'Fast and steady at any range.', stats: [2, 5, 4], rate: .115, dmg: 1, range: 95, kick: .5 },
  gulel: { name: 'Gulel', kind: 'Slingshot', base: true, need: 0, line: 'One marble goes through everything, shields too.', stats: [4, 2, 5], rate: .52, dmg: 5, range: 140, kick: 1.1 },
  chakri: { name: 'Chakri', kind: 'Spinning disc', base: true, need: 0, line: 'The disc jumps from {one} to {one}.', stats: [3, 3, 4], rate: .62, dmg: 3, range: 70, kick: .9 },
  pichkari: { name: 'Pichkari', kind: 'Water gun', base: true, need: 15, push: true, line: 'Spray down in the air and it lifts you.', stats: [3, 5, 2], rate: .05, dmg: .42, range: 26, kick: .22 },
  sutli: { name: 'Sutli', kind: 'String bomb', base: true, need: 40, push: true, line: 'Throw it at your feet to jump higher.', stats: [5, 1, 2], rate: .95, dmg: 6, range: 60, kick: 1.3 },
  ladi: { name: 'Ladi', push: true, rate: .6, dmg: 7, range: 24, kick: 1.7, ammo: 8, note: 'Firecracker string. Pushes you back' },
  rocket: { name: 'Rocket', push: true, rate: .75, dmg: 9, range: 120, kick: 1.5, ammo: 5, note: 'Diwali rocket. Throws you too' }
};
export const BASE = Object.keys(GUNS).filter(k => GUNS[k].base);
export const hasGun = k => opt.all || save.cuts >= GUNS[k].need;
export const carried = () => GUNS[save.gun]?.base && hasGun(save.gun) ? save.gun : 'popper';
const hand = (g, x, y, z, s = 1) => { g.at(x, y, z, 0, s); g.rod([.012, -.055, .075], [0, .035, -.01], .05, SKIN, { seg: 9, r1: .042, keep: true, cap: true }); for (let i = 0; i < 4; i++) { const y = -.062 + i * .031, z = -.034 - i * .006; g.rod([.03, y, z + .03], [-.022, y, z - .012], .0175, SKIN, { seg: 7, keep: true, cap: true }).rod([-.022, y, z - .012], [-.046, y - .002, z + .03], .016, SKIN, { seg: 7, r1: .013, keep: true, cap: true }); } g.rod([.034, .02, .02], [.026, .066, -.045], .02, SKIN, { seg: 7, r1: .014, keep: true, cap: true }); g.rod([0, -.03, .06], [.05, -.14, .42], .062, SLEEVE, { seg: 8, r1: .1, keep: true, cap: true }); g.rod([.004, -.036, .075], [.012, -.056, .13], .072, C.gold, { seg: 8, keep: true, cap: true }); g.pop(); };
function build(kind) {
  const g = new Geo();
  if (kind === 'popper') { g.rod([0, .1, -.06], [0, .1, -.36], .036, C.brass, { seg: 12, keep: true }).rod([0, .1, -.36], [0, .1, -.43], .036, C.brass, { seg: 12, r1: .062, keep: true }).rod([0, .1, -.424], [0, .1, -.43], .046, INK, { seg: 12, keep: true }).rod([0, .1, -.3], [0, .1, -.325], .046, C.red, { seg: 12, keep: true }); g.rod([0, .09, .07], [0, .09, -.1], .052, C.red, { seg: 12, r1: .058, keep: true }).rod([0, .09, .1], [0, .09, .07], .02, C.red, { seg: 12, r1: .052, keep: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.rod([Math.cos(a) * .045, .09 + Math.sin(a) * .045, -.1], [Math.cos(a) * .045, .09 + Math.sin(a) * .045, -.108], .015, C.gold, { seg: 6, keep: true }); } g.rod([0, .06, .06], [0, -.1, .1], .032, C.wood, { seg: 7, r1: .042, keep: true }).box(0, .128, -.34, .01, .03, .018, INK, K).rod([0, .13, .08], [0, .165, .11], .011, C.gold, { seg: 5, keep: true }); }
  if (kind === 'ladi') { g.rod([0, .08, .12], [0, .08, -.3], .06, C.wood, { seg: 8, keep: true }).box(0, -.08, .07, .06, .16, .09, C.wood, K); for (let r = 0; r < 4; r++) for (const s of [-1, 1]) { const z = -.02 - r * .085; g.rod([s * .03, .15, z], [s * .13, .13, z - .02], .026, r % 2 ? C.red : C.rani, { seg: 7, keep: true }).rod([s * .13, .13, z - .02], [s * .16, .125, z - .025], .009, C.gold, K); } for (const x of [-.04, .04]) g.rod([x, .08, -.3], [x, .08, -.46], .044, INK, { seg: 9, keep: true }); }
  if (kind === 'rocket') { g.rod([0, .09, .16], [0, .09, -.36], .082, 0x27357f, { seg: 10, keep: true }).rod([0, .09, -.35], [0, .09, -.4], .098, C.gold, { seg: 10, keep: true }).box(0, -.09, .04, .06, .15, .08, C.wood, K).rod([0, .09, -.38], [0, .09, -.52], .052, C.red, { seg: 9, keep: true }).rod([0, .09, -.52], [0, .09, -.62], .066, C.gold, { seg: 9, r1: .004, keep: true }); }
  if (kind === 'gulel') { g.rod([0, -.13, .07], [0, .05, 0], .03, C.wood, { seg: 8, r1: .034, keep: true, cap: true }); for (const s of [-1, 1]) { g.rod([0, .04, 0], [s * .105, .15, -.05], .032, C.wood, { seg: 8, r1: .026, keep: true, cap: true }).rod([s * .105, .15, -.05], [s * .115, .25, -.07], .026, C.wood, { seg: 8, keep: true, cap: true }).rod([s * .113, .21, -.065], [s * .113, .24, -.07], .033, C.gold, { seg: 8, keep: true, cap: true }).rod([s * .113, .225, -.065], [s * .03, .17, .15], .012, C.red, { seg: 5, keep: true }); } g.box(0, .14, .15, .075, .06, .03, INK, K).ball(0, .17, .125, .034, C.gold, { seg: 9, rows: 6, keep: true }); }
  if (kind === 'chakri') { g.rod([0, -.12, .09], [0, .06, .03], .034, C.wood, { seg: 8, keep: true, cap: true }).rod([0, .1, .1], [0, .1, -.2], .036, C.brass, { seg: 9, keep: true, cap: true }).rod([0, .1, -.2], [0, .1, -.27], .02, INK, { seg: 7, keep: true, cap: true }); const cs = [C.red, C.gold, C.rani, C.gold, C.teal, C.gold]; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = (i + 1) / 18 * TAU, q = (t, z, R = .165) => [Math.cos(t) * R, .1 + Math.sin(t) * R, z]; for (const z of [-.21, -.25]) g.tri([0, .1, z], q(a, z), q(b, z), cs[i % 6], { both: true, keep: true }); g.quad(q(a, -.21), q(b, -.21), q(b, -.25), q(a, -.25), C.brass, { both: true, keep: true, id: 91 }); if (i % 3 === 0) g.tri(q(a, -.23), q(b, -.23), q(a + .3, -.23, .215), INK, { both: true, keep: true }); } g.ball(0, .1, -.27, .034, C.gold, { seg: 8, rows: 5, keep: true }); }
  if (kind === 'pichkari') { g.rod([0, .09, .1], [0, .09, -.34], .054, C.teal, { seg: 12, keep: true, cap: true }); for (const z of [.09, -.1, -.31]) g.rod([0, .09, z], [0, .09, z - .035], .063, C.gold, { seg: 12, keep: true, cap: true }); g.rod([0, .09, -.34], [0, .09, -.45], .04, C.brass, { seg: 10, r1: .017, keep: true, cap: true }).rod([0, .09, .1], [0, .09, .24], .017, C.steel, { seg: 7, keep: true }).rod([-.07, .09, .25], [.07, .09, .25], .022, C.red, { seg: 8, keep: true, cap: true }).ball(0, .195, -.1, .075, C.rani, { seg: 11, rows: 7, keep: true }).rod([0, .27, -.1], [0, .29, -.1], .03, C.gold, { seg: 8, keep: true, cap: true }).rod([0, .05, .03], [0, -.12, .08], .032, C.wood, { seg: 7, r1: .04, keep: true, cap: true }); }
  if (kind === 'sutli') { g.ball(0, .12, -.07, .115, C.green, { seg: 13, rows: 8, keep: true }); for (let k = 0; k < 4; k++) for (let i = 0; i < 14; i++) { const q = t => { const a = Math.cos(t) * .118, b = Math.sin(t) * .118, c = Math.cos(k * .8), s = Math.sin(k * .8); return k === 3 ? [a, .12, -.07 + b] : [a * c, .12 + b, -.07 + a * s]; }; g.rod(q(i / 14 * TAU), q((i + 1) / 14 * TAU), .0085, C.gold, { seg: 4, keep: true }); } g.rod([0, .23, -.07], [.03, .31, -.09], .012, INK, { seg: 6, keep: true, cap: true }).ball(.034, .325, -.092, .024, C.gold, { seg: 7, rows: 5, style: S.glow }); }
  return g;
}
export class Arms {
  constructor(game) {
    this.g = game; this.mat = inkMaterial({ view: true, double: true }); this.right = new T.Group(); this.left = new T.Group(); this.right.scale.setScalar(.92); this.left.scale.setScalar(.66); game.ink.view.add(this.right, this.left); this.models = {};
    for (const k in GUNS) { const o = new T.Group(), h = new Geo(); hand(h, 0, -.02, .055); o.hand = h.build(this.mat); o.add(build(k).build(this.mat), o.hand); o.visible = false; this.models[k] = o; this.right.add(o); }
    const f = new Geo(); f.rod([-.13, 0, 0], [.13, 0, 0], .028, C.wood, { seg: 8, keep: true }).rod([-.075, 0, 0], [.075, 0, 0], .062, C.gold, { seg: 12, keep: true }); for (const s of [-1, 1]) f.rod([s * .075, 0, 0], [s * .095, 0, 0], .1, C.red, { seg: 14, keep: true }); this.spool = f.build(this.mat); const h = new Geo(); hand(h, 0, -.05, .08, 1); this.left.add(h.build(this.mat), this.spool); this.spool.position.set(0, .03, -.02);
    const r = new Geo(); r.rod([0, 0, .3], [0, 0, -.25], .11, C.red, { seg: 8, keep: true }).rod([0, 0, -.25], [0, 0, -.5], .14, C.gold, { seg: 8, r1: .01, keep: true }).rod([.1, 0, .2], [.1, 0, 1.3], .025, C.wood, K); const b = new Geo(); b.ball(0, 0, 0, .2, C.green, { seg: 10, rows: 7, keep: true }).rod([0, .18, 0], [.08, .36, 0], .03, INK, { keep: true }).ball(.08, .38, 0, .07, C.gold, { seg: 6, rows: 4, style: S.glow });
    const d = new Geo(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, e = (i + 1) / 12 * TAU; d.tri([0, 0, 0], [Math.cos(a) * .42, 0, Math.sin(a) * .42], [Math.cos(e) * .42, 0, Math.sin(e) * .42], i % 2 ? C.gold : C.red, { both: true, keep: true }); if (i % 3 === 0) d.tri([Math.cos(a) * .42, 0, Math.sin(a) * .42], [Math.cos(e) * .42, 0, Math.sin(e) * .42], [Math.cos(a + .6) * .62, 0, Math.sin(a + .6) * .62], INK, { both: true, keep: true }); }
    this.shots = { rocket: r, sutli: b, chakri: d }; this.rockets = []; this.reset(true);
  }
  reset(full) { this.base = this.gun = carried(); if (full) this.ammo = { [this.base]: Infinity, ladi: 0, rocket: 0 }; this.tank = 1; this.dryT = 0; this.cool = 0; this.kick = 0; this.lineCool = 0; this.throwT = 0; this.lineShow = 0; this.swayX = this.swayY = 0; this.swap = 0; for (const r of this.rockets) r.o.removeFromParent(); this.rockets = []; this.show(); }
  show() { for (const k in this.models) this.models[k].visible = k === this.gun; }
  pick(k) { if (this.gun === k || !(this.ammo[k] > 0)) return; this.gun = k; this.swap = 1; this.show(); play('item'); this.g.ui.gun(this); }
  cycle(d) { const l = [this.base, 'ladi', 'rocket'].filter(k => this.ammo[k] > 0); this.pick(l[(l.indexOf(this.gun) + d + l.length) % l.length]); }
  give(k) { this.ammo[k] = GUNS[k].ammo; this.gun = k; this.swap = 1; this.show(); this.g.ui.gun(this); this.g.ui.say(GUNS[k].name, GUNS[k].note); play('item'); }

  /* best thing near the crosshair within a cone */
  aim(cone, range, list) {
    const p = this.g.p, h = p.head(), l = p.look(); let best = null, score = 1e9;
    for (const t of list) { const dx = t.x - h[0], dy = t.y - h[1], dz = t.z - h[2], d = Math.hypot(dx, dy, dz); if (d > range || d < .5) continue; const c = (dx * l[0] + dy * l[1] + dz * l[2]) / d; const a = Math.acos(clamp(c, -1, 1)) - Math.atan((t.r || .5) / d); if (a > cone) continue; const s = Math.max(0, a) * 60 + d * .35; if (s < score && this.g.level.world.clear(h, [t.x, t.y, t.z], b => !b.thin && b !== this.g.boss?.solid && !(t.f?.d.ground && Math.hypot(b.x - t.x, b.z - t.z) < .1))) { best = t; score = s; } }
    return best && { ...best, d: Math.hypot(best.x - h[0], best.y - h[1], best.z - h[2]) };
  }
  things(cut) { const l = this.g.foes.list.map(f => { const c = this.g.foes.centre(f); return { f, x: c[0], y: c[1], z: c[2], r: f.r }; }); if (this.g.boss) l.push(...this.g.boss.targets().filter(t => !cut || !t.armour).map(t => ({ ...t, boss: t }))); return l; }
  muzzle() { const p = this.g.p, h = p.head(), l = p.look(), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw); return [h[0] + l[0] * .9 + rx * .3, h[1] + l[1] * .9 - .22, h[2] + l[2] * .9 + rz * .3]; }
  hurt(t, n) { const p = this.g.p; const r = t.boss ? this.g.boss.damage(t.boss, n) : this.g.foes.damage(t.f, n, [p.x, p.y, p.z]); this.g.ui.mark(r); if (r === 'hit') play('hit'); return r; }

  fire() {
    if (!(this.ammo[this.gun] > 0)) { this.gun = this.base; this.show(); }
    const k = this.gun, G = GUNS[k], p = this.g.p, l = p.look(); if (this.cool > 0) return;
    if (k === 'pichkari') { if (this.tank < .03) { this.cool = .22; this.dryT = .3; play('dry'); return; } this.tank -= G.rate / 1.7; this.dryT = .3; }
    this.cool = G.rate; this.kick = Math.max(this.kick, G.kick); if (!G.base) this.ammo[k]--;
    this[k](G, p, p.head(), l, this.muzzle());
    if (!(this.ammo[k] > 0)) setTimeout(() => { if (!(this.ammo[this.gun] > 0)) { this.gun = this.base; this.swap = 1; this.show(); this.g.ui.gun(this); } }, 260);
    this.g.ui.gun(this);
  }
  /* where a straight shot lands, with a puff on whatever it hits */
  land(h, d, range, puff = 'cream') { const r = this.g.level.world.ray(h[0], h[1], h[2], ...d, range), t = r ? r.t : range, e = [h[0] + d[0] * t, h[1] + d[1] * t, h[2] + d[2] * t]; if (r && puff) this.g.fx.puff(e[0] + r.nx * .15, e[1] + r.ny * .15, e[2] + r.nz * .15, puff, 2, .13, 1.6, .22); return e; }
  popper(G, p, h, l, m) {
    play('shot'); const t = this.aim(this.g.touch ? .07 : .024, G.range, this.things()), s = (Math.random() - .5) * .012;
    if (t) this.hurt(t, G.dmg); this.g.fx.tracer(m, t ? [t.x, t.y, t.z] : this.land(h, [l[0] + s, l[1] + s, l[2]], G.range));
  }
  gulel(G, p, h, l, m) {
    play('gulel'); const t = this.aim(this.g.touch ? .08 : .03, G.range, this.things()); let d = l; if (t) { const n = t.d; d = [(t.x - h[0]) / n, (t.y - h[1]) / n, (t.z - h[2]) / n]; }
    const e = this.land(h, d, G.range), far = Math.hypot(e[0] - h[0], e[1] - h[1], e[2] - h[2]); this.g.fx.tracer(m, e, .1);
    for (const q of this.things()) { const v = [q.x - h[0], q.y - h[1], q.z - h[2]], a = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (q.f && q.f === t?.f || q.boss && t?.boss && q.x === t.x && q.z === t.z) { this.hurt(q, G.dmg); continue; } if (a > 0 && a < far + q.r && Math.hypot(v[0] - d[0] * a, v[1] - d[1] * a, v[2] - d[2] * a) < q.r + .25) this.hurt(q, G.dmg); }
  }
  chakri(G, p, h, l, m) { play('chakri'); this.launch('chakri', m, l, 46, { left: 3, hit: new Set(), goal: this.aim(this.g.touch ? .1 : .06, G.range, this.things()) }); }
  pichkari(G, p, h, l, m) {
    play('water'); const t = this.aim(this.g.touch ? .15 : .09, G.range, this.things()); const s = () => (Math.random() - .5) * .05; if (t) this.hurt(t, G.dmg);
    const e = t ? [t.x, t.y, t.z] : this.land(h, [l[0] + s(), l[1] + s(), l[2] + s()], G.range, null); for (const q of [Math.random() * .5, .5 + Math.random() * .5, 1]) this.g.fx.puff(m[0] + (e[0] - m[0]) * q, m[1] + (e[1] - m[1]) * q, m[2] + (e[2] - m[2]) * q, 'teal', 1, q === 1 ? .22 : .13, 1.2, .2);
    if (p.grounded || p.pull || p.wall) return; if (l[1] < 0) p.vy = Math.max(p.vy, Math.min(8, p.vy - l[1] * 2.1)); const x = p.vx - l[0] * .8, z = p.vz - l[2] * .8; if (Math.hypot(x, z) < Math.max(18, p.speed)) { p.vx = x; p.vz = z; }
  }
  sutli(G, p, h, l, m) { /* lobs onto what you aim at, so you never have to guess the drop */
    play('throw'); const q = this.aim(this.g.touch ? .13 : .09, G.range, this.things()); if (!q) return this.launch('sutli', m, [l[0], l[1] + .14, l[2]], 27, { fall: 24 });
    const v = [q.x - m[0], q.y - m[1], q.z - m[2]], t = Math.max(.12, Math.hypot(...v) / 34), w = [v[0] / t, v[1] / t + 12 * t, v[2] / t]; this.launch('sutli', m, w, Math.hypot(...w), { fall: 24 });
  }
  ladi(G, p, h, l, m) {
    play('ladi'); this.g.shake(.16); this.g.fx.puff(m[0], m[1], m[2], 'gold', 5, .22, 5, .16); for (const t of this.things()) { const dx = t.x - h[0], dy = t.y - h[1], dz = t.z - h[2], d = Math.hypot(dx, dy, dz); if (d > G.range) continue; const c = (dx * l[0] + dy * l[1] + dz * l[2]) / d; if (Math.acos(clamp(c, -1, 1)) - Math.atan(t.r / d) < .15 && this.g.level.world.clear(h, [t.x, t.y, t.z], b => b !== this.g.boss?.solid)) this.hurt(t, d < 9 ? 7 : d < 16 ? 4 : 2); }
    for (let i = 0; i < 7; i++) this.g.fx.tracer(m, this.land(h, [0, 1, 2].map(q => l[q] + (Math.random() - .5) * .2), G.range, null), .06);
    const k = p.grounded ? 3 : 10.5; p.vx -= l[0] * k; p.vz -= l[2] * k; if (!p.grounded) p.vy = Math.max(p.vy, 0) - l[1] * k;
  }
  rocket(G, p, h, l, m) { play('rocket'); const t = this.aim(.05, 90, this.things()); let d = l; if (t) { const v = [t.x - m[0], t.y - m[1], t.z - m[2]], n = Math.hypot(...v); d = v.map(q => q / n); } this.launch('rocket', m, d, 48); }
  launch(kind, m, d, speed, o = {}) {
    const n = Math.hypot(...d); d = d.map(q => q / n); const q = this.shots[kind].build(this.mat2 ||= inkMaterial({ double: true })); this.g.ink.scene.add(q); q.position.set(...m);
    if (kind === 'rocket') q.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), new T.Vector3(...d)); this.rockets.push({ kind, o: q, x: m[0], y: m[1], z: m[2], d, s: speed, t: 0, ...o });
  }
  /* rockets, bombs and discs in flight; returns false once spent */
  fly(r, dt) {
    const g = this.g; r.t += dt; const things = this.things();
    if (r.goal) { const q = things.find(t => r.goal.f ? t.f === r.goal.f : t.boss && Math.hypot(t.x - r.goal.x, t.z - r.goal.z) < 6); if (q) { const v = [q.x - r.x, q.y - r.y, q.z - r.z], n = Math.hypot(...v) || 1; r.d = v.map(k => k / n); } else r.goal = null; }
    if (r.fall) { const v = [r.d[0] * r.s, r.d[1] * r.s - r.fall * dt, r.d[2] * r.s]; r.s = Math.hypot(...v); r.d = v.map(k => k / r.s); }
    const s = r.s * dt, hit = r.goal ? null : g.level.world.ray(r.x, r.y, r.z, ...r.d, s + .2), near = things.find(t => { if (r.hit?.has(t.f || t.boss.n || 'core')) return false; const vx = t.x - r.x, vy = t.y - r.y, vz = t.z - r.z, a = clamp(vx * r.d[0] + vy * r.d[1] + vz * r.d[2], 0, s); return Math.hypot(vx - r.d[0] * a, vy - r.d[1] * a, vz - r.d[2] * a) < t.r + .3; }), m = hit ? Math.max(0, hit.t - .15) : s;
    r.x += r.d[0] * m; r.y += r.d[1] * m; r.z += r.d[2] * m; r.o.position.set(r.x, r.y, r.z);
    if (r.kind === 'chakri') {
      r.o.rotation.y += dt * 34; if (Math.random() < .5) g.fx.puff(r.x, r.y, r.z, 'gold', 1, .09, 1, .22);
      if (near) { r.hit.add(near.f || near.boss.n || 'core'); this.hurt(near, GUNS.chakri.dmg); g.fx.ring(near.x, near.y, near.z, 1.6, .16); if (--r.left <= 0) return false; const next = this.things().filter(t => t.f && !r.hit.has(t.f) && Math.hypot(t.x - r.x, t.y - r.y, t.z - r.z) < 16 && g.level.world.clear([r.x, r.y, r.z], [t.x, t.y, t.z], b => !b.thin && !t.f.d.ground)).sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y, a.z - r.z) - Math.hypot(b.x - r.x, b.y - r.y, b.z - r.z))[0]; if (!next) return false; r.goal = next; return true; }
      return !hit && r.t < 1.7;
    }
    r.o.rotateZ(dt * 12); if (Math.random() < .7) g.fx.puff(r.x - r.d[0] * .5, r.y - r.d[1] * .5, r.z - r.d[2] * .5, 'cream', 1, r.kind === 'sutli' ? .1 : .2, .8, .4);
    if (!hit && !near && r.t < 2.6) return true; r.kind === 'sutli' ? this.blast(r.x, r.y, r.z, 4.2, GUNS.sutli.dmg, 15.5) : this.blast(r.x, r.y, r.z, 6, GUNS.rocket.dmg, 21); return false;
  }
  blast(x, y, z, R, dmg, push) {
    const p = this.g.p; this.g.fx.boom(x, y, z, R - 1); play('boom'); this.g.shake(R > 5 ? .35 : .22);
    for (const t of this.things()) if (Math.hypot(t.x - x, t.y - y, t.z - z) < R + t.r * .5) this.hurt(t, dmg);
    const dx = p.x - x, dy = p.y + .9 - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) || 1; if (d < R) { const k = push * (1 - d / 9); p.vx += dx / d * k; p.vz += dz / d * k; p.vy = Math.max(p.vy, 0) + Math.max(.45, dy / d) * k; p.grounded = false; p.coyote = 0; if (R > 5) p.jumps = 1; }
  }
  /* what the line would take right now, for the crosshair */
  lineTarget() {
    const g = this.g, wide = g.touch ? .34 : .2; const reach = g.level.reach || 26; const foe = this.aim(wide, reach, this.things(true).filter(t => !(t.boss?.n?.live > 0) && !(t.y - g.p.head()[1] > (g.level.lift ?? 99)))), hook = this.aim(wide * 1.25, Math.min(38, reach * 1.5), g.level.hooks.map(h => ({ hook: h, x: h.x, y: h.y, z: h.z, r: .8 })));
    if (hook && hook.d < 3.2) return foe; return foe && hook ? (foe.d < hook.d + 6 ? foe : hook) : foe || hook;
  }
  line() {
    if (this.lineCool > 0 || this.g.p.pull) return; const t = this.lineTarget(); this.throwT = 1; const p = this.g.p;
    if (!t) { play('miss'); this.lineCool = .28; this.lineShow = .12; const l = p.look(), h = p.head(); const hit = this.g.level.world.ray(...h, ...l, 13), far = hit ? hit.t : 13; this.lineEnd = () => [h[0] + l[0] * far, h[1] + l[1] * far, h[2] + l[2] * far]; return; } /* a miss stops at the wall it hits */
    play('line'); this.lineCool = .32; this.g.used.line = true;
    if (t.hook) { this.lineEnd = () => [t.x, t.y, t.z]; p.startPull({ at: () => [t.x, t.y - .6, t.z] }); return; }
    const f = t.f; const at = f ? () => this.g.foes.centre(f) : () => [t.x, t.y, t.z]; this.lineEnd = at;
    p.startPull({ foe: true, at, arrive: () => { play('cut'); const c = at(); this.slash = 1; this.g.fx.ring(c[0], c[1], c[2], 3, .2); if (f) { if (f.alive) { const r = this.g.foes.damage(f, 99, [p.x, p.y, p.z], true); this.g.ui.mark(r); } } else { this.hurt(t, 2); if (t.n) { t.n.live = 5; this.g.fx.ring(t.x, t.y, t.z, 3.4, .3); play('block'); if (!this.g.told) { this.g.told = true; this.g.ui.say('The spool burns your line', 'Shoot it down'); } } } this.g.hitstop = .045; } });
  }
  step(dt, i) {
    this.cool -= dt; this.lineCool -= dt; this.lineShow -= dt; const g = this.g;
    if (i.lineHit) this.line(); if (i.fire) this.fire(); if (i.swap) this.cycle(i.swap); if (i.gun) this.pick([this.base, 'ladi', 'rocket'][i.gun - 1]); this.dryT -= dt; if (this.dryT <= 0) this.tank = Math.min(1, this.tank + dt * (g.p.grounded ? 1.5 : .4));
    for (const r of [...this.rockets]) if (!this.fly(r, dt)) { r.o.traverse(q => q.geometry?.dispose()); r.o.removeFromParent(); this.rockets.splice(this.rockets.indexOf(r), 1); }
  }
  /* turn one gun around on its own, for the weapon room */
  display(k, t, dt) {
    if (this.shown !== k) { this.shown = k; this.turn = 1.15; this.rise = 1; } this.turn += opt.motion ? dt * .7 : 0; this.rise = damp(this.rise, 0, 9, dt); const a = this.g.ink.vcam.aspect, s = 1.42, y = this.turn;
    for (const q in this.models) { this.models[q].visible = q === k; this.models[q].hand.visible = false; } this.left.visible = false; this.mat.uniforms.uTint.value.setScalar(hasGun(k) ? 1 : .16);
    this.right.scale.setScalar(s); this.right.rotation.set(.12, y, 0); this.right.position.set(.26 * a + Math.sin(y) * .12 * s, -.1 + Math.sin(t * 1.3) * .012 - this.rise * .35, -1.15 + Math.cos(y) * .12 * s);
  }
  stow() { if (!this.shown) return; this.shown = null; this.left.visible = true; this.right.scale.setScalar(.92); this.mat.uniforms.uTint.value.setScalar(1); for (const q in this.models) this.models[q].hand.visible = true; this.show(); }
  /* pose for the current frame */
  frame(dt, mx, my) {
    const p = this.g.p, b = opt.motion ? 1 : 0; this.kick = damp(this.kick, 0, 13, dt); this.throwT = damp(this.throwT, 0, p.pull ? 1.5 : 7, dt); this.swap = damp(this.swap, 0, 9, dt); this.slash = damp(this.slash || 0, 0, 6, dt);
    this.swayX = damp(this.swayX, clamp(mx * .0016, -.06, .06), 10, dt); this.swayY = damp(this.swayY, clamp(my * .0016, -.05, .05), 10, dt); const run = p.grounded && !p.sliding ? Math.min(1, p.speed / 11) : 0; this.runA = damp(this.runA || 0, run, 9, dt); const c = Math.cos(p.bob * Math.PI), s = Math.sin(p.bob * Math.PI * 2); const air = clamp(p.vy / 20, -1, 1) * .05; this.airA = damp(this.airA || 0, p.grounded ? 0 : air, 8, dt); this.sl = damp(this.sl || 0, p.sliding ? 1 : 0, 10, dt); const wall = p.wall ? 1 : 0; this.wl = damp(this.wl || 0, wall, 9, dt);
    this.right.position.set(.29 - this.swayX + c * .014 * this.runA * b, -.235 - this.swayY * .8 + Math.abs(c) * .014 * this.runA * b - this.airA - this.sl * .03 - this.swap * .3 - p.land * .05, -.66 + this.kick * .075); this.right.rotation.set(this.kick * .2 - this.swap * .9 + this.airA * 1.2, .05 - this.swayX * 1.5, this.sl * .5 + this.swayX * 2 + s * .012 * b * this.runA);
    this.left.position.set(-.35 - this.swayX - c * .014 * this.runA * b + this.slash * .34, -.285 - this.swayY * .8 + Math.abs(c) * .014 * this.runA * b - this.airA + this.throwT * .13 + this.wl * .05, -.56 - this.throwT * .2); this.left.rotation.set(this.throwT * .35 + this.airA, .22 - this.slash * 1.2, -.12 - this.slash * 1.1 + this.wl * .3); this.spool.rotation.x -= dt * (p.pull ? 34 : this.runA * 5 + 1);
    const on = p.pull || this.lineShow > 0; if (on && this.lineEnd) { const h = this.g.camPos, y = p.yaw, l = p.look(); this.g.fx.line([h[0] - Math.cos(y) * .3 + l[0] * .75, h[1] - .2 + l[1] * .75, h[2] + Math.sin(y) * .3 + l[2] * .75], this.lineEnd()); } else this.g.fx.line(null);
  }
}
