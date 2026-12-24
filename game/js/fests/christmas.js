/* Christmas: baubles, gift boxes and paper stars, with the little snow Jaipur gets in this game. */
import { S } from '../mesh.js';
import { C, K, INK, HOT, mix, eye } from '../parts.js';
import { TAU } from '../core.js';
import { G, SOFT, flat, flip, disc, rim, brow, star } from './shapes.js';

const CRIMSON = 0xc9102c, WINE = 0x7a0b24, PINE = 0x1c9a48, MOSS = 0x0d6233, SKY = 0x2f6fe0;
/* a ball with its light and shadow painted on, so it looks round in any light */
const orb = (g, x, y, r, [hi, mid, low], id, deep = .58, n = 14) => { const L = [-.52, .62, .59], U = [.77, .64, 0], V = [L[1] * U[2] - L[2] * U[1], L[2] * U[0] - L[0] * U[2], L[0] * U[1] - L[1] * U[0]], A = [0, .3, .9, 1.5, 1.85, 2.5, Math.PI], at = (a, b) => { const q = [0, 1, 2].map(k => L[k] * Math.cos(a) + (U[k] * Math.cos(b) + V[k] * Math.sin(b)) * Math.sin(a)); return [x + q[0] * r, y + q[1] * r, q[2] * r * deep]; }; for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const b = i / n * TAU, c = (i + 1) / n * TAU; g.quad(at(A[j], b), at(A[j + 1], b), at(A[j + 1], c), at(A[j], c), j ? j < 4 ? mid : low : hi, { ...G, id }); } };
const LOOP = [[.06, .02], [.5, -.16], [.98, -.06], [1.08, .3], [.9, .6], [.46, .46], [.06, .2]], HOLE = [[.4, .1], [.86, .12], [.82, .36], [.56, .3]], END = [[.1, .06], [.86, -.42], [.88, -.2], [1.12, -.1], [.34, .12]];
const move = (p, y, s) => p.map(([a, b]) => [a * s, y + b * s]);
const bow = (g, y, s, z, a, b, ends) => { for (const f of [p => p, flip]) { if (ends) flat(g, f(move(END, y, s)), z - .06, a, 204); flat(g, f(move(LOOP, y, s)), z, a, 205); flat(g, f(move(HOLE, y, s)), z + .03, b, 205); } flat(g, move([[-.17, -.06], [.17, -.06], [.17, .28], [-.17, .28]], y, s), z + .05, a, 207); };
const bowRim = (y, s, ends) => [LOOP, ...ends ? [END] : []].flatMap(p => [move(p, y, s), flip(move(p, y, s))]);
/* folded paper star: every point has a light and a dark side */
export const folded = (g, x, y, z, R, d, a, b, o) => { const p = star(x, y, R); for (const s of [1, -1]) p.forEach((q, i) => { const n = p[(i + 1) % 10], t = [[x, y, z + d * s], [...q, z], [...n, z]]; if (s < 0) t.reverse(); g.tri(...t, i % 2 ? a : b, { ...o, id: 208 }); }); };
/* a bent tube with one id: rows are [x, y, radius, lean] */
const horn = (g, y, r, rows, n, c, o) => { const at = ([a, b, q, t], i) => { const e = i / n * TAU; return [r * (a + Math.cos(e) * q * Math.cos(t)), y + r * (b + Math.cos(e) * q * Math.sin(t)), r * Math.sin(e) * q]; }; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) g.quad(at(rows[j], i + 1), at(rows[j], i), at(rows[j + 1], i), at(rows[j + 1], i + 1), c, { ...o, id: 209 }); };
const cap = (g, y, r, big) => { horn(g, y, r, [[0, .25, 1, 0], [.14, .78, .8, -.2], [.5, 1.14, .52, -.75], [.86, 1.12, .3, -1.5], [1.06, .84, .16, -2.1]], big ? 12 : 8, C.red, K); g.lathe(0, y, 0, [[r * .95, -.08 * r], [r * 1.18, .02 * r], [r * 1.2, .26 * r], [r * .95, .4 * r]], big ? 16 : 10, C.white, { keep: true, flute: .07, lobes: big ? 16 : 10 }); g.ball(1.1 * r, y + .64 * r, .06 * r, .29 * r, C.white, { seg: big ? 9 : 6, rows: big ? 6 : 4, keep: true, flute: .08, lobes: 6 }); };

function tree(g) {
  g.lathe(0, 0, 0, [[.7, 0], [1.05, .45], [.95, .95], [1.12, 1.1]], 10, 0x2a62c0).cyl(0, 1, 0, .28, .24, .7, 6, C.wood);
  const T = [[1.4, 2.45, 2.75, 5], [2.95, 1.95, 2.4, 5], [4.25, 1.45, 2, 4], [5.4, .95, 1.7, 3]], P = [C.rani, C.gold, 0x25b0b5];
  T.forEach(([y, r, h, n], j) => { const f = { flute: .14, lobes: 8 }; g.lathe(0, y, 0, [[r * .2, .35], [r, 0], [.06, h]], 16, j % 2 ? 0x2c8a4c : 0x237a45, f).lathe(0, y + .03, 0, [[r * 1.02, 0], [r * .9, .11 * h]], 16, 0xf0f7ff, f); for (let i = 0; i < n; i++) { const a = TAU / 4 + (i - (n - 1) / 2) * TAU / 8 + (n % 2 ? 0 : TAU / 16); g.ball(Math.cos(a) * r * (n % 2 ? 1.16 : 1.04), y - .1, Math.sin(a) * r * (n % 2 ? 1.16 : 1.04), .27, P[(i + j) % 3], { seg: 5, rows: 3 }); } });
  /* two string puppets */
  for (const k of [-1, 1]) { g.lathe(k * .72, 3.15, 1.62, [[.34, 0], [.1, .62]], 6, k > 0 ? C.rani : C.gold).ball(k * .72, 3.93, 1.62, .18, 0xd9966a, { seg: 5, rows: 3 }).cyl(k * .72, 4.03, 1.62, .2, .1, .16, 5, C.red); }
  folded(g, 0, 7.5, 0, .9, .26, C.gold, 0xffe27a, { style: S.glow });
}
function santa(g, r) {
  const a = r() < .5 ? .8 : -.8; g.at(0, 0, 0, a, 1.6);
  /* the auto */
  g.box(0, .35, -.5, 1.6, .8, 1.5, C.green).box(0, .35, .45, 1.5, .2, .6, C.green).box(0, .4, 1, 1, .85, .5, C.green).box(0, .72, 1.26, 1.02, .14, .06, C.gold).box(0, 1.15, -.95, 1.6, .85, .6, C.gold).box(0, 2, -.15, 1.7, .16, 2.3, C.gold);
  for (const k of [-1, 1]) { g.rod([k * .45, 1.2, 1.15], [k * .72, 2.05, .9], .05, C.ink).rod([k * .76, 1.1, .2], [k * .76, 2.05, .2], .05, C.ink).ball(k * .3, 1.02, 1.28, .13, C.cream, { seg: 6, rows: 3 }); }
  for (const [x, z] of [[-.78, -.6], [.78, -.6], [0, 1.15]]) { const p = (i, q, d) => [x + d, .36 + Math.sin(i / 9 * TAU) * q, z + Math.cos(i / 9 * TAU) * q]; for (let i = 0; i < 9; i++) { g.quad(p(i, .36, -.1), p(i, .36, .1), p(i + 1, .36, .1), p(i + 1, .36, -.1), C.ink, { id: 210, both: true }); for (const d of [-.1, .1]) g.tri([x + d, .36, z], p(i, .36, d), p(i + 1, .36, d), C.ink, { id: 210, both: true }); } }
  /* Santa stands up through the roof and waves */
  g.at(0, 0, .35, -a).at(0, 0, -.35); g.lathe(0, 1.1, .35, [[.5, 0], [.62, .95], [.52, 1.45], [.24, 1.8]], 9, C.red).lathe(0, 2.17, .35, [[.63, 0], [.65, .16]], 9, C.ink).ball(0, 3.1, .35, .38, 0xd9966a, { seg: 8, rows: 5 });
  g.ball(0, 2.86, .56, .34, C.white, { seg: 7, rows: 4, squash: 1.15 }).ball(0, 3.08, .76, .1, C.rose, { seg: 5, rows: 3 }).box(0, 3.14, .66, .6, .16, .12, C.ink);
  g.rod([.45, 2.6, .35], [.95, 3.2, .45], .17, C.red, { seg: 6 }).ball(1, 3.28, .46, .2, C.white, { seg: 5, rows: 3 }).ball(1.08, 3.46, .48, .17, C.ink, { seg: 5, rows: 3 }).rod([-.45, 2.6, .35], [-.75, 2.15, .7], .17, C.red, { seg: 6 });
  g.at(0, 0, .35); cap(g, 3.26, .36); g.pop().pop().pop();
  /* and his sack */
  g.lathe(0, 2.1, -.75, [[.45, 0], [.75, .4], [.62, .9], [.3, 1.15], [.44, 1.35]], 8, C.wood).box(.2, 3.2, -.75, .4, .45, .4, C.rani, { yaw: .4 }).box(-.22, 3.2, -.7, .32, .34, .34, C.teal, { yaw: -.3 }); g.pop();
}

export default {
  id: 'christmas', name: 'Christmas', hi: 'क्रिसमस', greet: 'Merry Christmas',
  words: { one: 'bauble', many: 'baubles', do: 'pop', done: 'popped', hit: 'Pop!', line: 'Jingle!' },
  icon: '<path class="tail" d="M20 5a4.5 4.5 0 1 1 8 0M24 48q6 5 0 10t0 10"/><path class="face" d="M19 10V5h10v5A19 19 0 1 1 19 10z"/>', spar: '<path class="spar" d="M10 27a14 14 0 0 1 7-10"/>',

  foes: {
    kite(g) { rim(g, [disc(0, -.22, .96), ...bowRim(.92, 1, true)], .18); bow(g, .92, 1, 0, CRIMSON, WINE, true); orb(g, 0, -.22, .96, [0xffb3a0, HOT, 0xb8121f], 211); flat(g, [[-.32, .58], [.32, .58], [.26, .94], [-.26, .94]], .3, C.gold, 212); eye(g, 0, -.2, .62, .36); brow(g, 0, .7, 1, 211); },
    fighter(g) {
      const box = [[-1.2, -1.6], [1.2, -1.6], [1.2, .3], [-1.2, .3]], lid = [[.1, .36], [2.02, 1.02], [2.24, 1.6], [.2, .96]], o = { ...G, id: 213 };
      rim(g, [box, lid, flip(lid), ...bowRim(1.02, .88)], .24); flat(g, [[1.2, .3], [1.96, 1], [0, .42], [-1.96, 1], [-1.2, .3]], .05, 0x3a0a20, 214, [0, .36]);
      for (const k of [-1, 1]) g.quad([k * 1.2, -1.6, .25], [k * 1.2, -1.6, -.6], [k * 1.2, .3, -.6], [k * 1.2, .3, .25], 0xb8121f, G); g.quad([-1.2, -1.6, -.6], [1.2, -1.6, -.6], [1.2, .3, -.6], [-1.2, .3, -.6], 0xb8121f, G);
      flat(g, box, .25, HOT, 213); g.tri([1.2, -1.6, .26], [1.2, -.3, .26], [.2, -1.6, .26], 0xb8121f, o); flat(g, [[-.24, -1.6], [.24, -1.6], [.24, 1.1], [-.24, 1.1]], .28, PINE, 213);
      for (const f of [p => p, flip]) { flat(g, f(lid), .22, HOT, 216); flat(g, f([[.1, .36], [2.02, 1.02], [2.1, 1.22], [.13, .55]]), .23, 0xb8121f, 216); } bow(g, 1.02, .88, .34, PINE, MOSS);
      for (const k of [-1, 1]) { eye(g, k * .56, -.32, .34, .36); g.quad([k * .1, -.2, .42], [k * .14, .04, .42], [k * 1.06, .36, .42], [k * 1.1, .12, .42], C.white, o); }
      flat(g, [[-.86, -.8], [.86, -.8], [.5, -1.32], [-.5, -1.32]], .31, INK, 217); for (let i = -2; i <= 2; i++) g.tri([i * .31 - .15, -.8, .34], [i * .31 + .15, -.8, .34], [i * .28, -1.16, .34], C.white, { ...G, id: 217 });
    },
    shield(g) { rim(g, [disc(0, .2, 1.36), ...bowRim(1.72, .62)], .17); bow(g, 1.72, .62, .1, C.red, WINE); orb(g, 0, .2, 1.36, [0xa9d2ff, SKY, 0x1b3aa0], 218, .4); flat(g, [[-.24, 1.5], [.24, 1.5], [.2, 1.74], [-.2, 1.74]], .3, C.gold, 219); eye(g, 0, 1.16, .62, .3); brow(g, 1.32, .7, .8, 218); }
  },
  /* a pair of coloured bulbs on the wire */
  tail: { n: 4, big: 5, make(g) { const o = { ...G, both: true, id: 225 }; g.quad([-.025, -.2, 0], [.025, -.2, 0], [.025, .2, 0], [-.025, .2, 0], INK, o); for (const [k, c] of [[-1, HOT], [1, 0x2fd062]]) g.quad([k * .02, .1, 0], [k * .12, -.01, 0], [k * .2, .08, 0], [k * .09, .18, 0], C.gold, o).quad([k * .1, .02, 0], [k * .32, -.24, 0], [k * .42, -.03, 0], [k * .24, .13, 0], c, o); } },
  hat(g, y, r) { cap(g, y, r); },

  /* paper star lanterns, and a balloon or two */
  sky: {
    make: [[0xffcf5a, 0xfff0b8], [0xe8486a, 0xff9aa8], [0xf4e6cc, 0xfffaf0], null, [0x2fa39c, 0x9be0d2]].map(q => (g, far) => { if (q) folded(g, 0, 0, 0, 1, .32, far(q[0]), far(q[1]), { style: S.glow }); else g.ball(0, 0, 0, .8, far(C.red), { seg: 8, rows: 5, squash: 1.15, style: S.glow }).rod([0, -.9, 0], [.1, -2, 0], .03, far(C.ink), { seg: 3 }); }),
    move(k, t, p, e) { const a = t * k[5] * .5 + k[4]; p.set(k[0] + Math.sin(a) * 4, k[1] + Math.sin(a * 1.4) * 1.8, k[2] + Math.cos(a * .8) * 3); e.set(0, k[4] + Math.sin(a * .6) * .9, Math.sin(a * 1.6) * .16); }
  },
  /* stocking, star, bulb */
  flag(g, x, y, z, ux, uz, i, o) {
    const p = (k, q) => [x + ux * k, y - q, z + uz * k], q = (a, b, c, d, e, f, h, j, col, id) => g.quad(p(a, b), p(c, d), p(e, f), p(h, j), col, { ...o, id }), k = o.gate ? i % 2 ? 1 : 0 : i % 3;
    if (k === 0) { const c = i % 2 && !o.gate ? 0x37b566 : 0xf0402f; q(-.2, .2, .12, .2, .12, 0, -.2, 0, C.white, 220); q(-.16, .5, .08, .5, .08, .2, -.16, .2, c, 221); q(-.14, .74, .3, .74, .32, .48, -.16, .48, c, 221); }
    else if (k === 1) star(0, .38, .38).forEach((a, n, l) => { const b = l[(n + 1) % 10]; g.tri(p(0, .38), p(-a[0], .76 - a[1]), p(-b[0], .76 - b[1]), n % 2 ? 0xffc02e : 0xffe07a, { ...o, id: 222 }); });
    else { const c = i % 2 ? 0xff4a34 : 0x3fd074; q(-.08, .14, .08, .14, .08, 0, -.08, 0, C.ink, 223); g.quad(p(-.2, .38), p(.2, .38), p(.09, .14), p(-.09, .14), c, { ...o, id: 224 }).tri(p(-.2, .38), p(0, .7), p(.2, .38), c, { ...o, id: 224 }); }
  },
  /* solid flakes keep a white middle inside their ink line; one in four has arms */
  air: { n: 200, size: [.08, .15], fall: 1.1, wind: .5, sway: .9, spin: .5, make: [0, 0, 0, 1].map(k => g => { const o = { ...G, id: SOFT }; if (!k) return flat(g, disc(0, 0, .9, 6), 0, 0xf4f9ff, 5); for (let i = 0; i < 3; i++) { const a = i / 6 * TAU, c = Math.cos(a) * 1.5, s = Math.sin(a) * 1.5, w = .2; g.quad([-c + s * w, -s - c * w, 0], [c + s * w, s - c * w, 0], [c - s * w, s + c * w, 0], [-c - s * w, -s + c * w, 0], 0xf4f9ff, o); } }) },
  skin: 1, beads: { a: 0xffd062, b: 0xff4436, glow: 1 },
  /* the same skies in December: paler, with cool shadows */
  mood: m => m.night ? { ...m, clouds: .42 } : { ...m, light: mix(m.light, 0xe8f1ff, .4), shade: mix(m.shade, 0x6878ba, .3), fog: mix(m.fog, 0xdde8f4, .3), sky: [mix(m.sky[0], 0x86aed2, .1), mix(m.sky[1], 0xd3e2ee, .14), mix(m.sky[2], 0xf6eee2, .3)], cloud: [mix(m.cloud[0], 0xffffff, .45), mix(m.cloud[1], 0xc2cfe6, .35)], clouds: (m.clouds ?? .48) + .05 },
  piece(g, r) { r() < .26 ? santa(g, r) : tree(g); },

  scrap: [C.red, C.green, C.gold, C.white], burst: ['cream', 'red'], kill: 'jingle', beat: 'bells',
  dust: ['white', 'cream'],
  boss: {
    name: 'Charkhi', down: 'हो हो हो!', wheel: [C.red, C.white],
    hat(g) { cap(g, 1.5, 1.86, true); for (const [x, y, z, r] of [[0, -1.95, 1.35, .95], [-.95, -1.65, 1.3, .8], [.95, -1.65, 1.3, .8], [-1.62, -1.05, 1.1, .66], [1.62, -1.05, 1.1, .66], [-1.98, -.4, .8, .5], [1.98, -.4, .8, .5]]) g.ball(x, y, z, r, C.white, { seg: 8, rows: 5, keep: true }); }
  }
};
