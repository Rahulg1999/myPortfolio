/* Seven runs, one day. Forward is -z. Route entries are [x, y, z, move] and double as the
   menu fly-through and the path the test runner follows. Moves: j jump, s slide, d dash,
   l line, w wall, u look for height. */
import { Level, C, matBoth } from './kit.js';
import { Geo, S } from './mesh.js';
import * as T from 'three';
import { TAU } from './core.js';

const PINKS = [C.pink, C.rose, C.terra, 0xefa58c, C.sand];
export const LEVELS = [
  { id: 'chandpole', name: 'Chandpole', hi: 'चाँदपोल', when: 'Morning', line: 'Carry the first packet across the roofs.', medals: [70, 40, 27, 18], colors: PINKS, build: chandpole,
    mood: { sun: [2.2, .72], light: 0xfffaf0, shade: 0xa884b0, fog: 0xffe3c4, sky: [0x6fb7d8, 0xb9dfe0, 0xffe9c9], cloud: [0xffffff, 0xf3d9d2], clouds: .5, fogRange: [80, 430] } },
  { id: 'bazaar', thali: 0.55, name: 'Johari Bazaar', hi: 'जौहरी बाज़ार', when: 'Noon', line: 'Drop into the market. Bounce back out.', medals: [75, 44, 30, 20], colors: PINKS, build: bazaar,
    mood: { sun: [.9, 1.08], light: 0xffffff, shade: 0x8f7fbd, fog: 0xcfe9e6, sky: [0x1f8fc4, 0x55bcd6, 0xc9ece2], cloud: [0xffffff, 0xcfe0ee], clouds: .44, fogRange: [80, 420] } },
  { id: 'jalmahal', thali: 0.45, name: 'Jal Mahal', hi: 'जल महल', when: 'Afternoon', line: 'Cross the lake. Do not touch it.', medals: [85, 52, 36, 25], colors: [C.sand, 0xf3d3a0, C.ochre, 0xf6c08a], build: jalmahal,
    mood: { sun: [-1.9, .5], light: 0xfff3d2, shade: 0x6f86a8, fog: 0xffd9a0, sky: [0x2f9aa0, 0x86cdb8, 0xffe3a6], cloud: [0xfff6dc, 0xf2c79a], clouds: .4, sunCol: 0xfffbe0, fogRange: [90, 460] } },
  { id: 'bagru', thali: 0.5, name: 'Bagru Dye Works', hi: 'बगरू', when: 'Late afternoon', line: 'Mind the print blocks.', medals: [90, 58, 41, 28], colors: [0xd98e4a, 0xc4703c, 0xe7b56a, 0xb7583a], build: bagru,
    mood: { sun: [-1.1, .46], light: 0xffedc4, shade: 0x8a5a86, fog: 0xffb873, sky: [0xe07b39, 0xf5a65b, 0xffdf9c], cloud: [0xffe9c0, 0xe88a5a], clouds: .47, sunCol: 0xfff7d0, fogRange: [70, 380] } },
  { id: 'pinkline', thali: 0.42, name: 'The Pink Line', hi: 'गुलाबी लाइन', when: 'Sunset', line: 'Run the roof of the 6:42 to the driver’s cab.', medals: [85, 48, 30, 18], colors: [0xb0567a, 0x8b4577, 0xd0697c, 0x6d3d72], build: pinkline,
    mood: { sun: [2.75, .26], light: 0xffe0b8, shade: 0x7a4b92, fog: 0xff9a7a, sky: [0x5a3a86, 0xe0567a, 0xffc26b], cloud: [0xffb08a, 0xb04a80], clouds: .46, sunCol: 0xfff0b0, fogRange: [80, 420] } },
  { id: 'stepwell', thali: 0.5, name: 'The Stepwell', hi: 'बावड़ी', when: 'Dusk', line: 'The stairs are the way out. The static is rising.', medals: [90, 50, 32, 17], colors: [0xc98a5c, 0xb8744c, 0xd9a06a], build: stepwell,
    mood: { sun: [-.7, .85], light: 0xffd9b0, shade: 0x5a4a92, fog: 0x8a5a9a, sky: [0x2e2a66, 0x7a4a9c, 0xf08a7a], cloud: [0xc070a0, 0x5a3a86], clouds: .42, sunCol: 0xffe0b0, fogRange: [90, 420] } },
  { id: 'nahargarh', thali: 0.3, name: 'Nahargarh', hi: 'नाहरगढ़', when: 'Night', line: 'Follow the ridge wall from Jaigarh. Cut down the Charkhi.', medals: [250, 170, 120, 82], colors: [0x6a4a8c, 0x583f80, 0x7d5494, 0x4a3a78], build: nahargarh, boss: true,
    mood: { sun: [1.2, .8], light: 0xc9d2ff, shade: 0x54468c, fog: 0x3a2f6e, paper: 0xb9b6d8, sky: [0x15123c, 0x2a2360, 0x6a3f86], cloud: [0x4a3f86, 0x2f2866], clouds: .36, sunCol: 0xfff4d6, night: true, fogRange: [90, 430] } }
];
export const byId = id => LEVELS.find(l => l.id === id);

/* ---------- 1 · Chandpole ---------- */
function chandpole(L) {
  L.start = { x: 0, y: 0, z: 9, yaw: 0 };
  L.roof(0, 0, 12, 26, 0, { c: C.pink, rail: ['s', 'e', 'w'] }).pots(-4.8, 0, 10, 2).tank(4.4, 0, 9).chhatri(-3.6, 0, 4.5, .9);
  L.roof(0, -29, 13, 22, 0, { c: C.rose, rail: ['e', 'w'] }).relay(0, 0, -21).pots(5, 0, -36, 3).crates(-5, 0, -27, { two: true });
  L.foe('kite', -2.5, 3.6, -47).foe('kite', 3, 4.6, -52);
  L.roof(1, -60, 13, 28, 1, { c: C.terra, rail: ['e'] }); /* slide board */
  L.slab(1, 4.4, -59, 13, 2.2, .5, { c: C.gold, topStyle: S.plain }).sign(1, 2.35, -58.7, 1, 7); L.g.box(-5.2, 1, -59, .4, 1.3, .6, C.wood).box(7.2, 1, -59, .4, 1.3, .6, C.wood);
  L.stall(5.6, 1, -51, -1.2).crates(-4, 1, -69);
  L.blue(-4.7, -2, -86, 1, 9.5, 25);
  L.roof(0, -109, 15, 20, 0, { c: C.pink, rail: ['e'] }).relay(0, 0, -103).chhatri(5, 0, -113, 1).pots(-6, 0, -112, 2);
  L.foe('kite', 0, 3.6, -127.5).foe('kite', 6, 6, -134);
  L.roof(0, -146.5, 14, 27, 1, { c: C.sand, rail: ['w'] }).ramp(3, 5, -156, 5, 4, 9).tank(-5, 1, -152);
  L.roof(6, -178, 15, 24, 4.5, { c: C.rose, rail: ['e', 'w'] }).relay(5, 4.5, -170).laundry([-.5, 8, -178], [13, 8, -178], 6).foe('turret', 9, 4.5, -185).foe('kite', 3, 9, -196);
  L.pole(7, 13, -204, 1, -26);
  L.roof(7, -228, 16, 26, 7, { c: C.pink, rail: ['e', 'w', 'n'] }).finish(7, 7, -231).chhatri(1.6, 7, -238, 1.1).chhatri(12.4, 7, -238, 1.1).bunting([-1, 13, -222], [15, 13, -222]);
  L.diya(-3.6, 3.9, 4.5).diya(-16, 3, -86).diya(12.6, 3, -148);
  L.roof(-16, -86, 9, 14, 1.4, { c: C.sand }).roof(14, -148, 6, 9, 1.6, { c: C.terra });
  L.bunting([-6, 5.2, -11], [6, 5.8, -19]).bunting([-7, 6, -40], [8, 7, -47]).bunting([7, 7, -118], [-7, 8, -137]);
  L.gate(0, 0, -39.2, 6, 5, 1.4, 0, C.pink); L.sign(0, 7.1, -38.4, 8, 6);
  L.tip(0, 0, 9, 7, '<k>W A S D</k> to run, <k>Space</k> to jump').tip(0, 0, -28, 8, '<k>Left click</k> to shoot {many}. Each one takes half a second off your time')
    .tip(1, 1, -50, 8, 'Hold <k>C</k> to slide under the sign').tip(-1, 1, -69, 6, 'Jump onto <b>blue walls</b> and hold <k>W</k> to run along them').tip(0, 0, -109, 7, '<k>Right click</k> a {one}. The line pulls you through it').tip(6, 4.5, -178, 9, '<k>Right click</k> also grabs gold rings');
  L.go([0, 0, 9], [0, 0, -12, 'j'], [0, 0, -22], [0, 0, -39.4, 'j'], [1, 1, -48], [1, 1, -54, 's'], [1, 1, -63], [-3.4, 1, -72.8, 'j'], [-3.8, 3, -84, 'w'], [-3.8, 3, -95, 'j'], [0, 0, -104], [0, 0, -118.4, 'j'], [0, 3, -121, 'l'], [0, 1, -140], [3, 1, -151], [3, 5, -160, 'j'], [5, 4.5, -170], [7, 4.5, -189, 'j'], [7, 8, -192, 'l'], [7, 7, -218], [7, 7, -232]);
  L.city({ rise: [-10, 1.5], level: (x, z) => z < -165 ? 3 : 0 });
}

/* Hawa Mahal: five storeys of small balconied windows, stepping in towards the crown. */
function hawaMahal(L, x, y, z, k = 1, yaw = 0) {
  const g = L.g.at(x, y, z, yaw, k), rows = [11, 11, 9, 7, 5];
  rows.forEach((n, j) => {
    const w = n * 2.6, Y = j * 3.7; g.box(0, Y, -1.6, w + .6, 3.7, 2.4, C.rose); g.box(0, Y + 3.45, -.6, w + .9, .25, 2, C.cream);
    for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * 2.6; for (let q = 0; q < 3; q++) { const a = [-.95, -.32, .32, .95][q], b = [-.95, -.32, .32, .95][q + 1], za = q === 0 ? -.3 : .55, zb = q === 2 ? -.3 : .55; g.quad([X + a, Y + .5, za], [X + b, Y + .5, zb], [X + b, Y + 2.5, zb], [X + a, Y + 2.5, za], C.pink); }
      g.quad([X - .23, Y + .85, .58], [X + .23, Y + .85, .58], [X + .23, Y + 1.9, .58], [X - .23, Y + 1.9, .58], C.dark); g.lathe(X, Y + 2.5, .0, [[1.02, 0], [.95, .25], [.6, .62], [.12, .82], [0, 1.15]], 8, C.cream); g.box(X, Y + .3, .2, 2, .2, 1, C.cream); }
  });
  for (const s of [-1, 0, 1]) g.lathe(s * 3.6, 18.5, -1.4, [[1.2, 0], [1.25, .3], [1, 1], [.4, 1.5], [.1, 1.7], [0, 2.4]], 12, C.gold); g.pop();
  L.solid(x, y, z - 1.6 * k, 29 * k, 18.5 * k, 2.6 * k, yaw); L.claim(x, z, 32 * k, 9);
}

/* ---------- 2 · Johari Bazaar ---------- */
function bazaar(L) {
  const F = -9; L.fall = -16; L.ground = F - .02; L.start = { x: 0, y: 0, z: 8, yaw: 0 };
  L.roof(0, 2, 12, 20, 0, { c: C.terra, rail: ['s', 'e', 'w'] }).pots(-4.6, 0, 9, 3).relay(0, 0, -1, 0, 55);
  L.awning(0, -4.2, -11.6, 6, 4.5, 0, C.red, 13);
  /* street */
  L.slab(0, F, -58, 17, 1, 110, { c: 0xe0b487, topStyle: S.brick, top: 0xe8c094 });
  for (let i = 0; i < 7; i++) { const z = -20 - i * 15, s = i % 2 ? 1 : -1; L.roof(-15, z, 13, 13.4, [-1, .6, -2, 0, -1.4, 1, -.5][i], { c: PINKS[i % 5] }).roof(15, z - 3, 13, 13.4, [0, -1.6, .8, -1, .4, -2, .5][i], { c: PINKS[(i + 2) % 5] }); L.sign(-8.35, -3.6, z, (i * 3) % 16, 6, Math.PI / 2).sign(8.35, -4.2, z - 3, (i * 3 + 5) % 16, 6, -Math.PI / 2); if (i !== 3) L.stall(s * 6.6, F, z - 4, s > 0 ? -Math.PI / 2 : Math.PI / 2); L.bunting([-8.4, -1.6 + (i % 3), z + 5], [8.4, -1 + (i % 2), z + 2], 1.8); }
  L.rickshaw(-3, F, -26, .3).rickshaw(3.4, F, -44, 2.8).crates(2, F, -31, { two: true }).crates(-5, F, -52, { two: true });
  L.foe('kite', 0, -4.5, -34).foe('kite', -4, -4, -42).foe('turret', 4.5, F, -57).foe('turret', -5, F, -66);
  L.item('ladi', 0, F + 1, -38);
  L.slab(0, F + 3.6, -61, 17, 2.4, .5, { c: C.rani, topStyle: S.plain }).sign(0, F + 1.3, -60.7, 6, 8); /* slide under */
  L.relay(0, F, -71).foe('fighter', 0, -2, -90);
  L.awning(0, F + 1.3, -92, 9, 6, 0, C.gold, 24.5); L.tip(0, F, -82, 9, 'Land on an awning to bounce');
  L.roof(0, -112, 18, 14, 0, { c: C.sand, rail: ['w', 'e'] }).pots(-6, 0, -114, 3);
  /* zigzag between blue walls */
  L.blue(5.2, -4, -131, 1, 12, 20).blue(-4.2, -2, -150, 1, 13, 20); L.foe('kite', -2, 5.5, -137.4).foe('kite', 0, 7, -146).foe('kite', 1, 7.5, -163);
  L.roof(0, -176, 15, 20, 2, { c: C.rose, rail: ['e', 'w'] }).relay(0, 2, -170).chhatri(-4.6, 2, -181, 1);
  hawaMahal(L, 0, -9, -238, 1.25);
  L.foe('shield', 0, 5, -196).foe('kite', -7, 6, -204).foe('kite', 7, 6, -204); L.pole(-7, 11, -204, -1, -9).pole(7, 11, -204, 1, -9);
  L.roof(-9, -217, 8, 9, 5, { c: C.pink }).roof(9, -217, 8, 9, 5, { c: C.pink }).plank(0, 5, -217, 11, 2.6);
  L.slab(0, 8, -229.5, 26, 1, 8, { c: C.cream }).finish(0, 8, -229.5).ramp(9, 8, -223.5, 4, 3, 4.6).ramp(-9, 8, -223.5, 4, 3, 4.6);
  L.diya(15, 1.8, -23).diya(-7, F + 1.2, -100).diya(0, 8.4, -212);
  L.go([0, 0, 8], [0, 0, -6.6, 'j'], [0, -5, -11.5], [0, F, -24], [0, F, -45], [0, F, -56, 's'], [0, F, -66], [0, F, -72], [0, F, -84, 'j'], [0, F + 1.3, -91.5, 'u'], [0, 0, -108], [3.6, 0, -118.2, 'j'], [4.3, 3, -128, 'w'], [4.3, 3, -138, 'j'], [-3.3, 4, -146, 'w'], [-3.3, 4, -157, 'j'], [0, 2, -168], [0, 2, -178], [5, 2, -185, 'j'], [6.6, 6, -188, 'l'], [9, 5, -217], [9, 8, -226], [0, 8, -229.5]);
  L.city({ rise: [6, 13], level: () => 0, margin: 5 });
}

/* ---------- 3 · Jal Mahal ---------- */
function jalmahal(L) {
  const W = -2.6; L.ground = -7; L.fall = W - 1.3; L.water = W; L.start = { x: 0, y: 0, z: 8, yaw: 0 };
  L.g.quad([-600, W, 300], [600, W, 300], [600, W, -800], [-600, W, -800], 0x2aa39c, { style: S.water, keep: false });
  const pier = (x, z, w, d, y) => { L.slab(x, y, z, w, y + 9, d, { c: C.ochre, style: S.brick }); return L; };
  /* lotus pads: land on one and it throws you back up, so a slip costs time instead of the run */
  const pad = (x, z, r = 1.9, live = true) => { const n = 11, a0 = L.r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / 12 * TAU, b = a0 + (i + 1) / 12 * TAU; L.g.tri([x, W + .1, z], [x + Math.cos(b) * r, W + .2, z + Math.sin(b) * r], [x + Math.cos(a) * r, W + .2, z + Math.sin(a) * r], i % 2 ? C.leaf : C.green, { both: true, id: 33, keep: live }); } if (live) L.solid(x, W - .3, z, r * 1.75, .5, r * 1.75, 0, { bounce: 15 }); };
  const lotus = (x, z, k = 1) => { for (const [n, r, h, c] of [[8, .75, .35, C.rani], [6, .5, .6, 0xf58ab4], [4, .25, .7, C.white]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r, w = .3 * k; L.g.tri([x + Math.cos(a - .5) * .15, W + .15, z + Math.sin(a - .5) * .15], [x + Math.cos(a) * r * k + w * .2, W + .15 + h * k, z + Math.sin(a) * r * k], [x + Math.cos(a + .5) * .15, W + .15, z + Math.sin(a + .5) * .15], c, { both: true, keep: true, id: 60 + n }); } L.g.ball(x, W + .35 * k, z, .16 * k, C.gold, { seg: 6, rows: 4, keep: true }); };
  for (const [x, z] of [[-3, -11], [3.4, -22.5], [-1.6, -33.5], [2.6, -45], [-2.4, -52], [3, -59], [-1, -65.5], [4.6, -86], [-5, -90], [1.5, -99], [-6, -103], [6.4, -108], [-1, -113.5], [5, -120], [-5.5, -122], [0, -129], [6, -134], [-6, -134]]) { pad(x, z); if (L.r() < .6) lotus(x + 1.5, z + 1.3, L.r.range(.8, 1.2)); }
  for (let i = 0; i < 70; i++) { const s = L.r() < .5 ? -1 : 1, x = s * L.r.range(10, 70), z = L.r.range(20, -250); if (Math.abs(z + 166) < 30 && Math.abs(x) < 26) continue; pad(x, z, L.r.range(.8, 2.2), false); if (L.r() < .3) lotus(x + .4, z, L.r.range(.9, 1.5)); }
  for (let i = 0; i < 16; i++) { const s = L.r() < .5 ? -1 : 1, x = s * L.r.range(9, 22), z = L.r.range(14, -132); for (let k = 0; k < 6; k++) { const a = x + L.r.range(-.9, .9), b = z + L.r.range(-.9, .9); L.g.rod([a, W, b], [a + L.r.range(-.4, .4), W + L.r.range(1.2, 2.6), b], .05, C.leaf, { r1: .015, seg: 3 }); } }
  /* moored boats with lamps, and steps running down into the lake */
  for (const [x, z, a] of [[-15, -40, .4], [17, -66, -.7], [-19, -96, 1.2], [21, -118, .2], [-14, -8, -.3]]) { const g = L.g.at(x, W, z, a); g.box(0, -.2, 0, 2.2, .7, 6, C.red, { top: 0xd39a5c, topStyle: S.plank }).box(0, .5, 0, 1.8, .1, 2.4, C.wood); for (const k of [-1, 1]) g.rod([k * .8, .5, 1], [k * .8, 2.5, 1], .05, C.wood).rod([k * .8, .5, -1], [k * .8, 2.5, -1], .05, C.wood); g.quad([-1.1, 2.4, 1.3], [1.1, 2.4, 1.3], [1.1, 2.7, -1.3], [-1.1, 2.7, -1.3], C.gold, { both: true, style: S.cloth }).ball(0, 1.9, 1.2, .2, C.gold, { style: S.glow, seg: 7, rows: 5 }); g.pop(); }
  for (let i = 0; i < 6; i++) L.g.box(0, -7, 13 + i * 1.1, 30 - i * 1.5, 7 - 2.4 + (i - 4) * .45 + 2, 1.1, i % 2 ? C.sand : C.ochre);
  pier(0, 2, 10, 20, 0); L.gate(0, 0, -5, 5.5, 5, 1.6, 0, C.ochre).relay(0, 0, -1, 0, 60).palm(-4, 0, 6).palm(4, 0, 9, 6);
  pier(0, -17, 5, 6, 0); pier(3, -28, 5, 5, 1); pier(-1, -39, 5, 5, 2); L.foe('kite', 0, 4.5, -23).foe('kite', 2, 5.5, -34);
  L.pole(0, 11, -56, 1, -7); L.foe('kite', -5, 7, -52);
  pier(0, -75, 12, 14, 2); L.relay(0, 2, -72).pots(-4.8, 2, -79, 3).item('rocket', 0, 3, -76).foe('turret', 4.4, 2, -79.5);
  /* boats */
  const boat = (g, w, h, d) => { g.box(0, -h, 0, w, h * .7, d, C.wood, { style: S.plank }).box(0, -h * .3, 0, w + .3, h * .3, d + .3, C.red, { top: 0xd39a5c, topStyle: S.plank }); for (const s of [-1, 1]) g.box(s * (w / 2), -.02, 0, .3, .14, d + .3, C.gold); g.quad([-w / 2, -h, -d / 2], [w / 2, -h, -d / 2], [0, .25, -d / 2 - 1.6], [0, .25, -d / 2 - 1.6], C.red, { both: true }); for (const s of [-1, 1]) g.rod([s * w * .42, 0, 0], [s * w * .42, 2.3, 0], .05, C.wood); };
  L.mover(4.6, 1.4, 6.4, t => [Math.sin(t * .92) * 6, -.9 + Math.sin(t * 1.7) * .07, -92], { draw: boat }); L.mover(4.6, 1.4, 6.4, t => [Math.sin(t * .92 + 2.4) * 7, -.7 + Math.sin(t * 1.5) * .07, -106], { draw: boat }); L.mover(4.6, 1.4, 6.4, t => [Math.sin(t * .92 + 4.4) * 6, -.5 + Math.sin(t * 1.6) * .07, -120], { draw: boat });
  L.foe('kite', 0, 5.5, -99).foe('kite', 3, 5.5, -113).foe('kite', -5, 6, -126).foe('sniper', -10.2, 6, -151.4).foe('fighter', 5, 9, -128);
  /* the palace: walk its outer wall, cross the roof garden */
  const P = -166; L.slab(0, 1, P, 44, 9, 50, { c: C.sand, style: S.facade }); L.relay(0, 1, P + 21); L.claim(0, P, 50, 56);
  L.slab(0, 6, P - 1, 32, 5.2, 34, { c: 0xf6cf94, style: S.facade }); L.slab(0, 11, P - 2, 18, 5.2, 20, { c: C.sand, style: S.facade });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { L.chhatri(sx * 19.6, 1, P + sz * 22.4, 1.25, C.cream); L.chhatri(sx * 13.8, 6, P - 1 + sz * 14.6, 1); } L.dome(0, 11, P - 8, 3.4, C.cream); L.solid(0, 11, P - 8, 5, 5, 5); L.solid(0, 11, P - 8, 5, 5, 5, Math.PI / 4);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) L.tree(sx * 12.5, 6, P + 6 - i * 7, .7);
  L.ramp(-6, 6, P + 18.4, 5, 5, 5.6, 0, { steps: 10, c: C.sand }).ramp(6, 6, P + 18.4, 5, 5, 5.6, 0, { steps: 10, c: C.sand });
  L.blue(9.5, 6, P - 2, .8, 6.5, 19); L.awning(3.5, 7.5, P + 10, 5.4, 3, 0, C.teal, 17.5);
  L.foe('turret', -5, 6, P + 12).foe('kite', -3, 9.5, P + 17).foe('kite', 9, 10, P + 12).foe('turret', 16, 1, P + 21.5).foe('shield', 0, 14.5, P + 2).foe('turret', 6, 11, P - 9);
  L.relay(0, 11, P + 5).pole(-3, 21, P - 38, 1, -7).pole(3, 23, P - 66, -1, -7); L.foe('kite', -4, 19, P - 30).foe('kite', 4, 20, P - 52);
  pier(0, P - 92, 14, 18, 8); L.finish(0, 8, P - 94).chhatri(-4.4, 8, P - 97, 1).chhatri(4.4, 8, P - 97, 1);
  L.diya(-19.6, 6.6, P + 22.4).diya(0, 18.4, P - 8).diya(12, 1.2, -56); pier(12, -56, 3, 3, 0);
  L.tip(0, 0, -17, 6, 'Lotus pads bounce you back up. The water does not').tip(0, 2, -78, 7, 'Rockets hurt {many} and throw you. Aim at your feet and jump');
  L.go([0, 0, 8], [0, 0, -7.6, 'j'], [0, 0, -17], [.5, 0, -19.6, 'j'], [3, 1, -28], [2.4, 1, -30, 'j'], [-1, 2, -39], [-1, 2, -41, 'j'], [0, 6, -44, 'l'], [0, 2, -73], [0, 2, -81.4, 'j'], ['boat', 0, -92], ['boat', 1, -106], ['boat', 2, -120], [0, 1, P + 23], [6, 1, P + 21.8], [6, 6, P + 14.6], [3.5, 6, P + 12.5, 'j'], [3.5, 7.5, P + 10, 'u'], [2, 11, P + 6], [-1, 11, P - 1], [-7, 11, P - 5], [-7, 11, P - 11.5, 'j'], [-5, 15, P - 14, 'l'], [2, 20, P - 45, 'l'], [0, 8, P - 88], [0, 8, P - 94]);
  L.boats = L.world.movers;
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, R = L.r.range(230, 360); const x = Math.cos(a) * R, z = -130 + Math.sin(a) * R * 1.1, h = L.r.range(10, 24); L.g.lathe(x, -8, z, [[L.r.range(26, 44), 0], [L.r.range(12, 22), h * .7], [0, h]], 7, i % 3 ? 0xd9a062 : 0xc58a58); if (i % 6 === 0) { L.g.box(x * .8, -7, -130 + (z + 130) * .8, 14, 12, 14, C.sand, { style: S.facade }); L.dome(x * .8, 5, -130 + (z + 130) * .8, 4.5); } }
  /* Nahargarh looks down on this lake from the ridge */
  { for (let q = 0; q < 7; q++) L.g.lathe(-250 + q * 30, -8, -330 - Math.sin(q * 1.3) * 14, [[58, 0], [34, 26], [12, 44], [0, 48]], 8, q % 2 ? 0x9c9a5c : 0xb08a56); madhavendra(L, -160, 38, -310, .8, .5, 7); const w = []; for (let k = 0; k <= 10; k++) w.push([-132 + k * 12, 33 - k * 1.6 + Math.sin(k * 1.1) * 3, -322 - Math.sin(k * .8) * 9]); rampart(L, w, 0xc98a5c, 5, 0xf3d3a0); }
  L.noCity = true;
}

/* ---------- 4 · Bagru ---------- */
function bagru(L) {
  L.ground = -12; L.fall = -10.4; L.start = { x: 0, y: 0, z: 8, yaw: 0 };
  const deck = (x, z, w, d, y) => { L.slab(x, y, z, w, .5, d, { c: C.wood, style: S.plank, topStyle: S.plank, top: 0xc08450 }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.g.rod([x + a * (w / 2 - .3), y - .5, z + b * (d / 2 - .3)], [x + a * (w / 2 - .3), -12, z + b * (d / 2 - .3)], .18, C.wood); L.claim(x, z, w, d); return L; };
  const vat = (x, z, r, c) => { L.g.lathe(x, -12, z, [[r * 1.02, 0], [r * 1.05, 3.4], [r * .94, 3.4], [r * .94, 2.6]], 20, C.terra).lathe(x, -9.4, z, [[r * .94, 0], [0, 0]], 20, c, { style: S.water }); };
  L.g.quad([-26, -11.9, 20], [26, -11.9, 20], [26, -11.9, -300], [-26, -11.9, -300], C.indigo, { style: S.water });
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) vat(s * (12 + (i % 3) * 2), 4 - i * 18 + s * 4, 5.2, [C.rani, C.gold, C.teal, C.red, C.violet][(i + (s > 0 ? 2 : 0)) % 5]);
  deck(0, 2, 11, 20, 0); L.relay(0, 0, 0, 0, 55).crates(-4, 0, 7, { two: true }).pots(4, 0, 9, 2);
  /* giant wooden print blocks */
  const stamp = (x, z, y, ph, w = 6, sp = 1.5) => { const b = L.mover(w, 3, 4.4, t => { const k = (t * sp + ph) % 3; const u = k < .28 ? 1 - k / .28 : k < 1.1 ? 0 : k < 2 ? (k - 1.1) / .9 : 1, rattle = k > 2.4 ? Math.sin(k * 80) * .09 : 0; return [x + rattle, y + 3.05 + u * 4.2, z]; }, { flags: { hurt: true, stamp: true }, draw: (g, W, h, d) => { g.box(0, -h, 0, W, .5, d, C.red, { style: S.hazard, keep: true }).box(0, -h + .5, 0, W * .92, h - .5, d * .92, C.wood, { style: S.plank }).cyl(0, 0, 0, .5, .5, 9, 8, C.steel).box(0, .0, 0, W * .5, .4, d * .5, C.brass); } }); L.g.rod([x - w / 2 - .7, y, z], [x - w / 2 - .7, y + 11, z], .3, C.wood).rod([x + w / 2 + .7, y, z], [x + w / 2 + .7, y + 11, z], .3, C.wood).box(x, y + 11, z, w + 2.4, .8, 1.6, C.terra); for (const s of [-1, 1]) L.solid(x + s * (w / 2 + .7), y, z, .5, 11, .5); L.g.box(x, y, z, w, .03, 4.4, C.gold, { style: S.hazard, keep: true, noBottom: true }); return b; };
  deck(0, -29, 8, 32, 0); stamp(0, -22, 0, 0); stamp(0, -34, 0, 1.1); L.foe('kite', 0, 5, -48).tip(0, 0, -14, 6, '<k>Shift</k> to dash. Go as the print block lifts');
  /* drying cloth, stiff enough to run on */
  const cloth = (x, z, d, y = -2, h = 9) => { L.blue(x, y, z, .5, h, d); for (const s of [-1, 1]) L.g.rod([x, -12, z + s * d / 2], [x, y + h + 1, z + s * d / 2], .2, C.wood); L.g.rod([x, y + h + .3, z - d / 2], [x, y + h + .3, z + d / 2], .12, C.wood); };
  cloth(-4.2, -58, 20); cloth(4.2, -79, 20); L.foe('kite', 0, 5, -68).foe('kite', 0, 6, -90);
  deck(0, -100, 12, 16, 1); L.relay(0, 1, -96).foe('turret', 4, 1, -105).item('ladi', 0, 2, -99);
  /* cloth rollers carrying you up */
  L.mover(5, .8, 5, t => { const k = (t * .24) % 1; return [-4, 0 + k * 9, -114 - k * 14]; }); L.mover(5, .8, 5, t => { const k = (t * .24 + .5) % 1; return [-4, 0 + k * 9, -114 - k * 14]; });
  deck(3, -139, 13, 14, 8); L.foe('fighter', 2, 14, -190.5).foe('shield', 5, 11.4, -147.4); stamp(3, -140, 8, .4, 6, 1.8);
  L.blue(-5, 5, -160, .5, 9, 18); L.pole(2, 17, -166, 1, -12); L.foe('sniper', 5.7, 8, -184.5).foe('kite', -2, 13, -172);
  deck(0, -186, 14, 18, 8); L.relay(0, 8, -181); 
  stamp(0, -202, 8, 0, 5, 1.45); stamp(0, -211, 8, .8, 5, 1.45); stamp(0, -220, 8, 1.6, 5, 1.45); deck(0, -210, 7, 30, 8);
  L.ramp(0, 11, -228.5, 5, 3, 7).foe('kite', -3, 15, -240).foe('kite', 3, 16, -246).foe('kite', 0, 17, -252);
  deck(0, -268, 16, 20, 8); L.finish(0, 8, -270).bunting([-8, 14, -260], [8, 14, -260]).sign(0, 13.2, -277, 10, 8);
  L.diya(-9.5, 1.4, -29).diya(3, 13.4, -146).diya(9, 9.4, -210); deck(-9.5, -29, 3, 4, 0); deck(9, -210, 3, 4, 8);
  L.go([0, 0, 8], [0, 0, -7.4, 'j'], [0, 0, -15.5], [0, 0, -19, 'wait0'], [0, 0, -31.2, 'wait1'], [-2.8, 0, -44.4, 'j'], [-3.5, 3, -56, 'w'], [-3.5, 3, -66, 'j'], [3.5, 4, -76, 'w'], [3.5, 4, -87, 'j'], [0, 1, -95], [-3.4, 1, -107.6, 'lift'], [-3, 8.5, -127, 'j'], [0, 8, -134.6], [3, 8, -136.4, 'wait4'], [2, 8, -145.6, 'j'], [2, 11, -150, 'l'], [0, 8, -181], [0, 8, -194.6, 'j'], [0, 8, -199, 'wait5'], [0, 8, -208, 'wait6'], [0, 8, -217.2, 'wait7'], [0, 11, -231.8, 'j'], [0, 12, -236, 'l'], [0, 8, -262], [0, 8, -270]);
  L.city({ rise: [6, 16], margin: 20, groundCol: 0xcf8f55 });
}

/* ---------- 5 · Pink Line ---------- */
function pinkline(L) {
  L.ground = -14; L.fall = -5; L.start = { x: 0, y: 0, z: 6, yaw: 0 }; const V = 25;
  const car = (x, z, len, y = 0) => { const g = L.g; g.box(x, y - 3.4, z, 4.8, 3.4, len, 0xe9e4ef, { style: S.metro, topStyle: S.roof, top: 0xcfc6d8 }).box(x, y - 3.9, z, 4, .5, len - 1.5, C.ink); L.solid(x, y - 3.9, z, 4.8, 3.9, len); for (let i = 0; i < 2; i++) { const zz = z + (i ? -1 : 1) * len * .3; g.box(x, y, zz, 2, .28, 1.6, C.steel); L.solid(x, y, zz, 2, .28, 1.6); } L.claim(x, z, 20, len); return L; };
  car(0, -4, 26); L.relay(0, 0, -2, 0, 70); car(0, -33, 26); car(0, -62, 26); L.relay(0, 0, -38).foe('kite', 0, 4, -32).foe('kite', -3, 5, -54).foe('kite', 3, 5, -58);
  /* oncoming signal gantries: high ones to slide under, low ones to jump. They come slower than the city goes by, and a bell rings first */
  const G = 20, EVERY = 360, gantry = (off, high) => L.mover(9, high ? 1.5 : .7, .8, () => { const z = -290 + (((L.clock || 0) * G + off) % EVERY); return [0, high ? 2.95 : .7, z]; }, { flags: { hurt: true, gantry: true, pass: true }, draw: (g, w, h, d) => { g.box(0, -h, 0, w, h, d, C.red, { style: S.hazard, keep: true }); for (const s of [-1, 1]) g.rod([s * w / 2, -20, 0], [s * w / 2, 3, 0], .22, C.steel); if (high) g.box(0, 0, 0, w, .25, .5, C.steel); } });
  for (let i = 0; i < 5; i++) gantry(62 + i * 72, i % 2 === 0);
  L.tip(0, 0, -10, 8, 'A bell means a bar is coming. Slide under high ones, jump low ones');
  L.relay(0, 0, -72); /* second train on the next track */
  car(7.5, -93, 34); L.blue(3.6, .2, -96, .5, 6, 24); L.foe('turret', 7.5, 0, -103).foe('shield', 7.5, 3.5, -98).item('rocket', 7.5, 1, -86); car(0, -124, 26); L.foe('kite', 0, 5, -128).foe('kite', 3, 5.5, -142);
  L.relay(0, 0, -115); car(0, -153, 26); L.relay(0, 0, -146); car(-7.5, -184, 30); L.foe('turret', -7.5, 0, -194).foe('kite', -4, 5, -168).relay(-7.5, 0, -175);
  L.blue(-3.4, .2, -186, .5, 6, 24); car(0, -215, 26); L.relay(0, 0, -206).foe('fighter', 4, 7, -225).foe('kite', 0, 5, -230).foe('kite', 0, 6, -240); L.pole(0, 10, -246, 0, 11); car(0, -239, 15); /* a coupled wagon closes the long gap */
  car(0, -262, 24); L.finish(0, 0, -268); L.g.box(0, 0, -272.6, 4.4, 1.6, 2.4, C.rani).box(0, -3.4, -275.4, 4.4, 3.2, 3, C.rani); L.solid(0, 0, -272.6, 4.4, 1.6, 2.4);
  L.diya(7.5, 5.4, -82).diya(-5.4, 5.4, -190).diya(-7.5, 1.2, -172);
  L.go([0, 0, 6], [0, 0, -16.6, 'j'], [0, 0, -26], [0, 0, -45.6, 'j'], [0, 0, -56], [0, 0, -72], [1.6, 0, -74.4, 'j'], [7, 0, -82], [7.5, 0, -100], [6.8, 0, -109.4, 'j'], [0, 0, -117], [0, 0, -136.6, 'j'], [0, 0, -146], [-1.4, 0, -165.4, 'j'], [-7, 0, -174], [-7.5, 0, -190], [-6.6, 0, -198.4, 'j'], [0, 0, -208], [0, 0, -227.5, 'j'], [0, 0, -235], [0, 0, -246, 'j'], [0, 0, -254], [0, 0, -268]);
  /* the city rushing by on a loop */
  const LEN = 280, tile = new Geo(); const r = L.r;
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const z = i * LEN / 15, w = r.range(12, 18), h = r.range(8, 26), x = s * r.range(26, 32), c = r.pick(L.walls); tile.box(x, -14, z, w, h, r.range(11, 16), c, { style: S.facade, topStyle: S.roof, top: C.sand }); if (r() < .4) tile.lathe(x, h - 14, z, [[3, 0], [3, 1], [2.2, 2.6], [.3, 3.6], [0, 5]], 10, C.gold); const h2 = r.range(16, 40); tile.box(s * r.range(52, 76), -14, z + 8, 18, h2, 15, r.pick(L.walls), { style: S.facade }); }
  tile.box(0, -6.2, LEN / 2, 22, 1.6, LEN, 0xb9a8c4); for (let i = 0; i < 9; i++) { tile.box(0, -14, i * LEN / 9 + 8, 5, 8, 3.4, 0xa594b4); for (const s of [-1, 1]) tile.box(s * 10.8, -4.6, i * LEN / 9 + 15, .4, 1.3, LEN / 9, C.rani); } for (const x of [-9, -6, -1.5, 1.5, 6, 9]) tile.box(x, -4.6, LEN / 2, .3, .25, LEN, C.dark);
  const geo = tile.build(L.matMove || matBoth); const copies = [0, 1, 2].map(() => { const m = geo.clone(); L.group.add(m); return m; });
  L.tick.push((dt, t) => copies.forEach((m, i) => m.position.z = -440 + i * LEN + (t * V) % LEN));
  L.g.quad([-600, -14.1, 500], [600, -14.1, 500], [600, -14.1, -900], [-600, -14.1, -900], 0x9a5580); L.noCity = true; L.wind = V;
}

/* ---------- 6 · Stepwell ---------- */
/* Ledges are taller than a double jump, so the way up is the stairs, and each flight starts at the
   far end from the last one. The damp stone shortens the line, so kites help you over a gap, not to the top. */
function stepwell(L) {
  const N = 7, H = 6.4, Y0 = -40, h0 = 13, inset = 3.2, run = 8.4, dep = 1.6, cols = [0xd9a06a, 0xcb8d5a, 0xe0ac78]; L.ground = -48; L.fall = -60; L.start = { x: 0, y: Y0, z: 8, yaw: 0 }; L.reach = 13; L.lift = 3; /* the line pulls you across the well, never up it */
  const T_ = i => Y0 + i * H, half = i => h0 + i * inset, top = T_(N), sideAt = (s, u, off) => s === 0 ? [u, -off] : s === 2 ? [u, off] : s === 1 ? [off, u] : [-off, u];
  /* centre of the paired flights on side s of ring i */
  const pairAt = (s, i) => i < 1 ? 0 : ((i + s) % 2 ? 1 : -1) * (half(i) - 9.7);
  L.slab(0, Y0, 0, h0 * 2 + 1, 3, h0 * 2 + 1, { c: C.sand, topStyle: S.brick });
  const stair = (s, u, y, hf, up) => { const n = 14; for (let i = 0; i < n; i++) { const [x, z] = sideAt(s, u + up * (i + .5 - n / 2) * run / n, hf - dep / 2), hh = (i + 1) * H / n, ns = s % 2 === 0, w = ns ? run / n + .02 : dep, d = ns ? dep : run / n + .02; L.g.box(x, y, z, w, hh, d, i % 2 ? 0xe9b982 : 0xdba46c, { top: C.cream, noBottom: true }); L.solid(x, y, z, w, hh, d); } };
  for (let i = 0; i < N; i++) {
    const hf = half(i), y = T_(i), out = hf + inset + .6, c = cols[i % 3];
    for (let s = 0; s < 4; s++) { const o = hf + (inset + .6) / 2, ns = s % 2 === 0, x = ns ? 0 : (s === 1 ? o : -o), z = ns ? (s === 0 ? -o : o) : 0, w = ns ? out * 2 : inset + .6, d = ns ? inset + .6 : hf * 2; L.g.box(x, y, z, w, H, d, c, { style: S.brick, topStyle: S.roof, top: C.sand, noBottom: true }); L.solid(x, y, z, w, H, d); const u = pairAt(s, i); stair(s, u - run / 2 - .3, y, hf, 1); stair(s, u + run / 2 + .3, y, hf, -1); }
    /* the criss-cross of blind steps you see at Panna Meena ka Kund: carved, not climbable */
    if (i) for (let s = 0; s < 4; s++) { const n = Math.floor(hf * 2 / 6.4), ns = s % 2 === 0; for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * 6.4; if (Math.abs(u - pairAt(s, i)) < run + 2.6 || Math.abs(u + pairAt(s, i) * .55) < 6) continue; for (let q = 0; q < 6; q++) for (const d of [-1, 1]) { const [x, z] = sideAt(s, u + d * (2.8 - q * .5), hf + .02); L.g.box(x, y, z, ns ? .5 : .3, (q + 1) * .78, ns ? .3 : .5, q % 2 ? 0xe9b982 : 0xdba46c, { top: C.cream, noBottom: true }); } } }
    /* carved niches where the old flights used to be */
    if (i) for (let s = 0; s < 4; s++) { const u = -pairAt(s, i) * .55, [x, z] = sideAt(s, u, hf + .06), yaw = [0, -Math.PI / 2, Math.PI, Math.PI / 2][s]; const g = L.g.at(x, y, z, yaw); for (const q of [-1, 0, 1]) { g.box(q * 2.6, .5, 0, 1.7, 2.6, .3, c).box(q * 2.6, .6, .12, 1.2, 2, .1, C.dark, { keep: true }); g.lathe(q * 2.6, 3.1, 0, [[.95, 0], [.7, .5], [0, .9]], 8, C.cream); } g.pop(); }
  }
  L.relay(0, Y0, 0, 0, 60);
  /* stone rollers keep to the open lane of each ledge; the stairs behind them are safe */
  const roller = (s, i, ph, sp) => { const reach = half(i) - 3.4, off = half(i) - 2.45, ns = s % 2 === 0; L.mover(ns ? 1.5 : 1.3, 1.3, ns ? 1.3 : 1.5, t => { const [x, z] = sideAt(s, Math.sin(t * sp + ph) * reach, off); return [x, T_(i) + 1.3, z]; }, { flags: { hurt: true, pass: true }, draw: (g, w, h, d) => { const a = ns ? [0, -.65, -d / 2] : [-w / 2, -.65, 0], b = ns ? [0, -.65, d / 2] : [w / 2, -.65, 0]; g.rod(a, b, .68, C.red, { seg: 10, cap: true, keep: true, style: S.hazard }); g.rod(a.map((v, k) => v * (k === 1 ? 1 : 1.12)), b.map((v, k) => v * (k === 1 ? 1 : 1.12)), .2, C.steel, { seg: 6, cap: true, keep: true }); } }); };
  for (let i = 1; i < N; i++) for (let s = 0; s < 4; s++) if ((i + s) % 2 === 0 || i > 2) roller(s, i, i * 1.7 + s * 2.1, .62 + (i % 3) * .07);
  L.foe('kite', 0, Y0 + 6, -7).foe('kite', 7, Y0 + 9, 2).foe('kite', -8, Y0 + 13, 7);
  const guard = (kind, s, i, u, y = 0) => { const [x, z] = sideAt(s, u, half(i) + (y ? -5 : 1.9)); L.foe(kind, x, T_(y ? i : i + 1) + y, z); };
  guard('turret', 0, 1, 9); guard('turret', 2, 1, 3); guard('kite', 0, 3, -6, 4); guard('kite', 1, 3, 4, 4); guard('shield', 0, 4, 4, 4.5); guard('shield', 3, 4, -4, 4.5); guard('turret', 0, 4, -15); guard('turret', 2, 4, 8); guard('turret', 1, 3, -12); guard('fighter', 0, 5, 0, 7); guard('fighter', 2, 6, 6, 7); guard('kite', 0, 6, 8, 4); guard('kite', 3, 6, -10, 4); guard('sniper', 2, 5, -4); guard('kite', 0, 2, 6, 4.5); guard('kite', 0, 5, -8, 5);
  /* fallen beams: a short cut across, if you dare */
  const beam = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); L.g.box((x0 + x1) / 2, y - .5, (z0 + z1) / 2, 1.6, .5, l, C.wood, { yaw: a, style: S.plank }); L.solid((x0 + x1) / 2, y - .5, (z0 + z1) / 2, 1.6, .5, l, a); };
  beam(-half(3) + .6, -4, half(3) - .6, 4, T_(3) + .1); beam(-half(5) + .6, 7, half(5) - .6, -7, T_(5) + .1);
  /* come back at the foot of a flight, facing up it, never facing the pit */
  /* each pair of flights has a foot at both ends: use the one away from the corner */
  const foot = (s, i, more) => { const u = pairAt(s, i), way = u < 0 ? 1 : -1; return [u + way * (run + more), way]; };
  const back = (s, i) => { const [u, way] = foot(s, i, 1.6), [x, z] = sideAt(s, u, half(i) - dep / 2); return { x, y: T_(i), z, yaw: (s % 2 ? Math.PI : -Math.PI / 2) + (way > 0 ? Math.PI : 0) }; };
  for (const [s, i] of [[1, 2], [3, 4], [0, 6]]) { const [x, z] = sideAt(s, foot(s, i, 5.5)[0], half(i) - 1.6); L.relay(x, T_(i), z, s % 2 ? Math.PI / 2 : 0, 60 + i * 5, { high: true, at: back(s, i) }); }
  L.finish(0, top, -half(N) - 6); const e = half(N) + inset; for (let s = 0; s < 4; s++) { const ns = s % 2 === 0, o = e + 12; L.slab(ns ? 0 : (s === 1 ? o : -o), top, ns ? (s === 0 ? -o : o) : 0, ns ? e * 2 + 48 : 24.5, 8, ns ? 24.5 : e * 2, { c: C.sand }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.chhatri(a * (e + 4), top, b * (e + 4), 1.6); L.gate(0, top, -e - 10, 7, 6, 2, 0, C.terra); for (let i = -2; i <= 2; i++) if (i) L.chhatri(i * 13, top, -e - 9, 1.2);
  L.flood = { y: Y0 - 9, speed: 1.7, from: Y0 - 9, delay: 6 }; const g = new Geo(); g.quad([-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60], C.rani, { style: S.water, keep: true }); const m = g.build(matBoth); L.group.add(m); L.flood.mesh = m;
  L.diya(0, T_(3) + 1.6, 0).diya(half(1) - 1, T_(1) + 1, 12).diya(-half(5) + 1, T_(5) + 1, -24);
  L.tip(0, Y0, 6, 9, 'Take the stairs. The line can’t pull you up in here').tip(...((q) => [q[0], T_(1), q[1]])(sideAt(0, 0, half(1) - 2)), 9, 'Stay near the wall. Rollers use the open lane');
  /* up one side: along the ledge, up a flight, across to the next */
  L.go([0, Y0, 6]); for (let i = 0; i < N; i++) { const u = pairAt(0, i), up = i === 0 ? 1 : (pairAt(0, i - 1) < u ? 1 : -1), foot = u - up * (run + 1.3), lane = -(half(i) - dep / 2); L.go([foot, T_(i), lane + (i ? 0 : 1)], [foot + up * .8, T_(i), lane], [u - up * .7, T_(i + 1), lane], [u, T_(i + 1), -half(i) - 2.2]); } L.go([0, top, -half(N) - 1], [0, top, -half(N) - 6]);
  L.claim(0, 0, e * 2 + 50, e * 2 + 50); L.ground = top - 14; L.pitCity = true; L.city({ rise: [10, 22], margin: 2, noGround: true, wide: 60 });
}

/* ---------- the three forts ---------- */
/* Rounded battlements and drum towers along a line of points, the way the ridge walls run. */
function rampart(L, pts, c, h = 5, trim = 0xd9c6ee, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), y = Math.min(a[1], b[1]), g = L.g.at((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2, yaw); g.box(0, -3, 0, 1.7, h + 3 + Math.abs(a[1] - b[1]), l + .9, c, { style: S.brick, ...o }); const n = Math.max(1, Math.round(l / 2.3)), top = h + Math.abs(a[1] - b[1]); for (let k = 0; k < n; k++) g.lathe(0, top, (k + .5) / n * l - l / 2, [[.8, 0], [.8, .7], [.5, 1.15], [0, 1.3]], 6, trim, o); g.pop(); }
}
/* Madhavendra Bhawan: a long yellow palace of scalloped bays under a row of small domes, on a rubble base */
function madhavendra(L, x, y, z, k = 1, yaw = 0, n = 9) {
  const c = 0xe2a94f, o = { keep: true }, g = L.g.at(x, y, z, yaw, k), w = 7.4, W = n * w; g.box(0, -9, -2, W + 4, 9, 13, 0x7f6f92, { style: S.brick }); g.box(0, 0, -3, W, 11, 8, c, o).box(0, 5.2, -2.6, W + .8, .5, 9.2, C.cream, o).box(0, 10.8, -2.6, W + 1, .7, 9.4, C.cream, o);
  for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * w; for (const Y of [0, 5.6]) { g.lathe(X, Y, 1, [[2.5, 0], [2.5, 5]], 8, c, { ...o, arc: Math.PI }); g.quad([X - .9, Y + 1, 3.62], [X + .9, Y + 1, 3.62], [X + .9, Y + 3.3, 3.62], [X - .9, Y + 3.3, 3.62], C.gold, { ...o, style: S.glow, id: 81 }).tri([X - .9, Y + 3.3, 3.62], [X + .9, Y + 3.3, 3.62], [X, Y + 4.4, 3.62], C.gold, { ...o, style: S.glow, id: 81 }); } g.lathe(X, 11.4, 1, [[2.6, 0], [2.7, .5]], 8, C.cream, o); g.lathe(X, 11.8, .6, [[1.5, 0], [1.6, .3], [1.3, 1.2], [.6, 1.9], [.1, 2.2], [0, 3.1]], 10, 0xf0c777, o); }
  g.pop();
}
/* Amer: terraces of ochre walls stepping up the hill over Maota Lake, with the garden island in front */
function amer(L, x, y, z, k = 1, yaw = 0) {
  const o = { keep: true }, A = 0xdc9a52, B = 0xefc07c, g = L.g.at(x, y, z, yaw, k); for (let j = 0; j < 6; j++) g.box(0, -6 + j * 4, -14 - j * 6, 96 - j * 7, 8, 14, [0x54507c, 0x5c5886, 0x4c6272][j % 3]);
  g.lathe(0, -4.2, 26, [[46, 0], [0, 0]], 30, 0x2f7f9c, { style: S.water, keep: true }); g.box(0, -5, 4, 74, 6, 5, B, o); for (let i = 0; i < 15; i++) { const X = (i - 7) * 4.8; g.box(X, -3, 6.55, 2.6, 2.7, .2, C.dark, o).tri([X - 1.3, -.3, 6.7], [X + 1.3, -.3, 6.7], [X, .7, 6.7], C.dark, { ...o, both: true }); }
  g.box(4, -5, 24, 22, 1.6, 15, B, o); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.box(-3.6 + i * 5, -3.4, 19.5 + j * 4.5, 3.6, .5, 3.2, [C.leaf, C.green, 0x7fae5a][(i + j) % 3], o);
  const wall = (X, Y, Z, w, h, d, c = A) => { g.box(X, Y, Z, w, h, d, c, o); const n = Math.round(w / 1.9); for (let i = 0; i < n; i++) g.box(X - w / 2 + (i + .5) * w / n, Y + h, Z + d / 2 - .4, w / n * .55, .9, .7, B, o); for (let i = 1; i < n - 1; i += 2) g.box(X - w / 2 + (i + .5) * w / n, Y + h * .5, Z + d / 2 + .05, .75, 1.3, .15, i % 4 === 1 ? C.gold : C.dark, { ...o, style: i % 4 === 1 ? S.glow : S.plain }); };
  wall(-22, 8, -30, 34, 11, 8); wall(8, 10, -32, 30, 14, 10, 0xe5a85e); wall(30, 7, -28, 20, 10, 8); wall(-6, 17, -40, 44, 10, 9, B); wall(-30, 14, -38, 14, 13, 8); for (const [X, Y, Z, r] of [[-38, 19, -28, 2.4], [-6, 19, -27, 2], [22, 24, -30, 2.5], [40, 17, -26, 2.2], [-22, 27, -38, 2], [12, 27, -38, 2.2]]) g.cyl(X, Y - 11, Z, r * 1.5, r * 1.35, 12, 10, A, o).lathe(X, Y + 1, Z, [[r * 1.4, 0], [r * 1.5, .3], [r * 1.1, r * .8], [r * .4, r * 1.3], [0, r * 2]], 10, B, o);
  /* the zigzag path elephants climb */ for (let i = 0; i < 4; i++) g.box((i % 2 ? 1 : -1) * 7, 1 + i * 2.3, -8 - i * 5, 26, .7, 2.2, B, { ...o, yaw: (i % 2 ? 1 : -1) * .2 }); g.pop();
}
/* Jaigarh from afar: one long battlement and a single tall watchtower */
function jaigarh(L, x, y, z, k = 1, yaw = 0) { const o = { keep: true }, c = 0xb9714c, g = L.g.at(x, y, z, yaw, k); g.box(0, -5, 0, 92, 11, 5, c, { style: S.brick, ...o }); for (let i = 0; i < 40; i++) g.lathe(-45 + i * 2.3, 6, 1.6, [[.85, 0], [.8, .8], [0, 1.5]], 6, 0xe0a37a, o); for (const X of [-46, -16, 18, 46]) g.cyl(X, -7, 1, 5, 4.2, 14.5, 10, c, { style: S.brick, ...o }); g.box(6, 6, -4, 4.4, 24, 4.4, 0xc98258, o).box(6, 30, -4, 5.6, .8, 5.6, C.cream, o); for (let i = 0; i < 6; i++) g.box(6, 8 + i * 3.6, -1.75, 1, 1.6, .2, i > 3 ? C.gold : C.dark, { ...o, style: i > 3 ? S.glow : S.plain }); g.pop(); L.dome(x + Math.cos(yaw) * 6 * k - Math.sin(yaw) * 4 * k, y + 30.8 * k, z - Math.sin(yaw) * 6 * k - Math.cos(yaw) * 4 * k, 2.2 * k); }
/* Jal Mahal as you see it from the ridge */
function jalFar(L, x, y, z, k = 1) { const o = { keep: true }, g = L.g.at(x, y, z, .4, k); g.lathe(0, 0, 0, [[62, 0], [0, 0]], 34, 0x2f7f9c, { style: S.water, keep: true }).box(0, 0, 0, 26, 5, 26, 0xe5b46c, o).box(0, 5, 0, 18, 3.6, 18, 0xf0c888, o); for (const a of [-1, 1]) for (const b of [-1, 1]) g.lathe(a * 11, 5, b * 11, [[2.4, 0], [2.4, 2], [2.9, 2.1], [1.9, 3.8], [0, 5.4]], 9, C.cream, o); g.lathe(0, 8.6, 0, [[3.4, 0], [3.2, 2], [1.4, 4], [0, 6]], 10, C.cream, o); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.box(-10 + i * 4, 2, s * 13.05, 1.2, 1.8, .2, C.gold, { ...o, style: S.glow }); g.pop(); }
/* The Jaivana: a six metre bronze barrel on two great wheels */
function jaivana(L, x, y, z) {
  const g = L.g, o = { keep: true }; g.rod([x, y + 1.6, z + 2.6], [x, y + 2.9, z - 3.5], .62, C.brass, { ...o, seg: 14, r1: .46, cap: true }).rod([x, y + 2.86, z - 3.32], [x, y + 2.97, z - 3.8], .56, C.gold, { ...o, seg: 14, cap: true }).rod([x, y + 2.95, z - 3.72], [x, y + 2.99, z - 3.84], .28, C.ink, { ...o, seg: 10, cap: true }); for (const t of [.12, .42, .7]) g.rod([x, y + 1.6 + 1.3 * t, z + 2.6 - 6.1 * t], [x, y + 1.6 + 1.3 * (t + .035), z + 2.6 - 6.1 * (t + .035)], .7 - t * .12, C.gold, { ...o, seg: 14, cap: true });
  for (const s of [-1, 1]) { const X = x + s * 1.25; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, R = 1.37; g.rod([X, y + R + Math.sin(a) * R, z - .4 + Math.cos(a) * R], [X, y + R + Math.sin(b) * R, z - .4 + Math.cos(b) * R], .13, C.wood, { ...o, seg: 5 }); if (i % 2) g.rod([X, y + R, z - .4], [X, y + R + Math.sin(a) * R, z - .4 + Math.cos(a) * R], .07, C.wood, o); } } g.rod([x - 1.5, y + 1.37, z - .4], [x + 1.5, y + 1.37, z - .4], .16, C.steel, o).box(x, y + .5, z + 1.2, 1.5, .7, 4.6, C.wood, o);
  for (const a of [-1, 1]) for (const b of [-1, 3.6]) g.rod([x + a * 2.6, y, z + b], [x + a * 2.6, y + 5, z + b], .11, C.steel); g.quad([x - 3.1, y + 4.9, z + 4.3], [x, y + 6, z + 4.3], [x, y + 6, z - 1.6], [x - 3.1, y + 4.9, z - 1.6], C.rose, { both: true, style: S.cloth }).quad([x, y + 6, z + 4.3], [x + 3.1, y + 4.9, z + 4.3], [x + 3.1, y + 4.9, z - 1.6], [x, y + 6, z - 1.6], C.rose, { both: true, style: S.cloth });
  /* wheels, carriage, the barrel in three rising steps, and the shed posts: what you see is what you bump into */
  for (const s of [-1, 1]) L.solid(x + s * 1.25, y, z - .4, .3, 2.74, 2.4); L.solid(x, y, z + 1.2, 1.5, 1.2, 4.6); L.solid(x, y + 1.05, z + 1.7, 1.3, 1.35, 2.2); L.solid(x, y + 1.5, z - .4, 1.2, 1.3, 2); L.solid(x, y + 2, z - 2.5, 1.1, 1.15, 2.4, 0, { bounce: 21 });
  for (const a of [-1, 1]) for (const b of [-1, 3.6]) L.solid(x + a * 2.6, y, z + b, .22, 5, .22);
}

/* ---------- 7 · Nahargarh ---------- */
function nahargarh(L) {
  L.g.cell = 150; /* the hills and the city below are wide and plain: fewer, bigger pieces draw faster */
  L.ground = -58; L.fall = -14; L.fallAt = z => z > 82 ? -34 : -16; L.start = { x: 0, y: -20, z: 202, yaw: 0 };
  /* the Aravalli ridge: a spur runs down the approach, then the slope falls away to the city */
  const R0 = 0x57447f, ROCK = [0x5d4a86, 0x6a5590, 0x4d3d75], n = (x, z) => Math.sin(x * .09 + z * .05) * 2.2 + Math.sin(x * .031 - z * .043) * 4 + Math.sin(x * .19 + 2) * Math.cos(z * .17) * 1.4;
  const hill = (x, z) => { const spur = -10 - Math.max(0, z - 60) * .115, side = Math.max(0, Math.abs(x) - 11), a = z > 40 ? spur - Math.pow(side, 1.25) * .42 : -1e3, d = Math.max(0, Math.hypot(x, z * .92) - 47), b = -10 - Math.pow(d, 1.16) * .3; return Math.max(-58.5, Math.max(a, b) - Math.max(0, z - 212) * .7 + n(x, z) * Math.min(1, (side + (z > 40 ? 0 : d * .2)) * .12)); };
  const Q = 11; for (let i = -22; i < 22; i++) for (let j = -20; j < 27; j++) { const x = i * Q, z = j * Q, p = (a, b) => [a, hill(a, b), b]; const h = [p(x, z + Q), p(x + Q, z + Q), p(x + Q, z), p(x, z)]; if (h.every(k => k[1] < -58) || Math.abs(x + Q / 2) < 33 && Math.abs(z + Q / 2) < 33) continue; const face = (a, b, c) => { const m = Math.floor((a[1] + b[1] + c[1] + 180) / 18); L.g.tri(a, b, c, ROCK[m % 3], { id: 30 + m }); }; face(h[0], h[1], h[2]); face(h[0], h[2], h[3]); }
  const boulder = (x, z, r, y = hill(x, z)) => L.g.lathe(x, y - r * .35, z, [[r * .75, 0], [r * L.r.range(.95, 1.2), r * .4], [r * .8, r * .95], [r * .35, r * 1.25], [0, r * 1.3]], 6, L.r.pick(ROCK), { bands: true });
  const thorn = (x, z) => { const y = hill(x, z), h = L.r.range(1.6, 3); L.g.rod([x, y - .4, z], [x + .3, y + h * .6, z], .13, C.wood); for (let k = 0; k < 3; k++) L.g.lathe(x + L.r.range(-.9, .9), y + h * .5 + k * .5, z + L.r.range(-.9, .9), [[.1, 0], [1.2, .3], [.8, .7], [0, .9]], 6, k % 2 ? 0x3f6a62 : 0x4c7a68); };
  for (let i = 0; i < 150; i++) { const near = i < 70, x = near ? (L.r() < .5 ? -1 : 1) * L.r.range(11, 32) : L.r.range(-190, 190), z = near ? L.r.range(66, 214) : L.r.range(-170, 200); if (Math.abs(x) < 44 && Math.abs(z) < 44 || hill(x, z) < -50 || Math.abs(x) < 10 && z > 0) continue; if (i % 3) thorn(x, z); else boulder(x, z, L.r.range(1.2, 3.4)); }
  /* the ridge wall that joins Jaigarh to Nahargarh, on both shoulders of the climb */
  for (const s of [-1, 1]) { const pts = []; for (let z = 210; z >= 40; z -= 8.5) { const x = s * (19 + Math.sin(z * .045 + s) * 5); pts.push([x, hill(x, z) - 1, z]); } rampart(L, pts, 0x7a5a96, 5.4); for (const z of [196, 146, 96]) { const x = s * (19 + Math.sin(z * .045 + s) * 5), y = hill(x, z); L.g.cyl(x, y - 4, z, 4.2, 3.5, 12, 10, 0x7a5a96, { style: S.brick }).cyl(x, y + 8, z, 4, 4, .9, 10, 0xd9c6ee); L.dome(x, y + 8.9, z, 2.7, 0xcdb6e6); } }
  { const w = []; for (let k = 0; k <= 13; k++) { const x = -30 - k * 9.5, z = -36 - k * 8 - Math.sin(k * .9) * 9; w.push([x, Math.max(-50, hill(x, z)) + 1, z]); } rampart(L, w, 0x7a5a96, 4.5); }
  madhavendra(L, 0, .5, -47, 1.35, 0, 6); L.solid(0, -20, -48, 68, 34, 12);
  amer(L, 98, -53, 92, 1.15, -Math.PI / 2 + .62); jalFar(L, -178, -57, -20, .8);
  { const k = 0x5c5886; for (let q = 0; q < 9; q++) L.g.lathe(60 + q * 26, -58, 232 + Math.sin(q) * 10 - q * 6, [[46, 0], [26, 20], [9, 38], [0, 42]], 8, q % 2 ? k : 0x4d4a78); jaigarh(L, 150, -19, 196, .9, -Math.PI / 2 - .25); }
  /* the climb: rock ledges, a broken rampart to run along, then the steps to the gate */
  const rock = (x, y, z, w, d) => { L.slab(x, y, z, w, 13, d, { c: ROCK[1], topStyle: S.plain, top: 0x8d6ca8 }); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) boulder(x + a * (w / 2 + .2), z + b * (d / 2 - .8), L.r.range(1.1, 1.9), y - 1.6); return L; };
  rock(0, -20, 195, 16, 24).relay(0, -20, 197, 0, 60).pots(-6, -20, 200, 2).tip(0, -20, 200, 8, 'From Jaigarh, follow the old wall up to Nahargarh').tip(5, -20, 192, 4.5, 'The Jaivana still kicks. Jump on the barrel'); jaivana(L, 5.4, -20, 190); rock(-3.5, -18, 172, 9, 11); rock(4, -16.2, 155, 9, 11); L.foe('kite', 0, -13, 163).foe('kite', 3, -11, 144);
  L.blue(-1.2, -16.5, 136, .9, 9.5, 21); L.foe('turret', 6, -16.2, 151); rock(-4, -13, 112.4, 11, 17).relay(-4, -13, 117, 0, 50); L.foe('shield', -3, -8.5, 103).foe('kite', 4, -6, 98).foe('turret', -8, -13, 106.5);
  L.ramp(-1, -5, 98, 8, 8, 14, 0, { steps: 18, c: 0x7a5a96, top: 0xd9c6ee, style: S.brick }); L.ramp(0, 0, 85.5, 7, 5, 9, 0, { steps: 11, c: 0x7a5a96, top: 0xd9c6ee, style: S.brick }); L.slab(0, -5, 90.4, 11, 9, 1.5, { c: 0x7a5a96, style: S.brick });
  const F = 0x7a5a96; L.slab(0, 0, 70, 14, 20, 22, { c: F, style: S.brick }); L.relay(0, 0, 71, 0, 26).gate(0, 0, 60, 6, 6, 2, 0, F, 0xd9c6ee).foe('kite', 0, 4, 52).foe('kite', -4, 5, 46).foe('kite', 4, 5, 46);
  L.slab(1.5, -.6, 47.5, 6, 20, 5, { c: F, style: S.brick }); L.slab(0, 0, 0, 72, 22, 72, { c: F, style: S.brick, topStyle: S.brick, top: 0x8d6ca8 }); L.relay(0, 0, 33, 0, 60);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const u = (i - 4) * 8, ns = s % 2 === 0; if (s === 2 && Math.abs(u) < 5) continue; const x = ns ? u : (s === 1 ? 35.4 : -35.4), z = ns ? (s === 0 ? -35.4 : 35.4) : u; L.g.box(x, 0, z, ns ? 5 : 1.2, 1.5, ns ? 1.2 : 5, F).box(x, 1.5, z, ns ? 2.4 : 1.2, 1, ns ? 1.2 : 2.4, 0xd9c6ee); L.solid(x, 0, z, ns ? 5 : 1.2, 2.5, ns ? 1.2 : 5); }
  L.nodes = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = a * 22, z = b * 20; L.slab(x, 5.5, z, 7, 5.5, 7, { c: F, style: S.facade }); L.blue(x - a * 5.6, 0, z, .6, 6.5, 13); L.ramp(x, 5.5, z - b * 6.7, 4, 5.5, 6.4, b > 0 ? Math.PI : 0, { c: C.gold }); L.chhatri(x + a * 7.4, 0, z + b * 8, 1.3, 0xd9c6ee); L.nodes.push([x, 5.5, z]); L.hook(x * .55, 12, z * .5); L.g.cyl(x * .55, 0, z * .5, .22, .14, 12.8, 6, C.gold, { keep: true }); L.solid(x * .55, 0, z * .5, .4, 12, .4); }
  L.awning(-30, 2.8, 0, 6, 5, Math.PI / 2, C.gold, 18).awning(30, 2.8, 0, 6, 5, -Math.PI / 2, C.rani, 18); L.item('rocket', -14, 1, 0).item('ladi', 14, 1, 0).item('rocket', 0, 1, -29);
  L.finish(0, 0, 0); L.end.locked = true; L.boss = { x: 0, y: 0, z: 0 };
  L.diya(-22, 8.9, -20).diya(30, 8, 0).diya(0, 1, -33.4);
  L.tip(0, 0, 70, 6, 'The {boss} feeds every jammer in Jaipur').tip(0, 0, 30, 6, 'Break the lit spools on the towers, then hit the core');
  L.go([0, -20, 202], [0, -20, 184.6, 'j'], [-3, -18, 172], [-2, -18, 167.6, 'j'], [3.6, -16.2, 156], [1.2, -16.2, 150.6, 'j'], [-.2, -14, 144, 'w'], [-.2, -13, 128, 'j'], [-3.6, -13, 115], [-1, -13, 106], [-1, -5, 92], [0, -5, 90.4], [0, 0, 80], [0, 0, 60], [0, 0, 60, 'j'], [1.5, -.6, 47.5], [1.5, -.6, 45.8, 'j'], [0, 0, 33]);
  const r = L.r; L.claim(0, 0, 80, 170);
  for (let i = 0; i < 300; i++) { const a = r() * TAU, R = r.range(120, 380), x = Math.cos(a) * R, z = 20 + Math.sin(a) * R, w = r.range(9, 18), h = r.range(6, 20); if (hill(x, z) > -57 || Math.hypot(x - 90, z - 100) < 92 || Math.hypot(x + 178, z + 20) < 60) continue; L.g.box(x, -58, z, w, h, w, r.pick(L.walls), { style: S.facade, topStyle: S.roof, top: 0x8a6aa6 }); if (r() < .16) L.dome(x, h - 58, z, w * .26, 0xcdb6e6); if (i % 3 === 0) L.g.ball(x + w * .3, h - 57.4, z, .7, C.gold, { style: S.glow, seg: 5, rows: 4 }); }
  L.g.quad([-700, -58, 700], [700, -58, 700], [700, -58, -700], [-700, -58, -700], 0x43356e); L.noCity = true;
}

/* ---------- endless: roofs made one block at a time ---------- */
export const ENDLESS = { id: 'endless', name: 'Endless Rooftops', hi: 'अंतहीन', when: 'Any hour', line: 'The static is behind you. Keep running.', endless: true, colors: PINKS, medals: [0, 0, 0, 0] };
export function endlessChunk(L, n, z, y, x) {
  const r = L.r, hard = Math.min(1, n / 22), k = n < 2 ? 0 : r.int(0, 8); L.taken = []; const nx = Math.max(-14, Math.min(14, x + r.range(-4, 4)));
  let end, ny = y, len; const deco = (cx, cz, w, d, h) => { const s = r() < .5 ? -1 : 1; const q = r(); if (q < .3) L.tank(cx + s * (w / 2 - 1.4), h, cz); else if (q < .55) L.pots(cx + s * (w / 2 - 1.6), h, cz, 2); else if (q < .8) L.chhatri(cx + s * (w / 2 - 2.2), h, cz - d * .2, .9); else L.crates(cx + s * (w / 2 - 1.2), h, cz); };
  const gap = 5 + hard * 4 + r() * 1.5; const foe = (fx, fy, fz) => L.foe(r() < hard * .35 ? r.pick(['fighter', 'shield']) : 'kite', fx, fy, fz);
  if (k <= 2) { ny = Math.max(-5, Math.min(9, y + r.range(-2.4, 1.6))); len = r.range(18, 26); const c = z - gap - len / 2, w = r.range(9, 13); L.roof(nx, c, w, len, ny); deco(nx, c, w, len, ny); foe(nx, ny + 3.6, c + r.range(-6, 6)); if (k === 2) { L.slab(nx, ny + 3.3, c, w, 2.1, .5, { c: C.gold }).sign(nx, ny + 1.3, c + .3, r.int(0, 15), Math.min(7, w - 2)); } L.go([x, y, z + 1, 'j'], [nx, ny, z - gap - 3]); if (k === 2) L.go([nx, ny, c + 5, 's'], [nx, ny, c - 4]); end = z - gap - len; }
  else if (k === 3) { const s = r() < .5 ? -1 : 1; L.blue(x + s * 4.2, y - 3, z - 14, .8, 10, 23); foe(x, y + 5, z - 16); L.roof(x, z - 38, 13, 20, y, { rail: [s > 0 ? 'w' : 'e'] }); deco(x, z - 38, 13, 20, y); L.go([x + s * 2.4, y, z + 1, 'j'], [x + s * 3.2, y + 2, z - 13, 'w'], [x + s * 3.2, y + 2, z - 22, 'j'], [x, y, z - 33]); end = z - 48; return [end, y, x]; }
  else if (k === 4) { L.blue(x + 4.2, y - 3, z - 13, .8, 11, 19).blue(x - 4.2, y - 2, z - 31, .8, 12, 19); foe(x, y + 6, z - 26); L.roof(x, z - 54, 13, 20, y + 1); deco(x, z - 54, 13, 20, y + 1); L.go([x + 2.4, y, z + 1, 'j'], [x + 3.2, y + 2, z - 12, 'w'], [x + 3.2, y + 2, z - 19, 'j'], [x - 3.2, y + 3, z - 30, 'w'], [x - 3.2, y + 3, z - 38, 'j'], [x, y + 1, z - 49]); return [z - 64, y + 1, x]; }
  else if (k === 5) { L.pole(x, y + 10, z - 17, r() < .5 ? 1 : -1, -26); foe(x + r.range(-3, 3), y + 6, z - 24); L.roof(x, z - 43, 13, 20, y + 1); deco(x, z - 43, 13, 20, y + 1); L.go([x, y, z + 1, 'j'], [x, y + 8, z - 5, 'l'], [x, y + 1, z - 39]); return [z - 53, y + 1, x]; }
  else if (k === 6) { L.awning(x, y - 1, z - gap - 1.6, 6, 4.4, 0, undefined, 19); ny = y + 2.6; L.roof(x, z - gap - 20.5, 12, 21, ny); foe(x, ny + 3.5, z - gap - 18); L.go([x, y, z + 1, 'j'], [x, y - 1, z - gap - 1.6, 'u'], [x, ny, z - gap - 16]); return [z - gap - 31, ny, x]; }
  else if (k === 7) { for (let i = 0; i < 4; i++) { L.roof(x + (i % 2 ? 2.6 : -2.6), z - 8 - i * 9.5, 5, 5, y + i * .6, {}); } foe(x, y + 5, z - 27); L.roof(x, z - 55, 12, 18, y + 1); L.go([x, y, z + 1, 'j']); for (let i = 0; i < 4; i++) L.go([x + (i % 2 ? 2.6 : -2.6), y + i * .6, z - 8.6 - i * 9.5, 'j']); L.go([x, y + 1, z - 50]); return [z - 64, y + 1, x]; }
  else { L.roof(x, z - gap - 14, 11, 28, y, { rail: ['e', 'w'] }).ramp(x, y + 3.6, z - gap - 23, 5, 3.6, 8); L.foe('turret', x + 3.4, y, z - gap - 14); foe(x, y + 9, z - gap - 38); L.roof(x, z - gap - 52, 13, 20, y + 1.5); L.go([x, y, z + 1, 'j'], [x, y, z - gap - 13], [x, y + 3.6, z - gap - 26.4, 'j'], [x, y + 1.5, z - gap - 47]); return [z - gap - 62, y + 1.5, x]; }
  return [end, ny, nx];
}
