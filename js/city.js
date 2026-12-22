import * as THREE from 'three';
import {hawa} from './hawa.js';
import {amer} from './amer.js';
import {jal} from './jal.js';
import {jantar} from './jantar.js';

// Shortcuts are part of both the road layout and vehicle simulation.
export const ramps = [
  {x: 46, z: 76, width: 8, depth: 10, height: 3},
  {x: -48, z: 25, width: 8, depth: 10, height: 3}
];

const coral = 0xe76d51, terracotta = 0xc85842, peach = 0xffab79, cream = 0xffe5b0;
const ochre = 0xffa12d, blue = 0x19797b, plum = 0x47304a;
const TAU = Math.PI * 2;
export const routes = [
  [[0, 132], [0, -109]],
  [[0, -94], [33, -94]],
  [[-48, 107], [-48, 8], [-32, -8], [-32, -24]],
  [[46, 107], [46, -52], [32, -66]],
  [[-48, 93], [-37, 109], [-22, 109], [-19, 125], [19, 125], [22, 109], [37, 109], [46, 93]],
  [[-48, 82], [46, 82]],
  [[-48, 40], [-26, 40], [-12, 54], [12, 54], [26, 40], [46, 40]],
  [[-48, 8], [46, 8]],
  [[-32, -24], [-15, -24], [0, -9], [15, -24], [46, -24]],
  [[-32, -24], [-45, -42], [-45, -81], [-20, -81], [-20, -55], [-45, -55]],
  [[32, -24], [32, -66], [0, -66], [-20, -55]],
  [[-32, -81], [-32, -94], [-17, -109], [21, -109], [32, -98], [32, -66]]
];

// Roads, paving, sun shadows and the offline boundary share a single atlas.
// The HUD draws its own map from the same route coordinates.
function streets(g, scale, width, depth, dead, rnd) {
  g.scale(scale, scale);
  g.translate(width / 2, depth / 2);
  g.fillStyle = '#efbe8f';
  g.fillRect(-width / 2, -depth / 2, width, depth);
  g.fillStyle = 'rgba(169,85,69,.23)';
  for (let z = -depth / 2; z < depth / 2; z += 2) {
    g.fillRect(-width / 2, z, width, .08);
    for (let x = -width / 2 + (z % 4 ? 0 : 2); x < width / 2; x += 4)
      g.fillRect(x, z, .08, 2);
  }

  g.lineJoin = g.lineCap = 'round';
  function line(points, color, size, dash = []) {
    g.strokeStyle = color;
    g.lineWidth = size;
    g.setLineDash(dash);
    g.beginPath();
    points.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z));
    g.stroke();
  }
  // Draw in passes to make junctions continuous.
  for (const [extra, color] of [[2, '#cf795c'], [1.9, '#f8d09a'], [.8, '#615364'], [.3, '#ffdab2'], [0, '#625664']]) {
    routes.forEach((r, i) => line(r, color, (i ? 8 : 13) + extra));
  }
  g.lineCap = 'butt';
  routes.forEach((r, i) => line(i ? r : [[0, 91], [0, -108]], '#f7c159', .24, [2, 2]));
  for (const z of [122, 76, 33, 0, -16, -61]) {
    for (let x = -5.75; x < 6; x += 1.35) line([[x, z], [x, z + 2.3]], '#f5e8c6', .68);
  }
  for (const x of [-4.7, 4.7]) {
    for (const z of [116, 115, 114, 90, 89, 88, 70, 69, 68, 29, 28, 27])
      line([[x - .9, z], [x, z - .55], [x + .9, z]], '#ffcf65', .34);
  }
  g.fillStyle = 'rgba(249,121,28,.24)';
  g.strokeStyle = '#ffe276';
  g.setLineDash([1.4, .55]);
  g.lineWidth = .7;
  g.beginPath();
  g.arc(dead.x, dead.z, dead.r, 0, TAU);
  g.fill();
  g.stroke();
  for (let i = 0; i < 32000; i++) {
    g.fillStyle = i % 2 ? 'rgba(42,15,36,.06)' : 'rgba(255,244,180,.09)';
    g.fillRect((rnd() - .5) * width, (rnd() - .5) * depth, rnd() * .5, .15);
  }
  // Bake shadow silhouettes as one path, so overlapping shadows stay the same density.
  g.beginPath();
  return (x, z, w, d, h) => {
    const u = h * .74, v = h * -.46;
    g.moveTo(x - w, z + d);
    g.lineTo(x + w, z + d);
    g.lineTo(x + w + u, z + d + v);
    g.lineTo(x + w + u, z - d + v);
    g.lineTo(x - w + u, z - d + v);
    g.lineTo(x - w, z - d);
    g.closePath();
  };
}

// Each bay is one painted, scalloped jharokha. Repeat bays across the street walls.
function windowTile(canvas, tex) {
  const [tile, g] = canvas(192, 256);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 192, 256);
  g.fillStyle = '#ac8684';
  g.fillRect(0, 0, 192, 14);
  g.fillRect(0, 233, 192, 5);
  g.fillStyle = '#ffedd0';
  for (const x of [8, 177]) g.fillRect(x, 0, 7, 256);
  const arch = new Path2D('M37 206V110Q20 77 45 81Q39 56 68 60Q78 48 96 32Q114 48 124 60Q153 56 147 81Q172 77 155 110V206Z');
  g.lineWidth = 15;
  g.strokeStyle = '#fff0ce';
  g.stroke(arch);
  g.fillStyle = '#635568';
  g.fill(arch);
  g.fillStyle = '#291b49';
  g.fillRect(44, 106, 104, 95);
  g.fillStyle = '#ffdfaf';
  for (const x of [67, 94, 121]) g.fillRect(x, 106, 4, 91);
  g.fillRect(25, 187, 142, 18);
  g.fillRect(20, 205, 152, 6);
  g.fillStyle = '#b06e62';
  for (let x = 32; x < 162; x += 12) g.fillRect(x, 190, 7, 12);
  const map = tex(tile);
  map.wrapT = map.wrapS = THREE.RepeatWrapping;
  return map;
}

// A continuous central rib with individual swept, drooping leaflets.
// Root at x=0, tip at x=1 so wind can bend the blade without detaching it.
function palmBlade(lite) {
  const geometry = new THREE.BufferGeometry();
  const positions = [], indices = [];
  const steps = lite ? 5 : 9;
  const spine = t => .24 * Math.sin(Math.PI * t) - .16 * t;
  function vertex(t, side, span) {
    const width = .009 + .2 * Math.sin(Math.PI * t);
    const sweep = Math.min(1 - t, width * .68);
    // Keep the notch on the next leaflet's edge, even at the arch.
    const y = spine(t) + span * (spine(t + sweep) - spine(t) - width * .52);
    positions.push(t + sweep * span, y, side * width * span);
    return positions.length / 3 - 1;
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const a = i / steps, b = (i + 1) / steps;
      const root = vertex(a, side, 0), tip = vertex(b, side, 0);
      const outer = vertex(a, side, 1);
      const point = vertex(b - .18 / steps, side, .96 + .06 * Math.sin(i + side));
      const notch = vertex(b, side, .38);
      indices.push(root, outer, point, root, point, notch, root, notch, tip);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Irregular lobes with darker undersides. Evaluate once per unique vertex
// position so adjoining facets still meet, even on non-indexed geometry.
function crownLobe(lite) {
  const geometry = lite ? new THREE.IcosahedronGeometry(1) : new THREE.DodecahedronGeometry(1);
  const p = geometry.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = 1 + .095 * Math.sin(8 * x + 12 * y - 6 * z);
    p.setXYZ(i, x * r + .08 * y, y * r, z * r);
    const light = .92 + .27 * y;
    colors.push(light + .12 * y, light, light - .13 * y);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Instanced buildings, plantings, bridge and street furniture. Instances share
// geometry and materials. No per-house scene traversal or texture allocation.
export function createCity({scene, camera, scale, width, depth, dead, outline, rnd, canvas, tex, addSolid: solid, tickers, lite, segDist}) {
  const placed = [], lights = [];
  const addSolid = (x, z, r, h) => { placed.push([x, z, r]); solid(x, z, r, h); };
  const [plan, g] = canvas(width * scale, depth * scale);
  const cast = streets(g, scale, width, depth, dead, rnd);
  const stone = new THREE.MeshLambertMaterial({flatShading: true, toneMapped: false});
  const box = new THREE.BoxGeometry();
  const foliage = crownLobe(lite);
  const crowns = stone.clone();
  crowns.vertexColors = true;
  crowns.userData.wind = 'crown';
  crowns.userData.surface = 'leaf';
  stone.userData.surface = 'stone';
  const blade = palmBlade(lite);
  const leaves = new THREE.MeshLambertMaterial({flatShading: true, side: THREE.DoubleSide, toneMapped: false});
  leaves.userData.wind = 'frond';
  leaves.userData.surface = 'leaf';
  const spike = new THREE.ConeGeometry(1, 1, 7);
  const column = new THREE.CylinderGeometry(1, 1, 1, 8);
  const dome = new THREE.SphereGeometry(1, 12, 5, 0, TAU, 0, Math.PI / 2);
  const dummy = new THREE.Object3D();
  const batches = new Map();
  function instance(geo, color, x, y, z, w, h, d, ry = 0, rz = 0, mat = geo === foliage ? crowns : stone) {
    if (!batches.has(geo)) batches.set(geo, {mat, parts: []});
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, ry, rz, 'YXZ');
    dummy.updateMatrix();
    batches.get(geo).parts.push({matrix: dummy.matrix.clone(), color: new THREE.Color(color)});
  }
  const block = (...args) => instance(box, ...args);
  const facade = new THREE.MeshLambertMaterial({map: windowTile(canvas, tex), toneMapped: false});
  facade.userData.surface = 'facade';
  const walls = new Map();
  function wallFor(bays, levels) {
    const key = bays * 10 + levels;
    if (!walls.has(key)) {
      const wall = new THREE.BoxGeometry();
      const uv = wall.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (i < 8 ? 2 : bays), uv.getY(i) * levels);
      walls.set(key, wall);
    }
    return walls.get(key);
  }
  // Dusty skirts and contact shadows tie each facade to its footprint.
  function foot(x, z, w, d) {
    g.fillStyle = 'rgba(74,27,53,.14)';
    for (const p of [.15, .42, .86]) g.fillRect(x - w - p, z - d - p, 2 * (w + p), 2 * (d + p));
  }
  // Fill rectangles leave the shared silhouette path intact while we build it.
  function contact(x, z, radius) {
    const shade = g.createRadialGradient(x, z, 0, x, z, radius);
    shade.addColorStop(0, 'rgba(41,18,45,.64)');
    shade.addColorStop(.4, 'rgba(55,26,53,.32)');
    shade.addColorStop(1, 'rgba(65,30,53,0)');
    g.fillStyle = shade;
    g.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  function palace(x, z, bays, levels, color, angle = 0, crowned = true, solid = true) {
    const w = bays * 3.2, h = levels * 4.3;
    instance(wallFor(bays, levels), color, x, h / 2, z, w, h, 6, angle, 0, facade);
    block(terracotta, x, .4, z, w + .3, .8, 6.3, angle);
    block(cream, x, h, z, w + .9, .4, 6.9, angle);
    block(color, x, h + .6, z, w + .3, .85, 6.3, angle);
    block(peach, x, h + 1.1, z, w + .6, .25, 6.6, angle);
    const dx = Math.cos(angle), dz = -Math.sin(angle);
    if (solid) {
      for (let i = 0; i < bays; i++) {
        const u = (i - (bays - 1) / 2) * 3.2;
        addSolid(x + dx * u, z + dz * u, 3.05, h + 1);
      }
    }
    // Window light spills on the ground along the front of the building.
    for (let i = 0; i < bays; i += 2) {
      const u = (i - (bays - 1) / 2) * 3.2;
      lights.push({x: x + dx * u, z: z + dz * u, r: 9, power: .3});
    }
    foot(x, z, angle ? 3 : w / 2, angle ? w / 2 : 3);
    cast(x, z, angle ? 3 : w / 2, angle ? w / 2 : 3, h);
    // Striped fabric over the bazaars, in alternating dye colours.
    if (!angle && levels <= 2) {
      for (let i = 0; i < bays * 3; i++) {
        const awning = i % 2 ? cream : (x > 0 ? blue : terracotta);
        const ax = x + (i + .5 - bays * 1.5) * (3.2 / 3);
        block(awning, ax, 3.48, z + 3.72, 1.52, .2, 1.08, -Math.PI / 2, -.32);
        block(awning, ax, 3.08, z + 4.42, 1.07, .39, .1);
      }
    }
    if (crowned) {
      for (const u of bays >= 4 ? [2.2 - w / 2, w / 2 - 2.2] : [0])
        chhatri(x + dx * u, h + 1, z + dz * u, 1.9, color);
    }
  }
  function chhatri(x, y, z, r, color) {
    for (const dx of [-.55, .55]) for (const dz of [-.55, .55])
      instance(column, cream, x + dx * r, y + r * .61, z + dz * r, .09 * r, r * 1.25, .09 * r);
    instance(column, color, x, y + r * 1.24, z, r * 1.28, r * .2, r * 1.28);
    instance(column, cream, x, y + r * 1.42, z, r, r * .18, r);
    instance(dome, color, x, y + r * 1.5, z, r, r * 1.12, r);
    instance(spike, ochre, x, y + r * 2.9, z, r * .19, r * .86, r * .19);
  }
  function palm(x, z, h) {
    instance(column, 0x9d5739, x, h / 2, z, .3, h, .3);
    instance(column, 0x733e32, x, .35, z, .39, .7, .39);
    for (let y = 1; y < h - .6; y += lite ? 1.6 : .86)
      instance(column, 0xbb7852, x, y, z, .32, .12, .32);
    instance(foliage, 0x697330, x, h - .19, z, .65, .82, .65);
    const count = lite ? 9 : 12;
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count + .37 * x;
      const length = h * (.41 + .045 * Math.cos(i * 4));
      const tilt = i % 2 ? .39 + .08 * Math.sin(i) : -.16;
      const color = [0x228362, 0x60ac50, 0x1c785b, 0x3ba35a][i % 4];
      instance(blade, color, x, h, z, length, length, length, a, tilt, leaves);
    }
    for (let i = 0; i < 3; i++)
      instance(foliage, 0xac632d, x + .48 * Math.cos(i * 2), h - .58, z + .48 * Math.sin(i * 2), .27, .39, .27);
    addSolid(x, z, .54, h);
    contact(x, z, 1.65);
    cast(x, z, .28, .28, h);
  }
  function garden(x, z, h = 5) {
    // Forked trunks and overlapping, offset crown lobes break up the skyline.
    // Phase the growth by location without consuming the seeded street RNG.
    const phase = x * 2.31 + z * .71;
    const radius = 1.2 + h * .17 + .24 * Math.sin(phase);
    instance(column, 0x79513a, x, h * .3, z, .32, h * .6, .32);
    for (let i = 0; i < 3; i++) {
      const a = phase + i * 2.09, dx = Math.cos(a), dz = -Math.sin(a);
      const reach = radius * (.47 + .12 * Math.cos(a * 3.5));
      const rise = h * (.23 + .038 * i);
      instance(column, 0x88543a, x + dx * reach * .5, h * .34 + rise * .5, z + dz * reach * .5,
        .17, Math.hypot(reach, rise), .17, a, -Math.atan2(reach, rise));
      instance(foliage, [0x277958, 0x459953, 0x6cae49][i], x + dx * reach, h * .39 + rise, z + dz * reach,
        radius * .76, h * .215, radius * .62, a, .23 * Math.sin(a));
    }
    const bloom = Math.sin(phase * 4) > .64;
    instance(foliage, bloom ? 0xed7755 : 0x83b844, x + .38 * Math.cos(phase), h * .82, z + .38 * Math.sin(phase),
      radius * .73, h * .21, radius * .71, phase);
    addSolid(x, z, .89, h);
    contact(x, z, 2.95);
    cast(x, z, .32, .32, h * .45);
    for (let i = 0; i < 5; i++) {
      const a = phase + i * 1.3, dx = Math.sin(a), dz = Math.cos(a);
      const height = .67 + rnd() * .56;
      instance(foliage, i % 2 ? 0x85a638 : 0x378a50, x + dx * 1.12, .54, z + dz * 1.12, .92, height, 1, a);
      if (i % 2) continue;
      instance(foliage, i ? 0xf04268 : 0xff7854, x + dx * 1.48, height + .35, z + dz * 1.48, .48, .4, .48, a);
      if (!lite) instance(foliage, 0xffb285, x + dx * 1.75, height + .49, z + dz * 1.75, .18, .17, .18);
    }
  }
  // Festival flags between the gateway turrets, cut as a single mesh.
  for (const x of [-10.75, 10.75]) instance(column, plum, x, 11, 91, .10, 8.5, .10);
  const pennants = new THREE.BufferGeometry();
  const points = [], pigment = [];
  for (let i = -9; i <= 9; i++) {
    const x = i * 1.13, y = 12.8 + .017 * x * x;
    const color = new THREE.Color([coral, ochre, blue, cream][(i + 9) % 4]);
    points.push(x - .56, y - .019 * x, 91, x, y - 1.26, 91, x + .56, y + .019 * x, 91);
    for (let j = 0; j < 3; j++) pigment.push(color.r, color.g, color.b);
  }
  pennants.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  pennants.setAttribute('color', new THREE.Float32BufferAttribute(pigment, 3));
  const cloth = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, toneMapped: false});
  cloth.userData.surface = 'cloth';
  scene.add(new THREE.Mesh(pennants, cloth));
  // Southern approach. Pink ramparts frame the opening view without blocking the camera.
  for (const s of [-1, 1]) {
    for (let z = 96; z <= 119; z += 2) {
      block(terracotta, s * 9, .3, z, .76, .6, 2);
      block(peach, s * 9, 1.28, z, 1, .26, 2);
      for (const u of [-.5, .5]) instance(column, coral, s * 9, .85, z + u, .24, .7, .24);
      if (!(z % 4)) {
        block(coral, s * 9, .85, z, 1.1, 1.7, 1.1);
        instance(dome, cream, s * 9, 1.7, z, .65, .5, .65);
        if (!(z % 8)) lights.push({x: s * 9, y: 2.45, z, r: 11, power: .62});
      }
      addSolid(s * 9, z, .5, 1.6);
      cast(s * 9, z, .5, 1, 1.55);
    }
    for (const z of [98, 104, 114, 119]) palm(s * (12 + rnd()), z, 8 + rnd() * 4);
    for (const z of [97, 102, 116, 120]) garden(s * 17, z, 4 + rnd() * 4);
    palace(s * 15, 91, 3, s < 0 ? 2 : 3, coral);
    palace(s * 24.5, 91, 3, 1, peach);
    palace(s * 25, 118, 4, s < 0 ? 3 : 2, s < 0 ? peach : coral, 0, false);
    // Terraced bazaars on the outer drive.
    for (let i = 0; i < 8; i++) {
      const z = 101 - i * 29;
      if (s === -1 && z < -33 && z > -90) continue;
      if (z===14 || (s<0 && z===-15)) {
        rnd(); // Preserve the remaining street plantings.
        continue;
      }
      palace(s * 59, z, 5, 1 + (i + s + 1) % 3, [peach, coral, 0xffc579][i % 3], s * Math.PI / 2, i % 2 === 0);
      palm(s * 55, z + 10, 7 + rnd() * 3);
    }
    // Two city squares with a covered arcade and gardens.
    palace(s * 24, 64, 4, s < 0 ? 2 : 1, s < 0 ? 0xf89c63 : 0xffc67c);
    for (const z of [70, 61, 33, 20, -2]) garden(s * 14, z, 6 + rnd() * 2);
    palm(s * 11, 74, 10);
    palm(s * 20, 27, 9);
    garden(s * 37, 66);
    garden(s * 41, 23);
    palace(s * 25, 26, 2, 1, coral);
    palace(s * 22, -4, 2, 2, peach);
    for (const z of [-15, -34]) garden(s * 22, z);
    // The northern fort rises behind the signal tower.
    if (s<0){
      palace(s * 24, -120, 5, 3, coral);
      palace(s * 41, -114, 4, 2, peach);
    }
    palm(s * 15, -103, 11);
    garden(s * 7, -114, 8);
  }
  const kit={scene,block,instance,foliage,column,dome,spike,box,wallFor,facade,cast,foot,addSolid,lite,chhatri,canvas,tex,tickers,lights};
  hawa(kit);
  jantar(kit);
  amer(kit);
  jal({...kit,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});
  palace(48, -83, 5, 2, peach, Math.PI / 2);
  palace(18, -49, 3, 2, coral, Math.PI / 2);
  for (const [x, z] of [[25, -38], [38, -52], [41, -72], [22, -88], [10, -76], [-10, -36], [-9, -75]]) palm(x, z, 8);
  // Lantern posts stand on the kerb, clear of side roads, buildings and signs.
  function lantern(x, z) {
    const other = routes.slice(x > -10 && x < 10 ? 2 : 0);
    if (other.some(r => r.some(([u, v], i) => i && segDist(x, z, ...r[i - 1], u, v) < 5.6))) return;
    if (placed.some(([u, v, r]) => Math.hypot(x - u, z - v) < r + 2.4)) return;
    instance(column, plum, x, .3, z, .3, .6, .3);
    instance(column, plum, x, 2.3, z, .09, 4.2, .09);
    instance(column, ochre, x, 4.3, z, .3, .12, .3);
    instance(column, cream, x, 4.68, z, .23, .66, .23);
    instance(spike, plum, x, 5.25, z, .42, .5, .42);
    addSolid(x, z, .22, 5.4);
    contact(x, z, 1);
    cast(x, z, .1, .1, 4.6);
    lights.push({x, y: 4.7, z, r: 13, power: .95});
  }
  for (const s of [-1, 1]) {
    for (const z of [86, 66, 43, 31, 3, -5, -22, -66, -78, -88])
      if (!(s > 0 && z < -20 && z > -62)) lantern(s * 8.7, z);
    for (const z of [98, 74, 56, 32, -2, -36, -48]) lantern(s * (s < 0 ? 42.4 : 40.4), z);
  }
  for (const x of [20, 43]) lights.push({x, z: -110, r: 15, power: .8});
  for (const z of [6, 14, 22]) lights.push({x: -55, z, r: 10, power: .75}, {x: 74, z, r: 13, power: .95});
  for (const z of [-20, -10]) lights.push({x: -56, z, r: 10, power: .6});
  // An uninterrupted parapet marks the exact collision boundary.
  const edge = outline(width, depth, 26, 214);
  edge.forEach(([x, z], i) => {
    const [u, v] = edge[(i + 1) % edge.length];
    if (x>60 && z>-5 && z<33) return; // Waterfront steps replace the parapet.
    const a = Math.atan2(x - u, z - v);
    block(coral, (x + u) / 2, .56, (z + v) / 2, .6, 1.12, 3.57, a);
    block(cream, (x + u) / 2, 1.14, (z + v) / 2, .76, .18, 3.6, a);
    if (!(i % 3)) block(terracotta, x, .78, z, .96, 1.56, .96);
  });
  // Stagger a grove beyond the retaining wall. No new obstacles on the drive.
  const grove = outline(width + 10, depth + 10, 31, 72);
  grove.forEach(([x, z], i) => {
    if (x>60 && z>-10 && z<38) return;
    const h = 5.5 + Math.sin(i * 2.4) * 1.9 + Math.cos(i * .73) * .86;
    instance(foliage, i % 2 ? 0x378859 : 0x739a48, x, .38, z, 6.4, h * .58, 5.8, i);
    if (i % 3 === 1) return;
    instance(column, 0x804738, x, h / 2, z, .54, h, .54);
    instance(foliage, 0x257b5d, x, h, z, 4.95, 3.45, 4.6, i);
    const dx = Math.cos(i * 1.33), dz = Math.sin(i * 1.33);
    instance(foliage, i % 5 ? 0x6aa846 : 0xe66c59, x + 2.1 * dx, h + 2.18, z + 2.1 * dz, 3.5, 2.87, 3.2, i);
    if (!lite) instance(foliage, 0x459858, x - 3 * dx, h + .45, z - 3 * dz, 3.4, 2.6, 2.88, i);
  });
  // The construction site. A derrick turns above an unfinished concrete skeleton.
  for (const x of [-57, -51]) for (const z of [-51, -68, -80]) {
    block(0xb59583, x, 7, z, 1, 14, 1);
    addSolid(x, z, .85, 14);
    cast(x, z, .5, .5, 14);
  }
  for (const y of [6, 12]) block(0xb6a9a0, -54, y, -65, 8, .6, 32);
  for (let y = 0; y < 21; y += 3) {
    for (const x of [-33, -31]) for (const z of [-67, -65]) block(ochre, x, y + 1.5, z, .29, 3, .29);
    block(ochre, -32, y + 1.5, -65, .2, 3.6, .2, 0, y % 2 ? .6 : -.6);
    block(ochre, -32, y + 3, -66, 2.4, .2, 2.4);
  }
  cast(-32, -66, 1, 1, 21);
  addSolid(-32, -66, 1.7, 22);
  const crane = new THREE.Group();
  crane.position.set(-32, 21, -66);
  scene.add(crane);
  function part(parent, color, x, y, z, w, h, d) {
    const p = new THREE.Mesh(box, new THREE.MeshLambertMaterial({color}));
    p.position.set(x, y, z);
    p.scale.set(w, h, d);
    parent.add(p);
    return p;
  }
  part(crane, ochre, 4, 0, 0, 21, 1.2, 1.45);
  part(crane, plum, -5.2, -.82, 0, 2.6, 2.1, 2);
  part(crane, 0x3e676d, 1.2, 1.6, 0, 2.1, 2.2, 2);
  part(crane, plum, 12, -4, 0, .09, 8, .09);
  part(crane, coral, 12, -8, 0, 2.6, 1.7, 2);
  tickers.push((dt, t) => { crane.rotation.y = Math.sin(t * .28) * 1.9; });

  // An arch marks the boundary where the queue can send again.
  const roof = new THREE.Group();
  scene.add(roof);
  for (const x of [-41, -23]) {
    for (const z of [-87, -90, -93]) addSolid(x, z, 1.6, 14);
    block(coral, x, 5, -90, 3.2, 10, 9);
    instance(wallFor(1, 2), peach, x, 4.2, -90, 3.22, 8.2, 9.06, 0, 0, facade);
    block(terracotta, x, .55, -90, 3.56, 1.1, 9.37);
    block(cream, x, 1.2, -90, 3.7, .23, 9.44);
    foot(x, -90, 1.78, 4.7);
    block(cream, x, 8.3, -90, 3.8, .4, 9.6);
    chhatri(x, 12.4, -90, 2, coral);
    cast(x, -90, 1.6, 4.5, 12);
    part(roof, coral, x + (x + 32) * -.22, 9.4, -90, 3.6, 3.6, 8.8).rotation.z = Math.PI / 4;
  }
  part(roof, coral, -32, 11, -90, 21.2, 2.6, 9.4);
  part(roof, cream, -32, 12.45, -90, 22, .32, 10);
  cast(-32, -90, 8, 4.5, 1);
  const [gate, ctx] = canvas(512, 96);
  ctx.fillStyle = '#156261'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#ffe4b2'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, 500, 84);
  ctx.fillStyle = '#fff6dd'; ctx.textAlign = 'center'; ctx.font = 'bold 47px sans-serif';
  ctx.fillText('↑  SIGNAL  GATE', 256, 66);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.1), new THREE.MeshBasicMaterial({map: tex(gate)}));
  sign.position.set(-32, 11, -85.26);
  roof.add(sign);
  // Only cut away the arch if it intersects the sight line to the car.
  const aim = new THREE.Vector3();
  tickers.push(() => {
    const p = camera.position;
    camera.getWorldDirection(aim);
    const t = (10 - p.y) / aim.y;
    roof.visible = !(t >= 0 && Math.abs(p.x + aim.x * t + 32) < 11 && Math.abs(p.z + aim.z * t + 90) < 5.8);
  });

  for (const {x, z, width: w, height: h, depth: d} of ramps) {
    const ramp = new THREE.Group();
    ramp.position.set(x, 0, z);
    scene.add(ramp);
    const a = Math.atan(h / d);
    part(ramp, blue, 0, h / 2 - .17, 0, w, .35, Math.hypot(d, h)).rotation.x = a;
    for (const s of [-1, 1]) {
      part(ramp, ochre, s * (w / 2 - .18), h / 2, 0, .36, .45, Math.hypot(d, h)).rotation.x = a;
      block(plum, x + s * (w / 2 - .25), h / 2, z - d / 2 + .24, .5, h - .1, .5);
    }
    for (const u of [-2, 0, 2]) {
      const band = new THREE.Group();
      band.rotation.x = a;
      band.position.set(0, h / 2 - u * h / d + .05, u);
      ramp.add(band);
      for (const s of [-1, 1]) part(band, cream, s * 1.3, 0, 0, 3, .05, .63).rotation.y = -s * .46;
    }
    cast(x, z, w / 2, d / 2, h);
  }

  g.fillStyle = 'rgba(51,23,75,.29)';
  g.fill();
  const paved = new THREE.MeshBasicMaterial({map: tex(plan)});
  paved.userData.surface = 'road';
  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), paved);
  road.userData.keepSurface = true;
  scene.add(road);
  const sand = new THREE.MeshBasicMaterial({color: 0xf1b37b});
  sand.userData.surface = 'sand';
  const surround = new THREE.Mesh(new THREE.PlaneGeometry(750, 750).rotateX(-Math.PI / 2), sand);
  surround.position.y = -.05;
  surround.userData.keepSurface = true;
  scene.add(surround);

  // Rangoli painted on the forecourts, laid over the paving as worn decals.
  {
    const [mandala, m] = canvas(512, 512);
    m.translate(256, 256);
    const petals = (n, r, long, wide, color, turn = 0) => {
      m.fillStyle = color;
      for (let i = 0; i < n; i++) {
        m.save(); m.rotate(TAU * (i + turn) / n); m.translate(0, -r);
        m.beginPath(); m.moveTo(0, long / 2); m.quadraticCurveTo(-wide, 0, 0, -long / 2); m.quadraticCurveTo(wide, 0, 0, long / 2); m.fill();
        m.restore();
      }
    };
    const hoop = (r, w, color) => { m.strokeStyle = color; m.lineWidth = w; m.beginPath(); m.arc(0, 0, r, 0, TAU); m.stroke(); };
    hoop(238, 7, '#fff1d2'); hoop(224, 4, '#c8452f');
    petals(32, 204, 34, 15, '#fff1d2'); petals(16, 160, 78, 40, '#c8452f'); petals(16, 160, 50, 22, '#ffb43c');
    petals(16, 160, 74, 22, '#17716f', .5);
    hoop(116, 6, '#fff1d2'); petals(12, 78, 72, 38, '#c23a6d'); petals(12, 80, 44, 20, '#ffd98a');
    hoop(36, 9, '#17716f'); petals(8, 17, 32, 15, '#fff1d2');
    const paint = new THREE.MeshBasicMaterial({map: tex(mandala), transparent: true, opacity: .8, depthWrite: false, toneMapped: false});
    paint.userData.surface = 'decal';
    const spots = [[56.4, 14, 3.9], [33, -104.6, 3.4], [-51.4, -26.6, 1.9], [12.4, 86, 1.7], [-12.4, 86, 1.7], [12, 30, 1.8], [-12, 30, 1.8]];
    const decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), paint, spots.length);
    spots.forEach(([x, z, r], i) => {
      dummy.position.set(x, .018, z); dummy.rotation.set(0, i, 0); dummy.scale.set(r, 1, r); dummy.updateMatrix();
      decals.setMatrixAt(i, dummy.matrix);
    });
    decals.renderOrder = -1; decals.userData.keepSurface = true; decals.position.y = .001;
    scene.add(decals);
  }

  // Aravalli silhouettes beyond the city wall.
  const distant = new THREE.MeshBasicMaterial({fog: false, toneMapped: false});
  distant.userData.surface = 'hills';
  const hills = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 64; i++) {
    const a = TAU * i / 64;
    const x = 152 * Math.cos(a), z = 228 * Math.sin(a);
    instance(hills, [0xefbcab, 0xba99ac, 0xc39eae, 0xe7b0a6][i % 4], x, -9, z, 34 + rnd() * 26, 18 + rnd() * 23, 32 + rnd() * 26, a, 0, distant);
  }
  const [skyMap, skyPaint] = canvas(8, 256);
  const wash = skyPaint.createLinearGradient(0, 0, 0, 256);
  wash.addColorStop(0, '#5897ce');
  wash.addColorStop(.46, '#9dd9fb');
  wash.addColorStop(.5, '#ffddba');
  wash.addColorStop(1, '#ed9e6f');
  skyPaint.fillStyle = wash; skyPaint.fillRect(0, 0, 8, 256);
  const heavens = new THREE.MeshBasicMaterial({map: tex(skyMap), side: THREE.BackSide, fog: false, toneMapped: false});
  heavens.userData.surface = 'sky';
  const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 24), heavens);
  scene.add(sky);
  tickers.push(() => sky.position.copy(camera.position));
  for (const [x, y, z, size] of [[-17, 16, 53, 3.25], [47, 31, -112, 7], [36, 20, 31, 4], [-49, 27, 112, 5]]) {
    const balloon = new THREE.Group();
    scene.add(balloon);
    const panels = new THREE.SphereGeometry(1, 16, 9).toNonIndexed();
    const colors = [];
    for (let k = 0; k < panels.attributes.position.count; k += 3) {
      const p = panels.attributes.position;
      const angle = Math.atan2(p.getZ(k) + p.getZ(k + 1) + p.getZ(k + 2), p.getX(k) + p.getX(k + 1) + p.getX(k + 2));
      const c = new THREE.Color(Math.floor(angle * 16 / TAU) % 2 ? coral : cream);
      for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b);
    }
    panels.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const silk = new THREE.Mesh(panels, new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true}));
    silk.scale.set(size, size * 1.18, size);
    balloon.add(silk);
    part(balloon, plum, 0, -size * 1.46, 0, size * .38, size * .35, size * .38);
    part(balloon, terracotta, 0, -size * 1.2, 0, size * .16, size * .38, size * .16);
    tickers.push((dt, t) => balloon.position.set(x + Math.sin(t * .11 + z) * 2.5, y + Math.sin(t * .37 + x) * 2, z));
  }
  // A small flock loops along the ridge, seen above the palace roofs.
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, .4,0,.64, 1.65,.18,-.14], 3));
  const flock = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({color: plum, side: THREE.DoubleSide}), 14);
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 120);
  scene.add(flock);
  tickers.push((dt, t) => {
    const a = t * .1;
    for (let i = 0; i < 7; i++) {
      const angle = a - Math.abs(i - 3) * .07;
      const radius = 64 + 3 * i;
      dummy.position.set(Math.sin(angle) * radius, 19 + Math.cos(t + i), Math.cos(angle) * radius);
      for (const side of [-1, 1]) {
        dummy.scale.set(.72, .72, .72);
        dummy.rotation.set(0, angle + side * Math.PI / 2, .38 * Math.sin(t * 5 + i), 'YXZ');
        dummy.updateMatrix();
        flock.setMatrixAt(2 * i + (side > 0 ? 1 : 0), dummy.matrix);
      }
    }
    flock.instanceMatrix.needsUpdate = true;
  });

  for (const [geo, {mat, parts}] of batches) {
    const mesh = new THREE.InstancedMesh(geo, mat, parts.length);
    parts.forEach(({matrix, color}, i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
    scene.add(mesh);
  }
  return {
    plan, lights,
    nearRoad: (x, z, tolerance) => routes.some(r => r.some(([u, v], i) => {
      if (!i) return false;
      return segDist(x, z, ...r[i - 1], u, v) < tolerance;
    }))
  };
}
