/* neon-runner · 09-loop.js
   render pipeline, adaptive resolution, warm-up, lifecycle, resize
   Loaded as a classic script in the order listed in index.html.
   Top-level const/let are shared across these files via the global
   lexical scope, so ORDER MATTERS — do not reorder the script tags. */
/* ---------- render ---------- */
/* Layer 1 holds rain, sparks, tracers and impact decals: they cost a lot of overdraw
   and contribute almost nothing to a blurred puddle, so the mirror camera skips them. */
rain.layers.set(1);
particles.layers.set(1);
tracers.forEach(t => t.m.layers.set(1));
decals.forEach(d => d.m.layers.set(1));
camera.layers.enable(1);

const mirror = new T.Matrix4().makeScale(1, -1, 1);
const reflCam = new T.PerspectiveCamera();
reflCam.matrixAutoUpdate = false;
reflCam.layers.set(0);

function render() {
  const pr = renderer.getPixelRatio();
  const w = innerWidth * pr, h = innerHeight * pr;

  // Skip the planar reflection pass when the street is entirely out of view.
  if (CFG.quality === 'high' && camera.rotation.x < T.MathUtils.degToRad(camera.fov * .5) + .03) {
    const wasRaining = rain.visible;
    ground.visible = false; rain.visible = false;
    reflCam.projectionMatrix.copy(camera.projectionMatrix);
    reflCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    camera.updateMatrixWorld();
    reflCam.matrixWorld.multiplyMatrices(mirror, camera.matrixWorld);
    renderer.setRenderTarget(rtRefl);
    renderer.clear(true, true, false);
    renderer.render(scene, reflCam);
    ground.visible = true; rain.visible = wasRaining;
  }

  // 2 — world
  renderer.setRenderTarget(rtScene);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);

  // 3 — weapon on top, own depth range
  renderer.clearDepth();
  vmCam.aspect = camera.aspect; vmCam.updateProjectionMatrix();
  renderer.render(vmScene, vmCam);

  // Skip the entire blur chain if the player has disabled bloom.
  if (matFinal.uniforms.bloom.value > 0) renderBloom(w,h);

  // 5 — grade
  matFinal.uniforms.tD.value = rtScene.texture;
  matFinal.uniforms.tB.value = rtA.texture;
  matFinal.uniforms.tW.value = rtC.texture;
  matFinal.uniforms.time.value = time;
  matFinal.uniforms.hurt.value = hurtFlash;
  matFinal.uniforms.speed.value = clamp(Math.hypot(P.vel.x, P.vel.z) / 46, 0, 1) * (P.dashT > 0 ? 1 : 0.25);
  matFinal.uniforms.res.value.set(w, h);
  blit(matFinal, null);
}

function renderBloom(w,h) {
  matBright.uniforms.tD.value = rtScene.texture;
  blit(matBright, rtA);
  const iters = CFG.quality === 'high' ? 2 : 1;
  matBlur.uniforms.res.value.set(w / 2, h / 2);
  for (let i = 0; i < iters; i++) {
    matBlur.uniforms.tD.value = rtA.texture; matBlur.uniforms.dir.value.set(1, 0); blit(matBlur, rtB);
    matBlur.uniforms.tD.value = rtB.texture; matBlur.uniforms.dir.value.set(0, 1); blit(matBlur, rtA);
  }
  matDown.uniforms.tD.value = rtA.texture; blit(matDown, rtC);
  matBlur.uniforms.res.value.set(w / 5, h / 5);
  for (let i = 0; i < iters; i++) {
    matBlur.uniforms.tD.value = rtC.texture; matBlur.uniforms.dir.value.set(1, 0); blit(matBlur, rtD);
    matBlur.uniforms.tD.value = rtD.texture; matBlur.uniforms.dir.value.set(0, 1); blit(matBlur, rtC);
  }
}

const clock = new T.Clock();
let frameMs = 16.7, scaleCool = 3, perfOn = false, perfCool = 0, perfFrames = 0, frameErrors = 0;
const perfEl = $('perf');

let nextMenuFrame = 0, scaleWindow = 0, slowFrames = 0, fastFrames = 0, samples = 0;
function resetPerformance() {
  frameMs = 16.7;
  scaleWindow = slowFrames = fastFrames = samples = 0;
  scaleCool = 2;
}
function adaptResolution(raw) {
  if (!OPT.adaptive || raw <= 0) return;
  if (scaleCool > 0) { scaleCool -= raw; return; }
  // Look for sustained pressure. On a 60 Hz display a 13 ms average
  // is unreachable, so the previous controller could never recover.
  scaleWindow += Math.min(raw,.1);
  samples++;
  if (raw > 1/30 + .002) slowFrames++;
  if (raw < 1/48) fastFrames++;
  if (scaleWindow < 2) return;
  const previous = renderScale;
  if (slowFrames / samples > .3) renderScale = Math.max(.6, renderScale - .1);
  else if (fastFrames / samples > .9) renderScale = Math.min(1, renderScale + .1);
  if (previous !== renderScale) {
    applyScale();
    scaleCool = previous > renderScale ? 3 : 6;
  }
  scaleWindow = slowFrames = fastFrames = samples = 0;
}

function loop(now = performance.now()) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  // A menu only needs a drifting backdrop. Free up the GPU between frames.
  if (state !== 'play' && now < nextMenuFrame) return;
  nextMenuFrame = now + 1000 / 24;
  const raw = clock.getDelta();
  let dt = Math.min(raw, 0.05);
  // the wheel slows time rather than pausing it — a free pause would be abusable in PvP
  if (typeof WHEEL !== 'undefined' && WHEEL.open) dt *= 0.35;
  renderer.info.reset();

  // Resolution follows the frame budget: drop pixels before dropping frames.
  frameMs = frameMs * 0.92 + Math.min(raw * 1000, 90) * 0.08;
  if (state === 'play') adaptResolution(raw);

  try {
    update(dt);
    render();
  } catch (err) {
    frameErrors++;
    if (frameErrors < 4) console.error('Frame error:', err);
    if (frameErrors === 4) console.error('Further frame errors suppressed.');
  }

  perfFrames++;
  if (perfOn) {
    perfCool -= dt;
    if (perfCool <= 0) {
      const r = renderer.info.render;
      perfEl.textContent = Math.round(1000 / frameMs) + ' fps · ' + r.calls + ' calls · '
        + (r.triangles / 1000).toFixed(0) + 'k tris · ' + renderer.domElement.width + '×' + renderer.domElement.height;
      perfCool = 0.3;
    }
  }
}

/* Warm every shader before the player can start: three compiles lazily, so the first
   drone, the first shot and the first bloom pass would each stall a frame otherwise. */
function warmUp() {
  const stash = [];
  const show = o => { stash.push([o, o.visible]); o.visible = true; };
  tracers.forEach(t => show(t.m));
  decals.forEach(d => show(d.m));
  show(padGroup);
  const far = new T.Vector3(9000, 2, 9000);
  const es = ['seeker', 'gunner', 'brute'].map(t => spawnEnemy(t, far));
  const pk = [];
  Object.keys(PU).forEach(k => { dropPickup(far, k); pk.push(pickups[pickups.length - 1]); });
  const sh = makeShot();
  sh.m.position.copy(far); sh.m.visible = true;
  for (const k in gunModels) gunModels[k].visible = true;

  renderer.compile(scene, camera);
  renderer.compile(vmScene, vmCam);
  render();          // builds the bright-pass, blur, downsample and grade programs
  render();

  /* Restore the weapon actually in hand, not a hardcoded pulse. The warm-up shows every
     viewmodel for two frames to force its shaders to compile; putting 'pulse' back
     afterwards meant that if this ran after a loadout was applied you carried a Pulse
     Rifle on screen whatever you were really holding, until your next weapon switch. */
  const held = (typeof P !== 'undefined' && P.weapon) || 'pulse';
  for (const k in gunModels) gunModels[k].visible = (k === held);
  es.forEach(despawnEnemy); enemies.length = 0;
  pk.forEach(despawnPickup); pickups.length = 0;
  despawnShot(sh);
  stash.forEach(s => { s[0].visible = s[1]; });
  window.__warmed = 1;
}

/* ---------- resize & adaptive resolution ---------- */
function applyScale() {
  basePR = Math.min(devicePixelRatio || 1, CFG.quality === 'high' ? (OPT.adaptive ? 1.6 : 2) : 1,
    Math.sqrt((OPT.adaptive ? 3600000 : 6000000) / (innerWidth * innerHeight)));
  const ratio = basePR * renderScale;
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);
  const readout = $('renderSize');
  if (readout) readout.textContent = renderer.domElement.width + ' × ' + renderer.domElement.height
    + (OPT.adaptive ? ' · Auto' : ' · Fixed');
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  makeTargets();
  groundMat.uniforms.tRefl.value = rtRefl.texture;
  particles.material.uniforms.scale.value = innerHeight * renderer.getPixelRatio();
}
addEventListener('resize', applyScale);
addEventListener('resize', () => positionContractHud());

/* ---------- lifecycle ---------- */
/* Optics bought in the Armoury (opt_*) are fitted at the start of every run and behave
   like looted ones — they persist across weapon swaps, unlike a gun's integral optic. */
function applyOwnedOptics() {
  ['reflex', 'tac', 'long'].forEach(k => {
    if (owned('opt_' + k)) { P.optics[k] = 1; P.lootOptics[k] = 1; }
  });
}

function resetGame() {
  enemies.slice().forEach(despawnEnemy); enemies.length = 0;
  shots.slice().forEach(despawnShot); shots.length = 0;
  pickups.slice().forEach(despawnPickup); pickups.length = 0;
  releaseControls();
  resetPerformance();
  pendingBoss = null;
  pickupOffer = null;
  $('takePrompt').style.display = 'none';
  Object.assign(P, {burstLeft:0, fireCool:0, meleeT:0, iFrames:0, respawning:false,
    jumpBuf:0, jumpHeld:false, coyote:0, bob:0, noDmg:0, bandoT:0, magMul:1});
  P.hp = 100; P.shield = 0; P.reloading = 0; P.reloadPhase = 0; P.ads = false; document.body.classList.remove('ads');
  P.optics = { iron: 1 }; P.lootOptics = {}; P.scope = 'iron'; P.scopeSway = 0; P.aim = 0;
  applyOwnedOptics();   // Armoury-issued optics are fitted from the drop
  P.nades = grenadeMax() + (owned('kit_cache') ? 1 : 0); P.nadeCool = 0;
  if (owned('kit_harness')) P.shield = Math.max(P.shield, 40);   // Assault Harness
  document.body.classList.remove('tube');
  handsRig.position.set(0, 0, 0); handsRig.rotation.set(0, 0, 0);
  P.dashCool = 0; P.dashT = 0;
  P.buffs.overdrive = 0; P.buffs.focus = 0;
  P.ammoIn = {};
  P.mods = {};
  P.slots = loadout.slice(0, slotCount());
  if (!P.slots.some(Boolean)) P.slots[0] = 'pulse';
  P.slotIdx = P.slots.findIndex(Boolean);
  P.weapon = P.slots[P.slotIdx];
  applyIntegralOptic(null, P.weapon);
  P.owned = {};
  P.slots.forEach(k => { if (k) P.owned[k] = true; });
  P.vy = 0; P.grounded = true;
  if (BOSS.active) { BOSS.active.m.g.visible = false; BOSS.active.m.blob.visible = false; BOSS.active = null; }
  $('bossBar').style.display = 'none';
  EVENT.kind = null; EVENT.t = 0;
  evReset(); hideEventBanner();
  contractDirty = true; contractCool = 0;
  idleAmmo = idleHp = 0;
  hud.cross.classList.remove('kick');
  for (const t of tracers) { t.t = 0; t.m.visible = false; }
  for (const d of decals) { d.t = 0; d.m.visible = false; }
  document.body.classList.remove('blackout');
  renderMods();
  applyPerk();
  applyCharacter();
  P.hp = P.maxHp;
  P.slots.forEach(k => { if (k) P.ammoIn[k] = magSize(k); });
  P.mag = P.ammo = P.ammoIn[P.weapon];
  buildSlotHUD();
  poseHands();
  if (sentry) { sentry.life = 0; sentry.g.visible = false; }
  document.body.classList.remove('ability');
  const sp = MAPS[currentMap].spawn;
  camera.position.set(sp[0], 0, sp[1]);
  P.feetY = floorAt(sp[0], sp[1]);
  camera.position.y = P.feetY + EYE_STAND;
  for (const k in gunModels) gunModels[k].visible = k === P.weapon;
  muzzleFlash.position.z = W().muzz;
  MAG_HOME.set(0, W().magY || -0.08, W().magZ || 0.035);
  magProp.position.copy(MAG_HOME);
  magProp.visible = false;
  lastDayPhase = '';
  dayClock = MAPS[currentMap].dayStart;
  updateDayNight(0);
  syncHUD.lastAmmo = -1;
  P.score = 0; P.kills = 0; P.combo = 1; P.comboT = 0; P.extracting = 0;
  P.yaw = 0; P.pitch = 0; P.recoil = 0; P.recoilY = 0;
  // handling state is per-run: never start a fresh run mid-spray or stuck in a crouch
  P.bloom = 0; P.sprayIdx = 0; P.sprayT = 9; P.crouchF = 0; P.crouchLock = false;
  P.vel.set(0, 0, 0);
  camera.rotation.set(0,0,0);
  camera.fov = CFG.fov; camera.updateProjectionMatrix();
  wave = 0; waveTimer = 0; spawnQueue = [];
  extraction = false; padGroup.visible = false;
  hurtFlash = 0; shakeAmt = 0;
  hud.reload.style.opacity = 0;
  hud.toast.innerHTML = '';
  lastObjective = '';
  setObjective('Clear ' + EXTRACT_WAVE + ' waves, then extract — or push to ' + DEEP_WAVE + ' · ' + MAPS[currentMap].name);
  syncPlayerNameUI();
  buildPips();
  syncHUD();
  syncScopeHUD();
}
function startGame() {
  reshuffleForMatch();          // a new match opens on a freshly shuffled combat list
  /* A multiplayer match pins the seed so every client builds an identical level; a solo
     run rolls a fresh one. Consumed here so it can never leak into the next solo run.
     Note this is wired as a click handler ($('play')), so it must not take arguments. */
  runSeed = (typeof forcedSeed === 'number' && forcedSeed) ? forcedSeed
            : ((Date.now() ^ (Math.random() * 0xffffffff)) | 0 || 7);
  forcedSeed = null;
  buildMapWorld();
  rollContracts();
  resetRunStats();
  initAudio();
  if (AC && AC.state === 'suspended') AC.resume();
  if (musicGain) musicGain.gain.setTargetAtTime(OPT.ambience ? 0.7 : 0, AC.currentTime, 2.0);

  setPlayerName($('playerName').value);
  if (playerName !== DEFAULT_NAME) toast('CALLSIGN LOCKED · ' + playerName, 0x7fe4ff);
  $('menu').classList.remove('show');
  $('end').classList.remove('show');
  $('pause').classList.remove('show');
  pausedRun = false;
  $('resumeNav').style.display = 'none';
  $('menu').classList.remove('inRun');
  resetGame();
  state = 'play';
  requestLock();
  startWave();
  waveTimer = 7;
  renderContractHUD();
}

$('play').addEventListener('click', startGame);
$('again').addEventListener('click', startGame);
$('retryLayout').addEventListener('click', () => {
  forcedSeed = runSeed;
  startGame();
});
$('resume').addEventListener('click', resume);
let pausedRun = false;
$('pauseSettings').addEventListener('click', () => {
  pausedRun = true;
  $('resumeNav').style.display = 'flex';
  $('menu').classList.add('inRun');
  $('pause').classList.remove('show');
  $('menu').classList.add('show');
  showView('settings');
});
$('resumeNav').addEventListener('click', () => {
  pausedRun = false;
  $('resumeNav').style.display = 'none';
  $('menu').classList.remove('inRun');
  $('menu').classList.remove('show');
  resume();
});
$('quit').addEventListener('click', () => {
  /* Abandoning a live match has to tell the room: if we started it the round ends for
     everyone, otherwise we just drop out. Without this the others kept playing a match
     whose host had walked away, with no way for it to ever finish. */
  const wasInMatch = typeof mpLeaveMatch === 'function' && mpLeaveMatch();
  $('pause').classList.remove('show');
  $('end').classList.remove('show');
  $('menu').classList.add('show');
  pausedRun = false;
  $('resumeNav').style.display = 'none';
  $('menu').classList.remove('inRun');
  showView(wasInMatch ? 'multiplayer' : 'home');
  state = 'menu';
});
$('toMenu').addEventListener('click', () => {
  $('end').classList.remove('show');
  $('menu').classList.add('show');
  showView('home');
  state = 'menu';
});
/* ---------- deployment picker: live-drawn map thumbnails ---------- */
function mapThumb(cv, key) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  // Schematic landmarks for each arena, drawn once in a 300 x 100 design space.
  x.scale(W / 300, H / 100);
  x.fillStyle = '#07101d';
  x.fillRect(0, 0, 300, 100);
  x.strokeStyle = x.fillStyle = '#' + new T.Color(MAPS[key].accent).getHexString();
  function block(l, t, w, h) {
    x.globalAlpha = .26;
    x.fillRect(l, t, w, h);
    x.globalAlpha = .65;
    x.strokeRect(l, t, w, h);
  }
  function path(d, width = 2) {
    x.globalAlpha = .96;
    x.lineWidth = width;
    x.stroke(new Path2D(d));
    x.lineWidth = 1;
  }
  x.globalAlpha = .1;
  for (let i = 0; i < 300; i += 10) x.fillRect(i, 0, 1, 100);
  for (let i = 0; i < 100; i += 10) x.fillRect(0, i, 300, 1);
  if (key === 'rain') {
    for (const y of [5, 62]) {
      for (const l of [5, 53, 100, 161, 209, 256]) block(l, y, 39, 33);
    }
    path('M0 50H300 M150 0V100 M94 0V100 M205 0V100');
    path('M25 39V29H43 M192 62V73H162 M220 38V23H238', 3);
  } else if (key === 'yard') {
    for (let i = 0; i < 6; i++) {
      block(i * 48 + 4, 18, 38, 14);
      block(i * 48 + 18, 68, 38, 14);
    }
    path('M0 9H300 M0 91H300 M0 50H300');
    for (const l of [42, 130, 218]) block(l, 41, 40, 18);
  } else if (key === 'foundry') {
    for (const l of [20, 225]) for (const y of [8, 64]) block(l, y, 55, 28);
    path('M0 50H106 M194 50H300 M132 6H168L194 32V68L168 94H132L106 68V32Z');
    for (const r of [30, 17, 7]) {
      x.beginPath();
      x.arc(150, 50, r, 0, 2 * Math.PI);
      x.lineWidth = r === 17 ? 8 : 2;
      x.stroke();
    }
  } else if (key === 'spillway') {
    block(0, 7, 300, 15);
    block(0, 78, 300, 15);
    block(114, 30, 72, 40);
    path('M0 36H114 M186 36H300 M0 64H114 M186 64H300');
    path('M60 22V78 M240 22V78 M114 50H186', 5);
  } else {
    block(10, 8, 74, 34);
    block(36, 60, 66, 32);
    block(128, 25, 44, 50);
    block(199, 10, 68, 32);
    block(218, 59, 72, 34);
    path('M84 34H128 M102 66H128 M172 34H199 M172 66H218 M59 42V60 M250 42V59', 5);
  }
}
let playerName = PROFILE.name || 'OPERATOR';
const DEFAULT_NAME = 'OPERATOR';
const MAX_NAME_LEN = 18;

function sanitizeName(raw) {
  return (raw || '').trim()
    .replace(/[^\w\s\-']/g, '')
    .slice(0, MAX_NAME_LEN) || DEFAULT_NAME;
}
function syncPlayerNameUI() {
  const home = $('homeName');
  if (home) home.textContent = playerName;
  const top = $('topbarName');
  if (top) top.textContent = playerName + ' · ' + (MAPS[currentMap] ? MAPS[currentMap].code : 'SECTOR 12');
  const inp = $('playerName');
  if (inp && document.activeElement !== inp) inp.value = playerName;
}
function setPlayerName(raw) {
  const before = playerName;
  playerName = sanitizeName(raw);
  PROFILE.name = playerName;
  saveProfile();
  syncPlayerNameUI();
  // Tell the room, or everyone keeps showing the callsign we connected with.
  if (playerName !== before && typeof mpAnnounceName === 'function') mpAnnounceName();
}
function mapUnlocked(key) {
  if (typeof mpCompetitive === 'function' && mpCompetitive()) return true;
  return owned('map_' + key);
}
function buildMapPicker() {
  const list = $('mapList');
  list.innerHTML = '';
  Object.keys(MAPS).forEach(key => {
    const th = MAPS[key];
    // Every drop zone is playable in multiplayer — credit gating decides PvE progression,
    // not who you are allowed to fight on. mapUnlocked() is the single source of truth.
    const locked = !mapUnlocked(key);
    const card = document.createElement('button');
    card.className = 'mapCard' + (key === currentMap ? ' sel' : '') + (locked ? ' locked' : '');
    card.disabled = locked;
    card.type = 'button';
    card.dataset.map = key;
    const cv = document.createElement('canvas');
    cv.width = 600; cv.height = 200;
    cv.setAttribute('aria-hidden', 'true');
    card.setAttribute('aria-pressed', String(key === currentMap));
    card.appendChild(cv);
    const body = document.createElement('div');
    body.innerHTML = '<div class="code">' + th.code + '</div><h3>' + th.name + '</h3>'
      + '<div class="tags">' + th.tags.map(t => '<span>' + t + '</span>').join('') + '</div>';
    card.appendChild(body);
    const thr = document.createElement('div');
    thr.className = 'threat';
    thr.innerHTML = [0, 1, 2].map(i => '<i class="' + (i < th.threat ? 'on' : '') + '"></i>').join('');
    card.appendChild(thr);
    if (locked) {
      const lk = document.createElement('div');
      lk.className = 'lockTag';
      const item = SHOP.find(s => s.id === 'map_' + key);
      lk.textContent = item ? 'Lv ' + item.lvl + ' · ' + item.cost.toLocaleString() + ' cr' : 'Locked';
      card.appendChild(lk);
    }
    card.addEventListener('click', () => { if (!locked) selectMap(key); });
    card.addEventListener('mouseenter', () => { $('mapBlurb').textContent = th.blurb; });
    card.addEventListener('focus', () => { $('mapBlurb').textContent = th.blurb; });
    list.appendChild(card);
    mapThumb(cv, key);
  });
  $('mapBlurb').textContent = MAPS[currentMap].blurb;
}
function selectMap(key) {
  setMap(key);
  PROFILE.settings.map = key; saveProfile();
  document.querySelectorAll('.mapCard').forEach(c => {
    c.classList.toggle('sel', c.dataset.map === key);
    c.setAttribute('aria-pressed', String(c.dataset.map === key));
  });
  $('mapBlurb').textContent = MAPS[key].blurb;
  $('homeMap').textContent = MAPS[key].name;
  syncPlayerNameUI();
  menuBlip();
}
buildMapPicker();
$('homeMap').textContent = MAPS[currentMap].name;
syncPlayerNameUI();
const playerNameInput = $('playerName');
playerNameInput.addEventListener('input', () => setPlayerName(playerNameInput.value));
playerNameInput.addEventListener('keydown', e => {
  if (e.code === 'Enter') { e.preventDefault(); $('deployBtn').click(); }
});