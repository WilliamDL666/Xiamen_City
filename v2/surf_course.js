// 风浪岛折返赛。渲染、自由走动与闯关共用同一份轨迹，所有长度单位为米。
const {sin,cos,max,min,hypot,abs,PI}=Math;
export const legs=['蹦床起跑','飞旋横杆','横渡浮桥','钟摆阵','登顶敲铃'];
export const route=Array.from({length:24},(_,i)=>{
 const x=i<=10?-24:i===11?-19.5:i===12?-14.5:-10;
 const z=i<=10?8-4*i:i<=13?-32:-32+4*(i-13);
 const h=[1.38,1.39,1.51,1.53,1.54,1.35,1.36,1.35,1.36,1.35,1.43,1.47,1.48,1.44,1.37,1.34,1.41,1.37,1.39,1.83,2.32,2.81,3.3,3.77][i];
 const kind=i===0?'start':i===23?'finish':[10,13].includes(i)?'turn':i<5?'ball':[6,8].includes(i)?'bar':[11,12,16,18].includes(i)?'slide':[15,17].includes(i)?'pendulum':i>18?'stair':'disk';
 const leg=i<5?0:i<10?1:i<13?2:i<18?3:4;
 const r=kind==='turn'?1.99:kind==='ball'?1.58:kind==='disk'?1.79:1.73;
 return {i,x,z,h,kind,leg,r,square:['start','finish','stair','turn','slide'].includes(kind)}
});
export function frame(i,t){
 const d=route[i],u=sin(1.64*t+i*.96),v=sin(t*2.5+i*.72);
 const offset=d.kind==='slide'?u*(i<13?1.55:1.22):0;
 return {...d,x:d.x+(i>13?offset:0),z:d.z+(i<13?offset:0),h:d.h+(['slide','disk','ball'].includes(d.kind)?.055*v:0)}
}
export function contains(d,x,z,extra=0){
 const dx=abs(x-d.x),dz=abs(z-d.z);
 return (d.square?max(dx,dz):hypot(dx,dz))<=d.r+extra
}
// 软杆以赛道外支座为转轴；摆锤的悬点在门架正中。
export const sweep=(i,t)=>t*1.85+(i===6?.94:-1.33);
export const swing=(i,t)=>sin(t*1.81+i)*.82;
function contact({x,z,y},t){
 for(const i of [6,8]){
  const d=route[i],a=sweep(i,t),dx=x-(d.x-2.85),dz=z-d.z;
  if(y>d.h+.82||y+1.6<d.h+.2)continue;
  const along=dx*cos(a)-dz*sin(a);
  if(along>0&&along<4.79&&abs(dx*sin(a)+dz*cos(a))<.46)return true
 }
 for(const i of [15,17]){
  const d=route[i],a=swing(i,t),dx=x-d.x-4.17*sin(a),dz=z-d.z,dy=d.h+5.04-4.17*cos(a)-y;
  if(dx*dx+dz*dz+max(0,-dy,dy-1.52)**2<1.01)return true
 }
 return false
}
export function newRun(){
 const a=route[0];
 return {x:a.x,z:a.z,y:a.h,t:0,idx:0,lives:0,dy:0,land:true,turn:0,count:2.7,slip:0,inv:0,grace:0,yaw:0,done:false}
}
// 每次最多推进 25 ms；转弯短暂停住并转镜头，W 始终沿画面向前。
export function advance(r,key,dt){
 if(r.done)return;
 if(r.count>0){r.count=max(0,r.count-dt);return}
 r.t+=dt;
 const i=r.idx,A=frame(i,r.t),B=frame(i+1,r.t);
 if(r.slip>0){
  r.slip=max(0,r.slip-dt);r.y=max(.05,r.y-6*dt);
  if(!r.slip)Object.assign(r,{x:A.x,z:A.z,y:A.h,land:true,dy:0,inv:1.52,grace:0});
  return
 }
 r.inv=max(0,r.inv-dt);
 if(r.turn>0){
  r.turn=max(0,r.turn-dt);const n=r.turn/.61;
  r.yaw=PI*.5*((i===10?1:2)-n*n*(3-2*n));
  r.x+= (A.x-r.x)*min(1,dt*7);r.z+=(A.z-r.z)*min(1,dt*7);return
 }
 const u=key.right,v=key.forward,m=hypot(u,v),vel=(key.fast?7.35:5.72)*dt/max(1,m);
 if(r.land){
  const old=frame(i,r.t-dt);
  r.x+=A.x-old.x;r.z+=A.z-old.z;r.y=A.h;r.grace=.085
 }else r.grace=max(0,r.grace-dt);
 if(key.jump&&(r.land||r.grace>0)){r.dy=8.52;r.land=false;r.grace=0}
 r.x+=(u*cos(r.yaw)+v*sin(r.yaw))*vel;r.z+=(u*sin(r.yaw)-v*cos(r.yaw))*vel;
 const h=r.y;
 r.y+=(r.dy-11*dt)*dt;r.dy-=22*dt;r.land=false;
 let event;
 if(r.dy<=0)for(const d of [B,A]){
  if(h>=d.h-.013&&r.y<=d.h&&contains(d,r.x,r.z,.09)){
   r.land=true;r.y=d.h;r.dy=0;
   if(d===B){r.idx++;event='step';
    if(B.kind==='turn'){r.turn=.61;event='turn'}
    if(B.kind==='finish'){r.done=true;return 'finish'}
   }
   break
  }
 }
 const hit=r.inv<=0&&contact(r,r.t);
 if(hit||r.y<.44){r.lives++;r.slip=.81;r.dy=0;r.land=false;return hit?'hit':'water'}
 return event
}
