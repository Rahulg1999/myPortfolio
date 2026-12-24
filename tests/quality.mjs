import assert from 'node:assert/strict';
import {graphicsProfile} from '../js/quality.js';

function simulate(profile,seconds,rate){
  for (let i=0; i<seconds*rate; i++) profile.sample(1/rate);
}

const retina = graphicsProfile('max',false,1440,900,2);
simulate(retina,30,7);
assert.equal(retina.dpr,2);
assert.equal(retina.effects,true);
const large = graphicsProfile('max',false,3840,2160,2);
assert(large.dpr**2*3840*2160 <= 6000001);
assert.equal(large.effects,true);

const auto = graphicsProfile('auto',false,1440,900,2);
simulate(auto,6,30);
auto.sample(4);
simulate(auto,4,30);
assert.equal(auto.dpr,1.5,'one stall at a stable 30 fps must not lower quality');
simulate(auto,6,20);
assert.equal(auto.dpr,1.25);
assert.equal(auto.effects,true);
simulate(auto,4,8);
assert.equal(auto.dpr,.6);
assert.equal(auto.effects,false);
simulate(auto,80,60);
assert.equal(auto.tier,0,'Auto must recover all the way after a slow stretch');
assert.equal(auto.effects,true);

const touch = graphicsProfile('auto',true,390,844,3);
assert.equal(touch.dpr,1.5);
assert.equal(touch.effects,false);
const touchMax = graphicsProfile('max',true,390,844,3);
assert.equal(touchMax.dpr,2);
assert.equal(touchMax.effects,true);
console.log('Graphics profile checks passed');

// Festivals land on the right days, including the ones that follow the moon.
const {festival, upcoming, fromCode, SKIES} = await import('../js/season.js');
for (const [y,m,d,want] of [[2026,12,23,'christmas'],[2026,12,31,'newyear'],[2027,1,1,'newyear'],[2027,1,14,'kites'],
  [2027,3,22,'holi'],[2028,3,11,'holi'],[2026,11,8,'diwali'],[2027,10,29,'diwali'],[2028,10,17,'diwali'],[2029,11,5,'diwali'],[2027,7,1,null]])
  assert.equal(festival(new Date(y,m-1,d,12)),want,`${y}-${m}-${d}`);
// Neon Runner dresses for the next festival. Dates checked against published calendars for 2026 and 2027.
for (const [y,m,d,want,today] of [[2026,8,15,'teej',true],[2026,10,20,'dussehra',true],[2026,11,8,'diwali',true],[2026,11,30,'christmas',false],[2026,12,25,'christmas',true],[2027,1,1,'newyear',true],[2027,1,14,'kites',true],
  [2027,2,11,'holi',false],[2027,3,22,'holi',true],[2027,4,10,'akha',false],[2027,5,9,'akha',true],[2027,8,4,'teej',true],[2027,9,20,'dussehra',false],[2027,10,9,'dussehra',true],[2027,10,29,'diwali',true]]){
  const look = upcoming(new Date(y,m-1,d,12)); assert.deepEqual([look.name,look.today],[want,today],`${y}-${m}-${d}`); }
// Ten years of Holi and Diwali, to a day, including the leap-month years.
const moonDays = {2026:['3-4','11-8'],2027:['3-22','10-29'],2028:['3-11','10-17'],2029:['3-1','11-5'],2030:['3-20','10-26'],2031:['3-9','11-14'],2032:['3-27','11-2'],2033:['3-16','10-22'],2034:['3-5','11-10'],2035:['3-24','10-30']};
for (const [y,[holi,diwali]] of Object.entries(moonDays)) for (const [md,want] of [[holi,'holi'],[diwali,'diwali']]){ const [m,d] = md.split('-').map(Number); assert.equal(festival(new Date(+y,m-1,d,12)),want,`${want} ${y}`); assert.equal(upcoming(new Date(+y,m-1,d,12)).name,want,`${want} ${y}, game`); }
for (let i = 0; i<3700; i++){ const day = new Date(2026,0,1+i,12), {id} = upcoming(day); assert(id,'nothing to wear on '+day.toDateString()); }
for (const code of [0,3,45,51,61,65,73,82,86,95,99]) assert(SKIES[fromCode(code)],'code '+code);
console.log('Festival dates and weather codes passed');
