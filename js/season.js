// Decide what the sky over the drive should do. A festival comes first, then
// the live weather in Jaipur. Nothing in this file touches the scene.

const DAY = 86400000;

// Mean moon phase, good to about half a day. Diwali and Holi follow the moon,
// so work them out instead of keeping a table that runs out.
const NEW_MOON = Date.UTC(2000,0,6,18,14), MONTH = 29.530588853*DAY;
function moonIn(from,phase){
  const n = Math.ceil((from-NEW_MOON)/MONTH-phase);
  return NEW_MOON+(n+phase)*MONTH;
}
const dayOf = time => Math.floor((time+5.5*3600000)/DAY); // the date in India

export function festival(now = new Date()){
  const y = now.getFullYear(), m = now.getMonth()+1, d = now.getDate();
  if (m===12 && d>=18 && d<=30) return 'christmas';
  if ((m===12 && d===31) || (m===1 && d<=2)) return 'newyear';
  if (m===1 && d>=13 && d<=15) return 'kites';
  const today = Date.UTC(y,m-1,d)/DAY;
  if (m===2 || m===3){
    const holi = dayOf(moonIn(Date.UTC(y,1,26),.5));
    if (Math.abs(today-holi)<=1) return 'holi';
  }
  if (m===10 || m===11){
    const diwali = dayOf(moonIn(Date.UTC(y,9,15),0));
    if (today>=diwali-3 && today<=diwali) return 'diwali';
  }
  return null;
}

// WMO weather codes, as Open-Meteo reports them.
export function fromCode(code,cloud = 0){
  if (code>=95) return 'storm';
  if ((code>=71 && code<=77) || code===85 || code===86) return 'snow';
  if (code>=51 && code<=82) return code<=55 ? 'drizzle' : 'rain';
  if (code===45 || code===48) return 'mist';
  return code===3 || cloud>80 ? 'cloud' : 'clear';
}

const URL_NOW = 'https://api.open-meteo.com/v1/forecast?latitude=26.92&longitude=75.79&current=weather_code,cloud_cover,temperature_2m';
const FRESH = 30*60000;

// One small request at most every half hour, from the home page or the drive.
// Offline or blocked, the sky simply stays clear.
export async function jaipurWeather(){
  try {
    const kept = JSON.parse(localStorage.getItem('rg-weather') || 'null');
    if (kept && Math.abs(Date.now()-kept.at)<FRESH) return kept;
  } catch {}
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(),6000);
  try {
    const reply = await fetch(URL_NOW,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if (!reply.ok) return null;
    const {current} = await reply.json();
    if (!Number.isFinite(current?.weather_code)) return null;
    const now = {at:Date.now(),code:current.weather_code,cloud:+current.cloud_cover||0,temp:Math.round(current.temperature_2m)};
    try { localStorage.setItem('rg-weather',JSON.stringify(now)); } catch {}
    return now;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

// What each sky does to the city. `dull` greys the light, `haze` pulls the
// distance in, `tint` colours the air.
export const SKIES = {
  clear:    {},
  cloud:    {dull:.45, haze:.1, tint:0xc3c4cf},
  mist:     {dull:.62, haze:.72, tint:0xd3cdca},
  drizzle:  {dull:.72, haze:.28, tint:0x98a2b2, wet:.75, rain:.4},
  rain:     {dull:.95, haze:.4, tint:0x7f8a9d, wet:1, rain:1},
  storm:    {dull:1, haze:.5, tint:0x687287, wet:1, rain:1, thunder:true},
  snow:     {dull:.72, haze:.3, tint:0xa9b9d3, snow:1, flakes:1},
  christmas:{dull:.62, haze:.22, tint:0xa9b9d3, snow:1, flakes:1, tree:true},
  newyear:  {fireworks:true, night:true, tree:true},
  fireworks:{fireworks:true, night:true},
  diwali:   {fireworks:true, night:true},
  holi:     {holi:1, flakes:.55, powder:true},
  kites:    {kites:true}
};

const SAID = {
  christmas:'Merry Christmas. Jaipur gets its snow.',
  newyear:'Happy New Year. Look up.',
  diwali:'Happy Diwali. Look up.',
  holi:'Happy Holi. The streets are full of colour.',
  kites:'Makar Sankranti. The kites are out.',
  storm:'There’s a storm over Jaipur right now.', rain:'It’s raining in Jaipur right now.',
  drizzle:'It’s drizzling in Jaipur right now.', snow:'It’s snowing in Jaipur right now.', mist:'It’s misty in Jaipur right now.'
};
export const greeting = sky => SAID[sky] || '';
export const plainName = {christmas:'Christmas snow', newyear:'New Year fireworks', diwali:'Diwali fireworks', holi:'Holi', kites:'Makar Sankranti kites',
  clear:'clear', cloud:'cloudy', mist:'misty', drizzle:'drizzle', rain:'rain', storm:'thunderstorm', snow:'snow'};
