// 在仓库根执行 node tools/v2/check_pedestrian_impact.mjs。
import assert from 'node:assert/strict';
import {pedestrianImpacts,impactPose} from '../../v2/pedestrian_impact.js';
const V={hl:1.7,hw:.84},dt=1/60;
function scenario(speed=8){
  const S={x:0,z:0,y:2,yaw:0,v:speed,on:true,pitch:0,roll:0};
  const p={x:0,z:2.04*Math.sign(speed||1),y:2.15,sc:1,s:10,dir:1,p:{},bearing:Math.PI/2};
  const ctx={ground:()=>2,blocked:()=>false,drive:{S}};
  const api=pedestrianImpacts(ctx,[p]);
  api.prepare(S,V,'car',dt);
  return {p,S,api,ctx};
}
const sweep=({S,api},travel)=>api.sweep(S,0,travel,0,travel,V);
const joint=()=>({position:{y:.665},rotation:{set(x,y,z){Object.assign(this,{x,y,z});}}});
function rig(){return {hips:joint(),spine:joint(),head:joint(),arms:[joint(),joint()],elbows:[joint(),joint()],legs:[joint(),joint()],knees:[joint(),joint()],feet:[joint(),joint()]};}
{
 const t=scenario(),{api,p,S}=t;
 assert(api.touch(p,0,.4,0,1,V.hl,V.hw,2));assert(!p.impact);
 assert.equal(sweep(t,0),null);
 p.y+=4;assert(!api.touch(p,0,.4,0,1,V.hl,V.hw,2));assert.equal(sweep(t,.5),null);p.y-=4;
 S.on=false;assert.equal(sweep(t,.5),null);
 S.on=true;p.z=1.9;const start=sweep(t,.5);assert(start.initial);assert(!api.apply(start,S));
 assert(!sweep(t,-.5));assert(!p.impact);
}
for(const speed of [1.3,-5,10,23]){
 const t=scenario(speed),{api,p,S}=t;
 const hit=sweep(t,Math.sign(speed)*6);
 assert(hit&&!hit.initial,'穿过整辆车的低帧长步不能漏判');
 assert(api.apply(hit,S));assert(!api.apply(hit,S));assert(api.prepare(S,V,'car',dt));
 const {heavy}=p.impact;assert.equal(heavy,Math.abs(speed)>=3.6);
 assert.equal(Math.sign(p.impact.vz),Math.sign(speed));
 assert(api.avoidTraffic({x:0,z:p.z-4,v:6,yaw:0},4));
 const phases=new Set(),origin=p.z;let peak=0;
 for(let i=0;i<720;i++){
  api.prepare(S,V,'car',dt);
  const old=p.s;p.s+=dt*p.dir*api.moving(p);
  p.y=api.advance(p,dt,p.s-10,origin,2.15,old);
  peak=Math.max(peak,Math.abs(p.z-origin));
  if(!p.impact)break;
  phases.add(p.impact.phase);
  const r=rig();
  assert(Number.isFinite(impactPose(p,r,p.bearing)));
  assert(r.hips.position.y>0);
 }
 assert(!p.impact,'恢复后没有回到行走路径');
 assert.equal(phases.has('stumble'),!heavy);
 for(const name of ['fall','fallen','rise','limp'])assert.equal(phases.has(name),heavy);
 assert(peak<2.1&&peak>0);
}
{
 // 持续踩油门，车头会占住行人原路。恢复后允许侧移绕行，不穿车、不二次触发。
 const t=scenario(9),{api,p,S}=t;
 assert(api.apply(sweep(t,.25),S));S.v=0;
 const origin=p.z;
 for(let j=0;j<650;j++){
  S.v=api.prepare(S,V,'car',dt)?0:Math.min(15,S.v+7.5*dt);
  const dz=S.v*dt,hit=api.sweep(S,0,S.z+dz,0,dz,V);
  if(hit){assert.equal(api.apply(hit,S),false);S.v=0;}else S.z+=dz;
  const old=p.s;p.s+=dt*p.dir*api.moving(p);
  p.y=api.advance(p,dt,p.s-10,origin,2.15,old);
  assert(!api.touch(p,S.x,S.z,0,1,V.hl,V.hw,S.y),'车身穿人');
 }
 assert(!p.impact&&S.z>6);
}
console.log('行人碰撞通过。探测无副作用、上下层、原地、初始重叠、前后行驶、低帧扫掠、紧急制动、持续油门、冷却、短时失衡及摔倒恢复。');
