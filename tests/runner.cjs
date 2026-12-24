// Neon Runner. Usage: node tests/runner.cjs [levels|endless|input|touch|phone|weapons|buttons|menus|steady|hits|diyas|pause|festivals|calendar] with the site served on URL.
// "levels" and "endless" step the simulation directly through the game's own test player, so a full run takes seconds.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL('game/', process.env.URL || 'http://127.0.0.1:8173/').href;
const errors = [];
async function open(browser, options = {}, bot = false, fest = '') {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|pointer lock/i.test(m.text())) errors.push(m.text().slice(0, 250)); });
  p.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await p.goto(url + '?' + [bot && 'bot', fest && 'fest=' + fest].filter(Boolean).join('&')); await p.waitForSelector('body[data-screen=menu]', { timeout: 30000 }); return p;
}
const played = p => p.evaluate(() => { const { save, ui } = __run; save.cleared.chandpole = true; save.best.chandpole = 24.31; ui.menu(); });
const simulate = (p, id, seed, max) => p.evaluate(([id, seed, max]) => {
  const { app, game: g, LEVELS, ENDLESS, ui, opt } = window.__run, D = 1 / 120; opt.all = true;
  app.start(LEVELS.find(l => l.id === id) || ENDLESS); if (seed) { g.load(ENDLESS, seed); g.begin(); }
  const frame = g.frame; g.frame = () => {}; let t = 0;
  while (t < max && !g.finished) { const i = g.bot.drive(D, {}); if (g.hitstop > 0) g.hitstop -= D; g.step(D, i); t += D; }
  g.frame = frame; const r = { id, seed, finished: g.finished, time: +g.shownTime.toFixed(2), falls: g.falls, cuts: g.cuts, metres: Math.round(8 - g.p.z), relays: g.level.relays.filter(r => r.on).length + '/' + g.level.relays.length };
  g.state = 'menu'; ui.closeAll(); return r;
}, [id, seed, max]);
const groups = {
  /* every way to lose or win back a heart, and where each hazard starts and stops hitting */
  async hits(b) {
    const p = await open(b, { viewport: { width: 480, height: 270 } }, true); const r = await p.evaluate(()=>{ const {app,game:g,LEVELS,opt}=__run,D=1/120,out=[]; opt.all=true; opt.assist=false; g.frame=()=>{}; const I=(o={})=>({x:0,y:0,dx:0,dy:0,...o});
 const shown=()=>[...document.getElementById('hearts').children].filter(h=>!h.classList.contains('off')).length;
 const ok=(n,c,x='')=>out.push((c?'ok   ':'FAIL ')+n+' '+x);
 const go=(id)=>{ g.state='menu'; app.start(LEVELS.find(l=>l.id===id)); g.moving=true; g.time=5; g.p.safe=0; g.foes.clear(); return g.p; };
 const run=(t,i=I(),f)=>{ for(let k=0;k<t;k+=D){ if(g.hitstop>0)g.hitstop-=D; g.step(D,i); f?.(k); } };
 let q=go('chandpole'); run(.3); ok('start with 3',q.hp===3&&shown()===3,q.hp+'/'+shown());
 g.hurt(1,null); ok('a hit takes one',q.hp===2&&shown()===2); g.hurt(1,null); ok('no second hit while flashing',q.hp===2); run(.95); g.hurt(1,null); ok('next hit counts after 0.9 s',q.hp===1&&shown()===1,q.hp+'/'+shown());
 run(4.6); ok('a heart returns after 4.5 s',q.hp===2&&shown()===2,q.hp+'/'+shown()); run(4.6); ok('and the last one',q.hp===3&&shown()===3); run(6); ok('never above 3',q.hp===3&&shown()===3);
 for(let k=0;k<3;k++){ q.safe=0; g.hurt(1,null); } ok('third hit kills',q.dead&&shown()===0,q.dead+'/'+shown()); run(.8); ok('back with 3',!q.dead&&q.hp===3&&shown()===3,q.hp+'/'+shown());
 const orb=(dx,dy)=>{ q=go('chandpole'); run(.4); q.safe=0; q.hp=3; g.foes.orbs.length=0; g.foes.orb(q.x+dx,q.y+dy,q.z-4,0,0,17,2); g.calmT=0; run(.6); return 3-q.hp; };
 ok('shot at the chest hits',orb(0,1)===1); ok('shot at the head hits',orb(0,1.7)===1); ok('shot .5 m beside hits',orb(.5,1)===1); ok('shot 1.1 m beside misses',orb(1.1,1)===0); ok('shot over the head misses',orb(0,2.4)===0);
 q=go('chandpole'); run(.4); q.safe=0; g.foes.orb(q.x,q.y+1.6,q.z-4,0,0,17,2); run(.6,I({duck:true})); ok('ducking goes under a head shot',q.hp===3,'h '+q.h.toFixed(2));
 // the barriers on the train
 const bar=(high,how)=>{ q=go('pinkline'); const L=g.level; L.world.movers.forEach(m=>m.on=true); let hit=0; run(.2); const b=L.world.movers.filter(m=>m.gantry).find(m=>(m.y0>1)===high); q.hp=3; let best=0; for(let k=0;k<22;k+=D){ q.safe=0; const y=q.y; const s=q.z-b.z; const i=I(); if(how==='duck'&&s>-3&&s<8) i.duck=true; if(how==='jump'&&s>3.6&&s<4.4&&q.grounded&&!i.did){ i.jumpHit=true; i.jump=true; } if(how==='jump')i.jump=true; const other=L.world.movers.filter(m=>m.gantry&&m!==b); other.forEach(m=>m.on=false); const h=q.hp; g.step(D,i); if(q.hp<h){ hit++; q.hp=3; q.safe=0; break; } if(s<-6&&best>10) break; best=Math.max(best,s); } return hit; };
 ok('high barrier hits when standing',bar(true,'')===1); ok('high barrier: slide clears it',bar(true,'duck')===0); ok('low barrier hits when standing',bar(false,'')===1); ok('low barrier: jump clears it',bar(false,'jump')===0);
 // dal baati
 q=go('bazaar'); run(.2); q.hp=1; g.feast(); ok('dal baati fills hearts',q.hp===3&&shown()===3); q.safe=0; run(.1); g.hurt(1,null); ok('nothing hurts during it',q.hp===3); run(8.2); ok('it ends',!(g.baatiT>0)); run(.7); g.hurt(1,null); ok('hits count again after it',q.hp===2,q.hp);
 g.feast(); q.dead=false; g.die('fall'); run(1); ok('power does not survive a death',!(g.baatiT>0)&&q.hp===3&&shown()===3);
 // boss
 q=go('nahargarh'); g.foes.clear(); const B=g.boss; Object.assign(q,{x:0,y:0,z:30,vx:0,vy:0,vz:0,safe:0}); g.point=g.level.relays.at(-1); run(.1); B.phase=0;
 const still=(f,t=.4)=>{ B.beamA=1e-9; B.ringT=99; B.bombT=99; B.volley=99; B.callT=99; g.foes.clear(); g.foes.orbs.length=0; B.rings.length=0; q.hp=3; q.safe=0; q.dead=false; q.vx=q.vy=q.vz=0; f(); const y=q.y; for(let k=0;k<t;k+=D){ g.foes.clear(); if(window.__hold!=null){ q.y=window.__hold; q.vy=0; } g.step(D,I()); } window.__hold=null; return 3-q.hp; };
 const at=(r,a,y=0)=>{ q.x=B.x+Math.sin(a)*r; q.z=B.z+Math.cos(a)*r; q.y=B.y+y; };
 ok('sweeping line hits on the ground',still(()=>{at(15,.12);B.beamA=0;})===1); ok('sweeping line misses in the air',still(()=>{at(15,.12);B.beamA=0;window.__hold=B.y+1.3;})===0); ok('sweeping line misses behind it',still(()=>{at(15,-.3);B.beamA=0;})===0);
 ok('floor ring hits',still(()=>{at(12,2.2);B.ringT=0;},1.2)===1); ok('floor ring: jump over',still(()=>{at(12,2.2);B.ringT=0;window.__hold=B.y+1.1;},1.2)===0);
 ok('cracker inside the ring hits',still(()=>{at(20,2.2);B.bombT=0;},1.4)===1); ok('cracker: 4 m away is safe',still(()=>{at(20,2.2);B.bombT=0;g.step(D,I());at(24.2,2.2);},1.4)===0);
 return out; });
    console.log(r.filter(l => l.startsWith('ok')).length + ' of ' + r.length + ' hit checks passed'); assert.deepEqual(r.filter(l => l.startsWith('FAIL')), []); await p.close();
  },
  async levels(b) {
    const ids = ['chandpole', 'bazaar', 'jalmahal', 'bagru', 'pinkline', 'stepwell', 'nahargarh'];
    await Promise.all([ids.slice(0, 3), ids.slice(3, 5), ids.slice(5)].map(async set => { const p = await open(b, { viewport: { width: 480, height: 270 } }, true); for (const id of set) { const r = await simulate(p, id, 0, id === 'nahargarh' ? 150 : 80); console.log(JSON.stringify(r)); assert.ok(r.finished, id + ' could not be finished'); } }));
  },
  async endless(b) {
    const all = (await Promise.all([[1, 4], [6, 8], [10, 12]].map(async set => { const p = await open(b, { viewport: { width: 480, height: 270 } }, true), out = []; for (const s of set) out.push(await simulate(p, 'endless', s, 50)); return out; }))).flat();
    /* the static stays in Endless: a level played afterwards must not chase you */
    const p = await open(b, { viewport: { width: 480, height: 270 } }); assert.ok(await p.evaluate(async () => { const { app, game: g, ENDLESS, LEVELS, ui } = __run; app.start(ENDLESS); ui.closeAll(); app.menu(); app.start(LEVELS[0]); g.moving = true; for (let i = 0; i < 2400; i++) g.step(1 / 120, { x: 0, y: 0, dx: 0, dy: 0 }); return !g.er && !g.p.dead && g.falls === 0; }), 'Endless follows you into a level');
    console.log(all.map(r => r.metres + ' m').join(', ')); assert.ok(all.filter(r => r.metres > 400).length >= 5, 'endless courses block the runner');
  },
  async input(b) {
    const p = await open(b); const at = () => p.evaluate(() => { const g = __run.game, q = g.p; return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, state: g.state, clock: g.clock, dashes: q.dashes, sliding: q.sliding, speed: q.speed, cuts: g.cuts }; });
    await p.click('#run'); await p.waitForTimeout(700); assert.equal((await at()).clock, 0, 'the clock waits for the first input');
    await p.keyboard.down('KeyW'); await p.waitForTimeout(400); const a = await at(); assert.ok(a.z < 8 && a.clock > 0, 'W runs forward');
    await p.keyboard.press('Space'); await p.waitForTimeout(200); assert.ok((await at()).y > .5, 'Space jumps'); await p.keyboard.up('KeyW'); await p.waitForTimeout(700);
    await p.keyboard.press('KeyR'); await p.waitForTimeout(200); assert.equal((await at()).clock, 0, 'R restarts');
    await p.keyboard.down('KeyW'); await p.waitForTimeout(250); await p.keyboard.down('KeyC'); await p.waitForTimeout(120); assert.ok((await at()).sliding, 'C slides'); await p.keyboard.up('KeyC'); await p.keyboard.press('ShiftLeft'); await p.waitForTimeout(60); const d = await at(); assert.ok(d.dashes < 2 && d.speed > 14, 'Shift dashes'); await p.keyboard.up('KeyW');
    /* aim at a real kite, then use the real mouse buttons */
    const face = () => p.evaluate(() => { const g = __run.game, q = g.p, f = g.foes.list[0]; Object.assign(q, { x: 0, y: 0, z: -36, px: 0, py: 0, pz: -36, vx: 0, vz: 0 }); const c = g.foes.centre(f), h = q.head(); q.yaw = Math.atan2(-(c[0] - h[0]), -(c[2] - h[2])); q.pitch = Math.atan2(c[1] - h[1], Math.hypot(c[0] - h[0], c[2] - h[2])); });
    await p.mouse.move(683, 384); await p.mouse.down(); for (let i = 0; i < 12 && !(await at()).cuts; i++) { await face(); await p.waitForTimeout(50); } await p.mouse.up(); const s = await at(); assert.ok(s.cuts >= 1, 'left click pops a kite');
    await face(); await p.waitForTimeout(400); await face(); await p.mouse.click(683, 384, { button: 'right' }); await p.waitForTimeout(700); assert.ok((await at()).cuts > s.cuts, 'right click cuts with the line');
    /* only the right button throws the line, and the gun stops even when the browser never reports the release */
    await p.evaluate(() => { const a = __run.game.arms; window.used = { line: 0, shot: 0 }; for (const [k, n] of [['line', 'line'], ['fire', 'shot']]) { const f = a[k].bind(a); a[k] = () => { used[n]++; f(); }; } }); const used = () => p.evaluate(() => { const u = { ...used }; used.line = used.shot = 0; return u; });
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyC', 'KeyQ', 'Tab']) { await p.keyboard.press(k); await p.waitForTimeout(40); } assert.deepEqual(await used(), { line: 0, shot: 0 }, 'no key throws the line or shoots'); await p.mouse.click(683, 384, { button: 'right' }); await p.waitForTimeout(60); assert.deepEqual(await used(), { line: 1, shot: 0 }, 'one right click is one throw');
    await p.evaluate(() => document.getElementById('view').dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 1, bubbles: true }))); await p.waitForTimeout(150); assert.ok((await used()).shot > 0, 'holding the left button shoots'); await p.mouse.move(690, 384); await p.waitForTimeout(60); await used(); await p.waitForTimeout(400); assert.deepEqual(await used(), { line: 0, shot: 0 }, 'the gun stops when the button is up');
    await p.keyboard.press('KeyP'); await p.waitForTimeout(100); const c1 = await at(); await p.waitForTimeout(250); assert.deepEqual([c1.state, (await at()).clock], ['pause', c1.clock], 'pause stops the clock'); assert.ok(await p.isVisible('#resume')); await p.click('#resume'); assert.equal((await at()).state, 'play');
  },
  async touch(b) {
    const p = await open(b, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await p.tap('#run'); await p.waitForTimeout(600); const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const at = () => p.evaluate(() => { const q = __run.game.p; return { z: q.z, y: q.y, yaw: q.yaw }; }); const a = await at();
    await T('touchStart', [{ x: 90, y: 300, id: 1 }]); await T('touchMove', [{ x: 90, y: 245, id: 1 }]); await p.waitForTimeout(350); const m = await at(); assert.ok(m.z < a.z - 1, 'the stick runs forward');
    await T('touchStart', [{ x: 90, y: 245, id: 1 }, { x: 600, y: 180, id: 2 }]); await T('touchMove', [{ x: 90, y: 245, id: 1 }, { x: 660, y: 180, id: 2 }]); await p.waitForTimeout(80); assert.ok((await at()).yaw < m.yaw - .05, 'the right thumb looks'); await T('touchEnd', []);
    const j = await p.locator('[data-t=jump]').boundingBox(); await p.waitForTimeout(500); await T('touchStart', [{ x: j.x + j.width / 2, y: j.y + j.height / 2, id: 3 }]); await p.waitForTimeout(160); assert.ok((await at()).y > .3, 'Jump jumps'); await T('touchEnd', []); await p.tap('[data-t=pause]'); assert.ok(await p.isVisible('#resume'));
  },
  /* held upright: the page turns itself, asks for full screen, and thumbs still go the right way */
  async phone(b) {
    const p = await open(b, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const view = () => p.evaluate(() => { const v = document.getElementById('view'), q = __run.game.p; return { turned: document.body.classList.contains('turned'), w: v.clientWidth, h: v.clientHeight, aspect: __run.game.ink.cam.aspect, full: !!document.fullscreenElement, x: q.x, y: q.y, z: q.z, yaw: q.yaw, state: __run.game.state }; });
    const a = await view(); assert.ok(a.turned && a.w === 844 && a.h === 390 && a.aspect > 2, 'upright phones get a landscape game'); await p.tap('#run'); await p.waitForTimeout(800); assert.ok((await view()).full, 'Run goes full screen');
    /* the page's left thumb is at the top of the upright screen, and "up" on the stick points right */
    const m0 = await view(); await T('touchStart', [{ x: 90, y: 90, id: 1 }]); await T('touchMove', [{ x: 145, y: 90, id: 1 }]); await p.waitForTimeout(350); const m = await view(); assert.ok(m.z < m0.z - 1 && Math.abs(m.x - m0.x) < .5, 'the stick runs forward');
    await T('touchStart', [{ x: 145, y: 90, id: 1 }, { x: 250, y: 560, id: 2 }]); await T('touchMove', [{ x: 145, y: 90, id: 1 }, { x: 250, y: 620, id: 2 }]); await p.waitForTimeout(80); assert.ok((await view()).yaw < m.yaw - .05, 'the right thumb looks right'); await T('touchEnd', []);
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(400); const l = await view(); assert.ok(!l.turned && l.w === 844 && l.aspect > 2, 'turning the phone puts the page back');
    await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(300); assert.equal((await view()).state, 'pause', 'leaving full screen pauses'); await p.tap('#resume'); await p.waitForTimeout(400); assert.ok((await view()).full && (await view()).state === 'play', 'Resume goes back to full screen');
  },
  async weapons(b) {
    const p = await open(b, {}, true); const S = f => p.evaluate(f);
    /* three guns from the start; the fifteenth kite opens the water gun, mid-run, and the results screen says so */
    assert.ok(!await p.isVisible('#arms'), 'weapons wait for the first clear'); await played(p); await p.click('#arms'); for (const k of ['gulel', 'chakri', 'popper']) { await p.click(`#gunStrip [data-k=${k}]`); assert.ok(await p.isVisible('#gRun')); } assert.equal(await p.locator('#gunStrip [data-shut]').count(), 2); await p.click('#gunsBack');
    await S(() => { __run.save.cuts = 14; __run.ui.menu(); }); assert.match(await p.getAttribute('#arms', 'aria-label'), /carrying Popper/);
    const found = await S(() => { const g = __run.game; __run.app.start(__run.LEVELS[0]); const f = g.frame; g.frame = () => {}; let t = 0; while (t < 60 && !g.finished) { const i = g.bot.drive(1 / 120, {}); if (g.hitstop > 0) g.hitstop -= 1 / 120; g.step(1 / 120, i); t += 1 / 120; } g.frame = f; return [g.finished, g.found.join()]; }); assert.deepEqual(found, [true, 'pichkari']);
    await p.waitForTimeout(1100); assert.match(await p.textContent('#resGun'), /New weapon: Pichkari/); await p.click('#resGun'); assert.equal(await p.textContent('#gName'), 'Pichkari');
    /* locked ones say what they need and are not carried */
    await p.click('#gunStrip [data-k=sutli]'); assert.match(await p.textContent('#gNeed'), /^[A-Z][a-z]+ \d+ more [a-z]+$/); assert.ok(!await p.isVisible('#gRun')); assert.equal(await S(() => __run.save.gun), 'pichkari'); await p.click('#gunStrip [data-k=gulel]'); await p.click('#gRun'); await p.waitForTimeout(300); assert.equal(await p.textContent('#gunName'), 'Gulel'); await S(() => __run.app.pause()); await p.click('#quit'); await p.reload(); await p.waitForSelector('body[data-screen=menu]'); assert.match(await p.getAttribute('#arms', 'aria-label'), /carrying Gulel/, 'the choice is saved'); await p.context().close();
    /* every gun can finish a level and beat the boss */
    await Promise.all([['gulel', 'chakri'], ['pichkari', 'sutli']].map(async set => { const q = await open(b, { viewport: { width: 480, height: 270 } }, true); for (const k of set) { await q.evaluate(k => { __run.opt.all = true; __run.save.gun = k; }, k); for (const id of ['chandpole', 'nahargarh']) { const r = await simulate(q, id, 0, id === 'nahargarh' ? 240 : 90); assert.ok(r.finished, k + ' could not finish ' + id); } } }));
  },
  /* the button rules in one place: size, spacing, contrast, focus, press, and what shows when */
  async buttons(b) {
    const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lum = s => { const [r, g, c] = rgb(s); return .2126 * r + .7152 * g + .0722 * c; }, ratio = (x, y) => { const [i, j] = [lum(x), lum(y)].sort((m, n) => n - m); return (i + .05) / (j + .05); };
    const audit = async (p, where, min) => {
      const l = await p.evaluate(() => { const box = [...document.querySelectorAll('.panel.on')].at(-1) || (document.body.dataset.screen === 'play' ? document.getElementById('touch') : document.getElementById(document.body.dataset.screen)); return [...box.querySelectorAll('button,select,.back')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e), t = getComputedStyle(e.querySelector('.best') || e.querySelector('b') || e); return { name: e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label'), x: r.x, y: r.y, w: r.width, h: r.height, bg: s.backgroundColor, fg: t.color, round: parseFloat(s.borderRadius) >= 50 || s.borderRadius === '50%', named: !!(e.textContent.trim() || e.getAttribute('aria-label') || e.closest('label')) }; }); });
      assert.ok(l.length, where); for (const e of l) { assert.ok(e.named, where + ' has an unnamed button'); assert.ok(e.w >= min - .5 && e.h >= min - .5, `${where}: ${e.name} is ${e.w.toFixed()}x${e.h.toFixed()}`); if (!/rgba\(.*, 0\)/.test(e.bg)) assert.ok(ratio(e.fg, e.bg) >= 4.5, `${where}: ${e.name} contrast ${ratio(e.fg, e.bg).toFixed(2)}`); }
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j]; const over = a.round && c.round ? Math.hypot(a.x + a.w / 2 - c.x - c.w / 2, a.y + a.h / 2 - c.y - c.h / 2) < (a.w + c.w) / 2 : Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1; assert.ok(!over, `${where}: ${a.name} overlaps ${c.name}`); }
    };
    await Promise.all([[844, 390], [390, 844], [667, 375], [640, 320], [780, 296]].map(async ([width, height]) => {
      const p = await open(b, { viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), at = `${width}x${height} `; await audit(p, at + 'first menu', 44); await played(p); await audit(p, at + 'menu', 44); await p.tap('#arms'); await audit(p, at + 'weapons', 44);
      const fits = await p.evaluate(() => { const s = document.querySelector('#guns .room').getBoundingClientRect(), h = document.querySelector('#guns header').getBoundingClientRect(), d = document.querySelector('#guns .day').getBoundingClientRect(); const turned = document.body.classList.contains('turned'); const kids = [...document.querySelectorAll('#guns .room > *')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return turned ? kids.every(k => k.right <= h.left + 2 && k.left >= d.right - 2) : kids.every(k => k.top >= h.bottom - 2 && k.bottom <= d.top + 2); }); assert.ok(fits, at + 'weapon room runs into the bars');
      await p.tap('#gunsBack'); await p.tap('header [data-open=set]'); await audit(p, at + 'settings', 44); await p.tap('#set [data-close]'); await p.tap('#run'); await p.waitForTimeout(300);
      const shown = () => p.evaluate(() => ['swap', 'fire'].map(k => !!document.querySelector(`[data-t=${k}]`).getClientRects().length).join()); assert.equal(await shown(), 'false,false', 'Swap and Fire hide when they do nothing'); await audit(p, at + 'play', 44); await p.evaluate(() => __run.game.arms.give('ladi')); assert.equal(await shown(), 'true,true'); await audit(p, at + 'play with a second gun', 44);
      const c = await p.context().newCDPSession(p), r = await p.locator('[data-t=jump]').boundingBox(); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }] }); await p.waitForTimeout(40); assert.match(await p.evaluate(() => getComputedStyle(document.querySelector('[data-t=jump]')).boxShadow), /11px/, 'a pressed button glows past the thumb'); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.evaluate(() => __run.app.pause()); await audit(p, at + 'pause', 44); await p.context().close();
    }));
    const p = await open(b); await audit(p, 'desktop first menu', 44); await played(p); await audit(p, 'desktop menu', 44); await p.keyboard.press('ArrowDown'); assert.equal(await p.evaluate(() => document.activeElement.id), 'run'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.equal(await p.evaluate(() => document.activeElement.id), 'arms', 'arrow keys move along the row');
    const ring = await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return [parseFloat(s.outlineWidth), s.outlineStyle, s.boxShadow]; }); assert.ok(ring[0] >= 3 && ring[1] === 'solid' && /255, 255, 255/.test(ring[2]), 'focus shows a double ring'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await audit(p, 'desktop weapons', 44); await p.keyboard.press('Escape'); assert.equal(await p.evaluate(() => document.body.dataset.screen), 'menu');
    await p.evaluate(() => { window.gp = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [gp]; }); await p.waitForTimeout(80); const press = i => p.evaluate(async i => { const frames = async n => { while (n--) await new Promise(requestAnimationFrame); }; await frames(3); gp.buttons[i].pressed = true; await frames(3); gp.buttons[i].pressed = false; await frames(3); }, i);
    await press(0); assert.equal(await p.evaluate(() => document.body.dataset.screen), 'guns', 'A picks'); await press(1); assert.equal(await p.evaluate(() => document.body.dataset.screen), 'menu', 'B goes back'); await press(14); await press(14); assert.equal(await p.evaluate(() => document.activeElement.id), 'run', 'the pad moves'); await press(0); await p.waitForTimeout(250); assert.deepEqual(await p.evaluate(() => [__run.game.state, __run.game.p.grounded]), ['play', true], 'A starts without jumping');
  },
  /* restarting must leave nothing behind, and the last level must stay light enough for a phone */
  async steady(b) {
    const p = await open(b, { viewport: { width: 480, height: 270 } }, true); const calls = () => p.evaluate(() => { const g = __run.game, i = g.ink.r.info; i.autoReset = false; g.ink.shadowOn = -99; i.reset(); g.frame(.016, 20); const n = i.render.calls; i.autoReset = true; return n; });
    for (const [id, most] of [['chandpole', 170], ['nahargarh', 130]]) { await p.evaluate(id => { __run.opt.all = true; __run.app.start(__run.LEVELS.find(l => l.id === id)); }, id); const a = await calls(); await p.evaluate(() => { for (let i = 0; i < 25; i++) __run.app.restart(); }); const c = await calls(); console.log(id, a, 'draw calls,', c, 'after 25 restarts'); assert.ok(c <= a + 6, id + ' gets heavier with every restart'); assert.ok(c <= most, id + ' draws too much: ' + c); }
    /* the kite that replays your best run gives way when you aim through it, and far enemies are drawn as one plain shape */
    const g = await p.evaluate(() => { const { app, game: g, LEVELS } = __run, wait = yaw => { g.p.yaw = yaw; for (let i = 0; i < 40; i++) { g.p.x = g.p.px = 0; g.p.z = g.p.pz = 5; g.clock = .1; g.moving = true; g.frame(.016, 30 + i / 60); } return +g.ghostS.toFixed(1); }; app.start(LEVELS[0]); g.bot = null; g.step = () => {}; g.replay = Array.from({ length: 9 }, () => [0, 0, -4]); const out = [wait(0), wait(.7), wait(0)]; delete g.step; g.replay = null; const f = g.foes.list[0]; const at = z => { g.p.z = f.z + z; g.p.x = f.x; g.foes.step(1 / 120); return [f.m.material.uniforms.uFar.value, f.r]; }; return [...out, at(8), at(40)]; }); assert.deepEqual(g, [0, 1, 0, [0, 1.05], [1, 1.05]]);
    /* a device that cannot keep up loses the extra shading before it loses sharpness */
    const r = await p.evaluate(() => { const k = __run.game.ink; __run.opt.quality = 'auto'; k.scale = 1; k.rich = true; k.slow = 0; const out = []; for (let i = 0; i < 90; i++) { k.adapt(.03); if (out.at(-1) !== k.rich + ' ' + k.scale.toFixed(2)) out.push(k.rich + ' ' + k.scale.toFixed(2)); } return out.slice(0, 3); }); assert.deepEqual(r, ['true 1.00', 'false 1.00', 'false 0.85']);
  },
  /* every diya can be picked up: plays the same varied attempts (walks, runs, jumps, dashes, line throws) from each piece of ground near it, and the best spot must work at least one time in five */
  async diyas(b) {
    const ids = ['chandpole', 'bazaar', 'jalmahal', 'bagru', 'pinkline', 'stepwell', 'nahargarh'];
    /* ground the main route passes by but does not list: the ends of the Stepwell beam, the open yard of the last fort, and a tower you walk up by its ramp */
    const more = { stepwell: [[-20.6, -20.7, -4], [20.6, -20.7, 4]], nahargarh: [[-22, 0, -7], [22, 0, -7], [0, 0, -24], [14, 0, 0], [-22, 5.5, -20]] };
    const all = (await Promise.all(ids.map(async id => { const p = await open(b, { viewport: { width: 320, height: 180 } });
      const out = await p.evaluate(([id, more]) => {
        const { app, game: g, LEVELS, opt } = __run, D = 1 / 120, quiet = new Proxy({}, { get: () => () => {} }); opt.all = true; app.start(LEVELS.find(l => l.id === id)); g.frame = () => {};
        const L = g.level, P = g.p, ground = L.route.filter(q => typeof q[0] === 'number' && !['w', 'l', 'u'].includes(q[3])).concat(more); g.foes.clear(); g.ui = g.fx = quiet; g.hurt = () => {}; let lost = false; g.fall = g.die = () => { lost = true; };
        let seed = 7; const rnd = (a, c) => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (c - a); };
        const attempt = (d, from, calm) => { /* one try in four is a careful walk straight at it, the rest are running jumps */
          g.levelT = rnd(0, 9); L.motion?.forEach(f => f(0, g.levelT)); const w = calm ? .7 : 2; P.reset({ x: from[0] + rnd(-w, w), y: from[1] + .05, z: from[2] + rnd(-w, w), yaw: 0 }); lost = false; g.moving = true;
          const jumps = calm ? [] : [rnd(.05, 1.6)]; while (!calm && jumps.length < 5 && rnd(0, 1) < .78) jumps.push(jumps.at(-1) + rnd(.12, 1)); const turn = calm ? [[0, 0]] : [[0, rnd(-.7, .7)], [rnd(.3, 1.4), rnd(-.5, .5)], [rnd(1.4, 2.6), rnd(-.4, .4)]]; let dash = !calm && rnd(0, 1) < .5 ? rnd(.2, 2.4) : 99, line = !calm && L.hooks.length && rnd(0, 1) < .5 ? rnd(.2, 2.4) : 99;
          for (let t = 0; t < 4.5 && !lost; t += D) {
            const dx = d.x - P.x, dz = d.z - P.z, flat = Math.hypot(dx, dz); if (Math.hypot(dx, P.y + .9 - d.y, dz) < 2) return true;
            P.yaw = Math.atan2(-dx, -dz) + turn.filter(q => t >= q[0]).at(-1)[1]; P.pitch = 0; const i = { x: 0, y: flat < .8 && P.grounded ? 0 : 1, dx: 0, dy: 0, jump: true, duck: false };
            if (t >= jumps[0]) { jumps.shift(); i.jumpHit = true; } if (t >= dash) { dash = 99; i.dashHit = true; }
            if (t >= line) { line = 99; const h = P.head(), k = L.hooks.map(q => [Math.hypot(q.x - h[0], q.y - h[1], q.z - h[2]), q]).sort((a, c) => a[0] - c[0])[0]; if (k[0] < 36) { P.yaw = Math.atan2(-(k[1].x - h[0]), -(k[1].z - h[2])); P.pitch = Math.atan2(k[1].y - h[1], Math.hypot(k[1].x - h[0], k[1].z - h[2])); g.arms.line(); } }
            g.levelT += D; L.clock = g.levelT; L.motion?.forEach(f => f(D, g.levelT)); P.step(D, i); g.arms.lineCool -= D;
          } return false; };
        return L.diyas.map((d, k) => { const near = ground.map(q => [Math.hypot(q[0] - d.x, (q[1] - d.y) * .7, q[2] - d.z), q]).sort((a, c) => a[0] - c[0]).filter((q, i) => i < 7 || q[0] < 30 && more.includes(q[1])).map(q => q[1]); const best = Math.max(...near.map(q => { let n = 0; for (let i = 0; i < 48; i++) if (attempt(d, q, i % 4 === 3)) n++; return n; })); return { name: id + ' ' + (k + 1), rate: Math.round(best / .48) }; });
      }, [id, more[id] || []]); await p.context().close(); return out; }))).flat();
    console.log(all.map(r => r.name + ' ' + r.rate + '%').join(', ')); assert.equal(all.length, 21); assert.deepEqual(all.filter(r => r.rate < 20).map(r => r.name), [], 'some diyas are too hard to reach');
  },
  /* paused is a still picture: nothing in the level moves, and it carries on from the same moment */
  async pause(b) {
    const p = await open(b, { viewport: { width: 640, height: 360 } });
    for (const id of ['chandpole', 'jalmahal', 'bagru', 'pinkline', 'stepwell', 'nahargarh']) {
      const r = await p.evaluate(async id => { const { app, game: g, LEVELS, ui, opt } = __run, wait = ms => new Promise(q => setTimeout(q, ms)), frame = () => new Promise(requestAnimationFrame); opt.all = true; ui.closeAll(); app.start(LEVELS.find(l => l.id === id)); g.moving = true; g.shakeV = .5; await wait(350);
        const where = () => JSON.stringify([g.level.world.movers.map(m => [m.x, m.y1, m.z]), g.foes.list.map(f => g.foes.centre(f)), g.levelT, g.clock, g.p.x, g.p.y, g.p.z, g.diyaMs.map(m => m.rotation.y), g.level.flood?.y]); const picture = () => { g.frame(0, performance.now() / 1000); return g.ink.r.domElement.toDataURL(); };
        app.pause(); await frame(); await frame(); const a = where(), x = picture(); await wait(500); const c = where(), y = picture(); const t = g.levelT; ui.closeAll(); app.resume(); await wait(200); const jump = g.levelT - t; return { still: a === c, same: x === y, runs: where() !== c, jump }; }, id);
      assert.ok(r.still, id + ' keeps moving while paused'); assert.ok(r.same, id + ' the paused picture changes'); assert.ok(r.runs && r.jump < .4, id + ' does not carry on after the pause, jumped ' + r.jump);
    }
  },
  /* every festival loads, reads well and plays exactly like the others: same city, same enemies, same hits */
  async festivals(b) {
    const ids = ['kites', 'christmas', 'newyear', 'holi', 'teej', 'dussehra', 'diwali'], levels = ['chandpole', 'bazaar', 'jalmahal', 'bagru', 'pinkline', 'stepwell', 'nahargarh'];
    const look = async id => { const p = await open(b, { viewport: { width: 640, height: 360 } }, true, id);
      const r = await p.evaluate(async ([id, levels]) => { const { app, game: g, ui, LEVELS, ENDLESS, FESTS, opt } = __run, frame = () => new Promise(requestAnimationFrame), out = { id, bad: [], shape: '' }; opt.all = true; const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 ^ s.charCodeAt(i); return h >>> 0; }; const n = v => Math.round(v * 100);
        out.label = document.getElementById('fest').textContent; out.name = FESTS[id].name; out.greet = FESTS[id].greet; if (/\{\w+\}/.test(document.body.textContent)) out.bad.push('a gap in the page text');
        for (const l of [...LEVELS.filter(l => levels.includes(l.id)), ENDLESS]) { g.state = 'menu'; g.load(l, 7); g.settle(); const L = g.level; out.shape += hash(JSON.stringify([L.world.boxes.filter(b => !b.boss).map(b => [n(b.x), n(b.y0), n(b.y1), n(b.z), n(b.hw), n(b.hd)]), L.foes, L.hooks, L.diyas, L.items.map(i => [i.kind, i.x, i.y, i.z]), g.foes.list.map(f => [f.kind, f.r, f.hp])])) + ' '; for (const t of L.tips) { ui.tip(t.text); if (/[{}]/.test(document.getElementById('tip').innerHTML)) out.bad.push('a gap in a tip: ' + t.text); } await frame(); }
        /* the body has to match the size of the hit, and it must stand out from behind too */
        g.foes.clear(); out.size = ['kite', 'fighter', 'shield', 'turret', 'sniper'].map(kind => { const f = g.foes.add({ kind, x: 0, y: 0, z: 0 }), q = f.m.geometry; q.computeBoundingBox(); const w = Math.max(q.boundingBox.max.x, -q.boundingBox.min.x), h = (q.boundingBox.max.y - q.boundingBox.min.y) / 2; if (!f.d.ground && (w < f.r * .85 || w > f.r * 1.75 || h < f.r * .7 || h > f.r * 1.75)) out.bad.push(`${kind} is ${w.toFixed(2)} by ${h.toFixed(2)} for a hit of ${f.r}`); return Math.round(q.index.count / 3); }); g.foes.clear();
        return out; }, [id, levels]);
      const run = await simulate(p, 'chandpole', 0, 60); assert.ok(run.finished, id + ' cannot be finished'); await p.context().close(); return { ...r, time: run.time }; };
    const all = []; for (const set of [ids.slice(0, 4), ids.slice(4)]) all.push(...await Promise.all(set.map(look)));
    for (const r of all) { console.log(r.id.padEnd(10), `"${r.label}"`, 'triangles', r.size.join('/'), 'Chandpole in', r.time + ' s'); assert.deepEqual(r.bad, [], r.id); assert.equal(r.shape, all[0].shape, r.id + ' changes the level itself'); assert.ok([r.name, r.greet].includes(r.label), r.id + ' has the wrong label'); }
    /* picking one in Settings: at once in the menu, at the next restart in a run, and it is remembered */
    const p = await open(b, {}, false, 'kites'), now = () => p.evaluate(() => [document.body.dataset.fest, !!__run.game.stale]); await p.click('header [data-open=set]'); await p.selectOption('[data-k=fest]', 'holi'); await p.click('#set [data-close]'); assert.deepEqual(await now(), ['holi', false]); await p.click('#run'); await p.waitForTimeout(400); await p.keyboard.press('KeyP'); await p.click('#pause [data-open=set]'); await p.selectOption('[data-k=fest]', 'diwali'); const foes = () => p.evaluate(() => __run.game.foes.list.length), some = await foes(); await p.click('#set [data-close]'); assert.deepEqual(await now(), ['holi', true], 'a run in progress keeps its clothes'); assert.ok(some > 0 && await foes() === some, 'and its enemies'); await p.click('#again2'); await p.waitForTimeout(300); assert.deepEqual(await now(), ['diwali', false], 'a restart puts the new clothes on');
    await p.goto(url); await p.waitForSelector('body[data-screen=menu]'); assert.equal((await now())[0], 'diwali', 'the choice is remembered');
    const shown = () => p.evaluate(() => { __run.ui.settings(); return document.querySelector('[data-k=fest]').value; }); assert.equal(await shown(), 'diwali'); await p.goto(url + '?fest=teej'); await p.waitForSelector('body[data-screen=menu]'); assert.deepEqual([(await now())[0], await shown()], ['teej', 'teej'], 'Settings names the festival a link opened'); await p.click('header [data-open=set]'); await p.selectOption('[data-k=fest]', 'auto'); await p.click('#set [data-close]'); assert.equal(await shown(), 'auto');
  },
  /* left alone, the game follows the date */
  async calendar(b) {
    for (const [day, id, label] of [['2026-12-25', 'christmas', 'Merry Christmas'], ['2027-01-10', 'kites', 'Sankranti'], ['2027-02-20', 'holi', 'Holi'], ['2027-05-09', 'kites', 'Happy Akha Teej'], ['2027-07-10', 'teej', 'Teej'], ['2027-10-09', 'dussehra', 'Happy Dussehra'], ['2027-10-29', 'diwali', 'Happy Diwali']]) { const c = await b.newContext(), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(t => { const D = Date; window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; }, +new Date(day + 'T12:00:00')); await p.goto(url); await p.waitForSelector('body[data-screen=menu]', { timeout: 30000 }); assert.deepEqual(await p.evaluate(() => [document.body.dataset.fest, document.getElementById('fest').textContent]), [id, label], day); await c.close(); }
  },
  async menus(b) {
    await Promise.all([[1366, 768], [390, 844], [844, 390], [320, 568]].map(async ([width, height]) => {
      const p = await open(b, { viewport: { width, height }, ...(width < 900 ? { hasTouch: true, isMobile: true } : {}) }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('menu').scrollWidth <= document.body.clientWidth), `menu overflows at ${width}`);
      assert.ok(!await p.isVisible('#endless') && !await p.isVisible('#arms'), 'a first visit shows one button'); assert.ok(await p.evaluate(() => document.getElementById('menu').innerText.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length) <= 8, 'the first screen stays quiet');
      for (const s of ['#run', '#levels button:first-child .tag', '#levels button:last-child', 'header [data-open=set]', '.back']) { const r = await p.locator(s).boundingBox(); assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width + 1 && r.y + r.height <= height + 1, `${s} is off screen at ${width}x${height}`); }
      await p.click('[data-open=how]'); await p.keyboard.press('Escape'); assert.ok(!await p.isVisible('#how')); await p.click('header [data-open=set]'); await p.locator('[data-k=motion]').uncheck(); await p.click('#set [data-close]'); assert.equal(await p.evaluate(() => __run.opt.motion), false);
      assert.equal(await p.evaluate(async () => (await fetch('classic/')).status), 200);
      await p.click('#run'); await p.waitForTimeout(400); await p.evaluate(() => { const g = __run.game, e = g.level.end; Object.assign(g.p, { x: e.x, y: e.y, z: e.z + 2, px: e.x, py: e.y, pz: e.z + 2 }); g.clock = 30; }); await p.waitForFunction(() => document.body.dataset.screen === 'done'); assert.ok(await p.isVisible('#next')); await p.waitForTimeout(1100); await p.click('#home');
      await p.reload(); await p.waitForSelector('body[data-screen=menu]'); assert.match(await p.getAttribute('#levels button', 'aria-label'), /best 0:[23]\d\.\d\d/, 'the best time is saved'); assert.ok(!await p.isDisabled('#run'), 'the next level opens');
      for (const s of ['#run', '#endless', '#arms', '#levels .tag']) { const r = await p.locator(s).boundingBox(); assert.ok(r && r.x >= 0 && r.y >= 0 && r.x + r.width <= width + 1 && r.y + r.height <= height + 1, `${s} is off screen at ${width}x${height}`); }
      await p.click('#levels button:last-child'); assert.ok(await p.isDisabled('#run')); assert.match(await p.textContent('#levels .tag'), /Finish The Stepwell first/, 'a locked level says why'); const g = await p.locator('#levels .tag').boundingBox(); assert.ok(g.x >= 0 && g.y >= 0 && g.x + g.width <= width + 1 && g.y + g.height <= height + 1, `the last name is cut off at ${width}x${height}`); await p.context().close();
    }));
  }
};
(async () => {
  const pick = process.argv[2]; const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  try { for (const k of pick ? [pick] : Object.keys(groups)) { await groups[k](b); console.log('ok', k); } assert.deepEqual(errors, []); } finally { await b.close(); }
})().catch(e => { console.error(String(e.message).slice(0, 700)); process.exit(1); });
