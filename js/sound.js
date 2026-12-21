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
  function wake(){ if(muted) return; var c = ac(); if(c && c.state === 'suspended') c.resume(); }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true); addEventListener('touchend', wake, true);
  /* a context that is still waking up queues the sound and plays it the moment it resumes */
  function live(){ return !muted && !!ac() && ctx.state !== 'closed'; }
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

  /* the rover's engine: a held sound whose pitch follows the speed */
  var eng = null;
  function engineOn(){
    if(muted || eng || !ac()) return;
    /* an electric motor: smooth sine and triangle partials plus a faint whine, no buzzy low saw */
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), wg = ctx.createGain();
    var sk = noise(), skf = ctx.createBiquadFilter(), skg = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; o3.type = 'sine'; o1.frequency.value = 90; o2.frequency.value = 180; o3.frequency.value = 540;
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.5; g.gain.value = 0; wg.gain.value = 0.0;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o3.connect(wg); wg.connect(g);
    sk.loop = true; skf.type = 'bandpass'; skf.frequency.value = 2200; skf.Q.value = 0.9; skg.gain.value = 0;
    sk.connect(skf); skf.connect(skg); skg.connect(master);
    o1.start(); o2.start(); o3.start(); sk.start();
    eng = {o1: o1, o2: o2, o3: o3, wg: wg, lp: lp, g: g, sk: sk, skg: skg};
  }
  function engineOff(){
    if(!eng) return; var e = eng, t = ctx.currentTime; eng = null;
    e.g.gain.setTargetAtTime(0, t, 0.08); e.skg.gain.setTargetAtTime(0, t, 0.05);
    setTimeout(function(){ try { e.o1.stop(); e.o2.stop(); e.o3.stop(); e.sk.stop(); } catch(x){} }, 500);
  }

  var S = window.SFX = {
    get muted(){ return muted; },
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
    engine: function(speed, slip, boost, hover){
      if(!eng) return;
      var t = ctx.currentTime, s = Math.min(Math.abs(speed) / 32, 1.4);
      var f = hover ? 170 + s * 300 : 88 + s * 190 + (boost ? 30 : 0);
      eng.o1.frequency.setTargetAtTime(f, t, 0.12); eng.o2.frequency.setTargetAtTime(f * 2, t, 0.12); eng.o3.frequency.setTargetAtTime(f * 4.5, t, 0.12);
      eng.wg.gain.setTargetAtTime(0.1 + s * 0.5, t, 0.12);
      eng.lp.frequency.setTargetAtTime(hover ? 1400 + s * 1600 : 700 + s * 1500, t, 0.12);
      eng.g.gain.setTargetAtTime(muted ? 0 : (hover ? 0.014 : 0.02) + s * 0.035, t, 0.12);
      eng.skg.gain.setTargetAtTime(muted ? 0 : Math.min(Math.max(slip - 3, 0) / 10, 1) * 0.07, t, 0.05);
    },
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
