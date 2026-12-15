import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearPierWalks,makeWalkCut} from '../../v2/viaduct_core.js';
const path={yanwu:true,pts:[
  {x:-486,z:805,y:1.76,hw:4},
  {x:-480,z:797,y:1.78,hw:4},
  {x:-474,z:789,y:1.81,hw:4}
]};
const make=(x=-480,z=797)=>({x,z,y0:-4,y1:12.4,nx:.6,nz:-.8,cols:[-3,3],hw:6});
test('观景桥压住柱组时，改为分跨步道的门架',()=>{
 const p=make();
 clearPierWalks([p],[path]);
 const [a,b]=p.cols;
 assert.ok(a< -5.4 && b>5.4);
 assert.ok(Math.abs(p.nx-.8)<.001&&Math.abs(p.nz-.6)<.001);
 assert.ok(p.hw*.8>b+1);
 assert.deepEqual([p.y0,p.y1],[ -4,12.4]);
 const prev=structuredClone(p);
 clearPierWalks([p],[path]);
 assert.deepEqual(p,prev);
});
test('边缘相切移开，既有非观景步道及其他桥梁的柱组保持原状',()=>{
 const p=make(-476,800),other=make(25,91),copy=structuredClone(other);
 clearPierWalks([p,other],[{...path,yanwu:false}]);
 assert.deepEqual(p,make(-476,800));clearPierWalks([p,other],[path]);
 assert.ok(Math.hypot(p.x+480,p.z-797)>5.4);
 assert.deepEqual(other,copy);
});

test('连续转折与斜交的岸栏只截去净宽，完整保留两侧',()=>{
 const w={yanwu:true,pts:[0,3,6].map(t=>({x:-500+t,z:782,hw:2,nx:0,nz:1}))};
 const cut=makeWalkCut([w]);
 assert.deepEqual(cut(-497,778,-497,786),[.25,.75]);
 assert.deepEqual(cut(-497,781,-497,783),[0,1]);
 assert.deepEqual(cut(-497,782,-497,786),[0,.5]);
 assert.deepEqual(cut(-499,779,-495,785),[1/6,5/6]);
 assert.equal(cut(-509,781,-509,783),null);
 assert.equal(makeWalkCut([])(-497,781,-497,783),null);
});
