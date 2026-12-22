/* What the runner carries: a popper, festival fireworks and the glowing line. */
import * as T from 'three';
import { Geo, S } from './mesh.js';
import { inkMaterial } from './ink.js';
import { C } from './kit.js';
import { clamp, damp, opt, TAU } from './core.js';
import { play } from './sound.js';

const K = { keep: true }, INK = 0x25122e, SKIN = 0x9a5f42, SLEEVE = 0xe0407a;
export const GUNS = {
  popper: { name: 'Popper', rate: .115, dmg: 1, range: 95, kick: .5, ammo: Infinity },
  ladi: { name: 'Ladi', rate: .6, dmg: 7, range: 24, kick: 1.7, ammo: 8, note: 'Firecracker string. Pushes you back' },
  rocket: { name: 'Rocket', rate: .75, dmg: 9, range: 120, kick: 1.5, ammo: 5, note: 'Diwali rocket. Throws you too' }
};
const hand = (g, x, y, z, s = 1) => { g.at(x, y, z, 0, s); g.rod([.012, -.055, .075], [0, .035, -.01], .05, SKIN, { seg: 9, r1: .042, keep: true, cap: true }); for (let i = 0; i < 4; i++) { const y = -.062 + i * .031, z = -.034 - i * .006; g.rod([.03, y, z + .03], [-.022, y, z - .012], .0175, SKIN, { seg: 7, keep: true, cap: true }).rod([-.022, y, z - .012], [-.046, y - .002, z + .03], .016, SKIN, { seg: 7, r1: .013, keep: true, cap: true }); } g.rod([.034, .02, .02], [.026, .066, -.045], .02, SKIN, { seg: 7, r1: .014, keep: true, cap: true }); g.rod([0, -.03, .06], [.05, -.14, .42], .062, SLEEVE, { seg: 8, r1: .1, keep: true, cap: true }); g.rod([.004, -.036, .075], [.012, -.056, .13], .072, C.gold, { seg: 8, keep: true, cap: true }); g.pop(); };
function build(kind) {
  const g = new Geo();
  if (kind === 'popper') { g.rod([0, .1, -.06], [0, .1, -.36], .036, C.brass, { seg: 12, keep: true }).rod([0, .1, -.36], [0, .1, -.43], .036, C.brass, { seg: 12, r1: .062, keep: true }).rod([0, .1, -.424], [0, .1, -.43], .046, INK, { seg: 12, keep: true }).rod([0, .1, -.3], [0, .1, -.325], .046, C.red, { seg: 12, keep: true }); g.rod([0, .09, .07], [0, .09, -.1], .052, C.red, { seg: 12, r1: .058, keep: true }).rod([0, .09, .1], [0, .09, .07], .02, C.red, { seg: 12, r1: .052, keep: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.rod([Math.cos(a) * .045, .09 + Math.sin(a) * .045, -.1], [Math.cos(a) * .045, .09 + Math.sin(a) * .045, -.108], .015, C.gold, { seg: 6, keep: true }); } g.rod([0, .06, .06], [0, -.1, .1], .032, C.wood, { seg: 7, r1: .042, keep: true }).box(0, .128, -.34, .01, .03, .018, INK, K).rod([0, .13, .08], [0, .165, .11], .011, C.gold, { seg: 5, keep: true }); }
  if (kind === 'ladi') { g.rod([0, .08, .12], [0, .08, -.3], .06, C.wood, { seg: 8, keep: true }).box(0, -.08, .07, .06, .16, .09, C.wood, K); for (let r = 0; r < 4; r++) for (const s of [-1, 1]) { const z = -.02 - r * .085; g.rod([s * .03, .15, z], [s * .13, .13, z - .02], .026, r % 2 ? C.red : C.rani, { seg: 7, keep: true }).rod([s * .13, .13, z - .02], [s * .16, .125, z - .025], .009, C.gold, K); } for (const x of [-.04, .04]) g.rod([x, .08, -.3], [x, .08, -.46], .044, INK, { seg: 9, keep: true }); }
  if (kind === 'rocket') { g.rod([0, .09, .16], [0, .09, -.36], .082, 0x27357f, { seg: 10, keep: true }).rod([0, .09, -.35], [0, .09, -.4], .098, C.gold, { seg: 10, keep: true }).box(0, -.09, .04, .06, .15, .08, C.wood, K).rod([0, .09, -.38], [0, .09, -.52], .052, C.red, { seg: 9, keep: true }).rod([0, .09, -.52], [0, .09, -.62], .066, C.gold, { seg: 9, r1: .004, keep: true }); }
  hand(g, 0, -.02, .055); return g;
}
export class Arms {
  constructor(game) {
    this.g = game; this.mat = inkMaterial({ view: true, double: true }); this.right = new T.Group(); this.left = new T.Group(); this.right.scale.setScalar(.92); this.left.scale.setScalar(.66); game.ink.view.add(this.right, this.left); this.models = {};
    for (const k in GUNS) { const o = build(k).build(this.mat); o.visible = false; this.models[k] = o; this.right.add(o); }
    const f = new Geo(); f.rod([-.13, 0, 0], [.13, 0, 0], .028, C.wood, { seg: 8, keep: true }).rod([-.075, 0, 0], [.075, 0, 0], .062, C.gold, { seg: 12, keep: true }); for (const s of [-1, 1]) f.rod([s * .075, 0, 0], [s * .095, 0, 0], .1, C.red, { seg: 14, keep: true }); this.spool = f.build(this.mat); const h = new Geo(); hand(h, 0, -.05, .08, 1); this.left.add(h.build(this.mat), this.spool); this.spool.position.set(0, .03, -.02);
    const r = new Geo(); r.rod([0, 0, .3], [0, 0, -.25], .11, C.red, { seg: 8, keep: true }).rod([0, 0, -.25], [0, 0, -.5], .14, C.gold, { seg: 8, r1: .01, keep: true }).rod([.1, 0, .2], [.1, 0, 1.3], .025, C.wood, K); this.rgeo = r; this.rockets = []; this.reset(true);
    game.ink.scene.traverse(() => {});
  }
  reset(full) { this.gun = 'popper'; if (full) this.ammo = { popper: Infinity, ladi: 0, rocket: 0 }; this.cool = 0; this.kick = 0; this.lineCool = 0; this.throwT = 0; this.lineShow = 0; this.swayX = this.swayY = 0; this.swap = 0; for (const r of this.rockets) r.o.removeFromParent(); this.rockets = []; this.show(); }
  show() { for (const k in this.models) this.models[k].visible = k === this.gun; }
  pick(k) { if (this.gun === k || !(this.ammo[k] > 0)) return; this.gun = k; this.swap = 1; this.show(); play('item'); this.g.ui.gun(this); }
  cycle(d) { const l = Object.keys(GUNS).filter(k => this.ammo[k] > 0); this.pick(l[(l.indexOf(this.gun) + d + l.length) % l.length]); }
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
    const G = GUNS[this.gun], p = this.g.p, h = p.head(), l = p.look(); if (this.cool > 0) return; if (!(this.ammo[this.gun] > 0)) { this.gun = 'popper'; this.show(); }
    this.cool = G.rate; this.kick = G.kick; if (this.gun !== 'popper') { this.ammo[this.gun]--; }
    const m = this.muzzle();
    if (this.gun === 'popper') {
      play('shot'); const t = this.aim(this.g.touch ? .07 : .024, G.range, this.things()); const s = (Math.random() - .5) * .012; let end;
      if (t) { this.hurt(t, 1); end = [t.x, t.y, t.z]; } else { const r = this.g.level.world.ray(h[0], h[1], h[2], l[0] + s, l[1] + s, l[2], G.range); const d = r ? r.t : G.range; end = [h[0] + l[0] * d, h[1] + l[1] * d, h[2] + l[2] * d]; if (r) this.g.fx.puff(end[0] + r.nx * .15, end[1] + r.ny * .15, end[2] + r.nz * .15, 'cream', 2, .13, 1.6, .22); }
      this.g.fx.tracer(m, end); 
    } else if (this.gun === 'ladi') {
      play('ladi'); this.g.shake(.16); this.g.fx.puff(m[0], m[1], m[2], 'gold', 5, .22, 5, .16); for (const t of this.things()) { const dx = t.x - h[0], dy = t.y - h[1], dz = t.z - h[2], d = Math.hypot(dx, dy, dz); if (d > G.range) continue; const c = (dx * l[0] + dy * l[1] + dz * l[2]) / d; if (Math.acos(clamp(c, -1, 1)) - Math.atan(t.r / d) < .15 && this.g.level.world.clear(h, [t.x, t.y, t.z], b => b !== this.g.boss?.solid)) this.hurt(t, d < 9 ? 7 : d < 16 ? 4 : 2); }
      for (let i = 0; i < 7; i++) { const q = [l[0] + (Math.random() - .5) * .2, l[1] + (Math.random() - .5) * .2, l[2] + (Math.random() - .5) * .2]; const r = this.g.level.world.ray(h[0], h[1], h[2], ...q, G.range), d = r ? r.t : G.range; this.g.fx.tracer(m, [h[0] + q[0] * d, h[1] + q[1] * d, h[2] + q[2] * d], .06); }
      const k = p.grounded ? 3 : 10.5; p.vx -= l[0] * k; p.vz -= l[2] * k; if (!p.grounded) p.vy = Math.max(p.vy, 0) - l[1] * k;
    } else {
      play('rocket'); const o = this.rgeo.build(this.mat2 ||= inkMaterial({ double: true })); this.g.ink.scene.add(o); o.position.set(...m); const t = this.aim(.05, 90, this.things()); let d = l; if (t) { const v = [t.x - m[0], t.y - m[1], t.z - m[2]], n = Math.hypot(...v); d = v.map(q => q / n); } o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), new T.Vector3(...d)); this.rockets.push({ o, x: m[0], y: m[1], z: m[2], d, t: 0 });
    }
    if (!(this.ammo[this.gun] > 0)) { setTimeout(() => { if (!(this.ammo[this.gun] > 0)) { this.gun = 'popper'; this.swap = 1; this.show(); this.g.ui.gun(this); } }, 260); }
    this.g.ui.gun(this);
  }
  blast(x, y, z) {
    const p = this.g.p; this.g.fx.boom(x, y, z, 5); play('boom'); this.g.shake(.35);
    for (const t of this.things()) if (Math.hypot(t.x - x, t.y - y, t.z - z) < 6 + t.r * .5) this.hurt(t, GUNS.rocket.dmg);
    const dx = p.x - x, dy = p.y + .9 - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) || 1; if (d < 6) { const k = 21 * (1 - d / 9); p.vx += dx / d * k; p.vz += dz / d * k; p.vy = Math.max(p.vy, 0) + Math.max(.45, dy / d) * k; p.grounded = false; p.coyote = 0; p.jumps = 1; }
  }
  /* what the line would take right now, for the crosshair */
  lineTarget() {
    const g = this.g, wide = g.touch ? .34 : .2; const foe = this.aim(wide, 26, this.things(true)), hook = this.aim(wide * 1.25, 38, g.level.hooks.map(h => ({ hook: h, x: h.x, y: h.y, z: h.z, r: .8 })));
    if (hook && hook.d < 3.2) return foe; return foe && hook ? (foe.d < hook.d + 6 ? foe : hook) : foe || hook;
  }
  line() {
    if (this.lineCool > 0 || this.g.p.pull) return; const t = this.lineTarget(); this.throwT = 1; const p = this.g.p;
    if (!t) { play('miss'); this.lineCool = .28; this.lineShow = .12; const l = p.look(), h = p.head(); this.lineEnd = () => [h[0] + l[0] * 13, h[1] + l[1] * 13, h[2] + l[2] * 13]; return; }
    play('line'); this.lineCool = .32; this.g.used.line = true;
    if (t.hook) { this.lineEnd = () => [t.x, t.y, t.z]; p.startPull({ at: () => [t.x, t.y - .6, t.z] }); return; }
    const f = t.f; const at = f ? () => this.g.foes.centre(f) : () => [t.x, t.y, t.z]; this.lineEnd = at;
    p.startPull({ foe: true, at, arrive: () => { play('cut'); const c = at(); this.slash = 1; this.g.fx.ring(c[0], c[1], c[2], 3, .2); if (f) { if (f.alive) { const r = this.g.foes.damage(f, 99, [p.x, p.y, p.z], true); this.g.ui.mark(r); } } else { this.hurt(t, t.core ? 6 : 5); } this.g.hitstop = .045; } });
  }
  step(dt, i) {
    this.cool -= dt; this.lineCool -= dt; this.lineShow -= dt; const g = this.g;
    if (i.lineHit) this.line(); if (i.fire) this.fire(); if (i.swap) this.cycle(i.swap); if (i.gun) this.pick(['popper', 'ladi', 'rocket'][i.gun - 1]);
    for (const r of [...this.rockets]) { r.t += dt; const s = 48 * dt; const hit = g.level.world.ray(r.x, r.y, r.z, ...r.d, s + .2); const near = this.things().find(t => { const vx = t.x - r.x, vy = t.y - r.y, vz = t.z - r.z, a = clamp(vx * r.d[0] + vy * r.d[1] + vz * r.d[2], 0, s); return Math.hypot(vx - r.d[0] * a, vy - r.d[1] * a, vz - r.d[2] * a) < t.r + .3; }); const m = hit ? Math.max(0, hit.t - .15) : s; r.x += r.d[0] * m; r.y += r.d[1] * m; r.z += r.d[2] * m; r.o.position.set(r.x, r.y, r.z); r.o.rotateZ(dt * 12); if (Math.random() < .7) g.fx.puff(r.x - r.d[0] * .5, r.y - r.d[1] * .5, r.z - r.d[2] * .5, 'cream', 1, .2, .8, .4); if (hit || near || r.t > 2.6) { this.blast(r.x, r.y, r.z); r.o.traverse(q => q.geometry?.dispose()); r.o.removeFromParent(); this.rockets.splice(this.rockets.indexOf(r), 1); } }
  }
  /* pose for the current frame */
  frame(dt, mx, my) {
    const p = this.g.p, b = opt.motion ? 1 : 0; this.kick = damp(this.kick, 0, 13, dt); this.throwT = damp(this.throwT, 0, p.pull ? 1.5 : 7, dt); this.swap = damp(this.swap, 0, 9, dt); this.slash = damp(this.slash || 0, 0, 6, dt);
    this.swayX = damp(this.swayX, clamp(mx * .0016, -.06, .06), 10, dt); this.swayY = damp(this.swayY, clamp(my * .0016, -.05, .05), 10, dt); const run = p.grounded && !p.sliding ? Math.min(1, p.speed / 11) : 0; this.runA = damp(this.runA || 0, run, 9, dt); const c = Math.cos(p.bob * Math.PI), s = Math.sin(p.bob * Math.PI * 2); const air = clamp(p.vy / 20, -1, 1) * .05; this.airA = damp(this.airA || 0, p.grounded ? 0 : air, 8, dt); this.sl = damp(this.sl || 0, p.sliding ? 1 : 0, 10, dt); const wall = p.wall ? 1 : 0; this.wl = damp(this.wl || 0, wall, 9, dt);
    this.right.position.set(.29 - this.swayX + c * .014 * this.runA * b, -.235 - this.swayY * .8 + Math.abs(c) * .014 * this.runA * b - this.airA - this.sl * .03 - this.swap * .3 - p.land * .05, -.66 + this.kick * .075); this.right.rotation.set(this.kick * .2 - this.swap * .9 + this.airA * 1.2, .05 - this.swayX * 1.5, this.sl * .5 + this.swayX * 2 + s * .012 * b * this.runA);
    this.left.position.set(-.35 - this.swayX - c * .014 * this.runA * b + this.slash * .34, -.285 - this.swayY * .8 + Math.abs(c) * .014 * this.runA * b - this.airA + this.throwT * .13 + this.wl * .05, -.56 - this.throwT * .2); this.left.rotation.set(this.throwT * .35 + this.airA, .22 - this.slash * 1.2, -.12 - this.slash * 1.1 + this.wl * .3); this.spool.rotation.x -= dt * (p.pull ? 34 : this.runA * 5 + 1);
    const on = p.pull || this.lineShow > 0; if (on && this.lineEnd) { const h = this.g.camPos, y = p.yaw, l = p.look(); this.g.fx.line([h[0] - Math.cos(y) * .3 + l[0] * .75, h[1] - .2 + l[1] * .75, h[2] + Math.sin(y) * .3 + l[2] * .75], this.lineEnd()); } else this.g.fx.line(null);
  }
}
