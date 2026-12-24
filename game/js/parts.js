/* Colours and small shapes shared by the city, the enemies and every festival. */
import { S } from './mesh.js';
import { TAU } from './core.js';

export const C = { ink: 0x25122e, cream: 0xfff1d6, white: 0xfffaf0, pink: 0xe8907c, rose: 0xd9705f, terra: 0xc9573c, sand: 0xf0c48a, ochre: 0xe5a33d, gold: 0xffb31a, red: 0xe2392a, rani: 0xe0407a, blue: 0x2c4aa0, indigo: 0x27357f, teal: 0x178f96, green: 0x3f9a5a, leaf: 0x4f8f3c, wood: 0xa9693d, dark: 0x4a3148, steel: 0x9aa3b8, brass: 0xe0a33a, violet: 0x7a4a9c };
export const CLOTHS = [C.gold, C.rani, C.teal, C.red, C.green, C.white, C.blue, C.ochre];
export const KITES = [C.gold, C.rani, C.teal, C.white, C.green, C.ochre, C.blue];
/* enemy colours: HOT and PLUM are drawn unshaded, so an enemy reads the same in sun and in shadow */
export const INK = 0x25122e, HOT = 0xff3b2a, PLUM = 0x4a1230, K = { keep: true }, FLAT = { keep: true, both: true, style: S.glow };
/* half way between two colours, or t of the way */
export const mix = (a, b, t = .5) => [16, 8, 0].reduce((n, q) => n | Math.round((a >> q & 255) * (1 - t) + (b >> q & 255) * t) << q, 0);

export function kiteShape(g, s, a, b, tail = true, style = 0) {
  const o = { both: true, keep: true, style };
  g.tri([0, -s, 0], [s * .82, .1 * s, 0], [0, .1 * s, .06 * s], a, o).tri([-s * .82, .1 * s, 0], [0, -s, 0], [0, .1 * s, .06 * s], b, o).tri([s * .82, .1 * s, 0], [0, s * .85, 0], [0, .1 * s, .06 * s], b, o).tri([0, s * .85, 0], [-s * .82, .1 * s, 0], [0, .1 * s, .06 * s], a, o);
  if (tail) g.tri([-.22 * s, -1.35 * s, 0], [.22 * s, -1.35 * s, 0], [0, -s, 0], a, o);
}
/* the angry eye, the watchman's moustache and his turban */
export const eye = (g, x, y, z, r) => { const f = (rr, zz, c) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; g.tri([x, y, zz], [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz], [x + Math.cos(b) * rr, y + Math.sin(b) * rr, zz], c, { id: 60, keep: true, both: true, style: S.glow }); } }; f(r, z, C.white); f(r * .62, z + .02, C.gold); f(r * .34, z + .04, INK); };
export const moustache = (g, y, z, s) => { for (const k of [-1, 1]) { g.rod([0, y, z], [k * .3 * s, y - .06 * s, z + .02], .09 * s, INK, { r1: .08 * s, seg: 6, keep: true }).rod([k * .3 * s, y - .06 * s, z + .02], [k * .52 * s, y + .14 * s, z], .08 * s, INK, { r1: .02 * s, seg: 6, keep: true }); } };
export const turban = (g, y, r, c) => { g.lathe(0, y, 0, [[r * .9, 0], [r * 1.2, r * .22], [r * 1.12, r * .5], [r * .8, r * .72], [r * .3, r * .84], [0, r * .86]], 12, c, { keep: true, flute: .06, lobes: 10 }); g.ball(0, y + r * .45, r * 1.12, r * .17, C.gold, { seg: 7, rows: 4, keep: true }); g.tri([-.1, y + r * .5, r * 1.1], [.1, y + r * .5, r * 1.1], [0, y + r * 1.35, r * .9], C.white, { both: true, keep: true }); };
