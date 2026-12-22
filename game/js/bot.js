/* Plays a level through the same controls as a person, following its route.
   Used by the tests to prove every level can be finished. Open with ?bot. */
import { World, toLocal } from './world.js';
import { K } from './player.js';
export class Bot {
  constructor(g) { this.g = g; this.i = 0; this.for = null; this.log = []; this.stuck = 0; this.fight = true; }
  begin() { this.i = 0; this.for = this.g.level; this.stuck = 0; this.wait = 0; this.boatJump = 0; this.deaths = []; this.t0 = this.g.falls; }
  drive(dt, base) {
    const g = this.g, p = g.p, L = g.level, R = L.route; if (this.for !== L || g.time < .02) this.begin(); const o = { x: 0, y: 0, dx: 0, dy: 0, jump: false, duck: false, fire: false, jumpHit: false, dashHit: false, lineHit: false, swap: 0, gun: 0 };
    if (p.dead) { if (!this.wasDead) { this.wasDead = true; this.deaths.push([this.i, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), p.hp]); } return o; }
    if (this.wasDead) { this.wasDead = false; let b = 0, d = 1e9; R.forEach((q, i) => { if (typeof q[0] !== 'number') return; const k = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z); if (k < d && i <= this.i) { d = k; b = i; } }); this.i = b; this.mode = null; }
    if (L.def.boss && (g.boss?.awake || this.i >= R.length - 1 && p.grounded && p.z < 37)) return this.boss(o, dt); let n = R[this.i]; if (!n) return o; this.stuck += dt; let [tx, ty, tz, mv] = n;
    if (tx === 'boat') { const b = L.world.movers[ty]; tx = b.x; tz = b.z; ty = b.y1; mv = 'boat'; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), last = R[this.i - 1], lm = last?.[3]; this.go = d > .2 ? [dx / d, dz / d] : [0, 0]; this.amt = 1; o.jump = true; p.pitch *= .9;
    const turn = Math.atan2(-dx, -dz); if (d > .4 && !p.wall) p.yaw = turn;
    if (typeof mv === 'string' && mv.startsWith('wait')) { const b = L.world.movers[+mv.slice(4)], u = b.y0 - (ty + .1); if (d < .7 && p.grounded) { p.vx *= .8; p.vz *= .8; const rising = b.vy > .5; if (this.up && !rising && u > 3.6) { this.next(); p.yaw = 0; this.go = [0, -1]; this.amt = 1; o.dashHit = true; } else this.amt = 0; this.up = rising; } else { this.up = false; if (d < 4) this.amt = .55; } return this.move(o, ty, d); }
    if (mv === 'lift') { if (d < 1.2) { this.amt = 0; p.vx *= .8; p.vz *= .8; const b = L.world.movers.find(m => !m.stamp && Math.abs(m.x - p.x) < 3 && m.z < p.z && m.z > p.z - 8 && m.vz < -1 && m.y1 < p.y + 1); if (b) { this.ride = b; this.next(); o.jumpHit = true; } } return this.move(o, ty, d); }
    if (this.ride) { const b = this.ride; if (b.z < -126.8 || b.vz > 1) { this.ride = null; o.jumpHit = true; } else if (Math.hypot(b.x - p.x, b.z - p.z) > .6) { const l = Math.hypot(b.x - p.x, b.z - p.z); this.go = [(b.x - p.x) / l, (b.z - p.z) / l]; } else { this.amt = 0; p.vx = b.vx; p.vz = b.vz; } return this.move(o, ty, 0); }
    if (lm === 's' && p.grounded) o.duck = true;
    if (mv === 'l') { const t = !p.pull && this.near(ty); if (p.pull) this.pulled = true; else if (this.pulled) { this.pulled = false; this.next(); } else if (t && d < 60) { this.look(t); if (g.arms.lineCool <= 0 && !p.grounded && p.vy < 4) o.lineHit = true; } else if (!t) this.next(); if (p.grounded && this.stuck > 1.6) this.next(); return this.move(o, ty, 99, true); }
    if (lm === 'u' && this.stuck > 3 && p.grounded && p.y < ty - 4) { this.i--; this.stuck = 0; return this.move(o, ty, d); }
    const over = last && typeof last[0] === 'number' && (tx - last[0]) * dx + (tz - last[2]) * dz < 0, up = Math.abs(p.y - ty), wallish = mv === 'w' || mv === 'u';
    if (mv === 'boat') { if (d < 2.4 && p.grounded) { const nb = R[this.i + 1], m = nb[0] === 'boat' ? L.world.movers[nb[1]] : null, qx = m ? m.x : nb[0], qz = m ? m.z : nb[2]; this.amt = 0; p.vx *= .8; p.vz *= .8; if (Math.abs(qx - p.x) < 4) { this.next(); o.jumpHit = true; this.amt = 1; const l = Math.hypot(qx - p.x, qz - p.z); this.go = [(qx - p.x) / l, (qz - p.z) / l]; } } }
    else if (mv === 'w') { if (p.wall && (d < 1.9 || p.z < tz) || p.z < tz - 1) this.next(); }
    else if (mv === 'j') { if (p.wall && p.z < tz + 1 || p.grounded && (d < 1 || over && up < 3)) { o.jumpHit = true; this.next(); } else if (over && !p.grounded && !p.wall) this.next(); }
    else if (mv === 'u') { if (p.vy > 13) this.next(); else if (p.grounded && d < 4.5) o.jumpHit = true; return this.move(o, ty, d, true); }
    else if (mv === 'climb') { if (p.grounded && (d < 1.2 || d < 3 && this.stuck > .5 && p.speed < 2)) { o.jumpHit = true; this.next(); } }
    else if (up < (wallish ? 9 : 3.6) && (d < 1.7 || over && d < 6)) this.next();
    for (const b of L.world.movers) if (b.gantry && Math.abs(b.x - p.x) < 5) { const s = p.z - b.z; if (s > 0 && s < 26) { if (b.y0 < p.y + .4) { if (s < 17 && p.grounded) o.jumpHit = true; } else o.duck = true; } }
    /* shoot what is close while still running the line */
    if (this.fight && !p.wall && !p.pull) { const l = g.arms.things(true).map(t => ({ ...t, d: Math.hypot(t.x - p.x, t.y - p.y - 1.5, t.z - p.z) })).filter(t => t.d < 32 && L.world.clear(p.head(), [t.x, t.y, t.z], b => !b.thin && b.y1 - .2 > p.y)).sort((a, b) => a.d - b.d)[0]; if (l) { this.look(l); o.fire = true; } }
    return this.move(o, ty, d);
  }
  /* turn the wanted direction into stick input for wherever we happen to be looking */
  move(o, ty, d, quiet) {
    const p = this.g.p, f = p.fwd(), [mx, mz] = this.go; o.y = (mx * f[0] + mz * f[1]) * this.amt; o.x = (mx * -f[1] + mz * f[0]) * this.amt; if (p.wall) { o.y = 1; o.x = 0; }
    if (!p.grounded && !p.wall && !p.pull && p.vy < (quiet ? -6 : -1.5) && !this.lands(ty)) { if (p.jumps > 0) o.jumpHit = true; else if (p.dashes > 0 && p.vy < -3 && d > 3 && !quiet) o.dashHit = true; } return o;
  }
  /* will the current fall end on something? */
  lands(ty) {
    const p = this.g.p, w = this.g.level.world, l = []; let vy = p.vy, y = p.y; for (let t = 0; t < 1.6; t += .05) { const y0 = y; vy -= K.gravity * .056; y += vy * .05; const x = p.x + p.vx * t, z = p.z + p.vz * t; w.near(x, z, l); for (const b of l) { if (b.hurt || b.hw < .8 || b.hd < .8) continue; const [lx, lz] = toLocal(b, x, z); if (Math.abs(lx) < b.hw - .1 && Math.abs(lz) < b.hd - .1) { const top = World.top(b, lx, lz); if (y0 >= top - .4 && y <= top) return top > ty - 3.5; } } } return false;
  }
  near(ty) { const h = this.g.p.head(); let best = null, s = 1e9; const l = [...this.g.foes.list.map(f => ({ x: f.x, y: f.y, z: f.z })), ...this.g.level.hooks]; for (const t of l) { const d = Math.hypot(t.x - h[0], t.y - h[1], t.z - h[2]); if (d > 36 || t.z > h[2] - 2) continue; const k = d + (this.g.level.hooks.includes(t) ? -8 : 0); if (k < s) { s = k; best = t; } } return best; }
  look(t) { const p = this.g.p, h = p.head(); p.yaw = Math.atan2(-(t.x - h[0]), -(t.z - h[2])); p.pitch = Math.atan2(t.y - h[1], Math.hypot(t.x - h[0], t.z - h[2])); }
  next() { this.i++; this.stuck = 0; }
  boss(o, dt) {
    const g = this.g, p = g.p, b = g.boss; this.bt = (this.bt || 0) + dt; o.y = 1; o.x = 0; o.jump = true; if (!b || !b.awake) { p.yaw = Math.atan2(p.x, p.z); return o; } if (b.dead) { o.y = 0; return o; }
    const T = b.targets().filter(t => !t.armour).map(t => ({ ...t, d: Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) })).sort((x, y) => x.d - y.d); const t = T[0]; const R = 17, a = Math.atan2(p.x, p.z), rr = Math.hypot(p.x, p.z), dir = a + .5; const gx = Math.sin(dir) * R, gz = Math.cos(dir) * R; const mvx = gx - p.x, mvz = gz - p.z, ml = Math.hypot(mvx, mvz) || 1; if (t) this.look(t); const f = p.fwd(); o.y = (mvx * f[0] + mvz * f[1]) / ml; o.x = (mvx * -f[1] + mvz * f[0]) / ml; o.fire = !!t && !!g.arms.aim(.03, 90, g.arms.things(true));
    const ring = b.rings.some(r => Math.abs(rr - r.r) < 4.5 && r.r < rr + 1); const beam = b.beams.some((m, i) => m.visible && (() => { const q = b.beamA + i * Math.PI; const lx = p.x * Math.cos(q) - p.z * Math.sin(q), lz = p.x * Math.sin(q) + p.z * Math.cos(q); return lz > 3 && Math.abs(lx) < 4.5; })()); if (p.grounded && (ring || beam)) o.jumpHit = true; if (!p.grounded && p.jumps && p.vy < -5 && p.y < 1.8 && (ring || beam)) o.jumpHit = true; return o;
  }
}
