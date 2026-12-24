/* All sound is made here: no audio files. The score is a tabla-like groove, a plucked
   string and a drone in a Bhairavi-like scale. Layers come in as the run gets faster. */
import { opt, clamp } from './core.js';
let ac, master, sfx, mus, wet, noise, timer = 0, next = 0, beat = 0, heat = 0, want = 0, mode = 'menu', root = 146.83, wind, windGain;
const SCALE = [0, 1, 3, 5, 7, 8, 10]; const hz = d => root * Math.pow(2, (SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; const out = ac.createGain(); out.gain.value = .62; comp.connect(lim); lim.connect(out); out.connect(ac.destination);
  master = ac.createGain(); master.gain.value = 1.9; master.connect(comp); sfx = ac.createGain(); sfx.connect(master); mus = ac.createGain(); mus.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 1.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
  const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .22; wet.connect(cv); cv.connect(mus);
  wind = ac.createBufferSource(); wind.buffer = noise; wind.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; windGain = ac.createGain(); windGain.gain.value = 0; wind.connect(f).connect(windGain).connect(sfx); wind.start();
  levels(); next = ac.currentTime + .1; timer = setInterval(pump, 40);
}
export function levels() { if (!ac) return; const t = ac.currentTime; sfx.gain.setTargetAtTime(opt.volume / 100 * .9, t, .05); mus.gain.setTargetAtTime(opt.volume / 100 * opt.music / 100 * .62, t, .05); }
export function hush(on) { if (!ac) return; on ? ac.suspend() : ac.resume(); }
export function score(m, key = 0) { mode = m; root = 146.83 * Math.pow(2, key / 12); }
/* the festival adds one sound to a hit and one player to the band */
let killer = null, player = null; export function flavour(kill, beat) { killer = kill; player = beat; }
export function energy(v, speed = 0) { want = v; if (ac) windGain.gain.setTargetAtTime(clamp((speed - 11) / 22) * .3, ac.currentTime, .12); }

const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(type, f0, f1, t, dur, vol, out = sfx, a = .004) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, a, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + a + .05); return g; }
function hiss(type, f0, f1, t, dur, vol, q = 1, out = sfx, a = .003) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, a, vol, dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + a + .05); }
/* plucked string with a sympathetic buzz */
function pluck(f, t, vol, len = .9) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); o2.frequency.value = f * 2.003; lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(Math.min(9000, f * 12), t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + len * .7); env(g, t, .003, vol, len); const h = ac.createGain(); h.gain.value = .22; o.connect(lp); o2.connect(h).connect(lp); lp.connect(g); g.connect(mus); g.connect(wet); for (const q of [o, o2]) { q.start(t); q.stop(t + len + .1); } }
const na = (t, v) => { tone('sine', 420, 392, t, .16, v * .7, mus); hiss('bandpass', 2400, 1800, t, .03, v * .5, 3, mus); };
const ge = (t, v) => { tone('sine', 128, 66, t, .3, v * 1.3, mus); };
const kick = (t, v) => { tone('sine', 150, 44, t, .22, v * 1.5, mus); hiss('lowpass', 900, 200, t, .03, v * .5, 1, mus); };
const clap = (t, v) => { hiss('bandpass', 1700, 1300, t, .13, v, 1.2, mus); hiss('bandpass', 1900, 1500, t + .012, .1, v * .7, 1.2, mus); };
const hat = (t, v) => hiss('highpass', 8200, 7600, t, .035, v, 1, mus);
const drone = (t, d) => { for (const [f, v] of [[root / 2, .06], [root * .75, .035], [root / 2 * 1.004, .05]]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(260, t); l.frequency.linearRampToValueAtTime(620, t + d * .5); l.frequency.linearRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .4); g.gain.linearRampToValueAtTime(0, t + d + .5); o.connect(l).connect(g).connect(mus); o.start(t); o.stop(t + d + .6); } };
const bass = (f, t, v) => { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.Q.value = 7; l.frequency.setValueAtTime(900, t); l.frequency.exponentialRampToValueAtTime(140, t + .16); env(g, t, .004, v, .19); o.connect(l).connect(g).connect(mus); o.start(t); o.stop(t + .3); };
const RIFF = [7, -1, 9, 8, 7, -1, 5, 4, 7, 9, 11, -1, 10, 9, 8, 7, 4, -1, 5, 7, 8, -1, 7, 5, 4, 3, 4, -1, 1, 0, 1, 3], LOW = [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -2, -2, 1, 1];
const bell = (t, v, f = 2637) => { tone('sine', f, f, t, .22, v, mus); tone('sine', f * 2.76, f * 2.76, t, .09, v * .5, mus); hiss('highpass', 9000, 8600, t, .04, v * .7, 1, mus); };
const BAND = {
  bells: (s, t, v) => { if (s % 2 === 0) bell(t, (s % 4 === 0 ? .034 : .02) * v); },
  dhol: (s, t, v) => { if (s === 0 || s === 6 || s === 8 || s === 14) { tone('sine', 118, 58, t, .2, .3 * v, mus); hiss('lowpass', 700, 200, t, .04, .16 * v, 1, mus); } if (s === 2 || s === 4 || s === 10 || s === 12 || s === 13) { hiss('bandpass', 1500, 1100, t, .045, .2 * v, 2, mus); tone('triangle', 330, 290, t, .05, .1 * v, mus); } },
  sparkle: (s, t, v) => { if (Math.random() < .3) { const f = hz(14 + Math.floor(Math.random() * 7)); tone('sine', f, f, t, .3, .022 * v, mus); } if (Math.random() < .12) hiss('highpass', 5200, 7800, t, .03, .07 * v, 1, mus); }
};
function pump() {
  if (!ac || ac.state !== 'running' || opt.music <= 0) { if (ac) next = Math.max(next, ac.currentTime + .05); return; }
  const menu = mode === 'menu', bpm = menu ? 96 : mode === 'boss' ? 152 : 140, six = 60 / bpm / 4; heat += (want - heat) * .04;
  while (next < ac.currentTime + .16) {
    const i = beat % 64, s = i % 16, t = next + (s % 2 ? six * .12 : 0), bar = Math.floor(beat / 16);
    if (i % 32 === 0) drone(t, six * 32);
    if (menu) { if (s % 4 === 0 || s === 6 || s === 14) { const n = RIFF[(beat / 2 | 0) % 32]; if (n >= 0) pluck(hz(n), t, .1, 1.6); } if (s === 0 || s === 10) ge(t, .16); if (s === 4 || s === 7 || s === 12) na(t, .1); }
    else {
      if (s % 4 === 0) kick(t, .26); if (s === 3 || s === 6 || s === 11 || s === 14) na(t, .09 + (s === 6) * .05); if (s === 7 || s === 10) ge(t, .16);
      if (heat > .2 && s % 2 === 0) bass(hz(LOW[(beat / 2 | 0) % 16] - 7), t, .16 + heat * .05); if (heat > .35 && (s === 4 || s === 12)) clap(t, .16); if (heat > .45) hat(t, s % 4 === 2 ? .07 : .03);
      const n = RIFF[beat % 32]; if (n >= 0 && (heat > .55 || s % 2 === 0) && (bar % 4 < 3 || heat > .8)) pluck(hz(n + (heat > .85 && bar % 2 ? 7 : 0)), t, .045 + heat * .04, .5);
    }
    BAND[player]?.(s, t, menu ? .55 : .8 + heat * .5); next += six; beat++;
  }
}

/* ---------- effects ---------- */
let cut = 0, cutT = 0;
const KILL = {
  crack: t => { hiss('bandpass', 3400, 600, t, .1, .5, .8); tone('sine', 170, 50, t, .12, .35); for (let i = 0; i < 4; i++) hiss('highpass', 5200, 7000, t + .05 + Math.random() * .22, .02, .16, 1); },
  splat: t => { hiss('lowpass', 2100, 260, t, .2, .5, .8); hiss('bandpass', 800, 2300, t + .02, .12, .22, 1.4); tone('sine', 300, 90, t, .1, .2); },
  pop: t => { hiss('bandpass', 2300, 900, t, .05, .55, .7); tone('sine', 620, 160, t, .07, .32); },
  jingle: t => { for (let i = 0; i < 4; i++) { const f = 2093 * [1, 1.26, 1.5, 2][i]; tone('sine', f, f, t + i * .035, .3, .07); } hiss('highpass', 7800, 8800, t, .09, .1); },
  thump: t => { tone('sine', 130, 44, t, .3, .5); hiss('lowpass', 1500, 180, t, .16, .32, .8); },
  drip: t => { tone('sine', 900, 1500, t, .06, .16); tone('sine', 700, 1250, t + .07, .07, .12); hiss('lowpass', 1500, 500, t, .1, .22, .8); }
};
const FX = {
  shot: t => { hiss('bandpass', 2600, 700, t, .07, .32, .9); tone('square', 520, 130, t, .06, .13); tone('sine', 190, 70, t, .07, .3); },
  ladi: t => { for (let i = 0; i < 3; i++) hiss('lowpass', 3800, 260, t + i * .018, .2, .42, .8); tone('sine', 150, 42, t, .24, .6); },
  rocket: t => { hiss('bandpass', 700, 3600, t, .42, .3, 1.4); tone('sawtooth', 240, 900, t, .34, .08); },
  gulel: t => { tone('triangle', 420, 90, t, .14, .34); hiss('bandpass', 3200, 900, t, .06, .3, 1.5); tone('sine', 1300, 500, t + .02, .08, .1); },
  chakri: t => { tone('sawtooth', 300, 1100, t, .22, .07); hiss('bandpass', 2400, 5200, t, .24, .2, 3); },
  splash: t => { hiss('lowpass', 2600, 300, t, .5, .6, .7); hiss('bandpass', 900, 2600, t + .05, .3, .3, 1.2); tone('sine', 260, 60, t, .25, .3); }, bell: t => { tone('triangle', 1175, 1170, t, .3, .16); tone('triangle', 1175, 1170, t + .16, .3, .16); },
  water: t => hiss('bandpass', 1500 + Math.random() * 900, 900, t, .07, .13, 1.1),
  throw: t => hiss('bandpass', 700, 1900, t, .16, .24, 1.2),
  boom: t => { hiss('lowpass', 2600, 90, t, .62, .75, .7); tone('sine', 120, 30, t, .5, .8); for (let i = 0; i < 7; i++) hiss('highpass', 5000, 7000, t + .12 + Math.random() * .5, .03, .1, 1); },
  dry: t => tone('square', 900, 700, t, .03, .06),
  hit: t => { tone('triangle', 1500, 900, t, .05, .2); },
  block: t => { tone('triangle', 2400, 2100, t, .16, .16); tone('sine', 3120, 3000, t, .2, .08); },
  far: t => { hiss('lowpass', 900, 120, t, .4, .5, .7); for (let i = 0; i < 6; i++) hiss('highpass', 4200, 6400, t + .15 + Math.random() * .5, .025, .12, 1); },
  cut: t => { KILL[killer]?.(t); if (t - cutT > 3) cut = 0; cutT = t; const f = hz(7 + Math.min(cut++, 9)); hiss('bandpass', 5200, 1100, t, .16, .4, 1.4); tone('triangle', f * 2, f * 2, t + .02, .32, .24); tone('sine', f * 3, f * 3, t + .03, .22, .1); },
  line: t => { hiss('bandpass', 900, 4200, t, .13, .26, 3); tone('triangle', 300, 1500, t, .1, .13); }, miss: t => hiss('bandpass', 1800, 700, t, .1, .12, 2),
  release: t => tone('triangle', 620, 1100, t, .1, .1),
  jump: t => { tone('sine', 210, 400, t, .1, .15); hiss('highpass', 1800, 900, t, .05, .06); }, jump2: t => { tone('sine', 330, 720, t, .13, .17); hiss('bandpass', 1500, 3000, t, .12, .12); }, walljump: t => { tone('sine', 280, 620, t, .12, .17); hiss('lowpass', 1500, 400, t, .07, .24); },
  land: (t, v = 8) => { const k = clamp(v / 24, .15, 1); hiss('lowpass', 900, 160, t, .12, .5 * k); tone('sine', 110, 50, t, .13, .5 * k); }, step: t => { hiss('lowpass', 1100 + Math.random() * 500, 300, t, .045, .1); }, mantle: t => hiss('lowpass', 1400, 500, t, .08, .16),
  wall: t => hiss('bandpass', 900, 1600, t, .15, .2, 1.2), slide: t => hiss('bandpass', 700, 420, t, .45, .22, .9), dash: t => { hiss('bandpass', 600, 4200, t, .2, .42, .8); tone('sine', 160, 380, t, .13, .2); }, dashready: t => tone('sine', 1180, 1180, t, .05, .035),
  bounce: t => { tone('sine', 170, 640, t, .26, .38); tone('triangle', 340, 1280, t, .2, .1); },
  hurt: t => { tone('sawtooth', 220, 70, t, .28, .32); hiss('lowpass', 1600, 200, t, .2, .4); }, heal: t => { tone('sine', 520, 520, t, .12, .1); tone('sine', 780, 780, t + .08, .18, .1); },
  die: t => { tone('sawtooth', 300, 40, t, .6, .28); hiss('lowpass', 2400, 100, t, .5, .4); }, back: t => tone('triangle', 392, 784, t, .16, .14),
  relay: t => { [0, 2, 4, 7, 11].forEach((d, i) => { tone('triangle', hz(d + 7), hz(d + 7), t + i * .055, .55, .17); }); hiss('bandpass', 300, 5200, t, .8, .22, .8); }, finish: t => { [0, 4, 7, 9, 11, 14].forEach((d, i) => { tone('triangle', hz(d + 7), hz(d + 7), t + i * .08, .9, .19); tone('sawtooth', hz(d), hz(d), t + i * .08, .5, .04); }); hiss('bandpass', 200, 7000, t, 1.2, .26, .7); },
  diya: t => [14, 16, 18, 21].forEach((d, i) => tone('sine', hz(d), hz(d), t + i * .06, .3, .13)), item: t => { tone('square', 330, 660, t, .09, .08); hiss('bandpass', 2000, 900, t, .06, .24); },
  aim: t => tone('sine', 1500, 1500, t, .06, .06), enemy: t => { tone('square', 340, 190, t, .12, .07); hiss('bandpass', 1200, 500, t, .08, .1); }, snipe: t => { hiss('highpass', 2600, 900, t, .22, .36); tone('sawtooth', 900, 90, t, .2, .16); },
  feast: t => { for (let i = 0; i < 3; i++) hiss('bandpass', 1900 + i * 260, 700, t + i * .11, .07, .34, 1.6); [7, 9, 11, 14, 18].forEach((d, i) => tone('triangle', hz(d), hz(d), t + .34 + i * .06, .3, .17)); },
  burp: t => { tone('sawtooth', 128, 78, t, .34, .16); tone('square', 64, 52, t + .02, .32, .07); hiss('lowpass', 500, 240, t, .3, .16, 3); },
  stomp: t => { tone('sine', 130, 34, t, .34, .7); hiss('lowpass', 700, 110, t, .24, .5); },
  ui: t => tone('triangle', 660, 700, t, .05, .09), go: t => { tone('triangle', 440, 880, t, .13, .16); hiss('bandpass', 800, 3000, t, .14, .16); }, count: t => tone('triangle', 520, 520, t, .09, .15), alarm: t => { tone('sawtooth', 300, 420, t, .3, .1); tone('sawtooth', 300, 420, t + .36, .3, .1); }, medal: t => { tone('triangle', hz(14), hz(14), t, .5, .17); tone('sine', hz(18), hz(18), t + .05, .5, .12); }
};
export function play(name, v) { if (ac && ac.state === 'running' && opt.volume > 0) FX[name]?.(ac.currentTime, v); }
/* quieter with distance */
export function playAt(name, d) { if (d < 70 && ac) { const g = sfx; const q = ac.createGain(); q.gain.value = clamp(1.15 - d / 60, .08, 1); q.connect(g); sfx = q; try { play(name); } finally { sfx = g; } setTimeout(() => q.disconnect(), 2500); } }
