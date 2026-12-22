// Run against the same local preview and Playwright installation as journeys.cjs.
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const output = process.env.OUTPUT || '/tmp/neon-qa';
const url = new URL('game/classic/',process.env.URL || 'http://127.0.0.1:8173/').href;
mkdirSync(output,{recursive:true});
const errors = [];
async function open(browser, options){
  const p = await browser.newPage(options);
  p.setDefaultTimeout(45000);
  p.on('pageerror',e => { errors.push(e.message); console.error(e.message); });
  p.on('console',m => { if (m.type()==='error') errors.push(m.text().slice(0,250)); });
  p.on('response',r => { if (r.status()>=400) errors.push(r.url()); });
  await p.goto(url);
  await p.waitForSelector('#play:enabled');
  return p;
}
async function snap(p,name){
  await p.waitForTimeout(600);
  await p.screenshot({path:output+'/'+name+'.jpg',quality:90,scale:'css'});
}
async function desktop(browser){
  const p = await open(browser,{viewport:{width:1366,height:768}});
  await snap(p,'lobby');
  await p.click('[data-view=deploy]');
  await snap(p,'deploy');
  assert.equal(await p.locator('#mapList .mapCard[aria-pressed=true]').count(),1);
  assert.equal(await p.locator('#mapList canvas').evaluateAll(cards =>
    new Set(cards.map(cv => cv.toDataURL())).size),5);
  assert.ok(await p.locator('#mapList .mapCard h3').evaluateAll(names =>
    names.every(el => Number(getComputedStyle(el).color.match(/\d+/)[0]) > 150)));
  assert.ok(await p.locator('#mapList .lockTag').evaluateAll(tags =>
    tags.every(el => /^Lv \d+ · [\d,]+ cr$/.test(el.textContent))));
  await p.click('[data-view=settings]');
  await p.evaluate(()=>{
    for (const [id,value] of Object.entries({volR:31,sens:36,fovR:81,musicVol:42,hudOpacity:87,bloomR:0})){
      $(id).value = value;
      $(id).dispatchEvent(new Event('input'));
    }
  });
  await p.click('#motionT');
  await p.click('#lensT');
  await p.click('#adaptT');
  await p.reload();
  await p.waitForSelector('#play:enabled');
  assert.deepEqual(await p.evaluate(()=>[OPT.volume,CFG.fov,MUSIC.vol,OPT.hudOpacity,matFinal.uniforms.bloom.value,
    $('sens').value,OPT.motion,matFinal.uniforms.lens.value,OPT.adaptive]),[.31,81,.42,.87,0,'36',false,0,false]);
  await p.click('[data-view=settings]');
  await snap(p,'settings');
  await p.click('#adaptT');
  await p.evaluate(()=>{ $('bloomR').value=78; $('bloomR').dispatchEvent(new Event('input')); });
  await p.click('[data-view=home]');
  await p.fill('#homeNameInput','Test Runner');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(()=>playerName),'Test Runner');
  await p.click('#play');
  await p.waitForFunction(()=>state==='play' && enemies.length>0);
  assert.equal(await p.isVisible('#mpTimerUnit'),false);
  await snap(p,'run');
  await p.evaluate(()=>pause());
  await p.click('#pauseSettings');
  await p.click('#resumeNav');
  await p.waitForFunction(()=>state==='play');
  const seed=await p.evaluate(()=>{
    P.score=420;
    startEvent('blackout');
    die();
    return runSeed;
  });
  await snap(p,'result');
  assert.equal(await p.innerText('#resultScoreLabel').then(s=>s.toLowerCase()),'new zone best');
  await p.click('#retryLayout');
  assert.deepEqual(await p.evaluate(()=>[runSeed,EV.mul.radar,P.score,EVENT.kind,state]),[seed,1,0,null,'play']);
  await p.evaluate(()=>{ die(); });
  await p.click('#again');
  assert.notEqual(await p.evaluate(()=>runSeed),seed);
  // Accelerate only the long progression in this isolated browser profile.
  const checks=await p.evaluate(()=>{
    const result=[];
    for(const key of Object.keys(MAPS)){
      runSeed=42; currentMap=key; buildMapWorld();
      loadout=[null,'rail','pulse'];
      PROFILE.upgrades.reserve=2;
      resetGame();
      const [x,z]=MAPS[key].spawn;
      navSweep(...MAPS[key].extraction);
      result.push([camera.position.x===x && camera.position.z===z, !hitsWall(x,z,.85,P.feetY),
        navCost(x,z)<1e6, Math.abs(floorAt(...MAPS[key].extraction)-padPos.y)<2.5,
        P.slotIdx===1 && P.weapon==='rail' && gunModels.rail.visible && !gunModels.pulse.visible,
        P.ammoIn.pulse===magSize('pulse')]);
    }
    wave=9;startWave();
    pause(); update(.05);
    result.push([pendingBoss?.delay===2.2]);
    return result;
  });
  console.log('Arena and boss checks',JSON.stringify(checks));
  assert(checks.flat().every(Boolean));
  await p.click('#resume');
  await p.waitForFunction(()=>BOSS.active?.tier.cores===5 && bossCores.childElementCount===5);
  await snap(p,'sovereign');
  await p.evaluate(()=>{win();});
  await p.reload();await p.waitForSelector('#play:enabled');
  await p.click('[data-view=records]');
  assert.equal(await p.textContent('#rRuns'),'3');
  assert.equal(await p.textContent('#rExt'),'1');
  assert.equal(await p.textContent('#rWave'),'10');
  assert.equal(await p.evaluate(()=>frameErrors),0);
  await p.close();
}
async function touch(browser){
  const p=await open(browser,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  assert.deepEqual(await p.evaluate(()=>[OPT.motion,OPT.shake,matFinal.uniforms.lens.value]),[false,false,0]);
  await snap(p,'mobile');
  await p.setViewportSize({width:844,height:390});
  await p.tap('#play');
  await p.waitForSelector('#tui.on');
  await snap(p,'landscape');
  await p.setViewportSize({width:568,height:320});
  await p.tap('#tui .duck');
  assert(await p.evaluate(()=>P.crouchLock));
  await p.tap('#tui .dash');
  await p.waitForFunction(()=>P.dashCool>0);
  await p.tap('#tui .pause');
  await p.tap('#resume');
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>state==='pause');
  await p.setViewportSize({width:844,height:390});
  await p.tap('#resume');
  assert.deepEqual(await p.evaluate(()=>[frameErrors,!!document.pointerLockElement,state]),[0,false,'play']);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome'});
  try{
    for (const test of [desktop,touch]) if (!process.argv[2]||process.argv.includes(test.name)) await test(browser);
    assert.deepEqual(errors,[]);
    console.log('Neon Runner checks passed');
  }finally{ await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
