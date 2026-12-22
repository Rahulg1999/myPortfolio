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
