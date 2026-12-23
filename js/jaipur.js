(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('skySwitch');
  const night = document.querySelector('#home .twilight');
  const inspector = document.getElementById('inspectUI');
  const stage = inspector.closest('.device-stage');
  const widgets = stage.querySelector('.widget-choices');
  const examples = stage.querySelector('.snippets');
  const title = stage.querySelector('h2');
  const skills = stage.querySelector('.skills');
  inspector.hidden = false;
  inspector.addEventListener('click', () => {
    inspector.focus({preventScroll:true});
    const active = stage.classList.toggle('inspecting');
    inspector.setAttribute('aria-expanded', String(active));
    inspector.querySelector('span').textContent = active ? 'Done' : 'Inspect UI';
    title.firstChild.textContent = active ? 'Flutter widgets' : 'What I build';
    widgets.hidden = examples.hidden = !active;
    skills.hidden = active;
  });
  const choices = widgets.querySelectorAll('button');
  choices.forEach((button,index) => {
    button.addEventListener('click', () => {
      // WebKit does not focus buttons on pointer clicks. Keep Escape in the phone.
      button.focus({preventScroll:true});
      choices.forEach((choice,i) => {
        choice.setAttribute('aria-pressed', String(index === i));
        examples.children[i].hidden = index !== i;
      });
    });
  });
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !widgets.hidden) {
      inspector.click();
    }
  });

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
  async function selectNight(on,keep = true){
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
    if (keep) try { localStorage.setItem(key,on ? '1' : '0'); } catch {}
  }
  // The drive shares the same sky, so a change there shows here as well.
  if (window.RG) RG.syncNight = on => { if (on !== root.classList.contains('night')) selectNight(on); };
  // Sky shots look best in the dark. A visitor's own choice still wins, and this one is not saved.
  if (window.RG) RG.festiveNight = () => { try { if (localStorage.getItem(key) !== null) return; } catch {} selectNight(true,false); };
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
    wind.style.translate = (event.clientX / innerWidth - .5) * 12 + 'px ' +
      (event.clientY / innerHeight - .5) * 8 + 'px';
  });
  home.addEventListener('pointerleave', () => wind.style.translate = '');
})();
