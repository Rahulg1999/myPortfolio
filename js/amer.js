import {Shape, ShapeGeometry} from 'three';

// Amer's stepped palace and painted Ganesh Pol. All the cusped openings
// from the entrance to the upper gallery share one low-poly profile.
export function amer({block, instance, column, wallFor, facade, cast, foot, addSolid, lite, chhatri}) {
  const sand = 0xe3a044, amber = 0xffc66d, clay = 0xba5d32, plaster = 0xffeab4;
  const ivory = 0xfff4d7, shade = 0x442234, wood = 0x763d32, jade = 0x27695c;
  const shape = new Shape();
  shape.moveTo(-.5, 0);
  shape.lineTo(-.5, .58);
  shape.quadraticCurveTo(-.54, .73, -.415, .745);
  shape.quadraticCurveTo(-.42, .83, -.30, .85);
  shape.quadraticCurveTo(-.185, .88, 0, 1);
  shape.quadraticCurveTo(.185, .88, .30, .85);
  shape.quadraticCurveTo(.42, .83, .415, .745);
  shape.quadraticCurveTo(.54, .73, .5, .58);
  shape.lineTo(.5, 0);
  const recess = new ShapeGeometry(shape, lite ? 2 : 4);
  const arch = (color, x, y, z, w, h) => instance(recess, color, x, y, z, w, h, 1);
  function ledge(x, y, z, w, d) {
    block(clay, x, y - .18, z, w + .25, .24, d + .25);
    block(plaster, x, y, z, w + .62, .16, d + .62);
  }

  // Retaining wall set back from the bend in the northern road.
  block(sand, 33, 2.8, -121, 32, 5.6, 11.5);
  block(clay, 33, .58, -121, 32.4, 1.16, 11.8);
  ledge(33, 5.6, -121, 32, 11.5);
  cast(33, -121, 16, 5.75, 5.6);
  foot(33, -121, 16, 5.75);
  for (const z of [-123.8, -118.2]) {
    for (let i = 0; i <= 6; i++) addSolid(20 + i * 13 / 3, z, 3.13, 14);
  }
  for (let i = 0; i < 28; i++) {
    const x = 17.475 + i * 1.15;
    block(amber, x, 5.98, -115.57, .79, .82, .54);
    if (i % 2) block(wood, x, 4.18, -115.21, .21, .86, .14);
  }
  function bastion(x, z, h) {
    for (const [y, r, height, color] of [
      [h / 2, 2.28, h, sand], [.64, 2.45, 1.28, clay],
      [h - .48, 2.36, .35, clay], [h - .16, 2.5, .32, plaster]
    ]) instance(column, color, x, y, z, r, height, r, Math.PI / 8);
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) * Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a);
      block(amber, x + 2 * dx, h + .38, z + 2 * dz, .58, .78, .5, a);
      if (i % 2 === 0) block(wood, x + 2.18 * dx, h - 1.75, z + 2.18 * dz, .21, 1, .14, a);
    }
    chhatri(x, h, z, 1.16, amber);
    addSolid(x, z, 2.45, h + 4);
    foot(x, z, 1.94, 1.94);
    cast(x, z, 2.2, 2.2, h);
  }
  bastion(18.8, -117.3, 7.4);
  bastion(47.1, -115.15, 8.3);

  // Recessed tiers of jharokhas climb higher on the west side.
  function wing(x, z, w, d, y, h, bays, color) {
    instance(wallFor(bays, 1), color, x, y + h / 2, z, w, h, d, 0, 0, facade);
    ledge(x, y + h, z, w, d);
    cast(x, z, w / 2, d / 2, y + h);
  }
  wing(27, -121.5, 16, 9, 5.6, 3.9, 7, amber);
  wing(40.8, -121.7, 11.6, 8.6, 5.6, 3.2, 5, plaster);
  wing(27.4, -123, 11, 6, 9.5, 3.25, 5, plaster);
  wing(39.6, -123.8, 7.7, 4.2, 8.8, 2.8, 3, amber);
  chhatri(23.3, 12.8, -121.6, 1.24, amber);
  chhatri(31.5, 12.8, -121.6, 1.01, plaster);
  chhatri(42.1, 11.6, -122.9, 1.1, plaster);

  // Painted borders, brass-studded timber doors and a screened balcony.
  block(amber, 33, 5.3, -114.3, 9.5, 10.6, 5.4);
  block(plaster, 33, 3.8, -111.56, 8.6, 7.6, .18);
  addSolid(31.2, -114.4, 2.94, 13);
  addSolid(34.8, -114.4, 2.94, 13);
  cast(33, -114.3, 4.75, 2.7, 11);
  foot(33, -114.3, 4.75, 2.7);
  for (const [c, z, w, h] of [
    [clay, -111.43, 6.4, 7.15], [ivory, -111.39, 6.05, 6.95],
    [jade, -111.35, 5.67, 6.72], [amber, -111.31, 5.36, 6.52],
    [shade, -111.27, 4.8, 6.16], [wood, -111.23, 4.16, 5.52]
  ]) arch(c, 33, 0, z, w, h);
  block(shade, 33, 2.75, -111.19, .09, 5.5, .04);
  for (const sign of [-1, 1]) {
    const x = 33 + sign * 3.75;
    block(jade, x, 3.8, -111.39, .65, 7.6, .2);
    for (let i = 0; i < 7; i++)
      block(plaster, x, .68 + i * 1.03, -111.24, .4, .4, .13, 0, Math.PI / 4);
    for (let i = 0; i < 3; i++) {
      block(shade, 33 + sign * 1.07, .77 + i * 1.24, -111.17, 1.9, .14, .09);
      if (!lite) for (const u of [.39, 1.08, 1.74])
        block(amber, 33 + sign * u, .77 + i * 1.24, -111.1, .12, .12, .11);
    }
    const relief = 33 + sign * 2.63;
    block(clay, relief, 6.56, -111.35, .92, .92, .15, 0, Math.PI / 4);
    block(amber, relief, 6.56, -111.24, .64, .64, .13);
    block(jade, relief, 6.56, -111.14, .29, .29, .13, 0, Math.PI / 4);
    chhatri(x, 10.6, -112.8, .88, plaster);
  }
  ledge(33, 7.62, -111.66, 9.5, .66);
  ledge(33, 10.6, -114.3, 9.5, 5.4);
  for (let i = -2; i <= 2; i++) {
    const x = 33 + i * 1.68;
    arch(ivory, x, 7.75, -111.49, 1.55, 2.5);
    arch(shade, x, 7.75, -111.44, 1.25, 2.28);
    block(clay, x, 8.08, -111.36, 1.3, .53, .38);
    block(plaster, x, 8.39, -111.29, 1.43, .13, .56);
    if (!lite) for (const u of [-.31, .31])
      block(amber, x + u, 9.01, -111.36, .065, 1.34, .14);
  }
}
