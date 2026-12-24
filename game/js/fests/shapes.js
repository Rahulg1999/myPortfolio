/* Flat shapes the festivals share. An outline is a list of [x, y] points, counter-clockwise, seen from the front. */
import * as T from 'three';
import { S } from '../mesh.js';
import { C, INK } from '../parts.js';
import { TAU } from '../core.js';

/* unshaded, and coloured even before the network is back */
export const G = { keep: true, style: S.glow };
/* the id for things too small for an ink line: rain, snow, sparks, far birds. Works on quad, tri, ball and lathe */
export const SOFT = 1;
/* fill an outline at depth z with one id, so no ink inside it. m is the middle to fan from when the shape has dents */
export const flat = (g, p, z, c, id, m) => { const o = { ...G, id }; if (m) fan(g, p, z, c, id, m); else for (let i = 1; i < p.length - 1; i++) g.tri([...p[0], z], [...p[i], z], [...p[i + 1], z], c, o); };
export const fan = (g, p, z, c, id, at = [0, 0], o = G) => p.forEach((a, i) => g.tri([...at, z], [...a, z], [...p[(i + 1) % p.length], z], c, { ...o, id }));
/* fill any outline, however dented. A third number in a point pushes it forward */
export const fill = (g, p, z, c, id, o = G) => { for (const f of T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(q[0], q[1])), [])) g.tri(...f.map(i => [p[i][0], p[i][1], z + (p[i][2] || 0)]), c, { ...o, id }); };
export const flip = p => p.map(([x, y]) => [-x, y]).reverse();
export const disc = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);
export const star = (x, y, R, q = .45) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + TAU / 4, r = i % 2 ? R * q : R; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/* the same outline, d wider all round: that is how every enemy gets its white edge */
export const grow = (p, d) => p.map((b, i) => { const n = (q, r) => { const x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }, u = n(p.at(i - 1), b), v = n(b, p[(i + 1) % p.length]), k = d / Math.max(.5, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k, ...b.slice(2)]; });
export const rim = (g, list, d) => { for (const p of list) flat(g, grow(p, d), -.16, C.white, 201); };
export const brow = (g, y, z, s, id) => { for (const k of [-1, 1]) g.quad([0, y, z], [k * .56 * s, y + .34 * s, z], [k * .5 * s, y + .56 * s, z], [0, y + .26 * s, z], INK, { ...G, id }); };
