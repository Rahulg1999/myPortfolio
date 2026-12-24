/* Shared maths, saved progress and settings. */
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrapAngle = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  const r = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + r() * (b - a);
  r.int = (a, b) => Math.floor(r.range(a, b + 1));
  r.pick = list => list[Math.floor(r() * list.length)];
  return r;
}

export const fmtTime = t => {
  const s = Math.max(0, t);
  return Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
};

/* ---------- saved progress ---------- */
const KEY = 'neonrunner.run.v1';
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const save = {
  best: {}, ghosts: {}, diyas: {}, cleared: {}, endless: 0, cuts: 0, runs: 0, thread: 0, gun: 'popper', seen: ['popper', 'gulel', 'chakri'],
  set: { sens: 24, fov: 84, invert: false, volume: 70, music: 60, motion: !calm, lines: !calm, assist: false, ghost: true, quality: 'auto', all: false, haptic: true, fest: 'auto' }
};
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && typeof raw === 'object') { const set = Object.assign(save.set, raw.set); Object.assign(save, raw); save.set = set; }
} catch (e) { /* storage is blocked in some embeds; the game still runs */ }
export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* same */ }
}
export const opt = save.set;
export const isTouch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
export const diyaCount = () => Object.values(save.diyas).reduce((n, list) => n + list.length, 0);
/* Line colours are the reward for finding diyas. */
export const THREADS = [
  { name: 'Marigold', col: 0xffb31a, need: 0 }, { name: 'Rani pink', col: 0xf0327e, need: 4 },
  { name: 'Parrot', col: 0x3fbf5a, need: 9 }, { name: 'Peacock', col: 0x10a5b8, need: 14 }, { name: 'White hot', col: 0xffffff, need: 18 }
];
