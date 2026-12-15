import test from 'node:test';
import assert from 'node:assert/strict';
import {flowerCalendar,flowerStreets,installFlowerStreets} from '../../v2/island_bloom.js';
test('与天气同历，跨年、闰日和存档回退连续',()=>{
  for(let t=-770;t<790*1440;t+=57){
    const today=flowerCalendar(t),next=flowerCalendar(t+1);
    assert.ok(today.every((v,i)=>v>=0&&v<=1&&Math.abs(next[i]-v)<.001));
    assert.ok(today.every((v,i)=>Math.abs(v-flowerCalendar(t)[i])<1e-11));
  }
  for(const [i,d] of [96,193,298,1].entries())assert.ok(flowerCalendar(d*1440)[i]>.99);
  assert.ok(flowerCalendar(321*1440)[4]>.87);
});
test('行道树保留路段差异，山林和棕榈不染色',()=>{
  const route=flowerStreets([['莲前西路',[[5290,-4100],[5780,-4160]]]]);
  assert.equal(route([5330,-4107,1],.705),5);
  assert.equal(route([5600,-4137,1],.705),4);
  assert.equal(flowerStreets([])([5600,-4137,1],.705),1);
  assert.equal(route([17,330,2],.705),3);
  assert.equal(route([17,330,2],.023),0);
  for(let i=0;i<100;i++)for(const type of [0,3])assert.equal(route([5330,-4107,type],i/100),0);
});
test('共享原批次及花历，仅游戏时钟变化才更新',()=>{
  class Vec{fromArray(a){this.list=a;}}
  const ctx={W:{names:[]},THREE:{Vector4:Vec}},m={customProgramCacheKey:()=>'',onBeforeCompile(){}};
  installFlowerStreets(ctx,[m]);const v=ctx.islandSeason.phase.value,start=v.list;
  ctx.onFrame[0]();assert.equal(v.list,start);
  ctx.game={clock:()=>193*1440};ctx.onFrame[0]();assert.ok(v.list[1]>.95);
  const sh={uniforms:{},vertexShader:'#include <color_vertex>',fragmentShader:''};
  m.onBeforeCompile(sh);
  assert.equal(sh.uniforms.uFlowerWeights.value,v);
  assert.match(sh.vertexShader,/vColor\.b=color\.b/);
});
