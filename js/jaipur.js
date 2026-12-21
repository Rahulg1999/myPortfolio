(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('skySwitch');
  const night = document.querySelector('#home .twilight');
  const key = 'rg-night';
  let loading;

  // Only download the second illustration on intent or a returning night visit.
  function prepare(){
    if (!loading) {
      night.src = 'assets/jaipur-night.webp';
      loading = night.decode().then(() => true, () => {
        loading = null;
        return false;
      });
    }
    return loading;
  }
  async function selectNight(on){
    if (on) {
      toggle.setAttribute('aria-busy','true');
      const ready = await prepare();
      toggle.removeAttribute('aria-busy');
      if (!ready) {
        toggle.title = 'Night view unavailable. Try again';
        return;
      }
    }
    root.classList.toggle('night',on);
    toggle.setAttribute('aria-pressed',String(on));
    toggle.title = on ? 'See Jaipur by day' : 'See Jaipur at night';
    try { localStorage.setItem(key,on ? '1' : '0'); } catch {}
  }
  toggle.hidden = false;
  toggle.addEventListener('pointerenter',prepare);
  toggle.addEventListener('focus',prepare);
  toggle.addEventListener('click',() => selectNight(!root.classList.contains('night')));
  try { if (localStorage.getItem(key) === '1') selectNight(true); } catch {}

  // Let the kites follow the breeze. No render loop or device sensors.
  const home = document.getElementById('home');
  const wind = home.querySelector('.wind');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
  home.addEventListener('pointermove', event => {
    if (!motion.matches || root.classList.contains('night') || event.pointerType !== 'mouse') return;
    wind.style.translate = (event.clientX / innerWidth - .5) * 40 + 'px ' +
      (event.clientY / innerHeight - .5) * 24 + 'px';
  });
  home.addEventListener('pointerleave', () => wind.style.translate = '');
})();
