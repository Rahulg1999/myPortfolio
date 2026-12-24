/* Hariyali Teej: Jaipur in the monsoon. Green, wet, swings under the trees, leheriya stripes and ghewar. */
import { S } from '../mesh.js';
import { C, K, INK, FLAT, eye, mix } from '../parts.js';
import { TAU } from '../core.js';
import { G, SOFT, grow, fill as flat } from './shapes.js';

const SLATE = 0x4b61a6, STORM = 0x2b3871, MIST = 0x8ea6dc, BOLT = 0xffd21a, AMBER = 0xf59412, LEAF = 0x3fae49, DARK = 0x1f7a3d, LIME = 0x9ddb3c, SEA = 0x1696c8, RANI = 0xf0388a, AQUA = 0x22b8b0, STONE = 0xe58f7c;
/* the outline of overlapping circles, seen from 0,0 */
const lobes = (list, n = 44) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); let m = 0; for (const [x, y, r] of list) { const b = x * c + y * s, d = b * b - x * x - y * y + r * r; if (d > 0) m = Math.max(m, b + Math.sqrt(d)); } return [c * m, s * m]; });
/* a bent strap of width 2w along a path, as an outline */
const strap = (p, w) => { const s = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * w, -(b[0] - a[0]) / l * w]; }); return [...p.map((q, i) => [q[0] + s[i][0], q[1] + s[i][1]]), ...p.map((q, i) => [q[0] - s[i][0], q[1] - s[i][1]]).reverse()]; };
const bar = (g, a, b, r, q, c, id, z = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l, y = (b[0] - a[0]) / l; g.quad([a[0] - x * r, a[1] - y * r, z], [b[0] - x * q, b[1] - y * q, z], [b[0] + x * q, b[1] + y * q, z], [a[0] + x * r, a[1] + y * r, z], c, { ...G, id }); };
const CLOUD = [[0, .46, .62], [-.8, .02, .48], [.8, .02, .48], [-.34, -.1, .4], [.34, -.1, .4]];
const FLASH = [[-.16, -.3], [-.42, -.98], [-.08, -.95], [-.34, -1.62], [.42, -.76], [.12, -.76], [.36, -.3]];
const DROP = [[0, .24], [-.1, .02], [-.13, -.1], [-.07, -.2], [.07, -.2], [.13, -.1], [.1, .02]];

/* An umbrella from the front. ribs: [x, y] of each tip; it bulges like a dome and is cut in bays, with a bite out of each. */
const canopy = (g, top, ribs, col, z, o = {}) => {
  const at = (i, u, t) => { const [a, b] = [ribs[i], ribs[i + 1] || ribs[i]], X = a[0] + (b[0] - a[0]) * u, Y = a[1] + (b[1] - a[1]) * u, q = t * (1 - (o.bite ?? .2) * Math.sin(u * Math.PI) * (o.torn ? [1, 1.9, .7, 2.1, .9][i] ?? 1 : 1)); return [X * Math.sin(q * 1.5708), top - (top - Y) * (1 - Math.cos(q * 1.5708)), z - (o.back || 0) * Math.abs(X) * q]; };
  const n = ribs.length - 1, U = [0, .25, .5, .75, 1], V = [0, .4, .7, .88, 1];
  for (let i = 0; i < n; i++) for (let u = 0; u < 4; u++) for (let v = 0; v < 4; v++) { const [p, q, r, s] = [at(i, U[u], V[v + 1]), at(i, U[u + 1], V[v + 1]), at(i, U[u + 1], V[v]), at(i, U[u], V[v])], w = { ...G, id: 50 + i * 3 }; if (v) g.quad(p, q, r, s, col[i], w); else g.tri(p, q, s, col[i], w); }
  const edge = []; for (const v of V) edge.push(at(0, 0, v)); for (let i = 0; i < n; i++) for (const u of U.slice(1)) edge.push(at(i, u, 1)); for (const v of [.88, .7, .4]) edge.push(at(n, 0, v)); return edge;
};

/* move() is not told which shape it moves, so it counts them on the first pass: the last fifth are umbrellas, the rest birds in lines of four */
let seen = 0; const lead = [];

/* leheriya: a turban of slanting bands, broad green and narrow yellow */
const safa = (g, y, r, plume = true) => {
  const P = [[.9, 0], [1.2, .22], [1.14, .52], [.86, .78], [.36, .94], [0, .97]], at = (i, k) => { const a = ((i >> 1) + (i & 1) * .34) / 9 * TAU + P[k][1] * 1.3, q = P[k][0] * r; return [Math.sin(a) * q, y + P[k][1] * r, Math.cos(a) * q]; };
  for (let i = 0; i < 18; i++) for (let k = 0; k < 5; k++) g.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), i & 1 ? LEAF : i % 6 ? BOLT : LIME, { ...K, id: 100 + (i & 1) * 2 });
  g.ball(0, y + r * .5, r * 1.12, r * .16, RANI, { seg: 7, rows: 4, keep: true }); if (plume) g.tri([-.17 * r, y + r * .6, r * 1.1], [.17 * r, y + r * .6, r * 1.1], [0, y + r * 1.25, r * .95], C.white, { ...K, both: true });
};
const bloom = (g, x, y, z, r, c) => g.ball(x, y, z, r, c, { seg: 5, rows: 2 });

export default {
  id: 'teej', name: 'Teej', hi: 'हरियाली तीज', greet: 'Happy Teej',
  words: { one: 'cloud', many: 'clouds', do: 'burst', done: 'burst', hit: 'Phuss!', line: 'Do tukde!' },
  icon: '<path class="tail" d="M26 50l-8 11h9l-6 13"/><path class="face" d="M13 47C6 47 3 42 3 37s4-9 8-10C10 16 16 8 24 8s14 8 13 19c4 1 8 5 8 10s-3 10-10 10z"/>', spar: '<path class="spar" d="M15 24q0-8 6-11"/>',

  foes: {
    /* a storm cloud with a bolt under it */
    kite(g) {
      flat(g, grow(FLASH, .19), -.18, C.white, 40); flat(g, lobes(CLOUD.map(([x, y, r]) => [x, y, r + .23])), -.16, C.white, 40);
      flat(g, FLASH, -.04, BOLT, 46); flat(g, [[.12, -.76], [.42, -.76], [-.34, -1.62], [-.03, -.98]], -.03, AMBER, 46);
      flat(g, lobes(CLOUD), 0, STORM, 50); flat(g, lobes(CLOUD.map(([x, y, r]) => [x * .99 - .02, y + .1, r - .07])), .03, SLATE, 50); for (const [x, y, s] of [[-.3, .78, 1], [-1.02, .22, .8]]) flat(g, [[x - .12 * s, y - .2 * s], [x + .22 * s, y + .16 * s], [x + .04 * s, y + .13 * s], [x - .14 * s, y - .02 * s]], .05, MIST, 50);
      eye(g, 0, .14, .12, .38); for (const k of [-1, 1]) g.rod([k * .58, .68, .16], [0, .36, .22], .1, INK, K);
    },
    /* a torn umbrella, swept like a ray */
    fighter(g) {
      const R = [[-2.35, -.62], [-1.42, -.5], [-.5, -.72], [.5, -.72], [1.42, -.5], [2.35, -.62]], e = canopy(g, 1.45, R, [LEAF, SEA, LEAF, SEA, LEAF], .1, { bite: .17, torn: true, back: .1 });
      flat(g, grow(e, .22), -.2, C.white, 40); bar(g, [0, 1.2], [0, 1.98], .3, .2, C.white, 40, -.12); bar(g, [0, 1.4], [0, 1.84], .12, .04, SEA, 90, .02);
      const J = strap([[0, -.4], [0, -1.55], [.1, -1.8], [.32, -1.9], [.54, -1.8], [.62, -1.55]], .13); flat(g, grow(J, .2), -.2, C.white, 40); flat(g, J, -.02, AMBER, 92);
      for (const [x, y, s] of [[1.62, .16, .19], [-1.18, .66, .13]]) flat(g, Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * TAU) * s * (i % 2 ? .55 : 1.1), y + Math.sin(i / 10 * TAU) * s * (i % 2 ? .55 : 1.1)]), .14, C.white, 95);
      eye(g, -.42, .46, .2, .33); eye(g, .42, .46, .2, .33); for (const k of [-1, 1]) g.rod([k * .9, 1.02, .22], [k * .1, .7, .32], .1, C.white, G);
      flat(g, [[-.5, -.02], [-.36, -.32], [.36, -.32], [.5, -.02]], .18, INK, 80); for (let i = 0; i < 4; i++) g.tri([i * .22 - .44, -.02, .2], [i * .22 - .33, -.28, .2], [i * .22 - .22, -.02, .2], C.white, { ...G, id: 82 });
    },
    /* a pink umbrella held up behind the brass disc, the eye looking over it */
    shield(g) {
      const R = [[-1.38, -.1], [-.84, .1], [-.28, .16], [.28, .16], [.84, .1], [1.38, -.1]], e = canopy(g, 1.62, R, [0xb01e6c, RANI, 0xff6db0, RANI, 0xb01e6c], 0, { bite: .14 });
      flat(g, grow(e, .2), -.16, C.white, 40); bar(g, [0, 1.5], [0, 2.02], .24, .17, C.white, 40, -.15); bar(g, [0, 1.6], [0, 1.9], .09, .04, BOLT, 90, .02); bar(g, [0, -1.1], [0, -1.62], .24, .24, C.white, 40, -.16); bar(g, [0, -1.1], [0, -1.5], .11, .11, AMBER, 92, 0);
      eye(g, 0, 1.12, .62, .3); for (const k of [-1, 1]) g.rod([k * .48, 1.52, .64], [0, 1.27, .7], .08, INK, K);
    }
  },
  tail: { n: 0, big: 3, make(g) { flat(g, DROP, 0, 0x4fc3ee, 90, FLAT); } },
  hat: (g, y, r) => safa(g, y, r),

  /* parakeets gliding in loose lines, and a few small umbrellas coming down */
  sky: {
    make: [LEAF, 0x59b93a, LEAF, 0x2f9d55].map((c, i) => (g, far) => {
      if (!i) seen = 0; const a = far(c), b = far(mix(c, 0x0d4a2a, .4)), o = { ...G, id: SOFT };
      g.tri([0, .02, .62], [-.13, 0, .2], [.13, 0, .2], a, o).tri([-.13, 0, .2], [.13, 0, .2], [0, 0, -.5], a, o).tri([0, .16, .15], [0, .02, .62], [0, -.02, -.5], a, o).tri([-.05, .01, .58], [.05, .01, .58], [0, -.07, .76], far(0xe8342a), o);
      g.tri([-.07, 0, -.35], [.07, 0, -.35], [0, .03, -1.55], b, o).tri([-.1, 0, -.35], [0, 0, -.35], [-.1, 0, -1.1], a, o); for (const k of [-1, 1]) g.tri([k * .06, .04, .36], [k * .06, .04, -.12], [k * .68, .2, .2], a, o).tri([k * .68, .2, .2], [k * .3, .1, -.08], [k * 1.3, .12, -.3], b, o);
    }).concat((g, far) => { const o = { ...G, id: SOFT }; for (let i = 0; i < 8; i++) { const p = (j, r, y) => [Math.cos(j / 8 * TAU) * r, y, Math.sin(j / 8 * TAU) * r], c = far(i % 2 ? RANI : BOLT); g.tri([0, .5, 0], p(i, .55, .34), p(i + 1, .55, .34), c, o).quad(p(i, .55, .34), p(i, .85, 0), p(i + 1, .85, 0), p(i + 1, .55, .34), c, o); } g.tri([-.05, .5, 0], [.05, .5, 0], [0, -.9, 0], far(C.wood), o).tri([0, .5, -.05], [0, .5, .05], [0, -.9, 0], far(C.wood), o); }),
    move(k, t, p, e) {
      const i = k[6] ??= seen++, n = seen / 5, s = k[7] ??= k[3];
      if (i >= n * 4) { const u = ((t * .8 * k[5] + k[4] * 9) % 44) / 44; k[3] = s * .85 * Math.min(1, u * 8, (1 - u) * 8); p.set(k[0] + Math.sin(t * .5 + k[4]) * 3, k[1] + 16 - u * 44 * .8, k[2]); e.set(Math.sin(t * .8 + k[4]) * .3, t * .3, Math.cos(t * .7 + k[4]) * .3); return; }
      const j = i % 4; if (!j) lead[i >> 2] = k; const l = lead[i >> 2] || k, w = .26, a = t * w + l[4] - j * .115, R = 27, c = Math.cos(a), q = Math.sin(a); k[3] = 1.7;
      p.set(l[0] + c * R + (j % 2) * 1.6, l[1] * .9 + 2 + Math.sin(a * 2) * 3 + j * .5, l[2] + q * R * .7); e.set(0, Math.atan2(-q, c * .7), .35 + Math.sin(t * 1.3 + j) * .12);
    }
  },
  /* strips of leheriya in the wind: one id for all bands, so only the edge is inked */
  flag(g, x, y, z, ux, uz, i, o) {
    const c = [[LEAF, BOLT, RANI], [BOLT, RANI, LEAF], [RANI, C.white, LEAF]][i % 3], L = [0, -.06, -.27, -.48, -.68], Q = [0, -.27, -.48, -.69, -.9], p = (k, h) => [x + ux * .25 * k, y + h, z + uz * .25 * k];
    for (let j = 0; j < 4; j++) g.quad(p(-1, L[j + 1]), p(1, Q[j + 1]), p(1, Q[j]), p(-1, L[j]), c[j % 3], { ...o, sway: (o.sway || .2) * 1.6, id: 100 + i % 30 * 4 });
  },
  air: { n: 240, size: [.55, .9], fall: 25, wind: 1.5, sway: 0, streak: true, make: [0xe6f6ff, 0xb9dff0].map(c => g => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, x = Math.cos(a) * 2.2, z = Math.sin(a) * 2.2, u = Math.sin(a) * .023, v = Math.cos(a) * .023, y = i * 1.9 - 2; g.quad([x - u, y, z + v], [x + u, y, z - v], [x + u, y + 1, z - v], [x - u, y + 1, z + v], c, { ...G, id: SOFT }); } }) },
  skin: 3, beads: { a: 0x4aa83c, b: 0xff9a1f, glow: 0 },
  mood: m => { const n = m.night; return { ...m, light: mix(m.light, 0xf0faec, n ? .2 : .65), shade: mix(m.shade, 0x7d93a6, n ? .15 : .4), fog: mix(m.fog, 0xbfdcca, n ? .2 : .75), sky: n ? m.sky : [mix(m.sky[0], 0x5b93a0, .8), mix(m.sky[1], 0x9ccabd, .8), mix(m.sky[2], 0xdcedd2, .8)], cloud: n ? m.cloud : [mix(m.cloud[0], 0xe4eeea, .85), mix(m.cloud[1], 0xa3bcc2, .85)], clouds: m.clouds + .12, fogRange: [70, 380] }; },

  /* a swing hung with flowers between two carved pillars; now and then a stall stacked with ghewar */
  piece(g, r) {
    const k = r() < .5 ? -1 : 1;
    if (r() < .27) {
      g.box(0, 0, 0, 4.4, 1.5, 1.8, C.wood, { style: S.plank }).box(0, 1.5, 0, 4.7, .16, 2.1, C.cream); for (let i = 0; i < 6; i++) g.quad([-2.2 + i * .733, .15, .93], [-1.467 + i * .733, .15, .93], [-1.467 + i * .733, 1.45, .93], [-2.2 + i * .733, 1.45, .93], [LEAF, BOLT, RANI][i % 3]);
      for (const [x, n, s] of [[-.75, 7, 1], [1.05, 4, .85]]) for (let i = 0; i < n; i++) { const q = s * (.92 - i * .05), y = 1.66 + i * .36; g.lathe(x * k + (i % 2 - .5) * .1, y, .1, [[q, 0], [q, .3], [q * .3, .3], [q * .26, .12]], 10, i % 2 ? 0xf2b544 : 0xe09a2c, { bands: true }); }
      for (let i = 0; i < 5; i++) bloom(g, -.75 * k + Math.cos(i * 1.26) * .4, 4.24, .1 + Math.sin(i * 1.26) * .4, .1, i % 2 ? C.green : RANI);
      g.rod([-.75 * k, 4.1, .1], [-.75 * k, 5.5, .1], .05, C.wood); g.lathe(-.75 * k, 4.95, .1, [[1.15, 0], [.85, .34], [.45, .56], [0, .66]], 10, RANI, { flute: .1, lobes: 10 }).ball(-.75 * k, 5.66, .1, .1, BOLT, { seg: 6, rows: 3 });
      for (const s of [-1, 1]) g.rod([s * 2.25, 0, -.8], [s * 2.25, 3.4, -.8], .08, C.wood); return;
    }
    const c = STONE, trim = C.cream; g.box(0, 0, 0, 6.2, .35, 2.2, C.sand);
    for (const s of [-1, 1]) { g.box(s * 2.4, .35, 0, 1.15, .7, 1.15, c).lathe(s * 2.4, 1.05, 0, [[.5, 0], [.56, .18], [.36, .4], [.44, 1.2], [.36, 3], [.52, 3.3], [.42, 3.45]], 8, c).box(s * 2.4, 4.5, 0, 1.1, .3, 1, trim); }
    /* the cusped arch */
    const W = 2, n = 12, at = i => { const a = Math.PI * i / n, q = 1 - .1 * Math.abs(Math.sin(a * 5)); return [-Math.cos(a) * W * q, 4.6 + Math.sin(a) * 1.25 * q]; }; for (let i = 0; i < n; i++) { const [a, b] = at(i), [d, e] = at(i + 1); for (const z of [-.35, .35]) { const q = [[a, b, z], [d, e, z], [d, 6.4, z], [a, 6.4, z]]; g.quad(...(z > 0 ? q : [q[1], q[0], q[3], q[2]]), c, { id: z > 0 ? 40 : 41 }); } g.quad([a, b, -.35], [d, e, -.35], [d, e, .35], [a, b, .35], trim, { id: 45 }); }
    for (const s of [-1, 1]) g.box(s * 2.45, 4.8, 0, .9, 1.6, .7, c); g.box(0, 6.4, 0, 6, .28, 1.2, trim); for (const x of [-2.4, 0, 2.4]) g.lathe(x, 6.68, 0, [[.4, 0], [.46, .2], [.3, .48], [0, .8]], 7, trim);
    /* seat, ropes and flowers */
    const z = .55; g.box(0, 1.5, z, 2.3, .16, .85, C.wood, { style: S.plank }).box(0, 1.66, z, 2.1, .14, .7, RANI); for (const s of [-1, 1]) { g.rod([s * 1.05, 1.6, z], [s * .95, 5.7, 0], .05, BOLT); for (let i = 0; i < 7; i++) { const t = i / 7; bloom(g, s * (1.05 - t * .1), 1.95 + t * 3.6, z * (1 - t), .15, [C.gold, RANI, 0xff8a1a][i % 3]); } }
    for (let i = 0; i <= 10; i++) { const a = i / 10 * 2 - 1; bloom(g, a * 2.7, 6.25 - Math.sin((i % 5) / 5 * Math.PI) * .35, .48, .17, [0xff8a1a, C.leaf, C.gold, RANI][i % 4]); }
  },
  burst: ['teal', 'white'], dust: ['white', 'teal'], scrap: [LEAF, LIME, BOLT, RANI, 0x2f8f43], bit(g, c) { flat(g, [[0, -.6], [.26, -.2], [.24, .18], [0, .6], [-.24, .18], [-.26, -.2]], 0, c, 70); }, kill: 'drip',
  boss: { name: 'Charkhi', down: 'सावन आ गया!', wheel: [DARK, BOLT], hat(g) {
    safa(g, 1.2, 1.95, false);
    /* the teal umbrella over it, scalloped, dripping */
    const n = 12, Y = 3.35, p = (j, r, y) => [Math.sin(j / n * TAU) * r, Y + y, Math.cos(j / n * TAU) * r];
    for (let i = 0; i < n; i++) { const c = i % 2 ? AQUA : 0x55d6c8, o = { ...K, id: 150 + i % 2 * 4 }; g.tri(p(i, .9, .95), p(i + 1, .9, .95), [0, Y + 1.15, 0], c, o).quad(p(i, 1.85, .5), p(i + 1, 1.85, .5), p(i + 1, .9, .95), p(i, .9, .95), c, o).quad(p(i, 2.6, -.15), p(i + 1, 2.6, -.15), p(i + 1, 1.85, .5), p(i, 1.85, .5), c, o).tri(p(i, 2.6, -.15), p(i + .5, 2.62, -.5), p(i + 1, 2.6, -.15), c, o); if (i % 2) g.ball(...p(i, 2.62, -.42), .13, 0x4fc3ee, { seg: 6, rows: 4, keep: true, squash: 1.4 }); }
    g.rod([0, Y - .6, 0], [0, Y + 1.75, 0], .09, AQUA, { ...K, r1: .04 });
  } }
};
