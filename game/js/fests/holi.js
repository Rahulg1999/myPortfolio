/* Holi: the whole city is in a water fight that began at sunrise. */
import { S } from '../mesh.js';
import { C, K, INK, FLAT, eye, mix } from '../parts.js';
import { TAU } from '../core.js';
import { G, SOFT, grow, fill as flat } from './shapes.js';

const PINK = 0xff2389, DEEP = 0xb80f63, PALE = 0xff9ccb, CYAN = 0x18c3e4, SEA = 0x0d86a8, BRASS = 0xffb81f, RUST = 0xc97a12, BLUE = 0x2f66e0, NAVY = 0x1c3f9c;
const GULAL = [0xff2f8e, 0xffc21f, 0x35b45c, 0x8a4fd0, 0x1fb3c4];
const both = p => [...p, ...p.filter(q => q[0]).reverse().map(([x, y]) => [-x, y])]; /* right half, bottom to top, then its mirror */
const disc = (x, y, r, n = 14, k = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r * k]);
/* the same outline with its lower right pulled in: laid over a darker one it leaves a crescent of shade */
const lit = (p, d = .3) => p.map(([x, y]) => { const f = 1 - d * Math.max(0, Math.cos(Math.atan2(y, x) + .8)) ** 1.6; return [x * f, y * f]; });
/* a round bar seen from the front: light above, dark below */
const bar = (g, a, b, r, q, c, dark, id, z = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let x = -(b[1] - a[1]) / l, y = (b[0] - a[0]) / l; if (y < 0) { x = -x; y = -y; } const p = (e, w, s) => [e[0] + x * w * s, e[1] + y * w * s, z + (s ? 0 : w * .8)]; g.quad(p(a, r, 0), p(b, q, 0), p(b, q, 1), p(a, r, 1), c, { ...G, id }).quad(p(a, r, -1), p(b, q, -1), p(b, q, 0), p(a, r, 0), dark, { ...G, id }); };
const DROP = [[0, .26], [-.12, .04], [-.15, -.1], [-.09, -.21], [0, -.25], [.09, -.21], [.15, -.1], [.12, .04]];
const BELLY = both([[0, -1.1], [.46, -1.04], [.85, -.83], [1.08, -.48], [1.1, -.08], [.95, .29], [.68, .6], [.4, .82], [.17, .96]]);
const FRILL = both([[.13, 1.02], [.48, 1.3], [.34, 1.47], [.17, 1.36], [0, 1.5]]);

/* a splash of colour laid on a curved surface; at(a, h) gives a point of that surface */
const splash = (g, at, a, h, s, c, wide = 1) => { const R = [1, .96, .58, .8, 1.2, 1.1, .6, .85, .66, 1.05, 1, .55], p = i => { const t = i / 12 * TAU + a * 5; return at(a + Math.cos(t) * s * R[i % 12] * wide, h + Math.sin(t) * s * R[i % 12]); }; const id = 140 + Math.round(Math.abs(a * 37 + h * 91)) % 90, m = at(a, h); for (let i = 0; i < 12; i++) g.tri(m, p(i), p(i + 1), c, { ...K, id }); };
/* white cloth turban after a morning of colour */
const safa = (g, y, r) => {
  const P = [[.9, 0], [1.2, .22], [1.12, .5], [.8, .72], [.3, .84], [0, .86]]; g.lathe(0, y, 0, P.map(q => [q[0] * r, q[1] * r]), 12, C.white, { keep: true, flute: .06, lobes: 10 });
  const at = (a, h) => { h = Math.min(.83, Math.max(.02, h)); const i = P.findIndex(q => q[1] >= h) || 1, u = (h - P[i - 1][1]) / (P[i][1] - P[i - 1][1]), q = (P[i - 1][0] * (1 - u) + P[i][0] * u) * r * 1.1; return [Math.sin(a) * q, y + h * r * 1.03, Math.cos(a) * q]; };
  [[-.62, .4, PINK], [.12, .3, BRASS], [.75, .5, 0x35b45c], [-1.35, .3, CYAN], [1.5, .3, PINK]].forEach(([a, h, c], i) => splash(g, at, a, h, i % 2 ? .19 : .24, c, 1.25));
};
const balloon = (g, x, y, z, s, c) => { g.at(x, y, z, 0, s).ball(0, .5, 0, .5, c, { seg: 8, rows: 5 }).lathe(0, .96, 0, [[.05, 0], [.17, .2]], 6, c).pop(); };
const bucket = (g, x, y, z, s, c, full) => { g.at(x, y, z, 0, s).lathe(0, 0, 0, [[.34, 0], [.5, .8], [.56, .8], [.56, .9]], 10, c).lathe(0, .8, 0, [[.52, 0], [.3, .16], [0, .24]], 8, full).pop(); };
const tank = (g, x, z, c) => { g.box(x, 0, z, 2.9, .5, 2.9, C.sand).lathe(x, .5, z, [[1.25, 0], [1.25, .5], [1.33, .56], [1.25, .62], [1.25, 1.12], [1.33, 1.18], [1.25, 1.24], [1.25, 1.75], [.5, 2.1], [.5, 2.25], [0, 2.28]], 12, c); };

export default {
  id: 'holi', name: 'Holi', hi: 'होली', greet: 'Happy Holi',
  words: { one: 'balloon', many: 'balloons', do: 'burst', done: 'burst', hit: 'Splash!', line: 'Bura na mano!' },
  icon: '<path class="tail" d="M20 9L14 3l6 1 4-3 4 3 6-1-6 6M24 57q-5 7 0 8 5-1 0-8M24 70v.5"/><path class="face" d="M20 9C12 13 4 20 4 31c0 12 9 19 20 19s20-7 20-19C44 20 36 13 28 9z"/>', spar: '<path class="spar" d="M10 28q1-7 7-10"/>',

  foes: {
    /* a fat water balloon, knot and frill on top */
    kite(g) {
      flat(g, grow(BELLY, .24), -.16, C.white, 40); flat(g, grow(FRILL, .2), -.16, C.white, 40);
      flat(g, BELLY, 0, DEEP, 50); flat(g, lit(BELLY), .03, PINK, 50); flat(g, [[-.9, -.1], [-.78, .26], [-.5, .56], [-.42, .44], [-.64, .18], [-.74, -.1]], .05, PALE, 50);
      flat(g, FRILL, .02, DEEP, 53); flat(g, [[-.05, 1.06], [.05, 1.06], [.17, 1.34], [0, 1.47], [-.17, 1.34]], .04, PINK, 55); g.quad([-.23, .9, .08], [.23, .9, .08], [.19, 1.08, .08], [-.19, 1.08, .08], PINK, { ...G, id: 57 });
      eye(g, 0, -.04, .12, .4); for (const k of [-1, 1]) g.rod([k * .6, .52, .16], [0, .2, .22], .1, INK, K);
    },
    /* a round tank with two pumps crossed behind it */
    fighter(g) {
      for (const k of [-1, 1]) {
        const p = s => [k * s * .75, s * .66], w = (a, b, r, q) => bar(g, p(a), p(b), r, q, C.white, C.white, 40, -.42);
        w(-1.6, 2.25, .56, .56); w(2.2, 3.02, .56, .3); w(-2.3, -1.5, .3, .3); bar(g, [k * -1.36, -1.97], [k * -2.14, -1.09], .32, .32, C.white, C.white, 40, -.42);
        bar(g, p(.6), p(1.95), .32, .32, CYAN, SEA, 60 + k); bar(g, p(1.85), p(2.15), .42, .42, BRASS, RUST, 63 + k); bar(g, p(2.15), p(2.85), .34, .12, BRASS, RUST, 66 + k);
        bar(g, p(-1.5), p(-.6), .36, .36, BRASS, RUST, 69 + k); bar(g, p(-2.2), p(-1.5), .13, .13, PALE, PINK, 72 + k); bar(g, [k * -1.44, -1.85], [k * -2.02, -1.21], .15, .15, PINK, DEEP, 75 + k, .05);
      }
      const t = disc(0, 0, 1.18, 18); flat(g, grow(t, .2), .12, C.white, 40); flat(g, t, .32, DEEP, 50); flat(g, lit(t, .24), .35, PINK, 50); flat(g, [[-.94, .22], [-.78, .58], [-.5, .84], [-.44, .72], [-.66, .48], [-.8, .18]], .37, PALE, 50);
      eye(g, -.42, .2, .46, .33); eye(g, .42, .2, .46, .33); for (const k of [-1, 1]) g.rod([k * .88, .78, .46], [k * .1, .44, .56], .1, C.white, G);
      flat(g, [[-.6, -.32], [-.4, -.62], [0, -.74], [.4, -.62], [.6, -.32]], .42, INK, 80); for (let i = 0; i < 4; i++) g.tri([i * .26 - .52, -.32, .46], [i * .26 - .39, -.6, .46], [i * .26 - .26, -.32, .46], C.white, { ...G, id: 82 });
    },
    /* a blue bucket heaped with colour; the eye looks over the brass disc */
    shield(g) {
      g.at(0, 0, 0, 0, .9); const tub = [[-1, -1.4], [1, -1.4], [1.36, .82], [-1.36, .82]], lip = [[-1.5, .74], [1.5, .74], [1.5, 1.02], [-1.5, 1.02]], heap = [[-1.24, 1], [1.24, 1], [1.02, 1.32], [.62, 1.6], [.2, 1.7], [-.3, 1.68], [-.72, 1.5], [-1.06, 1.26]];
      for (const p of [tub, lip, heap]) flat(g, grow(p, .2), -.16, C.white, 40);
      flat(g, tub, 0, BLUE, 50); flat(g, [[.5, -1.4], [1, -1.4], [1.36, .82], [.84, .82]], .02, NAVY, 50); flat(g, heap, .02, PINK, 53); flat(g, lip, .06, 0x5d92ff, 56); g.pop();
      eye(g, 0, 1.12, .62, .3); for (const k of [-1, 1]) g.rod([k * .48, 1.52, .64], [0, 1.27, .7], .08, INK, K);
    }
  },
  tail: { n: 4, big: 5, make(g) { flat(g, DROP, 0, CYAN, 90, FLAT); flat(g, [[-.07, .02], [-.09, -.1], [-.04, -.12], [-.02, .02]], .01, 0xd6f7ff, 90, FLAT); } },
  hat: (g, y, r) => safa(g, y, r),

  /* puffs of gulal that swell and settle, and a few white pigeons */
  sky: {
    make: [[0], [1], [2, 4], [3, 0]].map(l => (g, far) => {
      const P = (1 + Math.sqrt(5)) / 2, V = [[-1, P, 0], [1, P, 0], [-1, -P, 0], [1, -P, 0], [0, -1, P], [0, 1, P], [0, -1, -P], [0, 1, -P], [P, 0, -1], [P, 0, 1], [-P, 0, -1], [-P, 0, 1]], F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
      [[0, 0, 0, 1.05], [-1.1, -.25, .25, .75], [1.1, -.15, -.25, .82], [.25, .62, .3, .75]].forEach(([x, y, z, r], n) => { const c = far(n === 3 ? mix(GULAL[l[0]], C.white, .45) : GULAL[l[n % l.length]]); for (let i = 0; i < 60; i += 3) g.tri(...[0, 1, 2].map(j => { const v = V[F[i + j]], k = r / 1.902; return [x + v[0] * k, y + v[1] * k, z + v[2] * k]; }), c, { ...G, id: SOFT }); });
    }).concat((g, far) => {
      const w = far(C.white), d = far(0xc9cfe0), o = { ...G, id: SOFT }; g.tri([-.11, 0, .1], [.11, 0, .1], [0, .05, .62], w, o).tri([.11, 0, .1], [-.11, 0, .1], [0, .02, -.5], w, o).tri([0, 0, -.3], [-.2, .02, -.72], [.2, .02, -.72], d, o);
      for (const k of [-1, 1]) g.tri([k * .06, .03, .3], [k * .06, .03, -.18], [k * .62, .3, .16], w, o).tri([k * .62, .3, .16], [k * .3, .15, -.14], [k * 1.15, .22, -.22], d, o);
    }),
    move(k, t, p, e) { const a = t * k[5] * .22 + k[4], s = k[6] ??= k[3]; k[3] = s * (.85 + Math.sin(t * .5 + k[4] * 3) * .15); p.set(k[0] + Math.cos(a) * 11, k[1] + Math.sin(a * 1.7) * 2, k[2] + Math.sin(a) * 11); e.set(0, -a, -.25); }
  },
  /* little balloons and small white kurtas, in turn */
  flag(g, x, y, z, ux, uz, i, o) {
    const p = (a, b, q = 0) => [x + ux * a - uz * q, y - b, z + uz * a + ux * q], c = GULAL[(i >> 1) % 5], id = 100 + i % 40 * 3;
    if (i % 2) { const w = { ...o, id }; g.quad(p(-.19, .72), p(.19, .72), p(.15, .06), p(-.15, .06), C.white, w).tri(p(-.15, .06), p(-.4, .3), p(-.3, .42), C.white, w).tri(p(.15, .06), p(.3, .42), p(.4, .3), C.white, w).tri(p(-.15, .3), p(.02, .62), p(.13, .24), c, { ...o, id: id + 1 }); }
    else { const w = { ...o, id }, r = [[0, .74], [.24, .6], [.27, .38], [.05, .12], [-.05, .12], [-.27, .38], [-.24, .6]]; for (let j = 1; j < 6; j++) g.tri(p(...r[0]), p(...r[j]), p(...r[j + 1]), c, w); g.tri(p(0, .14), p(.1, 0), p(-.1, 0), c, { ...o, id: id + 1 }); }
  },
  air: { n: 180, size: [.1, .2], fall: .45, wind: 1, sway: 1.3, spin: .8, make: GULAL.map((c, n) => g => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, x = Math.cos(a) * 2.6, y = Math.sin(a) * 2.6, o = { ...G, id: SOFT }, q = GULAL[(n + i) % 5], k = 1 - i * .2; g.quad([x - .5 * k, y - .1 * k, 0], [x + .1 * k, y - .5 * k, 0], [x + .45 * k, y + .15 * k, 0], [x - .1 * k, y + .45 * k, 0], i ? q : c, o); } }) },
  skin: 2, beads: { a: 0xff8a1a, b: 0xffd02a, glow: 0 },
  mood: m => ({ ...m, light: mix(m.light, 0xfff3d6, m.night ? .25 : .6), shade: mix(m.shade, 0xc48cb8, m.night ? .15 : .35), fog: mix(m.fog, 0xffd3b0, m.night ? .1 : .3), sky: m.night ? m.sky : [m.sky[0], mix(m.sky[1], C.white, .15), mix(m.sky[2], 0xffe7b0, .4)], clouds: m.clouds - .06 }),

  /* a giant pump on a water tank, squirting a rainbow; now and then a tank with buckets and balloons */
  piece(g, r) {
    const k = r() < .5 ? -1 : 1, id = 200;
    if (r() < .27) {
      tank(g, -.6 * k, -.4, 0x3a3346); g.at(-.6 * k, 1.25, 1).quad([-.55, 0, 0], [.55, 0, 0], [.55, .75, 0], [-.55, .75, 0], C.cream).pop(); flat(g.at(-.6 * k, 1.62, 1.03), disc(0, 0, .22, 8), 0, PINK, id + 1, {}); g.pop();
      bucket(g, 1.5 * k, 0, .5, 1.1, BLUE, PINK); bucket(g, 2.5 * k, 0, -.3, 1, 0xe8412f, BRASS); bucket(g, 1.9 * k, 0, 1.7, .9, C.green, 0x8a4fd0); [[.5, 0, 1.6], [1.05, 0, 2], [.75, 0, 2.5], [.1, 0, 2.2], [.62, .62, 2.05]].forEach((q, i) => balloon(g, q[0] * k, q[1], q[2], .8, GULAL[i])); return;
    }
    tank(g, -.7 * k, 0, C.blue); const A = [-3 * k, 3, 0], B = [1.3 * k, 6.1, .6], at = t => A.map((a, i) => a + (B[i] - a) * t);
    for (const x of [-1.35, -.1]) for (const z of [-.6, .7]) g.rod([x * k, 2.5, z], [(x < -1 ? -1.75 : -.2) * k, x < -1 ? 4 : 5, .2], .1, C.wood);
    g.rod(at(0), at(.27), .13, C.steel, { seg: 6 }).rod([-3.35 * k, 3.45, 0], [-2.65 * k, 2.55, 0], .16, PINK, { seg: 6, cap: true }).rod(at(.25), at(.82), .46, CYAN, { seg: 10, cap: true }).rod(at(.82), at(1), .4, BRASS, { seg: 10, r1: .13, cap: true }); for (const t of [.25, .53, .8]) g.rod(at(t), at(t + .045), .56, BRASS, { seg: 10, cap: true });
    const w = (t, q) => { const s = (.09 + t * .2) * (q - 2); return [(1.3 + 2 * t + s * t * .8) * k, 6.12 + 1.9 * t - 3 * t * t + s * (1 - t * .5), .6 + t * .5]; }; for (let q = 0; q < 4; q++) for (let i = 0; i < 7; i++) g.quad(w(i / 7, q), w((i + 1) / 7, q), w((i + 1) / 7, q + 1), w(i / 7, q + 1), GULAL[q], { both: true, id });
    for (let i = 0; i < 4; i++) g.ball((3.1 + i % 2 * .35) * k, 4.7 - i * .32, 1.1, .13, GULAL[i], { seg: 6, rows: 4 });
  },
  burst: ['rani', 'gold'], dust: ['rani', 'gold', 'green', 'violet', 'teal'], scrap: GULAL, bit(g, c) { flat(g, disc(0, 0, .5, 7, .8), 0, c, 0); }, kill: 'splat', beat: 'dhol',
  boss: { name: 'Charkhi', down: 'होली है!', wheel: [PINK, BRASS], hat(g) {
    safa(g, 1.35, 2.05); const at = (a, h) => { const c = Math.cos(h) * 2.36; return [Math.sin(a) * c, Math.sin(h) * 2.36, Math.cos(a) * c]; };
    [[-.95, -.3, PINK, .24], [.75, -.72, CYAN, .22], [1.15, .1, 0x35b45c, .2], [-.4, -.95, BRASS, .2], [.15, -.62, PINK, .13]].forEach(([a, h, c, s]) => splash(g, at, a, h, s, c, 1.2));
    /* sunglasses knocked sideways */
    const q = ([x, y]) => [x * .993 + y * .12, .5 - x * .12 + y * .993], L = [[-.74, .4], [-.66, -.08], [-.34, -.44], [.3, -.44], [.64, -.08], [.74, .4]];
    for (const k of [-1, 1]) { const m = (p) => p.map(([x, y]) => q([x + k * .84, y])); flat(g, m(L), 2.62, 0x33204a, 120 + k); flat(g, m([[-.5, .3], [-.3, -.2], [-.12, -.2], [-.32, .3]]), 2.64, 0x9d83e0, 123 + k); const e = q([k * 1.56, .34]); g.rod([...e, 2.62], [k * 2.36, e[1] + .05, .5], .09, INK, K); }
    flat(g, [[-.2, .2], [.2, .2], [.2, .42], [-.2, .42]].map(q), 2.61, 0x33204a, 126);
  } }
};
