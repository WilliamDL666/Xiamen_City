import assert from 'node:assert/strict';
import {skyAt} from '../../v2/sky_cycle.js';
function sample(t){
  const ph=t<330||t>=1140?'night':t<420?'dawn':t<1020?'day':'dusk';
  return skyAt(t,ph);
}
let last=sample(0);
for(let t=.5;t<=1440;t+=.5){
  const now=sample(t);
  assert(Number.isFinite(now.altitude)&&now.night>=0&&now.night<=1);
  assert(Math.abs(now.night-last.night)<.035);
  if(t>330&&t<=1140){
    assert(now.azimuth>=last.azimuth);
    assert(t<=734?now.altitude>=last.altitude:now.altitude<=last.altitude);
  }
  last=now;
}
for(const t of [350,1118])assert(Math.abs(sample(t).altitude)<1e-6);
assert.equal(skyAt(720,'night').night,1);
assert.equal(skyAt(1200,'day').night,0);
assert.deepEqual(skyAt(1440+380,'dawn'),sample(380));
console.log('逐半分钟验证全天高度、方位、昼夜交界、手动切换和跨日。');
