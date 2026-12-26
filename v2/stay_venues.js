import {nearestSeat,seatAt} from './meal_seats.js?v=1012';
import {restaurant,dining} from './stay_dining.js?v=1012';
import {leisure,wellness} from './stay_water.js?v=1012';

// 餐饮与康体仍挂接同一栋酒店的前台与客梯。只生成进过的楼层，离开即隐藏。
export function installHotelVenues(ctx){
 const ui=ctx.atlas,T=ctx.THREE,cache=new Map(),titles={conrad:'康莱德',westin:'佰翔澜悦',sheraton:'喜来登',panji:'磐基希尔顿',lujianghotel:'鹭江宾馆'};
 let active=null,origin=null,time=0;
 const toast=(a,b)=>ctx.toast?.(a,b);
 function get(id,key){
   if(cache.has(id+key))return cache.get(id+key);
   const sea=id==='conrad',eat=key==='buffet',host=sea?ctx.towerA:ctx.kempinski.inns.byId(id);
   if(!host||!dining[id])return;
   const lobby=sea&&host.FL.find(f=>f.k==='lobby'),at=sea?host.L2W:host.world;
   const [u,v]=at(0,0),[a,b]=at(0,1),rot=Math.atan2(a-u,b-v),C=Math.cos(rot),S=Math.sin(rot);
   const [X,Z]=sea?at(lobby.c[0],lobby.c[1]+5.5):at(0,id==='lujianghotel'&&!eat?5.12:-4);
   const Y=sea?lobby.y+(eat?8:24):host.Y+(eat?(id==='lujianghotel'?26.6:11.2):26.6);
   const root=new T.Group();root.userData.metroKeep=true;root.visible=false;
   root.name=titles[id]+' · '+(eat?dining:wellness)[id][0];
   root.rotation.y=rot;root.position.set(X,Y,Z);
   const obj=(eat?restaurant:leisure)(T,root,id);
   const local=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C],world=(x,z)=>[X+x*C+z*S,Z-x*S+z*C];
   const h={...obj,id,key,Y,host,local,world,rot,root,name:root.name,plate:[],paid:false};
   root.updateMatrixWorld(true);ctx.scene.add(root);
   cache.set(id+key,h);return h
 }
 function inside(p){
   if(!active||!p||Math.abs(p.y-active.Y)>4.11)return false;
   const [x,z]=active.local(p.x,p.z);
   return Math.abs(x)<active.W+.1&&Math.abs(z)<active.D+.1
 }
 function hide(){
   if(!active)return;
   ctx.hotelSwim?.reset();
   if(active.host.landmark)active.host.landmark.visible=active.wasVisible;
   active.root.visible=false;active=null
 }
 function leave(){
   if(!active)return;
   hide();Object.assign(ctx.__P,origin,{air:false,jT:0,vy:0});origin=null
 }
 function visit(id,key){
   const h=get(id,key);if(!h)return false;
   const p=ctx.__P;
   if(!active){
     origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch};
     for(const k of ['buffet','pool']){const q=cache.get(id+k);if(q){q.plate=[];q.paid=false}}
   }
   hide();active=h;h.root.visible=true;
   if(h.host.landmark){h.wasVisible=h.host.landmark.visible;h.host.landmark.visible=false}
   const [x,z]=h.world(0,-h.D+2.666);
   Object.assign(p,{x,y:h.Y+.056,z,yaw:h.rot,pitch:0,air:false,jT:0,vy:0});
   toast(h.name,(key==='buffet'?'走近餐台取餐，选好后到桌边享用。':h.water?'直接走进水里游泳，靠边可上岸。':'到窗外的遮阳伞旁品茶。')+' 身后客梯返回。');
   return true
 }
 function links(id){return [[dining[id][0]+' · 取餐',()=>visit(id,'buffet')],[wellness[id][0],()=>visit(id,'pool')]]}
 function take(h,q,delivered){
   const cost={westin:66,lujianghotel:38,panji:58,sheraton:68,conrad:88}[h.id];
   const full=h.plate.includes(q.n);
   ui.menu(q.n,h.paid?'本次已付费 · 餐盘里有 '+(h.plate.join('、')||'空位'):'自助餐按人计费，同次到店可到不同餐台取餐。',[[full?'已经取过这道菜，去选其他餐台':(h.paid?'免费加菜':'入席 ¥'+cost)+' · 取一份',()=>{
     if(active!==h||h.plate.includes(q.n))return;
     if(!h.paid){
       const r=ctx.game.consume({where:h.name,n:'自助餐入席',kind:'hotel',p:cost,st:0,mins:0,cd:0});
       if(!r.ok)return toast(h.name,r.msg);h.paid=true
     }
     h.plate.push(q.n);if(delivered)return delivered();toast('已取 · '+q.n,h.plate.join('、')+'  ·  到桌边享用')
   },{n:q.n}]])
 }
 function use(h,n,p,st,mins){
   if(h!==active)return;
   const r=ctx.game.consume({n,p,st,where:h.name,kind:'hotel',mins,cd:25,id:'guest_'+h.id+'_'+n});
   toast(n,r.ok?'体力 +'+r.gain+' · '+mins+' 分钟':r.msg);return r.ok
 }
 function table(h,seat){
   const dine=()=>{
     if(h!==active||!h.plate.length)return;
     const names=h.plate.slice();
     ctx.tablePlay.eat({n:'自助餐',p:0,st:10+9*names.length,mins:24,cd:25,where:h.name,id:'guest_'+h.id+'_自助餐'},
       {prepaid:true,names,seat,after:()=>{h.plate=[]}})
   };
   const dishes=h.plate.length?[[h.plate.length+' 道 · 入座享用',dine],...h.plate.map((n,i)=>['放回 · '+n,()=>{h.plate.splice(i,1);table(h,seat)},{n}])]:[];
   for(const q of h.bars){
     if(h.plate.includes(q.n))continue;
     dishes.push(['请送到餐桌 · '+q.n,()=>take(h,q,()=>table(h,seat)),{n:q.n,note:h.paid?'已入席':'查看入席价格'}])
   }
   ui.menu(h.name,h.plate.length?'餐盘中有 '+h.plate.join('、'):'可以到各档口取餐，也可在座位请服务员上菜。',dishes)
 }
 function target(P=ctx.__P){
   if(!inside(P))return;
   const h=active,[x,z]=h.local(P.x,P.z),action=(label,f)=>({label,f});
   if(Math.abs(x)<2.07&&z< -h.D+3.26)return action('客梯 · 返回或换层',()=>ui.menu('酒店客梯',h.name,[['返回出发处',leave],links(h.id)[h.key==='pool'?0:1]]));
   if(h.bars){
     const q=h.bars.find(b=>{
       const u=x-b.x,v=z-b.z;
       return Math.abs(u*Math.cos(b.a)-v*Math.sin(b.a))<b.len/2+.28&&Math.abs(u*Math.sin(b.a)+v*Math.cos(b.a))<1.74
     });
     if(q)return action(q.n+' · 取餐',()=>take(h,q));
   }
   if(h.water&&ctx.hotelSwim.near(P))return ctx.hotelSwim.action(P);
   const t=nearestSeat(h.seats,x,z);
   if(t&&Math.hypot(x-t.x,z-t.z)<t.r+1.875){
     const seat=seatAt(nearestSeat(t.free,x,z),h.world,h.Y,h.rot);
     if(h.bars)return action(h.plate.length?'入座用餐 · '+h.plate.length+' 道':'餐桌 · 入座点菜',()=>table(h,seat));
     if(!h.water)return action('观海茶座 · 点单',()=>ctx.tablePlay.menu('鹭江海景茶座',
       [['功夫茶',16,12],['闽南茶点',26,26]].map(([n,p,st],i)=>({n,p,st,kind:'food',where:h.name,id:'guest_'+h.id+'_'+n,mins:i?23:16,cd:25})),
       {seat,desc:'望向鼓浪屿，享用闽南茶点。'}));
     return action('躺椅 · 小憩',()=>use(h,'池畔休息',0,10,15))
   }
 }
 ctx.freeZones.push((x,z,y)=>!!active&&inside({x,y,z}));
 ctx.surfaces.push((x,z,y)=>active&&inside({x,y,z})?active.Y+.056:null);
 ctx.blockers.push((u,v,y)=>{
   if(!active||Math.abs(y-active.Y)>4.4)return false;
   const [x,z]=active.local(u,v),{W,D,obstacles}=active;
   if(Math.abs(x)>W+3||Math.abs(z)>D+3)return false;
   return Math.abs(x)>W-.436||Math.abs(z)>D-.444||obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
 });
 const old=ui.local;ui.local=()=>inside(ctx.__P)?target():old?.();
 ctx.onFrame.push(dt=>{
   if(!active)return;
   if(!inside(ctx.__P)){hide();origin=null;return}
   time+=dt;active.tick(time);
 });
 return ctx.hotelVenues={links,inside,visit,leave,target,get active(){return active},get name(){return active?.name||''}}
}
