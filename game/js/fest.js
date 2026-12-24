/* The festival the game is dressed for. It is always the next one on Jaipur's calendar, unless
   the player picks one in Settings. Each festival is one file in fests/: what the jammers look
   like, what fills the sky, what hangs between the roofs. Nothing in there may change how the
   game plays: sizes, speeds and shots are the same all year. fests/kites.js explains every field. */
import { upcoming } from '../../js/season.js';
import { opt } from './core.js';
import kites from './fests/kites.js';
import holi from './fests/holi.js';
import teej from './fests/teej.js';
import dussehra from './fests/dussehra.js';
import diwali from './fests/diwali.js';
import christmas from './fests/christmas.js';
import newyear from './fests/newyear.js';

export const FESTS = { newyear, kites, holi, teej, dussehra, diwali, christmas };
/* Akha Teej in spring brings the kites out again: Bikaner flies them for its birthday. */
const AKHA = { name: 'Akha Teej', hi: 'आखा तीज', greet: 'Happy Akha Teej' };
export const next = upcoming();
export let fest = kites, today = false, picked = 'auto'; /* picked: a festival's id, or auto for the calendar */
export function dress(want = opt.fest) {
  picked = FESTS[want] ? want : 'auto'; const id = FESTS[want] ? want : next.id; fest = { ...kites, ...FESTS[id], id }; if (next.name === 'akha' && id === next.id) Object.assign(fest, AKHA); today = next.today && id === next.id; return fest;
}
export const nameOf = id => id === next.id && next.name === 'akha' ? AKHA.name : FESTS[id].name;
/* "Cut {many}" becomes "Cut kites" or "Pop baubles" */
export const words = t => t.replace(/\{(\w+)\}/g, (m, k) => { const w = k === 'boss' ? fest.boss.name : fest.words[k.toLowerCase()]; return w === undefined ? m : k[0] === k[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w; });
