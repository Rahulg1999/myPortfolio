/* ---------- sound: every effect is made here with Web Audio, nothing is downloaded ---------- */
(function(){
  var ctx = null, master = null, muted = true, listeners = [], nbuf = null, last = {};
  try { muted = localStorage.getItem('rg-mute') !== '0'; } catch(e){}
  function ac(){
    if(ctx) return ctx;
    var C = window.AudioContext || window.webkitAudioContext; if(!C) return null;
    try { ctx = new C(); } catch(e){ return null; }
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6;
    master.connect(comp); comp.connect(ctx.destination);
    return ctx;
  }
  function wake(){
    if(muted || document.hidden) return;
    const c = ac();
    if(c && c.state !== 'running' && c.state !== 'closed') c.resume().catch(()=>{});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx?.suspend().catch(()=>{});
    else if (driving) engineOn();
    else if (ctx) wake();
  });
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true); addEventListener('touchend', wake, true);
  /* a context that is still waking up queues the sound and plays it the moment it resumes */
  function live(){ return !muted && !document.hidden && !!ac() && ctx.state !== 'closed'; }
  function gate(k, ms){ var n = performance.now(); if(last[k] && n - last[k] < ms) return false; last[k] = n; return true; }
  function noise(){
    if(!nbuf){ var n = ctx.sampleRate * 2; nbuf = ctx.createBuffer(1, n, ctx.sampleRate); var d = nbuf.getChannelData(0); for(var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    var s = ctx.createBufferSource(); s.buffer = nbuf; return s;
  }
  function env(g, t, vol, dur, att){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + (att || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function tone(type, f0, f1, dur, vol, at, att, pan){
    var t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if(f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, vol, dur, att); o.connect(g);
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(panner); panner.connect(master);
    } else g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(dur, vol, type, f0, f1, q, at, att){
    var t = ctx.currentTime + (at || 0), s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type || 'bandpass'; f.frequency.setValueAtTime(f0, t); if(f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    env(g, t, vol, dur, att); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function arp(notes, step, type, vol, dur){ notes.forEach(function(f, i){ tone(type || 'triangle', f, 0, dur || 0.3, vol || 0.08, i * step); }); }

  // One original eight-bar loop. Render lazily on the audio thread, so
  // the beat never has to follow frame timing or a JavaScript timer.
  let music = true, score = null, track = null, driving = false;
  try { music = localStorage.getItem('rg-music') !== '0'; } catch(e){}
  async function compose(){
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const beat = 60 / 90, rate = 24000;
    const mix = new Offline(2, 32 * beat * rate, rate);
    const brush = mix.createBuffer(1, rate * .3, rate);
    const data = brush.getChannelData(0);
    for(let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    function play(node, t, duration, volume, attack, pan = 0){
      const amp = mix.createGain();
      env(amp, t, volume, duration, attack);
      node.connect(amp);
      if(pan && mix.createStereoPanner){
        const side = mix.createStereoPanner();
        side.pan.value = pan;
        amp.connect(side); side.connect(mix.destination);
      } else amp.connect(mix.destination);
      node.start(t); node.stop(t + duration);
    }
    function note(at, midi, length, level, pan = 0, type = 'sine'){
      const voice = mix.createOscillator();
      voice.type = type;
      voice.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      play(voice, at * beat, length * beat, level, .028, pan);
    }
    function drum(at, snare){
      const t = at * beat;
      if(!snare){
        const kick = mix.createOscillator();
        kick.frequency.setValueAtTime(134,t);
        kick.frequency.exponentialRampToValueAtTime(48,t+.1);
        play(kick,t,.36,.13,.004);
      }
      const hiss = mix.createBufferSource();
      hiss.buffer = brush;
      play(hiss,t+(snare ? .012 : .34),snare ? .22 : .078,snare ? .046 : .024,.003,snare ? -.2 : .26);
    }
    // B minor, G, D, A. The second phrase answers on E minor.
    const changes = [[35,57,62,66,73],[31,54,59,62,69],[38,57,61,66,69],[33,55,59,61,64],
                     [40,55,59,62,66],[31,54,59,62,69],[38,57,61,66,69],[33,55,59,62,64]];
    const line = [[73,74,78],[78,76,74],[69,73,76],[71,69,64],
                  [67,71,74],[74,78,81],[78,76,73],[71,69,0]];
    changes.forEach(([root,...keys], bar) => {
      const start = bar * 4;
      keys.forEach((key,i) => note(start + i*.025, key, 3.85, .032, (i-1.5)*.34, 'triangle'));
      note(start, root, 2.25, .085);
      note(start+1.75, root+7, .8, .052);
      note(start+2.5, root+12, 1.45, .056);
      line[bar].forEach((pitch,i)=>{
        if(!pitch) return;
        const at = start + [.5,1.5,2.25][i];
        note(at,pitch,1.14,.042,.21);
        note(at+.42,pitch,.82,.012,-.34);
      });
      for(let i=0; i<4; i++) drum(start+i, i%2);
    });
    return mix.startRendering();
  }
  function fadeOut(bus, sources){
    const t = ctx.currentTime;
    bus.gain.setTargetAtTime(0,t,.032);
    for(const source of sources) source.stop(t+.22);
  }
  async function syncMusic(){
    const enabled = () => music && driving && !muted && !document.hidden && !!ctx;
    if(!enabled()){
      if(track) fadeOut(track.bus,[track.source]);
      track = null;
      return;
    }
    if(track) return;
    if(!score) score = compose().catch(()=>null);
    const buffer = await score;
    if(!enabled() || track || !buffer) return;
    const source = ctx.createBufferSource(), bus = ctx.createGain();
    source.loop = true; source.buffer = buffer;
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(.8,ctx.currentTime,.3);
    source.connect(bus); bus.connect(master);
    source.start();
    track = {source, bus};
  }

  // Harmonics describe each powertrain. The second bank is slightly
  // detuned to give the engine a slow beating pulse at idle.
  const profiles = {
    rover: {limit:32, idle:43, rise:97, harmonics:[0,.65,1,.37,.36,.12,.14]},
    racer: {limit:40, idle:59, rise:158, harmonics:[0,.4,.92,.52,.58,.2,.24,.09,.11]},
    truck: {limit:29, idle:31, rise:68, harmonics:[0,.68,.83,1,.32,.41,.26,.06]},
    hover: {limit:36, idle:115, rise:140, harmonics:[0,1,.27,.05,.1]}
  };
  let eng = null;
  function motor(profile){
    const bus = ctx.createGain(), filter = ctx.createBiquadFilter();
    const wave = ctx.createPeriodicWave(new Float32Array(profile.harmonics.length), new Float32Array(profile.harmonics));
    bus.gain.value = 0; bus.connect(master);
    filter.type = 'lowpass'; filter.Q.value = .4; filter.connect(bus);
    function bank(cents){
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(wave); osc.detune.value = cents;
      osc.frequency.value = profile.idle;
      osc.connect(filter); osc.start();
      return osc;
    }
    function texture(q, offset){
      const node = noise(), band = ctx.createBiquadFilter(), amp = ctx.createGain();
      node.loop = true;
      band.type = 'bandpass'; band.Q.value = q;
      amp.gain.value = 0;
      node.connect(band); band.connect(amp); amp.connect(master);
      node.start(0,offset);
      return {node, band, amp};
    }
    const a = bank(0), b = bank(profile === profiles.hover ? 702 : 18);
    const road = texture(.7, .1), skid = texture(3, .71), turbo = texture(1.6, 1.16);
    return {profile, bus, filter, a, b, road, skid, turbo, stop(){
      fadeOut(bus,[a,b]);
      for(const layer of [road,skid,turbo]) fadeOut(layer.amp,[layer.node]);
    }};
  }
  function engineOn(){
    driving = true;
    if(muted || document.hidden || !ac()) return;
    wake();
    syncMusic();
  }
  // A bed of rain, held at the level the sky asks for.
  let shower = null;
  function rainBed(level){
    if (!live() || !driving || level < .02){
      if (shower){ fadeOut(shower.bus,[shower.source]); shower = null; }
      return;
    }
    if (!shower){
      const source = noise(), high = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), bus = ctx.createGain();
      source.loop = true; high.type = 'highpass'; high.frequency.value = 900; low.type = 'lowpass'; low.frequency.value = 5200;
      bus.gain.value = 0; source.connect(high); high.connect(low); low.connect(bus); bus.connect(master); source.start();
      shower = {source, bus, level:0};
    }
    if (Math.abs(shower.level-level) > .03){ shower.level = level; shower.bus.gain.setTargetAtTime(level*.085,ctx.currentTime,.5); }
  }
  function engineOff(){
    driving = false; rainBed(0);
    if(eng) eng.stop();
    eng = null;
    syncMusic();
  }
  function engine(speed, slip, boost, ride){
    if(!driving || muted || document.hidden || !ctx) return;
    const profile = profiles[ride] || eng?.profile || profiles.rover;
    if(eng?.profile !== profile){
      if(eng) eng.stop();
      eng = motor(profile);
    }
    const hover = profile === profiles.hover, t = ctx.currentTime;
    const speedRatio = Math.min(Math.abs(speed)/profile.limit,1.45);
    const thrust = boost && speed > 0 ? Math.min(speedRatio*2,1) : 0;
    const slide = hover ? 0 : Math.min(1,Math.max(0,(slip-3)/10));
    // Round the two gear changes into continuous drops in pitch.
    const shift = at => .5 + .5 * Math.tanh((speedRatio-at)*38);
    const rpm = hover || speed < 0 ? speedRatio : 1.58*speedRatio - .29*(shift(.36)+shift(.72));
    const hz = profile.idle + profile.rise * (rpm + .12*thrust);
    eng.a.frequency.setTargetAtTime(hz,t,.085);
    eng.b.frequency.setTargetAtTime(hz,t,.119);
    eng.filter.frequency.setTargetAtTime(340 + rpm*770,t,.12);
    eng.bus.gain.setTargetAtTime((hover ? .012 : .024) + speedRatio*.023,t,.11);
    eng.road.band.frequency.setTargetAtTime(165+speedRatio*410,t,.18);
    eng.road.amp.gain.setTargetAtTime(speedRatio*(hover ? .038 : .083),t,.13);
    eng.skid.band.frequency.setTargetAtTime(980+slide*720,t,.08);
    eng.skid.amp.gain.setTargetAtTime(.15*slide,t,.053);
    eng.turbo.band.frequency.setTargetAtTime(470+1030*speedRatio,t,.14);
    eng.turbo.amp.gain.setTargetAtTime(thrust*.096,t,.1);
  }

  var S = window.SFX = {
    get muted(){ return muted; },
    get music(){ return music; },
    toggleMusic: function(){
      music = !music;
      try { localStorage.setItem('rg-music', music ? '1' : '0'); } catch(e){}
      syncMusic();
      return music;
    },
    setMuted: function(m){
      muted = !!m; try { localStorage.setItem('rg-mute', muted ? '1' : '0'); } catch(e){}
      if(ac()){ wake(); master.gain.setTargetAtTime(muted ? 0 : 0.6, ctx.currentTime, 0.05); }
      listeners.forEach(function(f){ f(muted); });
      if(muted) engineOff(); else { if(window.RG?.worldApi?.running) engineOn(); setTimeout(S.tap, 60); }
    },
    toggle: function(){ S.setMuted(!muted); },
    onChange: function(f){ listeners.push(f); f(muted); },
    /* the phone */
    tap: function(){ if(!live() || !gate('tap', 35)) return; tone('sine', 1700, 1000, 0.045, 0.09); hiss(0.018, 0.04, 'highpass', 5000); },
    open: function(){ if(!live()) return; tone('sine', 300, 900, 0.22, 0.1, 0, 0.02); hiss(0.26, 0.035, 'bandpass', 500, 3200, 0.7); },
    close: function(){ if(!live()) return; tone('sine', 800, 260, 0.2, 0.08); hiss(0.2, 0.025, 'bandpass', 2600, 500, 0.7); },
    notify: function(){ if(!live() || !gate('note', 800)) return; tone('triangle', 988, 0, 0.22, 0.07); tone('triangle', 1319, 0, 0.4, 0.06, 0.1); },
    toggleOn: function(){ if(!live()) return; arp([660, 990], 0.07, 'sine', 0.07, 0.18); },
    toggleOff: function(){ if(!live()) return; arp([700, 470], 0.07, 'sine', 0.06, 0.16); },
    scan: function(){ if(!live()) return; for(var i = 0; i < 6; i++) tone('sine', 1180, 0, 0.05, 0.05, i * 0.13); tone('sine', 380, 760, 0.8, 0.03, 0, 0.1); },
    faceOk: function(){ if(!live()) return; arp([784, 1175], 0.09, 'sine', 0.09, 0.35); },
    /* the drive */
    engineOn: engineOn, engineOff: engineOff,
    engine: engine,
    rain: rainBed,
    thunder: function(){ if(!live()) return; hiss(3.2, 0.3, 'lowpass', 190, 48, 0.5, 0, 0.12); hiss(1.1, 0.13, 'lowpass', 420, 90, 0.7, 0.35, 0.05); tone('sine', 58, 30, 2.2, 0.14, 0.1, 0.1); },
    burst: function(pan){ if(!live() || !gate('burst', 90)) return; tone('sine', 104, 38, 0.6, 0.2, 0, 0, pan); hiss(0.34, 0.085, 'lowpass', 1500, 240, 0.6); for(var i = 0; i < 7; i++) hiss(0.03, 0.022, 'highpass', 4200, 0, 1, 0.35 + Math.random() * 0.8); },
    jump: function(){ if(!live()) return; tone('triangle', 170, 520, 0.2, 0.1); hiss(0.12, 0.04, 'bandpass', 900, 2600, 1); },
    land: function(v){ if(!live() || !gate('land', 120)) return; var k = Math.min(v / 40, 1); tone('sine', 120, 42, 0.3, 0.12 + k * 0.25); hiss(0.14, 0.05 + k * 0.1, 'lowpass', 900, 200, 0.6); },
    bump: function(v){ if(!live() || !gate('bump', 150)) return; var k = Math.min(v / 30, 1); tone('sine', 90, 50, 0.18, 0.08 + k * 0.18); hiss(0.08, 0.04 + k * 0.06, 'bandpass', 600, 300, 1); },
    hit: function(v, pan){ if(!live() || !gate('hit', 50)) return; var k = Math.min(v / 30, 1); tone('triangle', 260 + Math.random() * 80, 120, 0.12, 0.05 + k * 0.12, 0, 0, pan); hiss(0.05, 0.03 + k * 0.05, 'bandpass', 1400, 0, 2); },
    pickup: function(){ if(!live()) return; arp([660, 880, 1320], 0.07, 'triangle', 0.08, 0.2); },
    sync: function(){ if(!live()) return; hiss(1.2, 0.08, 'bandpass', 400, 6000, 1.5, 0, 0.6); arp([523, 659, 784, 1047, 1319], 0.1, 'sine', 0.07, 0.4); },
    fence: function(){ if(!live()) return; arp([784, 1175], 0.08, 'sine', 0.07, 0.25); },
    portal: function(){ if(!live() || !gate('portal', 400)) return; hiss(0.5, 0.09, 'bandpass', 2400, 300, 2); tone('sine', 520, 180, 0.4, 0.06); },
    found: function(){ if(!live()) return; arp([1047, 1568], 0.08, 'triangle', 0.07, 0.35); },
    unlock: function(){ if(!live()) return; arp([523, 659, 784, 1047, 1319, 1568], 0.09, 'triangle', 0.08, 0.5); hiss(1.2, 0.05, 'highpass', 6000, 0, 1, 0.3, 0.3); }
  };
})();
