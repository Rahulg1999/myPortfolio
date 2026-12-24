/* New Year: the rooftops just after midnight. Foil balloons, a disco ball, and one uncle who wants to sleep. */
import { S } from '../mesh.js';
import { C, K, INK, mix, eye } from '../parts.js';
import { TAU } from '../core.js';
import { SOFT, G, flat, flip, disc, rim, brow, star } from './shapes.js';
import { folded } from './christmas.js';

const MAG = 0xff2f9e, CYAN = 0x22cdee, VIO = 0x9a3df5, SILVER = [0xdfe3f6, 0xa9afd2, 0x7b81b0], FACE = 0xffefc4;
const deep = (c, p) => [16, 8, 0].reduce((n, q) => n | Math.round(((c >> q & 255) / 255) ** p * 255) << q, 0);
/* mirror ball: loose tiles on a dark ball, all one id, so far away it turns silver and not black. a, b: how far round it goes */
const mirror = (g, x, y, z, r, cols, rows, a, b, deep, id, o = G) => { const at = (i, j) => { const e = a + (b - a) * i / cols, f = -TAU / 4 + TAU / 2 * j / rows; return [x + Math.sin(e) * Math.cos(f) * r, y + Math.sin(f) * r, z + Math.cos(e) * Math.cos(f) * r * deep]; }; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const t = .06, k = (i * 5 + j * 3 + i * j) % 7, c = SILVER[j > rows / 2 && i < cols * .6 ? k % 2 : j < rows * .35 ? 1 + k % 2 : k % 3]; g.quad(at(i + t, j + t), at(i + 1 - t, j + t), at(i + 1 - t, j + 1 - t), at(i + t, j + 1 - t), c, { ...o, id }); } };
/* foil star with soft tips; each fold takes its own tone */
const foil = R => star(0, 0, R, .55).flatMap(([x, y], i) => i % 2 ? [[x, y]] : [.09, -.09].map(d => [x * .97 + y * d, y * .97 - x * d]));
const party = (g, y, r, n) => { const at = (i, j) => { const a = (i + j * .8) / n * TAU, q = r * .92 * (1 - j / 3 * .94); return [Math.cos(a) * q, y + r * 2 * j / 3, Math.sin(a) * q]; }; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) g.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), i % 2 ? CYAN : VIO, { ...K, id: 230 + i % 2 }); g.lathe(0, y, 0, [[r * .9, -.08 * r], [r * 1.04, 0], [r * .9, .1 * r]], n, C.gold, K).ball(0, y + r * 2.08, 0, r * .3, MAG, { seg: 7, rows: 4, flute: .16, lobes: 7, keep: true }); };
/* a loudspeaker with its cones on the front */
const speaker = (g, x, y, z, w, h, d, n, o) => { g.box(x, y, z, w, h, d, 0x3a2858, o); const r = Math.min(w * .4, h / n * .42), f = z + d / 2 + .02; for (let i = 0; i < n; i++) { const c = y + h * (i + .5) / n; [[r, i % 2 ? CYAN : MAG, 232], [r * .8, 0x1d1230, 233], [r * .34, C.steel, 234]].forEach(([q, col, id], k) => flat(g, disc(x, c, q, 10), f + k * .02, col, id)); } };
const SEG = [[0, 1, 1, 1], [1, .5, 1, 1], [1, 0, 1, .5], [0, 0, 1, 0], [0, 0, 0, .5], [0, .5, 0, 1], [0, .5, 1, .5]], DIGIT = { 0: [0, 1, 2, 3, 4, 5], 1: [1, 2], 2: [0, 1, 6, 4, 3] };
const digits = (g, text, x, y, z, h, c) => { for (const t of text) { if (t === ':') { for (const q of [.3, .7]) flat(g, [[x, y + h * q - .05], [x + .1, y + h * q - .05], [x + .1, y + h * q + .05], [x, y + h * q + .05]], z, c, 235); x += h * .3; continue; } const w = h * .5, e = h * .07; for (const i of DIGIT[t]) { const [a, b, p, q] = SEG[i]; flat(g, [[x + Math.min(a, p) * w - e, y + Math.min(b, q) * h - e], [x + Math.max(a, p) * w + e, y + Math.min(b, q) * h - e], [x + Math.max(a, p) * w + e, y + Math.max(b, q) * h + e], [x + Math.min(a, p) * w - e, y + Math.max(b, q) * h + e]], z, c, 235); } x += h * .78; } };

function stand(g) {
  g.box(0, 0, 0, 5.8, .5, 2.6, 0x4a357e); flat(g, [[-2.8, .16], [2.8, .16], [2.8, .34], [-2.8, .34]], 1.32, CYAN, 236);
  for (const k of [-1, 1]) { speaker(g, k * 2.15, .5, -.1, 1.35, 4.1, 1.3, 3); g.rod([k * 2.15, 4.6, -.1], [k * 2.15, 6.9, -.1], .09, C.steel); }
  g.rod([-2.35, 6.8, -.1], [2.35, 6.8, -.1], .1, C.steel).rod([0, 6.8, -.1], [0, 6.5, -.1], .04, C.ink); mirror(g, 0, 5.85, -.1, .68, 9, 5, 0, TAU, 1, 237, { style: S.glow }); g.ball(0, 5.85, -.1, .64, 0x4c4f7c, { seg: 9, rows: 5, style: S.glow, id: 237 });
  /* midnight, on a lit board */
  g.box(0, 3.75, -.3, 2.7, 1.2, .24, 0x1d1230); digits(g, '12:00', -1.02, 3.98, -.14, .74, CYAN);
  /* the DJ and his desk */
  g.box(0, .5, .6, 2.6, 1.15, .9, MAG); for (let i = 0; i < 5; i++) g.tri([-1.2 + i * .48, .62, 1.07], [-.72 + i * .48, .62, 1.07], [-.96 + i * .48, 1.5, 1.07], i % 2 ? CYAN : C.gold, { style: S.glow }); for (const k of [-1, 1]) g.cyl(k * .75, 1.65, .6, .38, .38, .08, 10, C.ink, { top: C.steel, noBottom: true });
  g.lathe(0, 1.2, -.15, [[.42, 0], [.5, .6], [.4, 1.1], [.16, 1.3]], 8, C.gold).ball(0, 2.78, -.15, .36, 0xb9774a, { seg: 8, rows: 5 }).lathe(0, 2.88, -.15, [[.34, 0], [.46, .12], [.4, .3], [0, .42]], 8, C.teal).box(0, 2.76, .16, .56, .14, .1, C.ink);
  for (const k of [-1, 1]) g.box(k * .4, 2.62, -.15, .14, .3, .26, C.ink); g.rod([.4, 2.25, -.15], [.95, 3.15, 0], .13, C.gold, { seg: 5 }).ball(1, 3.28, 0, .15, 0xb9774a, { seg: 5, rows: 3 }).rod([-.4, 2.25, -.15], [-.75, 1.75, .5], .13, C.gold, { seg: 5 });
}
function uncle(g) {
  speaker(g, 1.45, 0, -.2, 2.3, 5.8, 1.7, 3); /* and the noise coming out of it */
  for (let q = 0; q < 2; q++) for (let i = 0; i < 4; i++) { const p = (a, r) => [.25 - Math.cos(a) * r, 4.6 + Math.sin(a) * r, .4], a = -.7 + i * .35, r = .55 + q * .5; g.quad(p(a, r), p(a + .35, r), p(a + .35, r + .16), p(a, r + .16), C.gold, { style: S.glow, both: true, id: 238 }); }
  g.at(-1.45, 0, .3, .25, 1.75);
  for (const k of [-1, 1]) { for (const z of [-.4, .35]) g.rod([k * .5, 0, z], [k * .42, .75, z], .06, C.cream); g.box(k * .56, 1.15, -.05, .12, .08, .85, C.cream).box(k * .22, 0, .62, .24, .14, .42, C.ink).cyl(k * .22, .1, .55, .15, .17, .75, 6, C.white); }
  g.box(0, .72, 0, 1.1, .1, 1, C.cream).box(0, .8, -.48, 1.1, 1.35, .1, C.cream);
  /* shawl, wool cap, and a face like thunder */
  g.lathe(0, .78, .02, [[.52, 0], [.62, .18], [.5, .7], [.24, 1.02]], 9, 0x8c2f3c).lathe(0, .86, .02, [[.61, 0], [.63, .14]], 9, C.gold).ball(0, 2.04, .06, .33, 0xc98a5a, { seg: 9, rows: 6 }).lathe(0, 2.1, .03, [[.36, 0], [.38, .12], [.27, .32], [0, .4]], 9, 0x6b4a34).ball(0, 2.52, .03, .09, C.gold, { seg: 5, rows: 3 }).ball(0, 2, .4, .08, 0xb87448, { seg: 5, rows: 3 });
  for (const k of [-1, 1]) g.rod([k * .04, 2.08, .4], [k * .26, 2.2, .32], .045, C.ink).rod([0, 1.92, .4], [k * .24, 1.84, .34], .065, C.white, { r1: .02 }).rod([k * .46, 1.4, .1], [k * .58, 1.78, .16], .13, 0x8c2f3c, { seg: 5 }).ball(k * .43, 2.02, .1, .15, 0xc98a5a, { seg: 5, rows: 3 });
  g.pop();
}

const HEART = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [.062 * 16 * Math.sin(a) ** 3, .062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
const string = (g, y, c) => g.rod([0, y, 0], [.12, y - 1.3, 0], .03, c, { seg: 3, id: 239, style: S.glow });

/* an orange evening pulled into the night comes out angry red, so those skies take extra violet */
const cool = m => ({ ...m, sky: m.sky.map(c => (c >> 16 & 255) - (c & 255) > 40 ? mix(c, 0x4b2f9a, .5) : c), fog: mix(m.fog, 0x4a3a80, .2) });

export default {
  id: 'newyear', name: 'New Year', hi: 'नया साल', greet: 'Happy New Year',
  words: { one: 'balloon', many: 'balloons', do: 'pop', done: 'popped', hit: 'Pop!', line: 'Dhamaal!' },
  icon: '<path class="tail" d="M24 42l-4 6h8zM24 48q6 5 0 10t0 10"/><path class="face" d="M24 4.5L32.5 16.3 46.4 20.7 37.8 32.5 37.8 47 24 42.5 10.2 47 10.2 32.5 1.6 20.7 15.5 16.3z"/>', spar: '<path class="spar" d="M23 11l-4 7"/>',

  foes: {
    kite(g) {
      const p = foil(1.21), knot = [[-.08, -.6], [-.26, -1.08], [.26, -1.08], [.08, -.6]], m = [0, 0, .32]; rim(g, [p, knot], .17); flat(g, knot, -.05, 0x5c17ac, 240);
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], t = Math.atan2(a[1] + b[1], a[0] + b[0]), n = [a[1] - b[1], b[0] - a[0]], l = (n[0] * .55 - n[1] * .83) / Math.hypot(...n) * -1; g.tri(m, [...a, 0], [...b, 0], l < -.55 ? 0xc284ff : l < .35 ? VIO : 0x6118b4, { ...G, id: 241 }); });
      flat(g, [[-.1, 1.02], [-.02, 1.02], [-.16, .62], [-.26, .62]], .2, 0xf0dcff, 241); eye(g, 0, -.04, .36, .36); brow(g, .16, .44, 1, 241);
    },
    fighter(g) {
      const f = [[.06, -.04], [.34, -.5], [1.12, -.52], [1.5, .02], [2.3, .74], [1.72, .6], [1.62, 1.04], [1.16, .54], [.92, .82], [.6, .4], [.06, .26]], lens = [[.24, -.04], [.44, -.34], [1.04, -.36], [1.32, .04], [1.44, .34], [.26, .14]], cap = [[-.22, 1.3], [.22, 1.3], [.18, 1.66], [-.18, 1.66]];
      rim(g, [disc(0, -.1, 1.5, 18), f, flip(f), cap], .22); flat(g, cap, 0, C.steel, 242); flat(g, disc(0, -.1, 1.5, 18), -.05, 0x4c4f7c, 243); mirror(g, 0, -.1, 0, 1.5, 9, 8, -TAU / 4, TAU / 4, .22, 243);
      for (const q of [p => p, flip]) { flat(g, q(f), .4, MAG, 244, q([[1, .06]])[0]); flat(g, q(lens), .42, 0x8df0ff, 245); }
      for (const k of [-1, 1]) { eye(g, k * .78, -.06, .45, .32); g.quad([k * .14, .02, .56], [k * .16, .24, .56], [k * 1.34, .56, .56], [k * 1.36, .34, .56], C.white, { ...G, id: 246 }); }
      flat(g, [[-.74, -.78], [.74, -.78], [.42, -1.24], [-.42, -1.24]], .42, INK, 247); for (let i = -2; i <= 2; i++) g.tri([i * .27 - .13, -.78, .45], [i * .27 + .13, -.78, .45], [i * .24, -1.1, .45], C.white, { ...G, id: 247 });
    },
    /* five to twelve on an alarm clock */
    shield(g) {
      const bell = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * TAU / 2 - .66; return [.92 + Math.cos(a) * .44, 1.4 + Math.sin(a) * .44]; }), foot = [[.62, -1], [1, -.8], [1.18, -1.32], [.92, -1.38]], at = (a, r) => [Math.sin(a) * r, .2 + Math.cos(a) * r];
      rim(g, [disc(0, .2, 1.36, 16), bell, flip(bell), foot, flip(foot)], .17); for (const q of [p => p, flip]) { flat(g, q([[.6, 1.1], [.74, 1], [.98, 1.42], [.86, 1.48]]), -.02, INK, 247); flat(g, q(bell), 0, MAG, 248); flat(g, q(foot), 0, VIO, 249); }
      flat(g, disc(0, .2, 1.36, 16), -.3, 0x0c6f9c, 250); flat(g, disc(0, .2, 1.36, 16), .2, 0x1198cc, 250); flat(g, disc(0, .2, 1.12, 16), .24, FACE, 251);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, w = .05; g.quad([...at(a - w, .92), .26], [...at(a + w, .92), .26], [...at(a + w, 1.06), .26], [...at(a - w, 1.06), .26], INK, { ...G, id: 251 }); }
      flat(g, [at(-.62, .5), at(-.46, .5), at(-.44, 1.08), at(-.54, 1.08)], .28, 0xe0203a, 251); eye(g, 0, 1.12, .6, .3); brow(g, 1.28, .68, .8, 251);
    }
  },
  /* a curl of gift ribbon */
  tail: { n: 5, big: 6, make(g) { const p = i => [Math.sin(i / 4 * TAU) * .17, .22 - i * .11, Math.cos(i / 4 * TAU) * .1]; for (let i = 0; i < 4; i++) { const [a, b, c] = p(i), [d, e, f] = p(i + 1); g.quad([a - .08, b - .06, c], [d - .08, e - .06, f], [d + .08, e + .06, f], [a + .08, b + .06, c], i % 2 ? CYAN : MAG, { ...G, both: true, id: 252 }); } } },
  hat(g, y, r) { party(g, y - r * .05, r, 8); },

  /* round, heart and star balloons let go from the roofs. They climb all the time and start again below */
  sky: {
    make: [0xff7f9f, 0xff5f8f, 0xffd35a, 0x6fdcf0, 0xb28cff].map((c, i) => (g, far) => { const o = { style: S.glow, both: true, id: 208 }; if (i === 2) { folded(g, 0, 0, 0, 1, .3, far(c), far(0xfff0b0), { style: S.glow }); string(g, -.4, far(C.white)); } else if (i % 3 === 1) { const h = HEART; for (const s of [1, -1]) h.forEach((a, n) => { const b = h[(n + 1) % 14]; g.tri([0, .15, .3 * s], [...a, 0], [...b, 0], far(a[0] + a[1] < .1 ? c : mix(c, C.white, .35)), { style: S.glow, id: 208 }); }); string(g, -.95, far(C.white)); } else { g.ball(0, 0, 0, .85, far(c), { seg: 8, rows: 4, squash: 1.15, style: S.glow }); string(g, -.95, far(C.white)); } }),
    move(k, t, p, e) { const a = t * k[5] * .6 + k[4]; p.set(k[0] + Math.sin(a) * 2, k[1] - 14 + (t * k[5] * 1.5 + k[4] * 7) % 58, k[2] + Math.cos(a * .8) * 2); e.set(0, k[4] + Math.sin(a * .7) * .8, Math.sin(a * 1.5) * .12); }
  },
  /* star, party hat, paper fan */
  flag(g, x, y, z, ux, uz, i, o) {
    const p = (k, q) => [x + ux * k, y - q, z + uz * k], k = o.gate ? i % 2 : i % 3, c = [MAG, CYAN, C.gold, 0xa56bff][i % 4];
    if (k === (o.gate ? 1 : 0)) star(0, .38, .38).forEach((a, n, l) => { const b = l[(n + 1) % 10]; g.tri(p(0, .38), p(-a[0], .76 - a[1]), p(-b[0], .76 - b[1]), n % 2 ? 0xffc02e : 0xffe07a, { ...o, id: 222 }); });
    else if (k === 1 || o.gate) g.tri(p(-.25, .7), p(.25, .7), p(0, .08), o.gate ? MAG : c, { ...o, id: 223 }).quad(p(-.17, .5), p(.17, .5), p(.1, .33), p(-.1, .33), C.white, { ...o, id: 223 }).quad(p(-.08, .14), p(.08, .14), p(.08, 0), p(-.08, 0), C.white, { ...o, id: 224 });
    else { const d = disc(0, .36, .32, 8); d.forEach((a, n) => { const b = d[(n + 1) % 8]; g.tri(p(0, .36), p(-a[0], .72 - a[1]), p(-b[0], .72 - b[1]), n % 2 ? c : C.white, { ...o, id: 225 }); }); }
  },
  air: { n: 180, size: [.1, .17], fall: 1.2, wind: .4, sway: .8, spin: 2, make: [C.gold, MAG, CYAN, C.white].map(c => g => { g.quad([-1, -.6, 0], [0, -.6, .3], [0, .6, .3], [-1, .6, 0], c, { ...G, id: SOFT }).quad([0, -.6, .3], [1, -.6, 0], [1, .6, 0], [0, .6, .3], mix(c, INK, .2), { ...G, id: SOFT }); }) },
  beads: { a: CYAN, b: MAG, glow: 1 }, fireworks: 1.6, sparks: [C.gold, MAG, CYAN],
  /* every level is pulled half way into the night; deep() darkens its sky without greying it, so each keeps its own colour */
  mood: m => m.night ? m : cool({ ...m, night: true, light: mix(m.light, 0xc9c8ff, .7), shade: mix(m.shade, 0x54468c, .6), fog: mix(deep(m.fog, 2.4), 0x4a3a80, .45), paper: 0xd6cfe6, sky: [mix(deep(m.sky[0], 2), 0x15123c, .5), mix(deep(m.sky[1], 2.8), 0x3a2878, .48), mix(deep(m.sky[2], 2), 0xc0609a, .4)], cloud: [mix(deep(m.cloud[0], 1.5), 0x5a4aa0, .6), mix(m.cloud[1], 0x342a74, .65)], clouds: (m.clouds ?? .48) - .05, sunCol: 0xfff4d6 }),
  piece(g, r) { r() < .26 ? uncle(g) : stand(g); },

  scrap: [MAG, CYAN, C.gold, C.white, VIO], burst: ['violet', 'rani'], kill: 'pop', beat: 'sparkle',
  dust: ['gold', 'rani', 'teal'],
  boss: {
    name: 'Charkhi', down: 'नया साल मुबारक!', wheel: [CYAN, MAG],
    hat(g) { party(g, 1.5, 1.86, 12); for (const k of [-1, 1]) { const a = star(k * .86, .45, 1.24, .56), b = star(k * .86, .45, .86, .66); a.forEach((_, i) => { const n = (i + 1) % 10; g.quad([...a[i], 2.36], [...a[n], 2.36], [...b[n], 2.36], [...b[i], 2.36], MAG, { ...G, id: 253 }); }); g.rod([k * 1.9, .75, 2.3], [k * 2.25, .7, .4], .08, MAG, G); } }
  }
};
