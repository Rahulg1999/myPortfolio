/* The run: loads a level, keeps the clock, the relays and the camera. */
import * as T from 'three';
import { Ink, U, F, setMood, setSkin, addWave, resetWaves, stepWaves, inkMaterial, col } from './ink.js';
import { Geo, S, trash } from './mesh.js';
import { Level, C, mat, matBoth } from './kit.js';
import { LEVELS, ENDLESS, endlessChunk, byId } from './levels.js';
import { Player, K } from './player.js';
import { Foes, Boss } from './foes.js';
import { Arms, BASE, GUNS } from './arms.js';
import { Fx } from './fx.js';
import { Air } from './air.js';
import { fest, dress, today } from './fest.js';
import { save, persist, opt, clamp, lerp, damp, smooth, TAU, rng } from './core.js';
import { play, playAt, energy, score, flavour } from './sound.js';

const DT = 1 / 120;
export const CUT_BONUS = .5;
/* A steel thali: a bowl of dal, three cracked baatis, churma, a green chilli and too much ghee. */
function thali(g) {
  const K = { keep: true }, STEEL = 0xd5dbe6, DAL = 0xf0b32e, CRUST = 0xc98a42; g.at(0, -.1, 0, 0, 1.15);
  g.lathe(0, 0, 0, [[0, 0], [.86, 0], [1, .14], [.93, .15], [.82, .05], [0, .05]], 18, STEEL, K);
  g.lathe(-.38, .05, -.3, [[.2, 0], [.36, .3], [.3, .3], [.28, .24], [0, .25]], 12, STEEL, K).lathe(-.38, .27, -.3, [[.28, 0], [0, .03]], 12, DAL, K); g.box(-.3, .3, -.36, .1, .04, .1, C.red, K).box(-.48, .3, -.24, .09, .04, .09, C.green, K);
  for (const [x, z, r] of [[.36, -.3, .29], [.5, .22, .29], [.06, .3, .31]]) { g.ball(x, .05 + r * .8, z, r, CRUST, { seg: 10, rows: 6, keep: true, squash: .86 }); for (const q of [0, 1]) { const a = q * Math.PI / 2 + .4; g.rod([x - Math.cos(a) * r * .55, .05 + r * 1.52, z - Math.sin(a) * r * .55], [x + Math.cos(a) * r * .55, .05 + r * 1.52, z + Math.sin(a) * r * .55], .035, C.gold, { ...K, seg: 5 }); } }
  g.lathe(-.42, .05, .36, [[.26, 0], [.16, .16], [0, .22]], 9, 0xe2b777, K); g.rod([-.04, .1, -.02], [-.02, .13, -.62], .04, C.green, { ...K, seg: 6, r1: .012 }); g.pop();
}

export class Game {
  constructor(canvas, ui) {
    this.ui = ui; this.ink = new Ink(canvas); this.fx = new Fx(this.ink.scene); this.air = new Air(this.ink.scene); this.air.dress(); this.state = 'menu'; this.time = 0; this.p = new Player(this); this.arms = new Arms(this); this.foes = new Foes(this); this.acc = 0; this.shakeV = 0; this.fov = opt.fov; this.roll = 0; this.hitstop = 0; this.camPos = [0, 2, 0]; this.lookAt = null; this.fly = 0; this.used = {}; this.input = null; this.props = new T.Group(); this.ink.scene.add(this.props);
    this.hookGeo = (() => { const g = new Geo(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; g.rod([Math.cos(a) * .62, Math.sin(a) * .62, 0], [Math.cos(b) * .62, Math.sin(b) * .62, 0], .11, C.gold, { seg: 6, keep: true }); } return g.mesh(mat).geometry; })();
    this.diyaGeo = (() => { const g = new Geo(); g.lathe(0, -.2, 0, [[.12, 0], [.36, .1], [.44, .28], [.36, .22], [0, .16]], 10, C.terra, { keep: true }); g.lathe(0, 0, 0, [[0, 0], [.13, .14], [.09, .32], [0, .56]], 8, C.gold, { style: S.glow }); return g.mesh(mat).geometry; })();
    this.ghostMat = inkMaterial({ double: true }); const gg = new Geo(); gg.tri([0, -.9, 0], [.6, .1, 0], [-.6, .1, 0], C.white, { both: true, keep: true }).tri([-.6, .1, 0], [.6, .1, 0], [0, .75, 0], C.gold, { both: true, keep: true }); this.ghost = gg.mesh(this.ghostMat); this.ghost.visible = false; this.ghost.frustumCulled = false; this.ink.scene.add(this.ghost);
    new ResizeObserver(() => this.ink.resize()).observe(canvas); /* also fires when a phone turns */
  }
  /* ---------- festival ---------- */
  /* A new choice in Settings. In the menu the city changes at once. A run in progress is left alone and changes when it is next loaded. */
  redress() { this.stale = true; if (this.state === 'menu' && this.def) this.load(this.def); }
  wear() { this.stale = false; dress(); this.foes.dress(); this.fx.dress(); this.air.dress(); flavour(fest.kill, fest.beat); this.ui.words(); this.ui.menu(); }
  /* sky shots far off, in the menu, the run and the finish */
  sparkle(dt) {
    if (!fest.fireworks && !(today && this.state === 'done')) return; this.fireT = (this.fireT ?? 1) - dt; if (this.fireT > 0) return; const gap = this.state === 'done' ? Math.min(.7, fest.fireworks || .7) : fest.fireworks; this.fireT = gap * (.5 + Math.random());
    const c = this.ink.cam, d = c.getWorldDirection(new T.Vector3()), a = Math.atan2(d.x, d.z) + (Math.random() - .5) * 2.2, R = 85 + Math.random() * 60; this.fx.burst(c.position.x + Math.sin(a) * R, c.position.y + 26 + Math.random() * 34, c.position.z + Math.cos(a) * R, Math.floor(Math.random() * 3), 11 + Math.random() * 7); if (this.state !== 'menu') playAt('far', 52);
  }
  /* ---------- loading ---------- */
  unload() { this.boss?.dispose(); this.boss = null; this.foes.clear(); this.fx.clear(); for (const o of [...this.props.children]) { o.material?.dispose?.(); o.traverse(q => { if (q.userData.own) { q.geometry.dispose(); if (q.material !== mat && q.material !== matBoth) q.material.dispose(); } }); o.removeFromParent(); } if (this.level) trash(this.level.group); this.level = this.er = this.wall = null; /* the static that chases you belongs to Endless only */ }
  load(def, seed) {
    this.unload(); if (this.stale) this.wear(); this.def = def; const base = def.mood || LEVELS[(seed || 0) % 5].mood, mood = fest.mood ? fest.mood(base) : base; setSkin(fest.skin, fest.beads); const L = this.level = new Level(def, seed || 11); L.mood = mood; setMood(mood); resetWaves();
    if (def.endless) { this.er = { z: 14, y: 0, x: 0, n: 0, chunks: [] }; L.fall = -13; L.start = { x: 0, y: 0, z: 8, yaw: 0 }; const g = L.g; L.roof(0, 2, 13, 24, 0, { rail: ['s'] }); L.group.add(g.build(mat)); this.er.z = -10; L.sky(40); const w = new Geo(); w.quad([-90, -30, 0], [90, -30, 0], [90, 60, 0], [-90, 60, 0], C.rani, { style: S.water, both: true, keep: true }); this.wall = w.build(matBoth); this.wall.position.z = 60; L.group.add(this.wall); L.g = null; addWave(0, 0, 0, 1e6, 1e5); while (this.er.n < 7) this.grow(); }
    else { def.build(L); if (def.thali) { let k = Math.round((L.route.length - 1) * def.thali); while (k && (typeof L.route[k][0] !== 'number' || L.route[k][3])) k--; const q = L.route[k]; L.item('baati', q[0], q[1] + 1.1, q[2]); } if (!L.noCity && !L.pitCity) { /* built inside the level */ } L.sky(def.boss ? 30 : 55, { y: def.id === 'stepwell' ? 4 : 0 }); L.done(); addWave(L.start.x, L.start.y, L.start.z, 15, 15); }
    this.ink.scene.add(L.group); this.dress(); this.reset();
  }
  dress() {
    const L = this.level; this.hookMs = L.hooks.map(h => this.hookM(h)); this.diyaMs = L.diyas.map((d, i) => { const m = new T.Mesh(this.diyaGeo, mat); m.position.set(d.x, d.y, d.z); m.scale.setScalar(1.25); this.props.add(m); m.visible = true; return m; });
    this.itemMs = L.items.map(it => { const g = new Geo(); if (it.kind === 'baati') thali(g); else if (it.kind === 'ladi') for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.rod([s * .05, .3 - i * .2, 0], [s * .34, .22 - i * .2, 0], .085, i % 2 ? C.red : C.gold, { seg: 7, keep: true }); else g.rod([0, -.5, 0], [0, .3, 0], .16, C.red, { seg: 9, keep: true }).rod([0, .3, 0], [0, .75, 0], .24, C.gold, { seg: 9, r1: .01, keep: true }).rod([.14, .2, 0], [.14, -1, 0], .035, C.wood, { keep: true }); const m = g.mesh(mat); m.userData.own = true; m.position.set(it.x, it.y, it.z); this.props.add(m); return m; });
    this.relayMs = L.relays.map(r => this.gateM(r, false)); this.endM = L.end && this.gateM(L.end, true);
  }
  lit(m, on) { m.arcs.material.uniforms.uHit.value = on ? 0 : .82; m.arcs.scale.setScalar(on ? 1 : .7); m.arcs.position.y = on ? 0 : 1.4; }
  hookM(h) { const m = new T.Mesh(this.hookGeo, mat); m.position.set(h.x, h.y, h.z); this.props.add(m); return m; }
  gateM(r, end) {
    const g = new Geo(), c = end ? C.red : C.rani, W = 3.8, H = end ? 5.6 : 4.8; for (const s of [-1, 1]) { g.box(s * W, 0, 0, .55, H, .55, c, { keep: true }).box(s * W, 0, 0, .85, .5, .85, C.gold, { keep: true }).ball(s * W, H + .35, 0, .36, C.gold, { seg: 8, rows: 5, keep: true }); }
    g.box(0, H - .7, 0, W * 2, .55, .42, c, { keep: true }); for (let i = 0; i < 9; i++) { const x = (i - 4) * .82; fest.flag(g, x, H - .72, .3, 1, 0, i, { both: true, keep: true, sway: .15, gate: true }); }
    const m = g.mesh(inkMaterial({ double: true })), a0 = new Geo();
    /* signal mark: three arcs over a dot, white until the relay is live */
    const y = H + .05; { const g = a0; for (let k = 1; k <= 3; k++) for (let i = 0; i < 8; i++) { const a = Math.PI * (.22 + .56 * i / 8), b = Math.PI * (.22 + .56 * (i + 1) / 8), R = k * .48; g.rod([Math.cos(a) * R, y + Math.sin(a) * R, 0], [Math.cos(b) * R, y + Math.sin(b) * R, 0], .09, C.gold, { seg: 5, keep: true }); } g.ball(0, y + .12, 0, .17, C.gold, { seg: 7, rows: 4, keep: true }); }
    m.arcs = a0.mesh(inkMaterial({ double: true })); m.arcs.userData.own = true; m.add(m.arcs); m.userData.own = true; m.position.set(r.x, r.y, r.z); m.rotation.y = r.yaw || 0; this.lit(m, end); this.props.add(m); return m;
  }
  grow() {
    const e = this.er, L = this.level, h0 = L.hooks.length, f0 = L.foes.length; L.g = new Geo(); const b0 = L.world.boxes.length; const r = L.r, zs = e.z; const [z, y, x] = endlessChunk(L, e.n, e.z, e.y, e.x);
    for (const s of [-1, 1]) for (let q = zs; q > z; q -= 17) { const w = r.range(10, 15), d = r.range(10, 15), px = e.x + s * r.range(20, 30), h = e.y + r.range(-10, 4); L.g.box(px, -26, q, w, h + 26, d, r.pick(L.walls), { style: S.facade, topStyle: S.roof, top: C.sand, noBottom: true }); L.solid(px, -26, q, w, h + 26, d); L.dress(px, q, w, d, h); if (r() < .7) { const hh = h + r.range(2, 14); L.g.box(px + s * 20, -26, q, 16, hh + 26, 14, r.pick(L.walls), { style: S.facade, noBottom: true }); } }
    L.g.quad([-300, -26, zs], [300, -26, zs], [300, -26, z], [-300, -26, z], 0xd8a878); const m = L.g.build(mat); L.group.add(m); L.g = null; e.chunks.push({ m, z, boxes: L.world.boxes.slice(b0) }); e.z = z; e.y = y; e.x = x; e.n++;
    if (this.hookMs) { for (const h of L.hooks.slice(h0)) this.hookMs.push(this.hookM(h)); for (const f of L.foes.slice(f0)) this.foes.add(this.airy(f)); }
  }
  /* Endless throws enemies in at random, so lift a flyer that landed in a wall */
  airy(f) { if (f.kind !== 'turret' && f.kind !== 'sniper') for (let i = 0; i < 9 && this.level.world.touches(f.x, f.y, f.z, f.kind === 'kite' ? 1.9 : 2.4); i++) f.y += .7; return f; }
  prune(z) {
    const e = this.er, L = this.level; while (e.chunks.length && e.chunks[0].z > z + 30) { const c = e.chunks.shift(); trash(c.m); const dead = new Set(c.boxes); L.world.boxes = L.world.boxes.filter(b => !dead.has(b)); for (const b of c.boxes) { b.on = false; L.world.cells(b, k => { const l = L.world.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); if (!l.length) L.world.grid.delete(k); } }); } }
    for (const f of [...this.foes.list]) if (f.z > z + 25) { this.foes.drop(f); this.foes.list.splice(this.foes.list.indexOf(f), 1); } this.hookMs = this.hookMs.filter((m, i) => { if (m.position.z > z + 25) { m.removeFromParent(); return false; } return true; }); L.hooks = L.hooks.filter(h => h.z <= z + 25); L.tips.length = 0;
  }
  reset() {
    const L = this.level; this.time = 0; this.baatiT = 0; this.calmT = 0; this.holdT = 0; this.loop = 0; this.backT = -99; this.told = false; this.clock = 0; this.found = []; this.moving = false; this.cuts = 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0; this.falls = 0; this.got = []; this.point = null; this.deadT = 0; this.endT = 0; this.finished = false; this.trail = []; this.trailT = 0; this.levelT = 0; this.shown = new Set(); this.hurtV = 0;
    L.relays.forEach((r, i) => { r.on = false; this.lit(this.relayMs[i], false); }); this.diyaMs.forEach((m, i) => m.visible = true); L.items.forEach(it => it.wait = 0); this.arms.reset(true); this.p.reset(L.start); if (L.flood) L.flood.y = L.flood.from; this.chase = 46;
    this.boss?.dispose(); this.boss = null; if (L.nodes) { L.world.boxes = L.world.boxes.filter(b => !b.boss || (b.on = false)); this.boss = new Boss(this, L.boss); this.boss.solid.boss = true; L.end.locked = true; this.endM.visible = false; }
    this.foes.clear(); for (const f of L.foes) this.foes.add(f); this.replay = !L.def.endless && opt.ghost && save.ghosts[this.def.id] || null; this.ghost.visible = false; this.ui.gun(this.arms); this.ui.hearts(3); this.ui.boss(false);
  }
  /* clean restart of the current run */
  restart() { if (this.stale && !this.def.endless) { this.load(this.def); this.settle(); } else if (this.def.endless) this.load(this.def, 1 + Math.floor(Math.random() * 1e6)); else { resetWaves(); addWave(this.level.start.x, this.level.start.y, this.level.start.z, 15, 15); this.reset(); this.settle(); } this.begin(); }
  settle() { this.level.motion?.forEach(f => f(0, 0)); }
  begin() { this.state = 'play'; this.lookAt = null; this.iris = 0; score(this.def.boss ? 'boss' : 'run', { chandpole: 0, bazaar: 2, jalmahal: -2, bagru: 3, pinkline: 5, stepwell: -3, nahargarh: 0 }[this.def.id] || 0); save.runs++; this.ui.enter(this.def); }

  /* ---------- events ---------- */
  shake(v) { if (opt.motion) this.shakeV = Math.min(.8, this.shakeV + v); }
  on(e, v) {
    const p = this.p; if (e === 'heal') this.ui.hearts(p.hp); if (e === 'bounce') this.fx.ring(p.x, p.y + .1, p.z, 2.4, .25);
    const dust = fest.dust[Math.floor(Math.random() * fest.dust.length)]; /* what the feet kick up */
    if (e === 'dash' || e === 'slide') this.fx.puff(p.x, p.y + .2, p.z, dust, 5, .3, 2.5, .35); if (e === 'jump2') { this.fx.ring(p.x, p.y, p.z, 1.3, .22); this.fx.puff(p.x, p.y, p.z, 'cream', 4, .22, 2, .3); } if (e === 'land') { if (v < 5) return; if (this.baatiT > 0 && v > 8) this.stomp(v); if (v > 9) this.fx.puff(p.x, p.y + .1, p.z, dust, 6, .26, 3.4, .35); }
    if (e === 'dash') this.used.dash = true; if (e === 'slide') this.used.slide = true; if (e === 'wall') this.used.wall = true; play(e, v);
  }
  hurt(n, from) {
    const p = this.p; if (p.safe > 0 || p.dead || this.state !== 'play') return; p.regen = 0; p.safe = .9; this.hurtV = 1; this.shake(.35); this.combo = 0; if (from && 'x' in from && !from.pass) { const dx = p.x - from.x, dz = p.z - from.z, l = Math.hypot(dx, dz) || 1; p.vx += dx / l * 4; p.vz += dz / l * 4; }
    if (opt.assist) { play('hurt'); return; } p.hp -= n; this.ui.hearts(p.hp); if (p.hp <= 0) this.die('hit'); else play('hurt');
  }
  /* Dal baati power: hearts full, nothing hurts, kites burst when you run into them, and every heavy landing shakes the roof */
  feast() { this.baatiT = 8; this.p.hp = 3; this.p.dashes = 2; this.ui.hearts(3); this.ui.say('Dal baati power', 'Extra ghee. Run into everything'); play('feast'); const p = this.p; this.fx.ring(p.x, p.y + .2, p.z, 5, .4); this.fx.puff(p.x, p.y + 1, p.z, 'gold', 14, .3, 6, .6); this.shake(.2); }
  stepFeast(dt) {
    const p = this.p; if (p.dead) { this.baatiT = 0; return; } this.baatiT -= dt; p.safe = Math.max(p.safe, .12); this.gheeT = (this.gheeT || 0) - dt; if (this.gheeT <= 0) { this.gheeT = .07; this.fx.puff(p.x, p.y + .25, p.z, 'gold', 1, .2, 1.4, .45); }
    for (const f of [...this.foes.list]) { const c = this.foes.centre(f); if (Math.hypot(c[0] - p.x, c[1] - p.y - .9, c[2] - p.z) < f.r + 1.7) { this.foes.damage(f, 99, [p.x, p.y, p.z], true); this.shake(.18); } }
    if (this.baatiT <= 0) { p.safe = Math.max(p.safe, .6); this.ui.say('Burp', 'The ghee wore off'); play('burp'); }
  }
  stomp(v) { const p = this.p, R = 5 + Math.min(4, v * .2); play('stomp'); this.shake(.3); this.fx.ring(p.x, p.y + .12, p.z, R, .35); this.fx.puff(p.x, p.y + .1, p.z, 'gold', 9, .3, 6, .4); for (const f of [...this.foes.list]) { const c = this.foes.centre(f); if (Math.hypot(c[0] - p.x, c[2] - p.z) < R && Math.abs(c[1] - p.y) < 5) this.foes.damage(f, 99, [p.x, p.y, p.z], true); } }
  fall() { this.falls++; const w = this.level.water; if (w != null) { const p = this.p; this.fx.puff(p.x, w + .3, p.z, 'teal', 16, .5, 7, .6); this.fx.puff(p.x, w + .3, p.z, 'cream', 8, .35, 5, .5); this.fx.ring(p.x, w + .1, p.z, 4, .5); play('splash'); } this.die('fall'); }
  die(why) { const p = this.p; if (p.dead) return; p.dead = true; p.endPull?.(false); p.pull = null; this.deadT = 0; this.combo = 0; play('die'); if (why === 'hit') this.fx.scrap(p.x, p.y + 1, p.z, 20, 8); if (this.def.endless) this.finish(); }
  respawn() {
    const L = this.level, r = this.point; let yaw = L.start.yaw, s = L.start; if (r) { yaw = r.at?.yaw ?? this.heading(r); s = r.at || r; s = { x: s.x, y: s.y + .1, z: s.z }; } const fly = this.p; fly.reset({ x: s.x, y: s.y, z: s.z, yaw });
    /* Dying again straight after coming back is a loop, not a challenge: each repeat buys more room. */
    this.loop = this.time - (this.backT ?? -99) < 7 ? Math.min(4, (this.loop || 0) + 1) : 0; this.backT = this.time; this.calmT = 1.6 + this.loop * .9; this.holdT = this.loop ? 3 : .4; this.letGo = this.loop > 0; fly.safe = this.calmT;
    if (L.flood) L.flood.y = Math.min(L.flood.y, s.y - 13 - this.loop * 4); if (this.boss) for (const q of [...this.boss.drops]) this.boss.lift(q); this.foes.orbs.length = 0; this.ui.hearts(3); this.iris = 0; play('back');
  }
  heading(r) { const R = this.level.route.filter(q => typeof q[0] === 'number'); let b = -1, d = 1e9; R.forEach((q, i) => { const k = Math.hypot(q[0] - r.x, (q[1] - r.y) * 2, q[2] - r.z); if (k < d) { d = k; b = i; } }); for (let i = b + 1; i < R.length; i++) if (Math.hypot(R[i][0] - r.x, R[i][2] - r.z) > 5) return Math.atan2(-(R[i][0] - r.x), -(R[i][2] - r.z)); return this.def.boss ? 0 : r.yaw || 0; }
  onKill(f, cut) {
    this.cuts++; save.cuts++; if (!opt.all) for (const k of BASE) if (GUNS[k].need === save.cuts) { this.found.push(k); this.ui.say(GUNS[k].name + ' unlocked', 'Pick it in Weapons'); play('diya'); } this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3.2; this.bestCombo = Math.max(this.bestCombo, this.combo); if (!cut) play('cut'); this.ui.cut(this.combo, cut); if (this.p.dashes < 2) this.p.dashes++; if (this.p.hp < 3) { this.p.hp++; this.ui.hearts(this.p.hp); } this.hitstop = Math.max(this.hitstop, .03);
  }
  onBossDown() { this.ui.boss(false); this.bossEnd = 0; this.ui.say(fest.boss.down, 'The city is back online'); addWave(0, 0, 0, 900, 40, 90); }
  /* 0 on the first level, 6 on the last. Endless warms up as you go. The Charkhi is hard enough by itself, so its guards stay calm. */
  get heat() { return this.boss?.awake ? 0 : this.er ? Math.min(6, this.er.n / 5) : LEVELS.indexOf(this.def); }
  get shownTime() { return Math.max(0, this.clock - this.cuts * CUT_BONUS); }
  finish() {
    if (this.finished) return; this.finished = true; this.state = 'done'; this.endT = 0; const d = this.def, id = d.id; const res = { def: d, cuts: this.cuts, falls: this.falls, combo: this.bestCombo, diyas: this.got.length, total: this.level.diyas.length, found: this.found };
    if (d.endless) { res.metres = Math.max(0, Math.round(-this.p.z + 8)); res.prev = save.endless; res.best = res.metres > save.endless; save.endless = Math.max(save.endless, res.metres); }
    else {
      const t = +this.shownTime.toFixed(2); res.time = t; res.raw = this.clock; res.prev = save.best[id]; res.best = !(save.best[id] <= t); if (!opt.assist) { if (res.best) { save.best[id] = t; if (this.trail.length < 2400) save.ghosts[id] = this.trail; } } else res.assist = true; save.cleared[id] = true; res.medal = d.medals.filter(m => t <= m).length; if (opt.assist) res.medal = 0; const had = new Set(save.diyas[id] || []); this.got.forEach(i => had.add(i)); save.diyas[id] = [...had]; res.held = had.size; play('finish'); addWave(this.p.x, this.p.y, this.p.z, 700, 4, 110);
    }
    persist(); this.result = res; this.ui.result(res);
  }

  /* ---------- frame ---------- */
  step(dt, i) {
    const L = this.level, p = this.p; this.time += dt; this.levelT += dt; this.calmT -= dt; if (this.holdT > 0) { /* a key held through a death must not run you straight off again: after a second quick death, let go first */ this.holdT -= dt; if (this.letGo && Math.hypot(i.x, i.y) < .1) { this.letGo = false; this.holdT = 0; } i = { ...i, x: 0, y: 0, dashHit: false }; } if (L.fallAt) L.fall = L.fallAt(p.z); L.clock = this.clock; L.motion?.forEach(f => f(dt, this.levelT));
    if (!this.moving && (i.x || i.y || i.jumpHit || i.dashHit || i.fire)) this.moving = true; if (this.moving && !this.finished && !p.dead) this.clock += dt; else if (this.moving && p.dead && !this.finished) this.clock += dt;
    p.step(dt, i); if (!p.dead) this.arms.step(dt, i); else for (const r of this.arms.rockets) r.t = 9;
    if (this.baatiT > 0) this.stepFeast(dt); this.foes.step(dt); this.boss?.step(dt); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    for (const b of L.world.movers) if (b.stamp && !p.dead && Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd && p.y + p.h > b.y0 && p.y < b.y0) { this.hurt(1, b); }
    if (p.dead) { this.deadT += dt; if (this.deadT > .5 && this.state === 'play') this.respawn(); return; }
    if (this.moving) { this.trailT -= dt; if (this.trailT <= 0 && !this.def.endless) { this.trailT += .1; this.trail.push([+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); } }
    L.relays.forEach((r, k) => { if (r.on || (r.high ? !p.grounded || p.y < r.y - .5 : Math.hypot(p.x - r.x, p.z - r.z) > 4.6 || Math.abs(p.y - r.y) > 5)) return; r.on = true; this.point = r; this.lit(this.relayMs[k], true); addWave(r.x, r.y, r.z, r.r, 1, 42); if (k || this.time > .6) { play('relay'); this.fx.scrap(r.x, r.y + 4, r.z, 26, 9); this.fx.ring(r.x, r.y + .2, r.z, 6, .5); this.ui.relay(L.relays.filter(q => q.on).length, L.relays.length); } });
    L.diyas.forEach((d, k) => { if (!this.diyaMs[k].visible || Math.hypot(p.x - d.x, p.y + .9 - d.y, p.z - d.z) > 2) return; this.diyaMs[k].visible = false; this.got.push(k); play('diya'); this.fx.puff(d.x, d.y, d.z, 'gold', 8, .25, 4, .5); this.ui.say('Diya ' + this.got.length + ' of ' + L.diyas.length); });
    L.items.forEach((it, k) => { it.wait -= dt; this.itemMs[k].visible = it.wait <= 0; if (it.wait <= 0 && Math.hypot(p.x - it.x, p.y + .9 - it.y, p.z - it.z) < 1.9) { it.wait = it.kind === 'baati' ? 45 : this.def.boss ? 14 : 40; if (it.kind === 'baati') this.feast(); else this.arms.give(it.kind); } });
    const e = L.end; if (e && !e.locked && Math.hypot(p.x - e.x, p.z - e.z) < 4.6 && Math.abs(p.y - e.y) < 5) this.finish();
    if (this.boss?.dead && this.state === 'play') { this.bossEnd += dt; if (Math.random() < dt * 3.4) { const a = Math.random() * TAU, R = 24 + Math.random() * 60; this.fx.firework(Math.cos(a) * R, 26 + Math.random() * 26, Math.sin(a) * R); play('boom'); } if (this.bossEnd > 4.4) this.finish(); }
    for (const b of L.world.movers) if (b.gantry) { const s = p.z - b.z, near = s > 0 && s < 34 && !p.dead && this.moving; if (near && !b.rang) { play('bell'); if ((this.bells = (this.bells || 0) + 1) < 9) this.ui.tip(b.y0 > p.y + .4 ? '<b>Slide</b> under it' : '<b>Jump</b> over it'); } b.rang = near; }
    if (L.flood && this.moving && this.clock > L.flood.delay && this.calmT <= 0) { const gap = p.y - L.flood.y; L.flood.y += L.flood.speed * (gap > 24 ? 2.2 : gap > 15 ? 1.4 : 1) * dt; if (p.y < L.flood.y - .4) this.fall(); }
    if (this.er) { if (this.moving) this.chase -= (7.2 + Math.min(8.8, this.clock * .062)) * dt; const lag = this.chase - p.z; if (lag > 58) this.chase = p.z + 58; if (p.z > this.chase) { this.die('hit'); } if (p.grounded || this.time < .1) L.fall = p.y - 15; while (this.er.z > p.z - 170) this.grow(); this.prune(this.chase); this.lag = lag; }
    for (const t of L.tips) if (!this.shown.has(t) && Math.hypot(p.x - t.x, p.z - t.z) < t.r && Math.abs(p.y - t.y) < 6) { this.shown.add(t); this.ui.tip(t.text); }
  }
  frame(dt, now) {
    /* paused is a still picture: no time passes for the level, the scenery or the effects, and all of it carries on from the same moment */
    const still = this.state === 'pause', shown = still || this.state === 'play'; if (still) { this.lost = now - (this.seen ??= now); now = this.seen; this.pend = null; dt = 0; } else this.seen = now -= this.lost || 0;
    const p = this.p, L = this.level; U.uTime.value = now; if (!L) return; let k = 1;
    if (this.state === 'play' || this.state === 'done') {
      const i = this.input.read(this.state === 'play'); if (this.hitstop > 0) { this.hitstop -= dt; k = .06; } if (opt.assist) k *= .8; if (this.p.dead) k *= .35;
      if (this.state === 'play') { p.yaw -= i.dx; p.pitch = clamp(p.pitch - i.dy, -1.5, 1.5); } this.acc = Math.min(this.acc + dt * k, .1); if (this.pend) for (const q of ['jumpHit', 'dashHit', 'lineHit', 'swap', 'gun']) i[q] ||= this.pend[q]; this.pend = null; let ran = false;
      while (this.acc >= DT) { this.acc -= DT; this.step(DT, this.bot ? this.bot.drive(DT, i) : i); i.jumpHit = i.dashHit = i.lineHit = false; i.swap = i.gun = 0; ran = true; if (this.state !== 'play') break; } if (!ran) this.pend = i; this.mx = i.dx / (.0001 + dt) * .5; this.my = i.dy / (.0001 + dt) * .5;
    } else if (!still) { this.levelT += dt; L.motion?.forEach(f => f(dt, this.levelT)); }
    for (const f of L.tick) f(dt, this.levelT); this.fx.step(dt * (k < .2 ? .2 : 1)); stepWaves(dt); this.props3(now); if (dt) this.sparkle(dt); this.camera(dt, now); this.air.share((opt.motion ? 1 : .35) * (this.ink.rich ? 1 : .5)); if (this.room && this.state === 'menu') this.arms.display(this.room, now, dt); else { this.arms.stow(); this.arms.frame(dt, (this.mx || 0) * 10, (this.my || 0) * 10); }
    if (L.flood) L.flood.mesh.position.y = L.flood.y; if (this.wall) this.wall.position.z = this.er ? this.chase : 60;
    const sp = Math.hypot(p.vx, p.vz, p.vy * .6); this.hurtV = damp(this.hurtV, this.state === 'play' && p.hp === 1 ? .34 : 0, 3.2, dt); F.uHurt.value = this.hurtV; const want = this.state === 'play' && opt.lines ? smooth(15, 31, sp) * (p.pull || p.dashT > 0 ? 1 : .72) : 0; F.uSpeed.value = damp(F.uSpeed.value, want, 9, dt);
    const target = p.dead && this.state === 'play' ? 0 : 1.7; this.iris = damp(this.iris ?? 1.7, target, target ? 5 : 9, dt); F.uIris.value = this.iris; if (this.state === 'play') energy(clamp(this.combo * .16 + sp / 32 + (this.boss?.awake ? .5 : 0)), sp); else energy(.2, 0);
    U.uFeet.value.set(p.x, shown ? p.y : -999, p.z); const f = this.ink.cam; const v = new T.Vector3(); f.getWorldDirection(v); v.multiplyScalar(26).add(f.position); this.ink.adapt(dt); this.ink.render(v, shown && !p.dead || this.state === 'menu' && !!this.room);
  }
  props3(t) { this.hookMs.forEach((m, i) => { m.rotation.y = Math.sin(t * 1.4 + i) * .5; m.scale.setScalar(1 + (this.aimed?.hook && Math.abs(this.aimed.x - m.position.x) + Math.abs(this.aimed.z - m.position.z) < .1 ? .3 + Math.sin(t * 16) * .1 : 0)); }); this.diyaMs.forEach((m, i) => { m.rotation.y = t + i; m.position.y = this.level.diyas[i].y + Math.sin(t * 2 + i) * .12; }); this.itemMs.forEach((m, i) => { m.rotation.y = t * 1.6; m.position.y = this.level.items[i].y + Math.sin(t * 2.4) * .14; });
    const g = this.replay; if (g && (this.state === 'play' || this.state === 'pause') && this.moving && g.length > 2) { const q = this.clock * 10, i = Math.floor(q); if (i < g.length - 1) { const a = g[i], b = g[i + 1], u = q - i; this.ghost.visible = true; this.ghost.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 1.3, lerp(a[2], b[2], u)); this.ghost.rotation.set(-.3, Math.atan2(this.p.x - this.ghost.position.x, this.p.z - this.ghost.position.z), Math.sin(t * 5) * .2); const c = this.ink.cam, v = this.ghost.position.clone().sub(c.position), r = v.length(), aim = v.dot(c.getWorldDirection(new T.Vector3())) / (r || 1); /* it shrinks away when it would sit on the crosshair */ const want = r < 3.2 || r < 24 && aim > .985 - .3 / (r + 4) ? 0 : 1; this.ghostS = (this.ghostS ?? 1) + (want - (this.ghostS ?? 1)) * .2; this.ghost.scale.setScalar(this.ghostS); this.ghost.visible = this.ghostS > .06; } else this.ghost.visible = false; } else this.ghost.visible = false; }
  camera(dt, now) {
    const c = this.ink.cam, p = this.p, L = this.level; c.rotation.order = 'YXZ';
    if (this.state === 'play' || this.state === 'pause') {
      const u = clamp(this.acc / DT); let x = lerp(p.px, p.x, u), y = lerp(p.py, p.y, u) + lerp(p.peye, p.eye, u), z = lerp(p.pz, p.z, u); if (opt.motion) { const r = p.grounded && !p.sliding ? clamp(p.speed / 12) : 0; this.bobA = damp(this.bobA || 0, r, 8, dt); y += Math.abs(Math.cos(p.bob * Math.PI)) * .055 * this.bobA; y -= Math.sin(p.land * Math.PI) * .16; }
      this.shakeV = Math.max(0, this.shakeV - dt * 1.6); const s = dt ? this.shakeV * this.shakeV * .5 : 0; let roll = 0; if (p.wall && opt.motion) { const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw); roll = -(p.wallN[0] * rx + p.wallN[1] * rz) * -.2; } else if (opt.motion) { const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw); roll = -(p.vx * rx + p.vz * rz) * .0022 + (p.sliding ? .035 : 0); }
      this.roll = damp(this.roll, roll, 9, dt); this.camPos = [x, y, z]; c.position.set(x + (Math.random() - .5) * s, y + (Math.random() - .5) * s, z + (Math.random() - .5) * s); c.rotation.set(p.pitch + this.arms.kick * .006, p.yaw, this.roll); const f = opt.fov + (opt.motion ? smooth(12, 32, Math.hypot(p.vx, p.vz)) * 13 : 0); this.fov = damp(this.fov, f, 8, dt);
    } else if (this.state === 'done') {
      this.endT += dt; const k = smooth(0, 3.4, this.endT); const back = 5 + k * 26, a = p.yaw + this.endT * .1; const tx = p.x + Math.sin(a) * back, tz = p.z + Math.cos(a) * back, ty = p.y + 2 + k * 17; const q = 1 - Math.exp(-3 * dt); c.position.x += (tx - c.position.x) * q; c.position.y += (ty - c.position.y) * q; c.position.z += (tz - c.position.z) * q; const m = new T.Matrix4().lookAt(c.position, new T.Vector3(p.x, p.y + 2 - k * 2, p.z), c.up); const r = new T.Quaternion().setFromRotationMatrix(m); c.quaternion.slerp(r, 1 - Math.exp(-4 * dt)); this.fov = damp(this.fov, 62, 3, dt);
    } else { /* menu: colour spreads as the camera drifts */
      this.menuWave = (this.menuWave || 0) - dt; if (this.menuWave <= 0 && this.curve && this.pathFor === L) { this.menuWave = 2.6; const q = this.curve.getPointAt(clamp((1 - Math.cos(this.fly * 7 / this.clen)) / 2 * .8 + .14)); addWave(q.x, q.y, q.z, 62, 1, 26); }
      /* drift over the level's own route */
      this.fly += dt * (opt.motion ? 1 : .25); const R = this.pathPts ||= []; if (this.pathFor !== L) { this.pathFor = L; this.fly = 0; R.length = 0; const src = L.route.filter(q => typeof q[0] === 'number'); (src.length > 2 ? src : [[0, 0, 8], [0, 0, -60], [0, 0, -120]]).forEach((q, i) => { if (i % 2 === 0) R.push(new T.Vector3(q[0], q[1], q[2])); }); this.curve = new T.CatmullRomCurve3(R, false, 'catmullrom', .3); this.clen = this.curve.getLength(); }
      const len = this.clen, u = (1 - Math.cos(this.fly * 7 / len)) / 2 * .8; const a = this.curve.getPointAt(clamp(u)), b = this.curve.getPointAt(clamp(u + .16)); const side = Math.sin(this.fly * .06) * 6 + 7; c.position.set(a.x + side, a.y + 9 + Math.sin(this.fly * .1) * 2, a.z + 13); const m = new T.Matrix4().lookAt(c.position, new T.Vector3(b.x - 2, b.y + 2.5 + (this.lift = damp(this.lift || 0, this.room ? 26 : 0, 4, dt)), b.z), c.up); c.quaternion.setFromRotationMatrix(m); this.fov = 56;
    }
    if (Math.abs(c.fov - this.fov) > .02) { c.fov = this.fov; c.updateProjectionMatrix(); }
  }
}
