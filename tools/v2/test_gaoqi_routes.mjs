// node tools/v2/test_gaoqi_routes.mjs  ·  Node 22.15+，不依赖服务器或 WebGL
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {buildGaoqiLanes} from '../../v2/gaoqi_roads.js';
import {linkTraffic} from '../../v2/road_links.js';

// 仅隔离浏览器专用的乘客造型，车道生成和寻路直接调用游戏函数。
const hook=registerHooks({resolve(id,ctx,next){
  if(id.startsWith('./toy.js?'))return {url:'data:text/javascript,export function makeToy(){}',shortCircuit:true};
  return next(id,ctx);
}});
const {rideGraph}=await import('../../v2/ride.js');
hook.deregister();
const read=name=>JSON.parse(readFileSync(new URL('../../v2/data/'+name+'.json',import.meta.url),'utf8'));
const street=read('street'),data=read('gaoqi_roads');
const north=buildGaoqiLanes(data,()=>2);
const distance=([x,z],[a,b])=>Math.hypot(a-x,b-z);
const vec=([x,z],[a,b])=>[a-x,b-z];
const dot=([x,z],[a,b])=>x*a+z*b;
const crosses=(p,q)=>{
  // street.js 路口按 8m 格子索引，端点距离不大于 9m，方向差不超过 120°。
  const a=p.at(-1),b=q[0];
  if(distance(a,b)>9 || a.some((x,i)=>Math.abs(Math.round(x/8)-Math.round(b[i]/8))>1))return false;
  const d=vec(p.at(-2),a),e=vec(b,q[Math.min(2,q.length-1)]);
  return dot(d,e)>=-.5*Math.hypot(...d)*Math.hypot(...e);
};
let seams=0;
for(const {p,r} of street.lanes){
  for(const end of [0,-1]){
    const [x,z]=p.at(end);
    if(z!==data.edge||x<-1500)continue; // 忽略海沧一侧的断面
    assert.ok(north.lanes.some(({p:q})=>end===0?crosses(q,p):crosses(p,q)),'旧车道 '+r+' @ '+x+' 衔接失败');
    seams++;
  }
}
assert.ok(seams>130);
for(const {p,deck} of north.lanes){
  assert.ok(p.length>=2&&p.every(v=>v.every(Number.isFinite)));
  if(deck)assert.equal(deck.length,p.length);
}
linkTraffic(street.lanes);
street.lanes.push(...north.lanes);
const {findRoute}=rideGraph({},street,{S:{on:false}});
const T3=[3760.3,-10381.7],T4=[5386.2,-11446.4];
const starts=[[3105,-7910],[3060,-7200],[3800,-6000],[720,-3869],[0,-150]];
const cases=[[T3,T4],[T4,T3]];
for(const [i,start] of starts.entries()){
  const end=[T3,T4,T3,T4,T4][i];
  cases.push([start,end],[end,start]);
}
for(const [a,b] of cases){
  const route=findRoute(...a,undefined,...b);
  assert.ok(route,'不可达 '+a+' → '+b);
  assert.ok(route.len>0&&route.len<distance(a,b)*3);
  assert.ok(distance(route.end,b)<40);
  if(a[1]>data.edge||b[1]>data.edge)assert.ok(route.pts.some(p=>Math.abs(p[1]-data.edge)<9.1));
}
const spans=north.lanes.filter(l=>l.deck&&Math.max(...l.deck)>7);
assert.ok(spans.length>=2);
for(const {p} of spans){
  const route=findRoute(...p[0],undefined,...p.at(-1));
  assert.ok(route?.pts.some(([x,z,y])=>y>7),'桥面高程缺失');
}
console.log('岛内导航通过，共 '+seams+' 个边界端点、'+cases.length+' 条机场路线和 '+spans.length+' 条跨湾桥车道。');
