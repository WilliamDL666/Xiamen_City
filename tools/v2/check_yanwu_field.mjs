import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerAthletics,courts,fromField,toField,oldGround,basketballArea,L,R,stadium} from '../../v2/yanwu_plan.js';
test('八道一圈 400 米，现有上弦场和体育中心保留',()=>{
  const ctx={sports:{tracks:[{id:'xsc'}],hoops:[{id:'other'}]}};
  registerAthletics(ctx);registerAthletics(ctx);
  const {tracks,hoops,pitches}=ctx.sports;
  assert.equal(tracks.length,2);assert.equal(hoops.length,39);
  assert.equal(pitches.length,1);assert.equal(tracks[1].lanes,8);
  assert.ok(Math.abs(2*L+2*Math.PI*R-400)<.00001);
  const {spot,goal}=pitches[0];
  assert.ok(Math.abs(Math.hypot(spot.x-goal.x,spot.z-goal.z)-11)<1e-6);
  for(let i=-42;i<42;i++)for(let j=-45;j<=45;j++)assert.ok(stadium(...fromField(j,i)));
});
test('场地只去掉演武旧红跑道，上弦场和主路不受影响',()=>{
  assert.ok(oldGround([[[48.16,644.27],[51.04,643.4],[54.23,640.99],[61.78,630.15],[98.78,552.65],[102.8,538.38]]]));
  assert.equal(oldGround([[[201,708],[202,720],[235,673]]]),false);
  assert.equal(stadium(-15,426),false);
});
test('十九片球场不相叠，投篮的罚球线与三分线瞄准对应篮筐',()=>{
  const ctx={};registerAthletics(ctx);
  assert.equal(courts.length,19);
  assert.equal(new Set(ctx.sports.hoops.map(o=>o.id)).size,38);
  for(const [x,z] of courts){
    assert.ok(basketballArea(...fromField(x,z)));
    for(const [u,v] of courts)if(x!==u||z!==v)assert.ok(Math.abs(x-u)>16.72||Math.abs(z-v)>=30);
    const [a,b]=toField(...fromField(x,z));
    assert.ok(Math.hypot(a-x,b-z)<1e-7);
  }
  for(const h of ctx.sports.hoops){
    for(const [k,m] of [['ft',4.225],['tp',6.75]])assert.ok(Math.abs(Math.hypot(h.x-h[k].x,h.z-h[k].z)-m)<1e-6);
  }
});
