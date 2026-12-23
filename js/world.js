import {treeShadows} from './wind.js';
import {graphicsControls, graphicsProfile} from './quality.js';
import {createFinish} from './finish.js';
import {signalTower, observatory} from './landmarks.js';
import {streetAtlas, sights, sightById} from './atlas.js';
import {sceneryCutaway, garageView} from './view.js';
import {createSurface} from './surface.js';
import {createRides} from './rides.js';
import {createMissions} from './missions.js';
import {drive, autopilot, createNavigator} from './drive.js';
import {createCity, ramps} from './city.js';
import {createWeather} from './weather.js';
import {festival, fromCode, jaipurWeather, SKIES, greeting, plainName} from './season.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const BW = 128, BH = 264, BR = 26, CAR_R = 1.7;
const INK = 0xffd4ae, GREEN = 0x3DDC97, AMBER = 0xF0954D;
const DEAD = {x: -32, z: -66, r: 24};
const SPAWN = {x: 0, z: 120};
const TOWER_TOP = new THREE.Vector3(0, 21.7, -100);

const PLACES = [
  {id: 'tower', x: 0,   z: -100, r: 13, name: 'Signal'},
  {id: 'fa',    x: -32, z: -66,  r: 12, name: 'FireArrest'},
  {id: 'se',    x: 32,  z: -66,  r: 11, name: 'Sentinel'},
  {id: 'vers',  x: 4,   z: -42,  r: 12, name: 'v7 → v10'},
  {id: 'ci',    x: -32, z: -24,  r: 14, name: 'ClockedIn'},
  {id: 'hr',    x: 32,  z: -24,  r: 10, name: 'Sublime HR'},
  {id: 'ways',  x: 0,   z: 8,    r: 24, name: '5 ways in'},
  {id: 'cr',    x: -32, z: 40,   r: 11, name: 'WhatsApp CRM'},
  {id: 'store', x: 0,   z: 48,   r: 10, name: 'App stores'},
  {id: 'rp',    x: 32,  z: 40,   r: 11, name: 'Rankplus'},
  {id: 'nr',    x: -32, z: 82,   r: 10, name: 'Neon Runner'},
  {id: 'mail',  x: 32,  z: 82,   r: 10, name: 'Say hi'}
];
const PL = Object.fromEntries(PLACES.map(p => [p.id, p]));
const WAYS = [
  {name: 'RahulOS',     sub: 'A phone you operate. Four themes.', href: 'os/',       tint: 0x5B4BDB, css: '#5B4BDB'},
  {name: 'fieldops',    sub: 'A terminal you type into.',          href: 'fieldops/', tint: 0xFFB000, css: '#FFB000'},
  {name: 'Studio',      sub: 'The quickest read. Big type.',       href: 'studio/',   tint: 0xEEEDEA, css: '#EEEDEA'},
  {name: 'Field Notes', sub: 'Printed in two inks.',               href: 'notes/',    tint: 0xFF4A2E, css: '#FF4A2E'},
  {name: 'Drawing 001', sub: 'A CAD sheet, drawn live.',           href: 'drawing/',  tint: 0x5CE1E6, css: '#5CE1E6'}
];
const STACK = ['Flutter', 'Dart', 'Bloc', 'Drift', 'GetX', 'Firebase', 'Gemini', 'three.js', 'Next.js', 'Postgres', 'TFLite', 'SQLite'];
const RECORDS = [[-45, -55], [-20, -81], [-43, -81]];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
function sdBoard(x, z){
  const qx = Math.abs(x) - (BW / 2 - BR), qz = Math.abs(z) - (BH / 2 - BR);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - BR;
}
function gradBoard(x, z){
  const e = 0.05, gx = sdBoard(x + e, z) - sdBoard(x - e, z), gz = sdBoard(x, z + e) - sdBoard(x, z - e), l = Math.hypot(gx, gz) || 1;
  return [gx / l, gz / l];
}
function segDist(px, pz, ax, az, bx, bz){
  const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
function outline(w, h, r, n){
  const pts = [], hw = w / 2, hh = h / 2;
  [[hw - r, hh - r, 0], [-hw + r, hh - r, Math.PI / 2], [-hw + r, -hh + r, Math.PI], [hw - r, -hh + r, Math.PI * 1.5]].forEach(c => {
    for (let i = 0; i <= 16; i++){ const a = c[2] + i / 16 * Math.PI / 2; pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); }
  });
  pts.push(pts[0]);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = cum[cum.length - 1], out = [];
  for (let k = 0, j = 1; k < n; k++){
    const d = k / n * tot; while (cum[j] < d) j++;
    const t = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]);
  }
  return out;
}
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rr(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function shapeRR(w, h, r){
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function loadImg(src){ return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
async function fontsReady(){
  if (!document.fonts) return;
  try {
    await Promise.race([
      Promise.all(['600 100px "Bricolage Grotesque"', '500 30px "Menlo"', '600 30px "DM Sans"', '400 30px "DM Sans"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (e) {}
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export async function createWorld(renderer, RG){
  const coarse = matchMedia('(pointer: coarse)').matches;
  const lite = coarse || (navigator.hardwareConcurrency || 8) <= 4;
  const APPS = RG.APPS || {};
  const $ = id => document.getElementById(id);
  await fontsReady();
  const icons = {};
  await Promise.all([['fa', 'assets/icons/app-firearrest.png'], ['ci', 'assets/icons/app-clockedin.png'], ['hr', 'assets/icons/app-sublimehr.png'],
    ['c1', 'assets/icons/app-clockedinone.png'], ['zd', 'assets/icons/app-zaadhr.png'], ['pw', 'assets/icons/app-poswave.png'], ['ww', 'assets/icons/app-weweed.png']]
    .map(async ([k, s]) => { icons[k] = await loadImg(s); }));

  // Report progress, then give the browser a moment between heavy steps.
  const stage = async (value, label) => { RG.stage?.(value, label); await new Promise(r => setTimeout(r)); };
  await stage(.30, 'Unrolling the city plan');

  /* ---------- scene ---------- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(INK);
  scene.fog = new THREE.Fog(INK, 52, lite ? 122 : 150);
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  room.dispose();
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 500);
  const hemi = new THREE.HemisphereLight(0xfff6ef, 0xb69dae, 1.62); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.55); sun.position.set(-52, 70, 32); scene.add(sun);
  const rimL = new THREE.DirectionalLight(0xc5d6ff, .76); rimL.position.set(30, 20, -60); scene.add(rimL);

  const tickers = [], solids = [], gates = [];
  const S = lite ? 10 : 12;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const std = (c, r, m, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: r, metalness: m, envMapIntensity: 0.5}, o));
  const glowMat = (c, o = 1) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
  const MAT = {
    chip: std(0x35455a, 0.6, 0.16), pin: std(0xC9CCD2, 0.25, 0.95), cream: std(0xEDEAE2, 0.45, 0.05),
    dark: std(0x0D0E12, 0.25, 0.5), glass: std(0x07080A, 0.08, 0.6), rubber: std(0x141518, 0.85, 0),
    amber: std(AMBER, 0.4, 0.1, {emissive: AMBER, emissiveIntensity: 0.3})
  };

  /* glow and blob-shadow textures */
  const [gc, gx] = canvas(128, 128);
  { const g = gx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = g; gx.fillRect(0, 0, 128, 128); }
  const glowTex = tex(gc, false);
  const [shc, shx] = canvas(128, 128);
  { const g = shx.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); shx.fillStyle = g; shx.fillRect(0, 0, 128, 128); }
  const shadowTex = tex(shc, false);
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, opacity: 0.8, depthWrite: false});
  function shadow(w, d){ const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.set(w, 1, d); m.position.y = 0.04; m.renderOrder = 1; return m; }
  function sprite(c, s, o = 1){
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
    sp.scale.set(s, s, 1); return sp;
  }
  function ring(r, c, o){
    const pts = []; for (let i = 0; i < 96; i++){ const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
    return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
  }

  const addSolid = (x, z, r, h = 50) => solids.push({x, z, r, h});
  await stage(.46, 'Raising Hawa Mahal');
  const {nearRoad, lights} = createCity({
    scene, camera, scale: S, width: BW, depth: BH, dead: DEAD,
    outline, rnd: mulberry(19), canvas, tex, addSolid, tickers, lite, segDist
  });

  await stage(.64, 'Filling Man Sagar lake');

  /* ---------- labels and building parts ---------- */
  const ICON = {
    fa: {img: icons.fa, tint: '#C8361F'}, ci: {img: icons.ci, tint: '#2F6BFF'}, hr: {img: icons.hr, tint: '#14A38B'},
    se: {tint: '#1F8F4E', path: 'M3 12h4l2-5 4 10 2-5h6'},
    cr: {tint: '#C2367A', path: 'M4 5h16l-6 7v6l-4 2v-8z'},
    rp: {tint: '#5B4BDB', path: 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5'},
    nr: {tint: '#22093A', stroke: '#FF3DF2', path: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'},
    tower: {tint: '#0E3B28', stroke: '#3DDC97', path: 'M12 10v11M8 21h8M5 7a10 10 0 0 1 14 0M8 10a5 5 0 0 1 8 0'},
    vers: {tint: '#1C1E24', stroke: '#F0954D', path: 'M5 20v-6M10 20V10M15 20V7M20 20V3'},
    ways: {tint: '#1C1E24', fold: true},
    store: {tint: '#1C1E24', path: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0'},
    mail: {tint: '#EDEAE2', stroke: '#0A0B0E', path: 'M3 6h18v12H3zM3 7l9 6 9-6'}
  };
  function drawIcon(x, ic, X, Y, s){
    if (ic.img){ x.drawImage(ic.img, X, Y, s, s); return; }
    x.fillStyle = ic.tint || '#1C1E24'; x.fillRect(X, Y, s, s);
    if (ic.fold){ ['#5B4BDB', '#EEEDEA', '#FFB000', '#FF4A2E', '#5CE1E6'].forEach((c, k) => { x.fillStyle = c; rr(x, X + s * 0.2 + (k % 3) * s * 0.22, Y + s * 0.3 + Math.floor(k / 3) * s * 0.24, s * 0.16, s * 0.16, s * 0.04); x.fill(); }); return; }
    if (ic.path){ x.save(); x.translate(X + s * 0.22, Y + s * 0.22); x.scale(s * 0.56 / 24, s * 0.56 / 24); x.strokeStyle = ic.stroke || '#fff'; x.lineWidth = 1.8; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(ic.path)); x.restore(); }
  }
  function label(name, sub, icon){
    const [c, x] = canvas(512, 512);
    x.fillStyle = '#121419'; x.fillRect(0, 0, 512, 512);
    x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 512; i += 8) x.fillRect(0, i, 512, 2);
    x.fillStyle = 'rgba(243,241,235,.3)'; x.beginPath(); x.arc(44, 44, 13, 0, 7); x.fill();
    x.save(); rr(x, 166, 84, 180, 180, 44); x.clip(); drawIcon(x, icon, 166, 84, 180); x.restore();
    x.textAlign = 'center'; x.fillStyle = '#F3F1EB'; x.font = '600 56px "Bricolage Grotesque", sans-serif'; x.fillText(name, 256, 350);
    x.fillStyle = '#9A958A'; x.font = '500 22px "Menlo", monospace'; x.fillText(sub.toUpperCase(), 256, 400);
    x.fillStyle = 'rgba(243,241,235,.2)'; x.font = '500 18px "Menlo", monospace'; x.fillText('RG · 2026', 256, 468);
    const [sign, g] = canvas(512, 96);
    g.save();
    rr(g, 12, 10, 76, 76, 14);
    g.clip();
    drawIcon(g, icon, 12, 10, 76);
    g.restore();
    g.fillStyle = '#fff6df';
    g.font = '700 62px "Bricolage Grotesque", sans-serif';
    g.fillText(name, 112, 69, 380);
    return {top:c, sign};
  }
  const pinGeo = new THREE.BoxGeometry(0.55, 0.28, 1.3);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  function chip(w, d, h, lab){
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.45, h * 0.2)), MAT.chip); body.position.y = h / 2 + 0.25; g.add(body);
    const nx = Math.max(1, Math.floor((w - 1.6) / 1.6)), nz = Math.max(1, Math.floor((d - 1.6) / 1.6));
    const pins = new THREE.InstancedMesh(pinGeo, MAT.pin, (nx + nz) * 2); let k = 0;
    for (let i = 0; i < nx; i++){ const x = -(nx - 1) * 0.8 + i * 1.6; for (const s of [-1, 1]){ q4.identity(); m4.compose(v3.set(x, 0.3, s * (d / 2 + 0.4)), q4, one); pins.setMatrixAt(k++, m4); } }
    for (let i = 0; i < nz; i++){ const z = -(nz - 1) * 0.8 + i * 1.6; for (const s of [-1, 1]){ q4.setFromAxisAngle(UP, Math.PI / 2); m4.compose(v3.set(s * (w / 2 + 0.4), 0.3, z), q4, one); pins.setMatrixAt(k++, m4); } }
    g.add(pins);
    if (lab){
      const t = tex(lab.top);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * .75, h * .69),
        new THREE.MeshBasicMaterial({map: tex(lab.sign), transparent: true, toneMapped: false}));
      sign.position.set(0, h / 2 + .25, d / 2 + .014);
      g.add(sign);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.1, d - 1.1), new THREE.MeshStandardMaterial({map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.3}));
      top.rotation.x = -Math.PI / 2; top.position.y = h + 0.27; g.add(top);
    }
    g.add(shadow(w * 1.7, d * 1.7));
    return g;
  }
  function floorText(title, sub, x, z, width, color = '#F3F1EB'){
    const [c, g] = canvas(lite ? 512 : 1024, lite ? 144 : 288);
    if (lite) g.scale(.5, .5);
    g.textAlign = 'center';
    g.shadowColor = 'rgba(51,22,39,.65)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 2;
    g.fillStyle = color; g.font = '700 132px "Bricolage Grotesque", sans-serif'; g.fillText(title, 512, 150, 1000);
    if (sub){ g.fillStyle = 'rgba(243,241,235,.62)'; g.font = '500 38px "Menlo", monospace'; g.fillText(sub.toUpperCase(), 512, 240, 1000); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 288 / 1024), new THREE.MeshBasicMaterial({map: tex(c), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.94}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.renderOrder = 2; scene.add(m); return m;
  }

  /* ---------- the places ---------- */
  const state = {queue: 0, synced: 0, sent: 0, syncing: 0, syncN: 0, place: null, door: null, fence: false, warned: false, bars: 2};
  let found = new Set();
  try { found = new Set(JSON.parse(localStorage.getItem('rg-found') || '[]')); } catch (e) {}

  const firstLandmark = scene.children.length;
  /* Signal: the tower everything syncs to */
  let tipMat, tipGlow;
  {
    const g = new THREE.Group(); g.position.set(0, 0, -100);
    g.add(chip(9, 9, 2, label('Signal', 'RF · the way out', ICON.tower)));
    signalTower(g);
    tipMat = new THREE.MeshBasicMaterial({color: GREEN, toneMapped: false});
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), tipMat); tip.position.y = 21.7; g.add(tip);
    tipGlow = sprite(GREEN, 7, 0.9); tipGlow.position.y = 21.7; g.add(tipGlow);
    const waves = [0, 1, 2].map(() => { const l = ring(1, GREEN, 0); l.position.y = 20; g.add(l); return l; });
    scene.add(g); addSolid(0, -100, 4.8, 30);
    const isl = new THREE.Mesh(new RoundedBoxGeometry(30, 0.7, 6.4, 2, 0.32), MAT.glass); isl.position.set(0, 0.35, -122.5); scene.add(isl);
    const cam = sprite(0x2A6B55, 2.2, 0.9); cam.position.set(9, 0.9, -122.5); scene.add(cam);
    [-12, -6, 0, 6, 12].forEach(x => addSolid(x, -122.5, 3.3, 0.7));
    tickers.push((dt, T) => {
      const on = state.syncing > 0 ? 1.4 : 0.45 + (state.synced ? 0.35 : 0);
      waves.forEach((l, i) => { const k = (T * 0.45 + i / 3) % 1, s = 1 + k * 17; l.scale.set(s, 1, s); l.material.opacity = (1 - k) * 0.85 * Math.min(on, 1); });
      tipGlow.material.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(T * 5));
    });
    floorText('Signal.', 'Queued work sends itself here', 0, -87, 22);
  }

  /* The construction site has three inspections inside the offline zone. */
  const records = [];
  {
    const g = new THREE.Group(); g.position.set(-32, 0, -66);
    g.add(chip(11, 11, 2.6, label('FireArrest', 'Offline-first · v10', ICON.fa)));
    const beacon = sprite(0xC8361F, 9, 0.7); beacon.position.y = 4.2; g.add(beacon);
    scene.add(g); addSolid(-32, -66, 6.6, 2.85);
    // Light, reactive props. They scatter on impact and settle on their sides.
    const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(.55, 1.5, 9), new THREE.MeshLambertMaterial({color:0xfa5a1f}), 18);
    const border = [], tipCone = new THREE.Matrix4();
    for (let i = 0; i < 18; i++){
      const a = i / 18 * Math.PI * 2, x = DEAD.x + Math.cos(a) * DEAD.r, z = DEAD.z + Math.sin(a) * DEAD.r;
      if (nearRoad(x, z, 3)) continue;
      cones.setMatrixAt(border.length, m4.makeTranslation(x, .75, z));
      border.push({x, z, t: 0});
    }
    cones.count = border.length;
    cones.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(cones);
    tickers.push(dt => {
      let dirty = false;
      for (let i = 0; i < border.length; i++){
        const p = border[i];
        if (!p.t) {
          if (car.y > 1.45 || car.vx ** 2 + car.vz ** 2 < 3 || (car.x-p.x)**2 + (car.z-p.z)**2 > 4.4) continue;
          p.angle = Math.atan2(car.vx, car.vz);
          p.distance = Math.min(7, 2 + Math.abs(car.vf) * .18);
          window.SFX?.hit(Math.abs(car.vf), impactPan(p.x-car.x, p.z-car.z));
        }
        if (p.t >= 1) continue;
        p.t = Math.min(1, p.t + dt * 1.55);
        const reach = p.distance * p.t * (2 - p.t);
        const h = .75 - .24 * p.t + p.distance * p.t * (1 - p.t);
        q4.setFromAxisAngle(UP, p.angle);
        m4.makeRotationFromQuaternion(q4).multiply(tipCone.makeRotationX(p.t * Math.PI * 2.5));
        m4.setPosition(p.x + Math.sin(p.angle) * reach, h, p.z + Math.cos(p.angle) * reach);
        cones.setMatrixAt(i, m4);
        dirty = true;
      }
      if (dirty) cones.instanceMatrix.needsUpdate = true;
    });
    const [rc, rx] = canvas(128, 164);
    rx.fillStyle = '#663744'; rr(rx, 0, 0, 128, 164, 16); rx.fill();
    rx.fillStyle = '#ffbb5c'; rr(rx, 5, 5, 118, 154, 12); rx.fill();
    rx.fillStyle = '#0A0B0E'; rx.font = '700 22px "Menlo", monospace'; rx.fillText('INSP', 16, 36);
    rx.fillStyle = 'rgba(10,11,14,.55)'; for (let i = 0; i < 5; i++) rx.fillRect(16, 58 + i * 18, i % 2 ? 70 : 96, 7);
    rx.fillStyle = '#0A0B0E'; rx.beginPath(); rx.arc(104, 140, 10, 0, 7); rx.fill();
    const inspection = tex(rc);
    RECORDS.forEach(([x, z], i) => {
      const r = new THREE.Group(); r.position.set(x, 2.2, z);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.82), new THREE.MeshBasicMaterial({map: inspection, side: THREE.DoubleSide, toneMapped: false, transparent: true})); r.add(card);
      const gl = sprite(AMBER, 4, 0.3); r.add(gl);
      const sh = shadow(2.2, 2.2); sh.position.y = -2.16; r.add(sh);
      scene.add(r);
      records.push({g:r, x, z, got:false, t:0, i, reset(){
        this.got = false; this.t = 0;
        r.visible = sh.visible = true;
        r.scale.setScalar(1);
        card.material.opacity = 1;
        gl.material.opacity = 0.3;
      }});
    });
    tickers.push((dt, T) => records.forEach(r => {
      if (r.got){ r.g.children[2].visible = false; if (r.t < 1){ r.t = Math.min(1, r.t + dt * 3); const s = 1 + r.t * 0.8; r.g.scale.set(s, s, s); r.g.position.y = 2.2 + r.t * 3; r.g.children.forEach(c => { if (c.material && c.material !== shadowMat) c.material.opacity = 1 - r.t; }); if (r.t >= 1) r.g.visible = false; } return; }
      r.g.children[2].visible = true;
      r.g.position.y = 2.2 + Math.sin(T * 2 + r.i * 2) * 0.35;
      r.g.children[0].quaternion.copy(camera.quaternion);
      r.g.children[2].position.y = .04 - r.g.position.y;
    }));
    floorText('FireArrest', 'No signal on site', -32, -53, 21, '#FFB08A');
  }

  /* Sentinel: a radar that never stops sweeping */
  {
    const g = new THREE.Group(); g.position.set(32, 0, -66);
    g.add(chip(9, 9, 2, label('Sentinel', 'API watch · Gemini', ICON.se)));
    g.userData.observatory = true;
    const track = observatory(g,sprite);
    const pings = [0, 1].map(() => { const l = ring(1, GREEN, 0); l.position.y = 0.15; g.add(l); return l; });
    scene.add(g); addSolid(32, -66, 5.6, 2.25); addSolid(32, -66, 0.9, 12);
    tickers.push((dt, T) => { track(reduced ? 0 : T); pings.forEach((l, i) => { const k = (T * 0.4 + i * 0.5) % 1, s = 4 + k * 14; l.scale.set(s, 1, s); l.material.opacity = (1 - k) * 0.7; }); });
    floorText('Sentinel', 'APIs watched. Tests drafted.', 32, -54, 20);
  }

  /* FireArrest's versions: a staircase beside the road to the tower. v1-v6 were the native app (dim);
     v7 is where the Flutter app took over, and the steps I led light up from there to v10 */
  {
    const flutterStep = std(0x12201A, 0.3, 0.4, {emissive: GREEN, emissiveIntensity: 0.12});
    for (let i = 1; i <= 10; i++){
      const h = 1.05 * i, x = 7.5, z = -26 - i * 2.95;
      const p = new THREE.Mesh(new RoundedBoxGeometry(2.6, h, 2.6, 2, 0.25), i === 10 ? MAT.amber : i >= 7 ? flutterStep : MAT.dark);
      p.position.set(x, h / 2, z); scene.add(p); addSolid(x, z, 1.45, h);
      const sh = shadow(3, 3); sh.position.set(x, 0.04, z); scene.add(sh);
      const [c, g] = canvas(128, 64); g.fillStyle = i === 10 ? '#F0954D' : i >= 7 ? '#3DDC97' : '#6E6B64'; g.font = '600 40px "Menlo", monospace'; g.textAlign = 'center'; g.fillText('v' + i, 64, 46);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex(c), transparent: true, depthWrite: false, toneMapped: false})); s.scale.set(2.4, 1.2, 1); s.position.set(x, h + 1, z); scene.add(s);
    }
    floorText('v7 → v10.', 'Flutter from v7. Climb it. Space jumps.', 0, -27.5, 17);
  }

  /* ClockedIn: a clock tower inside a geofence */
  let fenceRing, fenceSoft;
  {
    const g = new THREE.Group(); g.position.set(-32, 0, -24);
    g.add(chip(8, 8, 2, label('ClockedIn', 'Site · beacon · you', ICON.ci)));
    const TZ = -6.4;
    const tw = new THREE.Mesh(new RoundedBoxGeometry(3.4, 16, 3.4, 2, 0.3), MAT.dark); tw.position.set(0, 8, TZ); g.add(tw);
    const tsh = shadow(5, 5); tsh.position.z = TZ; g.add(tsh);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3, 4), std(0x2F6BFF, 0.4, 0.2, {emissive: 0x2F6BFF, emissiveIntensity: 0.25})); cap.position.set(0, 17.5, TZ); cap.rotation.y = Math.PI / 4; g.add(cap);
    const [cc, cx] = canvas(256, 256);
    const clockTex = tex(cc);
    const drawClock = () => {
      const d = new Date(), h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes();
      cx.clearRect(0, 0, 256, 256);
      cx.fillStyle = '#EDEAE2'; cx.beginPath(); cx.arc(128, 128, 120, 0, 7); cx.fill();
      cx.strokeStyle = '#0A0B0E'; cx.lineCap = 'round';
      for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; cx.lineWidth = i % 3 ? 4 : 8; cx.beginPath(); cx.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); cx.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); cx.stroke(); }
      const hand = (a, l, w, c) => { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); cx.stroke(); };
      hand(h / 12 * Math.PI * 2, 58, 10, '#0A0B0E'); hand(m / 60 * Math.PI * 2, 86, 6, '#0A0B0E');
      cx.fillStyle = '#2F6BFF'; cx.beginPath(); cx.arc(128, 128, 10, 0, 7); cx.fill();
      clockTex.needsUpdate = true;
    };
    drawClock();
    const faceMat = new THREE.MeshStandardMaterial({map: clockTex, emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: 0.45, transparent: true, roughness: 0.5});
    for (let i = 0; i < 4; i++){ const f = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), faceMat); const a = i * Math.PI / 2; f.position.set(Math.sin(a) * 1.72, 13.4, TZ + Math.cos(a) * 1.72); f.rotation.y = a; g.add(f); }
    fenceRing = ring(14, 0x2F6BFF, 0.9); fenceRing.position.y = 0.12; g.add(fenceRing);
    fenceSoft = new THREE.Mesh(new THREE.RingGeometry(13.2, 14, 96).rotateX(-Math.PI / 2), glowMat(0x2F6BFF, 0.22)); fenceSoft.position.y = 0.08; g.add(fenceSoft);
    scene.add(g); addSolid(-32, -24, 4.6, 2.25); addSolid(-32, -24 + TZ, 2.4, 20);
    let ct = 0;
    tickers.push((dt, T) => { ct += dt; if (ct > 15){ ct = 0; drawClock(); } fenceSoft.material.opacity = (state.fence ? 0.4 : 0.18) + 0.08 * Math.sin(T * 3); });
    floorText('ClockedIn', 'Drive inside the fence', -32, -5.5, 19, '#9DB8FF');
  }

  /* Sublime HR: a face scanner you drive through */
  let scanBar, scanFlash = 0;
  {
    const g = new THREE.Group(); g.position.set(32, 0, -24);
    const teal = std(0x14A38B, 0.35, 0.2, {emissive: 0x14A38B, emissiveIntensity: 0.2});
    [-4.2, 4.2].forEach(x => { const p = new THREE.Mesh(new RoundedBoxGeometry(1.4, 9, 1.4, 2, 0.25), teal); p.position.set(x, 4.5, 0); g.add(p); const sh = shadow(2.6, 2.6); sh.position.x = x; g.add(sh); addSolid(32 + x, -24, 1.15, 11); });
    const beam = new THREE.Mesh(new RoundedBoxGeometry(9.8, 1.5, 1.6, 2, 0.3), teal); beam.position.y = 9.7; g.add(beam);
    const [lc, lx] = canvas(512, 80); lx.fillStyle = '#0B5A4C'; lx.fillRect(0, 0, 512, 80); lx.fillStyle = '#EFFFFA'; lx.font = '600 36px "Bricolage Grotesque", sans-serif'; lx.textAlign = 'center'; lx.fillText('SUBLIME HR · FACE CHECK', 256, 53);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.44), new THREE.MeshBasicMaterial({map: tex(lc), toneMapped: false})); lab.position.set(0, 9.7, 0.82); g.add(lab);
    const [fc, fx] = canvas(256, 280); fx.strokeStyle = '#3DDC97'; fx.lineWidth = 10; fx.lineCap = 'round';
    [[20, 70, 20, 20, 70, 20], [186, 20, 236, 20, 236, 70], [236, 210, 236, 260, 186, 260], [70, 260, 20, 260, 20, 210]].forEach(a => { fx.beginPath(); fx.moveTo(a[0], a[1]); fx.lineTo(a[2], a[3]); fx.lineTo(a[4], a[5]); fx.stroke(); });
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 7.2), new THREE.MeshBasicMaterial({map: tex(fc), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}));
    frame.position.y = 4.8; g.add(frame);
    scanBar = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.2), glowMat(GREEN, 0.9)); scanBar.material.side = THREE.DoubleSide; g.add(scanBar);
    const sg = sprite(GREEN, 6, 0.4); g.add(sg);
    scene.add(g);
    gates.push({x: 32, z: -24, half: 3.4, id: 'hr'});
    let phase = 0, pass = -1;
    tickers.push((dt) => {
      let y;
      if (scanFlash >= 1){ pass = 0; scanFlash = 0.999; }
      if (pass >= 0){
        /* one deliberate pass, top to bottom and back, eased */
        pass += dt / 2.2; const k = Math.min(pass, 1), e = 0.5 - 0.5 * Math.cos(k * Math.PI * 2);
        y = 8.4 - e * 7.2; scanFlash = 1 - k;
        if (pass >= 1){ pass = -1; phase = Math.PI / 2; }
      } else {
        phase += dt * 0.9; y = 1.2 + (0.5 + 0.5 * Math.sin(phase)) * 7.2;
        scanFlash = Math.max(0, scanFlash - dt);
      }
      scanBar.position.y = y; sg.position.y = y; sg.material.opacity = 0.3 + scanFlash * 0.6;
      frame.material.opacity = 0.6 + scanFlash * 0.4;
    });
    floorText('Sublime HR', 'Drive through the scanner', 32, -12, 19, '#8CF0D8');
  }

  /* 5 ways in: five phone-shaped doors, one per interface */
  {
    const fw = 5.6, fh = 10.4, frame = shapeRR(fw, fh, 1.3); frame.holes.push(shapeRR(fw - 0.9, fh - 0.9, 0.9));
    const fGeo = new THREE.ExtrudeGeometry(frame, {depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 8}); fGeo.translate(0, fh / 2, -0.25);
    const previews = [
      (x) => { x.fillStyle = '#5B4BDB'; x.fillRect(0, 0, 256, 470); for (let i = 0; i < 12; i++){ x.fillStyle = i % 2 ? '#C9C2FF' : '#fff'; rr(x, 34 + (i % 3) * 66, 110 + Math.floor(i / 3) * 70, 52, 52, 14); x.fill(); } },
      (x) => { x.fillStyle = '#120D05'; x.fillRect(0, 0, 256, 470); x.fillStyle = '#FFB000'; x.font = '500 22px "Menlo", monospace'; ['$ whoami', 'mobile lead', '', '$ sudo hire rahul', 'granted ▌'].forEach((l, i) => x.fillText(l, 22, 150 + i * 36)); },
      (x) => { x.fillStyle = '#EEEDEA'; x.fillRect(0, 0, 256, 470); x.fillStyle = '#0A0B0E'; x.font = '700 64px "Bricolage Grotesque", sans-serif'; ['MOBILE', 'ENGI-', 'NEER'].forEach((l, i) => x.fillText(l, 18, 320 + i * 56)); },
      (x) => { x.fillStyle = '#F1ECE2'; x.fillRect(0, 0, 256, 470); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#FF4A2E'; x.beginPath(); x.arc(110, 200, 80, 0, 7); x.fill(); x.fillStyle = '#2D4BFF'; x.beginPath(); x.arc(150, 260, 80, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; },
      (x) => { x.fillStyle = '#071A22'; x.fillRect(0, 0, 256, 470); x.strokeStyle = '#11303B'; x.lineWidth = 2; for (let i = 0; i < 470; i += 18){ x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 470); x.stroke(); }
        x.strokeStyle = '#5CE1E6'; x.lineWidth = 3; const c = [128, 240]; x.beginPath(); [[0, -70], [60, -35], [60, 35], [0, 70], [-60, 35], [-60, -35], [0, -70]].forEach((p, i) => i ? x.lineTo(c[0] + p[0], c[1] + p[1]) : x.moveTo(c[0] + p[0], c[1] + p[1])); x.moveTo(c[0], c[1]); x.lineTo(c[0] + 60, c[1] - 35); x.moveTo(c[0], c[1]); x.lineTo(c[0], c[1] + 70); x.moveTo(c[0], c[1]); x.lineTo(c[0] - 60, c[1] - 35); x.stroke(); }
    ];
    WAYS.forEach((w, i) => {
      const x = -22 + i * 11, g = new THREE.Group(); g.position.set(x, 0, 8);
      const fm = new THREE.Mesh(fGeo, std(w.tint, 0.35, 0.25, {emissive: w.tint, emissiveIntensity: 0.18})); g.add(fm);
      const [pc, px] = canvas(256, 470); previews[i](px);
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.95, fh - 0.95), new THREE.MeshBasicMaterial({map: tex(pc), transparent: true, opacity: 0.88, side: THREE.DoubleSide, toneMapped: false}));
      pv.position.y = fh / 2; g.add(pv);
      const gl = sprite(w.tint, 9, 0.22); gl.position.y = 5; g.add(gl);
      const sh = shadow(7, 3); g.add(sh);
      scene.add(g);
      addSolid(x - fw / 2 + 0.2, 8, 0.5, 10.4); addSolid(x + fw / 2 - 0.2, 8, 0.5, 10.4);
      gates.push({x, z: 8, half: 2.2, id: 'ways', door: i});
      floorText(w.name, null, x, 13.6, 8.4, w.css === '#EEEDEA' ? '#F3F1EB' : w.css);
    });
    floorText('5 ways in.', 'Same work, five interfaces', 0, 22.5, 21);
  }

  /* Funnel CRM: leads fall in, sales come out */
  {
    const g = new THREE.Group(); g.position.set(-32, 0, 40);
    g.add(chip(7, 7, 1.6, label('WhatsApp CRM', 'Meta · Google Ads', ICON.cr)));
    const mag = std(0xC2367A, 0.35, 0.2, {emissive: 0xC2367A, emissiveIntensity: 0.25, side: THREE.DoubleSide, transparent: true, opacity: 0.88});
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(6, 1, 7, 32, 1, true), mag); cone.position.y = 8.6; g.add(cone);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(6, 0.2, 8, 56), std(0xF07AB4, 0.3, 0.3, {emissive: 0xC2367A, emissiveIntensity: 0.6})); rim.rotation.x = Math.PI / 2; rim.position.y = 12.1; g.add(rim);
    for (let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2 + 0.5; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4, 14), MAT.cream); l.position.set(Math.cos(a) * 1.5, 3.9, Math.sin(a) * 1.5); g.add(l); }
    const N = 30, leads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 0), std(0xffffff, 0.35, 0.1, {emissive: 0xffffff, emissiveIntensity: 0.25}), N);
    const cols = ['#1877F2', '#FBBC05', '#F3F1EB', '#25D366', '#EA4335'].map(c => new THREE.Color(c));
    for (let i = 0; i < N; i++) leads.setColorAt(i, cols[i % cols.length]);
    g.add(leads);
    const land = sprite(GREEN, 5, 0.5); land.position.y = 2.4; g.add(land);
    scene.add(g); addSolid(-32, 40, 4.4, 1.85);
    tickers.push((dt, T) => {
      for (let i = 0; i < N; i++){
        const k = (T * 0.16 + i / N) % 1;
        let r, y, a = i * 2.39 + T * 1.2;
        if (k < 0.75){ const u = k / 0.75; r = 6.2 * (1 - u) + 0.7 * u; y = 15 - u * 10; a += u * 9; }
        else { const u = (k - 0.75) / 0.25; r = 0.3; y = 5 - u * 3; }
        m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); leads.setMatrixAt(i, m4);
      }
      leads.instanceMatrix.needsUpdate = true;
      land.material.opacity = 0.35 + 0.3 * Math.sin(T * 6);
    });
    floorText('WhatsApp CRM', 'Every sale traced to its ad', -32, 53, 20, '#FF9AC8');
  }

  /* Published apps: a billboard you drive under */
  {
    const g = new THREE.Group(); g.position.set(0, 0, 48);
    [-9, 9].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 10, 24), MAT.cream); p.position.set(x, 5, 0); g.add(p); addSolid(x, 48, 0.7, 14); const sh = shadow(2, 2); sh.position.x = x; g.add(sh); });
    const board = new THREE.Mesh(new RoundedBoxGeometry(20, 6.4, 0.6, 2, 0.3), MAT.dark); board.position.y = 9.6; g.add(board);
    const [c, x] = canvas(1024, 368);
    x.fillStyle = '#101216'; x.fillRect(0, 0, 1024, 368);
    x.fillStyle = '#F3F1EB'; x.font = '600 92px "Bricolage Grotesque", sans-serif'; x.fillText('8 apps.', 48, 120);
    x.fillStyle = '#F0954D'; x.fillText('Live today.', 48, 218);
    x.fillStyle = '#9A958A'; x.font = '500 26px "Menlo", monospace'; x.fillText('APP STORE · GOOGLE PLAY', 52, 300);
    ['fa', 'ci', 'hr', 'c1', 'zd', 'pw', 'ww'].forEach((k, i) => { const im = icons[k], X = 548 + (i % 4) * 116 + (i > 3 ? 58 : 0), Y = 66 + Math.floor(i / 4) * 126; x.save(); rr(x, X, Y, 98, 98, 24); x.clip(); if (im) x.drawImage(im, X, Y, 98, 98); else { x.fillStyle = '#333'; x.fillRect(X, Y, 98, 98); } x.restore(); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 5.86), new THREE.MeshBasicMaterial({map: tex(c), toneMapped: false}));
    face.position.set(0, 9.6, 0.31); g.add(face);
    scene.add(g);
    floorText('8 apps.', 'Drive under it', 0, 58.5, 15);
  }

  /* Rankplus: a live class on a stage */
  let rpDraw;
  {
    const g = new THREE.Group(); g.position.set(32, 0, 40);
    const stage = new THREE.Mesh(new RoundedBoxGeometry(14, 1, 8, 2, 0.3), MAT.dark); stage.position.y = 0.5; g.add(stage);
    g.add(shadow(18, 11));
    [-4.5, 0, 4.5].forEach(x => addSolid(32 + x, 40, 4, 0.9));
    [-5.5, -3, -0.5, 2, 4.5].forEach(x => addSolid(32 + x, 37.4, 0.9, 11));
    const fr = new THREE.Mesh(new RoundedBoxGeometry(13, 7.6, 0.5, 2, 0.25), MAT.chip); fr.position.set(0, 6.4, -2.6); g.add(fr);
    [-5.5, 5.5].forEach(x => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3, 14), MAT.cream); l.position.set(x, 2.3, -2.6); g.add(l); });
    const [c, x] = canvas(512, 288), st = tex(c);
    rpDraw = (T) => {
      const gr = x.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#5B4BDB'); gr.addColorStop(1, '#2A1F8A'); x.fillStyle = gr; x.fillRect(0, 0, 512, 288);
      x.fillStyle = (T * 2 | 0) % 2 ? '#FF3B30' : '#B3241C'; x.beginPath(); x.arc(40, 38, 9, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = '600 20px "Menlo", monospace'; x.fillText('LIVE · JEE BATCH 12', 58, 45);
      x.font = '600 46px "Bricolage Grotesque", sans-serif'; x.fillText('Mock test.', 30, 150); x.fillText('Physics.', 30, 200);
      const b = Math.floor(T * 1.5) % 4;
      for (let i = 0; i < 4; i++){ x.fillStyle = i <= b ? '#fff' : 'rgba(255,255,255,.25)'; x.fillRect(430 + i * 14, 52 - i * 8, 9, 8 + i * 8); }
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(30, 238, 452, 8); x.fillStyle = '#fff'; x.fillRect(30, 238, 452 * ((T * 0.08) % 1), 8);
      st.needsUpdate = true;
    };
    rpDraw(0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 6.86), new THREE.MeshBasicMaterial({map: st, toneMapped: false})); scr.position.set(0, 6.4, -2.33); g.add(scr);
    const gl = sprite(0x5B4BDB, 22, 0.25); gl.position.set(0, 6.4, -3.2); g.add(gl);
    scene.add(g);
    let rt = 0; tickers.push((dt, T) => { rt += dt; if (rt > 0.25){ rt = 0; rpDraw(T); } });
    floorText('Rankplus', 'Live lectures on patchy wifi', 32, 53, 20, '#B7AEFF');
  }

  /* Neon Runner: a portal half sunk into the board */
  let swirlU;
  {
    const g = new THREE.Group(); g.position.set(-32, 0, 82);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(5, 0.42, 8, 56), new THREE.MeshBasicMaterial({color: 0xFF3DF2, toneMapped: false})); torus.position.y = 3.4; g.add(torus);
    swirlU = {uT: {value: 0}};
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.6, 96), new THREE.ShaderMaterial({
      uniforms: swirlU, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT; varying vec2 vUv;
        void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
          float s = sin(a * 5.0 + r * 13.0 - uT * 4.0); float v = smoothstep(0.1, 1.0, s * 0.5 + 0.5) * (1.0 - r * 0.55);
          vec3 c = mix(vec3(0.13, 0.03, 0.22), vec3(1.0, 0.24, 0.95), v); gl_FragColor = vec4(c, 0.9); }`
    }));
    disc.position.y = 3.4; g.add(disc);
    const gl = sprite(0xFF3DF2, 18, 0.35); gl.position.y = 3.4; g.add(gl);
    scene.add(g);
    addSolid(-32 - 3.95, 82, 0.7, 9); addSolid(-32 + 3.95, 82, 0.7, 9);
    gates.push({x: -32, z: 82, half: 3.2, id: 'nr'});
    tickers.push((dt, T) => { swirlU.uT.value = T; torus.rotation.z = T * 0.2; });
    floorText('Neon Runner', 'Drive through to play', -32, 93, 19, '#FF8AF6');
  }

  /* Say hi: a mailbox with the ways to reach me orbiting it */
  let flag, flagUp = 0;
  {
    const g = new THREE.Group(); g.position.set(32, 0, 82);
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.7, 3.4, 0.7, 2, 0.15), MAT.dark); post.position.y = 1.7; g.add(post);
    const box = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.6, 4.6, 8, 1.1), MAT.cream); box.position.y = 4.6; g.add(box);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), MAT.dark); door.position.set(0, 4.6, 2.31); g.add(door);
    flag = new THREE.Group(); flag.position.set(1.7, 4.4, 0.6); g.add(flag);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), MAT.dark); pole.position.y = 1.1; flag.add(pole);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 1.2), std(0xE5484D, 0.5, 0.1)); fl.position.set(0, 1.8, -0.6); flag.add(fl);
    flag.rotation.x = Math.PI / 2;
    g.add(shadow(5, 5));
    const orb = new THREE.Group(); orb.position.y = 7.4; g.add(orb);
    [['✉', '#F3F1EB', '#0A0B0E'], ['in', '#0A66C2', '#fff'], ['{}', '#1B1D22', '#F3F1EB'], ['CV', '#F0954D', '#0A0B0E']].forEach((d, i) => {
      const [c, x] = canvas(128, 128); x.fillStyle = d[1]; rr(x, 8, 8, 112, 112, 30); x.fill(); x.fillStyle = d[2]; x.font = '700 52px "Bricolage Grotesque", sans-serif'; x.textAlign = 'center'; x.fillText(d[0], 64, 82);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex(c), toneMapped: false})); const a = i / 4 * Math.PI * 2; s.position.set(Math.cos(a) * 4, 0, Math.sin(a) * 4); s.scale.set(2.2, 2.2, 1); orb.add(s);
    });
    scene.add(g); addSolid(32, 82, 2.6, 6);
    tickers.push((dt, T) => { orb.rotation.y = T * 0.7; orb.position.y = 7.4 + Math.sin(T * 1.4) * 0.4; flag.rotation.x += ((flagUp ? 0 : Math.PI / 2) - flag.rotation.x) * Math.min(1, dt * 6); });
    floorText('Say hi.', 'Email · LinkedIn · GitHub', 32, 93, 17);
  }

  // Cull landmarks past the fog. The collection cards own their own visibility.
  const landmarks = scene.children.slice(firstLandmark).filter(obj => !records.some(r => r.g === obj));
  tickers.push(() => {
    const limit = scene.fog.far + 8;
    for (const obj of landmarks){
      // The portrait fort shot crosses the dish directly behind the viewpoint.
      const obstructs = obj.userData.observatory && vista?.id==='amer' && portrait && !garageOpen;
      obj.visible = !obstructs && camera.position.distanceToSquared(obj.position) < limit * limit;
    }
  });

  await stage(.76, 'Opening the bazaars');
  /* Knock over the stack on the approach bridge. */
  floorText('My stack.', 'Knock it over', 0, 100, 13);
  const crates = [];
  {
    const geo = new RoundedBoxGeometry(2, 2, 2, 2, 0.16);
    let k = 0;
    [5, 4, 3].forEach((n, row) => {
      for (let i = 0; i < n; i++){
        const name = STACK[k], hot = k % 3 === 0;
        const [c, x] = canvas(256, 256);
        x.fillStyle = hot ? '#b3462b' : '#176267'; x.fillRect(0, 0, 256, 256);
        x.strokeStyle = '#ffe0ab'; x.lineWidth = 10; x.strokeRect(10, 10, 236, 236);
        x.fillStyle = '#F3F1EB'; x.font = `600 ${name.length > 7 ? 40 : 48}px "DM Sans", sans-serif`; x.textAlign = 'center'; x.fillText(name, 128, 142);
        x.fillStyle = '#ffe0ab'; x.font = '500 22px "Menlo", monospace'; x.fillText('{ }', 128, 200);
        const t = tex(c);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.4}));
        const sh = shadow(3, 3); scene.add(sh);
        const cr = {mesh, sh, x: -(n - 1) * 1.03 + i * 2.06, z: 92, y: row * 2, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, rz: 0, spin: 0, tumble: 0};
        cr.home = [cr.x, cr.z, cr.y];
        mesh.position.set(cr.x, cr.y + 1, cr.z); sh.position.set(cr.x, 0.04, cr.z);
        crates.push(cr); scene.add(mesh); k++;
      }
    });
  }

  /* ---------- the rover, and the rides the garage unlocks ---------- */
  const car = {x: SPAWN.x, z: SPAWN.z, y: 0, vy: 0, a: 0, vx: 0, vz: 0, vf: 0, turn: 0, acc: 0, spin: 0, slip: 0, impactCount: 0};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let savedPosition = '', saveClock = 0;
  function savePosition(){
    if (car.y > 0.1) return;
    const value = JSON.stringify([car.x, car.z, car.a]);
    if (savedPosition === value) return;
    try { localStorage.setItem('rg-position', value); savedPosition = value; } catch {}
  }
  try {
    const [x, z, a] = JSON.parse(localStorage.getItem('rg-position') || '[]');
    if ([x,z,a].every(Number.isFinite) && sdBoard(x,z) <= -CAR_R + 0.01 && Math.abs(a) <= Math.PI &&
        !solids.some(s => s.h > 0.9 && Math.hypot(x-s.x,z-s.z) < s.r + CAR_R - 0.01)){
      Object.assign(car, {x, z, a});
    }
  } catch {}
  addEventListener('pagehide', savePosition);

  await stage(.84, 'Hanging the lanterns');
  const clearSight = sceneryCutaway(scene);
  const updateTrees = treeShadows(renderer,scene,sun,lite,reduced);
  const surface = createSurface({renderer,scene,camera,sun,hemi,rim:rimL,width:BW,depth:BH,lights,lite,reduced,clear:clearSight,tex});
  const weather = createWeather({scene,camera,surface,lite,reduced,tex:glowTex,addSolid:s => solids.push(s),sfx:() => window.SFX});
  const carRoot = new THREE.Group(), body = new THREE.Group();
  carRoot.add(body);
  const RIDES = [
    ['rover', 'Rover', 'All-rounder'], ['racer', 'Racer', 'Rally coupe'],
    ['truck', 'Hauler', 'Painted lorry'], ['hover', 'Hover', 'Flying rickshaw']
  ];
  const PAINTS = [['Marigold', 0xFFB400], ['Amber', 0xF0954D], ['Signal', 0x3DDC97], ['Ink', 0x23252B], ['Magenta', 0xFF3DF2], ['Cobalt', 0x2F6BFF]];
  const TRAILS = [['off', 'Off'], ['code', 'Code'], ['ribbon', 'Light ribbon'], ['sparks', 'Sparks']];
  const TCOLS = [['Green', 0x3DDC97], ['Amber', 0xF0954D], ['Magenta', 0xFF3DF2], ['Cyan', 0x5CE1E6], ['White', 0xF3F1EB]];
  let style = {ride: 'rover', paint: 0, trail: 'off', tcol: 0};
  try { Object.assign(style, JSON.parse(localStorage.getItem('rg-style') || '{}')); } catch (e) {}
  const shellMat = new THREE.MeshPhysicalMaterial({color: 0xF3F1EB, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9}), trimMat = std(AMBER, 0.4, 0.1, {emissive: AMBER, emissiveIntensity: 0.3});
  const lampM = new THREE.MeshBasicMaterial({color: 0xFFF4DE, toneMapped: false}), tailM = new THREE.MeshBasicMaterial({color: 0xFF3B30, toneMapped: false});
  const [pc, px] = canvas(128, 48); px.fillStyle = '#0A0B0E'; px.fillRect(0, 0, 128, 48); px.fillStyle = '#F0954D'; px.font = '700 30px "Menlo", monospace'; px.textAlign = 'center'; px.fillText('RG 01', 64, 34);
  const plateMat = new THREE.MeshBasicMaterial({map: tex(pc), toneMapped: false});
  let antMat = new THREE.MeshBasicMaterial({color: GREEN, toneMapped: false}), antGlow = null, hoverGlow = null, wheelR = 0.55;
  const wheels = [], tailLights = [];
  let rideVer = 0, builtRide;
  const luggage = std(0xAE4926, 0.8, 0), bedroll = std(0x1A7570, 0.85, 0);
  const strap = std(0x543025, 0.7, 0), tyreTread = std(0x282129, 0.9, 0);
  const cabGlass = std(0x1c3443, 0.24, 0.25);
  const rb = (w, h, d, r, m, x, y, z) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m); o.position.set(x, y, z); body.add(o); return o; };
  const bxm = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); body.add(o); return o; };
  function lamps(y, zf, zb, sx, own){
    [-sx, sx].forEach(x => {
      if (!own) bxm(0.5, 0.22, 0.1, lampM, x, y, zf);
      const lg = sprite(0xFFE6C0, 1.8, 0.8); lg.position.set(x, y, zf - 0.14); body.add(lg);
      const light = sprite(0xff3722,1.55,.16);
      light.position.set(x,style.ride === 'rover' ? 1.32 : y,zb+.16);
      body.add(light);
      tailLights.push(light);
    });
  }
  function antenna(x, y, z, h){
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 10), MAT.dark); ant.position.set(x, y + h / 2, z); body.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), antMat); tip.position.set(x, y + h + 0.1, z); body.add(tip);
    antGlow = sprite(GREEN, 1.4, 0.9); antGlow.position.copy(tip.position); body.add(antGlow);
  }
  function plate(y, z){ const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), plateMat); pl.position.set(0, y, z); body.add(pl); }
  /* a tyre with rounded shoulders, turned on a lathe */
  const tyreCache = {};
  function tyreGeo(r, w){
    const key = r + ':' + w; if (tyreCache[key]) return tyreCache[key];
    const hw = w / 2, sr = Math.min(r * 0.3, hw * 0.95), inner = r * 0.6, pts = [new THREE.Vector2(inner, -hw)];
    for (let i = 0; i <= 4; i++){ const a = -Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(r - sr + Math.cos(a) * sr, -hw + sr + Math.sin(a) * sr)); }
    for (let i = 0; i <= 4; i++){ const a = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(r - sr + Math.cos(a) * sr, hw - sr + Math.sin(a) * sr)); }
    pts.push(new THREE.Vector2(inner, hw));
    return (tyreCache[key] = new THREE.LatheGeometry(pts, 24));
  }
  function treads(wheel, radius, width){
    const n = 20;
    const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(radius*0.18, width*0.73, 0.065), tyreTread, n);
    const m = new THREE.Matrix4();
    for (let i=0; i<n; i++){
      const a = Math.PI*2*i/n;
      m.makeRotationY(a).setPosition(Math.sin(a)*radius, 0, Math.cos(a)*radius);
      strips.setMatrixAt(i,m);
    }
    wheel.add(strips);
  }
  let fans = [];
  const rides = createRides({body, canvas, tex, lamps, antenna, plate, tyreGeo, mat: {
    shell: shellMat, trim: trimMat, lamp: lampM, tail: tailM, glass: cabGlass, dark: MAT.dark, metal: MAT.pin,
    cream: MAT.cream, rubber: MAT.rubber, cloth: strap, canvasRoll: bedroll
  }});
  function buildRide(){
    const paint = (PAINTS[style.paint] || PAINTS[0])[1];
    shellMat.color.setHex(paint);
    const trim = paint === AMBER ? 0x23252B : AMBER;
    trimMat.color.setHex(trim); trimMat.emissive.setHex(trim);
    if (hoverGlow) hoverGlow.material.color.setHex((TCOLS[style.tcol] || TCOLS[0])[1]);
    rides.tint((TCOLS[style.tcol] || TCOLS[0])[1]);
    if (builtRide === style.ride) return;
    builtRide = style.ride;
    // The tyre cache and sprite geometry are shared. Release only ride-owned buffers.
    const owned = new Set();
    const dispose = o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.isMesh && !Object.values(tyreCache).includes(o.geometry)) owned.add(o.geometry);
      if (o.isSprite) o.material.dispose();
    };
    body.traverse(dispose); body.clear();
    wheels.forEach(w => { w.pivot.traverse(dispose); carRoot.remove(w.pivot); });
    owned.forEach(g => g.dispose());
    wheels.length = tailLights.length = 0;
    hoverGlow = null; fans = []; body.position.y = 0;
    let wpos = [];
    let special = null;
    if (style.ride !== 'rover' && rides[style.ride]){
      special = rides[style.ride]((TCOLS[style.tcol] || TCOLS[0])[1]);
      wheelR = special.wheelR; wpos = special.wheels; fans = special.fans || [];
      if (special.glow){
        hoverGlow = sprite((TCOLS[style.tcol] || TCOLS[0])[1], 5, special.glow); hoverGlow.position.set(0, 0.3, 0); body.add(hoverGlow);
      }
    } else {
      // Short-wheelbase field wagon with a luggage rack and full-size spare.
      rb(2.64, 1.14, 4.28, 0.18, shellMat, 0, 1.22, 0);
      rb(2.36, 0.99, 3.12, 0.15, cabGlass, 0, 2.14, 0.51);
      rb(2.48, 0.2, 3.28, 0.1, shellMat, 0, 2.64, 0.51);
      rb(2.76, 0.28, 4.51, 0.1, MAT.dark, 0, 0.75, 0);
      for (const sign of [-1, 1]){
        for (const z of [-0.93, 0.4, 1.91]) bxm(0.15, 0.87, 0.18, shellMat, sign*1.14, 2.17, z);
        for (const z of [-1.35, 1.35]) rb(0.34, 0.29, 1.66, 0.12, MAT.dark, sign*1.3, 1.37, z);
        rb(0.32, 0.3, 0.23, 0.07, MAT.dark, sign*1.35, 2, -0.92);
        rb(0.4, 0.68, 0.1, 0.05, MAT.dark, sign*1.01, 1.31, 2.15);
        rb(0.31, 0.56, 0.1, 0.04, tailM, sign*1.01, 1.31, 2.2);
        bxm(0.22, 0.1, 0.02, lampM, sign*1.01, 1.19, 2.255);
        bxm(0.26, 0.17, 0.09, trimMat, sign*1.01, 1.5, 2.22);
        for (const z of [0.12,1.21]) bxm(0.07, 0.085, 0.29, MAT.dark, sign*1.32, 1.59, z);
        bxm(0.09, 0.61, 1.7, strap, sign<0 ? -0.61 : -0.11, 3.23, 0.47);
        bxm(0.1, 0.23, 2.26, MAT.dark, sign, 2.84, 0.55);
      }
      // Recessed slots, bumper guards and a pair of roof rails.
      rb(1.48,.57,.13,.06,MAT.dark,0,1.4,-2.14);
      for (let i=-3;i<=3;i++) bxm(.078,.46,.07,shellMat,i*.18,1.4,-2.22);
      for(const sign of [-1,1]){
        rb(.19,.52,.23,.06,tyreTread,sign*.78,.85,-2.19);
        bxm(.1,.13,2.42,MAT.dark,sign*1.05,3.15,.55);
        for(const z of [-.57,1.67]) bxm(.1,.27,.1,MAT.dark,sign*1.05,3.02,z);
      }
      bxm(2.18, 0.15, 2.34, MAT.dark, 0, 2.93, 0.55);
      rb(1.08, 0.6, 1.65, 0.13, luggage, -0.38, 3.23, 0.47);
      rb(0.68, 0.52, 1.65, 0.21, bedroll, 0.55, 3.21, 0.6);
      for (const z of [0.1, 1.02]) bxm(1.87, 0.56, 0.095, MAT.dark, 0, 3.26, z);
      wheelR = 0.65;
      const spare = new THREE.Mesh(tyreGeo(wheelR, 0.47), MAT.rubber);
      spare.position.set(0, 1.71, 2.27); spare.rotation.x = Math.PI / 2; body.add(spare);
      treads(spare, wheelR, 0.47);
      spare.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.43, 16), MAT.dark));
      spare.add(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.45, 8), tyreTread));
      spare.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12), MAT.pin));
      lamps(1.49, -2.15, 2.17, 1.01); antenna(-1.05, 2.72, 1.82, 0.92); plate(0.78, 2.27);
      wpos = [[-1.28, -1.35, 1], [1.28, -1.35, 1], [-1.28, 1.35, 0], [1.28, 1.35, 0]];
    }
    const tw = special ? special.tw : 0.5, wg = tyreGeo(wheelR, tw);
    const rim = new THREE.CylinderGeometry(wheelR * 0.6, wheelR * 0.6, tw * 0.86, 36), hub = new THREE.CylinderGeometry(wheelR * 0.2, wheelR * 0.24, tw * 0.98, 20);
    wpos.forEach(([x, z, front]) => {
      const pivot = new THREE.Group(); pivot.position.set(x, wheelR, z);
      const w = new THREE.Mesh(wg, MAT.rubber); w.rotation.z = Math.PI / 2; pivot.add(w);
      const r = new THREE.Mesh(rim, MAT.pin); w.add(r);
      const h = new THREE.Mesh(hub, trimMat); w.add(h);
      if (style.ride === 'rover' || style.ride === 'truck') treads(w, wheelR, tw);
      if (special) rides.dress(w, special);
      carRoot.add(pivot); wheels.push({pivot, w, front});
    });
    carRoot.traverse(obj=>{ if(obj.isMesh && !obj.material.transparent) obj.receiveShadow=true; });
    rideVer++;
  }
  const carShadow = shadow(5, 7);
  carRoot.add(carShadow);
  {
    // Bake a denser contact patch at the wheels, fading into a soft sun shadow.
    const [c, ctx] = canvas(128, 192);
    ctx.fillStyle = '#1f1325';
    ctx.filter = 'blur(10px)'; ctx.globalAlpha = 0.42;
    ctx.fillRect(34, 12, 80, 122);
    ctx.filter = 'blur(5px)'; ctx.globalAlpha = 0.76;
    ctx.fillRect(28, 41, 72, 114);
    for (const x of [21, 86]) for (const y of [45, 118]) ctx.fillRect(x, y, 21, 29);
    carShadow.material = new THREE.MeshBasicMaterial({map:tex(c), transparent:true, depthWrite:false});
  }
  {
    const [c, x] = canvas(128, 256);
    const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,236,200,.55)'); g.addColorStop(1, 'rgba(255,236,200,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(44, 256); x.lineTo(84, 256); x.lineTo(128, 0); x.lineTo(0, 0); x.closePath(); x.fill();
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: tex(c, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5, toneMapped: false}));
    beam.position.set(0, 0.08, -9.4); beam.renderOrder = 3; carRoot.add(beam);
  }
  /* the light ribbon trail */
  const RN = 56, ribPts = [];
  const ribPos = new Float32Array(RN * 2 * 3), ribA = new Float32Array(RN * 2), ribIdx = [];
  for (let i = 0; i < RN - 1; i++){ const a = i * 2; ribIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const ribG = new THREE.BufferGeometry();
  ribG.setAttribute('position', new THREE.BufferAttribute(ribPos, 3)); ribG.setAttribute('aA', new THREE.BufferAttribute(ribA, 1)); ribG.setIndex(ribIdx);
  ribG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
  const ribU = {uC: {value: new THREE.Color(GREEN)}};
  const ribbon = new THREE.Mesh(ribG, new THREE.ShaderMaterial({
    uniforms: ribU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ vec3 c = mix(uC, vec3(1.0), smoothstep(0.75, 1.0, vA) * 0.6); gl_FragColor = vec4(c * vA * 1.5, vA); }'
  }));
  ribbon.frustumCulled = false; ribbon.visible = false; scene.add(ribbon);
  scene.add(carRoot);

  /* skid marks: paired tyre prints fade after a slide */
  const SKN = lite ? 220 : 420;
  const skidU = {uTime: {value: 0}};
  const skidGeo = new THREE.PlaneGeometry(0.62, 1.0).rotateX(-Math.PI / 2);
  const skidBirth = new THREE.InstancedBufferAttribute(new Float32Array(SKN).fill(-99), 1);
  skidBirth.setUsage(THREE.DynamicDrawUsage); skidGeo.setAttribute('aBirth', skidBirth);
  const skids = new THREE.InstancedMesh(skidGeo, new THREE.ShaderMaterial({
    uniforms: skidU, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `attribute float aBirth; varying float vAge; varying vec2 vUv; uniform float uTime;
      void main(){ vAge = uTime - aBirth; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vAge; varying vec2 vUv;
      void main(){ if (vAge > 7.0) discard;
        float a = (1.0 - smoothstep(2.5, 7.0, vAge)) * smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
        float tread = 0.65 + 0.35 * step(0.5, fract(vUv.y * 4.0));
        gl_FragColor = vec4(0.12, 0.08, 0.14, a * tread * 0.64); }`
  }), SKN);
  skids.instanceMatrix.setUsage(THREE.DynamicDrawUsage); skids.frustumCulled = false; skids.renderOrder = 2;
  { const m = new THREE.Matrix4().makeTranslation(0, -80, 0); for (let i = 0; i < SKN; i++) skids.setMatrixAt(i, m); }
  scene.add(skids);
  let skidI = 0; const skidLast = [null, null], skQ = new THREE.Quaternion(), skM = new THREE.Matrix4(), skP = new THREE.Vector3(), skS = new THREE.Vector3(1, 1, 1), yAx = new THREE.Vector3(0, 1, 0);
  function layTread(side, x, y, z, a){
    const l = skidLast[side];
    if (l && Math.hypot(x - l[0], z - l[1]) < 0.55 && Math.abs(y - l[2]) < 0.2) return;
    if (l && Math.hypot(x - l[0], z - l[1]) > 3) skidLast[side] = null;
    skidLast[side] = [x, z, y];
    skQ.setFromAxisAngle(yAx, a); skP.set(x, y + 0.035, z); skM.compose(skP, skQ, skS);
    skids.setMatrixAt(skidI, skM); skidBirth.array[skidI] = skidU.uTime.value;
    skids.instanceMatrix.needsUpdate = true; skidBirth.needsUpdate = true;
    skidI = (skidI + 1) % SKN;
  }

  /* dust and sync sparks: small particle pools */
  function pool(n, size){
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    const pts = new THREE.Points(g, new THREE.PointsMaterial({size, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
    scene.add(pts);
    return {pos, col, g, items: Array.from({length: n}, () => ({life: 0}))};
  }
  const dust = pool(lite ? 60 : 110, 1.7), sparks = pool(36, 1.6);
  /* trail particles: each one is a glyph from a small atlas (cell 63 is a soft round spark) */
  const TN = lite ? 160 : 280;
  const [ga, gx2] = canvas(512, 512);
  {
    gx2.fillStyle = '#fff'; gx2.textAlign = 'center'; gx2.textBaseline = 'middle';
    gx2.font = '700 46px "Menlo", "Hiragino Sans", "Noto Sans JP", monospace';
    const set = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789{}<>';
    for (let i = 0; i < 63; i++) gx2.fillText(set[i % set.length], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
    const g = gx2.createRadialGradient(480, 480, 0, 480, 480, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    gx2.fillStyle = g; gx2.fillRect(448, 448, 64, 64);
  }
  const gTex = new THREE.CanvasTexture(ga); gTex.flipY = false;
  const tPos = new Float32Array(TN * 3), tCol = new Float32Array(TN * 3), tG = new Float32Array(TN), tS = new Float32Array(TN);
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('aC', new THREE.BufferAttribute(tCol, 3));
  tGeo.setAttribute('aG', new THREE.BufferAttribute(tG, 1)); tGeo.setAttribute('aS', new THREE.BufferAttribute(tS, 1));
  tGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 600);
  const tU = {uAtlas: {value: gTex}, uScale: {value: 800}};
  const tPts = new THREE.Points(tGeo, new THREE.ShaderMaterial({
    uniforms: tU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uScale; attribute vec3 aC; attribute float aG; attribute float aS; varying vec3 vC; varying float vG;
      void main(){ vC = aC; vG = aG; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aS * uScale / -mv.z; }`,
    fragmentShader: `uniform sampler2D uAtlas; varying vec3 vC; varying float vG;
      void main(){ vec2 uv = (vec2(mod(vG, 8.0), floor(vG / 8.0)) + gl_PointCoord) / 8.0; float m = texture2D(uAtlas, uv).r;
        gl_FragColor = vec4(vC * m * 1.4, m * max(vC.r, max(vC.g, vC.b))); }`
  }));
  tPts.frustumCulled = false; scene.add(tPts);
  const tItems = Array.from({length: TN}, () => ({life: 0}));
  let trailI = 0;
  function emitTrail(o){ const p = tItems[trailI = (trailI + 1) % TN]; Object.assign(p, {life: 1, grav: 0, fade: 0.8, flick: 0}, o); }
  let tIdle = false;
  function stepTrailPts(dt){
    let alive = false; for (let i = 0; i < TN; i++) if (tItems[i].life > 0){ alive = true; break; }
    if (!alive && tIdle) return;
    tIdle = !alive;
    for (let i = 0; i < TN; i++){
      const p = tItems[i];
      if (p.life > 0){
        p.life -= dt * p.fade;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.grav){ p.vy -= p.grav * dt; if (p.y < 0.1){ p.y = 0.1; p.vy *= -0.45; p.vx *= 0.7; p.vz *= 0.7; } }
        else { p.vx *= Math.exp(-dt * 2); p.vz *= Math.exp(-dt * 2); }
        if (p.flick && Math.random() < dt * p.flick) p.g = Math.floor(Math.random() * 63);
      }
      const a = Math.max(p.life, 0), e = a > 0 ? Math.min(1, a * 2.2) : 0;
      tPos[i * 3] = p.x || 0; tPos[i * 3 + 1] = a > 0 ? p.y : -80; tPos[i * 3 + 2] = p.z || 0;
      const c = p.c || [1, 1, 1];
      tCol[i * 3] = c[0] * e; tCol[i * 3 + 1] = c[1] * e; tCol[i * 3 + 2] = c[2] * e;
      tG[i] = p.g || 0; tS[i] = (p.s || 1) * (p.grow ? 0.6 + 0.4 * a : 1);
    }
    tGeo.attributes.position.needsUpdate = true; tGeo.attributes.aC.needsUpdate = true; tGeo.attributes.aG.needsUpdate = true; tGeo.attributes.aS.needsUpdate = true;
    tU.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  let dustI = 0;
  function emitDust(x, z, hot){
    const p = dust.items[dustI = (dustI + 1) % dust.items.length];
    Object.assign(p, {life: 1, x, y: car.y + 0.3, z, c: hot ? [0.5,0.21,0.07] : [0.18,0.14,0.11], vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 2, hot});
  }
  function stepPool(pl, dt, fade){
    if (pl.idle && !pl.items.some(p => p.life > 0)) return;
    pl.idle = !pl.items.some(p => p.life > 0);
    pl.items.forEach((p, i) => {
      if (p.life > 0){
        p.life -= dt * fade;
        if (p.to){ const t = clamp(1 - p.life, 0, 1), e = t * t * (3 - 2 * t); p.x = p.sx + (p.to.x - p.sx) * e; p.z = p.sz + (p.to.z - p.sz) * e; p.y = p.sy + (p.to.y - p.sy) * e + Math.sin(t * Math.PI) * 14; }
        else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      }
      const a = Math.max(p.life, 0);
      pl.pos[i * 3] = p.x || 0; pl.pos[i * 3 + 1] = a > 0 ? p.y : -50; pl.pos[i * 3 + 2] = p.z || 0;
      const c = p.c || (p.hot ? [0.94, 0.58, 0.3] : [0.35, 1.0, 0.7]);
      pl.col[i * 3] = c[0] * a; pl.col[i * 3 + 1] = c[1] * a; pl.col[i * 3 + 2] = c[2] * a;
    });
    pl.g.attributes.position.needsUpdate = true; pl.g.attributes.color.needsUpdate = true;
  }

  /* where you clicked */
  const marker = ring(1.6, GREEN, 0.9); marker.position.y = 0.15; marker.visible = false; scene.add(marker);

  /* ---------- the HUD ---------- */
  const wd = $('wd'), islTx = $('wdIslTx'), isl = $('wdIsl'), barsEl = $('wdBars'), foundEl = $('wdFound');
  const card = $('wdCard'), cardIc = $('wdCardIc'), cardT = $('wdCardT'), cardS = $('wdCardS'), cardA = $('wdCardA');
  const toastEl = $('wdToast'), mapUI = $('wdMapUI'), mapCv = $('wdMapCv'), mapBoard = $('wdBoard'), mini = $('wdMiniCv');
  document.documentElement.classList.toggle('coarse', coarse);
  const thumb = streetAtlas(BW,BH,DEAD);
  const ICONSVG = (ic) => ic.img ? `<img src="${ic.img.src}" alt="">` : ic.fold
    ? '<span class="wd-fold"><i style="background:#5B4BDB"></i><i style="background:#EEEDEA"></i><i style="background:#FFB000"></i><i style="background:#FF4A2E"></i><i style="background:#5CE1E6"></i></span>'
    : `<svg viewBox="0 0 24 24" fill="none" stroke="${ic.stroke || '#fff'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ic.path}"/></svg>`;

  let toastQ = [], toastT = 0;
  const TK = {
    task: ['#ffcb41', 'MISSION', 'M5 12l4.5 4.5L19 7'],
    tip:   ['#3A3C42', 'TIP', 'M12 3a6 6 0 0 1 3.5 10.9V17h-7v-3.1A6 6 0 0 1 12 3zM9.5 20.5h5'],
    found: ['#3DDC97', 'FOUND', 'M5 12l4.5 4.5L19 7'],
    win:   ['#F0954D', 'UNLOCKED', 'M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z'],
    sync:  ['#3DDC97', 'SYNCED', 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4'],
    queue: ['#F0954D', 'QUEUED', 'M4 6h16M4 12h16M4 18h10'],
    nosig: ['#F0954D', 'NO SIGNAL', 'M2 20h.01M7 20v-4M12 20v-8M17 20V8M3 3l18 18'],
    clock: ['#2F6BFF', 'CLOCKEDIN', 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
    face:  ['#14A38B', 'SUBLIME HR', 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 10v1M15 10v1M9.5 15.5c1.5 1 3.5 1 5 0'],
    game:  ['#FF3DF2', 'NEON RUNNER', 'M7 4l13 8-13 8z'],
    warn:  ['#F0954D', 'HEADS UP', 'M12 4l9 16H3zM12 10v4M12 17h.01']
  };
  /* tips wait their turn; anything you just did cuts in front */
  function toast(msg, ms = 2800, tip = false, kind){
    const item = [msg, ms, kind || (tip ? 'tip' : 'tip')];
    if (tip){ toastQ.push(item); if (!toastT) nextToast(); return; }
    clearTimeout(toastT); toastQ.unshift(item); nextToast();
  }
  function nextToast(){
    const n = toastQ.shift();
    if (!n){ toastEl.classList.remove('on'); toastT = 0; return; }
    const k = TK[n[2]] || TK.tip;
    toastEl.style.setProperty('--k', k[0]);
    toastEl.innerHTML = '<span class="wd-ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + k[2] + '"/></svg></span><span class="wd-tt"><small></small><span></span></span>';
    toastEl.querySelector('small').textContent = n[2] === 'found' ? `FOUND ${found.size} OF 12` : k[1];
    toastEl.querySelector('.wd-tt > span').textContent = n[0];
    toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
    if (n[2] !== 'tip' && window.SFX) SFX.notify();
    toastT = setTimeout(() => { toastEl.classList.remove('on'); toastT = setTimeout(nextToast, 380); }, n[1]);
  }

  function act(label, opt){
    const el = document.createElement(opt.href ? 'a' : 'button');
    el.className = 'wd-act' + (opt.primary ? ' pri' : '');
    if (opt.href){ el.href = opt.href; if (/^https?:/.test(opt.href)){ el.target = '_blank'; el.rel = 'noopener noreferrer'; } if (opt.download) el.setAttribute('download', ''); }
    else { el.type = 'button'; el.addEventListener('click', () => { el.blur(); opt.fn(); }); }
    if (opt.ic){ const i = document.createElement('span'); i.className = 'i'; i.innerHTML = opt.ic; el.appendChild(i); el.classList.add('has-i'); el.setAttribute('aria-label', label); }
    const t = document.createElement('span'); t.className = 't'; t.textContent = label; el.appendChild(t);
    if (opt.primary && !coarse){ const k = document.createElement('kbd'); k.textContent = '↵'; el.appendChild(k); }
    if (opt.primary) el.dataset.primary = '';
    return el;
  }
  let cardKey = '';
  function showCard(id, door){
    const key = id ? id + ':' + (door == null ? '' : door) + ':' + state.queue + ':' + state.sent : '';
    if (key === cardKey) return; cardKey = key;
    if (!id){ card.hidden = true; return; }
    let ic = ICON[id] || ICON.ways, t = '', s = '', acts = [];
    const app = APPS[id];
    const sight = sightById[id];
    card.classList.toggle('scenic', !!sight);
    if (sight){
      t = sight.name; s = sight.note;
      ic = {tint:'#a74624',path:'M3 21h18M5 21V10h14v11M3 10h18L12 3zM10 21v-6a2 2 0 0 1 4 0v6'};
      acts.push(act('Next sight',{primary:true,fn:()=>{
        mission.cancelGuide();
        goTo(sights[(sights.indexOf(sight)+1)%sights.length].id);
      }}));
    }
    if (app){ t = app.name; s = app.title; acts.push(act('View project', {primary:true, href:'#' + window.RGContent.slugs[id]}), act('Phone', {fn: () => RG.openApp(id)})); }
    if (id === 'fa') s = state.sent >= 3 ? 'Inspections that survive the basement.' : `No signal down here. Grab the inspections. ${3 - state.sent - state.queue} left.`;
    if (id === 'tower'){ t = 'Signal.'; s = state.queue ? 'Your queue is sending now.' : state.sent ? 'Everything you carried out arrived. Nothing lost.' : 'Anything queued in the basement sends itself once you are back in range.'; }
    if (id === 'vers'){ t = 'Rebuilt in Flutter at v7.'; s = 'v1 to v6 were the native app. I led v7 to v10.'; acts.push(act('Open FireArrest', {primary: true, fn: () => RG.openApp('fa')})); }
    if (id === 'ways'){
      if (door != null){ const w = WAYS[door]; ic = {tint: w.css, path: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', stroke: door === 2 ? '#0A0B0E' : '#fff'}; t = w.name; s = w.sub; acts = [act('Enter', {primary: true, href: w.href})]; }
      else { t = '5 ways in.'; s = 'Same work, five interfaces. Drive through a door.'; }
    }
    if (id === 'store'){ t = '8 apps. Live today.'; s = 'FireArrest, two ClockedIn apps, four HR apps and WeWeed.'; acts.push(act('See the shelf', {primary: true, fn: () => RG.openSheet('store')})); }
    if (id === 'nr'){ acts = [act('Play', {primary: true, href: 'game/'}), act('About it', {fn: () => RG.openApp('nr')})]; }
    if (id === 'mail'){
      t = 'Say hi.'; s = 'rahul3099gupta@gmail.com';
      const sv = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
      acts = [act('Email', {primary: true, href: 'mailto:rahul3099gupta@gmail.com'}),
        act('LinkedIn', {href: 'https://linkedin.com/in/rahul-gupta-894602188', ic: '<b style="font:700 14px var(--display)">in</b>'}),
        act('GitHub', {href: 'https://github.com/Rahulg1999', ic: sv('M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.8 2.8 5.8 3.1 5.8 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21')}),
        act('Résumé', {href: 'assets/Rahul-Gupta-CV.pdf', download: true, ic: sv('M6 3h9l3 3v15H6zM9 11h6M9 15h6')})];
    }
    cardIc.style.setProperty('--t', ic.tint || '#1C1E24'); cardIc.innerHTML = ICONSVG(ic);
    cardT.textContent = t; cardS.textContent = s;
    cardA.textContent = ''; acts.forEach(a => cardA.appendChild(a));
    card.hidden = false; card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  }

  let hudCache = {};
  function setHud(k, v, fn){ if (hudCache[k] !== v){ hudCache[k] = v; fn(v); } }
  function hud(){
    let tx, mode;
    const place = nearbySight ? nearbySight.name.toUpperCase() : state.place ? PL[state.place].name.toUpperCase() : 'JAIPUR';
    if (state.syncing > 0){ tx = `SYNCING ${state.syncN} → 0`; mode = 'sync'; }
    else if (state.queue){ tx = `${state.queue} QUEUED · NO SIGNAL`; mode = 'wait'; }
    else { tx = place + ' · ' + (state.bars === 0 ? 'NO SIGNAL' : state.sent ? 'SYNCED' : state.bars >= 3 ? '5G' : 'LTE'); mode = state.bars ? 'ok' : 'wait'; }
    setHud('tx', tx, v => { islTx.textContent = v; });
    setHud('mode', mode, v => { isl.className = 'wd-isl ' + v; });
    setHud('bars', state.bars, v => { barsEl.dataset.n = v; });
    setHud('found', found.size, v => { foundEl.textContent = v + '/12 found'; garageBtn(); });
    const antC = state.queue ? AMBER : GREEN;
    setHud('ant', antC + ':' + rideVer, () => { antMat.color.setHex(antC); if (antGlow) antGlow.material.color.setHex(antC); });
  }

  /* minimap and map */
  const mx = mini ? mini.getContext('2d') : null, mapX = mapCv.getContext('2d');
  mapCv.width = thumb.width; mapCv.height = thumb.height;
  function drawMap(x, w, h, big){
    x.drawImage(thumb, 0, 0, w, h);
    x.save();
    x.scale(w/BW,h/BH);
    x.translate(BW/2,BH/2);
    if (!big) for (const p of PLACES){
      x.fillStyle = found.has(p.id) ? '#54e0ae' : '#fff4df';
      x.beginPath(); x.arc(p.x,p.z,2.4,0,7); x.fill();
    }
    if (!big){
      x.fillStyle='#ffbd59';
      for (const p of sights) x.fillRect(p.x-3,p.z-3,6,6);
    }
    if (target && waypoints.length){
      x.strokeStyle='#4be6d5';x.lineWidth=2;
      x.beginPath();x.moveTo(car.x,car.z);
      for(const p of waypoints) x.lineTo(p.x,p.z);
      x.stroke();
    }
    if (mission.target){
      const [gx,gz] = mission.target;
      x.strokeStyle = '#ffdc50'; x.lineWidth = 1.5;
      x.beginPath(); x.arc(gx,gz,big?9:5,0,7); x.stroke();
    }
    if (big){
      // Keep the marker visible above stops without blocking clicks.
      const marker = $('mapCar');
      marker.style.left = (50+100*car.x/BW)+'%';
      marker.style.top = (50+100*car.z/BH)+'%';
      marker.style.transform = 'translate(-50%,-50%) rotate('+(-car.a)+'rad)';
      x.restore();
      return;
    }
    x.translate(car.x,car.z); x.rotate(-car.a);
    x.fillStyle = '#ff923c'; x.strokeStyle='#fff5cf'; x.lineWidth=1;
    x.beginPath(); x.moveTo(0,-6); x.lineTo(4.7,5); x.lineTo(0,3); x.lineTo(-4.7,5); x.closePath();
    x.fill(); x.stroke(); x.restore();
  }
  const visitedSights = new Set();
  try {
    for (const id of JSON.parse(localStorage.getItem('rg-sights')||'[]')) if (sightById[id]) visitedSights.add(id);
  } catch {}
  let nearbySight = null, vista = null;
  function mapList(landmarks){
    mapBoard.classList.toggle('show-sights',landmarks);
    $('destinations').hidden = landmarks;
    $('landmarks').hidden = !landmarks;
    for (const b of mapUI.querySelectorAll('.atlas-switch button')){
      b.setAttribute('aria-pressed',String(!$(b.getAttribute('aria-controls')).hidden));
    }
    const count = landmarks ? [visitedSights.size,sights.length] : [found.size,PLACES.length];
    $('mapCount').textContent = count.join(' / ')+' visited';
    $('mapHint').textContent = landmarks ? 'Choose a landmark for a scenic drive.' : 'Choose a stop to auto-drive there.';
  }
  for(const b of mapUI.querySelectorAll('.atlas-switch button')){
    b.onclick=()=>mapList(b.getAttribute('aria-controls')==='landmarks');
  }
  [...PLACES,...sights].forEach((p,i) => {
    const scenic = !!sightById[p.id];
    const label = scenic ? String.fromCharCode(65+i-PLACES.length) : i+1;
    const pin = document.createElement('button');
    pin.type='button'; pin.className='wd-pin'; pin.dataset.id=p.id;
    pin.style.left = ((p.x + BW / 2) / BW * 100) + '%';
    pin.style.top = ((p.z + BH / 2) / BH * 100) + '%';
    pin.textContent=label; pin.title=p.name; pin.classList.toggle('sight',scenic);
    const item=document.createElement('button');
    item.type='button'; item.dataset.id=p.id;
    const badge=document.createElement('b'); badge.textContent=label;
    item.append(badge,p.name);
    const select=() => { closeMap(); mission.cancelGuide(); goTo(p.id); };
    pin.onclick=item.onclick=select;
    for(const button of [item,pin]){
      const other=button===item?pin:item;
      button.onpointerenter=button.onfocus=()=>other.classList.add('highlight');
      button.onpointerleave=button.onblur=()=>other.classList.remove('highlight');
    }
    mapBoard.append(pin); $(scenic?'landmarks':'destinations').append(item);
  });
  let mapOpen = false;
  function openMap(){
    mapOpen = true; menu(false); mapUI.hidden = false;
    $('replayMissions').hidden = !mission.finished;
    mapList(!!nearbySight || !!sightById[target?.id]);
    for(const b of mapUI.querySelectorAll('[data-id]')){
      const place = PL[b.dataset.id] || sightById[b.dataset.id];
      const visited = (sightById[place.id] ? visitedSights : found).has(place.id);
      b.classList.toggle('got',visited);
      b.classList.remove('highlight');
      b.setAttribute('aria-label', place.name + (visited ? ', visited' : ', unvisited'));
    }
    drawMap(mapX, mapCv.width, mapCv.height, true);
    mapUI.querySelector('[data-wdclose]').focus({preventScroll:true});
  }
  $('replayMissions').onclick = () => {
    closeMap(); respawn(); mission.replay();
    RG.setSignal(false);
    $('guide').focus();
  };
  function closeMap(){
    if (mapOpen) wd.focus({preventScroll:true});
    mapOpen = false; mapUI.hidden = true;
  }
  $('wdMapBtn').addEventListener('click', e => { e.currentTarget.blur(); openMap(); });
  if (mini) $('wdMini').addEventListener('click', e => { e.currentTarget.blur(); openMap(); });
  mapUI.addEventListener('click', e => { if (e.target === mapUI || e.target.closest('[data-wdclose]')) closeMap(); });
  $('wdHome').addEventListener('click', e => { e.currentTarget.blur(); RG.toHome(); });
  const nightBtn = $('wdNight');
  function setNight(on, instant){
    surface.adopt(carRoot); surface.setNight(on, instant);
    nightBtn.setAttribute('aria-pressed', String(on));
    nightBtn.querySelector('span').textContent = on ? 'Day' : 'Night';
    nightBtn.setAttribute('aria-label', on ? 'Night. Switch to day' : 'Day. Switch to night');
  }
  function toggleNight(){
    const on = !surface.night;
    setNight(on);
    try { localStorage.setItem('rg-night', on ? '1' : '0'); } catch {}
    RG.syncNight?.(on);
  }
  /* ---------- the sky: festivals first, then the weather in Jaipur ---------- */
  const skyRow = $('gSky'), skyNote = $('wdSkyNote'), asked = new URLSearchParams(location.search).get('sky');
  let skyPick = 'auto', live = null, skyTimer = 0, greeted = '';
  try { skyPick = localStorage.getItem('rg-sky') || 'auto'; } catch {}
  if (SKIES[asked]) skyPick = asked; else if (!SKIES[skyPick]) skyPick = 'auto';
  function setSky(instant){
    const day = festival(), auto = day || (live ? fromCode(live.code,live.cloud) : 'clear');
    const key = skyPick === 'auto' ? auto : skyPick;
    if (weather.name !== key || instant){
      weather.show(key,SKIES[key],instant);
      // Sky shots want a dark sky. The Day button still wins afterwards.
      if (SKIES[key].night && !surface.night) setNight(true,instant);
    }
    for (const b of skyRow.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.value === skyPick));
    skyNote.textContent = skyPick === 'auto' && day ? 'Now: ' + plainName[day] + '.' : live ? `Jaipur now: ${live.temp}°, ${plainName[fromCode(live.code,live.cloud)]}.` : 'Follows festivals and the weather in Jaipur.';
    const words = skyPick === 'auto' || asked ? greeting(key) : '';
    if (running && words && greeted !== key){ greeted = key; toast(words, 3600, true); }
  }
  async function checkSky(){
    const found = await jaipurWeather();
    if (found) live = found;
    if (running) setSky();
  }
  skyRow.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    skyPick = b.value;
    try { localStorage.setItem('rg-sky',skyPick); } catch {}
    setSky();
  });
  nightBtn.addEventListener('click', e => { e.currentTarget.blur(); toggleNight(); });
  const side = document.querySelector('.wd-side'), menuBtn = $('wdMenu');
  function menu(open){
    side.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open));

  }
  menuBtn.addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); menu(!side.classList.contains('open')); });
  side.addEventListener('click', e => { if (e.target.closest('.wd-b') && !e.target.closest('#wdMenu')) setTimeout(() => menu(false), 150); });
  renderer.domElement.addEventListener('pointerdown', () => { if (side.classList.contains('open')) menu(false); });

  /* ---------- input ---------- */
  const keys = {};
  let target = null, joy = {on: false, x: 0, z: 0, m: 0};
  const CODES = {KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyE: 'drift', ShiftLeft: 'boost', ShiftRight: 'boost'};
  const blocked = () => !running || mission.open || mapOpen || garageOpen || (RG.sheetOpen && RG.sheetOpen());
  addEventListener('keydown', e => {
    if (!running || mission.open) return;
    if (e.target && e.target.matches && e.target.matches('input,textarea,select')) return;
    if (e.key === 'Escape') menu(false);
    if (mapOpen){ if (e.key === 'Escape' || e.code === 'KeyM') closeMap(); return; }
    if (garageOpen){ if (e.key === 'Escape' || e.code === 'KeyG') closeGarage(); return; }
    if (RG.sheetOpen && RG.sheetOpen()) return;
    const k = CODES[e.code];
    if (e.code === 'Space' && !e.target.closest('button')){ e.preventDefault(); if (!e.repeat) jump(); return; }
    if (k){ mission.cancelGuide(); keys[k] = true; target = null; marker.visible = false; if (e.code.startsWith('Arrow')) e.preventDefault(); return; }
    if (e.code === 'Enter'){ if (e.target && e.target.closest && e.target.closest('a,button')) return; const p = card.hidden ? null : cardA.querySelector('[data-primary]'); if (p){ e.preventDefault(); p.click(); } }
    else if (e.code === 'KeyM') openMap();
    else if (e.code === 'KeyG') openGarage();
    else if (e.code === 'KeyH') RG.toHome();
    else if (e.code === 'KeyN' && !e.repeat) toggleNight();
    else if (e.code === 'KeyR') respawn();
  });
  addEventListener('keyup', e => { const k = CODES[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  const cv = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let down = null;
  cv.addEventListener('pointerdown', e => { if (!running) return; down = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  cv.addEventListener('pointerup', e => {
    if (!running || !down || blocked()) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 10) return;
    const r = cv.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    const p = PLACES.find(q => Math.hypot(q.x - hit.x, q.z - hit.z) < q.r * 0.6);
    mission.cancelGuide();
    if (p) goTo(p.id); else setTarget(hit.x, hit.z);
  });
  const plan = createNavigator(BW, BH, sdBoard, solids, CAR_R);
  let waypoints = [];
  function setTarget(x, z, id){
    vista = null;
    const d = sdBoard(x, z);
    if (d > -3){ const [nx, nz] = gradBoard(x, z); x -= nx * (d + 3); z -= nz * (d + 3); }
    waypoints = plan(car, {x, z});
    const end = waypoints.at(-1);
    if (!end){ toast('Road closed. Pick another spot.', 2200, false, 'warn'); return; }
    target = {x:end.x, z:end.z, id};
    marker.position.set(end.x, 0.15, end.z); marker.visible = true;
    stuckT = 0; stuckX = car.x; stuckZ = car.z;
  }
  function goTo(id){
    const approaches = {
      tower:[0,-91], fa:[-32,-56], se:[32,-57], vers:[0,-42],
      ci:[-32,-15], hr:[32,-29], ways:[0,4], cr:[-32,48],
      store:[0,54], rp:[32,47], nr:[-32,77], mail:[32,89]
    };
    const sight = sightById[id];
    if (sight){
      overview=false; refreshCamera();
      setTarget(sight.x,sight.z,id);
      toast('Driving to '+sight.name,1900,true);
    } else if (PL[id]) setTarget(...approaches[id], id);
  }
  /* the stick */
  const joyEl = $('wdJoy'), knob = joyEl.querySelector('i');
  let joyId = null;
  function joyMove(e){
    const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1){ dx /= m; dy /= m; }
    joy.x = dx; joy.z = dy; joy.m = Math.min(1, m);
    knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  }
  joyEl.addEventListener('pointerdown', e => { mission.cancelGuide(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (err) {} joy.on = true; joyEl.classList.add('on'); target = null; marker.visible = false; joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; joy.on = false; joy.m = 0; joyEl.classList.remove('on'); knob.style.transform = ''; };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  const jumpBtn = $('wdJump');
  if (jumpBtn) jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });

  /* ---------- simulation ---------- */
  let shake = 0, buzzAt = 0;
  for (const [id, k] of [['wdBoost','boost'], ['wdDrift','drift']]){
    const button = $(id);
    button.addEventListener('pointerdown', e => {
      if (blocked()) return;
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      keys[k] = true; button.classList.add('held');
    });
    button.addEventListener('lostpointercapture', () => {
      keys[k] = false; button.classList.remove('held');
    });
  }
  $('wdReset').addEventListener('click', respawn);

  const sus = {y: 0, v: 0};
  function buzz(ms){ if (!coarse || !navigator.vibrate || (window.SFX && SFX.muted)) return; const n = performance.now(); if (n - buzzAt < 180) return; buzzAt = n; try { navigator.vibrate(ms); } catch (e) {} }
  function bump(v){ if (v > 7){ car.impactCount++; shake = Math.min(1, shake + v / 40); sus.v -= Math.min(v, 40) * 0.05; buzz(v > 20 ? 28 : 14); if (window.SFX) SFX.bump(v); } }
  function jump(){
    if (blocked() || car.vy > 0 || car.y > (car.floor || 0) + 0.05) return;
    if (window.SFX) SFX.jump();
    car.vy = 21; car.flip = 0;
    for (let i = 0; i < 10; i++) emitDust(car.x + (Math.random() - 0.5) * 3, car.z + (Math.random() - 0.5) * 3, false);
  }
  function relocate(x, z, a){
    Object.assign(car, {x,z,a,vx:0,vz:0,vf:0,y:0,vy:0,acc:0,turn:0,floor:0,slip:0});
    prevX = x; prevZ = z; vista = null; target = null; marker.visible = false;
    sus.y = sus.v = shake = 0; camYaw = a; cameraCut = true;
    ribPts.length = 0; savePosition();
  }
  function respawn(){
    mission.cancelGuide();
    overview = false; refreshCamera();
    relocate(SPAWN.x, SPAWN.z, 0);
  }

  let stuckT = 0, stuckX = 0, stuckZ = 0, stuckHint = -9000, dustClock = 0;
  const STEP = 0.9;   /* anything this low the rover just drives up onto */
  function floorAt(x, z, y){
    let f = 0;
    for (const ramp of ramps){
      const t = 0.5 + (ramp.z - z) / ramp.depth;
      if (Math.abs(x - ramp.x) < ramp.width/2 && t >= 0 && t <= 1){
        const h = ramp.height * t;
        if (y >= h - STEP) f = Math.max(f, h);
      }
    }
    for (const s of solids) if (s.h < 40 && y >= s.h - STEP && Math.hypot(x - s.x, z - s.z) < s.r + 0.7) f = Math.max(f, s.h);
    for (const c of crates) if (y >= c.y + 2 - STEP && Math.abs(c.x - x) < 1.9 && Math.abs(c.z - z) < 1.9) f = Math.max(f, c.y + 2);
    return f;
  }
  car.floor = 0;
  function stepCar(dt){
    const drift = !!keys.drift, boost = !!keys.boost;
    let thr = Number(!!keys.up) - Number(!!keys.down);
    let st = Number(!!keys.left) - Number(!!keys.right);
    if (joy.on && joy.m > 0.12){
      if (overview){
        const diff = wrap(Math.atan2(-joy.x, -joy.z) - car.a);
        if (Math.abs(diff) > 2.0 && car.vf < 6){
          st = clamp(-wrap(diff + Math.PI) * 2.4, -1, 1); thr = -joy.m;
        } else { st = clamp(diff * 2.4, -1, 1); thr = joy.m; }
      } else {
        // Relative stick in chase view. Keep accelerating through a full-lock turn.
        st = clamp(-joy.x * 1.45, -1, 1);
        thr = joy.z > 0.32 ? -joy.z : joy.m;
      }
    }
    if (thr || st || boost || drift || car.vy) vista = null;
    if (target){
      if (!autopilot(car, waypoints, dt)){
        vista = sightById[target.id] || null;
        if (vista && reduced) cameraCut = true;
        target = null; marker.visible = false;
      }
    } else drive(car, style.ride, thr, st, boost, drift, dt);
    stuckT += dt;
    if (stuckT > 1.4){
      if (Math.hypot(car.x - stuckX, car.z - stuckZ) < 0.8){
        if (target){ waypoints = plan(car, target); }
        else if (thr && performance.now() - stuckHint > 9000){
          stuckHint = performance.now();
          toast(coarse ? 'Pull back to reverse or tap Reset.' : 'S reverses. R returns to the start.', 2600, false, 'warn');
        }
      }
      stuckT = 0; stuckX = car.x; stuckZ = car.z;
    }
    car.x += car.vx * dt; car.z += car.vz * dt;
    const fx = -Math.sin(car.a), fz = -Math.cos(car.a), rx = -fz, rz = fx;
    const grounded = car.y - car.floor < 0.12 && style.ride !== 'hover';
    const slide = Math.abs(car.slip) > 5 || (drift && Math.abs(car.vf) > 8);
    dustClock -= dt;
    if (grounded && dustClock <= 0 && (slide || (boost && car.vf > 20) || Math.abs(car.acc) > 32)){
      dustClock = 0.035;
      for (const s of [-1,1]) emitDust(car.x - fx*1.6 + rx*s*1.2, car.z - fz*1.6 + rz*s*1.2, boost);
    }
    if (grounded && (slide || car.acc < -42)){
      for (const s of [-1,1]) layTread(s === 1 ? 1 : 0, car.x - fx*1.5 + rx*s*1.3, car.y, car.z - fz*1.5 + rz*s*1.3, car.a);
    } else { skidLast[0] = skidLast[1] = null; }
    /* walls and solid things */
    const d = sdBoard(car.x, car.z);
    if (d > -CAR_R){
      const [nx, nz] = gradBoard(car.x, car.z), pen = d + CAR_R; car.x -= nx * pen; car.z -= nz * pen;
      const vn = car.vx * nx + car.vz * nz; if (vn > 0){ car.vx -= nx * vn * 1.4; car.vz -= nz * vn * 1.4; bump(vn); }
    }
    for (let pass = 0; pass < 2; pass++) for (const s of solids){
      if (car.y >= s.h - STEP) continue;   /* above it, or low enough to drive onto */
      const dx = car.x - s.x, dz = car.z - s.z, dd = Math.hypot(dx, dz), m = s.r + CAR_R;
      if (dd < m && dd > 1e-4){
        const nx = dx / dd, nz = dz / dd; car.x = s.x + nx * m; car.z = s.z + nz * m;
        const vn = car.vx * nx + car.vz * nz; if (vn < 0){ car.vx -= nx * vn * 1.35; car.vz -= nz * vn * 1.35; bump(-vn); }
      }
    }
    car.vf = car.vx * fx + car.vz * fz;
    const fl = floorAt(car.x, car.z, car.y + 0.05);
    if (fl < car.floor - 1 && car.vz < -7 && car.vy === 0 && car.y >= car.floor - STEP &&
        ramps.some(r => Math.abs(car.x-r.x) < r.width/2 && Math.abs(car.z-r.z+r.depth/2) < 0.6)){
      car.vy = Math.min(25, -car.vz * 0.57);
      if (window.SFX) SFX.jump();
    }
    car.floor = fl;
    if (car.y < fl){ car.y += (fl - car.y) * Math.min(1, dt * 18); car.vy = Math.max(car.vy, 0); if (fl - car.y < 0.02) car.y = fl; }
    else if (car.y > fl + 0.001 || car.vy > 0){
      car.vy -= 60 * dt; car.y += car.vy * dt;
      if (car.y <= fl){
        car.y = fl;
        if (car.vy < -6){
          shake = Math.min(0.45, -car.vy * 0.012);
          if (car.vy < -12) for (let i = 0; i < 16; i++) emitDust(car.x + (Math.random() - 0.5) * 4, car.z + (Math.random() - 0.5) * 4, car.vy < -24);
          sus.v -= Math.min(-car.vy, 45) * 0.11; buzz(-car.vy > 24 ? 40 : 18);
          if (window.SFX) SFX.land(-car.vy);
          car.vy *= -0.14;
        } else car.vy = 0;
        if (fl >= 10 && !state.summit){ state.summit = 1; toast('On top of v10. The whole Flutter era, one climb.', 3200, false, 'win'); if (window.SFX) SFX.unlock(); }
      }
    }
  }

  function impactPan(dx, dz){
    const yaw = overview ? 0 : camYaw;
    return (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (Math.hypot(dx, dz) || 1);
  }
  function stepCrates(dt){
    for (const c of crates){
      /* the rover pushes them */
      if (car.y < c.y + 2 - STEP && car.y + 2.2 > c.y){
        const dx = c.x - car.x, dz = c.z - car.z, d = Math.hypot(dx, dz), m = CAR_R + 1.05;
        if (d < m && d > 1e-4){
          const nx = dx / d, nz = dz / d, pen = m - d;
          c.x += nx * pen * 0.85; c.z += nz * pen * 0.85; car.x -= nx * pen * 0.15; car.z -= nz * pen * 0.15;
          const rel = (car.vx - c.vx) * nx + (car.vz - c.vz) * nz;
          if (rel > 0){
            c.vx += nx * rel * 1.25; c.vz += nz * rel * 1.25; car.vx -= nx * rel * 0.12; car.vz -= nz * rel * 0.12;
            c.spin += (Math.random() - 0.5) * rel * 0.6;
            if (rel > 3 && window.SFX) SFX.hit(rel, impactPan(dx, dz));
            if (rel > 7 && c.vy <= 0.5){ c.vy = Math.min(13, rel * 0.42); c.tumble = (Math.random() < 0.5 ? -1 : 1) * rel * 0.35; }
          }
        }
      }
      c.x += c.vx * dt; c.z += c.vz * dt;
      let floor = 0;
      for (const o of crates) if (o !== c && Math.abs(o.x - c.x) < 1.6 && Math.abs(o.z - c.z) < 1.6 && o.y + 2 <= c.y + 0.35) floor = Math.max(floor, o.y + 2);
      c.vy -= 32 * dt; c.y += c.vy * dt;
      if (c.y <= floor){ c.y = floor; if (c.vy < -7){ c.vy *= -0.3; c.tumble *= 0.5; } else c.vy = 0; }
      const grounded = c.y <= floor + 0.01;
      const fr = grounded ? 2.8 : 0.25; c.vx *= Math.exp(-fr * dt); c.vz *= Math.exp(-fr * dt);
      c.ry += c.spin * dt; c.spin *= Math.exp(-2.5 * dt);
      if (!grounded){ c.rx += c.tumble * dt; }
      else { const tr = Math.round(c.rx / (Math.PI / 2)) * Math.PI / 2; c.rx += (tr - c.rx) * Math.min(1, dt * 10); c.tumble = 0; }
      const bd = sdBoard(c.x, c.z);
      if (bd > -1){ const [nx, nz] = gradBoard(c.x, c.z); c.x -= nx * (bd + 1); c.z -= nz * (bd + 1); const vn = c.vx * nx + c.vz * nz; if (vn > 0){ c.vx -= nx * vn * 1.5; c.vz -= nz * vn * 1.5; } }
      if (c.y < 3) for (const s of solids){
        const dx = c.x - s.x, dz = c.z - s.z, dd = Math.hypot(dx, dz), m = s.r + 1;
        if (dd < m && dd > 1e-4){ const nx = dx / dd, nz = dz / dd; c.x = s.x + nx * m; c.z = s.z + nz * m; const vn = c.vx * nx + c.vz * nz; if (vn < 0){ c.vx -= nx * vn * 1.5; c.vz -= nz * vn * 1.5; } }
      }
    }
    for (let i = 0; i < crates.length; i++) for (let j = i + 1; j < crates.length; j++){
      const a = crates[i], b = crates[j]; if (Math.abs(a.y - b.y) > 1.8) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < 2 && d > 1e-4){
        const nx = dx / d, nz = dz / d, pen = (2 - d) / 2; a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel > 0){ const j2 = rel * 0.9; a.vx -= nx * j2 * 0.5; a.vz -= nz * j2 * 0.5; b.vx += nx * j2 * 0.5; b.vz += nz * j2 * 0.5; }
      }
    }
    for (const c of crates){
      c.mesh.position.set(c.x, c.y + 1, c.z); c.mesh.rotation.set(c.rx, c.ry, 0);
      c.sh.position.set(c.x, 0.04, c.z); const k = Math.max(0.25, 1 - c.y / 10); c.sh.scale.set(3 * k, 1, 3 * k);
    }
  }

  const mission = createMissions({
    state, records, car, found, places: PLACES, toast,
    aim(x,z,label,id){ if (id) goTo(id); else setTarget(x,z); },
    stop(){ target = null; marker.visible = false; }
  });
  const beacon = ring(3.2, 0xffcb41, 1);
  scene.add(beacon);
  const arrow = $('heading');
  function guide(dt){
    mission.tick(dt);
    const point = mission.target;
    beacon.visible = !!point;
    arrow.hidden = !point;
    if (!point) return;
    const [x,z] = point;
    beacon.position.set(x, 0.13, z);
    const turn = Math.atan2(x-car.x, car.z-z) + (overview ? 0 : camYaw);
    arrow.style.transform = 'rotate(' + turn + 'rad)';
  }
  function saveFound(){ try { localStorage.setItem('rg-found', JSON.stringify([...found])); } catch (e) {} }
  function discover(id){
    if (found.has(id)) return; found.add(id); saveFound();
    if (found.size === 4 || found.size === PLACES.length) unlock();
    else { toast(`${PL[id].name}`, 2000, false, 'found'); if (window.SFX) SFX.found(); }
  }
  let prevX = car.x, prevZ = car.z;
  function stepWorld(dt){
    /* where am I, and how is the signal */
    let best = null, bd = 1e9;
    for (const p of PLACES){ const d = Math.hypot(car.x - p.x, car.z - p.z); if (d < p.r && d < bd){ bd = d; best = p.id; } }
    if (best !== state.place){ state.place = best; if (best) discover(best); if (best !== 'ways') state.door = null; }
    const inDead = Math.hypot(car.x - DEAD.x, car.z - DEAD.z) < DEAD.r;
    const dt2 = Math.hypot(car.x, car.z + 100);
    state.bars = inDead ? 0 : dt2 < 34 ? 4 : dt2 < 80 ? 3 : 2;
    if (inDead && !state.warned && state.sent < 3){ discover('fa'); state.warned = true; toast('No signal. Inspections will stay on this device.', 3200, false, 'nosig'); }
    if (!inDead) state.warned = false;
    /* the fence */
    const inFence = Math.hypot(car.x + 32, car.z + 24) < 14;
    if (inFence !== state.fence){
      state.fence = inFence;
      fenceRing.material.color.setHex(inFence ? GREEN : 0x2F6BFF); fenceSoft.material.color.setHex(inFence ? GREEN : 0x2F6BFF);
      if (inFence){ const t = new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}); toast(`Inside the fence. Clocked in at ${t}.`, 2400, false, 'clock'); if (window.SFX) SFX.fence(); }
    }
    /* gates: the scanner, the portal, the doors */
    for (const g of gates){
      if ((prevZ - g.z) * (car.z - g.z) < 0 && Math.abs(car.x - g.x) < g.half){
        if (g.id === 'hr'){ scanFlash = 1; toast('Face matched. It never left the phone.', 2400, false, 'face'); if (window.SFX) SFX.scan(); setTimeout(() => window.SFX && SFX.faceOk(), 1100); }
        if (g.id === 'nr'){ toast('Neon Runner is a click away. Press Play.', 2200, false, 'game'); if (window.SFX) SFX.portal(); }
        if (g.id === 'ways'){ discover('ways'); if (window.SFX) SFX.portal(); }
      }
    }
    /* the door card follows whichever door you are standing at */
    state.door = null;
    if (state.place === 'ways') for (const g of gates) if (g.id === 'ways' && Math.abs(car.x - g.x) < 3.4 && Math.abs(car.z - g.z) < 6){ state.door = g.door; }
    if (state.place === 'mail') flagUp = 1;
    prevX = car.x; prevZ = car.z;
    /* the inspections */
    for (const r of records){
      if (r.got) continue;
      if (Math.hypot(car.x - r.x, car.z - r.z) < 3){
        r.got = true; state.queue++; mission.save(); if (window.SFX) SFX.pickup();
        toast(`Inspection queued · ${state.queue + state.sent} of 3 · waiting for signal`, 2400, false, 'queue');
      }
    }
    /* the queue sends itself the moment there is signal */
    if (state.queue && state.bars > 0 && state.syncing <= 0){
      state.syncing = 1.6; state.syncN = state.queue; if (window.SFX) SFX.sync();
      for (let i = 0; i < Math.min(sparks.items.length, state.queue * 12); i++){
        const p = sparks.items[i]; Object.assign(p, {life: 1 + i * 0.02, sx: car.x, sy: 2.6, sz: car.z, to: TOWER_TOP, x: car.x, y: 2.6, z: car.z, hot: i % 3 === 0});
      }
    }
    if (state.syncing > 0 && !state.bars) state.syncing = 0;
    if (state.syncing > 0){
      state.syncing -= dt;
      if (state.syncing <= 0){
        state.sent += state.queue; state.queue = 0; state.synced = 1; mission.save();
        if (RG.setSignal) RG.setSignal(true);
        toast(state.sent >= 3 ? 'All 3 arrived. That is FireArrest: inspections that survive the basement.' : 'Signal back. The queue sent itself. Nothing lost.', 3400, false, 'sync');
      }
    }
    guide(dt);
    nearbySight = sights.find(p=>Math.hypot(car.x-p.x,car.z-p.z)<6) || null;
    if (nearbySight && !visitedSights.has(nearbySight.id)){
      visitedSights.add(nearbySight.id);
      try { localStorage.setItem('rg-sights',JSON.stringify([...visitedSights])); } catch {}
    }
    if (!garageOpen) showCard(nearbySight && !target ? nearbySight.id : state.place, state.door);
  }

  /* ---------- camera ---------- */
  let orbitDistance = 12, reverseBlend = 0, portrait = false, overview = false, cameraCut = true, camYaw = car.a;
  const camBtn = $('wdCamera');
  function refreshCamera(){
    camBtn.setAttribute('aria-pressed', String(overview));
    camBtn.setAttribute('aria-label', overview ? 'Camera · switch to chase' : 'Camera · switch to overhead');
  }
  camBtn.addEventListener('click', () => { vista = null; overview = !overview; cameraCut = reduced; refreshCamera(); });
  refreshCamera();
  const camLook = new THREE.Vector3(), off = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();
  function stepCamera(dt){
    const speed = reduced ? 0 : clamp(Math.abs(car.vf)/40, 0, 1.2);
    const ease = rate => cameraCut ? 1 : 1 - Math.exp(-rate * dt);
    let fov = portrait ? 58 : 52;
    if (garageOpen){
      const ang = reduced ? car.a + 0.6 : T * 0.35;
      want.set(Math.sin(ang)*orbitDistance, 1.8 + orbitDistance*.29, Math.cos(ang)*orbitDistance);
      look.set(car.x, car.y + 1.8, car.z);
      fov = 44;
    } else if (overview){
      want.set(0, portrait ? 50 : 35, 23);
      look.set(car.x + car.vx * 0.16, car.y * 0.75, car.z + car.vz * 0.16);
    } else {
      camYaw += wrap((vista ? vista.yaw : car.a) - camYaw) * ease(vista ? 3.8 : keys.drift ? 4.5 : 7);
      const x = Math.sin(camYaw), z = Math.cos(camYaw);
      const distance = vista ? (portrait ? (vista.id==='amer'?35:25) : 17) : (portrait ? 17.5 : 14.6) + speed*4;
      want.set(x*distance, (portrait ? 8.2 : 6.9) + speed*1.9, z*distance);
      // Keep the rear chase view through a gear change. Blend only as
      // reverse speed builds, with a dead band while the car settles.
      reverseBlend += (clamp((-car.vf-.6)/9,0,1) - reverseBlend) * ease(4);
      const lead = 7.6 - 3.4 * reverseBlend;
      look.set(car.x - x*lead + car.vx*0.08, 1.65 + car.y*0.7, car.z - z*lead + car.vz*0.08);
      if (vista){
        // Fit the width of the buildings on tall phones without moving the
        // camera farther back through the next row of buildings.
        fov = portrait ? clamp(2*Math.atan(.35/camera.aspect)*180/Math.PI,70,86) : 56;
        if (vista.id==='jal') want.y += 2.8;
        look.set(car.x-x*16,car.y+vista.aim,car.z-z*16);
      }
      if (!reduced) fov += speed * 2 + (keys.boost ? speed*3 : 0);
    }
    // Tip the view up a little while there is something in the sky to watch.
    if (weather.lift && !vista && !garageOpen && !overview) look.y += weather.lift*(portrait ? 3.4 : 2.7);
    off.lerp(want, ease(garageOpen ? 5 : 10));
    camLook.lerp(look, ease(garageOpen ? 6 : 14));
    camera.position.set(car.x + off.x, car.y*.84 + off.y, car.z + off.z);
    if (!reduced && shake > 0.01) camera.position.y += Math.sin(T*55)*shake*0.15;
    shake *= Math.exp(-dt * 8);
    camera.lookAt(camLook);
    clearSight(camera,car);
    if (Math.abs(camera.fov - fov) > 0.05){ camera.fov += (fov - camera.fov) * ease(6); camera.updateProjectionMatrix(); }
    cameraCut = false;
  }


  function placeCar(dt){
    carRoot.position.set(car.x, car.y, car.z); carRoot.rotation.y = car.a;
    body.rotation.z += (-car.turn * clamp(car.vf / 30, -1, 1) * 0.09 - body.rotation.z) * Math.min(1, dt * 8);
    const air = car.y > 0.05 ? clamp(car.vy * 0.012, -0.22, 0.22) : 0;
    body.rotation.x += (clamp(car.acc * 0.0022, -0.07, 0.07) + air - body.rotation.x) * Math.min(1, dt * 6);
    car.spin += car.vf * dt / wheelR;
    for (let time=dt; time>0; time-=1/120){
      const h = Math.min(time, 1/120);
      sus.v += (-160 * sus.y - 11 * sus.v) * h;
      sus.y = clamp(sus.y + sus.v * h, -0.45, 0.3);
    }
    body.position.y = sus.y + (hoverGlow ? Math.sin(T * 3) * 0.14 : 0);
    { const q = clamp(sus.y * 0.5, -0.14, 0.1); body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); body.rotation.x += sus.v * 0.0035; }
    if (hoverGlow) hoverGlow.material.opacity = 0.34 + 0.12 * Math.sin(T * 6);
    if (!reduced) for (const f of fans) f.rotation.y += dt * (14 + Math.abs(car.vf) * .7);
    wheels.forEach(w => { w.w.rotation.x = -car.spin; if (w.front) w.pivot.rotation.y = car.turn * 0.45; });
    const above = car.y - (car.floor || 0);
    carShadow.position.y = 0.04 - above;
    carShadow.scale.set(5,1,7);
    carShadow.material.opacity = clamp(1 - above / 10, 0.22, 1);
    const braking = (keys.down && car.vf > 0) || car.acc < -35;
    const reversing = car.vf < -.65;
    tailM.color.setHex(reversing ? 0xfff6e6 : braking ? 0xff6449 : 0xdb2016);
    for(const glow of tailLights){
      glow.material.color.copy(tailM.color);
      glow.material.opacity = reversing ? .48 : braking ? .9 : .14;
    }
  }

  /* ---------- trails ---------- */
  const hexRGB = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  let tc = hexRGB((TCOLS[style.tcol] || TCOLS[0])[1]);
  let emitAcc = 0;
  function stepTrail(dt){
    const sp = Math.hypot(car.vx, car.vz), fx = -Math.sin(car.a), fz = -Math.cos(car.a), rx0 = Math.cos(car.a), rz0 = -Math.sin(car.a);
    const back = style.ride === 'truck' ? 2.6 : 2.3, rx = car.x - fx * back, rz = car.z - fz * back, baseY = car.y + (style.ride === 'hover' ? 0.9 : 0);
    /* in the garage the rover is parked, so the trail plays as if it were driving */
    const show = garageOpen ? 0.55 : clamp((sp - 2) / 8, 0, 1);
    const white = [1, 1, 1];
    emitAcc += dt * 60 * show;
    while (emitAcc >= 1){
      emitAcc -= 1;
      if (style.trail === 'code'){
        const side = (Math.random() - 0.5) * 2.2;
        emitTrail({x: rx + rx0 * side, y: baseY + 0.5 + Math.random() * 0.8, z: rz + rz0 * side, vx: -fx * 1.5 + (Math.random() - 0.5) * 0.6, vy: 1.4 + Math.random() * 1.6, vz: -fz * 1.5 + (Math.random() - 0.5) * 0.6,
          c: Math.random() < 0.15 ? white : tc, g: Math.floor(Math.random() * 63), s: (garageOpen ? 1.0 : 1.5) + Math.random() * 0.9, fade: 0.65, flick: 6});
      } else if (style.trail === 'sparks'){
        for (const w of [-1, 1]){
          emitTrail({x: rx + rx0 * w * 1.2, y: baseY + 0.4, z: rz + rz0 * w * 1.2, vx: -fx * (4 + sp * 0.2) + (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 7, vz: -fz * (4 + sp * 0.2) + (Math.random() - 0.5) * 6,
            c: Math.random() < 0.4 ? white : tc, g: 63, s: (garageOpen ? 0.28 : 0.4) + Math.random() * 0.4, fade: 1.3, grav: 24, grow: 1});
        }
      }
    }
    stepTrailPts(dt);
    if (style.trail !== 'ribbon') return;
    const now = T, LIFE = 2.4;
    if (garageOpen){
      /* a ring of light circling the parked rover */
      ribPts.length = 0;
      for (let i = 0; i < RN; i++){ const an = T * 2.2 - i * 0.075; ribPts.push([car.x + Math.cos(an) * 4.6, car.y, car.z + Math.sin(an) * 4.6, now - i * (LIFE / RN)]); }
    } else {
      const last = ribPts[0];
      if (sp > 1.5 && (!last || Math.hypot(last[0] - rx, last[2] - rz) > 0.55)){ ribPts.unshift([rx, car.y, rz, now]); if (ribPts.length > RN) ribPts.pop(); }
      while (ribPts.length && now - ribPts[ribPts.length - 1][3] > LIFE) ribPts.pop();
    }
    /* a wall of light left behind, like a light cycle */
    for (let i = 0; i < RN; i++){
      const pt = ribPts[Math.min(i, ribPts.length - 1)] || [rx, car.y, rz, now - LIFE], k = i * 2;
      ribPos[k * 3] = pt[0]; ribPos[k * 3 + 1] = pt[1] + 0.1; ribPos[k * 3 + 2] = pt[2];
      ribPos[k * 3 + 3] = pt[0]; ribPos[k * 3 + 4] = pt[1] + 2.1; ribPos[k * 3 + 5] = pt[2];
      const age = clamp((now - pt[3]) / LIFE, 0, 1), a = i < ribPts.length ? Math.pow(1 - age, 1.3) : 0;
      ribA[k] = a; ribA[k + 1] = a * 0.2;
    }
    ribG.attributes.position.needsUpdate = true; ribG.attributes.aA.needsUpdate = true;
  }

  /* ---------- garage ---------- */
  let garageOpen = false, unlocked = found.size >= PLACES.length;
  try { if (localStorage.getItem('rg-garage') === '1') unlocked = true; } catch (e) {}
  const gUI = $('wdGarage'), gBtn = $('wdGarageBtn');
  const musicButton = $('wdMusic');
  function showMusic(){
    const playing = SFX.music && !SFX.muted;
    musicButton.setAttribute('aria-pressed', String(playing));
    musicButton.querySelector('span').textContent = playing ? 'On' : 'Off';
  }
  if (window.SFX){
    SFX.onChange(showMusic);
    musicButton.onclick = () => {
      if (!SFX.music || !SFX.muted) SFX.toggleMusic();
      if (SFX.muted) SFX.setMuted(false);
      showMusic();
    };
  } else musicButton.hidden = true;
  function saveStyle(){ try { localStorage.setItem('rg-style', JSON.stringify(style)); } catch (e) {} }
  function applyStyle(){
    buildRide();
    const h = (TCOLS[style.tcol] || TCOLS[0])[1]; tc = hexRGB(h); ribU.uC.value.setRGB(tc[0], tc[1], tc[2]);
    ribbon.visible = style.trail === 'ribbon'; ribPts.length = 0;
    tItems.forEach(p => { p.life = 0; });
  }
  function garageBtn(){
    gBtn.classList.remove('locked');
    $('wdGarageTx').textContent = 'Garage';
  }
  function unlock(){
    if (found.size === 4){
      toast('Four places found. Try the Hauler in the garage.', 3100, false, 'win');
      if (window.SFX) SFX.unlock();
      return;
    }
    unlocked = true; try { localStorage.setItem('rg-garage', '1'); } catch {}
    garageBtn(); gBtn.classList.add('new');
    toast('All 12 found. Hover is ready in the garage.', 4200, false, 'win'); if (window.SFX) SFX.unlock();
    for (let i = 0; i < sparks.items.length; i++){ const p = sparks.items[i], a = i / sparks.items.length * Math.PI * 2; Object.assign(p, {life: 1.2, to: null, x: car.x, y: car.y + 2, z: car.z, vx: Math.cos(a) * 9, vy: 6 + Math.random() * 6, vz: Math.sin(a) * 9, hot: i % 2 === 0}); }
  }
  function optRow(el, list, key, kind){
    el.textContent = '';
    list.forEach((o, i) => {
      const val = kind === 'ride' || kind === 'trail' ? o[0] : i;
      const b = document.createElement('button'); b.type = 'button';
      b.className = kind === 'paint' || kind === 'tcol' ? 'wd-sw' : 'wd-opt';
      b.setAttribute('aria-pressed', String(style[key] === val));
      if (kind === 'paint' || kind === 'tcol'){ b.style.setProperty('--c', '#' + o[1].toString(16).padStart(6, '0')); b.setAttribute('aria-label', o[0]); b.title = o[0]; }
      else { b.innerHTML = '<b></b>' + (o[2] ? '<small></small>' : ''); b.querySelector('b').textContent = o[1]; if (o[2]) b.querySelector('small').textContent = o[2]; }
      if (kind === 'ride' && !unlocked && (val === 'hover' || (val === 'truck' && found.size < 4))){
        b.disabled = true;
        b.querySelector('small').textContent = 'Find ' + (val === 'hover' ? 12 : 4) + ' places';
      }
      b.addEventListener('click', () => {
        style[key] = val; saveStyle(); applyStyle(); renderGarage(); el.children[i].focus({preventScroll:true});
      });
      el.appendChild(b);
    });
  }
  function renderGarage(){
    optRow($('gRide'), RIDES, 'ride', 'ride'); optRow($('gPaint'), PAINTS, 'paint', 'paint');
    optRow($('gTrail'), TRAILS, 'trail', 'trail'); optRow($('gTcol'), TCOLS, 'tcol', 'tcol');
  }
  function viewOffset(){
    if (!garageOpen){ camera.clearViewOffset(); return; }
    orbitDistance = garageView(camera,cv,gUI.querySelector('.wd-gar-in'));
    cameraCut = true;
  }
  function openGarage(){
    mission.cancelGuide();
    cameraCut = reduced;
    garageOpen = true; gUI.hidden = false; gBtn.classList.remove('new');
    Object.assign(car, {vx:0, vz:0, vf:0, slip:0, turn:0, acc:0});
    for (const key in keys) keys[key] = false;
    card.hidden = true; cardKey = ''; target = null; marker.visible = false; closeMap();
    renderGarage(); viewOffset();
    gUI.querySelector('.wd-gar-in').scrollTop = 0;
    const f = gUI.querySelector('#wdQuality [aria-pressed="true"]'); if (f) f.focus({preventScroll: true});
  }
  function closeGarage(){
    if (!garageOpen) return;
    garageOpen = false; gUI.hidden = true; viewOffset(); cameraCut = true;
    gBtn.focus({preventScroll:true});
  }
  gBtn.addEventListener('click', e => { e.currentTarget.blur(); openGarage(); });
  gUI.addEventListener('click', e => { if (e.target === gUI || e.target.closest('[data-gclose]')) closeGarage(); });
  garageBtn(); applyStyle();

  await stage(.92, 'Starting the engine');

  /* ---------- the loop ---------- */
  const finish = createFinish(renderer,lite);
  const controls = graphicsControls(() => size());
  let frames = 0, running = false, raf = 0, last = 0, T = 0, miniT = 0, accumulator = 0;
  let profile, width, height, density, nextDraw = 0, fps, sampleStart = 0, sampleFrames = 0;

  function buffer(preview = false){
    // Compile and upload geometry in small batches with the same shader variants
    // as the first frame. Avoid resolving a full Retina buffer for every batch.
    const ratio = preview ? Math.min(profile.dpr, 320 / Math.max(width,height)) : profile.dpr;
    renderer.setDrawingBufferSize(width,height,ratio);
    finish.resize(profile.effects);
    fps = undefined;
    sampleStart = 0;
    controls.update(cv,finish.active,fps);
  }
  function size(preview = false){
    const W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
    const moved = width !== W || height !== H;
    if (moved || density !== devicePixelRatio || profile.mode !== controls.mode){
      width = W; height = H; density = devicePixelRatio;
      profile = graphicsProfile(controls.mode,lite,W,H,density || 1);
    }
    buffer(preview);
    if (!moved && running && !garageOpen) return;
    camera.aspect = W / H; portrait = W / H < 0.85; camera.updateProjectionMatrix(); cameraCut = true;
    viewOffset();
  }
  function resetClock(){
    last = nextDraw = sampleStart = 0;
    profile?.reset();
  }
  addEventListener('resize', () => { if (running) size(); });
  document.addEventListener('visibilitychange', resetClock);
  function frame(now){
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    // Schedule from elapsed time so a display switching from 120 to 60 Hz
    // doesn't leave us drawing every other frame at 30 fps.
    if (now + 1 < nextDraw) return;
    nextDraw = Math.max(now - 1000/60, nextDraw) + 1000/60;
    if (mapOpen || mission.open || RG.sheetOpen?.()){
      if (window.SFX) SFX.engine(0, 0, false, style.ride);
      if (last) resetClock();
      return; // Hold the last frame while a panel covers the road.
    }
    const raw = last ? (now - last) / 1000 : 0;
    last = now;
    const dt = Math.min(raw, 0.1);
    if (!garageOpen && profile.sample(raw)) buffer();
    if (!sampleStart){ sampleStart = now; sampleFrames = frames; }
    if (now - sampleStart >= 1000){
      fps = Math.round(1000 * (frames - sampleFrames) / (now - sampleStart));
      controls.update(cv,finish.active,fps);
      sampleStart = now; sampleFrames = frames;
    }
    T += dt;
    if (!garageOpen){
      accumulator += dt;
      const h = 1/120;
      while (accumulator >= h){ stepCar(h); stepCrates(h); accumulator -= h; }
      stepWorld(dt);
      saveClock += dt;
      if (saveClock > 0.7){ savePosition(); saveClock = 0; }
    }
    tickers.forEach(f => f(dt, T));
    stepPool(dust, dt, 1.4); stepPool(sparks, dt, 0.8); stepTrail(dt);
    if (marker.visible){ const s = 1 + 0.25 * Math.sin(T * 6); marker.scale.set(s, 1, s); }
    placeCar(dt); stepCamera(dt); hud();
    if (window.SFX) SFX.engine(garageOpen ? 0 : car.vf, garageOpen ? 0 : Math.abs(car.slip), !!keys.boost, style.ride);
    miniT += dt; if (mx && miniT > 0.12){ miniT = 0; drawMap(mx, mini.width, mini.height, false); }
    skidU.uTime.value = T;
    updateTrees(T,lite || profile.tier>1);
    weather.scale(cv.height,camera.fov); weather.update(dt,garageOpen);
    surface.update(dt,T,car,finish.active);
    finish.draw(scene,camera);
    frames++;
  }

  // Compile every shader in the background, then draw the city a few objects
  // at a time. Doing it all in the first frame froze the page long enough for
  // the browser to offer to close it.
  async function warmUp(){
    const rest = () => new Promise(r => setTimeout(r));
    renderer.debug.checkShaderErrors = /[?&]debug\b/.test(location.search);
    size(true); placeCar(0); stepCamera(0);
    await stage(.93, 'Mixing the paints');
    finish.bind();
    await Promise.race([renderer.compileAsync(scene,camera), new Promise(r => setTimeout(r,25000))]);
    await finish.warm();
    await stage(.95, 'Painting the walls');
    const parts = [], groups = [];
    scene.traverse(o => {
      if (o.isLight || o === scene) return;
      if (o.isMesh || o.isPoints || o.isLine || o.isSprite) parts.push([o,o.visible,o.frustumCulled]);
      else groups.push([o,o.visible]);
    });
    const nested = new Set(parts.map(p => p[0]).filter(o => o.children.length));
    groups.forEach(([o]) => { o.visible = true; });
    // A mesh with children has to stay visible for them to draw.
    parts.forEach(([o]) => { o.visible = nested.has(o); o.frustumCulled = false; });
    renderer.shadowMap.needsUpdate = false;
    for (let i = 0, count = 1; i < parts.length;){
      const slice = parts.slice(i,i+count), from = performance.now();
      slice.forEach(([o]) => { o.visible = true; });
      finish.bind(); renderer.render(scene,camera);
      slice.forEach(([o]) => { o.visible = nested.has(o); });
      i += count;
      const took = performance.now()-from;
      count = Math.max(1,Math.min(60, took < 12 ? count*2 : took > 40 ? count>>1 : count));
      RG.stage?.(.95+.045*i/parts.length);
      await rest();
    }
    // Tree shadows use their own shaders, so give them a slice each as well.
    for (const [o] of parts) if (o.castShadow){
      o.visible = true; renderer.shadowMap.needsUpdate = true;
      finish.bind(); renderer.render(scene,camera);
      o.visible = nested.has(o); await rest();
    }
    parts.forEach(([o,visible,culled]) => { o.visible = visible; o.frustumCulled = culled; });
    groups.forEach(([o,visible]) => { o.visible = visible; });
    renderer.setRenderTarget(null);
  }
  await warmUp();

  const api = {
    start(){
      if (running) return;
      running = true; wd.hidden = false; size();
      let dark = false; try { dark = localStorage.getItem('rg-night') === '1'; } catch {}
      setNight(dark, true); setSky(true); checkSky();
      clearInterval(skyTimer); skyTimer = setInterval(checkSky,31*60000);
      if (window.SFX) SFX.engineOn();
      last = nextDraw = sampleStart = 0; raf = requestAnimationFrame(frame);
      requestAnimationFrame(() => wd.classList.add('ready'));
    },
    pause(){
      mission.cancelGuide(); mission.save();
      $('finish').close();
      savePosition();
      if (window.SFX) SFX.engineOff();
      clearInterval(skyTimer);
      closeGarage(); running = false; cancelAnimationFrame(raf); raf = 0;
      for (const k in keys) keys[k] = false;
      joyEnd({pointerId:joyId}); target = null; marker.visible = false;
      closeMap(); card.hidden = true; cardKey = '';
    },
    goTo, driveTo: setTarget,
    jump(x, z, a = 0){ relocate(x,z,a); },
    get pos(){ return {...car, target, drift:!!keys.drift, boost:!!keys.boost, ride:style.ride, overview}; },
    get debug(){ return {weather, renderer, scene, camera, frames, mirror:surface.mirror}; },
    get night(){ return surface.night; },
    get sky(){ return weather.name; },
    get quality(){ return {mode:profile.mode, tier:profile.tier, dpr:profile.dpr, steps:profile.steps, effects:finish.active, fps}; },
    get running(){ return running; }
  };
  return api;
}
