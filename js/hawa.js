import * as THREE from 'three';

// Paint one jharokha once. The two narrow arches wrap around the chamfered
// sides of the projecting balcony. The lattice never needs its own meshes.
function sandstone(lite) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = lite ? 256 : 512;
  const g = tile.getContext('2d');
  g.scale(tile.width / 256, tile.height / 256);
  const lime = '#fff0c7', rose = '#ef8769', rust = '#a24037';
  g.fillStyle = rose;
  g.fillRect(0, 0, 256, 256);
  function band(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  const arch = new Path2D('M-48 0V-73Q-57-88-42-93Q-46-106-30-109Q-29-122-15-123Q-5-126 0-137Q5-126 15-123Q29-122 30-109Q46-106 42-93Q57-88 48-73V0Z');
  function opening(x, width, height) {
    g.save();
    g.translate(x, 180);
    g.scale(width / 96, height / 137);
    for (const [color, weight] of [[rust, 17], [lime, 11], ['#fbb275', 5]]) {
      g.strokeStyle = color;
      g.lineWidth = weight;
      g.stroke(arch);
    }
    g.clip(arch);
    const shade = g.createLinearGradient(0, -137, 0, 0);
    shade.addColorStop(0, '#331c30');
    shade.addColorStop(1, '#793338');
    g.fillStyle = shade;
    g.fillRect(-55, -140, 110, 140);
    g.beginPath();
    for (let i = -10; i <= 10; i++) {
      g.moveTo(i * 15, 0); g.lineTo(i * 15 + 104, -140);
      g.moveTo(i * 15, 0); g.lineTo(i * 15 - 104, -140);
    }
    g.lineWidth = 2;
    g.strokeStyle = '#e39a71';
    g.stroke();
    for (const u of [-19, 19]) band(u - 2, -85, 4, 85, rose);
    band(-55, -85, 110, 5, rose);
    g.restore();
  }
  opening(128, 92, 150);
  for (const x of [32, 224]) opening(x, 38, 130);
  for (const x of [1, 63, 189, 251]) {
    band(x, 18, 4, 172, lime);
    band(x - 3, 89, 10, 5, lime);
    band(x - 3, 169, 10, 6, lime);
  }
  for (const [y, h, color] of [[0, 13, rust], [13, 5, lime], [182, 8, rust],
    [190, 5, lime], [198, 39, '#d45c4c'], [237, 5, lime], [245, 11, rust]])
    band(0, y, 256, h, color);
  for (let x = 16; x < 256; x += 32) {
    g.save();
    g.translate(x, 217);
    g.rotate(Math.PI / 4);
    band(-10, -10, 20, 20, lime);
    band(-6, -6, 12, 12, rust);
    g.restore();
  }
  const map = new THREE.CanvasTexture(tile);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({map, toneMapped: false});
  material.userData.surface = 'lattice';
  return material;
}

function balcony() {
  const geometry = new THREE.BufferGeometry();
  const positions = [], uv = [];
  const profile = [[0, .5, 0], [1, .29, .25], [1, -.29, .75], [0, -.5, 1]];
  for (let i = 0; i < 3; i++) {
    for (const [j, y] of [[0,0], [1,0], [1,1], [0,0], [1,1], [0,1]]) {
      const [x, z, u] = profile[i + j];
      positions.push(x, y, z);
      uv.push(u, y);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function hawa({block, instance, column, dome, spike, cast, foot, addSolid, lite}) {
  const x = -59, z = 14, pitch = 1.65, floor = 2.43;
  const pink = 0xea705a, shade = 0xba483a, ivory = 0xffe6b0, gold = 0xf7ad45;
  const bay = balcony(), finish = sandstone(lite);
  const rows = [13, 13, 11, 9, 5];
  for (let level = 0; level < rows.length; level++) {
    const n = rows[level], span = n * pitch, edge = (n - 1) / 2;
    const y = level * floor, face = x + 2.12 - level * .13;
    const depth = face - x + 2.62, mid = face - depth / 2;
    block(pink, mid, y + floor / 2, z, depth, floor, span);
    block(shade, mid, y + .16, z, depth + .32, .32, span + .2);
    block(ivory, mid, y + .37, z, depth + .45, .1, span + .35);
    block(ivory, mid, y + floor - .14, z, depth + .4, .13, span + .4);
    block(shade, mid, y + floor - .04, z, depth + .48, .1, span + .52);
    cast(mid, z, depth / 2, span / 2, y + floor);

    // A staggered rhythm of projecting bays and recessed windows.
    for (let i = -edge; i <= edge; i++) {
      const u = z + i * pitch, projected = i % 2 === 0;
      const reach = projected ? .89 : .44;
      instance(bay, projected ? 0xfff7ee : 0xe6c9c2, face - .01, y + .33, u, reach, 1.89, pitch, 0, 0, finish);
      block(pink, face + reach / 2, y + .28, u, reach + .2, .19, pitch);
      block(ivory, face + reach / 2, y + 2.24, u, reach + .27, .13, pitch);
      if (projected) {
        for (const sign of [-1, 1])
          instance(column, ivory, face + reach, y + 1.26, u + sign * .49, .044, 1.85, .044);
        instance(dome, pink, face + .61, y + 2.3, u, .66, .31, .74);
      }
      // The exposed roof steps carry finials and a taller central chhatri.
      if (Math.abs(i) <= ((rows[level + 1] || 0) - 1) / 2) continue;
      const r = i === 0 ? 1.08 : .71, top = y + floor;
      const cx = face - .86;
      instance(column, pink, cx, top + .22, u, r, .44, r);
      instance(column, ivory, cx, top + .47, u, r * 1.07, .11, r * 1.07);
      instance(dome, 0xff9472, cx, top + .52, u, r, r * .86, r);
      instance(spike, gold, cx, top + .52 + r, u, .12, .58, .12);
    }
    // Return the lattice around both corners so a passing car sees it in profile.
    for (const sign of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        instance(bay, 0xffe8da, mid + i * depth / 3, y + .4, z + sign * (span / 2 - .01),
          .23, 1.83, depth / 3, -sign * Math.PI / 2, 0, finish);
      }
    }
  }
  foot(x, z, 3.1, 10.86);
  for (let i = -3; i <= 3; i++) addSolid(x, z + i * 2.58, 3.1, 12.2);
}
