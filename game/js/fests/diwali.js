/* Diwali: the city of a million lights, like Johari Bazaar and MI Road that week. The enemies are crackers. */
import { S } from '../mesh.js';
import { TAU } from '../core.js';
import { C, K, INK, HOT, FLAT, eye, turban, mix } from '../parts.js';
import { SOFT, fan, grow, flip } from './shapes.js';

const ORANGE = 0xff8a1a, TEAL = 0x14b8b4, ROSE = 0xff4f9a, LAMP = 0xffd46a, GLOW = { keep: true, style: S.glow };

const round = (r, n, x = 0, y = 0, q = r) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = i % 2 ? q : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });

/* one blade of the chakri, standing up from the hub with its tip bent to the right */
const BLADE = [[.34, .2], [.3, .62], [.44, .9], [.8, 1.06], [.4, 1.24], [-.02, 1.22], [-.3, 1], [-.44, .62], [-.4, .2]], FOLD = [[.34, .2], [.3, .62], [.44, .9], [.8, 1.06], [.12, .98], [-.06, .62], [-.02, .2]];
const turn = (p, q) => p.map(([x, y]) => q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x]);
/* one rocket: tube with a cone, and its fin on the outside */
const TUBE = [[.03, -1.15], [1.13, -1.15], [1.13, .78], [.03, .78]], CONE = [[-.02, .78], [1.28, .78], [.58, 1.95]], FIN = [[1.13, -.2], [1.13, -1.1], [1.85, -1.5], [1.72, -.75]], PIPE = [[.38, -1.55], [.78, -1.55], [.78, -1.15], [.38, -1.15]];

export default {
  id: 'diwali', name: 'Diwali', hi: 'दिवाली', greet: 'Happy Diwali',
  words: { one: 'cracker', many: 'crackers', do: 'pop', done: 'popped', hit: 'Phataak!', line: 'Kaata!' },
  icon: '<path class="tail" d="M24 53v8M24 67v5M15 56l-4 6M33 56l4 6"/><path class="face" d="M32.1 19.6Q31 10.8 39.1 7.3Q16.6 0.2 16.3 16.4L16.6 18.9Q7.8 20 4.3 11.9Q-2.8 34.4 13.4 34.7L15.9 34.4Q17 43.2 8.9 46.7Q31.4 53.8 31.7 37.6L31.4 35.1Q40.2 34 43.7 42.1Q50.8 19.6 34.6 19.3z"/>', spar: '<circle class="hub" cx="24" cy="27" r="13"/>',

  foes: {
    kite(g) {
      for (let q = 0; q < 4; q++) { const t = p => turn(p, q), c = q % 2 ? TEAL : ORANGE; fan(g, grow(t(BLADE), .15), -.16, C.white, 20, t([[-.08, .8]])[0]); fan(g, t(BLADE), 0, c, 24 + q * 4, t([[-.08, .8]])[0]); fan(g, t(FOLD), .02, mix(c, INK, .3), 24 + q * 4, t([[.14, .75]])[0]); }
      fan(g, round(.58, 12), .08, C.gold, 48); eye(g, 0, 0, .12, .4); g.rod([-.46, .5, .14], [-.03, .24, .2], .075, INK, K).rod([.46, .5, .14], [.03, .24, .2], .075, INK, K);
    },
    fighter(g) {
      for (const k of [1, -1]) {
        const m = p => k > 0 ? p : flip(p), c = k > 0 ? ORANGE : HOT, x = k * .58; for (const p of [TUBE, CONE, FIN, PIPE]) fan(g, m(grow(p, .17)), -.16, C.white, 20, m([p.reduce((a, b) => [a[0] + b[0] / p.length, a[1] + b[1] / p.length], [0, 0])])[0]);
        const q = (a, b, y0, y1, z, col, id) => g.quad([Math.min(k * a, k * b), y0, z], [Math.max(k * a, k * b), y0, z], [Math.max(k * a, k * b), y1, z], [Math.min(k * a, k * b), y1, z], col, { ...GLOW, id });
        fan(g, m(FIN), -.04, mix(HOT, INK, .15), 52, [k * 1.42, -.9]); q(.38, .78, -1.55, -1.15, 0, mix(HOT, INK, .35), 56); q(.03, 1.13, -1.15, .78, .1, c, 60); q(.85, 1.13, -1.15, .78, .12, mix(c, INK, .3), 60); q(.03, .22, -1.15, .78, .12, mix(c, C.white, .3), 60);
        for (const y of [-1.02, .56]) q(-.0, 1.18, y, y + .24, .16, C.gold, 64 + (y > 0 ? 4 : 0)); g.tri([Math.min(k * -.02, k * 1.28), .78, .12], [Math.max(k * -.02, k * 1.28), .78, .12], [x, 1.95, .12], c, { ...GLOW, id: 72 }); g.tri([k * .9, .78, .14], [k * 1.28, .78, .14], [x, 1.95, .14], mix(c, INK, .3), { ...GLOW, id: 72 });
        eye(g, x, .08, .2, .37); g.rod([k * 1.04, .55, .24], [k * .14, .27, .3], .09, C.white, K);
      }
      fan(g, [[-.78, -.32], [-.5, -.74], [.5, -.74], [.78, -.32], [0, -.42]], .2, INK, 80, [0, -.55]); for (let i = -2; i <= 2; i++) g.tri([i * .24 - .12, -.38 - Math.abs(i) % 2 * .01, .24], [i * .24 + .12, -.38, .24], [i * .24, -.64, .24], C.white, GLOW);
    },
    /* a fat red cracker with a lit fuse; its eye looks over the brass disc */
    shield(g) {
      const at = [0, .48], edge = round(1.44, 16, ...at, 1.32), fuse = [[.75, 1.5], [1.02, 1.42], [1.24, 2.1], [.98, 2.18]]; fan(g, grow(edge, .17), -.16, C.white, 20, at); fan(g, grow(fuse, .13), -.16, C.white, 20, [1, 1.8]); fan(g, round(.52, 10, 1.14, 2.24), -.16, C.white, 20, [1.14, 2.24]);
      fan(g, edge, 0, C.gold, 84, at); fan(g, round(1.24, 16, ...at), .08, HOT, 88, at); fan(g, fuse, -.05, INK, 90, [1, 1.8]); fan(g, round(.4, 10, 1.14, 2.24, .2), .02, 0xffe14a, 92, [1.14, 2.24]); eye(g, 0, 1.3, .3, .32); g.rod([-.56, 1.72, .32], [-.03, 1.52, .36], .075, INK, K).rod([.56, 1.72, .32], [.03, 1.52, .36], .075, INK, K);
    }
  },
  tail: { n: 5, big: 7, make(g) { fan(g, round(.24, 8, 0, 0, .08), 0, 0xffe14a, 130, [0, 0], FLAT); } },
  /* a gold safa with a plume */
  hat(g, y, r) { turban(g, y, r, 0xffc02e); for (const [k, c] of [[-1, C.teal], [0, C.rani], [1, C.teal]]) g.tri([k * .16 * r - .1 * r, y + r * .62, r * 1.02], [k * .16 * r + .1 * r, y + r * .62, r * 1.02], [k * .5 * r, y + r * (1.75 - Math.abs(k) * .25), r * .8], c, K); },

  /* Paper sky lanterns. They swell as they lift off and shrink as they drift out of sight, so none pops in or out. */
  sky: {
    make: [[0xffb03a, 0xffdf8a], [0xff8a3a, 0xffd06a], [0xff6f5a, 0xffc06a], [0xffc24a, 0xffeaa0], [0xff7a8a, 0xffc88a]].map(([c, l]) => g => { const o = id => ({ style: S.glow, keep: true, id }); g.lathe(0, 0, 0, [[.4, -.62], [.46, -.38]], 8, l, o(100)).lathe(0, 0, 0, [[.46, -.38], [.6, .2], [.5, .56], [.22, .74], [0, .78]], 8, c, o(104)).lathe(0, 0, 0, [[0, -.56], [.38, -.56]], 5, 0xfff3c4, o(108)); }),
    move(k, t, p, e) { const u = (t * .014 * k[5] + k[4] * .37) % 1; k[6] ??= k[3]; k[3] = k[6] * .8 * Math.min(1, u * 9, (1 - u) * 6); p.set(k[0] + Math.sin(t * .23 + k[4]) * 2.4, k[1] - 2 + u * 34, k[2] + Math.cos(t * .19 + k[4] * 2) * 2.4); e.set(Math.sin(t * .8 * k[5] + k[4]) * .13, k[4], Math.sin(t * .67 + k[4] * 3) * .13); }
  },
  /* a paper lantern, a bulb, three marigolds, a bulb */
  flag(g, x, y, z, ux, uz, i, o) {
    const p = (q, h) => [x + ux * q, y - h, z + uz * q], lit = { ...o, style: S.glow }, disc = (n, r, h, c, id, a = 0, w = o) => { const q = Array.from({ length: n }, (_, s) => p(Math.cos((s + a) / n * TAU) * r, h + Math.sin((s + a) / n * TAU) * r)); for (let s = 1; s < n - 1; s++) g.tri(q[0], q[s + 1], q[s], c, { ...w, id }); };
    if (i % 2) disc(6, .15, .24, LAMP, 112, 0, lit); else if (i % 4) for (let j = 0; j < 3; j++) disc(5, .16, .16 + j * .27, j % 2 ? C.gold : ORANGE, 116 + j, .25, o.gate ? lit : o); else { const c = [ROSE, ORANGE, 0x2fc48a][(i >> 2) % 3]; g.quad(p(-.2, .55), p(.2, .55), p(.3, .3), p(-.3, .3), c, { ...lit, id: 120 }).quad(p(-.3, .3), p(.3, .3), p(.17, .06), p(-.17, .06), LAMP, { ...lit, id: 122 }); for (const k of [-1, 0, 1]) g.tri(p(k * .12 - .05, .55), p(k * .12, .85), p(k * .12 + .05, .55), c, { ...lit, id: 124 }); }
  },
  /* id 5 is the sky's own, so no ink is drawn round them up there */
  air: { n: 110, size: [.05, .1], fall: .7, wind: .2, sway: .7, spin: 2, make: [C.gold, 0xffe9a0].map(c => g => g.quad([0, -1, 0], [.45, 0, 0], [0, 1, 0], [-.45, 0, 0], c, { ...FLAT, id: SOFT })) },
  beads: { a: 0xffcf4a, b: 0xff9a2a, glow: 1 },
  /* an hour after sunset: each level keeps a little of its own colour, the lamps do the rest */
  mood(m) {
    if (m.night) return { ...m, sky: [m.sky[0], mix(m.sky[1], 0x4a2a78, .4), mix(m.sky[2], 0xd0608a, .4)] }; const k = (m.sky[1] >> 16) > (m.sky[1] & 255) ? .13 : 0; /* orange skies need more blue, or they turn brown */
    return { ...m, light: mix(m.light, 0xcbd0ff, .85), shade: mix(m.shade, 0x54468c, .7), fog: mix(m.fog, 0x4a3a86, .68), paper: 0xc4bede, sky: [mix(m.sky[0], 0x17124a, .72 + k), mix(m.sky[1], 0x3a2a80, .62 + k), mix(m.sky[2], 0xc4568c, .55)], cloud: [mix(m.cloud[0], 0x6a589e, .66), mix(m.cloud[1], 0x3a2f78, .7)], sunCol: 0xfff4d6, night: true, fogRange: [86, 425] };
  },
  piece(g, r) { r() < .26 ? gifts(g) : gateway(g); },

  scrap: [C.gold, C.rani, ORANGE, C.green, C.white], burst: ['gold', 'rani'], kill: 'crack', beat: 'sparkle', skin: 0, fireworks: 1.3, sparks: [0xffc83a, ROSE, 0x4fe0a8],
  dust: ['gold', 'rani'],
  boss: {
    name: 'Chakri', down: 'शुभ दीपावली!', wheel: [ORANGE, TEAL],
    hat(g) {
      /* strips of cloth that climb and twist round the head */
      const P = [[1.75, 1.35], [2.45, 1.75], [2.75, 2.5], [2.45, 3.4], [1.6, 4.1], [.5, 4.45]], n = 12, at = (i, j) => { const a = (i + j * .55) / n * TAU, [r, y] = P[j]; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) g.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), i % 2 ? 0xffc02e : 0xf08c1a, { ...GLOW, id: 140 + i % 4 * 3 }); g.ball(0, 4.45, 0, .55, C.rani, { seg: 8, rows: 4, keep: true });
      const lamp = i => { const a = (i - 5) * .275; return [Math.sin(a) * 3.62, 1.9 + Math.cos(a) * 3.5, .9]; }; for (let i = 0; i < 11; i++) { const [x, y, z] = lamp(i); if (i) g.rod(lamp(i - 1), lamp(i), .1, C.gold, { ...GLOW, seg: 3 }); g.ball(x, y, z, .38, C.white, { seg: 6, rows: 4, ...GLOW }); fan(g, round(.52, 8, x, y), z - .1, C.gold, 156, [x, y]); }
      fan(g, round(.62, 10, 0, 2.3, .46), 2.95, C.rani, 160, [0, 2.3]); fan(g, round(.26, 6, 0, 2.3), 3, LAMP, 164, [0, 2.3]);
    }
  }
};

/* a lit bazaar gateway: three cusped arches one behind the other, bulbs on every edge */
function gateway(g) {
  const arch = (W, H, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, r = 1 - .12 * Math.abs(Math.sin(a * 4)); return [-Math.cos(a) * W * r, H - W + Math.pow(Math.sin(a), .75) * W * r * 1.12]; });
  const bulb = (x, y, z, c = LAMP, r = .12) => g.quad([x - r, y, z], [x - r * .5, y - r, z], [x + r * .5, y - r, z], [x + r, y, z], c, { ...GLOW, id: 170 }).quad([x + r, y, z], [x + r * .5, y + r, z], [x - r * .5, y + r, z], [x - r, y, z], c, { ...GLOW, id: 170 });
  [[2.05, 5.7, .55, 7, C.rani, LAMP], [1.62, 5.05, .15, 5.7, 0xe06a1c, 0xfff0b8, S.glow], [1.22, 4.4, -.25, 5, 0x0f7f96, LAMP, S.glow]].forEach(([W, H, z, top, c, l, style = 0], k) => {
    const p = arch(W, H), out = k ? W + .5 : 2.9; for (let i = 0; i < 16; i++) { const [a, b] = [p[i], p[i + 1]]; g.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], top, z], [a[0], top, z], c, { id: 174 + k, both: true, style }); if (i) bulb(a[0], a[1], z + .06, l); }
    for (const s of [-1, 1]) { const x0 = Math.min(s * W, s * out), x1 = Math.max(s * W, s * out); g.quad([x0, 0, z], [x1, 0, z], [x1, top, z], [x0, top, z], c, { id: 174 + k, both: true, style }); for (let y = .5; y < H - W; y += .55) bulb(s * W, y, z + .06, l); }
  });
  for (const s of [-1, 1]) { g.box(s * 2.62, 0, .1, .62, 7, .7, C.cream); for (let y = .6; y < 7; y += .75) bulb(s * 2.62, y, .5, y % 1.5 < .75 ? ROSE : LAMP, .15); g.lathe(s * 2.62, 7.3, .1, [[.4, 0], [.42, .2], [.1, .5], [0, .8]], 8, C.gold); fan(g, round(.52, 12, s * 1.62, 5.95, .34), .62, LAMP, 180, [s * 1.62, 5.95]); fan(g, round(.26, 8, s * 1.62, 5.95), .66, ROSE, 182, [s * 1.62, 5.95]); }
  g.box(0, 7, .1, 6, .3, .9, C.gold); g.quad([-1.5, 7.3, .3], [1.5, 7.3, .3], [.9, 7.9, .3], [-.9, 7.9, .3], C.rani, { both: true }); g.lathe(0, 7.85, .1, [[.5, 0], [.55, .2], [.15, .55], [0, .95]], 8, C.gold); for (let i = -6; i <= 6; i++) bulb(i * .46, 7.15, .58, i % 2 ? LAMP : ROSE, .13); fan(g, round(.62, 12, 0, 6.35, .42), .62, ORANGE, 184, [0, 6.35]); fan(g, round(.32, 8, 0, 6.35), .66, LAMP, 186, [0, 6.35]);
}

/* the family's pile of presents, and on top the box every house gets: soan papdi */
function gifts(g) {
  const box = (y, w, h, d, c, r, yaw) => { g.at(0, y, 0, yaw).box(0, 0, 0, w, h, d, c).box(0, -.0, 0, .34, h + .03, d + .06, r).box(0, h * .5 - .14, 0, w + .06, .28, d + .06, r); g.pop(); };
  box(0, 4, 1.5, 3, C.rani, C.gold, .12); box(1.5, 3.4, 1.25, 2.6, C.green, C.white, -.16); box(2.75, 2.9, 1.05, 2.2, C.violet, LAMP, .1);
  g.at(0, 3.8, .1, -.05); g.box(0, 0, 0, 3.3, 2.1, .9, ORANGE, { keep: true }); const z = .47; g.quad([-1.65, 0, z], [1.65, 0, z], [1.65, 2.1, z], [-1.65, 2.1, z], ORANGE, GLOW).quad([-1.65, 0, z + .01], [1.65, 0, z + .01], [1.65, .6, z + .01], [-1.65, 1.25, z + .01], C.gold, GLOW).quad([-1.65, 1.82, z + .01], [1.65, 1.82, z + .01], [1.65, 2.1, z + .01], [-1.65, 2.1, z + .01], C.red, GLOW); const flat = (p, d, c, id) => g.quad(...p.map(q => [...q, z + d]), c, { ...GLOW, id });
  fan(g, round(1.18, 14, 0, .42).map(([x, y]) => [x, .42 + (y - .42) * .24]), z + .02, C.cream, 190, [0, .42]);
  for (const [x, y] of [[-.86, .38], [0, .38], [-.43, .96]]) { flat([[x, y], [x + .62, y], [x + .62, y + .46], [x, y + .46]], .04, 0xffdc8e, 194); flat([[x + .62, y], [x + .82, y + .14], [x + .82, y + .58], [x + .62, y + .46]], .04, 0xdf9f48, 196); flat([[x, y + .46], [x + .62, y + .46], [x + .82, y + .58], [x + .2, y + .58]], .04, 0xfff3cf, 198); for (const h of [.12, .27]) flat([[x + .06, y + h], [x + .54, y + h], [x + .54, y + h + .05], [x + .06, y + h + .05]], .05, 0xe9b45c, 194); for (const q of [.26, .5]) flat([[x + q, y + .49], [x + q + .1, y + .49], [x + q + .13, y + .55], [x + q + .03, y + .55]], .05, 0x4f9a3c, 198); }
  g.pop();
  for (const k of [-1, 1]) g.tri([0, 5.9, .1], [k * 1, 6.7, .1], [k * 1.05, 5.95, .1], C.red, { both: true }); g.ball(0, 6.05, .1, .24, C.gold, { seg: 6, rows: 4 });
}
