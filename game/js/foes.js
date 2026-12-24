/* The jammers, dressed for the festival, and the brass watchmen that guard them. */
import * as T from 'three';
import { Geo, S, trash } from './mesh.js';
import { inkMaterial } from './ink.js';
import { mat } from './kit.js';
import { C, INK, K, eye, moustache, turban } from './parts.js';
import { fest } from './fest.js';
import { clamp, damp, lerp, TAU, wrapAngle } from './core.js';
import { play, playAt } from './sound.js';

const DEF = {
  kite: { hp: 2, r: 1.05, score: 1, build(g) { fest.foes.kite(g); } },
  fighter: { hp: 6, r: 1.7, score: 2, build(g) { fest.foes.fighter(g); } },
  shield: { hp: 3, r: 1.4, score: 2, build(g) { fest.foes.shield(g); g.at(0, -.15, .55); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, p = (r, t, z) => [Math.cos(t) * r, Math.sin(t) * r, z]; g.quad(p(.62, a, .22), p(1.12, a, 0), p(1.12, b, 0), p(.62, b, .22), i % 2 ? C.brass : C.gold, { both: true, keep: true, style: S.glow }).tri([0, 0, .38], p(.62, a, .22), p(.62, b, .22), C.brass, { both: true, keep: true, style: S.glow, id: 77 }); } g.pop(); } },
  turret: { hp: 4, r: 1.15, mid: 1.15, ground: true, score: 1, build(g) { g.cyl(0, 0, 0, .75, .55, .5, 10, INK, K).cyl(0, .5, 0, .42, .42, .4, 10, C.brass, K).ball(0, 1.35, 0, .62, C.brass, { seg: 12, rows: 7, keep: true, squash: .9 }); fest.hat(g, 1.68, .58, C.rani); eye(g, -.22, 1.46, .6, .15); eye(g, .22, 1.46, .6, .15); moustache(g, 1.2, .62, 1); g.rod([.62, 1.15, 0], [.62, 1.15, .95], .15, INK, { seg: 8, keep: true }).rod([-.62, 1.15, 0], [-.62, 1.15, .95], .15, INK, { seg: 8, keep: true }); } },
  sniper: { hp: 3, r: 1.4, mid: 1.7, ground: true, score: 2, build(g) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.rod([Math.cos(a) * .8, 0, Math.sin(a) * .8], [0, 1.5, 0], .07, INK, K); } g.cyl(0, 1.4, 0, .3, .36, .7, 9, 0x27357f, K).ball(0, 2.45, 0, .42, C.brass, { seg: 10, rows: 6, keep: true }); fest.hat(g, 2.68, .4, C.gold); eye(g, .12, 2.5, .4, .17); moustache(g, 2.3, .4, .8); g.rod([-.3, 1.9, -.3], [-.3, 1.9, 2.1], .09, INK, { seg: 8, keep: true }).box(-.3, 1.98, .3, .14, .16, .5, C.gold, K); } }
};
const geos = {}, geoOf = k => { const at = fest.id + k; if (!geos[at]) { const g = new Geo(); DEF[k].build(g); geos[at] = g.mesh(mat).geometry; } return geos[at]; };
const linkGeo = () => { const g = new Geo(); fest.tail.make(g); return g.mesh(mat).geometry; };

/* Each level adds a little heat: shots fly faster and come sooner. The wind-up is the same everywhere and longer than a surprised reaction, so a shot can always be seen coming. */
const WARN = .45, pace = h => 1 + h * .025, rest = h => 1 - h * .03, TAILS = 260;
export class Foes {
  constructor(game) {
    this.g = game; this.list = []; this.orbs = []; this.group = new T.Group(); game.ink.scene.add(this.group);
    const b = new Geo(); b.ball(0, 0, 0, .3, C.red, { seg: 9, rows: 6, keep: true }).lathe(0, 0, 0, [[.3, -.05], [.46, 0], [.3, .05]], 10, C.gold, { keep: true }); this.orbMesh = new T.InstancedMesh(b.mesh(mat).geometry, mat, 90); this.orbMesh.frustumCulled = false; this.orbMesh.count = 0; game.ink.scene.add(this.orbMesh);
    this.tailMesh = new T.InstancedMesh(linkGeo(), mat, TAILS); this.tailMesh.frustumCulled = false; this.tailMesh.count = 0; this.group.add(this.tailMesh); this.tailQ = new T.Quaternion(); this.tailE = new T.Euler(); this.tailV = new T.Vector3(); this.tailS = new T.Vector3(); this.tailM = new T.Matrix4();
  }
  /* new festival: the next enemies come out in its clothes */
  dress() { this.clear(); this.tailMesh.geometry.dispose(); this.tailMesh.geometry = linkGeo(); }
  /* Every link of every tail is one instanced mesh, redrawn from the living flyers each step. */
  drawTails() {
    let k = 0; for (const f of this.list) { if (!f.tail.length || !f.root.visible) continue; const s = f.kind === 'fighter' ? 1.5 : 1; for (let i = 0; i < f.tail.length && k < TAILS; i++) { const q = f.tail[i]; this.tailE.set(0, f.yaw, Math.sin(f.t * 5 - i) * .6); this.tailMesh.setMatrixAt(k++, this.tailM.compose(this.tailV.set(q.x, q.y, q.z), this.tailQ.setFromEuler(this.tailE), this.tailS.setScalar(s))); } }
    this.tailMesh.count = k; if (k) this.tailMesh.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const f of this.list) this.drop(f); this.list = []; this.orbs = []; this.orbMesh.count = 0; this.tailMesh.count = 0; }
  drop(f) { f.m.material.dispose(); if (f.beam) { f.beam.geometry.dispose(); f.beam.material.dispose(); f.beam.removeFromParent(); } f.root.removeFromParent(); }
  add(s) {
    const d = DEF[s.kind], m = new T.Mesh(geoOf(s.kind), inkMaterial({ double: true })), root = new T.Group(); root.add(m); root.position.set(s.x, s.y, s.z); this.group.add(root);
    const f = { kind: s.kind, d, hp: d.hp, r: d.r, x: s.x, y: s.y, z: s.z, hx: s.x, hy: s.y, hz: s.z, m, root, t: Math.random() * 9, cool: 1 + Math.random() * 1.4, yaw: 0, hit: 0, alive: true, state: 'idle', st: 0, vx: 0, vy: 0, vz: 0, tail: [], spec: s, seen: false };
    if (!d.ground) for (let i = 0; i < (s.kind === 'fighter' ? fest.tail.big : fest.tail.n); i++) f.tail.push({ x: s.x, y: s.y - 1 - i * .4, z: s.z });
    if (s.kind === 'sniper') { const g = new Geo(); g.box(0, -.5, .5, 1, 1, 1, C.red, { style: S.glow }); f.beam = g.mesh(inkMaterial()); f.beam.visible = false; f.beam.frustumCulled = false; this.group.add(f.beam); }
    this.list.push(f); this.drawTails(); return f;
  }
  centre(f) { return [f.x, f.y + (f.d.mid || 0), f.z]; }
  damage(f, n, from, cut = false) {
    if (!f.alive) return false; if (f.kind === 'shield' && !cut && n < 5) { const a = Math.atan2(from[0] - f.x, from[2] - f.z); if (Math.abs(wrapAngle(a - f.yaw)) < 1.05) { f.hit = .4; playAt('block', 4); this.g.fx.puff(f.x + Math.sin(f.yaw), f.y, f.z + Math.cos(f.yaw), 'gold', 2, .12, 3, .2); return 'block'; } }
    f.hp -= n; f.hit = 1; if (f.hp <= 0) { this.kill(f, cut); return 'kill'; } return 'hit';
  }
  kill(f, cut) {
    f.alive = false; const [x, y, z] = this.centre(f); this.g.fx.puff(x, y, z, f.d.ground ? 'smoke' : fest.burst[0], 8, .5, 5, .4); this.g.fx.puff(x, y, z, fest.burst[1], 5, .4, 4, .35); this.g.fx.scrap(x, y, z, f.kind === 'fighter' ? 26 : 14, 8); this.g.fx.ring(x, y, z, 2.6, .25);
    this.drop(f); this.list.splice(this.list.indexOf(f), 1); this.g.onKill(f, cut);
  }
  shoot(f, speed = 17, spread = 0, lead = .35) {
    const p = this.g.p, [x, y, z] = this.centre(f); const d = Math.hypot(p.x - x, p.y + 1 - y, p.z - z), t = d / speed * lead; let dx = p.x + p.vx * t - x, dy = p.y + 1.1 - y, dz = p.z + p.vz * t - z; const l = Math.hypot(dx, dy, dz) || 1; dx = dx / l + (Math.random() - .5) * spread; dy = dy / l + (Math.random() - .5) * spread; dz = dz / l + (Math.random() - .5) * spread; this.orb(x + dx, y + dy, z + dz, dx * speed, dy * speed, dz * speed); playAt('enemy', d);
  }
  orb(x, y, z, vx, vy, vz, life = 5) { if (this.orbs.length < 90) this.orbs.push({ x, y, z, vx, vy, vz, life }); }
  step(dt) {
    const g = this.g, p = g.p, w = g.level.world, playing = g.state === 'play' && !p.dead; const calm = g.time < 1.2 || !g.moving || g.calmT > 0;
    for (const f of [...this.list]) {
      f.t += dt; f.hit = Math.max(0, f.hit - dt * 7); const dx = p.x - f.x, dy = p.y + 1 - f.y, dz = p.z - f.z, d = Math.hypot(dx, dy, dz); if (d > 130) { f.root.visible = d < 260; if (d > 260) { if (f.beam) f.beam.visible = false; continue; } } else if (!f.root.visible) f.root.visible = true;
      const face = Math.atan2(dx, dz); f.yaw += clamp(wrapAngle(face - f.yaw), -(f.kind === 'shield' ? 1.5 : 6) * dt, (f.kind === 'shield' ? 1.5 : 6) * dt);
      f.look = (f.look || 0) - dt; if (f.look <= 0) { f.look = .22; const c = this.centre(f); f.seen = d < 62 && playing && w.clear(c, [p.x, p.y + 1.2, p.z], b => !b.thin && !(f.d.ground && Math.hypot(b.x - f.x, b.z - f.z) < .1)); }
      const awake = f.seen && playing && !calm;
      if (f.kind === 'fighter') this.fighter(f, dt, awake, d, dx, dy, dz);
      else if (!f.d.ground) { f.x = f.hx + Math.sin(f.t * 1.1) * .8; f.y = f.hy + Math.sin(f.t * 1.9) * .45; f.z = f.hz + Math.cos(f.t * .9) * .6; }
      if (awake && f.kind !== 'fighter') {
        f.cool -= dt; const near = d < 46;
        if (f.kind === 'sniper') this.sniper(f, dt, d);
        else if (near && f.cool <= 0) { const h = g.heat; if (f.kind === 'kite') { this.shoot(f, 17 * pace(h)); f.cool = (2.3 + Math.random() * .8) * rest(h); } else { f.burst = (f.burst || 0) + 1; this.shoot(f, 19 * pace(h), .05); f.cool = f.burst % 3 ? .17 : 2.1 * rest(h); } }
      } else if (f.beam) { f.beam.visible = false; f.st = 0; }
      const winding = f.kind !== 'sniper' && f.kind !== 'fighter' && awake && d < 46 && f.cool < WARN, warn = winding ? 1.1 + Math.sin(f.t * 50) * .1 : 1;
      f.root.position.set(f.x, f.y, f.z); f.root.rotation.set(f.d.ground ? 0 : clamp(Math.atan2(-dy, Math.hypot(dx, dz)), -.5, .5), f.yaw, f.d.ground ? 0 : Math.sin(f.t * 1.5) * .16, 'YXZ'); const far = clamp((d - 16) / 34); f.root.scale.setScalar(warn * (1 + far * .4)); f.m.material.uniforms.uFar.value = d > 19 ? 1 : 0; /* drawn a little larger and plainer from far off, so it still reads on a phone. The hit stays the same size */ f.m.material.uniforms.uHit.value = f.hit > .25 ? .85 : winding && Math.sin(f.t * 34) > 0 ? .4 : 0;
      let px = f.x, py = f.y - f.r * (f.kind === 'fighter' ? 1 : .9), pz = f.z; f.tail.forEach((q, i) => { const s = f.kind === 'fighter' ? .62 : .42; const tx = px + Math.sin(f.t * 4 - i * .8) * .12, ty = py - s, tz = pz + Math.cos(f.t * 3 - i * .7) * .1; const k = 1 - Math.exp(-14 * dt); q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.z += (tz - q.z) * k; px = q.x; py = q.y; pz = q.z; });
    }
    /* the watchmen are solid: you go round them, not through their heads */
    if (playing && !p.pull) for (const f of this.list) if (f.d.ground && p.y < f.y + 2.3 && p.y > f.y - 1) { const x = p.x - f.x, z = p.z - f.z, d = Math.hypot(x, z), room = 1.12; if (d < room && d > .01) { p.x += x / d * (room - d); p.z += z / d * (room - d); } }
    this.drawTails();
    this.stepOrbs(dt, playing);
  }
  fighter(f, dt, awake, d, dx, dy, dz) {
    f.st += dt; const p = this.g.p;
    if (f.state === 'idle') { const a = f.t * .8; const k = 1 - Math.exp(-2.4 * dt); const x = f.x + (f.hx + Math.sin(a) * 4 - f.x) * k, y = f.y + (f.hy + Math.sin(a * 1.7) * 1.2 - f.y) * k, z = f.z + (f.hz + Math.cos(a) * 3 - f.z) * k; if (d < 60 && this.g.level.world.touches(x, y, z, 1)) f.y += dt * 11; /* climbs over what is in the way home */ else { f.x = x; f.y = y; f.z = z; } if (awake && d < 40 && f.st > 1.5) { f.state = 'aim'; f.st = 0; playAt('alarm', d); } }
    else if (f.state === 'aim') { f.y += dt * 2; f.hit = Math.max(f.hit, Math.sin(f.st * 38) > 0 ? .3 : 0); if (f.st > .6) { const l = d || 1; const s = 27; f.vx = dx / l * s + p.vx * .3; f.vy = dy / l * s; f.vz = dz / l * s + p.vz * .3; f.state = 'dive'; f.st = 0; } }
    else { const w = this.g.level.world, s = Math.hypot(f.vx, f.vy, f.vz) || 1; if (w.ray(f.x, f.y, f.z, f.vx / s, f.vy / s, f.vz / s, 1.3 + s * dt) || w.touches(f.x + f.vx * dt, f.y + f.vy * dt, f.z + f.vz * dt, .85)) f.st = 9; /* a dive ends at the roof or wall, not inside it */ else { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; } if (d < 1.9 && !f.struck) { f.struck = true; this.g.hurt(1, f); } if (f.st > 1.05) { f.state = 'idle'; f.st = 0; f.struck = false; } }
  }
  sniper(f, dt, d) {
    f.st += dt; const c = [f.x, f.y + 1.9, f.z], p = this.g.p, b = f.beam; if (f.cool > 0) { b.visible = false; f.st = 0; return; }
    if (f.st < 1.25) { f.ax = p.x; f.ay = p.y + 1.1; f.az = p.z; if (Math.floor(f.st * 5) !== f.tk) { f.tk = Math.floor(f.st * 5); playAt('aim', d); } }
    b.visible = true; const v = new T.Vector3(f.ax - c[0], f.ay - c[1], f.az - c[2]), l = v.length(); v.normalize(); b.position.set(...c); b.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), v); const w = f.st < 1.25 ? .03 : .1;
    /* the line ends in front of you, or at the first wall on the way: never through you, never through the level */
    const stop = this.g.level.world.ray(...c, v.x, v.y, v.z, l, q => Math.hypot(q.x - f.x, q.z - f.z) > .1), past = (p.x - c[0]) * v.x + (p.y + 1.1 - c[1]) * v.y + (p.z - c[2]) * v.z, reach = Math.min(stop ? stop.t : l, l - .9, Math.hypot(c[0] + v.x * past - p.x, c[1] + v.y * past - p.y - 1.1, c[2] + v.z * past - p.z) < 1.3 ? past - .9 : l); b.scale.set(w, w, Math.max(.1, reach));
    if (f.st > 1.6) { playAt('snipe', d * .5); if (Math.hypot(p.x - f.ax, p.y + 1.1 - f.ay, p.z - f.az) < 1.25 && this.g.level.world.clear(c, [p.x, p.y + 1.1, p.z], b => !b.thin && Math.hypot(b.x - f.x, b.z - f.z) > .1)) this.g.hurt(1, f); /* cover works */ this.g.fx.tracer(c, [c[0] + v.x * reach, c[1] + v.y * reach, c[2] + v.z * reach], .09); f.cool = 2.6; f.st = 0; b.visible = false; }
  }
  stepOrbs(dt, playing) {
    const p = this.g.p, w = this.g.level.world, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), O = new T.Vector3(1, 1, 1); let k = 0;
    for (const o of this.orbs) { o.life -= dt; const px = o.x, py = o.y, pz = o.z; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.life <= 0) continue; const sp = Math.hypot(o.vx, o.vy, o.vz);
      if (playing && Math.hypot(o.x - p.x, o.z - p.z) < .72 && o.y > p.y - .2 && o.y < p.y + p.h + .2) { this.g.hurt(1, o); this.g.fx.puff(o.x, o.y, o.z, 'red', 4, .3, 3, .25); continue; }
      if (w.ray(px, py, pz, o.vx / sp, o.vy / sp, o.vz / sp, sp * dt + .1)) { this.g.fx.puff(px, py, pz, 'red', 3, .22, 2, .22); continue; }
      this.orbs[k++] = o; }
    this.orbs.length = k; this.orbMesh.count = k; for (let i = 0; i < k; i++) { const o = this.orbs[i]; E.set(o.life * 6, o.life * 4, 0); this.orbMesh.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E), O)); } this.orbMesh.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- the Charkhi ---------- */
export class Boss {
  constructor(game, at) {
    this.g = game; Object.assign(this, at, { phase: 0, awake: false, t: 0, hp: 1, open: 0, beamA: 0, ringT: 4, volley: 3, bombT: 5, calls: 0, callT: 9, dead: false, hit: 0, spawned: 0, end: 0 });
    const s = this.root = new T.Group(), m = this.m = inkMaterial({ double: true });
    const b = new Geo(); b.cyl(0, 0, 0, 5, 4.2, 1.2, 14, 0x4a3a78, K).cyl(0, 1.2, 0, 3.4, 3, .8, 14, C.brass, K); for (const k of [-1, 1]) b.box(k * 3.9, 1, 0, .9, 7.4, 1.6, C.brass, K).ball(k * 3.9, 8.8, 0, .8, C.gold, { seg: 9, rows: 6, keep: true }); s.add(b.build(m));
    const w = new Geo(); for (const k of [-1, 1]) { const x = k * 2.9; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = (i + 1) / 20 * TAU, p = (r, q, d) => [x + d, Math.cos(q) * r, Math.sin(q) * r]; w.quad(p(3.3, a, 0), p(4.2, a, 0), p(4.2, c, 0), p(3.3, c, 0), fest.boss.wheel[i % 2 ? 0 : 1], { both: true, keep: true }).quad(p(4.2, a, -.2), p(4.2, a, .2), p(4.2, c, .2), p(4.2, c, -.2), INK, { both: true, keep: true, id: 91 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; w.rod([x, 0, 0], [x, Math.cos(a) * 3.4, Math.sin(a) * 3.4], .16, C.wood, K); } }
    this.wheel = w.build(m); this.wheel.position.y = 6; s.add(this.wheel);
    const h = new Geo(); h.ball(0, 0, 0, 2.3, C.brass, { seg: 16, rows: 10, keep: true }); fest.boss.hat(h); eye(h, -.8, .45, 2.1, .55); eye(h, .8, .45, 2.1, .55); h.rod([-1.5, 1.5, 1.8], [-.3, 1, 2.35], .16, INK, K).rod([1.5, 1.5, 1.8], [.3, 1, 2.35], .16, INK, K); moustache(h, -.5, 2.25, 3.2); this.headM = inkMaterial({ double: true }); this.head = h.build(this.headM); this.head.position.y = 6; s.add(this.head);
    s.position.set(at.x, at.y, at.z); game.ink.scene.add(s);
    this.solid = game.level.world.add(at.x, at.y, at.z, 8.4, 9.6, 8.4);
    this.nodes = game.level.nodes.map(([x, y, z]) => { const q = new Geo(); q.cyl(0, 0, 0, .9, .7, .4, 10, INK, K).cyl(0, .4, 0, .34, .34, 1.8, 8, C.rani, K).cyl(0, 2.2, 0, .8, .9, .3, 10, C.gold, K).ball(0, 1.3, 0, .62, C.red, { seg: 10, rows: 7, style: S.glow }); const mm = inkMaterial({ double: true }), o = q.build(mm); o.position.set(x, y, z); game.ink.scene.add(o); return { x, y: y + 1.3, z, o, m: mm, hp: 0, hit: 0 }; });
    const bg = new Geo(); bg.box(0, -.28, 17, .55, .55, 34, C.red, { style: S.glow }); this.beams = [0, 1].map(() => { const o = bg.build(m); o.visible = false; game.ink.scene.add(o); return o; });
    const rg = new Geo(); rg.lathe(0, 0, 0, [[.965, 0], [1, .5], [1.035, 0]], 48, C.gold, { style: S.glow }); this.ringG = rg.mesh(m).geometry; this.rings = []; this.drops = []; const dg = new Geo(); dg.lathe(0, 0, 0, [[.86, 0], [.93, .3], [1, 0]], 32, C.red, { style: S.glow }).lathe(0, 0, 0, [[0, .04], [.16, .04]], 12, C.red, { style: S.glow }); this.dropG = dg.mesh(m).geometry; this.lines = this.nodes.map(n => { const g2 = new Geo(); g2.rod([n.x, n.y, n.z], [at.x, at.y + 7, at.z], .06, C.rani, { style: S.glow }); const o = g2.build(m); o.visible = false; game.ink.scene.add(o); return o; });
  }
  dispose() { for (const o of [this.root, ...this.nodes.map(n => n.o), ...this.beams, ...this.rings.map(r => r.o), ...this.drops.map(r => r.o), ...this.lines]) { o.traverse(q => q.geometry?.dispose()); o.removeFromParent(); } for (const n of this.nodes) n.m.dispose(); this.ringG.dispose(); this.dropG.dispose(); this.m.dispose(); this.headM.dispose(); }
  lift(q) { q.o.removeFromParent(); this.drops.splice(this.drops.indexOf(q), 1); }
  get frac() { return clamp((this.phase + 1 - this.hp) / 3); }
  /* spools take real fire now, and burn the line, so one click no longer clears a tower */
  arm() { const HP = [9, 11, 13][this.phase]; const n = [2, 3, 4][this.phase], off = this.phase; this.nodes.forEach((q, i) => { q.hp = (i * (n === 2 ? 2 : 1) + off) % 4 < n || n === 4 ? HP : 0; q.live = 0; }); let c = 0; this.nodes.forEach(q => { if (q.hp) { if (c >= n) q.hp = 0; else c++; } }); this.open = 0; this.bombT = 3; this.callT = 9; this.g.ui.say(['Break the lit spools', 'Three spools now', 'All four. Finish it'][this.phase]); for (let i = 0; i < 2 + this.phase; i++) { const a = i / (2 + this.phase) * TAU + this.t; this.call(this.phase > 1 && i === 0 ? 'fighter' : 'kite', a, 16, 7 + i % 2 * 2); } }
  /* how far the floor is open from the boss in one direction. Walls and towers are cover from its sweep and its rings; posts are too thin */
  clearTo(a, far) { const h = this.g.level.world.ray(this.x, this.y + .75, this.z, Math.sin(a), 0, Math.cos(a), far, q => q !== this.solid && (q.hw > 1 || q.hd > 1)); return h ? h.t : far; }
  /* send one in at a free spot in the air near angle a, clear of the posts, the walls and each other */
  call(kind, a, R, up) {
    const g = this.g, room = kind === 'fighter' ? 4.4 : 2.4; let x, z, y = this.y + up + (kind === 'fighter' ? 2 : 0); for (let i = 0; i < 24; i++) { const q = a + i * .27; x = this.x + Math.cos(q) * R; z = this.z + Math.sin(q) * R; if (!g.level.world.touches(x, y, z, room) && !g.foes.list.some(f => Math.hypot(f.hx - x, f.hy - y, f.hz - z) < room + 2.6)) break; }
    g.foes.add({ kind, x, y, z });
  }
  targets() { if (!this.awake || this.dead) return []; const l = this.nodes.filter(n => n.hp > 0).map(n => ({ n, x: n.x, y: n.y, z: n.z, r: 1.2 })); const y = this.y + this.head.position.y; if (this.open > 0) l.push({ core: true, x: this.x, y, z: this.z, r: 3 }); else l.push({ armour: true, x: this.x, y, z: this.z, r: 3 }); return l; }
  damage(t, n) {
    if (t.armour) { play('block'); return 'block'; }
    if (t.n) { t.n.hp -= n; t.n.hit = 1; if (t.n.hp <= 0) { this.g.fx.boom(t.x, t.y, t.z, 3); play('boom'); this.g.shake(.3); if (!this.nodes.some(q => q.hp > 0)) { this.open = 8.5; play('alarm'); this.g.ui.say('Core open. Hit it now'); } return 'kill'; } return 'hit'; }
    this.hp -= n / [27, 32, 38][this.phase]; this.hit = 1; if (this.hp <= 0) this.next(); return 'hit';
  }
  next() { this.phase++; this.hp = 1; for (const q of [...this.drops]) this.lift(q); this.g.fx.boom(this.x, this.y + 6, this.z, 7); play('boom'); this.g.shake(.6); this.open = 0; if (this.phase >= 3) { this.dead = true; this.end = 0; this.nodes.forEach(n => n.hp = 0); this.g.foes.orbs.length = 0; for (const f of [...this.g.foes.list]) this.g.foes.kill(f, false); this.g.onBossDown(); } else this.arm(); }
  step(dt) {
    const g = this.g, p = g.p; this.t += dt; const d = Math.hypot(p.x - this.x, p.z - this.z); if (!this.awake) { if (p.z < 33 && g.state === 'play') { this.awake = true; this.arm(); g.ui.boss(true); play('alarm'); } }
    this.hit = Math.max(0, this.hit - dt * 7); this.headM.uniforms.uHit.value = this.hit > .3 ? .8 : 0; const yaw = Math.atan2(p.x - this.x, p.z - this.z); this.root.rotation.y += clamp(wrapAngle(yaw - this.root.rotation.y), -1.4 * dt, 1.4 * dt); { const b = this.solid, a = this.root.rotation.y; b.c = Math.cos(a); b.s = Math.sin(a); } this.wheel.rotation.x += dt * (this.open > 0 ? .6 : this.awake ? 4 + this.phase * 2 : 1); this.head.position.y = damp(this.head.position.y, this.open > 0 ? 7.6 : 6, 5, dt); this.head.rotation.z = this.open > 0 ? Math.sin(this.t * 14) * .08 : 0;
    this.nodes.forEach((n, i) => { n.live = Math.max(0, (n.live || 0) - dt); n.hit = Math.max(0, n.hit - dt * 7); n.m.uniforms.uHit.value = n.hit > .3 ? .8 : 0; n.o.visible = n.hp > 0; n.o.rotation.y += dt * (n.live > 0 ? 14 : 3); this.lines[i].visible = n.hp > 0; });
    if (this.dead) { this.end += dt; this.root.position.y = this.y - Math.max(0, this.end - 1.2) * 2.4; this.root.rotation.z = Math.sin(this.t * 30) * .02; if (Math.random() < dt * 9) { g.fx.boom(this.x + (Math.random() - .5) * 8, this.y + Math.random() * 8, this.z + (Math.random() - .5) * 8, 3); } this.beams.forEach(b => b.visible = false); return; }
    const live = this.awake && g.state === 'play' && !p.dead; if (this.open > 0) { this.open -= dt; if (this.open <= 0) { this.arm(); } }
    if (!live) { this.beams.forEach(b => b.visible = false); return; }
    /* sweeping line: jump it */
    const n = this.open > 0 ? Math.min(1, this.phase) : [1, 1, 2][this.phase]; this.beamA += dt * (.55 + this.phase * .13); this.beams.forEach((b, i) => { b.visible = i < n; if (i >= n) return; const a = this.beamA + i * Math.PI; b.position.set(this.x, this.y + .75, this.z); b.rotation.y = a; const reach = this.clearTo(a, 34); b.scale.z = reach / 34; const lx = (p.x - this.x) * Math.cos(a) - (p.z - this.z) * Math.sin(a), lz = (p.x - this.x) * Math.sin(a) + (p.z - this.z) * Math.cos(a); if (lz > 4 && lz < reach + .4 && Math.abs(lx) < .55 && p.y < this.y + 1 && p.y > this.y - 1) g.hurt(1, this); });
    /* floor ring: jump it */
    this.ringT -= dt; if (this.ringT <= 0 && this.open <= 0) { this.ringT = 5.2 - this.phase * .9; const o = new T.Mesh(this.ringG, this.m); o.position.set(this.x, this.y + .05, this.z); g.ink.scene.add(o); this.rings.push({ o, r: 4 }); play('bounce'); }
    for (const r of [...this.rings]) { const was = r.r; r.r += dt * 14; r.o.scale.set(r.r, 1.9, r.r); if (d > was - .3 && d < r.r + .5 && p.y < this.y + .8 && p.y > this.y - 1 && this.clearTo(Math.atan2(p.x - this.x, p.z - this.z), d) >= d - .1) g.hurt(1, this); if (r.r > 36) { r.o.removeFromParent(); this.rings.splice(this.rings.indexOf(r), 1); } }
    /* crackers land where you stand: the ring shows where, so keep moving */
    this.bombT -= dt; if (this.bombT <= 0 && this.g.calmT <= 0) { this.bombT = [4.2, 3.5, 2.8][this.phase] * (this.open > 0 ? 1.5 : 1); for (let i = 0; i <= (this.phase > 1 ? 1 : 0); i++) { const k = i ? 1.1 : .35, x = clamp(p.x + p.vx * k, -33, 33), z = clamp(p.z + p.vz * k, -33, 33), o = new T.Mesh(this.dropG, this.m); o.position.set(x, this.y + .06, z); g.ink.scene.add(o); this.drops.push({ o, x, z, t: 0 }); } playAt('aim', 6); }
    for (const q of [...this.drops]) { q.t += dt; const s = 3.4 * (.55 + .45 * Math.min(1, q.t / 1.05)) * (1 + Math.sin(q.t * 34) * .03); q.o.scale.set(s, 1.6, s); if (q.t > 1.15) { g.fx.boom(q.x, this.y + .8, q.z, 3); playAt('boom', 22); if (Math.hypot(p.x - q.x, p.z - q.z) < 3.3 && p.y < this.y + 2.6 && p.y > this.y - 1) g.hurt(1, q); this.lift(q); } }
    /* the reel keeps sending guards while spools stand */
    this.callT -= dt; if (this.callT <= 0) { this.callT = 10 - this.phase * 1.5; if (g.foes.list.length < 3 + this.phase) { this.call(this.phase && this.calls++ % 3 === 0 ? 'shield' : 'kite', this.t * 1.7, 18, 7.5); } }
    this.volley -= dt; if (this.volley <= 0 && (this.open <= 0 || this.phase)) { this.volley = (3.6 - this.phase * .5) * (this.open > 0 ? 1.6 : 1); const c = 5 + this.phase * 2; for (let i = 0; i < c; i++) { const a = yaw + (i - (c - 1) / 2) * .16; const sp = 15; g.foes.orb(this.x + Math.sin(a) * 5, this.y + 5.4, this.z + Math.cos(a) * 5, Math.sin(a) * sp, (p.y + 1 - this.y - 5.4) / Math.max(8, d) * sp, Math.cos(a) * sp, 4); } playAt('enemy', 5); }
  }
}
