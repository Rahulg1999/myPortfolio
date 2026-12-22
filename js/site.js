(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const nav = $('navButton');
  const closeMenu = () => nav.setAttribute('aria-expanded','false');
  nav.onclick = () => nav.setAttribute('aria-expanded', nav.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', event => { if (!nav.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.getAttribute('aria-expanded') === 'true') {
      closeMenu(); nav.focus();
    }
  });
  // The drive has the whole screen. The logo button brings this bar back.
  const site = $('wdSite');
  function showBar(open){
    if (root.classList.contains('bar-open') === open) return;
    root.classList.toggle('bar-open', open);
    site.setAttribute('aria-expanded', String(open));
    if (open) document.querySelector('.identity').focus({preventScroll:true});
    else { closeMenu(); if (root.classList.contains('world')) $('wd').focus({preventScroll:true}); }
  }
  site.onclick = () => showBar(!root.classList.contains('bar-open'));
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.sitebar,#wdSite')) showBar(false);
  });
  document.addEventListener('keydown', event => {
    if (!['Tab','Enter',' ','Shift'].includes(event.key)) showBar(false);
  });
  const time = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', hour:'numeric', minute:'2-digit', hour12:false});
  const tick = () => $('indiaTime').textContent = time.format(new Date());
  tick(); setInterval(tick, 15000);
  function updateNav(){
    root.classList.toggle('past', scrollY > 26);
    let current = location.hash;
    if (!root.classList.contains('immersive')) {
      current = '#home';
      for (const id of ['about','experience','projects','contact']) {
        if ($(id).getBoundingClientRect().top < 140) current = '#' + id;
      }
    }
    for(const link of document.querySelectorAll('#navigation a')){
      if(link.hash === current && !root.classList.contains('immersive')) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', updateNav, {passive:true});
  // The loading picture draws in a worker. Building the city keeps this thread
  // busy, and the drawing must not stop while it does.
  let picture = null;
  function startPicture(){
    const box = $('wdLoad'), text = $('wdStage'), canvas = $('wdBuild');
    let finish, stopped = false, view = null, worker = null, last = 0;
    const done = new Promise(resolve => finish = resolve);
    const size = () => ({w:box.clientWidth || innerWidth, h:box.clientHeight || innerHeight, dpr:Math.min(devicePixelRatio || 1,2)});
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const queue = [];
    const send = m => {
      if (stopped) return;
      if (worker) worker.postMessage(m);
      else if (view) { if (m.stage) view.stage(m.stage,m.label); else { canvas.width = m.w*m.dpr; canvas.height = m.h*m.dpr; view.size(m.w,m.h,m.dpr); } }
      else queue.push(m);
    };
    const resize = () => send(size());
    addEventListener('resize',resize);
    if (canvas.transferControlToOffscreen && window.Worker){
      try {
        const surface = canvas.transferControlToOffscreen();
        worker = new Worker('js/blueprint.js',{type:'module'});
        worker.onmessage = finish; worker.onerror = () => { box.classList.remove('drawing'); finish(); };
        worker.postMessage({canvas:surface,still,font:new URL('assets/fonts/dm-sans.woff2',location.href).href,...size()},[surface]);
      } catch { worker = null; finish(); }
    } else import('./blueprint.js').then(({createScene}) => {
      if (stopped) return;
      view = createScene(canvas.getContext('2d')); view.still(still);
      send(size()); queue.forEach(send);
      const loop = now => { if (!view) return; if (view.frame(now)) finish(); last = requestAnimationFrame(loop); };
      last = requestAnimationFrame(loop);
    }).catch(finish);
    box.classList.add('drawing');
    return {
      stage(value,label){ if (label) text.textContent = label; send({stage:value,label}); },
      stop(){
        stopped = true;
        removeEventListener('resize',resize);
        worker?.terminate();
        cancelAnimationFrame(last);
        view = null;
        finish();
      },
      async end(){
        this.stage(1,'Ready to drive');
        await Promise.race([done,new Promise(r => setTimeout(r,4000))]);
        $('wd').classList.add('built');
        setTimeout(() => this.stop(),1000);
      }
    };
  }
  let loading;
  async function build(){
    picture ||= startPicture();
    RG.stage = (value,label) => picture.stage(value,label);
    RG.stage(.10,'Surveying the pink city');
    const [THREE, {createWorld}] = await Promise.all([import('three'), import('./world.js')]);
    const renderer = new THREE.WebGLRenderer({canvas:$('gl'), antialias:true, powerPreference:'high-performance'});
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    try { return await createWorld(renderer, RG); }
    catch (error) { renderer.dispose(); throw error; }
  }
  function fallback(){
    picture?.stop();
    if (location.hash !== '#world') return;
    $('unsupported').hidden = false;
    $('wd').hidden = $('gl').hidden = $('os').hidden = true;
    RG.worldApi?.pause();
    root.classList.remove('immersive','world');
    $('portfolio').inert = false;
  }
  $('gl').addEventListener('webglcontextlost', fallback);
  let portfolioY = 0;
  try { portfolioY = Number(sessionStorage.getItem('rg-portfolio-y')) || 0; } catch {}
  function updateProgress(){
    try {
      if(localStorage.getItem('rg-visited')){
        $('playLabel').textContent = 'Resume game';
        document.querySelector('.world-link').textContent = 'Resume game';
      }
      const run = JSON.parse(localStorage.getItem('rg-delivery-v1'));
      document.querySelector('#firearrest a[href="#world"]').textContent =
        run?.stage > 0 ? 'Continue driving ↗' : 'Drive the offline mission ↗';
    } catch {}
  }
  async function route(event){
    const [view, app] = location.hash.split('/');
    const world = view === '#world', phone = view === '#phone';
    const wasImmersive = root.classList.contains('immersive');
    closeMenu(); showBar(false);
    $('unsupported').hidden = true;
    if (!world && picture && !$('wd').classList.contains('built')) {
      picture.stop();
      $('wdLoad').classList.remove('drawing');
    }
    if (!world && RG.worldApi?.running) RG.worldApi.pause();
    // A hash-only switch keeps the reading position, including midway through a case.
    if (event?.type === 'hashchange' && !wasImmersive && (world || phone)) {
      portfolioY = scrollY;
      try { sessionStorage.setItem('rg-portfolio-y', portfolioY); } catch {}
    }
    if (wasImmersive) RG.closePhone();
    root.classList.toggle('world', world);
    root.classList.toggle('immersive', phone || world);
    $('os').hidden = !(world || phone);
    $('portfolio').inert = world || phone;
    $('wd').hidden = $('gl').hidden = !world;
    // Restore the page behind the phone or drive without scrolling through unrelated sections.
    if(location.hash === '#portfolio'){
      if(portfolioY > 0) scrollTo({top:portfolioY, behavior:'instant'});
      else $('about').scrollIntoView({behavior:'instant'});
    }
    if (wasImmersive && !world && !phone && view !== '#portfolio' && view) {
      $(view.slice(1))?.scrollIntoView({behavior:'instant'});
    }
    updateProgress();
    updateNav();
    if(phone) {
      if (!app) $('os').focus({preventScroll:true});
      RG.showPhone();
      if (app === 'store' || app === 'folder') RG.openSheet(app);
      else if (Object.hasOwn(RG.APPS,app)) RG.openApp(app, document.querySelector('.app[data-app="'+app+'"]'));
    }
    if(world){
      try {
        RG.worldApi = await (loading ||= build());
        if(location.hash !== '#world') return;
        const first = !$('wd').classList.contains('built');
        RG.worldApi.start();
        if (first && picture){
          // Let the first frames compile and draw behind the picture.
          const deadline = performance.now() + 5000;
          while (RG.worldApi.running && RG.worldApi.debug.frames < 3 && performance.now() < deadline) await new Promise(r => setTimeout(r,60));
          await picture.end();
          if(location.hash !== '#world') return;
        }
        $('wd').focus({preventScroll:true});
        try { localStorage.setItem('rg-visited','1'); } catch {}
      } catch (error) { loading = null; console.warn('3D view unavailable',error); fallback(); }
    }
  }
  addEventListener('hashchange', route);
  addEventListener('pagehide', () => RG.worldApi?.pause());
  addEventListener('pageshow', e => { if (e.persisted) route(); });
  route();
})();
