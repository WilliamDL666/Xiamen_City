import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hotelSwimming} from '../v2/stay_swim.js';

function fixture(rot=.92){
 const c=Math.cos(rot),s=Math.sin(rot),X=135,Z=-630, Y=46;
 const water={X:1,Z:3,A:20,B:8,level:-.08,wake:{set(...v){this.v=v}}};
 const pool={rot,Y,water,
   world:(x,z)=>[X+x*c+z*s,Z-x*s+z*c],
   local:(x,z)=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c]};
 const ctx={hotelVenues:{active:pool},lagoonKeys:{},game:{S:{st:100}}};
 const [x,z]=pool.world(-8.9,3);
 const p={x,z,y:Y+.056,yaw:rot+Math.PI/2,air:false};
 const swim=hotelSwimming(ctx,null);
 const tick=(n,fz=1,fx=0)=>{for(let i=0;i<n&&swim.active;i++)swim.update(p,.04,fx,fz)};
 return {ctx,p,pool,swim,tick};
}

test('池边和别的楼层不会误入水，进水后脚底在水下',()=>{
 const {p,swim,pool}=fixture();
 assert.equal(swim.detect({...p,y:p.y-4}),false);
 assert.equal(swim.detect({...p,air:true}),false);
 assert.equal(swim.detect(p,...pool.world(-9.2,3)),false);
 assert.equal(swim.detect(p),true);
 assert.ok(p.y<pool.Y-1);
 assert.equal(swim.near(p),pool);
});
test('不同方向的泳池都可完整往返，触边后自动上岸',()=>{
 for(const angle of [0,Math.PI/2,2.59,-1.83]){
   const {p,ctx,swim,tick,pool}=fixture(angle);
   swim.detect(p);
   ctx.lagoonKeys.ShiftLeft=true;
   tick(179);
   assert.equal(swim.state.lengths,1);
   assert.equal(swim.active,true);
   assert.ok(swim.state.speed>2.6);
   tick(210,-1);
   assert.equal(swim.state.lengths,2);
   assert.ok(Math.abs(swim.state.meters-37.92)<.01);
   assert.equal(swim.active,false);
   assert.ok(pool.local(p.x,p.z)[0]<-9);
   assert.ok(ctx.game.S.st<100);
   assert.deepEqual(pool.water.wake.v,[100,100,0,0]);
 }
});
test('能踩水和横游，游到池边才可爬出，自动避让障碍',()=>{
 const {p,swim,tick,ctx,pool}=fixture();
 swim.detect(p);tick(110);
 assert.equal(swim.climb(p),false);
 const d=swim.state.meters;
 tick(30,0);
 assert.ok(swim.state.speed<.001);
 assert.equal(swim.state.meters,d);
 tick(56,0,-1);
 assert.equal(swim.state.lengths,0);
 ctx.blockedB=()=>true;
 assert.equal(swim.climb(p),false);
 const [u]=pool.local(p.x,p.z);
 ctx.blockedB=(x,z)=>Math.abs(pool.local(x,z)[0]-u)<.7;
 assert.equal(swim.climb(p),true);
 assert.ok(!ctx.blockedB(p.x,p.z));
 assert.ok(p.y>pool.Y);
});
test('换楼层后解除泳姿，露台和海泳不会触发池内计数',()=>{
 const {ctx,p,swim,tick,pool}=fixture();
 ctx.seaSwim={active:true};
 assert.equal(swim.detect(p),false);
 ctx.seaSwim.active=false;
 swim.detect(p);
 ctx.hotelVenues.active={...pool,water:null};
 tick(1);assert.equal(swim.active,false);
 p.y=pool.Y;
 assert.equal(swim.detect(p),false);
});

test('酒店先于键盘控制初始化时 Shift 仍能在池里加速',()=>{
 const {ctx,p,swim,tick}=fixture();
 ctx.lagoonKeys={ShiftRight:true};
 swim.detect(p);tick(32);
 assert.ok(swim.state.speed>2.6);
 ctx.canRun=()=>false;tick(32);
 assert.ok(swim.state.speed<1.7);
});
