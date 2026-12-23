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
const {festival, fromCode, SKIES} = await import('../js/season.js');
for (const [y,m,d,want] of [[2026,12,23,'christmas'],[2026,12,31,'newyear'],[2027,1,1,'newyear'],[2027,1,14,'kites'],
  [2027,3,22,'holi'],[2028,3,11,'holi'],[2026,11,8,'diwali'],[2027,10,29,'diwali'],[2028,10,17,'diwali'],[2029,11,5,'diwali'],[2027,7,1,null]])
  assert.equal(festival(new Date(y,m-1,d,12)),want,`${y}-${m}-${d}`);
for (const code of [0,3,45,51,61,65,73,82,86,95,99]) assert(SKIES[fromCode(code)],'code '+code);
console.log('Festival dates and weather codes passed');
