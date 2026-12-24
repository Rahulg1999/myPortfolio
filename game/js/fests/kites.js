/* Makar Sankranti: the original look, and what any festival falls back to for a field it leaves out. */
import { S } from '../mesh.js';
import { C, K, INK, HOT, PLUM, KITES, CLOTHS, kiteShape, eye, turban } from '../parts.js';

/* white edge, then the body: every jammer has one so it stands out from the friendly things in the sky */
const rimmed = (g, s, a, b) => { g.at(0, 0, -.16); kiteShape(g, s * 1.28, C.white, C.white, false, S.glow); g.pop(); kiteShape(g, s, a, b, false, S.glow); };

export default {
  id: 'kites', name: 'Sankranti', hi: 'मकर संक्रांति', greet: 'Happy Sankranti',
  /* one kite, many kites. "Cut 3 more kites", "Kites cut", and what flashes up for a shot and for the line */
  words: { one: 'kite', many: 'kites', do: 'cut', done: 'cut', hit: 'Popped', line: 'Kaata!' },
  /* menu icon, 48 by 78. The number sits at 24,33 inside .face, which must stay light enough to read it on */
  icon: '<path class="tail" d="M24 50q6 5 0 10t0 10"/><path class="face" d="M24 4L44 25 24 50 4 25z"/>', spar: '<path class="spar" d="M24 4V50M4 25Q24 13 44 25"/>',

  /* Enemies face +z and are centred on 0,0,0. Hit radius is 1.05 for kite, 1.7 for fighter, 1.4 for shield, so the body should fill about that much. */
  foes: {
    kite(g) { rimmed(g, 1.05, HOT, PLUM); eye(g, 0, .08, .13, .36); g.rod([-.42, .62, .1], [-.05, .42, .16], .06, INK, K).rod([.42, .62, .1], [.05, .42, .16], .06, INK, K); },
    fighter(g) {
      g.at(0, 0, -.16); kiteShape(g, 2.2, C.white, C.white, false, S.glow); g.pop(); kiteShape(g, 1.8, PLUM, HOT, false, S.glow); g.tri([-1.5, .2, 0], [-2.5, .9, -.3], [-1.1, .65, 0], C.gold, { both: true, keep: true }).tri([1.5, .2, 0], [1.1, .65, 0], [2.5, .9, -.3], C.gold, { both: true, keep: true });
      eye(g, -.42, .2, .16, .32); eye(g, .42, .2, .16, .32); g.rod([-.85, .78, .1], [-.12, .48, .22], .09, C.white, K).rod([.85, .78, .1], [.12, .48, .22], .09, C.white, K); for (let i = -2; i <= 2; i++) g.tri([i * .16 - .08, -.42, .2], [i * .16 + .08, -.42, .2], [i * .16, -.72, .22], C.white, { both: true, keep: true });
    },
    /* the game adds the brass disc at z .55 by itself: gold disc always means "from behind" */
    shield(g) { g.at(0, 0, -.16); kiteShape(g, 1.52, C.white, C.white, false, S.glow); g.pop(); kiteShape(g, 1.2, 0x2f49c8, C.gold, false, S.glow); eye(g, 0, .55, .12, .28); }
  },
  /* one link of what trails below a flyer; n links on the small ones, big on the fighter, 0 for none */
  tail: { n: 5, big: 7, make(g) { g.tri([-.2, .16, 0], [.2, .16, 0], [0, 0, 0], C.gold, { both: true, keep: true }).tri([0, 0, 0], [.2, -.16, 0], [-.2, -.16, 0], C.gold, { both: true, keep: true }); } },
  /* what the watchmen wear: y is where it sits, r the radius of the head */
  hat: turban,

  /* The friendly crowd high in the sky. far(colour) fades it towards the air so nobody mistakes it for a target.
     move sets position p and rotation e for one of them: k is [x, y, z, size, phase, speed], t the time. */
  sky: {
    make: KITES.slice(0, 5).map((c, i) => (g, far) => kiteShape(g, 1, far(c), far(KITES[(i + 2) % 7]), true, S.glow)),
    move(k, t, p, e) { const a = t * k[5] + k[4]; p.set(k[0] + Math.sin(a) * 5, k[1] + Math.sin(a * 1.7) * 2.4, k[2] + Math.cos(a * .8) * 4); e.set(-.35 + Math.sin(a * 1.3) * .2, k[4] + Math.sin(a * .5) * .7, Math.sin(a * 1.9) * .5); }
  },
  /* One piece hanging from a string at x,y,z. The string runs along ux,uz. About .66 wide and .75 tall. o.gate is true on the relay gates. */
  flag(g, x, y, z, ux, uz, i, o) { g.tri([x - ux * .33, y, z - uz * .33], [x, y - .7, z], [x + ux * .33, y, z + uz * .33], o.gate ? i % 2 ? C.gold : C.white : CLOTHS[i % 6], o); },

  scrap: [C.gold, C.rani, C.teal, C.red, C.white], /* paper that flies out of a hit */
  burst: ['cream', 'red'], /* puffs on a hit: cream gold red rani teal smoke green violet ochre white blue */
  dust: ['cream'], /* what flies up from the runner's feet, one of these each time */
  /* the spool at the fort: its name, its cheer when it goes down, what sits on its head (a ball of radius 2.3 at 0,0,0 facing +z), and its wheel colours */
  boss: { name: 'Charkhi', down: 'वो काटा!', wheel: [C.red, C.gold], hat(g) { turban(g, 1.2, 2.1, C.rani); } }

  /* Optional, and all empty for kites:
     air:   { n, size: [a, b], fall, wind, sway, spin, make: [g => ...] }  small things falling past the runner, metres a second
            (give them the SOFT id from shapes.js; streak: true keeps them upright, for rain)
     skin:  1 snow lying about, 2 gulal thrown on walls and roofs, 3 wet with puddles
     beads: { a, b, glow }  two colours of lights or marigolds along every roof edge and swagged under every parapet
     mood:  m => ({ ...m, ... })  the level's light; mix() helps
     piece: (g, r) => {}  a set piece on some city roofs, 4 to 9 m tall, within 3 m of 0,0, facing +z
     bit:   (g, colour) => {}  the shape of a scrap, about 1 across
     fireworks: seconds between bursts far off, with sparks: [three colours]
     kill:  extra sound on a hit: crack splat pop jingle thump drip
     beat:  extra player in the band: bells dhol sparkle */
};
