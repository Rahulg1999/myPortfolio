/* Comic effects: flat puffs, paper scraps, tracers and the glowing line. */
import * as T from 'three';
import { Geo, S } from './mesh.js';
import { inkMaterial } from './ink.js';
import { mat, matBoth, C } from './kit.js';
import { TAU, THREADS, save } from './core.js';
import { fest } from './fest.js';
import { SOFT } from './fests/shapes.js';

const PUFF = { cream: C.cream, gold: C.gold, red: C.red, rani: C.rani, teal: C.teal, smoke: 0xcbb8c4, green: C.green, violet: C.violet, ochre: C.ochre, white: C.white, blue: 0x3f8fe0 };
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), W = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
class Pool {
  constructor(scene, geo, material, n) { this.m = new T.InstancedMesh(geo, material, n); this.m.frustumCulled = false; this.m.count = 0; this.list = []; this.n = n; scene.add(this.m); }
  add(p) { if (this.list.length >= this.n) this.list.shift(); this.list.push(p); }
  step(dt, fn) { let k = 0; for (const p of this.list) { p.t += dt; if (p.t < p.life) this.list[k++] = p; } this.list.length = k; this.m.count = k; for (let i = 0; i < k; i++) { fn(this.list[i], dt); this.m.setMatrixAt(i, M); } if (k) this.m.instanceMatrix.needsUpdate = true; }
}
export class Fx {
  constructor(scene) {
    this.scene = scene; this.puffs = {}; this.scraps = [];
    for (const k in PUFF) { const g = new Geo(); g.ball(0, 0, 0, 1, PUFF[k], { seg: 9, rows: 6, keep: true }); this.puffs[k] = new Pool(scene, g.mesh(mat).geometry, mat, 70); }
    this.sparks = []; this.dress();
    const t = new Geo(); t.box(0, -.5, 0, 1, 1, 1, 0xfff0b0, { style: S.glow }); this.tracers = new Pool(scene, t.mesh(mat).geometry, mat, 40);
    const r = new Geo(); r.lathe(0, 0, 0, [[.9, 0], [1, .02]], 28, C.white, { style: S.glow }); this.rings = new Pool(scene, r.mesh(matBoth).geometry, matBoth, 16);
    const l = new Geo(); l.box(0, -.5, 0, 1, 1, 1, 0xffffff, { style: S.glow }); this.lineMat = inkMaterial(); this.lineMesh = l.mesh(this.lineMat); this.lineMesh.visible = false; this.lineMesh.frustumCulled = false; scene.add(this.lineMesh); this.thread();
    this.lasers = [];
  }
  /* scraps and fireworks take the festival's colours */
  dress() {
    const into = (list, i, g, m, n) => { const q = g.mesh(m).geometry; if (list[i]) { list[i].m.geometry.dispose(); list[i].m.geometry = q; } else list.push(new Pool(this.scene, q, m, n)); };
    const five = l => [0, 1, 2, 3, 4].map(i => l[i % l.length]); five(fest.scrap).forEach((c, i) => { const g = new Geo(); if (fest.bit) fest.bit(g, c); else g.quad([-.5, -.35, 0], [.5, -.35, 0], [.5, .35, 0], [-.5, .35, 0], c, { both: true, keep: true }); into(this.scraps, i, g, matBoth, 70); });
    five(fest.sparks || [C.gold, C.rani, C.white]).slice(0, 3).forEach((c, i) => { const g = new Geo(); g.ball(0, 0, 0, 1, c, { seg: 5, rows: 3, style: S.glow, id: SOFT }); into(this.sparks, i, g, mat, 150); this.sparks[i].m.layers.set(1); });
  }
  /* a rocket bursting far away: a ball of one colour with a heart of another */
  burst(x, y, z, i = 0, big = 15) { for (const [q, n, s] of [[i % 3, 60, big], [(i + 1) % 3, 24, big * .5]]) for (let k = 0; k < n; k++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, w = Math.sqrt(1 - u * u) * s; this.sparks[q].add({ x, y, z, vx: Math.cos(a) * w * 4, vy: u * s * 4, vz: Math.sin(a) * w * 4, r: .95, t: 0, life: 1.1 + Math.random() * .7, fall: 9 }); } }
  thread() { const c = THREADS[save.thread]?.col ?? THREADS[0].col; this.lineMat.uniforms.uTint.value.set((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); }
  clear() { for (const k in this.puffs) this.puffs[k].list.length = 0; for (const s of [...this.scraps, ...this.sparks]) s.list.length = 0; this.tracers.list.length = this.rings.list.length = 0; this.lineMesh.visible = false; }
  puff(x, y, z, k = 'cream', n = 6, size = .5, spread = 3, life = .45) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u) * spread * (.4 + Math.random()); this.puffs[k].add({ x, y, z, vx: Math.cos(a) * s, vy: u * spread * .7 + spread * .25, vz: Math.sin(a) * s, r: size * (.6 + Math.random() * .8), t: 0, life: life * (.7 + Math.random() * .6) }); } }
  scrap(x, y, z, n = 14, sp = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp * (.3 + Math.random() * .8); this.scraps[i % 5].add({ x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * sp * .8, vz: Math.sin(a) * s, a: Math.random() * 9, w: 6 + Math.random() * 14, r: .14 + Math.random() * .24, t: 0, life: 1 + Math.random() * .9 }); } }
  ring(x, y, z, size = 3, life = .35) { this.rings.add({ x, y, z, size, t: 0, life }); }
  tracer(a, b, w = .05) { this.tracers.add({ a, b, w, t: 0, life: .07 }); }
  boom(x, y, z, r = 5) { this.puff(x, y, z, 'gold', 12, r * .24, r * 2.1, .4); this.puff(x, y, z, 'red', 9, r * .2, r * 1.6, .5); this.puff(x, y + .5, z, 'cream', 12, r * .26, r * 1.2, .75); this.ring(x, y, z, r * 1.25, .3); this.scrap(x, y, z, 24, r * 2); }
  firework(x, y, z) { for (const [k, s] of [['gold', 16], ['rani', 11]]) for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u) * s; this.puffs[k].add({ x, y, z, vx: Math.cos(a) * q, vy: u * s, vz: Math.sin(a) * q, r: .55, t: 0, life: 1 + Math.random() * .7, fall: 7 }); } }
  line(from, to) { const m = this.lineMesh; if (!from) { m.visible = false; return; } m.visible = true; V.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const l = V.length(); m.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2); m.quaternion.setFromUnitVectors(Z, V.normalize()); m.scale.set(.05, .05, l); }
  step(dt) {
    const puffs = (p, d) => { p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d; const k = Math.exp(-4.5 * d); p.vx *= k; p.vy = p.vy * k + (p.fall ? -p.fall * d : 1.2 * d); p.vz *= k; const q = p.t / p.life, s = p.r * (q < .25 ? .5 + q * 2 : Math.sqrt(1 - (q - .25) / .75)); M.makeScale(s, s, s).setPosition(p.x, p.y, p.z); };
    for (const k in this.puffs) this.puffs[k].step(dt, puffs); for (const s of this.sparks) s.step(dt, puffs);
    for (const s of this.scraps) s.step(dt, (p, d) => { p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d; const k = Math.exp(-2.2 * d); p.vx *= k; p.vz *= k; p.vy = Math.max(-3.4, p.vy - 13 * d); p.a += p.w * d; E.set(p.a, p.a * .7, p.a * .3); const r = p.r * Math.min(1, (p.life - p.t) * 4); M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), W.setScalar(r * 2)); });
    this.tracers.step(dt, p => { V.set(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]); const l = V.length() || .01; Q.setFromUnitVectors(Z, V.multiplyScalar(1 / l)); const s = 1 - p.t / p.life; M.compose(V.set((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2), Q, W.set(p.w * s, p.w * s, l)); });
    this.rings.step(dt, p => { const q = p.t / p.life, s = p.size * (1 - (1 - q) * (1 - q)); M.makeScale(s, 6 * (1 - q), s).setPosition(p.x, p.y, p.z); });
  }
}
