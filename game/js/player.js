/* The runner. Momentum is the whole game: every move keeps or adds speed. */
import { clamp, damp, lerp, opt } from './core.js';
import { World, toLocal, toWorld } from './world.js';

export const K = { run: 11.5, gravity: 29, jump: 11.2, jump2: 10.6, radius: .42, stand: 1.75, duck: .95, step: .55, dash: 31, dashTime: .16, dashFill: 1.15, slideMin: 15.5, wallTime: 1.7, wallSpeed: 14 };
const near = [];
export class Player {
  constructor(game) { this.g = game; this.reset({ x: 0, y: 0, z: 0, yaw: 0 }); }
  reset(s) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw, pitch: 0, h: K.stand, grounded: false, ground: null, coyote: 0, buffer: 0, jumps: 1, dashes: 2, dashFill: 0, dashT: 0, dashX: 0, dashZ: 0,
      sliding: false, wall: null, wallT: 0, wallN: [0, 0], wallCool: 0, lastWall: null, pull: null, hp: 3, regen: 0, safe: 0, dead: false, stepT: 0, land: 0, air: 0, top: 0, roll: 0, bob: 0, kick: 0, flair: 0 });
    this.px = this.x; this.py = this.y; this.pz = this.z; this.eye = K.stand - .15; this.peye = this.eye;
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  fwd() { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }
  look() { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  head() { return [this.x, this.y + this.eye, this.z]; }

  step(dt, i) {
    this.px = this.x; this.py = this.y; this.pz = this.z; this.peye = this.eye;
    const g = this.g; if (this.dead) return;
    this.safe = Math.max(0, this.safe - dt); this.wallCool = Math.max(0, this.wallCool - dt); this.land = Math.max(0, this.land - dt * 3); this.flair = Math.max(0, this.flair - dt);
    if (this.hp < 3) { this.regen += dt; if (this.regen > 4.5) { this.hp++; this.regen = 0; g.on('heal'); } }
    if (this.dashes < 2) { this.dashFill += dt * (this.grounded || this.wall ? 1.25 : .7); if (this.dashFill >= K.dashFill) { this.dashes++; this.dashFill = 0; g.on('dashready'); } }
    if (i.jumpHit) this.buffer = .13; else this.buffer = Math.max(0, this.buffer - dt);
    this.coyote = this.grounded ? .11 : Math.max(0, this.coyote - dt);

    const [fx, fz] = this.fwd(); let mx = fx * i.y - fz * i.x, mz = fz * i.y + fx * i.x; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } this.wish = [mx, mz];

    /* carried by whatever we stand on */
    if (this.grounded && this.ground?.mover) { this.x += this.ground.vx * dt; this.z += this.ground.vz * dt; if (this.ground.vy) this.y += this.ground.vy * dt; }

    if (this.pull) this.stepPull(dt, i); else if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.dashX * K.dash; this.vz = this.dashZ * K.dash; this.vy = 0;
      if (this.dashT <= 0) { const out = Math.max(this.dashKeep, 16.5); this.vx = this.dashX * out; this.vz = this.dashZ * out; }
    } else {
      this.stepWall(dt, i, mx, mz);
      if (!this.wall) this.stepMove(dt, i, mx, mz, ml);
    }
    if (i.dashHit && this.dashes > 0 && !this.pull && this.dashT <= 0) {
      let dx = mx, dz = mz; if (ml < .1) { dx = fx; dz = fz; } const l = Math.hypot(dx, dz); this.dashX = dx / l; this.dashZ = dz / l; this.dashKeep = this.speed; this.dashT = K.dashTime; this.dashes--; this.safe = Math.max(this.safe, .2); this.leaveWall(); this.sliding = false; g.on('dash');
    }
    this.jump(i, mx, mz);
    this.move(dt);
    this.h = damp(this.h, this.sliding || (i.duck && this.grounded) ? K.duck : K.stand, 22, dt); if (this.h < K.stand - .1 && !this.sliding && !i.duck && this.blocked(K.stand)) this.h = Math.min(this.h, 1.1);
    this.eye = this.h - .15; this.air = this.grounded ? 0 : this.air + dt; this.top = this.grounded ? this.y : Math.max(this.top, this.y);
    /* footsteps */
    if (this.grounded && !this.sliding && this.speed > 3) { this.bob += this.speed * dt * .62; const n = Math.floor(this.bob); if (n !== this.stepT) { this.stepT = n; g.on('step'); } }
    else if (this.wall) { this.bob += dt * 9; const n = Math.floor(this.bob); if (n !== this.stepT) { this.stepT = n; g.on('step'); } }
    if (this.y < g.level.fall) g.fall();
  }
  stepMove(dt, i, mx, mz, ml) {
    const sp = this.speed;
    if (this.grounded) {
      if (i.duck && !this.sliding && sp > 6 && this.g.time > .1) { this.sliding = true; const b = Math.max(sp, K.slideMin); this.vx *= b / sp; this.vz *= b / sp; this.g.on('slide'); }
      if (this.sliding) {
        const slope = this.ground?.rise ? this.slope() : [0, 0]; this.vx += slope[0] * dt * 26; this.vz += slope[1] * dt * 26;
        const drag = Math.exp(-dt * .42); this.vx = this.vx * drag + mx * dt * 7; this.vz = this.vz * drag + mz * dt * 7;
        if (!i.duck && !this.blocked(K.stand) || this.speed < 6) this.sliding = false;
      } else {
        const want = (i.duck ? 5 : K.run * (this.g.baatiT > 0 ? 1.22 : 1)) * ml; const over = sp > want && ml > .1 && (this.vx * mx + this.vz * mz) > 0;
        const target = over ? Math.max(want, sp - dt * 9) : want; const k = over ? 9 : ml < .1 ? 11 : 13;
        this.vx = damp(this.vx, mx / (ml || 1) * target, k, dt); this.vz = damp(this.vz, mz / (ml || 1) * target, k, dt);
      }
      this.vy = 0;
    } else {
      this.sliding = false;
      if (ml > .05) { /* air control: steer freely, never lose speed for turning */
        const cap = Math.max(K.run, sp); this.vx += mx * 38 * dt; this.vz += mz * 38 * dt; const n = this.speed; if (n > cap) { this.vx *= cap / n; this.vz *= cap / n; }
      }
      const float = Math.abs(this.vy) < 2.2 && i.jump ? .62 : 1; this.vy = Math.max(-42, this.vy - K.gravity * (this.vy < 0 ? 1.12 : 1) * float * dt);
    }
  }
  slope() { const b = this.ground; const [x, z] = toWorld(b, 0, 1); const k = b.rise / Math.hypot(b.rise, b.hd * 2); return [x * k, z * k]; }
  jump(i, mx, mz) {
    if (this.buffer <= 0 || this.dashT > 0 && !this.grounded) return;
    if (this.pull) { this.endPull(true); this.buffer = 0; return; }
    if (this.wall) {
      const [nx, nz] = this.wallN; const s = Math.max(this.speed, K.wallSpeed); const [fx, fz] = this.fwd(); const along = this.wallDir; const look = fx * along[0] + fz * along[1] > .2 ? 1 : .55;
      this.vx = along[0] * s * look + nx * 7.5; this.vz = along[1] * s * look + nz * 7.5; this.vy = K.jump + .4; this.lastWall = this.wall; this.wallCool = .28; this.leaveWall(); this.buffer = 0; this.g.on('walljump');
    } else if (this.coyote > 0) {
      this.vy = K.jump + (this.ground?.mover ? Math.max(0, this.ground.vy) : 0); if (this.ground?.mover) { this.vx += this.ground.vx; this.vz += this.ground.vz; }
      if (this.dashT > 0) { this.dashT = 0; const s = 18.5; this.vx = this.dashX * s; this.vz = this.dashZ * s; }
      this.coyote = 0; this.buffer = 0; this.grounded = false; this.sliding = false; this.g.on('jump');
    } else if (this.jumps > 0) {
      this.jumps--; this.vy = K.jump2; const l = Math.hypot(mx, mz); if (l > .3) { const s = Math.max(this.speed, 9); const t = .55; this.vx = lerp(this.vx, mx / l * s, t); this.vz = lerp(this.vz, mz / l * s, t); } this.buffer = 0; this.g.on('jump2');
    }
  }
  refresh() { this.jumps = 1; this.dashes = Math.min(2, this.dashes + 1); this.lastWall = null; }

  /* ---------- wall running ---------- */
  stepWall(dt, i, mx, mz) {
    if (this.wall) {
      this.wallT += dt; const side = this.touch(this.wall, .75); if (!side || this.grounded || i.y < .1 && this.wallT > .15 || this.wallT > K.wallTime || i.duck) { this.lastWall = this.wall; this.wallCool = .22; this.leaveWall(); return; }
      const [nx, nz] = this.wallN = side; let ax = -nz, az = nx; if (ax * this.vx + az * this.vz < 0) { ax = -ax; az = -az; } this.wallDir = [ax, az];
      const s = Math.max(K.wallSpeed, this.speed - dt * 2.5); this.vx = ax * s - nx * 2.4; this.vz = az * s - nz * 2.4;
      const t = this.wallT / K.wallTime; this.vy = damp(this.vy, lerp(1.6, -4.6, t * t), 9, dt); return;
    }
    if (this.grounded || this.wallCool > 0 || i.y < .1 || this.y < this.g.level.fall + 2) return;
    this.g.level.world.near(this.x, this.z, near);
    for (const b of near) {
      if (!b.blue || (b === this.lastWall && this.air < .7)) continue; const n = this.touch(b, .55); if (!n) continue;
      const into = -(this.vx * n[0] + this.vz * n[1]); const ax = -n[1], az = n[0]; const along = this.vx * ax + this.vz * az; if (Math.abs(along) < 4.5 || into < -3) continue;
      const s = Math.max(this.speed, K.wallSpeed) * Math.sign(along); this.wall = b; this.wallN = n; this.wallDir = [ax * Math.sign(along), az * Math.sign(along)]; this.wallT = 0; this.vx = ax * s; this.vz = az * s; this.vy = clamp(this.vy, -1, 5); this.jumps = 1; this.dashFill += .5; this.sliding = false; this.g.on('wall'); return;
    }
  }
  touch(b, reach) {
    if (this.y + 1.2 < b.y0 || this.y + .5 > b.y1) return null; const [lx, lz] = toLocal(b, this.x, this.z); const cx = clamp(lx, -b.hw, b.hw), cz = clamp(lz, -b.hd, b.hd); const dx = lx - cx, dz = lz - cz, d = Math.hypot(dx, dz);
    if (d > K.radius + reach || d < .001) return null; const n = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)]; if (Math.min(Math.abs(dx), Math.abs(dz)) > .3) return null; return toWorld(b, ...n);
  }
  leaveWall() { this.wall = null; }

  /* ---------- the line: pull to a ring, or straight through a kite ---------- */
  startPull(t) { this.pull = t; t.time = 0; this.leaveWall(); this.sliding = false; this.dashT = 0; this.grounded = false; }
  stepPull(dt, i) {
    const p = this.pull; p.time += dt; const [tx, ty, tz] = p.at(); const dx = tx - this.x, dy = ty - (this.y + 1), dz = tz - this.z, d = Math.hypot(dx, dy, dz) || 1; const ux = dx / d, uy = dy / d, uz = dz / d;
    this.safe = Math.max(this.safe, .12);
    if (p.foe) {
      const s = 46; this.vx = ux * s; this.vy = uy * s; this.vz = uz * s;
      if (d < 1.9 || p.time > .7) { this.pull = null; const l = Math.hypot(ux, uz) || 1; const out = 15.5; this.vx = ux / l * out; this.vz = uz / l * out; this.vy = 8.6; this.refresh(); p.arrive(); }
      return;
    }
    const s = Math.min(33, 15 + p.time * 62); this.vx = damp(this.vx, ux * s, 9, dt); this.vy = damp(this.vy, uy * s + 2.5, 9, dt); this.vz = damp(this.vz, uz * s, 9, dt);
    if (d < 2.7 || p.time > 1.7) this.endPull(d < 2.7);
  }
  endPull(boost) { if (!this.pull) return; const foe = this.pull.foe; this.pull = null; if (!foe) { const s = this.speed; if (s > 24) { this.vx *= 24 / s; this.vz *= 24 / s; } this.vy = boost ? Math.max(10.5, Math.min(this.vy, 13)) : Math.min(this.vy, 12); this.refresh(); this.g.on('release'); } }

  /* ---------- collision ---------- */
  blocked(h) { this.g.level.world.near(this.x, this.z, near); for (const b of near) { if (b.y0 >= this.y + h || b.y0 < this.y + .6 || b.y1 < this.y) continue; const [lx, lz] = toLocal(b, this.x, this.z); if (Math.abs(lx) < b.hw + .3 && Math.abs(lz) < b.hd + .3) return true; } return false; }
  move(dt) {
    const w = this.g.level.world, r = K.radius; const was = this.grounded, vy0 = this.vy; this.x += this.vx * dt; this.z += this.vz * dt; w.near(this.x, this.z, near); let climb = null;
    const step = was ? K.step : .3;
    for (let pass = 0; pass < 2; pass++) for (const b of near) {
      if (this.y >= b.y1 - (b.rise ? 0 : .001) || this.y + this.h <= b.y0) continue; const [lx, lz] = toLocal(b, this.x, this.z); const cx = clamp(lx, -b.hw, b.hw), cz = clamp(lz, -b.hd, b.hd); let dx = lx - cx, dz = lz - cz; let d = Math.hypot(dx, dz); if (d >= r) continue;
      const top = World.top(b, cx, cz); if (this.y >= top - step) continue; if (b.hurt) this.g.hurt(1, b); if (b.pass) continue; /* hits you, but never shoves you off */
      let pen; if (d > 1e-5) { dx /= d; dz /= d; pen = r - d; } else { const ox = b.hw - Math.abs(lx), oz = b.hd - Math.abs(lz); if (ox < oz) { dx = Math.sign(lx) || 1; dz = 0; pen = ox + r; } else { dx = 0; dz = Math.sign(lz) || 1; pen = oz + r; } }
      const [nx, nz] = toWorld(b, dx, dz); this.x += nx * pen; this.z += nz * pen; const into = (this.vx - b.vx) * nx + (this.vz - b.vz) * nz;
      if (into < 0) { if (!b.rise && top - this.y < 1.75 && top - this.y > .1 && !this.wall && !b.blue) { const push = -(this.wish[0] * nx + this.wish[1] * nz); if (into < -2.5) climb = [top, this.vx, this.vz]; else if (push > .5 && !was) climb = [top, -nx * 6, -nz * 6]; } this.vx -= into * nx; this.vz -= into * nz; if (into < -9 && this.dashT > 0) { this.dashT = 0; } }
    }
    if (climb && !this.pull && (this.vy < 6 || was)) { /* pop over ledges instead of sticking to them */
      const up = Math.sqrt(2 * K.gravity * (climb[0] - this.y + .45)); if (this.vy < up) { this.vy = up; this.grounded = false; this.coyote = 0; if (!this.mantle) this.g.on('mantle'); this.mantle = .25; } this.vx = climb[1] * .8; this.vz = climb[2] * .8; }
    this.mantle = Math.max(0, (this.mantle || 0) - dt);
    this.y += this.vy * dt; let best = -1e9, on = null;
    for (const b of near) {
      if (b.pass) continue; const [lx, lz] = toLocal(b, this.x, this.z); const cx = clamp(lx, -b.hw, b.hw), cz = clamp(lz, -b.hd, b.hd); if (Math.hypot(lx - cx, lz - cz) > r * .72) continue; const top = World.top(b, cx, cz);
      if (this.vy <= .01 && this.y <= top + (was ? .42 : .001) && this.y - this.vy * dt >= top - Math.max(step, .1 - this.vy * dt) && top > best) { best = top; on = b; }
      else if (this.vy > 0 && this.y + this.h > b.y0 && this.y + this.h - this.vy * dt <= b.y0 + .15) { this.y = b.y0 - this.h; this.vy = 0; }
    }
    if (on && !this.pull) {
      if (on.bounce) { this.y = best; this.vy = on.bounce; this.grounded = false; this.refresh(); this.dashT = 0; this.g.on('bounce', on); return; }
      if (on.hurt) this.g.hurt(1, on);
      this.y = best; if (!was) { this.vy = 0; this.land = clamp(-vy0 / 26); this.g.on('land', -vy0); if (this.wall) this.leaveWall(); } this.vy = 0; this.grounded = true; this.ground = on; this.jumps = 1; this.lastWall = null; this.wall = null;
    } else { if (was && this.ground?.mover) { this.vx += this.ground.vx; this.vz += this.ground.vz; } this.grounded = false; if (!on) this.ground = null; }
  }
}
