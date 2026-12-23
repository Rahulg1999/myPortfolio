/* The Jaipur building kit. Each piece writes its shape and its collision together. */
import * as T from 'three';
import { Geo, S } from './mesh.js';
import { World } from './world.js';
import { inkMaterial } from './ink.js';
import { rng, TAU, lerp } from './core.js';
import { signUv } from './signs.js';

export const C = { ink: 0x25122e, cream: 0xfff1d6, white: 0xfffaf0, pink: 0xe8907c, rose: 0xd9705f, terra: 0xc9573c, sand: 0xf0c48a, ochre: 0xe5a33d, gold: 0xffb31a, red: 0xe2392a, rani: 0xe0407a, blue: 0x2c4aa0, indigo: 0x27357f, teal: 0x178f96, green: 0x3f9a5a, leaf: 0x4f8f3c, wood: 0xa9693d, dark: 0x4a3148, steel: 0x9aa3b8, brass: 0xe0a33a, violet: 0x7a4a9c };
const CLOTHS = [C.gold, C.rani, C.teal, C.red, C.green, C.white, C.blue, C.ochre];
export const mat = inkMaterial(), matBoth = inkMaterial({ double: true });
const KITES = [C.gold, C.rani, C.teal, C.white, C.green, C.ochre, C.blue];

export function kiteShape(g, s, a, b, tail = true, style = 0) {
  const o = { both: true, keep: true, style };
  g.tri([0, -s, 0], [s * .82, .1 * s, 0], [0, .1 * s, .06 * s], a, o).tri([-s * .82, .1 * s, 0], [0, -s, 0], [0, .1 * s, .06 * s], b, o).tri([s * .82, .1 * s, 0], [0, s * .85, 0], [0, .1 * s, .06 * s], b, o).tri([0, s * .85, 0], [-s * .82, .1 * s, 0], [0, .1 * s, .06 * s], a, o);
  if (tail) g.tri([-.22 * s, -1.35 * s, 0], [.22 * s, -1.35 * s, 0], [0, -s, 0], a, o);
}

export class Level {
  constructor(def, seed = 7) {
    this.def = def; this.r = rng(seed); this.g = new Geo(56); this.world = new World(); this.group = new T.Group(); this.fall = def.fall ?? -14; this.ground = def.ground ?? -26; this.walls = def.colors || [C.pink, C.rose, C.terra, C.sand];
    this.foes = []; this.hooks = []; this.relays = []; this.diyas = []; this.items = []; this.tick = []; this.route = []; this.taken = []; this.tips = []; this.start = { x: 0, y: 0, z: 0, yaw: 0 }; this.end = null; this.time = 0;
  }
  solid(x, y0, z, w, h, d, yaw, o) { return this.world.add(x, y0, z, w, h, d, yaw, o); }
  claim(x, z, w, d) { this.taken.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); }
  free(x, z, w, d, m = 3) { return !this.taken.some(t => x + w / 2 + m > t[0] && x - w / 2 - m < t[2] && z + d / 2 + m > t[1] && z - d / 2 - m < t[3]); }

  /* ---------- things you run on ---------- */
  /* A building whose roof is the floor. y is the roof height. */
  roof(x, z, w, d, y, o = {}) {
    const c = o.c ?? this.r.pick(this.walls), base = o.base ?? this.ground;
    this.g.box(x, base, z, w, y - base, d, c, { style: S.facade, topStyle: S.roof, top: o.top ?? C.sand, noBottom: true });
    this.g.box(x, y - .62, z, w + .5, .3, d + .5, c); this.solid(x, base, z, w, y - base, d); this.claim(x, z, w, d);
    if (o.rail) for (const s of o.rail) this.rail(x, z, w, d, y, s);
    return this;
  }
  rail(x, z, w, d, y, side) {
    const ns = side === 'n' || side === 's'; const len = ns ? w : d; const px = side === 'e' ? x + w / 2 - .2 : side === 'w' ? x - w / 2 + .2 : x, pz = side === 'n' ? z - d / 2 + .2 : side === 's' ? z + d / 2 - .2 : z;
    this.g.box(px, y, pz, ns ? len : .28, .72, ns ? .28 : len, C.cream); this.solid(px, y, pz, ns ? len : .28, .72, ns ? .28 : len);
    const n = Math.max(2, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const t = (i / n - .5) * (len - .3); this.g.lathe(ns ? px + t : px, y + .72, ns ? pz : pz + t, [[.24, 0], [.26, .12], [.14, .3], [0, .46]], 8, C.cream); }
  }
  slab(x, y, z, w, h, d, o = {}) { this.g.box(x, y - h, z, w, h, d, o.c ?? C.sand, { yaw: o.yaw || 0, style: o.style ?? S.plain, topStyle: o.topStyle ?? S.roof, top: o.top }); this.solid(x, y - h, z, w, h, d, o.yaw || 0, o.flags); if (h > 2) this.claim(x, z, w, d); return this; }
  plank(x, y, z, w, d, yaw = 0) { this.g.box(x, y - .18, z, w, .18, d, C.wood, { yaw, style: S.plank }); this.solid(x, y - .18, z, w, .18, d, yaw); return this; }
  /* wall to run along: always indigo block print */
  blue(x, y, z, w, h, d, yaw = 0) { this.g.box(x, y, z, w, h, d, C.blue, { yaw, style: S.blue, topStyle: S.plain, top: C.cream, keep: true }); this.solid(x, y, z, w, h, d, yaw, { blue: true }); this.claim(x, z, Math.max(w, d) * Math.abs(Math.sin(yaw)) + w * Math.abs(Math.cos(yaw)), Math.max(w, d) * Math.abs(Math.sin(yaw)) + d * Math.abs(Math.cos(yaw))); return this; }
  /* high end faces -z before turning */
  ramp(x, y, z, w, rise, d, yaw = 0, o = {}) {
    const g = this.g.at(x, 0, z, yaw), a = -w / 2, b = w / 2, f = d / 2, n = -d / 2, c = o.c ?? C.ochre; const lo = y - rise, bot = lo - (o.deep ?? .4);
    if (o.steps) { const k = o.steps; for (let i = 0; i < k; i++) { const zz = f - (i + .5) * d / k, yy = lo + rise * (i + 1) / k; g.box(0, bot, zz, w, yy - bot, d / k, c, { style: o.style ?? S.plain, top: o.top ?? C.sand, noBottom: true }); } }
    else { g.quad([a, lo, f], [b, lo, f], [b, y, n], [a, y, n], c, { style: S.hazard, keep: true }); g.quad([b, bot, f], [b, bot, n], [b, y, n], [b, lo, f], C.sand).quad([a, bot, n], [a, bot, f], [a, lo, f], [a, y, n], C.sand).quad([b, bot, n], [a, bot, n], [a, y, n], [b, y, n], C.sand); }
    g.pop(); this.solid(x, bot, z, w, y - bot, d, yaw, { rise, steps: o.steps || 0 }); return this;
  }
  awning(x, y, z, w, d, yaw = 0, c = this.r.pick(CLOTHS), power = 17.5) {
    const g = this.g.at(x, y, z, yaw), n = Math.max(3, Math.round(w)), s = w / n;
    for (let i = 0; i < n; i++) { const a = -w / 2 + i * s; const cc = i % 2 ? C.white : c; g.quad([a, -.5, d / 2], [a + s, -.5, d / 2], [a + s, 0, -d / 2], [a, 0, -d / 2], cc, { both: true, keep: true }).tri([a, -.5, d / 2], [a + s / 2, -.95, d / 2], [a + s, -.5, d / 2], cc, { both: true, keep: true }); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rod([sx * w / 2, sz < 0 ? 0 : -.5, sz * d / 2], [sx * w / 2, -3.4, sz * d / 2], .07, C.wood);
    g.pop(); this.solid(x, y - .55, z, w, .45, d, yaw, { bounce: power }); return this;
  }

  /* ---------- landmarks and dressing ---------- */
  dome(x, y, z, r, c = C.cream) { this.g.lathe(x, y, z, [[r * 1.08, 0], [r * 1.1, r * .12], [r * .98, r * .2], [r * 1.02, r * .55], [r * .8, r * .95], [r * .4, r * 1.22], [r * .1, r * 1.34], [r * .13, r * 1.42], [r * .05, r * 1.52], [0, r * 1.85]], 16, c, { flute: .05, lobes: 16 }); return this; }
  chhatri(x, y, z, s = 1, c = C.cream) {
    const g = this.g.at(x, y, z, 0, s); g.box(0, 0, 0, 3.4, .35, 3.4, c); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(a * 1.25, .35, b * 1.25, .17, .13, 2.3, 8, C.white); g.box(0, 2.65, 0, 3.7, .22, 3.7, c); g.pop(); this.dome(x, y + 2.87 * s, z, 1.45 * s, c);
    this.solid(x, y, z, 3.4 * s, .35 * s, 3.4 * s); for (const a of [-1, 1]) for (const b of [-1, 1]) this.solid(x + a * 1.25 * s, y, z + b * 1.25 * s, .3 * s, 2.7 * s, .3 * s); this.solid(x, y + 2.65 * s, z, 3.7 * s, 1.7 * s, 3.7 * s); return this;
  }
  tank(x, y, z, c = C.dark) { this.g.box(x, y, z, 1.9, .5, 1.9, C.sand).cyl(x, y + .5, z, .95, .95, 1.5, 12, c).cyl(x, y + 2, z, .8, .35, .3, 12, c); this.solid(x, y, z, 1.9, 2.2, 1.9); return this; }
  pots(x, y, z, n = 3) { for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * .8, s = this.r.range(.8, 1.2); this.g.cyl(a, y, z, .2 * s, .3 * s, .42 * s, 8, C.terra); this.g.ball(a, y + .75 * s, z, .42 * s, this.r() < .6 ? C.leaf : C.green, { seg: 7, rows: 4 }); if (this.r() < .5) this.g.ball(a, y + 1.1 * s, z, .16, this.r.pick([C.rani, C.gold]), { seg: 5, rows: 3 }); } return this; }
  crates(x, y, z, o = {}) { const s = o.s || 1.3; this.g.box(x, y, z, s, s, s, C.wood, { style: S.plank, yaw: o.yaw || 0 }); this.solid(x, y, z, s, s, s, o.yaw || 0); if (o.two) { this.g.box(x + .1, y + s, z - .1, s * .8, s * .8, s * .8, C.ochre, { style: S.plank, yaw: .4 }); this.solid(x + .1, y + s, z - .1, s * .8, s * .8, s * .8, .4); } return this; }
  antenna(x, y, z, h = 5) { this.g.rod([x, y, z], [x, y + h, z], .06, C.dark); for (let i = 0; i < 4; i++) { const w = .9 - i * .15; this.g.rod([x - w, y + h - .3 - i * .45, z], [x + w, y + h - .3 - i * .45, z], .035, C.dark); } return this; }
  /* string of cloth between two points */
  laundry(a, b, n = 5) {
    this.line(a, b, .6); const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d), ux = d[0] / l, uz = d[1] / l;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, w = l / n * .72, h = this.r.range(1.3, 2.3), s = Math.sin(t * Math.PI) * .6; const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - s, z = lerp(a[2], b[2], t); const p = (k, q) => [x + ux * w * k, y - q, z + uz * w * k]; this.g.quad(p(-.5, h), p(.5, h), p(.5, 0), p(-.5, 0), this.r.pick(CLOTHS), { style: S.cloth, both: true, sway: .7, hang: true }); }
    return this;
  }
  line(a, b, sag = .8, r = .03) { let p = a; for (let i = 1; i <= 7; i++) { const t = i / 7, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]; this.g.rod(p, q, r, C.ink, { seg: 3 }); p = q; } return this; }
  bunting(a, b, sag = 1.6) {
    this.line(a, b, sag, .025); const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(l / .95), ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, z = lerp(a[2], b[2], t); this.g.tri([x - ux * .33, y, z - uz * .33], [x, y - .75, z], [x + ux * .33, y, z + uz * .33], CLOTHS[i % 6], { both: true, sway: .2 }); } return this;
  }
  sign(x, y, z, i, w = 6, yaw = 0) { const h = w / 4, uv = signUv(i); const g = this.g.at(x, y, z, yaw); g.box(0, 0, -.12, w + .3, h + .3, .2, C.ink); g.quad([-w / 2, .15, 0], [w / 2, .15, 0], [w / 2, h + .15, 0], [-w / 2, h + .15, 0], C.white, { style: S.sign, uv }); g.pop(); return this; }
  /* cusped gateway; opening w by h, facing z */
  gate(x, y, z, w, h, d = 2, yaw = 0, c = C.pink, trim = C.cream) {
    const g = this.g.at(x, y, z, yaw), t = 1.1, W = w / 2, n = 14, top = h + 1.6; const curve = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; const r = 1 - .08 * Math.abs(Math.sin(a * 5)); curve.push([-Math.cos(a) * W * r, h - W * .9 + Math.pow(Math.sin(a), .8) * W * .9 * r]); }
    for (const s of [-1, 1]) { g.box(s * (W + t / 2), 0, 0, t, top, d, c, { style: S.plain }); g.box(s * (W + t / 2), 0, 0, t + .24, .7, d + .24, trim); }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const [x0, y0] = curve[i], [x1, y1] = curve[i + 1], z0 = s * d / 2; const q = s > 0 ? [[x0, y0, z0], [x1, y1, z0], [x1, top, z0], [x0, top, z0]] : [[x1, y1, z0], [x0, y0, z0], [x0, top, z0], [x1, top, z0]]; g.quad(...q, c, { id: 40 + (s > 0 ? 1 : 2) }); }
    for (let i = 0; i < n; i++) { const [x0, y0] = curve[i], [x1, y1] = curve[i + 1]; g.quad([x0, y0, -d / 2], [x1, y1, -d / 2], [x1, y1, d / 2], [x0, y0, d / 2], trim, { id: 45 }); }
    g.box(0, top, 0, w + t * 2 + .5, .4, d + .5, trim); g.pop(); for (const s of [-1, 1]) this.dome(x + s * (W + .5) * Math.cos(yaw), y + top + .4, z - s * (W + .5) * Math.sin(yaw), .75, trim);
    const cs = Math.cos(yaw), sn = Math.sin(yaw); for (const s of [-1, 1]) { const o = s * (W + t / 2); this.solid(x + o * cs, y, z - o * sn, t, top, d, yaw); } this.solid(x, y + h, z, w + 2 * t, 2, d, yaw); return this;
  }
  stall(x, y, z, yaw = 0) { const c = this.r.pick(CLOTHS); const g = this.g.at(x, y, z, yaw); g.box(0, 0, 0, 2.6, 1, 1.3, C.wood, { style: S.plank }); for (let i = 0; i < 5; i++) g.cyl(-1 + i * .5, 1, 0, .23, .02, .5, 7, [C.gold, C.red, C.ochre, C.green, C.rani][i]); for (const a of [-1.2, 1.2]) g.rod([a, 0, -.6], [a, 2.7, -.6], .06, C.wood); g.quad([-1.6, 2.3, .9], [1.6, 2.3, .9], [1.6, 2.8, -.8], [-1.6, 2.8, -.8], c, { both: true, style: S.cloth }); g.pop(); this.solid(x, y, z, 2.6, 1.4, 1.3, yaw); return this; }
  rickshaw(x, y, z, yaw = 0) { const g = this.g.at(x, y, z, yaw); g.box(0, .45, .2, 1.5, .8, 2.1, C.green).box(0, .5, -1.1, 1, .7, .7, C.green); g.box(0, 2.05, .1, 1.6, .12, 2.5, C.gold); g.box(0, 1.25, 1.2, 1.5, .85, .1, C.gold); for (const a of [-.7, .7]) { g.rod([a, 1.2, -.85], [a, 2.05, -.75], .05, C.ink); for (const zz of [.75]) g.at(a, .35, zz, 0).lathe(0, 0, 0, [[.35, -.08], [.35, .08]], 10, C.ink).pop(); g.box(a * 1.05, 0, .75, .16, .7, .7, C.ink); } g.box(0, 0, -1.2, .14, .6, .6, C.ink); g.ball(0, 1.05, -1.48, .15, C.cream, { seg: 7, rows: 4 }); g.pop(); this.solid(x, y, z, 1.6, 2.15, 2.8, yaw, { bounce: 0 }); return this; }
  tree(x, y, z, s = 1) { this.g.cyl(x, y, z, .3 * s, .2 * s, 2.6 * s, 7, C.wood); const r = this.r; for (let i = 0; i < 4; i++) this.g.ball(x + r.range(-1, 1) * s, y + (2.8 + r.range(0, 1.6)) * s, z + r.range(-1, 1) * s, r.range(1, 1.5) * s, i % 2 ? C.leaf : C.green, { seg: 8, rows: 5 }); return this; }
  palm(x, y, z, h = 7) { this.solid(x + .1, y, z, .5, 3, .5); this.g.rod([x, y, z], [x + .5, y + h, z], .26, C.wood, { r1: .16, seg: 6 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a), X = x + .5, Y = y + h; const p = (l, d, q) => [X + c * l - s * q, Y + d, z + s * l + c * q]; this.g.quad(p(0, 0, -.2), p(1.6, .45, -.45), p(1.6, .45, .45), p(0, 0, .2), C.leaf, { both: true }).tri(p(1.6, .45, .45), p(1.6, .45, -.45), p(3.2, -.9, 0), C.leaf, { both: true }); } return this; }

  /* ---------- the city around the route ---------- */
  city(o = {}) {
    const r = this.r, xs = this.taken.map(t => t), minZ = Math.min(...xs.map(t => t[1])) - 60, maxZ = Math.max(...xs.map(t => t[3])) + 40, minX = Math.min(...xs.map(t => t[0])) - (o.wide ?? 75), maxX = Math.max(...xs.map(t => t[2])) + (o.wide ?? 75);
    const G = this.ground; if (!o.noGround) { this.g.quad([minX - 400, G, maxZ + 300], [maxX + 400, G, maxZ + 300], [maxX + 400, G, minZ - 400], [minX - 400, G, minZ - 400], o.groundCol ?? 0xd8a878, { style: S.plain }); }
    const step = o.step || 19;
    for (let z = maxZ; z > minZ; z -= step) for (let x = minX; x < maxX; x += step) {
      const w = r.range(9, 15.5), d = r.range(9, 15.5), px = x + r.range(-1.5, 1.5), pz = z + r.range(-1.5, 1.5); if (!this.free(px, pz, w, d, o.margin ?? 4.5) || r() < .06) continue;
      const lvl = o.level ? o.level(px, pz) : 0; const h = lvl + r.range(...(o.rise || [-9, 3])); if (h - G < 5) continue; const c = r.pick(this.walls);
      this.g.box(px, G, pz, w, h - G, d, c, { style: S.facade, topStyle: S.roof, top: C.sand, noBottom: true }); this.g.box(px, h - .62, pz, w + .5, .3, d + .5, c); this.solid(px, G, pz, w, h - G, d); this.dress(px, pz, w, d, h);
    }
    /* far skyline */
    for (let i = 0; i < (o.far ?? 70); i++) { const a = r() * TAU, R = r.range(190, 380), cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, x = cx + Math.cos(a) * (R + (maxX - minX) / 2), z = cz + Math.sin(a) * (R + (maxZ - minZ) / 2), h = r.range(10, 34), w = r.range(14, 34); this.g.box(x, G, z, w, h, w, r.pick(this.walls), { noBottom: true }); if (r() < .4) this.dome(x, G + h, z, w * .28); }
    return this;
  }
  dress(x, z, w, d, y) {
    const r = this.r, k = r(); const X = (a = .3) => x + r.range(-a, a) * w, Z = (a = .3) => z + r.range(-a, a) * d;
    if (k < .2) this.chhatri(x, y, z, r.range(.9, 1.4)); else if (k < .42) { this.tank(X(), y, Z(), r.pick([C.dark, C.blue, C.ochre])); this.antenna(X(), y, Z(), r.range(3, 6)); } else if (k < .62) { const zz = Z(); this.g.rod([x - w * .4, y, zz], [x - w * .4, y + 2.6, zz], .07, C.wood).rod([x + w * .4, y, zz], [x + w * .4, y + 2.6, zz], .07, C.wood); this.laundry([x - w * .4, y + 2.6, zz], [x + w * .4, y + 2.6, zz], 5); } else if (k < .78) { const h = r.range(2.4, 4); this.g.box(x + w * .2, y, z, w * .4, h, d * .5, r.pick(this.walls), { style: S.facade, topStyle: S.roof, top: C.sand }); this.solid(x + w * .2, y, z, w * .4, h, d * .5); this.dome(x + w * .2, y + h, z, w * .13); } else if (k < .9) this.pots(X(), y, Z(), r.int(3, 5));
    if (r() < .35) { this.g.box(x, y, z + d / 2 - .15, w, .65, .3, C.cream); }
  }
  /* crowd of festival kites, high and far */
  sky(n = 46, o = {}) {
    const air = this.mood?.sky[1] ?? 0xb9dfe0, far = c => [16, 8, 0].reduce((n, q) => n | Math.round(((c >> q & 255) + (air >> q & 255)) / 2) << q, 0); /* festival kites fade into the sky, jammers do not */
    const g1 = KITES.slice(0, 5).map((c, i) => { const g = new Geo(); kiteShape(g, 1, far(c), far(KITES[(i + 2) % 7]), true, S.glow); return g.mesh(matBoth).geometry; }); const r = this.r; const sets = g1.map(q => { const m = new T.InstancedMesh(q, matBoth, Math.ceil(n / 5)); m.frustumCulled = false; m.userData.list = []; for (let i = 0; i < m.count; i++) { const a = r() * TAU, R = r.range(24, 130), c = this.route.length ? r.pick(this.route) : [0, 0, 0]; m.userData.list.push([c[0] + Math.cos(a) * R, r.range(17, 62) + (o.y || c[1] || 0), c[2] + Math.sin(a) * R, r.range(1.7, 3.8), r() * 9, r.range(.4, 1)]); } this.group.add(m); return m; });
    const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
    this.tick.push((dt, t) => { for (const m of sets) { m.userData.list.forEach((k, i) => { const a = t * k[5] + k[4]; p.set(k[0] + Math.sin(a) * 5, k[1] + Math.sin(a * 1.7) * 2.4, k[2] + Math.cos(a * .8) * 4); e.set(-.35 + Math.sin(a * 1.3) * .2, k[4] + Math.sin(a * .5) * .7, Math.sin(a * 1.9) * .5); m.setMatrixAt(i, M.compose(p, q.setFromEuler(e), s.setScalar(k[3]))); }); m.instanceMatrix.needsUpdate = true; } });
    return this;
  }

  /* ---------- moving parts ---------- */
  mover(w, h, d, path, o = {}) {
    const g = new Geo(); (o.draw || (q => q.box(0, -h, 0, w, h, d, o.c ?? C.ochre, { style: o.style ?? S.plank, topStyle: S.roof, top: C.sand })))(g, w, h, d);
    const m = g.build(matBoth); this.group.add(m); const p = path(0); const b = this.world.add(p[0], p[1] - h, p[2], w, h, d, o.yaw || 0, { mover: true, ...o.flags }); m.rotation.y = o.yaw || 0;
    const upd = (dt, t) => { const q = path(t); const k = dt > 0 ? 1 / dt : 0; const jump = Math.abs(q[2] - b.z) + Math.abs(q[0] - b.x) > 8; b.vx = jump ? 0 : (q[0] - b.x) * k; b.vz = jump ? 0 : (q[2] - b.z) * k; b.vy = jump ? 0 : (q[1] - b.y1) * k; b.x = q[0]; b.z = q[2]; b.y1 = q[1]; b.y0 = q[1] - h; m.position.set(q[0], q[1], q[2]); }; b.mesh = m;
    upd(0, 0); (this.motion ||= []).push(upd); return b;
  }

  /* ---------- objectives ---------- */
  hook(x, y, z) { this.hooks.push({ x, y, z }); return this; }
  /* a ring held up by a crane-like bamboo pole */
  pole(x, y, z, side = 1, base = y - 9) { this.g.rod([x + side * 2.6, base, z], [x + side * 2.6, y + 1.6, z], .14, C.wood).rod([x + side * 2.6, y + 1.2, z], [x, y + 1.2, z], .09, C.wood).rod([x, y + 1.2, z], [x, y + .7, z], .04, C.ink); return this.hook(x, y, z); }
  foe(kind, x, y, z, o = {}) { this.foes.push({ kind, x, y, z, ...o }); return this; }
  diya(x, y, z) { this.diyas.push({ x, y, z }); return this; }
  item(kind, x, y, z) { this.items.push({ kind, x, y, z }); return this; }
  tip(x, y, z, r, text) { this.tips.push({ x, y, z, r, text }); return this; }
  /* `o.at` is where you come back to when the arch itself is a bad place to stand */
  relay(x, y, z, yaw = 0, r = 75, o = {}) { this.relays.push({ x, y, z, yaw, r, ...o }); this.g.box(x, y, z, 7.4, .12, 1.6, C.gold, { yaw, keep: true }); if (!o.high) for (const k of [-1, 1]) this.solid(x + Math.cos(yaw) * k * 3.8, y, z - Math.sin(yaw) * k * 3.8, .55, 4.8, .55, yaw); return this; }
  finish(x, y, z, yaw = 0) { this.end = { x, y, z, yaw }; return this; }
  go(...pts) { this.route.push(...pts); return this; }
  done() { this.group.add(this.g.build(mat)); this.g = null; return this; }
}
