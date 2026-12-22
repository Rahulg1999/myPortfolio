/* Phones play sideways and full screen. Where the browser lets us, we ask for full screen and lock
   landscape. Where it does not (iPhone), the page itself is turned a quarter so it is landscape
   however the phone is held. Turning the phone puts it back to normal. */
const root = document.documentElement;
const request = root.requestFullscreen || root.webkitRequestFullscreen;
export const canFull = !!request && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
export const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
export const stage = { touch: false, turned: false };
let asking = false;
const full = () => document.fullscreenElement || document.webkitFullscreenElement;
export function fit(touch = stage.touch) {
  stage.touch = touch; const w = innerWidth, h = innerHeight;
  stage.turned = touch && h > w && w < 600; document.body.classList.toggle('turned', stage.turned);
  if (stage.turned) { document.body.style.width = h + 'px'; document.body.style.height = w + 'px'; } else document.body.style.width = document.body.style.height = '';
}
/* Must run inside a tap. Safe to call when already full screen. */
export async function goFull() {
  if (!stage.touch || standalone || asking) return; asking = true;
  try { if (canFull && !full()) await request.call(root, { navigationUI: 'hide' }); } catch (e) { /* the turned page still works */ } finally { asking = false; }
  try { await screen.orientation?.lock?.('landscape'); } catch (e) { /* not allowed here */ }
}
/* pointer position in the page's own, possibly turned, space */
export const spot = e => stage.turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
export function onLeave(fn) { for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, () => { if (!full()) fn(); }); }
addEventListener('resize', () => fit()); addEventListener('orientationchange', () => setTimeout(fit, 250));
