import {route,frame,advance,newRun,legs} from './surf_course.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {games,walls,inside,pads,rings,rocks,X,Y,Z} from './tide_park.js?v=1012';
import {actor,aircraft} from './sky_gear.js?v=1012';
const {sin,cos,min,max,hypot,atan2,PI}=Math;
const clamp=(x,a,b)=>min(b,max(x,a)),mix=(a,b,t)=>a+(b-a)*t;
export function playGame(c,s,id,ui){
 const {THREE:T,camera:k,__P:P}=c,{group:g,down,hit}=s;
 const h=new T.Group();g.add(h);h.position.set(X,Y,Z);
 let time=0,score=0,idx=0;
 const local=(x,y,z)=>new T.Vector3(X+x,Y+y,Z+z);
 const pose=(body,n,t)=>body.userData.pose?.(n,t);
 const look=(x,y,z,u,v,w)=>{k.position.copy(local(x,y,z));k.lookAt(local(u,v,w))};
 function ring(r,C){
  let obj=new T.Mesh(new T.TorusGeometry(r,r*.046,7,48),new T.MeshBasicMaterial({color:C,toneMapped:false}));
  h.add(obj);return obj
 }
 function done(){
  if(score<0)return;
  score=-1;ui.win(time)
 }
 function spark(x,y,z,r=.21){
  let m=new T.Mesh(new T.SphereGeometry(r,9,8),new T.MeshBasicMaterial({color:'#fff899'}));m.position.set(x,y,z);h.add(m);return m
 }
 if(id===4){
  const hoops=rings.map(([x,y,z],i)=>{
    const a=ring(7,'#aafaff'),n=rings[(i+1)%rings.length],p=rings[(i+rings.length-1)%rings.length];
    a.position.set(x,y,z);a.rotation.y=atan2(n[0]-p[0],n[2]-p[2]);return a
  });
  const craft=pilot(c,s,3,ui);
  Object.assign(P,{x:X+68,y:Y+15,z:Z+28,yaw:PI});
  return dt=>{
   time+=dt;craft(dt);
   let a=hoops[idx];const u=X+a.position.x-P.x,d=Z+a.position.z-P.z,f=Y+a.position.y-P.y;
   const dist=hypot(u,d,f),angle=atan2(sin(atan2(u,d)-P.yaw),cos(atan2(u,d)-P.yaw));
   hoops.forEach((r,j)=>{r.visible=j>=idx;r.material.color.set(j===idx?'#ffba20':'#b9fcff')});
   ui.line('第 '+(idx+1)+' / '+rings.length+' 环　'+Math.round(dist)+' m　'+(Math.abs(angle)<.12?'↑':angle>0?'←':'→')+(Math.abs(f)>3?(f>0?'  拉升':'  下降'):''));
   if(dist<7.1&&++idx===rings.length)done()
  }
 }
 const player=id?actor(c):null;
 if(player)h.add(player);
 if(id===1)return playSurf(c,s,ui,player,h);
 if(id===2){
  const path=pads[1];let pos,dy,land,air,miss=0,cycle=0,grace=0;
  function reset(){const d=path[idx];pos={...d};dy=0;land=true;air=0;grace=.6}
  reset();
  const halo=ring(1.25,'#ffe24b');halo.rotation.x=PI/2;
  return dt=>{
   time+=dt;grace-=dt;
   const A=path[idx],B=path[idx+1],u=down('KeyD')-down('KeyA'),v=down('KeyS')-down('KeyW');
   const mag=hypot(u,v),vel=(down('ShiftLeft')?8.2:6.8)*dt/max(1,mag);
   if(hit('Space')&&land){dy=8.95;land=false}
   let y=pos.h;
   if(!land||grace<=0||mag){pos.x+=u*vel;pos.z+=v*vel}
   dy-=19.9*dt;pos.h+=dy*dt;land=false;
   const near=d=>max(Math.abs(pos.x-d.x),Math.abs(pos.z-d.z))<d.r+.12;
   for(const d of [B,A])if(near(d)&&y>=d.h-.001&&pos.h<=d.h&&dy<0){
    land=true;dy=0;pos.h=d.h;air=0;
    if(d===B){idx++;if(idx===path.length-1)return done()}break
   }
   if(!land)air+=dt;
   if(pos.h<-.01||air>1.64){miss++;reset();ui.effect('回到上一平台')}
   const next=path[idx+1];
   halo.position.set(next.x,next.h+.11+.026*sin(time*5),next.z);
   player.position.set(pos.x,pos.h+.045,pos.z);
   if(mag)player.rotation.y=atan2(u,v);
   else if(!cycle)player.rotation.y=PI;
   cycle+=dt*(land&&mag?11:2);
   pose(player,!land?'jump':mag?'run':'idle',cycle);
   const camY=max(pos.h,A.h);
   look(pos.x,camY+5.18,pos.z+5.8,pos.x*.74+next.x*.26,camY+.36,pos.z-2.7);
   ui.line((idx+1)+' / '+path.length+' 块　'+time.toFixed(1)+' 秒　失误 '+miss)
  }
 }
 if(id===3){
  const halo=ring(.68,'#9effe5');let active=0,old=rocks[0],miss=0;
  return dt=>{
   time+=dt;active=max(0,active-dt*3.5);
   const [x,y,z]=rocks[idx],n=rocks[idx+1],right=n[0]>x;
   if(!active&&(hit('KeyD')||hit('KeyA'))){
    if(!!down('KeyD')===right){old=rocks[idx];idx++;active=1;if(idx===rocks.length-1)return done()}
    else{miss++;old=rocks[idx];idx=max(0,idx-1);active=1;ui.effect('打滑 · 重新抓稳')}
   }
   let u=mix(rocks[idx][0],old[0],active),v=mix(rocks[idx][1],old[1],active);
   halo.position.set(n[0],n[1],n[2]+.27);halo.scale.setScalar(1+.09*sin(6*time));
   player.position.set(u,v-1.06,z+.42);player.rotation.y=PI;pose(player,active?'jump':'wave',time);
   const rig=player.userData.rig;
   if(rig?.arms)for(let i=0;i<2;i++){rig.arms[i].rotation.x=-2.6+.42*sin(time*2+PI*i);rig.knees[i].rotation.x=.68}
   look(u,v+1,z+6,u,v+.53,z);
   ui.line('第 '+(idx+1)+' / '+rocks.length+' 点　'+(right?'D 向右':'A 向左')+'　'+time.toFixed(1)+' 秒')
  }
 }
 let x=-62,z=8,hp=5,heat=0,cd=.86,lock=0;
 P.yaw=PI;P.pitch=0;
 const targets=[[-69,-3],[-60,-8],[-50,2],[-61,-16],[-75,-12]].map(([a,d],i)=>{
  let body=actor(c,{helmet:'#ec5837',top:'hoodie',topColor:'#ff532c',bottom:'pants'});
  h.add(body);
  const mark=ring(.251,'#ff4128');
  return {a,d,body,mark,off:0,x:a,z:d}
 });
 const beam=new T.Mesh(new T.CylinderGeometry(.012,.032,1,6),new T.MeshBasicMaterial({color:'#00fffd'}));h.add(beam);
 const tagger=fitout(T,h,'光束发射器');
 tagger.box(0,-.07,0,.169,.153,.407,'#20344e');tagger.box(0,.036,-.07,.138,.05,.327,'#ffd685');
 tagger.box(.042,-.18,.156,.089,.197,.138,'#0b2339');
 tagger.beam(0,0,-.18,0,0,-.46,.068,'#1d88bf',12);
 for(let i=0;i<4;i++)tagger.beam(0,0,-.25-i*.052,0,0,-.274-i*.052,.075,'#8ffeed',12);
 tagger.box(0,-.017,.218,.111,.032,.014,'#80f6ff');
 const gun=tagger.flush();gun.frustumCulled=false;
 const clear=(a,b)=>{
  let dist=hypot(a-x,b-z);
  for(let j=.3;j<dist-.28;j+=.25)if(walls.some(w=>inside(w,x+(a-x)*j/dist,z+(b-z)*j/dist,.035)))return false;
  return true
 };
 const move=(a,b)=>{if(a>-84&&a<-40&&b>-30&&b<10&&!walls.some(w=>inside(w,a,b,.37))){x=a;z=b}};
 return dt=>{
  time+=dt;cd-=dt;lock-=dt;heat-=dt;
  P.yaw+=dt*1.75*(down('ArrowLeft')-down('ArrowRight'));
  P.pitch=clamp(P.pitch+(down('ArrowUp')-down('ArrowDown'))*dt,-1.2,1.2);
  let u=down('KeyA')-down('KeyD'),v=down('KeyW')-down('KeyS'),m=dt*6/max(1,hypot(u,v));
  move(x+(u*cos(P.yaw)+v*sin(P.yaw))*m,z);move(x,z+(-u*sin(P.yaw)+v*cos(P.yaw))*m);
  const aim=new T.Vector3(sin(P.yaw)*cos(P.pitch),sin(P.pitch),cos(P.yaw)*cos(P.pitch));
  k.position.copy(local(x,1.59,z));k.lookAt(k.position.clone().add(aim));
  let target=null,len=80,threat=false;
  for(let [i,o] of targets.entries()){
   o.off-=dt;o.body.visible=o.mark.visible=o.off<=0;if(o.off>0)continue;
   let a=o.a+3.36*sin(time*1.07+i),b=o.d+1.96*cos(time*.86+i);
   if(!walls.some(w=>inside(w,a,b,.46))){o.x=a;o.z=b}
   o.body.position.set(o.x,.09,o.z);o.body.rotation.y=atan2(x-o.x,z-o.z);pose(o.body,'run',time*6+i);
   o.mark.position.set(o.x,2.19,o.z);o.mark.rotation.y=o.body.rotation.y;
   const dir=new T.Vector3(o.x-x,-.48,o.z-z),d=dir.length();
   if(!clear(o.x,o.z))continue;
   if(d<20)threat=true;
   if(d<len&&aim.dot(dir)>0&&Math.abs(aim.y*d+.48)<1.23&&Math.abs(aim.x*dir.z-aim.z*dir.x)<.68){target=o;len=d}
  }
  if(cd<=0&&(hit('Space')||down('Space')||s.fire)){
   s.fire=false;cd=.215;heat=.091;
   if(target){target.off=2.2;score++;ui.effect('命中  +1');if(score>=8)return done()}
   len=min(len,28);beam.position.set(x,1.4,z).addScaledVector(aim,len/2);beam.scale.y=len;beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),aim);
  }
  gun.quaternion.copy(k.quaternion);
  gun.position.set(.329,-.279,-.715+max(0,heat)).applyQuaternion(k.quaternion).add(new T.Vector3(x,1.59,z));
  gun.rotateY(-.16);gun.rotateX(.122);
  beam.visible=heat>0;
  if(time>=90)return ui.lose('时间到 · 换个角度再试一次');
  if(threat&&lock<0&&time>4){
   lock=4.55;if(--hp===0)return ui.lose('再试一局 · 多利用掩体');
   ui.effect('护盾 −1')
  }
  ui.line('命中 '+score+' / 8　护盾 '+hp+'　'+Math.ceil(90-time)+' 秒',!!target)
 }
}
export function pilot(c,s,id,ui){
 const {camera:k,__P:P}=c,{group,down,hit}=s;
 const craft=aircraft(c,id);group.add(craft);
 const bike=id===0,glide=id===3;
 let time=0,speed=glide?13:0,lift=0,bank=0,view=0;
 const bounds=c.W.bounds;
 function ground(x,z,y){
  const floor=c.pedFloor(x,z,y);
  return Math.max(.2,c.ground(x,z),floor<y+.71?floor:0)
 }
 return dt=>{
  time+=dt;
  let turn=down('KeyA')-down('KeyD'),power=down('ShiftLeft')||down('ShiftRight'),gas=down('KeyW')-down('KeyS');
  const top=[31,27,48,25][id]*(power?1.5:1);
  speed=mix(speed,gas<0?(glide?5:bike?-5:-top*.34):gas?top:glide?12:0,min(1,dt*(bike&&down('Space')?11:2.2)));
  if(bike&&down('Space'))speed*=Math.exp(-dt*11);
  bank=mix(bank,turn,1-Math.exp(-dt*5));
  P.yaw+=turn*dt*[1.72,2.08,1.05,1.48][id]*(bike&&speed<-.5?-1:1);
  const a=sin(P.yaw),b=cos(P.yaw);
  lift=bike?0:mix(lift,down('Space')?14:down('KeyC')?-12:glide?-1.6:0,min(1,dt*4));
  let count=Math.max(1,Math.ceil(Math.abs(speed*dt)/.55));
  for(let j=0;j<count;j++){
   const x=P.x+speed*dt*a/count,z=P.z+speed*dt*b/count;
   let H=ground(x,z,P.y),y=bike?H:clamp(P.y+lift*dt/count,H+(id===2?1.3:.35),490);
   if(x<bounds[0]+2||x>bounds[2]-2||z<bounds[1]+2||z>bounds[3]-2||c.blocked(x,z,y)||(bike&&(H<.4||H>P.y+.78))){
    speed=0;if(!bike&&lift>0)P.y+=lift*dt;break
   }
   Object.assign(P,{x,y,z});
  }
  if(hit('KeyV'))view=(view+1)%3;
  craft.position.set(P.x,P.y,P.z);craft.rotation.set(bike?0:-lift*.012+speed*.002,P.yaw,-bank*(bike?.31:.25),'YXZ');
  const cabin=id===2&&view===2;
  craft.userData.animate(dt,time,speed,power,turn,lift,P.y,P.yaw,bank*.25,cabin);
  const reach=[4.9,4.77,13.5,10.2][id],elev=[2.27,2.64,5.18,4.72][id],h=[1.06,1.1,1.73,1.34][id];
  let az=P.yaw+(view===1?time*.47+1.1:0);
  craft.visible=view!==2||cabin;
  const th=view===2?-.1:reach,dx=-sin(az)*th,dz=-cos(az)*th;
  k.position.set(P.x+dx,P.y+(view===2?h+.51:elev),P.z+dz);
  k.lookAt(P.x+a*2.75,P.y+(view===2?h+.47:h),P.z+b*2.75);
  if(cabin){
   // 相机进入驾驶座；驾驶员仅在外景显示，挡风玻璃与航电始终保留。
   k.position.set(.18,1.932,.29).applyQuaternion(craft.quaternion).add(craft.position);
   k.quaternion.copy(craft.quaternion);k.rotateY(PI);k.rotateX(-.229);
  }
  const fov=cabin?78:59;
  if(k.fov!==fov){k.fov=fov;k.updateProjectionMatrix()}
  ui.line(Math.round(Math.abs(speed)*3.6)+' km/h　'+(bike?'街道模式':'高度 '+Math.round(P.y)+' m')+'　'+['跟随','环绕','第一人称'][view])
 }
}
function playSurf(c,s,ui,player,h){
 const T=c.THREE,k=c.camera,r=s.run=newRun();
 const hud=document.querySelector('#waveHUD'),rail=document.createElement('div');
 rail.className='wv-track';rail.innerHTML=legs.map((n,i)=>'<span><b>0'+(i+1)+'</b>'+n+'</span>').join('');hud.append(rail);
 hud.classList.add('wv-surf');
 const halo=new T.Mesh(new T.TorusGeometry(1.19,.073,6,42),new T.MeshBasicMaterial({color:'#fff154',toneMapped:false}));
 halo.rotation.x=PI/2;h.add(halo);
 const fx=new T.Group();h.add(fx);fx.visible=false;
 let drops=[],cycle=0,last=-1,burst=0,txt='',win=false;
 const mats=['#ffffff','#6ff4ff','#adfaff','#ff4d67','#ffc917','#4eecac'].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}));
 const sphere=new T.SphereGeometry(.085,6,5);
 for(let j=0;j<42;j++){
  const m=new T.Mesh(sphere,mats[j%3]);fx.add(m);drops.push(m)
 }
 function burstAt(w){
  win=w;fx.position.set(r.x,win?r.y+.41:.51,r.z);fx.visible=true;burst=win?.59:.82;
  drops.forEach((m,j)=>m.material=mats[j%3+(win?3:0)])
 }
 function title(a){if(a!==txt){txt=a;ui.effect(a)}}
 const {down,hit}=s;
 // 结算后计时和奖金锁定，保留举手、喷泉和礼花。
 let show=0;
 s.celebrate=dt=>{
  show+=dt;player.userData.pose?.('wave',r.t+show);
  s.course.animate(r.t+show,{...r,t:r.t+show});
  drops.forEach((m,j)=>{
   const u=(show*.61+j*.193)%1,a=j*2.4;
   m.position.set(cos(a)*(2+u*2),6.9*(1-u),sin(a)*(1+u)*1.5);
   m.rotation.set(a+show,j,show*2);m.scale.set(1.19,.34,1.45)
  })
 };
 let eyeY=r.y;
 return dt=>{
  const forward=down('KeyW')-down('KeyS'),right=down('KeyD')-down('KeyA');
  const event=advance(r,{forward,right,fast:down('ShiftLeft')||down('ShiftRight'),jump:hit('Space')},dt);
  const {idx:i,t,x,y,z,yaw,land,count,slip,turn}=r;
  const a=route[i],next=frame(min(i+1,route.length-1),t);
  if(count)title(String(Math.ceil(count/.9)));
  else if(t<.28)title('出发！');
  else if(event==='water'||event==='hit'){burstAt(false);ui.effect((event==='hit'?'被击中':'落水')+' · 回到第 '+(i+1)+' 台')}
  else if(event==='turn')ui.effect('右转  ››');
  else if(event==='finish')burstAt(true);
  if(last!==a.leg){
   last=a.leg;Array.from(rail.children).forEach((el,j)=>el.className=j<last?'clear':j===last?'here':'');
   if(event==='step')title(legs[last])
  }
  if(burst>0){
   const u=1-burst;
   drops.forEach((m,j)=>{
    const theta=j*2.4,L=(2+j%5*.61)*u;
    m.position.set(cos(theta)*L,(win?5:2.6)*(j%7+4)/7*4*u*(1-u),sin(theta)*L);
    m.scale.set(.7+j%3*.29,1+j%5*.63,.8);m.rotation.z=sin(theta)*.66
   });
   burst-=dt;if(burst<=0)fx.visible=false
  }
  halo.visible=!r.done;halo.position.set(next.x,next.h+.11+.036*sin(6*t),next.z);
  player.position.set(x,y+.055,z);player.rotation.y=PI-yaw+(right||forward?atan2(-right,forward):0);
  cycle+=dt*(land&&(right||forward)&&!count?11:2);
  player.userData.pose?.(r.done?'wave':!land?'jump':!count&&!turn&&(right||forward)?'run':'idle',cycle);
  eyeY+=min(1,dt*6.3)*(a.h+max(0,y-a.h)*.36-eyeY);
  const reach=count?6.78:5.62,sx=sin(yaw),cz=cos(yaw);
  k.position.set(X+x-sx*reach,Y+eyeY+4.63,Z+z+cz*reach);
  k.lookAt(X+x+sx*2.65,Y+eyeY+.44,Z+z-cz*2.65);
  s.course.animate(t,r);
  ui.line((i+1)+' / '+route.length+'　'+t.toFixed(1)+' 秒　落水 '+r.lives+(slip?'　回位中':turn?'　转弯中':''));
  if(r.done){rail.hidden=true;ui.win(t)}
 }
}

