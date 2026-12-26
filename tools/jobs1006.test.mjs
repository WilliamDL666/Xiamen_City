// node --test tools/jobs1006.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {expandJobs,roleOf,extraPay} from '../v2/shift_sites.js';

test('接入商超、酒店和机场后，所有分店工号唯一，沿用六个原职业',()=>{
  const old=['milktea','waiter','courier','cook','stall','tour'].map(id=>({id}));
  const world=(x,z)=>[x,z],hotel={world,Y:2};
  const stores=['huli','wuyuan','lianban','sm','mixc'].map(id=>({id,world,level:2,yaw:0}));
  const checkin=['T3','T4'].flatMap(hub=>Array.from({length:5},()=>({hub,x:10,y:8,z:20,yaw:0})));
  const all=expandJobs({hypermarket:{stores},kempinski:{...hotel,inns:{byId:()=>hotel}},places:{airport:{checkin}}},old);
  assert.equal(old.length,6);
  assert.equal(all.length,50);
  assert.equal(new Set(all.map(j=>j.id)).size,all.length);
  assert.equal(new Set(all.map(roleOf)).size,16);
  assert.deepEqual(all.find(j=>j.id==='stall_beach').hours,[16*60,60]);
  for(const j of all.slice(6)){
    const {x,z,yaw}=j.st0;
    assert.ok([x,z,yaw].every(Number.isFinite),j.id);
    const [a,b]=j.hours;
    assert.ok(a>=0&&a<1440&&b>=0&&b<=1440&&((b-a+1440)%1440>0||b-a===1440),j.id);
  }
});

test('补贴按分店的工种发放，整点切换，雨天配送不与夜班叠加',()=>{
  const at=(role,h,rain=0)=>extraPay({id:'分店',role},h*60,rain)[0];
  assert.equal(at('courier',21,1),8);
  assert.equal(at('courier',21),6);
  assert.equal(at('ground',7),5);
  assert.equal(at('ground',10),0);
  assert.equal(at('stock',11),6);
  assert.equal(at('bell',14),0);
  assert.equal(at('lens',18),5);
  assert.equal(at('lens',19),0);
});

test('上弦场两块草坪不进入看台、楼梯或碰撞区，场内也不生成树',async()=>{
  // 只调用场馆的地面、禁种和碰撞查询。阻止后台的 WebGL 模型加载。
  const hook=registerHooks({resolve(id,ctx,next){
    const source=id.startsWith('three/addons/utils/BufferGeometryUtils')?'export function mergeGeometries(){}':
      id.startsWith('./toyfolk.js')?'export function makeFolk(){}':
      id.startsWith('./sportprops.js')?'export function loadProp(){return new Promise(()=>{})} export function placeProp(){}':null;
    return source?{url:'data:text/javascript,'+encodeURIComponent(source),shortCircuit:true}:next(id,ctx);
  }});
  try{
    const {makeXianchang}=await import('../v2/xianchang.js');
    const ctx={ground:()=>2,streetData:{lanes:[]},surfaces:[]};
    const field=await makeXianchang(ctx);
    assert.equal(ctx.sports.pitches.length,1);
    assert.equal(ctx.sports.tracks[0].lanes,6);
    const cos=Math.cos(field.ang),sin=Math.sin(field.ang);
    for(const [u,v,w,d] of [[-4,0,100,64],[107.6,1.6,38,58]]){
      for(let i=-w/2;i<=w/2;i++)for(let j=-d/2;j<=d/2;j++){
        const x=field.C[0]+(u+i)*cos-(v+j)*sin,z=field.C[1]+(u+i)*sin+(v+j)*cos;
        assert.ok(ctx.noTree(x,z));
        assert.ok(ctx.surfaces.every(query=>query(x,z)==null),'看台越界 '+[x,z]);
        assert.ok(!ctx.blockers.some(hit=>hit(x,z,2)));
      }
    }
  }finally{hook.deregister()}
});
