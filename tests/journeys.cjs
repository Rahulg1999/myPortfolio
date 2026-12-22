// Run against a static preview. See README for the Playwright setup.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const out = process.env.OUTPUT || '/tmp/rahul-os';
const url = process.env.URL || 'http://127.0.0.1:8173/';
mkdirSync(out, {recursive:true});
const errors = [];
const snap = (page, label) => page.screenshot({path:out+'/'+label+'.jpg',quality:88});
const playing = page => page.waitForFunction(() => window.RG?.worldApi?.running &&
  document.querySelector('#wd').classList.contains('built') && document.querySelector('#checkpoint').textContent,undefined,{timeout:60000});
const position = page => page.evaluate(() => RG.worldApi.pos);
const setup = async (browser, width, height, options = {}, noWebGL = false) => {
  const page = await browser.newPage({viewport:{width,height}, ...options});
  page.setDefaultTimeout(25000);
  page.on('pageerror', e => {errors.push(String(e)); console.error(e);});
  page.on('console', m=>{
    if (noWebGL && m.text().includes('Error creating WebGL context')) return;
    if (m.type()==='error' && /WebGL|GL_INVALID|SHADER_ERROR/i.test(m.text())) errors.push(m.text().slice(0,300));
  });
  page.on('response', r => {if(r.status() >= 400) errors.push(r.url());});
  return page;
};
async function followSection(page, selector, smooth = true){
  const link = page.locator(selector).first();
  const hash = await link.getAttribute('href');
  const start = await page.evaluate(()=>{
    window.scrollSamples = [];
    window.onscroll = () => window.scrollSamples.push(scrollY);
    return scrollY;
  });
  await link.click();
  await page.waitForFunction(hash=>{
    if (location.hash !== hash) return false;
    const top = document.querySelector(hash).getBoundingClientRect().top;
    const bar = document.querySelector('.sitebar').getBoundingClientRect().bottom;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    return hash === '#home' ? scrollY <= 1 :
      top >= bar - 1 && (top <= bar + 1 || (atEnd && top < innerHeight));
  },hash,{timeout:5000});
  const movedInSteps = await page.evaluate(start=>{
    window.onscroll = null;
    return window.scrollSamples.some(y => y > Math.min(start,scrollY)+2 && y < Math.max(start,scrollY)-2);
  },start);
  assert.equal(movedInSteps,smooth,'scroll motion for '+hash);
}
async function recruiter(browser){
  const p = await setup(browser,1440,900);
  await p.goto(url);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(1200);
  console.log('Home timing (ms)',await p.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    return {dcl:Math.round(n.domContentLoadedEventEnd), load:Math.round(n.loadEventEnd),
      paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime};
  }));
  await snap(p,'home');
  for(const link of ['.read','a[href="#about"]','a[href="#experience"]','a[href="#projects"]','.talk']){
    await followSection(p,link);
    await p.waitForTimeout(850);
    await snap(p,p.url().split('#')[1]);
  }
  assert.equal(await p.locator('.p-listings a[target]').count(),16);
  assert.equal(await p.locator('#contact a[href^="mailto:"]').count(),1);
  await followSection(p,'footer a[href="#home"]');
  const download = p.waitForEvent('download');
  await p.click('.cv');
  assert.equal((await download).suggestedFilename(),'Rahul-Gupta-CV.pdf');
  for(const id of ['firearrest','sublime-hr','poswave-people','funnel-crm','weweed']){
    await p.locator('#'+id+' .p-gallery button').click();
    await p.keyboard.press('ArrowRight');
    assert.match(await p.locator('.p-viewer strong').textContent(), /2 \/ /);
    await p.keyboard.press('Escape');
  }
  for (let i = 0; i < 3; i++) await p.click('.p-ticket button');
  assert.match(await p.locator('.p-receipt').textContent(),/Synced/);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/world\.js|three\.js|\.glb/.test(r.name)).length),0);
  await followSection(p,'.identity');
  for (const [width,height] of [[320,640],[390,844],[768,1024],[844,390],[1024,768],[1366,768]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(350);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'overflow '+width);
    await snap(p,'home-'+width);
  }
  await p.close();
  console.log('Recruiter and responsive checks passed');
}
async function sky(browser){
  const p = await setup(browser,390,844,{hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await p.goto(url);
  assert.match(await p.textContent('.role-line'),/Flutter Developer & Mobile Lead/);
  assert.equal(await p.getAttribute('.read','href'),'#projects');
  await p.tap('#inspectUI');
  for (const name of ['Stack','Column','ListTile']) {
    await p.locator('.widget-choices button').filter({hasText:new RegExp('^'+name)}).tap();
    assert((await p.textContent('.snippets pre:visible')).startsWith(name+'('));
  }
  await snap(p,'inspect-mobile');
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#inspectUI','aria-expanded'),'false');
  for(const slug of ['firearrest','sublime-hr','clockedin']){
    await followSection(p,'.skills a[href="#'+slug+'"]',false);
    await followSection(p,'.identity',false);
  }
  assert.equal(await p.getAttribute('.twilight','src'), null);
  await p.tap('#skySwitch');
  await p.waitForSelector('#skySwitch[aria-pressed="true"]');
  assert(await p.evaluate(() => document.querySelector('.twilight').naturalWidth > 0));
  assert.equal(await p.evaluate(() => document.querySelector('.meteor').getAnimations().filter(a => a.animationName).length),0);
  await snap(p,'night-mobile');
  await p.reload();
  await p.waitForSelector('html.night');
  await p.tap('#navButton');
  await followSection(p,'#navigation a[href="#about"]',false);
  await followSection(p,'.identity',false);
  await p.focus('#skySwitch');
  await p.keyboard.press('Space');
  await p.waitForSelector('#skySwitch[aria-pressed="false"]');
  await p.reload();
  assert.equal(await p.getAttribute('.twilight','src'),null);
  await p.close();
  console.log('Day and night artwork, touch, keyboard, saved preference and reduced motion passed');
}
async function missions(browser){
  const p=await setup(browser,1280,800);
  await p.goto(url);
  const start=Date.now();
  await p.click('.drive');
  await playing(p);
  console.log('Ready from click (ms)',Date.now()-start);
  await p.waitForTimeout(700);
  await snap(p,'start');
  await p.click('#guide');
  const metric = await p.evaluate(async () => {
    const start=performance.now(), base=RG.worldApi.debug.frames;
    await new Promise(resolve=>setTimeout(resolve,6000));
    return {fps:Math.round(1000*(RG.worldApi.debug.frames-base)/(performance.now()-start)), quality:RG.worldApi.quality};
  });
  console.log('First six seconds',metric);
  await p.waitForFunction(()=>document.querySelector('#checkpoint').textContent.includes('1/3'));
  await p.click('#guide');
  await snap(p,'queue');
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rg-delivery-v1')));
  assert.equal((await data()).sent,0);
  await p.reload();
  await playing(p);
  assert((await data()).collected.length > 0);
  for (let stage=1;stage<=3;stage++){
    await p.click('#guide');
    await p.waitForSelector('#finish[open]',{timeout:50000});
    await snap(p,'complete-'+stage);
    const d=await data();
    assert.equal(d.stage,stage);
    assert.equal(d.sent,3);
    if (stage===1){
      const last=await position(p);
      await p.click('#caseLink');
      await p.waitForFunction(()=>!RG.worldApi.running && location.hash==='#firearrest');
      assert(await p.evaluate(()=>document.querySelector('#firearrest').getBoundingClientRect().top>=50));
      await snap(p,'case');
      await p.goBack();
      await playing(p);
      const resumed=await position(p);
      assert(Math.hypot(last.x-resumed.x,last.z-resumed.z)<3);
      await p.goForward();
      await p.waitForFunction(()=>!RG.worldApi.running);
      await p.click('.world-link');
      await playing(p);
    } else {
      assert.equal(new Set(d.received).size,2);
      assert.equal(d.pending.length,0);
      await p.click('#continue');
    }
  }
  await p.click('#wdHome');
  await p.waitForSelector('#os .home');
  await p.click('#exploreBtn');
  await playing(p);
  await p.click('#wdMapBtn');
  await snap(p,'map');
  await p.click('.wd-pin[data-id=mail]');
  await p.waitForFunction(()=>document.querySelector('#wdCardT').textContent==='Say hi.');
  const best = (await data()).best;
  const discoveries = await p.evaluate(()=>localStorage.getItem('rg-found'));
  await p.click('#wdMapBtn');
  await p.click('#replayMissions');
  await p.waitForFunction(()=>document.querySelector('#checkpoint').textContent.includes('0/3'));
  assert.equal((await data()).best,best);
  assert.equal((await data()).sent,0);
  assert.equal(await p.evaluate(()=>localStorage.getItem('rg-found')),discoveries);
  await p.click('#wdSite');
  await p.click('.identity');
  await p.reload();
  assert.match(await p.textContent('#playLabel'),/Resume/);
  await p.close();
  console.log('Queue reload, three missions, history, returning visitor and map passed');
}
async function run(){
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for(const scenario of [recruiter,sky,missions,driving,mobile,phone,landmarks,fallback,graphics]){
      if (!process.argv[2] || process.argv.slice(2).includes(scenario.name)) await scenario(browser);
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});

async function driving(browser){
  const p=await setup(browser,1280,800);
  await p.goto(url+'#world');
  await playing(p);
  const waitFor=fn=>p.waitForFunction(fn,undefined,{timeout:6000});
  const keys=p.keyboard;
  assert.equal((await position(p)).overview,false);
  await p.click('#wd [data-snd]');
  assert(await p.evaluate(()=>!SFX.muted));
  await keys.press('g');
  await p.waitForSelector('#wdGarage');
  await p.click('#wdMusic');
  assert(await p.evaluate(()=>!SFX.music && !SFX.muted));
  await p.click('#wdMusic');
  assert(await p.evaluate(()=>SFX.music && !SFX.muted));
  assert.equal(await p.locator('#gRide button:enabled').count(),2);
  await p.locator('#gRide button:enabled').nth(1).click();
  await p.locator('#gPaint button').nth(1).click();
  await snap(p,'garage');
  await p.click('[data-gclose]');
  await p.reload();
  await playing(p);
  assert.equal((await position(p)).ride,'racer');
  await keys.down('w');
  await waitFor(()=>RG.worldApi.pos.vf>16);
  await keys.up('w');
  await p.evaluate(()=>{
    window.reverseFrames=[];
    requestAnimationFrame(function sample(){
      const {camera}=RG.worldApi.debug, {x,z}=RG.worldApi.pos;
      reverseFrames.push([Math.hypot(camera.position.x-x,camera.position.z-z),camera.rotation.x]);
      if(reverseFrames.length<300 && RG.worldApi.pos.vf>=-2) requestAnimationFrame(sample);
    });
  });
  await keys.down('s');
  await waitFor(()=>RG.worldApi.pos.vf< -3);
  assert(await p.evaluate(()=>reverseFrames.length>1 && reverseFrames.every(([distance,pitch],i)=>
    distance>12 && (!i || Math.abs(pitch-reverseFrames[i-1][1])<.1))), 'stable rear camera while braking and reversing');
  await keys.up('s');
  await keys.press('r');
  await keys.down('w');
  await keys.down('Shift');
  await waitFor(()=>RG.worldApi.pos.boost && RG.worldApi.pos.vf>22);
  await keys.down('e'); await keys.down('a');
  await waitFor(()=>RG.worldApi.pos.drift && Math.abs(RG.worldApi.pos.slip)>4);
  for(const key of ['w','a','e','Shift'])await keys.up(key);
  await keys.press('r');
  await keys.press('Space');
  await waitFor(()=>RG.worldApi.pos.y>1);
  await snap(p,'jump');
  await waitFor(()=>RG.worldApi.pos.y<0.1);
  await p.evaluate(()=>RG.worldApi.jump(0,110,Math.PI));
  await keys.down('w');
  await waitFor(()=>RG.worldApi.pos.impactCount>0);
  assert((await position(p)).z<132);
  await keys.up('w');
  await keys.press('r');
  const {x,z}=await position(p);
  assert(Math.abs(x)<0.1 && Math.abs(z-120)<0.1);
  await p.click('#wdCamera');
  assert.equal((await position(p)).overview,true);
  await p.click('#wdReset');
  assert.equal((await position(p)).overview,false);
  // Night is shared with the homepage and survives a reload.
  await p.keyboard.press('n');
  await p.waitForSelector('#wdNight[aria-pressed="true"]');
  assert.equal(await p.evaluate(()=>RG.worldApi.night),true);
  await p.reload();
  await playing(p);
  assert.equal(await p.evaluate(()=>RG.worldApi.night),true);
  await p.click('#wdNight');
  assert.equal(await p.evaluate(()=>localStorage.getItem('rg-night')),'0');
  // The logo button brings the site bar back, and driving puts it away.
  await p.click('#wdSite');
  await p.waitForSelector('.sitebar',{state:'visible'});
  await p.keyboard.press('w');
  await p.waitForSelector('.sitebar',{state:'hidden'});
  await p.close();
  console.log('Garage, acceleration, brake, reverse, boost, drift, jump, landing, impact, reset and camera passed');
}
async function mobile(browser){
  const p=await setup(browser,390,844,{hasTouch:true,isMobile:true});
  await p.goto(url);
  await followSection(p,'.read');
  await followSection(p,'.identity');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.tap('#navButton');
  await followSection(p,'#navigation a[href="#projects"]',false);
  await p.waitForSelector('#firearrest .p-actions a[href="#world"]');
  await p.tap('#firearrest .p-actions a[href="#world"]');
  await playing(p);
  assert.equal((await position(p)).overview,false);
  assert(await p.evaluate(()=>RG.worldApi.debug.camera.position.y<10));
  await snap(p,'touch');
  const joy=await p.locator('#wdJoy').boundingBox();
  const point={x:joy.x+joy.width/2,y:joy.y+6};
  const touch=await p.context().newCDPSession(p);
  const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',[point]);
  await p.waitForFunction(()=>RG.worldApi.pos.vf>6);
  const boost=await p.locator('#wdBoost').boundingBox();
  await send('touchStart',[point,{x:boost.x+20,y:boost.y+20}]);
  await p.waitForFunction(()=>RG.worldApi.pos.boost);
  await send('touchEnd',[]);
  await p.tap('#wdJump');
  await p.waitForFunction(()=>RG.worldApi.pos.y>0.5);
  await p.tap('#wdMenu');
  await p.tap('#wdMapBtn');
  assert.equal(await p.locator('#destinations button').count(),12);
  await p.locator('#destinations button').last().scrollIntoViewIfNeeded();
  await p.locator('#destinations button').first().scrollIntoViewIfNeeded();
  await snap(p,'mobile-map');
  await p.tap('[data-wdclose]');
  await p.setViewportSize({width:844,height:390});
  await p.waitForTimeout(500);
  await snap(p,'landscape');
  await p.tap('#wdMenu');
  await p.tap('#wdGarageBtn');
  await p.waitForFunction(()=>RG.worldApi.debug.camera.fov===44);
  await snap(p,'garage-landscape');
  await p.tap('[data-gclose]');
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(500);
  // The drive hides the site bar until the logo button asks for it.
  assert.equal(await p.locator('.sitebar').isVisible(),false);
  await p.tap('#wdSite');
  await p.tap('.identity');
  await p.tap('.hero-tools a');
  await p.waitForSelector('#phoneHome');
  await p.tap('#island');
  await p.tap('#airBtn');
  await p.waitForFunction(()=>document.querySelector('#os').classList.contains('online'));
  await p.tap('#replay');
  await p.waitForSelector('#home');
  await p.close();
  console.log('Mobile menu, reduced motion, joystick, multi-touch boost, jump, map, rotation and phone passed');
}
async function phone(browser){
  const p=await setup(browser,390,844,{hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'#phone');
  for(const app of ['fa','hr','ci','pw','ww','se','cr','rp','nr']){
    await p.tap('.app[data-app="'+app+'"]');
    await p.tap('[data-to=axGet]');
    await p.tap('.ax-back');
    await p.waitForSelector('#appWin',{state:'hidden'});
  }
  await p.tap('#storeBtn');
  await p.waitForSelector('#store');
  assert.equal(await p.locator('#store .get').count(),16);
  await p.goBack();
  await p.tap('.app[data-app="fa"]');
  await p.tap('.ax-back');
  await p.waitForSelector('#appWin',{state:'hidden'});
  await p.goForward();
  await p.tap('.ax-row[href="#firearrest"]');
  await p.waitForSelector('#firearrest');
  assert(await p.evaluate(()=>document.querySelector('#firearrest').getBoundingClientRect().top>=50));
  await p.close();
  console.log('Phone apps, store, history and case links passed');
}
async function fallback(browser){
  const p=await setup(browser,390,844,{},true);
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.includes('webgl') ? null : original.call(this,type,...args);
    };
  });
  await p.goto(url+'#world');
  await p.waitForSelector('#unsupported');
  await p.click('#unsupported a[href="#firearrest"]');
  await p.waitForSelector('#firearrest');
  await snap(p,'fallback');
  await p.close();
  console.log('WebGL fallback passed');
}

async function landmarks(browser){
  const p=await setup(browser,1280,800);
  await p.goto(url+'#world');
  await playing(p);
  await p.keyboard.press('m');
  await p.click('[aria-controls="landmarks"]');
  assert.equal(await p.locator('#landmarks button').count(),4);
  await snap(p,'landmarks');
  await p.click('#landmarks [data-id=hawa]');
  for(const name of ['Hawa Mahal','Jantar Mantar','Amber Fort','Jal Mahal']){
    await p.waitForFunction(name=>!RG.worldApi.pos.target && !document.querySelector('#wdCard').hidden &&
      document.querySelector('#wdCardT').textContent===name,name);
    const id=name.split(' ')[0];
    await p.waitForTimeout(1550);
    await snap(p,'tour-'+id);
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(420);
    await snap(p,'tour-mobile'+id);
    await p.setViewportSize({width:1280,height:800});
    if(id!=='Jal') await p.click('#wdCard [data-primary]');
  }
  await p.reload();
  await playing(p);
  await p.keyboard.press('m');
  await p.click('[aria-controls="landmarks"]');
  assert.match(await p.textContent('#mapCount'),/4 \/ 4/);
  await p.click('[aria-controls="destinations"]');
  assert.match(await p.textContent('#mapCount'),/\/ 12/);
  await p.close();
  console.log('Four Jaipur landmarks, scenic tour, separate progress and persistence passed');
}

async function graphics(browser){
  const p = await setup(browser,1440,900,{deviceScaleFactor:2});
  await p.goto(url+'?source=test&quality=max#world');
  await playing(p);
  await p.waitForFunction(()=>RG.worldApi.quality.fps > 0);
  const status = () => p.evaluate(()=>{
    const {mode,tier,dpr,effects} = RG.worldApi.quality;
    const {width,height} = document.querySelector('#gl');
    return {mode,tier,dpr,effects,width,height};
  });
  const full = {mode:'max',tier:0,dpr:2,effects:true,width:2880,height:1800};
  assert.deepEqual(await status(),full);
  assert.equal(await p.evaluate(()=>localStorage.getItem('rg-graphics')),null);
  await p.keyboard.press('g');
  await p.waitForTimeout(1000);
  await snap(p,'max-garage');
  assert.equal(await p.isVisible('.wd-top'),false);
  assert.match(await p.textContent('#wdStats'),/2880×1800 .*FPS .*FX on/);
  await p.click('#wdMeter');
  assert.equal(await p.getAttribute('#wdMeter','aria-pressed'),'false');
  await p.click('#wdMeter');
  await p.click('#wdQuality [value=auto]');
  assert.equal((await status()).mode,'auto');
  assert.equal(new URL(p.url()).search,'?source=test');
  await p.click('#wdQuality [value=max]');
  await p.click('[data-gclose]');
  await p.reload();
  await playing(p);
  assert.deepEqual(await status(),full);
  await p.waitForTimeout(1500);
  assert.equal(await p.isVisible('#wdFps'),true);
  await snap(p,'max-drive');
  await p.setViewportSize({width:1280,height:800});
  await p.waitForFunction(()=>document.querySelector('#gl').width===2560);
  assert.equal((await status()).tier,0);
  await p.setViewportSize({width:768,height:1024});
  await p.keyboard.press('g');
  await p.waitForTimeout(700);
  assert.equal(await p.isVisible('.wd-top'),false);
  assert(await p.locator('.wd-gar-in').evaluate(panel=>panel.scrollWidth <= panel.clientWidth));
  await snap(p,'tablet-garage');
  await p.click('#wdQuality [value=auto]');
  assert.equal(await p.evaluate(()=>localStorage.getItem('rg-graphics')),'auto');
  await p.close();
  console.log('Retina Max, effects, FPS, responsive resizing and graphics preferences passed');
}
