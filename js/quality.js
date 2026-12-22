// Keep sampling separate from the physics clock. A slow frame is real GPU
// feedback even when we limit the amount of simulation time it advances.
export function graphicsProfile(mode, lite, width, height, density){
  const max = mode === 'max';
  const limit = max && !lite ? 6000000 : 3600000;
  const top = Math.min(density, lite && !max ? 1.5 : 2, Math.sqrt(limit / (width * height)));
  const levels = [top, 1.5, 1.25, 1, .85, .7, .6].filter((v,i) => !i || v < top - .001);
  let tier = max || top <= 1.5 ? 0 : 1;
  let good = 0, bad = 0, elapsed = 0, count = 0, slow = 0, fast = 0, warm = 3, cooldown = 0;
  function reset(){
    elapsed = count = slow = fast = good = bad = 0;
    warm = 1;
  }
  return {
    mode, reset,
    get tier(){ return tier; },
    get dpr(){ return levels[tier]; },
    get steps(){ return levels.length; },
    get effects(){ return max || (!lite && levels[tier] >= 1); },
    sample(dt){
      if (max) return false;
      if (warm > 0){ warm -= dt; return false; }
      cooldown = Math.max(0, cooldown - dt);
      // A shader compile or waking the laptop must not count as a whole window.
      elapsed += Math.min(dt,.2); count++;
      if (dt > 1/30 + .002) slow++;
      if (dt < 1/45) fast++;
      const stalled = elapsed >= .9 && elapsed/count > .085;
      if (!stalled && elapsed < 2) return false;
      const fraction = slow/count, headroom = fast/count;
      elapsed = count = slow = fast = 0;
      if (fraction > .35 || stalled){
        good = 0;
        if ((++bad < 2 && !stalled) || tier === levels.length - 1) return false;
        tier = stalled ? levels.length - 1 : tier + 1;
        // Allow recovery after transient load, but avoid bouncing between levels.
        cooldown = 12;
      } else if (headroom > .9){
        bad = 0;
        if (++good < 4 || cooldown > 0 || tier === 0) return false;
        tier--;
      } else {
        bad = Math.max(0,bad-1); good = 0;
        return false;
      }
      reset();
      return true;
    }
  };
}

export function graphicsControls(onChange){
  const group = document.getElementById('wdQuality');
  const meter = document.getElementById('wdFps');
  const stats = document.getElementById('wdStats');
  const toggle = document.getElementById('wdMeter');
  const params = new URLSearchParams(location.search);
  let saved, show;
  try {
    saved = localStorage.getItem('rg-graphics');
    show = localStorage.getItem('rg-meter');
  } catch {}
  let mode = params.get('quality') || (params.has('pin') ? 'max' : saved);
  if (mode !== 'max') mode = 'auto';
  function paint(){
    for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === mode));
    meter.hidden = show == null ? mode !== 'max' : show !== '1';
    toggle.setAttribute('aria-pressed', String(!meter.hidden));
  }
  group.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const previous = mode;
    mode = button.value;
    const url = new URL(location.href);
    url.searchParams.delete('quality');
    url.searchParams.delete('pin');
    try { localStorage.setItem('rg-graphics', mode); }
    catch { url.searchParams.set('quality',mode); }
    history.replaceState(history.state,'',url);
    paint();
    if (previous !== mode) onChange();
  });
  toggle.addEventListener('click', () => {
    show = meter.hidden ? '1' : '0';
    try { localStorage.setItem('rg-meter', show); } catch {}
    paint();
  });
  paint();
  return {
    get mode(){ return mode; },
    update(canvas, effects, fps){
      const rate = (fps ?? '–') + ' FPS';
      stats.textContent = canvas.width + '×' + canvas.height + ' · ' + rate + ' · FX ' + (effects ? 'on' : 'off');
      meter.textContent = (mode === 'max' ? 'MAX' : 'AUTO') + ' · ' + rate;
    }
  };
}
