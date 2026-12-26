import {fitout} from './arcade_kit.js?v=1012';
import {communityPlace,stadiumPlaces,playHint,sportsColors,splitShuttles} from './court_places.js?v=1012';

// 看台外的社区场也保留球线、球网、球架和场边标识，比赛时仍用同一片地。
function paint(T,w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
function groundMap(T,kind){
 const soccer=kind===1,basket=kind===0,W=soccer?68:basket?15:6.1,L=soccer?105:basket?28:13.4;
 const pad=soccer?.6:basket?.5:1;
 const map=paint(T,soccer?1344:768,soccer?2048:1536,(g,w,h)=>{
   g.translate(w/2,h/2);g.scale(w/(W+pad*2),h/(L+pad*2));
   g.fillStyle=['#186e7f','#377442','#24637a'][kind];g.fillRect(-W,-L,2*W,2*L);
   for(let i=0;i<16;i++){
     g.fillStyle=(soccer?['#579d50','#66b158']:basket?['#248597','#238394']:['#218966','#208865'])[i%2];
     g.fillRect(-W/2,-L/2+i*L/16,W,L/16+.017);
   }
   const tau=Math.PI*2;
   function arc(x,y,r,from=0,to=tau){g.beginPath();g.arc(x,y,r,from,to);g.stroke()}
   function line(x,y,u,v){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
   g.lineWidth=soccer?.16:.052;g.strokeStyle='#fff8db';g.fillStyle='#fff8db';
   for(const side of [-1,1]){
     g.save();g.scale(1,side);g.translate(0,-L/2);
     if(soccer){
       g.strokeRect(-20.16,0,40.32,16.5);g.strokeRect(-9.16,0,18.32,5.5);
       const f=Math.asin(5.5/9.15);arc(0,11,9.15,f,Math.PI-f);arc(0,11,.15);
       arc(-34,0,1,0,Math.PI/2);arc(34,0,1,Math.PI/2,Math.PI);
     }else if(basket){
       g.fillStyle='#f0a363';g.fillRect(-2.45,0,4.9,5.8);g.strokeRect(-2.45,0,4.9,5.8);
       arc(0,5.8,1.8);arc(0,1.575,1.25,0,Math.PI);
       const p=Math.acos(6.6/6.75);arc(0,1.575,6.75,p,Math.PI-p);
       for(const x of [-6.6,6.6])line(x,0,x,1.575+Math.sin(p)*6.75);
     }else{
       line(-3.05,.76,3.05,.76);line(-3.05,4.72,3.05,4.72);line(0,0,0,4.72);
       for(const x of [-2.59,2.59])line(x,0,x,6.7);
     }
     g.restore();
   }
   g.strokeRect(-W/2,-L/2,W,L);line(-W/2,0,W/2,0);
   if(soccer||basket)arc(0,0,soccer?9.15:1.8);
   g.resetTransform();
   for(let i=0;i<16500;i++){g.fillStyle=i%2?'#fff6cb18':'#16365219';g.fillRect(i*178.5323%w,i*i*2.8167%h,1.5,1.35)}
 });
 return {map,w:W+2*pad,l:L+2*pad};
}
function basketball(k,side){
 const z=-12.425*side,b=(x,y,d,w,h,l,c)=>k.box(x,y,z-side*d,w,h,l,c);
 const dark='#183551',white='#fff8df',coral='#f57336';
 b(0,0,1.79,.83,.36,1.32,dark);b(0,.3,1.9,.26,2.82,.25,white);
 b(0,.24,1.82,.48,1.55,.43,'#1a6177');b(0,1.68,1.82,.51,.087,.47,coral);
 k.beam(0,1.86,z-1.9*side,0,3.24,z-.46*side,.087,white);
 b(0,3.15,1.12,.21,.19,1.7,white);b(0,2.89,.392,1.86,1.17,.076,dark);
 b(0,2.95,.34,1.74,1.04,.04,'#b9dce3');b(0,3.06,.313,.62,.47,.02,coral);
 b(0,3.105,.291,.534,.387,.014,white);b(0,3.019,.25,.167,.059,.21,coral);
 const point=(i,r,h)=>[Math.cos(i*Math.PI/8)*r,h,z+Math.sin(i*Math.PI/8)*r];
 for(let i=0;i<16;i++){
   k.beam(...point(i,.233,3.05),...point(i+1,.233,3.05),.024,'#fa5221');
   for(const j of [-1,1])k.beam(...point(i,.23,3.04),...point(i+j*2,.14,2.66),.006,white,4);
 }
}
function goal(k,side){
 const z=side*52.5,back=z+side*1.92,white='#fffbf0',cord='#dce8d4';
 for(const x of [-3.66,3.66]){
   k.beam(x,0,z,x,2.44,z,.069,white);k.beam(x,0,back,x,2.44,z,.046,white);
   k.beam(x,0,z,x,0,back,.042,white);
   for(let i=1;i<9;i++)k.beam(x,0,z+i*.19*side,x,2.44-i*.255,z+i*.19*side,.012,cord,4);
 }
 k.beam(-3.66,2.44,z,3.66,2.44,z,.068,white);
 for(let i=0;i<=12;i++){const u=z+1.92*i/12*side;k.beam(-3.66,2.44-i*2.44/12,u,3.66,2.44-i*2.44/12,u,.012,cord,4)}
 for(let i=-17;i<=17;i++)k.beam(i*.204,0,back,i*.204,2.44,z,.012,cord,4);
}

function build(T,a,group,maps){
 const hoop=a.kind===0,foot=a.kind===1;
 const k=fitout(T,group,a.n),root=k.root;
 root.position.set(a.cx,a.y,a.cz);root.rotation.y=Math.atan2(a.ax,a.az);
 const {w,l,map}=maps[a.kind]??=groundMap(T,a.kind);
 const deck=new T.Mesh(new T.PlaneGeometry(w,l).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map,roughness:.9}));
 deck.position.y=.054;deck.receiveShadow=true;deck.material.userData.noToy=true;root.add(deck);
 const tint=sportsColors[a.kind],edge=w/2+.52,u=foot?9:hoop?3.7:2.5;
 if(hoop||foot)for(const d of [1,-1]){if(hoop)basketball(k,d);else goal(k,d)}
 else{
   const net=new T.Group();root.add(net);
   const twine=maps.net??=paint(T,1024,128,g=>{
     g.fillStyle='#102743c4';
     for(let x=0;x<1024;x+=9)g.fillRect(x,0,1.45,128);
     for(let y=0;y<128;y+=9)g.fillRect(0,y,1024,1.45);
     g.fillStyle='#fffce9';g.fillRect(0,0,1024,7);g.fillRect(0,125,1024,3);
   });
   const sheet=new T.Mesh(new T.PlaneGeometry(6.24,.77),new T.MeshBasicMaterial({map:twine,transparent:true,side:T.DoubleSide,depthWrite:false}));
   sheet.position.y=1.19;net.add(sheet);
   const hardware=fitout(T,net,'羽球网柱');
   for(const d of [-3.12,3.12]){
     hardware.box(d,.04,0,.23,.14,.52,'#153655');hardware.tube(d,.13,0,.044,1.46,'#eb9144');
     hardware.tube(d,1.56,0,.056,.06,'#fdf0dd');
   }
   hardware.flush();a.h.net=net;
   if(a.outer===false)return;
 }
 // 球场边缘统一置物架与场地名牌，侧边留出人行通道。
 for(const side of [-1,1]){
   const x=edge+.43,z=u+side*.97;
   k.box(x,0,z,.085,1.97,.085,'#224663');k.box(x,.04,z,.23,.13,.23,'#708fa0');
 }
 k.box(edge+.43,1.42,u,.09,.54,2.46,'#193953');
 k.box(edge+.43,1.93,u,.1,.09,2.49,tint);
 for(const d of [-1,1])k.sign(edge+.482-(d<0?.104:0),1.495,u,2.38,.36,a.n,'#193953','#fff5d6',d*Math.PI/2);
 k.bench(edge+.24,.04,u,2.46,-Math.PI/2,'#cf8753');
 k.box(edge+.23,.04,u-1.72,.55,.41,.55,tint);k.box(edge+.23,.455,u-1.72,.58,.072,.59,'#edf8f5');
 for(const dz of [-.12,.09]){k.tube(edge+.24,.53,u-1.72+dz,.061,.22,'#88cddb');k.tube(edge+.24,.75,u-1.72+dz,.041,.053,'#f4fcff')}
 if(foot){
   for(const s of [-1,1]){
     k.bench(edge+.3,.045,s*3,4.5,-Math.PI/2,s===1?'#3188ac':'#eb7843');
     for(const v of [-2,2])k.box(edge+.78,.015,s*3+v,.1,2.13,.1,'#3c5674');
     k.box(edge+.28,2.1,s*3,1.45,.13,4.8,s===1?'#3188ac':'#eb7843');
   }
 }
 k.flush();
}
export function installFields(ctx,rows){
 const T=ctx.THREE,group=new T.Group(),maps=[],community=[],grounds=[];
 group.name='鹭岛街区球场';ctx.scene.add(group);
 const S=ctx.sports??={};S.hoops??=[];
 for(const input of rows){
   const y=ctx.ground(input.cx,input.cz);
   if(y<1)continue;
   const parts=splitShuttles(input).map(r=>communityPlace({...r,y}));
   const nearest=Math.floor((parts.length-1)/2);
   community.push(parts[nearest]);
   for(const a of parts){
     build(T,a,group,maps);grounds.push(a);
     if(a.kind===0)S.hoops.push(a.h,a.opposite);
   }
 }
 const blocking=ctx.blockers??=[];
 blocking.push((x,z,y)=>{
   for(const a of grounds){
     const dx=x-a.cx,dz=z-a.cz;
     if(Math.abs(dx)>70||Math.abs(dz)>70||Math.abs(y-a.y)>2.5)continue;
     const u=dx*a.az-dz*a.ax,v=dx*a.ax+dz*a.az;
     if(a.kind===2&&Math.abs(v)<.23&&Math.abs(u)<3.28)return true;
     if(a.kind===0&&Math.abs(u)<.62&&Math.abs(Math.abs(v)-14.215)<.86)return true;
     if(a.kind===1&&Math.abs(Math.abs(u)-3.66)<.29&&Math.abs(Math.abs(v)-52.5)<.3)return true;
     if(a.outer===false)continue;
     const edge=maps[a.kind].w/2+.8;
     if(Math.abs(u-edge)<.51&&Math.abs(v-(a.kind===1?9:a.kind===0?3.7:2.5)+.29)<1.91)return true;
   }
   return false;
 });
 // 体育中心室外球架由异步模块生成。等它注册后同步到各入口。
 let all=[],last=-1;
 const catalog=()=>{
   const n=S.hoops.length+(S.tracks?.length||0)*100;
   if(n!==last){
     last=n;all=[...stadiumPlaces(S),...community].sort((a,b)=>a.kind-b.kind);
     for(const a of all)if(!ctx.spots.some(o=>o.courtId===a.id))
       ctx.spots.push({name:a.n,x:a.x,z:a.z,y:a.y,yaw:a.yaw,sub:'按 F · '+playHint(a),courtId:a.id});
   }
   return all;
 };
 ctx.courts={grounds,list:catalog,find:id=>catalog().find(a=>a.id===id)};
 catalog();
}
