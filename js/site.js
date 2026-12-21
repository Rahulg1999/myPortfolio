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
  let loading;
  async function build(){
    const [THREE, {createWorld}] = await Promise.all([import('three'), import('./world.js')]);
    const renderer = new THREE.WebGLRenderer({canvas:$('gl'), antialias:true, powerPreference:'high-performance'});
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    try { return await createWorld(renderer, RG); }
    catch (error) { renderer.dispose(); throw error; }
  }
  function fallback(){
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
    closeMenu();
    $('unsupported').hidden = true;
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
        RG.worldApi.start();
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
