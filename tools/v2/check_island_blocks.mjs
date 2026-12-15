import assert from 'node:assert/strict';
import test from 'node:test';
import {islandLot,recede,cornice,blockTint,roofCourt} from '../../v2/island_blocks.js';
const site={s:3,p:[[9783,-6002],[9823,-6002],[9823,-5964],[9783,-5964]],h:109,k:.402};
const bin=()=>({pos:[],nrm:[],col:[],uv:[]});
test('保留手工模型、校园、寺庙、天井和特殊瓦顶',()=>{
  for(let st of ['xmu','temple'])assert.equal(islandLot(site,st),undefined);
  for(let p of [{hl:[site.p]},{rb:1},{pr:true},{h:4}]){
    assert.equal(islandLot({...site,...p},'res'),undefined);
  }
});
test('观音山退台不越出原占地，低层样式不改总高',()=>{
  const a=islandLot(site,'office'),p=recede(site.p,a);
  assert.equal(a.zone,'quay');assert.ok(a.step>0&&a.step<site.h*.25);
  for(const [x,z] of p)assert.ok(x>9783&&x<9823&&z>-6002&&z<-5964);
  assert.equal(islandLot({...site,h:15},'mid').step,0);
  assert.equal(islandLot({...site,h:72,p:[[0,0],[30,0],[30,7],[8,7],[8,20],[0,20]]},'office').step,0);
});
test('立面、屋顶属性连续且没有零法线，色板保留种子',()=>{
  for(const st of ['res','office','old','mid','villa'])for(let i=1;i<=20;i++){
    const o={...site,h:['old','villa'].includes(st)?14:site.h,k:i*.047},lot=islandLot(o,st),b=bin();
    const tint=blockTint(lot,[.5,.2,.1,o.k]);assert.equal(tint[3],o.k);
    cornice(b,lot,o.p,1,1+o.h-lot.step);
    if(lot.step)roofCourt(b,lot,1+o.h);
    assert.ok(b.pos.length>0&&b.pos.length%9===0);assert.equal(b.nrm.length,b.pos.length);
    assert.equal(b.col.length,b.pos.length);assert.equal(b.uv.length*3,b.pos.length*2);
    for(const v of [b.nrm,b.pos,b.uv,b.col])assert.ok(v.every(Number.isFinite));
    for(let j=0;j<b.nrm.length;j+=9)assert.ok(Math.abs(Math.hypot(...b.nrm.slice(j,j+3))-1)<.001);
  }
});

test('远景批次准确留出第二圈墙的属性空间',async()=>{
  const old=globalThis.location;
  let farWalls;
  try{
    if(!old)globalThis.location={search:''};
    ({farWalls}=await import('../../v2/street_finish.js'));
  }finally{if(!old)delete globalThis.location;}
  class Buffer {constructor(data,n){this.count=data.length/n;}}
  const pack=farWalls({InterleavedBuffer:Buffer,InterleavedBufferAttribute:class{}},[site],site.p.length);
  for(let i=0;i<8;i++)pack.quad(0,0,1,1,0,4,0,1,0,1,0,1,[1,1,1,.4],[0,4],1);
  assert.equal(pack.finish({setAttribute(){}}),32);
});
