import { Game } from './game.js';
import { Ui } from './ui.js';
import { Input } from './input.js';
import { LEVELS, ENDLESS, byId } from './levels.js';
import { persist, save, opt, isTouch } from './core.js';
import { wake, score, hush, flavour } from './sound.js';
import { arrow, pad, settle } from './nav.js';
import { fit, goFull, onLeave } from './stage.js';
import { dress, fest, FESTS } from './fest.js';

const $ = id => document.getElementById(id), canvas = $('view');
const probe = document.createElement('canvas').getContext('webgl2');
if (!probe) { $('loadLine').innerHTML = 'This browser has no WebGL 2, which the game needs. <a href="../">Back to the portfolio</a>'; }
else boot().catch(e => { console.error(e); $('loadLine').innerHTML = 'The game could not start here. <a href="../">Back to the portfolio</a>'; });

async function boot() {
  fit(isTouch);
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  await Promise.race([Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('500 16px "DM Sans"')]), new Promise(r => setTimeout(r, 1500))]);
  const q = new URLSearchParams(location.search); dress(q.get('fest') || opt.fest); /* ?fest=diwali shows any festival */ flavour(fest.kill, fest.beat);
  const ui = new Ui(), game = new Game(canvas, ui);
  const input = new Input(canvas, () => app.pause()); game.input = input;
  const useTouch = on => { game.touch = input.touch = on; document.body.classList.toggle('touch', on); fit(on); }; useTouch(isTouch); addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !game.touch) useTouch(true); else if (e.pointerType === 'mouse' && game.touch && !isTouch) useTouch(false); }, true);
  const app = {
    game, input,
    preview(def) { clearTimeout(app.pt); app.pt = setTimeout(() => { if (game.state === 'menu' && game.def !== def) game.load(def); }, 60); },
    start(def) { game.room = null; clearTimeout(app.pt); wake(); goFull(); input.lock(); if (game.def !== def || def.endless || game.state !== 'menu') { game.load(def, def.endless ? 1 + Math.floor(Math.random() * 1e6) : 0); game.begin(); } else game.restart(); ui.screen('play'); ui.relays(); input.drop(); input.live = true; canvas.focus({ preventScroll: true }); },
    restart() { wake(); goFull(); input.lock(); game.restart(); ui.screen('play'); ui.relays(); input.drop(); input.live = true; },
    pause() { if (game.state !== 'play') return; game.state = 'pause'; input.live = false; input.drop(); input.free(); hush(true); ui.open('pause'); },
    resume() { goFull(); ui.closeAll(); game.state = 'play'; hush(false); input.lock(); input.drop(); input.live = true; canvas.focus({ preventScroll: true }); },
    done() { input.live = false; input.free(); input.drop(); score('menu'); ui.screen('done'); },
    menu() { hush(false); input.live = false; input.free(); game.state = 'menu'; score('menu'); const def = game.def?.endless ? ui.pick : game.def; if (def) ui.pick = save.cleared[def.id] && LEVELS[LEVELS.indexOf(def) + 1] && document.body.dataset.screen === 'done' ? LEVELS[LEVELS.indexOf(def) + 1] : def; ui.screen('menu'); ui.menu(); game.load(ui.pick); }
  };
  ui.app = app; window.__run = { app, game, ui, input, LEVELS, ENDLESS, save, opt, FESTS };
  const back = () => { if (game.state === 'play') app.pause(); else if (ui.stack.length) { if (ui.stack.at(-1) === 'pause') app.resume(); else if (ui.stack.at(-1) !== 'result') ui.close(); } else if (game.room) ui.leave(); };
  addEventListener('keydown', e => {
    if (game.state !== 'play') arrow(e);
    if (e.code === 'Escape' || (e.code === 'KeyP' && game.state === 'play')) back();
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && (game.state === 'play' || game.state === 'done') && !ui.stack.some(s => s === 'set' || s === 'pause')) { ui.closeAll(); app.restart(); }
    if (e.code === 'Space' && game.state === 'done' && ui.stack.at(-1) === 'result' && game.endT < .9) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.state === 'play') app.pause(); else hush(true); } else if (game.state !== 'pause') hush(false); });
  addEventListener('pagehide', persist); addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); app.pause(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  onLeave(() => app.pause()); document.addEventListener('click', e => { if (!e.target.closest('a')) goFull(); }, { once: true });
  game.load(ui.pick); let last = performance.now();
  const tick = t => { const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; if (game.touch && game.state === 'play') input.autofire = !!game.arms.aim(.06, 60, game.arms.things(true)); else input.autofire = false; if (game.state !== 'play') { const b = pad(back); if (b) input.pad = b; } else settle(input.pad); game.frame(dt, t / 1000); if (document.body.dataset.screen === 'play') ui.frame(game); requestAnimationFrame(tick); };
  if (q.has('bot')) { const { Bot } = await import('./bot.js'); game.bot = new Bot(game); }
  requestAnimationFrame(tick); requestAnimationFrame(() => ui.screen('menu'));
}
