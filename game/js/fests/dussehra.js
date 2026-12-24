/* Dussehra: the evening mela where the paper Ravans are burnt. The enemies are those bamboo-and-paper masks. */
import { S } from '../mesh.js';
import { TAU } from '../core.js';
import { C, K, INK, HOT, FLAT, eye, mix } from '../parts.js';
import { SOFT, fan, grow } from './shapes.js';

const ORANGE = 0xff8a1a, YELLOW = 0xffc21a, RED = [0xff5c45, HOT, 0xb51c2c], BLUE = [0x4f6cf0, 0x2f49c8, 0x1c2a86];

/* a brush stroke through [x, y, half width], drawn on both sides of the face */
const stroke = (g, p, z, c, id, d = 0, o = {}) => { for (const k of [-1, 1]) { const e = p.map(([x, y, w], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * (w + d), ny = (b[0] - a[0]) / l * (w + d); return [[k * (x + nx), y + ny, z], [k * (x - nx), y - ny, z]]; }); for (let i = 1; i < e.length; i++) k > 0 ? g.quad(e[i - 1][1], e[i][1], e[i][0], e[i - 1][0], c, { id, keep: true, style: S.glow, ...o }) : g.quad(e[i][1], e[i - 1][1], e[i - 1][0], e[i][0], c, { id, keep: true, style: S.glow, ...o }); } };

/* the mask, about 2 wide: a faceted face, a crown of three points and a curled moustache */
const face = [[.4, -1], [.68, -.42], [.9, .1], [.64, .62], [-.64, .62], [-.9, .1], [-.68, -.42], [-.4, -1]], inner = [[.24, -.96], [.42, -.4], [.52, .1], [.4, .6]];
const crown = [[.52, .54], [.7, 1.08], [.3, .84], [0, 1.4], [-.3, .84], [-.7, 1.08], [-.52, .54]], TASH = [[0, -.2, .1], [.3, -.3, .17], [.62, -.5, .2], [1, -.58, .16], [1.29, -.4, .12], [1.36, -.1, .09], [1.18, .1, .075], [1, 0, .06], [1.03, -.14, .02]];
function mask(g, c, rim, tash, FACE = face, IN = inner, CROWN = crown) {
  const o = id => ({ id, keep: true, style: S.glow }), z = .2, mid = [0, CROWN[0][1] + .15];
  fan(g, grow(FACE, rim), -.16, C.white, 20); fan(g, grow(CROWN, rim), -.16, C.white, 20, mid); if (tash) stroke(g, TASH, -.15, C.white, 20, rim);
  for (let i = 0; i < 3; i++) { const [a, b] = [IN[i], IN[i + 1]], [p, q] = [FACE[i], FACE[i + 1]]; g.quad([-a[0], a[1], z], [a[0], a[1], z], [b[0], b[1], z], [-b[0], b[1], z], c[2 - i], o(24)).quad([a[0], a[1], z], [...p, 0], [...q, 0], [b[0], b[1], z], c[2], o(24)).quad([-p[0], p[1], 0], [-a[0], a[1], z], [-b[0], b[1], z], [-q[0], q[1], 0], i ? c[1] : c[2], o(24)); }
  fan(g, CROWN, .22, C.gold, 28, mid); if (tash) stroke(g, TASH, .3, INK, 32);
}

export default {
  id: 'dussehra', name: 'Dussehra', hi: 'दशहरा', greet: 'Happy Dussehra',
  words: { one: 'mask', many: 'masks', do: 'burn', done: 'burnt', hit: 'Dhadaam!', line: 'Kaata!' },
  icon: '<path class="tail" d="M24 53q5 4 0 9t0 9M24 41q-7 8-16 6t-6-8M24 41q7 8 16 6t6-8"/><path class="face" d="M9 17L5 4l11 6 8-8 8 8 11-6-4 13 4 10-7 11-4 14H16l-4-14-7-11z"/>', spar: '<path class="spar" d="M9 17H39"/>',

  foes: {
    kite(g) { g.at(0, -.12, 0, 0, .92); mask(g, RED, .16, true); eye(g, 0, .12, .28, .36); g.rod([-.48, .66, .3], [-.03, .42, .34], .075, INK, K).rod([.48, .66, .3], [.03, .42, .34], .075, INK, K).pop(); },
    fighter(g) {
      for (const k of [-1, 1]) { g.at(k * 1.6, .3, -.4, 0, .74); mask(g, RED, .22, false); eye(g, 0, .02, .28, .36); g.rod([-.5, .56, .3], [-.03, .34, .34], .08, INK, K).rod([.5, .56, .3], [.03, .34, .34], .08, INK, K).pop(); }
      g.at(0, -.1, .2, 0, 1.32); mask(g, RED, .13, true); for (const k of [-1, 1]) { eye(g, k * .33, .14, .28, .25); g.rod([k * .66, .58, .32], [k * .08, .32, .36], .07, C.white, K); } for (let i = -2; i < 2; i++) g.tri([i * .14, -.4, .31], [i * .14 + .14, -.4, .31], [i * .14 + .07, -.66, .31], C.white, { keep: true, style: S.glow }); g.pop();
    },
    /* the sleepy brother: his crown and eye look over the brass disc */
    shield(g) { const tall = p => p.map(([x, y]) => [x, y * 1.26]); g.at(0, .62, -.05, 0, 1.4); mask(g, BLUE, .13, false, tall(face), tall(inner), crown.map(([x, y]) => [x * .95, .74 + (y - .54) * .6])); g.pop(); eye(g, 0, 1.3, .3, .32); g.rod([-.52, 1.75, .32], [-.03, 1.52, .36], .075, INK, K).rod([.52, 1.75, .32], [.03, 1.52, .36], .075, INK, K); }
  },
  tail: { n: 5, big: 7, make(g) { for (const [s, z, c, id] of [[1, 0, ORANGE, 130], [.55, .02, C.gold, 134]]) g.quad([0, -.2 * s, z], [.17 * s, -.04 * s, z], [.02, .26 * s, z], [-.17 * s, -.04 * s, z], c, { ...FLAT, id }); } },
  /* a paper crown with a red band */
  hat(g, y, r) { const n = 9, p = (a, q, h) => [Math.sin(a) * r * q, y + h * r, Math.cos(a) * r * q]; g.cyl(0, y - .1 * r, 0, r * 1.02, r * 1.08, r * .36, 12, C.red, { ...K, top: 0xc97a1a }); for (let i = 0; i < n; i++) { const a = (i - .5) / n * TAU, b = (i + .5) / n * TAU, m = i / n * TAU; g.quad(p(a, 1.1, .2), p(b, 1.1, .2), p(b, 1.18, .5), p(a, 1.18, .5), C.gold, { ...K, id: 140 }).tri(p(a, 1.18, .5), p(b, 1.18, .5), p(m, 1.32, i ? 1.05 : 1.45), C.gold, { ...K, id: 140 }); } },

  /* Neelkanth, the Indian roller: lucky to see today. They glide in ones and twos and lean into the turn. */
  sky: {
    make: [1, 2, 1, 2, 1].map(n => (g, far) => { for (let i = 0; i < n; i++) { g.at(i * 1.9, i * .5, -i * 1.5, 0, i ? .8 : 1); roller(g, far); g.pop(); } }),
    move(k, t, p, e) { const a = t * k[5] * .32 + k[4], R = 13 + k[4]; p.set(k[0] + Math.cos(a) * R, k[1] + Math.sin(a * 2.3) * 1.6, k[2] + Math.sin(a) * R); e.set(0, -a, .42 + Math.sin(t * k[5] * .9 + k[4]) * .3); }
  },
  /* three marigolds on a thread, then a mango leaf */
  flag(g, x, y, z, ux, uz, i, o) {
    const p = (q, h) => [x + ux * q, y - h, z + uz * q]; if (o.gate) o = { ...o, style: S.glow };
    if (i % 2) for (const [k, c] of [[-1, C.leaf], [1, C.green]]) g.tri(p(0, 0), p(0, .84), p(k * .15, .22), c, { ...o, id: 144 + k }).tri(p(k * .15, .22), p(0, .84), p(k * .13, .5), c, { ...o, id: 144 + k }); else for (let j = 0; j < 3; j++) { const r = .17 - j * .015, h = .16 + j * .29, q = [0, 1, 2, 3, 4, 5].map(s => p(Math.cos(s / 6 * TAU) * r, h + Math.sin(s / 6 * TAU) * r)); for (let s = 1; s < 5; s++) g.tri(q[0], q[s + 1], q[s], (i / 2 + j) % 2 < 1 ? ORANGE : YELLOW, { ...o, id: 150 + j }); }
  },
  /* id 5 is the sky's own, so no ink is drawn round them up there */
  air: { n: 130, size: [.08, .16], fall: -1.2, wind: .5, sway: .8, spin: 1.4, make: [ORANGE, C.gold].map(c => g => g.quad([0, -1, 0], [.6, 0, 0], [0, 1, 0], [-.6, 0, 0], c, { ...FLAT, id: SOFT })) },
  beads: { a: ORANGE, b: YELLOW, glow: 0 },
  /* the last hour of sun, with a little smoke in it */
  mood: m => { const k = m.night ? .18 : (m.sky[0] >> 8 & 255) < 64 ? .5 : 1; /* violet skies keep their violet */ return { ...m, sun: [m.sun[0], m.sun[1] * (m.night ? 1 : .8)], light: mix(m.light, 0xffd796, .5 * k), shade: mix(m.shade, 0x8c4f6e, .35 * k), fog: mix(m.fog, 0xeaa56c, .5 * k), sky: [mix(m.sky[0], 0xd98a5c, .16 * k), mix(m.sky[1], 0xffb45e, .62 * k), mix(m.sky[2], 0xffc766, .75 * k)], cloud: [mix(m.cloud[0], 0xffe2a8, .7 * k), mix(m.cloud[1], 0xe08a5c, .6 * k)], clouds: m.clouds + .04, fogRange: [76, 400] }; },
  piece(g, r) { r() < .26 ? wheel(g) : ravan(g); },

  scrap: [ORANGE, C.red, C.gold, INK, C.white], burst: ['gold', 'red'], kill: 'thump', beat: 'dhol', skin: 0, fireworks: 5, sparks: [C.gold, ORANGE, C.red],
  dust: ['ochre', 'gold'],
  boss: {
    name: 'Ravan', down: 'जय हो!', wheel: [C.red, C.gold],
    hat(g) {
      for (let i = 0; i < 9; i++) { const a = (i - 4) * .29, x = Math.sin(a) * 5.1, y = .6 + Math.cos(a) * 5.3; g.rod([x * .25, 1.6, -.6], [x, y, .5], .08, C.wood, { seg: 3, keep: true }); g.at(x, y, .95 - Math.abs(i - 4) % 2 * .1, 0, .76); small(g); g.pop(); }
      const t = (y, r0, r1, h, c) => g.lathe(0, y, 0, [[r0, 0], [r1, h]], 12, c, { ...K, style: S.glow });
      t(1.5, 1.86, 2.05, .5, C.gold); t(2, 1.8, 1.6, .85, C.red); t(2.85, 1.78, 1.9, .28, 0xf09a1a); t(3.13, 1.35, 1.05, .6, C.red); t(3.73, 1.2, 1.28, .22, C.gold); t(3.95, .7, .85, .3, 0xf09a1a); t(4.25, .85, 0, .8, C.gold); for (let i = -2; i <= 2; i++) { const a = i * .5, s = Math.sin(a), c = Math.cos(a); g.tri([(s - .22 * c) * 2.03, 1.95, (c + .22 * s) * 2.03], [(s + .22 * c) * 2.03, 1.95, (c - .22 * s) * 2.03], [s * 1.86, 2.75, c * 1.86], C.gold, { ...K, style: S.glow }); }
    }
  }
};

/* one of the nine: a mask with fewer facets */
function small(g) {
  const o = id => ({ id, keep: true, style: S.glow }); fan(g, grow(face, .16), -.12, C.white, 20); fan(g, grow(crown, .16), -.12, C.white, 20, [0, .7]);
  g.quad([-.24, -.96, .2], [.24, -.96, .2], [.52, .1, .2], [-.52, .1, .2], HOT, o(24)).quad([-.52, .1, .2], [.52, .1, .2], [.4, .6, .2], [-.4, .6, .2], RED[0], o(24)); for (const k of [-1, 1]) { const q = [[k * .24, -.96, .2], [k * .4, -1, 0], [k * .9, .1, 0], [k * .52, .1, .2]], w = [[k * .52, .1, .2], [k * .9, .1, 0], [k * .64, .62, 0], [k * .4, .6, .2]]; g.quad(...q, RED[2], o(24)).quad(...w, RED[2], o(24)); }
  fan(g, crown, .22, C.gold, 28, [0, .7]); const d = (r, z, c, id) => fan(g, [0, 1, 2, 3, 4, 5, 6].map(i => [Math.cos(i / 7 * TAU) * r, .12 + Math.sin(i / 7 * TAU) * r]), z, c, id, [0, .12]); d(.38, .24, C.white, 40); d(.17, .27, INK, 44);
  for (const k of [-1, 1]) g.quad([k * .6, .7, .3], [k * .02, .38, .3], [k * .02, .22, .3], [k * .54, .5, .3], INK, o(48)); stroke(g, [[0, -.4, .1], [.45, -.58, .15], [.9, -.36, .05]], .29, INK, 48);
}

function roller(g, far) {
  const teal = far(0x18c4cf), blue = far(0x1d3fc0), rust = far(0xb8653a), o = { ...FLAT, both: false }, w = { ...o, id: 165 };
  for (const k of [-1, 1]) g.quad([k * .1, 0, .3], [k * .1, 0, .04], [k * .6, .14, .06], [k * .58, .14, .36], teal, w).quad([k * .1, 0, .04], [k * .1, 0, -.26], [k * .62, .12, -.24], [k * .6, .14, .06], blue, w).quad([k * .58, .14, .36], [k * .62, .12, -.24], [k * .84, .13, -.2], [k * .84, .15, .3], teal, w).quad([k * .84, .15, .3], [k * .84, .13, -.2], [k * 1.12, .1, -.16], [k * 1.2, .1, .1], blue, w);
  const ring = [[.13, .02], [0, -.13], [-.13, .02], [0, .11]]; for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[(i + 1) % 4]; g.tri([a[0], a[1], .2], [b[0], b[1], .2], [0, .04, .66], i === 1 || i === 0 ? rust : teal, { ...o, id: 160 }).tri([b[0], b[1], .2], [a[0], a[1], .2], [0, .02, -.4], rust, { ...o, id: 160 }); }
  g.tri([.05, .05, .6], [-.05, .05, .6], [0, 0, .84], INK, o).quad([.06, 0, -.3], [-.06, 0, -.3], [-.17, .02, -.82], [.17, .02, -.82], blue, o);
}

/* the effigy on the roof: barrel body in paper stripes, ten crowned faces in a row, bamboo behind */
function ravan(g) {
  const hoop = (y, r0, r1, h, c) => g.lathe(0, y, 0, [[r0, 0], [r1, h]], 9, c);
  g.box(0, 0, 0, 3, .4, 2.2, C.wood, { style: S.plank }); [[.4, 1.3, 1.5, .55, YELLOW], [.95, 1.5, 1.5, .55, C.red], [1.5, 1.5, 1.4, .55, C.green], [2.05, 1.4, 1.22, .5, YELLOW], [2.55, 1.22, 1.02, .5, C.rani], [3.05, 1.12, 1.12, .28, C.gold], [3.33, 1.02, 1.3, .5, C.red], [3.83, 1.3, 1.45, .45, YELLOW], [4.28, 1.45, 1.3, .4, C.red], [4.68, 1.3, .5, .35, C.green], [5.03, .46, .46, .3, C.gold]].forEach(a => hoop(...a));
  for (const k of [-1, 1]) { const p = t => [k * (1.25 + t * 1.6), 4.45 - t * .7 + t * t * .75, .1]; for (let i = 0; i < 4; i++) g.rod(p(i / 4), p((i + 1) / 4), .3 - i * .02, [C.red, YELLOW, C.green, C.gold][i], { seg: 6 }); g.ball(k * 2.95, 4.5, .1, .24, HOT, { seg: 6, rows: 4 }); g.rod([k * 1.4, 0, -2.3], [k * .3, 5, -1], .09, C.wood).rod([k * 2, 0, -1.6], [k * 1.2, 3.2, -1], .09, C.wood); }
  g.rod([-2.8, 5.75, -.35], [2.85, 5.75, -.35], .07, C.wood);
  for (const [x, s] of [[-2.7, .8], [-2.1, .88], [-1.5, .94], [-.95, 1], [.85, 1], [1.36, .95], [1.84, .9], [2.32, .85], [2.78, .8]]) { g.at(x, 5.3, -.15, 0, s * 1.12).lathe(0, 0, 0, [[.14, 0], [.29, .4], [.27, .78]], 6, HOT).lathe(0, .78, 0, [[.29, 0], [.33, .16], [0, .5]], 5, C.gold); for (const k of [-1, 1]) { const f = (a, b, c) => k > 0 ? g.tri(a, b, c, INK, { id: 170 }) : g.tri(a, c, b, INK, { id: 170 }); f([0, .4, .32], [k * .1, .2, .32], [k * .34, .4, .3]); f([k * .03, .56, .32], [k * .2, .6, .32], [k * .2, .7, .32]); } g.pop(); }
  g.lathe(0, 5.25, .25, [[.3, 0], [.62, .5], [.72, 1], [.58, 1.4]], 10, HOT).lathe(0, 6.6, .25, [[.66, 0], [.78, .32]], 10, C.gold).lathe(0, 6.92, .25, [[.6, 0], [.5, .4]], 10, C.red).lathe(0, 7.32, .25, [[.62, 0], [.58, .16], [.24, .5], [.1, .9], [0, 1.35]], 8, C.gold);
  g.at(0, 6.02, .72, 0, .85); stroke(g, TASH, .22, INK, 48, 0, { style: 0, keep: false }); g.pop(); for (const k of [-1, 1]) g.rod([k * .5, 6.52, .85], [k * .08, 6.3, 1], .06, INK);
}

/* the mela's big wheel */
function wheel(g) {
  const R = 2.75, Y = 3.95, n = 10, p = (a, r, z) => [Math.cos(a) * r, Y + Math.sin(a) * r, z];
  for (const z of [-.5, .5]) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; g.rod(p(a, R, z), p(b, R, z), .08, i % 2 ? C.gold : C.red, { seg: 4 }); if (i % 2) g.rod(p(a, 0, z), p(a, R, z), .05, C.white, { seg: 3 }); } for (const k of [-1, 1]) g.rod([k * 1.5, 0, z * 1.8], [0, Y, z * 1.5], .12, C.teal, { seg: 4 }); }
  g.rod([0, Y, -.9], [0, Y, .9], .22, C.gold, { seg: 8, cap: true });
  for (let i = 0; i < n; i++) { const [x, y] = p((i + .5) / n * TAU, R * .96, 0), c = [C.rani, C.gold, C.green, C.red, C.teal][i % 5]; g.box(x, y - .55, 0, .62, .3, .8, c).quad([x - .42, y - .02, .45], [x + .42, y - .02, .45], [x, y + .22, 0], [x, y + .22, 0], c, { both: true }).rod([x, y - .3, 0], [x, y + .2, 0], .04, INK, { seg: 3 }); }
}
