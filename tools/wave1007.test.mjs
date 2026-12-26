// node --test tools/wave1007.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,newRun,frame,route,sweep,swing} from '../v2/surf_course.js';
import {guideArt,appIcon,siteArt} from '../v2/wave_art.js';
import {existsSync} from 'node:fs';
const key={forward:0,right:0,jump:false};
const step=(r,n=1,k={})=>{for(let i=0;i<n;i++)advance(r,{...key,...k},.02)};

test('起跑倒数不计时，踏空回位、持续计时',()=>{
 const r=newRun();step(r,100,{forward:1});assert.equal(r.t,0);assert.equal(r.z,8);
 step(r,40);step(r,39,{right:1});assert.ok(r.slip>0);step(r,50);
 assert.equal(r.lives,1);assert.equal(r.idx,0);assert.equal(r.x,-24);assert.ok(r.t>2*.8)
});
test('按移动键和跳跃走完 24 台并通过两次折返，结算锁时',()=>{
 const r=newRun(),events=new Set();
 const go=(n,f=0,u=0,jump=false)=>{
  for(let m=0;m<n;m++)events.add(advance(r,{forward:f,right:u,jump:!m&&jump},.02));
 };
 go(143);
 for(let attempt=0;attempt<70&&!r.done;attempt++){
  for(let k=0;k<120&&(r.slip||r.turn||!r.land);k++)go(1);
  const p=frame(r.idx+1,r.t+.77),dx=p.x-r.x,dz=p.z-r.z;
  const along=dx*Math.sin(r.yaw)-dz*Math.cos(r.yaw),side=dx*Math.cos(r.yaw)+dz*Math.sin(r.yaw);
  const a=Math.min(14,Math.round(Math.abs(side)*Math.SQRT2/.1144));
  go(a,1,Math.sign(side),true);go(Math.min(38-a,Math.round(along/.1144-a/Math.SQRT2)),1,0,a===0);
  if(!r.done)go(3)
 }
 assert.ok(events.has('turn'));assert.ok(events.has('finish'));assert.equal(r.idx,23);
 assert.equal(r.yaw,Math.PI);const end=r.t;go(50,1,1,true);assert.equal(r.t,end)
});
test('飞旋杆、摆锤在可见位置命中，高跳可以避开低杆',()=>{
 for(const i of [6,8,15,17]){
  const a=route[i],r={...newRun(),idx:i,x:a.x,y:a.h,z:a.z,count:0};
  for(let k=0;k<200&&!r.slip;k++)step(r);
  assert.equal(r.lives,1);
  if(i<10)assert.ok(Math.abs(Math.sin(sweep(i,r.t)))<.165);
  else assert.ok(Math.abs(Math.sin(swing(i,r.t)))<.25);
 }
 const d=route[8],r={...newRun(),idx:8,land:false,x:d.x,z:d.z,y:d.h+1.1,t:1.33/1.85,count:0};
 step(r);assert.equal(r.lives,0)
});
test('移动浮桥带动静止角色，刷新步长变化不会把人甩下',()=>{
 for(const i of [11,12,16,18]){
  const d=frame(i,0),r={...newRun(),idx:i,land:true,x:d.x,z:d.z,y:d.h,count:0};
  for(let j=0;j<250;j++)advance(r,key,j%2?.025:.008);
  const p=frame(i,r.t);assert.ok(Math.hypot(r.x-p.x,r.z-p.z,r.y-p.h)<1e-5);assert.equal(r.lives,0)
 }
});
test('手机、导览和球场的资源文件存在，原来重名的图标有区分',()=>{
 const img=k=>appIcon(k).match(/src="([^"]+)"/)[1];
 assert.notEqual(img('action'),img('play'));assert.notEqual(img('lenses'),img('photos'));
 for(const path of [img('action'),img('links'),guideArt({n:'厦门文化艺术中心'}),guideArt({n:'风浪冒险乐园'}),siteArt({trip:'rail'}),...[0,1,2].map(kind=>siteArt({kind}))]){
  assert.ok(existsSync(new URL(path,new URL('../v2/',import.meta.url))),path)
 }
});
