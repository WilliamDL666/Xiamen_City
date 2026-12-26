// 池坐标以长边为 X 轴，Y 是建筑地板标高。进水后脚底低于水面，仍隶属当前楼层。
const {sin,cos,abs,min,max,hypot,atan2}=Math;
const clamp=(v,l,h)=>max(l,min(h,v));
const angle=a=>atan2(sin(a),cos(a));

export function hotelSwimming(ctx,lake){
 const state={pool:true,speed:0,stroke:0,depth:0,phase:0,heading:0,meters:0,lengths:0};
 let current=null,atWall=0,direction=0,age=0,hud,readout,help,previousTip='';
 const locate=()=>ctx.hotelVenues?.active||lake;
 function inside(h,x,z,pad=0){
   const q=h.water;
   return abs(x-q.X)<q.A/2+pad&&abs(z-q.Z)<q.B/2+pad
 }
 function reset(){
   if(!current)return;
   current.water.wake?.set(100,100,0,0);
   current=null;
   if(hud)hud.hidden=true;
 }
 function note(){
   if(typeof document==='undefined')return;
   if(!hud){
     hud=document.createElement('div');hud.id='swimLengths';
     hud.style.cssText='position:fixed;left:50%;top:max(env(safe-area-inset-top),64px);transform:translateX(-50%);z-index:33;background:linear-gradient(110deg,#103446f2,#13516ae8);padding:9px 19px;border:1px solid #9dece7aa;box-shadow:0 4px 18px #15334938;border-radius:19px;color:#fff;text-align:center;pointer-events:none;font:600 clamp(11px,1.25vw,15px)/1.4 system-ui;white-space:nowrap';
     hud.innerHTML='<b style="color:#a0fff1;font-variant-numeric:tabular-nums"></b><small style="display:block;font-weight:500;margin-top:2px"></small>';
     readout=hud.firstChild;help=hud.lastChild;document.body.append(hud)
   }
   hud.hidden=false;
   const m='自由泳　'+state.meters.toFixed(1)+' 米　·　'+state.lengths+' 趟';
   if(readout.textContent!==m)readout.textContent=m;
   const tip=atWall>0?'继续向外游或按空格上岸':'方向键划水　Shift 加速　V 切视角　靠边上岸';
   if(previousTip!==tip){help.textContent=tip;previousTip=tip}
 }
 function near(p){
   const h=locate();
   if(!p||!h?.water||abs(p.y-h.Y)>1.55)return;
   const [x,z]=h.local(p.x,p.z);
   if(inside(h,x,z,1.36))return h
 }
 function enter(p,h,x,z){
   const q=h.water,L=q.A/2,B=q.B/2;
   const a=clamp(x-q.X,-L+.52,L-.52),b=clamp(z-q.Z,-B+.52,B-.52);
   const [u,v]=h.world(q.X+a,q.Z+b);
   current=h;atWall=0;age=0;
   direction=abs(a)>L-.98?Math.sign(a):0;
   Object.assign(state,{heading:p.yaw,phase:0,meters:0,lengths:0,speed:0,stroke:0,wl:h.Y+q.level});
   Object.assign(p,{x:u,z:v,y:state.wl-1.16,air:false,vy:0,land:0,jT:0});
   q.wake?.set(a,b,0,0);
   note();return true
 }
 function detect(p,u=p.x,v=p.z){
   if(current||p.air||ctx._ferry?.ride||ctx.sharedBike?.active||ctx.seaSwim?.active||ctx.cutscene)return false;
   const h=locate();
   if(!h?.water||abs(p.y-h.Y)>.57)return false;
   const [x,z]=h.local(u,v);
   return inside(h,x,z,-.045)&&enter(p,h,x,z)
 }
 // 沿玩家触到的那条池边找可落脚的位置，避开扶梯、救生台与躺椅。
 function climb(p,manual=true){
   const h=current;if(!h)return false;
   const {X,Z,A,B}=h.water,[x,z]=h.local(p.x,p.z);
   const a=x-X,b=z-Z,side=A/2-abs(a)<B/2-abs(b);
   if((side?A/2-abs(a):B/2-abs(b))>(manual?1.36:.62)){
     if(manual)ctx.toast?.('游到岸边','靠近池边再按空格即可上岸');return false
   }
   const y=h.Y+(h.deck??.056);
   for(const shift of [0,.48,-.48,.94,-.94,1.47,-1.47,2.13,-2.13]){
     const r=side?Math.sign(a)*(A/2+.66):clamp(a+shift,-A/2+.4,A/2-.4);
     const t=side?clamp(b+shift,-B/2+.4,B/2-.4):Math.sign(b)*(B/2+.66);
     if(side&&h.water.ladders?.some(([lx,lz])=>abs(lx-X-r)<1&&abs(lz-Z-t)<.71))continue;
     const [u,v]=h.world(X+r,Z+t);
     if(ctx.blockedB?.(u,v,y))continue;
     Object.assign(p,{x:u,z:v,y,land:.16,air:false,jT:0,vy:0});
     reset();
     if(state.meters>=3)ctx.toast?.('已上岸',state.meters.toFixed(1)+' 米 · 完成 '+state.lengths+' 趟');
     return true
   }
   return false
 }
 function update(p,dt,fx,fz){
   const h=current;
   if(!h)return;
   const q=h.water,[x,z]=h.local(p.x,p.z),a=x-q.X,b=z-q.Z;
   if(h!==locate()||abs(p.y-h.Y)>1.53||!inside(h,x,z,.05)){reset();return}
   if(dt<=0)return;
   age+=dt;
   const d=h.rot,ang=p.yaw-d,F=hypot(fx,fz),dir=F||1;
   const dx=(fz*sin(ang)+fx*cos(ang))/dir,dz=(fz*cos(ang)-fx*sin(ang))/dir;
   const keys=ctx.lagoonKeys;
   const boost=(keys?.ShiftLeft||keys?.ShiftRight)&&(ctx.canRun?.()??true);
   state.speed+=((F?(boost?2.69:1.61):0)-state.speed)*(1-Math.exp(-dt*8.25));
   if(F)state.heading+=angle(atan2(dx,dz)+d-state.heading)*(1-Math.exp(-dt*13));
   state.stroke+=((F?min(1,state.speed/1.52):0)-state.stroke)*(1-Math.exp(-dt*11));
   state.phase+=dt*(1.86+state.speed*3);
   const L=q.A/2-.52,D=q.B/2-.52;
   const u=clamp(a+dx*state.speed*dt,-L,L),v=clamp(b+dz*state.speed*dt,-D,D);
   const wall=(abs(u)>L-.001&&dx*u>abs(u)*.47)||(abs(v)>D-.001&&dz*v>abs(v)*.47);
   atWall=wall?atWall+dt:0;
   const moved=hypot(u-a,v-b);state.meters+=moved;
   if(abs(u)>L-.23){
     const end=Math.sign(u);
     if(direction&&end!==direction)state.lengths++;
     direction=end
   }
   [p.x,p.z]=h.world(q.X+u,q.Z+v);
   p.y=state.wl-1.16+.024*sin(2.23*age);
   if(q.wake){q.wake.set(u,v,state.heading-d,state.stroke);q.wake.phase=state.phase}
   if(moved>0&&!ctx.infStamina?.on?.()&&ctx.game?.S?.st>1)ctx.game.S.st=max(1,ctx.game.S.st-moved*(boost?.077:.033));
   if(atWall>.39&&climb(p,false))return;
   note()
 }
 function action(p){
   const h=near(p);if(!h)return;
   const [x,z]=h.local(p.x,p.z),q=h.water;
   if(current===h){
     if(min(q.A/2-abs(x-q.X),q.B/2-abs(z-q.Z))<1.36)return {label:'扶池沿上岸',f:()=>climb(p)};
     return
   }
   if(!p.air&&!ctx.sharedBike?.active)return {label:'下水游泳 · 也可直接走入',f:()=>{
     if(h===near(p)&&!current){p.yaw=h.rot+atan2(q.X-x,q.Z-z);enter(p,h,x,z)}
   }}
 }
 return {state,reset,update,action,detect,climb,near,get active(){return !!current},
   pose:(body,holder,p)=>ctx.seaSwim.pose(body,holder,p,state)}
}
