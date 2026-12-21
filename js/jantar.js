// Samrat Yantra, seen broadside from the western road. The inclined edge
// and both dial faces share the city's existing instanced masonry batches.
export function jantar({block, instance, column, cast, foot, addSolid, lite, chhatri}) {
  const x = -58, z = -15, stone = 0xf2b76a, lime = 0xffefd4, ochre = 0xc77639;
  const shadow = 0x733d33, ink = 0x50384a;
  // Turn the box's local X axis toward +Z before pitching it in the YZ plane.
  function beam(cx, y, cz, length, height, thickness, slope, color) {
    block(color, cx, y, cz, length, height, thickness, -Math.PI / 2, slope);
  }
  block(ochre, x, .18, z, 8.6, .36, 19.6);
  block(lime, x, .43, z, 8.4, .16, 19.35);
  foot(x, z, 4.3, 9.8);
  cast(x, z, 4.3, 9.8, .5);

  // The staircase and continuous marble edges meet at the same summit.
  const summit = z - 6, run = 14.7, rise = 7.65, steps = 28;
  const length = Math.hypot(run, rise), slope = -Math.atan2(rise, run);
  for (let i = 0; i < steps; i++) {
    const cz = summit + run * (i + .5) / steps;
    const h = rise * (1 - i / steps);
    block(stone, x, .5 + h / 2, cz, 2.06, h, run / steps);
    block(lime, x, .52 + h, cz, 2.12, .09, run / steps);
    cast(x, cz, 1.03, run / steps / 2, h + .5);
  }
  for (const s of [-1, 1]) {
    const u = x + s * 1.08;
    beam(u, .57 + rise / 2, summit + run / 2, length, .65, .27, slope, ochre);
    beam(u, .91 + rise / 2, summit + run / 2, length, .12, .33, slope, lime);
  }
  // The roof pavilion rests on the vertical end of the gnomon.
  const peak = summit - 1.19;
  block(stone, x, 4.33, peak, 2.48, 7.66, 2.4);
  block(ochre, x, 8.14, peak, 2.85, .3, 2.78);
  block(lime, x, 8.35, peak, 3.07, .15, 2.96);
  chhatri(x, 8.42, peak, 1.1, stone);
  cast(x, peak, 1.3, 1.35, 10.4);
  for (const s of [-1, 1]) {
    const u = x + s * 1.26;
    for (const offset of [-.88, .88]) block(lime, u, 4.32, peak + offset, .11, 7.6, .13);
    block(shadow, u, 5.88, peak, .12, 1.83, .88);
    block(lime, u, 4.93, peak, .23, .14, 1.22);
    for (const offset of [-.24, 0, .24]) block(stone, u + s * .07, 5.88, peak + offset, .08, 1.82, .07);
  }

  // Curved stone scales. Radial tick marks share the exact angular spacing
  // of the slabs below them, including the one at the centre of the arc.
  const count = lite ? 20 : 32, radius = 8.1, delta = 2.12 / count;
  const chord = 2 * (radius + .52) * Math.tan(delta / 2);
  for (const s of [-1, 1]) {
    const u = x + s * 3.1;
    for (let i = 0; i <= count; i++) {
      const a = (i - count / 2) * delta;
      const y = 9.64 - radius * Math.cos(a), cz = z - .14 + radius * Math.sin(a);
      const major = i % 4 === 0;
      beam(u, y, cz, chord, 1.04, 1.55, a, ochre);
      beam(u + s * .78, y, cz, chord, .8, .06, a, lime);
      beam(u + s * .82, y, cz, major ? .105 : .054, major ? .71 : .36, .05, a, ink);
      if (major) {
        instance(column, stone, u, y / 2, cz, .57, y, .57);
        block(lime, u, .7, cz, 1.37, .36, 1.28);
        cast(u, cz, .73, .64, y);
      }
    }
  }
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++)
    addSolid(x + s * 2, z + i * 2.45, 2.3, i < -1 ? 10 : 5);
}
