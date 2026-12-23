// The season on the page itself: snow, sky shots, kites, gulal or rain, drawn
// on two flat canvases. One sits behind the first screen's text and phone. The
// other is a light scatter that takes over as the visitor moves down the page.
// The drive has its own weather in weather.js; both read the same calendar.
import {festival, fromCode, jaipurWeather, greeting} from './season.js';

const root = document.documentElement, home = document.getElementById('home');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:760px)');
const TAU = Math.PI*2, rand = (a,b) => a+Math.random()*(b-a), pick = list => list[Math.random()*list.length|0];
const GULAL = ['#ef2f72','#ffb21c','#1fb878','#2f74f0','#a13ee0'];
const SPARKS = ['#ffb03a','#ff3f5e','#23d3a6','#5b8cff','#ff56c8','#ffe0a0'];

// What the page shows for each sky. Skies that need a scene, such as mist, stay in the drive.
const LOOK = {
  christmas:{fall:'snow',settle:true}, snow:{fall:'snow',settle:true}, newyear:{fall:'fire'}, diwali:{fall:'fire'}, fireworks:{fall:'fire'},
  holi:{fall:'gulal'}, kites:{fall:'kites'}, drizzle:{fall:'rain',amount:.45}, rain:{fall:'rain',amount:1}, storm:{fall:'rain',amount:1}
};
const NAMES = {snow:'snow',fire:'sky shots',gulal:'colours',kites:'kites',rain:'rain'};

const ICONS = {
  snow:'M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.6l3.3-.9-.9-3.3M20.4 13.4l-3.3.9.9 3.3M20.4 10.6l-3.3-.9.9-3.3M3.6 13.4l3.3.9-.9 3.3',
  fire:'M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6',
  rain:'M12 3c4 5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2-6 6-11Z',
  kites:'M12 2l7 8-7 9-7-9ZM12 2v17M5 10h14M12 19l3 3',
  gulal:'M8 8h.1M15 6h.1M17 13h.1M9 15h.1M13 19h.1M12 11h.1'
};

function layer(parent,cls){
  const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden','true'); parent.prepend(c);
  const g = c.getContext('2d'), it = {c,g,w:0,h:0};
  it.fit = () => {
    const w = c.clientWidth, h = c.clientHeight, d = 1; // soft shapes, so one pixel per point is enough
    if (w===it.w && h===it.h && d===it.d) return;
    Object.assign(it,{w,h,d}); c.width = Math.round(w*d); c.height = Math.round(h*d); g.setTransform(d,0,0,d,0,0);
  };
  return it;
}

// Snow has to read on cream paper as well as at night. By day the flakes take a
// cool blue, and the larger ones are six-armed crystals.
function sprite(size,paint){ const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size/2,size/2); paint(g,size/2); return c; }
const dot = (core,edge) => sprite(32,(g,r) => { const f = g.createRadialGradient(0,0,0,0,0,r); f.addColorStop(0,core); f.addColorStop(.45,core); f.addColorStop(1,edge); g.fillStyle = f; g.fillRect(-r,-r,r*2,r*2); });
const crystal = color => sprite(56,(g,r) => {
  g.strokeStyle = color; g.lineWidth = 3.4; g.lineCap = 'round';
  for (let k=0;k<6;k++){ g.rotate(Math.PI/3); g.beginPath(); g.moveTo(0,0); g.lineTo(0,-r*.86); g.moveTo(0,-r*.5); g.lineTo(r*.24,-r*.72); g.moveTo(0,-r*.5); g.lineTo(-r*.24,-r*.72); g.stroke(); }
});
const DAY = [dot('rgba(142,180,232,.95)','rgba(142,180,232,0)'),crystal('#7da6e0')], NIGHT = [dot('rgba(255,255,255,.95)','rgba(200,222,255,0)'),crystal('#eaf2ff')];

const make = {
  snow:(l,near) => { const k = Math.random(); return {x:rand(-20,l.w+20),y:rand(-l.h,l.h),r:near ? 2.6+4.6*k*k : 1.8+3.9*k*k,v:near ? 34+34*k : 22+38*k,s:rand(0,TAU),q:rand(.5,1.3),a:near ? .85 : .55+.4*k}; },
  gulal:l => ({x:rand(-20,l.w+20),y:rand(-l.h,l.h),r:rand(2,6),v:rand(10,24),s:rand(0,TAU),q:rand(.3,.8),a:rand(.25,.6),c:pick(GULAL)}),
  rain:l => { const k = Math.random(); return {x:rand(-60,l.w+60),y:rand(-l.h,l.h),r:12+18*k,v:620+340*k,a:.16+.24*k}; },
  kites:(l,near,i) => ({x:rand(0,l.w),y:rand(l.h*.1,l.h*.8),r:rand(10,24),v:rand(5,14)*(i%2 ? 1 : -1),s:rand(0,TAU),q:rand(.5,1.1),a:.9,c:pick(SPARKS),k:pick(GULAL)})
};
function count(fall,l,near){
  const area = Math.min(1.5,l.w*l.h/1100000);
  if (near) return fall==='snow' ? Math.round(small.matches ? 13 : 30*area) : fall==='gulal' ? Math.round(small.matches ? 8 : 18*area) : 0;
  return Math.round({snow:small.matches ? 54 : 120,gulal:60,rain:150,kites:small.matches ? 5 : 9}[fall]*(small.matches ? 1 : area));
}

function draw(l,bits,fall,dt,t,strength){
  const {g,w,h} = l, dark = root.classList.contains('night') || l.dark, wind = Math.sin(t*.21)*9+6;
  for (const b of bits){
    g.globalAlpha = b.a*strength;
    if (fall==='rain'){
      b.y += b.v*dt; b.x -= b.v*dt*.16;
      if (b.y>h+30){ b.y = rand(-120,-20); b.x = rand(0,w+140); }
      g.strokeStyle = dark ? '#cfe0ff' : '#4f77ad'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(b.x,b.y); g.lineTo(b.x+b.r*.16,b.y-b.r); g.stroke(); continue;
    }
    if (fall==='kites'){
      b.x += b.v*dt; const x = b.x+Math.sin(t*b.q+b.s)*16, y = b.y+Math.sin(t*b.q*1.6+b.s)*10, r = b.r;
      if (b.x>w+60) b.x = -50; if (b.x<-60) b.x = w+50;
      g.save(); g.translate(x,y); g.rotate(Math.sin(t*b.q*1.3+b.s)*.32+.2);
      g.strokeStyle = dark ? '#ffffff55' : '#56325340'; g.lineWidth = 1; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(r*.6,r*5,r*4,r*9); g.stroke();
      g.fillStyle = b.c; g.beginPath(); g.moveTo(0,-r); g.lineTo(r*.74,-r*.1); g.lineTo(0,r); g.lineTo(-r*.74,-r*.1); g.fill();
      g.fillStyle = b.k; g.beginPath(); g.moveTo(0,-r); g.lineTo(0,r); g.lineTo(-r*.74,-r*.1); g.fill();
      g.beginPath(); g.moveTo(0,r); g.lineTo(r*.3,r*1.55); g.lineTo(-r*.3,r*1.5); g.fill(); g.restore(); continue;
    }
    b.y += b.v*dt; b.x += (wind*(.4+b.r*.12)+Math.sin(t*b.q+b.s)*14)*dt;
    if (b.y>h+10){ b.y = rand(-40,-8); b.x = rand(-20,w+20); }
    if (b.x>w+24) b.x = -20; else if (b.x<-24) b.x = w+20;
    if (fall==='snow'){
      const big = b.r>4.1, R = b.r*(big ? 1.75 : 1.25), art = (dark ? NIGHT : DAY)[+big];
      if (big){ g.save(); g.translate(b.x,b.y); g.rotate(b.s+t*b.q*.45); g.drawImage(art,-R,-R,R*2,R*2); g.restore(); }
      else g.drawImage(art,b.x-R,b.y-R,R*2,R*2);
    }
    else { g.fillStyle = b.c; g.beginPath(); g.arc(b.x,b.y,b.r,0,TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}

/* ---------- sky shots ---------- */
const shells = []; let nextShell = .5, round = 0;
function fire(l,dt,t){
  const {g,w,h} = l, dark = root.classList.contains('night');
  if (t>nextShell){
    const n = ++round%4===0 ? 3 : 1+(Math.random()<.5);
    for (let i=0;i<n;i++) shells.push({x:rand(w*.06,w*.94),y:h*rand(.12,.5),t:-.85-i*.25,c:pick(SPARKS),r:rand(105,190)*(small.matches ? .62 : 1),k:round%4});
    nextShell = t+rand(.8,1.6);
  }
  g.globalCompositeOperation = dark ? 'lighter' : 'source-over'; g.lineCap = 'round';
  for (const s of shells){
    s.t += dt;
    if (s.t<0){
      const k = Math.max(0,1+s.t/.85); if (s.t<-.85) continue;
      const up = 1-(1-k)*(1-k), y = h+(s.y-h)*up; g.globalAlpha = .8*(1-k*.6); g.strokeStyle = '#ffb765'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x,y); g.lineTo(s.x,y+26*(1-k)+6); g.stroke(); continue;
    }
    const life = 2.1, a = 1-s.t/life; if (a<=0) continue;
    if (s.t<.45){ const f = g.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*.9); f.addColorStop(0,s.c); f.addColorStop(1,'transparent'); g.globalAlpha = (1-s.t/.45)*(dark ? .5 : .28); g.fillStyle = f; g.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2); }
    const at = q => s.r*(1-Math.exp(-3*Math.max(0,q))), n = 64;
    g.strokeStyle = s.c; g.lineWidth = dark ? 2.2 : 2.4; g.globalAlpha = Math.min(1,a*1.5)*(dark ? .95 : .8);
    g.beginPath();
    for (let i=0;i<n;i++){
      const v = i*2.39996, z = s.k===1 ? 1 : .45+.55*Math.sqrt((i+.5)/n), dx = Math.cos(v)*z, dy = Math.sin(v)*z*(s.k===1 ? .4 : 1), o = at(s.t), p = at(s.t-.2), d1 = 26*s.t*s.t, d0 = 26*Math.max(0,s.t-.2)**2;
      g.moveTo(s.x+dx*p,s.y+dy*p+d0); g.lineTo(s.x+dx*o,s.y+dy*o+d1);
    }
    g.stroke();
    // Bright tips, twinkling as they fade.
    g.fillStyle = dark ? '#fff6dc' : s.c; g.beginPath();
    for (let i=0;i<n;i++){ const v = i*2.39996, z = s.k===1 ? 1 : .45+.55*Math.sqrt((i+.5)/n), o = at(s.t); if (s.t>.9 && Math.sin(t*22+i*5)<0) continue; const x = s.x+Math.cos(v)*z*o, y = s.y+Math.sin(v)*z*(s.k===1 ? .4 : 1)*o+26*s.t*s.t; g.moveTo(x+1.7,y); g.arc(x,y,1.7,0,TAU); }
    g.fill();
  }
  while (shells.length && shells[0].t>2.2) shells.shift();
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// A drift along the foot of the first screen, and a cap on the phone.
function drift(l,k){
  const {g,w,h} = l, dark = root.classList.contains('night'), top = (small.matches ? 17 : 34)*k;
  for (const [amp,off,col] of [[1.35,.8,dark ? '#5a78b8' : '#d5e5fb'],[1,0,dark ? '#a9c2ee' : '#ffffff']]){
    const f = g.createLinearGradient(0,h-top*1.7,0,h); f.addColorStop(0,col); f.addColorStop(1,dark ? '#7f9bd0' : '#fff9ed');
    g.fillStyle = f; g.beginPath(); g.moveTo(0,h);
    for (let x=0;x<=w+12;x+=12) g.lineTo(x,h-top*amp*(.62+.24*Math.sin(x*.0061+off*5)+.14*Math.sin(x*.017+off*9)));
    g.lineTo(w,h); g.fill();
  }
}
function cap(){
  const phone = home?.querySelector('.device'); if (!phone || phone.querySelector('.snowcap')) return;
  phone.insertAdjacentHTML('beforeend','<svg class="snowcap" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true"><path class="under" d="M8 34C4 20 26 11 52 14 74 1 104 3 122 9 146-1 178 1 196 9 222 2 252 8 266 15 288 15 298 25 292 35 286 44 276 40 268 34 258 44 244 41 236 33 224 45 208 40 200 32 186 42 168 40 160 31 146 41 126 42 118 32 104 44 86 41 78 33 66 43 50 42 42 34 30 44 12 44 8 34Z"/><path d="M8 28C6 17 28 9 52 12 74 0 104 1 122 8 146-2 178 0 196 8 222 1 252 6 266 13 286 13 296 21 291 29 284 36 276 33 268 28 258 36 244 34 236 27 224 37 208 33 200 26 186 35 168 33 160 25 146 34 126 35 118 26 104 36 86 34 78 27 66 35 50 35 42 28 30 36 13 37 8 28Z"/></svg>');
}

/* ---------- run ---------- */
let look = null, back = null, front = null, far = [], close = [], raf = 0, last = 0, clock = 0, build = 0, off = false, share = 1, skip = false, blank = false, button = null, sky = '';
try { off = localStorage.getItem('rg-season') === 'off'; } catch {}

const showing = () => look && !off && !document.hidden && !root.classList.contains('immersive');
function fill(){
  for (const l of [back,front]) l?.fit();
  if (look.fall==='fire'){ far = close = []; return; }
  far = back ? Array.from({length:Math.round(count(look.fall,back)*(look.amount||1))},(_,i) => make[look.fall](back,false,i)) : [];
  close = front ? Array.from({length:count(look.fall,front,true)},(_,i) => make[look.fall](front,true,i)) : [];
}
function frame(now){
  raf = 0; if (!showing()) return;
  raf = requestAnimationFrame(frame);
  // Full-screen canvases are costly to repaint, so draw at half the page's
  // rate, and only the layer that is in view. Scrolling stays smooth.
  if (skip = !skip) return;
  const dt = Math.min(.08,last ? (now-last)/1000 : .03); last = now; clock += dt; build = Math.min(1,build+dt/7);
  if (back && share>.02){
    back.g.clearRect(0,0,back.w,back.h);
    if (look.fall==='fire') fire(back,dt,clock); else draw(back,far,look.fall,dt,clock,1);
    if (look.settle) drift(back,.35+.65*build);
  }
  // Pages without the first screen get a short flurry that fades away.
  const strength = home ? 1 : Math.min(1,(22-clock)/4);
  const ahead = !home || share<.45;
  if (front && !ahead && !blank){ front.g.clearRect(0,0,front.w,front.h); blank = true; }
  if (front && ahead){
    blank = false; front.g.clearRect(0,0,front.w,front.h);
    if (strength<=0){ front.c.remove(); cancelAnimationFrame(raf); look = null; return; }
    if (look.fall==='fire'){ if (!home) fire(front,dt,clock); } else draw(front,close,look.fall,dt,clock,strength);
  }
}
function still(){ // Reduced motion: the snow has already settled.
  if (back && look?.settle && !off){ back.fit(); back.g.clearRect(0,0,back.w,back.h); drift(back,1); }
}
function wake(){
  root.classList.toggle('snowed',!!(look?.settle && !off));
  for (const l of [back,front]) if (l) l.c.hidden = off;
  if (calm.matches) return still();
  if (showing() && !raf){ last = 0; raf = requestAnimationFrame(frame); }
}
function control(){
  if (button || !home || calm.matches) return;
  const place = document.getElementById('skySwitch'); if (!place) return;
  button = document.createElement('button'); button.type = 'button'; button.id = 'seasonSwitch';
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[look.fall]}"/></svg>`;
  button.addEventListener('click',() => { off = !off; try { localStorage.setItem('rg-season',off ? 'off' : 'on'); } catch {} label(); wake(); });
  place.after(button); label();
}
function label(){
  if (!button) return;
  const what = NAMES[look.fall];
  button.setAttribute('aria-pressed',String(!off)); button.setAttribute('aria-label','Show '+what);
  button.title = (greeting(sky) ? greeting(sky)+' ' : '')+(off ? 'Turn on '+what : 'Turn off '+what)+(look.fall==='rain' ? '. Weather by Open-Meteo' : '');
}

async function start(){
  const asked = new URLSearchParams(location.search).get('sky');
  sky = LOOK[asked] ? asked : asked ? '' : festival() || '';
  // On an ordinary day, the home page checks the sky over Jaipur.
  if (!sky && !asked && home){ const now = await jaipurWeather(); if (now) sky = fromCode(now.code,now.cloud); }
  look = LOOK[sky]; if (!look) return;
  if (home){ back = layer(home,'season-back'); if (look.settle) cap(); control(); }
  front = layer(document.body,'season-front');
  if (!home){
    front.c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
    const tone = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [255,255,255]).map(Number);
    front.dark = tone[3]!==0 && tone[0]*.3+tone[1]*.6+tone[2]*.1<110;
  }
  if (look.fall==='fire' && home) window.RG?.festiveNight?.();
  fill(); wake();
  if (home) new IntersectionObserver(([e]) => { share = e.intersectionRatio; },{threshold:[0,.05,.45,.5,1]}).observe(home);
  let timer; addEventListener('resize',() => { clearTimeout(timer); timer = setTimeout(() => { fill(); still(); },160); });
  document.addEventListener('visibilitychange',wake);
  new MutationObserver(() => { wake(); if (calm.matches) still(); }).observe(root,{attributes:true,attributeFilter:['class']});
  calm.addEventListener('change',() => location.reload());
}
// Let the page finish its own entrance first.
const idle = window.requestIdleCallback || (f => setTimeout(f,300));
if (document.readyState==='complete') idle(start); else addEventListener('load',() => idle(start),{once:true});
