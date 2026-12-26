// 快递最后一段，在收货楼门前显示骑手、车和包裹。所有网点共用一套近景模型。
import {makeToy} from './toy.js?v=1012';
import {walkActor} from './shop_walk.js?v=1012';
export function installDelivery(ctx,A){
 const {THREE:T,scene}=ctx,S=A.S;
 let models,active,t=0,umbrella,sound;
 function box(g,w,h,d,c,x,y,z){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
   m.castShadow=true; m.receiveShadow=true;m.position.set(x,y,z);g.add(m);return m;
 }
 function parcel(){
  const g=new T.Group();
  box(g,.5,.32,.36,0xd59555,0,.16,0);
  box(g,.068,.324,.365,0xf4c987,0,.16,0);
  // 同一面单贴在正面和箱顶，替代逐根建模的条码。只有换单才更新贴图。
  const label=document.createElement('canvas');label.width=384;label.height=160;
  const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
  const front=new T.Mesh(new T.PlaneGeometry(.39,.1625),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  front.position.set(0,.17,.184);g.add(front);
  const top=front.clone();top.rotation.x=-Math.PI/2;top.position.set(0,.325,0);g.add(top);
  g.userData.address=o=>{
   const k=label.getContext('2d'),count=o.items.reduce((sum,a)=>sum+a.qty,0);
   k.fillStyle='#fff9e9';k.fillRect(0,0,384,160);
   k.fillStyle=o.type==='冷链'?'#08788d':'#764632';k.fillRect(0,0,384,58);
   k.font='bold 35px "Microsoft YaHei",sans-serif';k.fillStyle='white';k.fillText(o.storeName,10,41,362);
   k.fillStyle='#1e3440';k.fillText(o.type+' · '+count+' 件',10,104,224);
   k.font='bold 23px sans-serif';k.fillText('#'+o.id,246,103,126);
   for(let i=0;i<69;i++)k.fillRect(12+i*5.2,119,i%3?2:4,31);
   tex.needsUpdate=true;g.name=o.storeName+' · '+o.type+' · '+count+' 件';
  };
  return g;
 }
 function make(){
  const toy=makeToy(T),root=new T.Group(),{group:bike,rider,wheels}=toy.scooter(),person=toy.chibi({av:1,top:'jacket',topColor:'#078b9c',hairStyle:'short',hairColor:'#332b32',bottomColor:'#273958',bag:'backpack',bagColor:'#f38d28',hat:'cap',hatColor:'#ffe07a'}),pack=parcel();
  rider.removeFromParent();scene.add(root);root.add(bike,person,pack);
  box(bike,.64,.56,.6,0x0c798b,0,1.17,-.57);
  box(bike,.68,.07,.64,0xffac3a,0,1.47,-.57);
  for(const i of [-1,1]){
   box(bike,.01,.18,.34,0xffecd1,i*.325,1.24,-.57);
   for(let j=0;j<3;j++)box(bike,.012,.09,.044,0xff8221,i*.33,1.24,-.66+j*.09).rotation.x=-.4;
  }
  root.name='鹭岛配送 · 接单到签收';return {root,person,bike,pack,wheels};
 }
 function knock(o){
  const P=ctx.__P;if(!P||A.home()!==o.dest.id&&Math.hypot(P.x-o.dest.x,P.z-o.dest.z)>20)return;
  if(localStorage.getItem('xm.citySound')==='0')return;
  try{const a=new AudioContext();for(const dt of [0,.23]){const osc=a.createOscillator(),gain=a.createGain();osc.frequency.value=dt?494:659;const n=a.currentTime+dt;gain.gain.setValueAtTime(.05,n);gain.gain.exponentialRampToValueAtTime(.0001,n+.65);osc.connect(gain).connect(a.destination);osc.start(n);osc.stop(n+.67)}setTimeout(()=>a.close(),1400)}catch{}
 }
 function parasol(){
  const g=new T.Group();
  const colors=[0x0f9092,0xffce70];
  for(let i=0;i<10;i++){
   const geo=new T.SphereGeometry(.74,6,8,i*Math.PI/5,Math.PI/5,0,1.45);
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:colors[i%2],side:T.DoubleSide}));
   m.scale.y=.45;g.add(m);
  }
  const pole=new T.Mesh(new T.CylinderGeometry(.014,.014,1.2,9),new T.MeshStandardMaterial({color:0x3b414d}));
  pole.position.y=-.22;g.add(pole);g.position.set(.24,1.86,.08);g.rotation.z=.12;return g;
 }
 function music(on){
  if(sound){sound.pause();sound=null}
  if(on&&localStorage.getItem('xm.citySound')!=='0'){
   sound=new Audio('../assets/media/'+track);sound.volume=.22;sound.loop=true;sound.play().catch(()=>{});
  }
 }
 const track='km-island-meet-and-greet.mp3';
 let companion=null,check=0,side=1;
 const actors=new Map();
 function company(dt,p,home){
  const pal=A.outing();
  if(companion&&(companion.name!==pal?.id||ctx.getMode()!=='walk'||ctx.taxi?.riding)){
   companion.visible=false;companion=null;
  }
  if(!pal||ctx.getMode()!=='walk'||ctx.taxi?.riding)return;
  if(!companion){
   const friend=ctx.gifts?.NPC.find(o=>o.id===pal.id)||ctx.story?.palLook?.(pal.id);if(!friend)return;
   if(!actors.has(pal.id)){
    const person=makeToy(T).chibi({...friend,hairStyle:({lin:'bob',qin:'pony',xu:'side'})[pal.id]||friend.hairStyle||'short',top:pal.id==='lin'?'cable':'shirt'});
    person.name=pal.id;person.visible=false;scene.add(person);actors.set(pal.id,person);
   }
   companion=actors.get(pal.id);check=0;
  }
  const actor=companion,s=Math.sin(p.yaw),c=Math.cos(p.yaw),near=umbrella?.visible;
  const point=i=>[p.x+c*i*(near?.7:1)-s*.24,p.z-s*i*(near?.7:1)-c*.24];
  check-=dt;
  if(check<=0){
   check=.13;
   const safe=i=>{
    const [x,z]=point(i);
    return (home||ctx.hypermarket?.active||Math.abs(ctx.ground(x,z)-p.y)<.82)&&!ctx.blocked?.(x,z,p.y+.04);
   };
   if(!safe(side)){
    if(!safe(-side)){actor.visible=false;return}
    side=-side;
   }
  }else if(!actor.visible)return;
  const [x,z]=point(side),pos=actor.position;
  if(!actor.visible||Math.hypot(x-pos.x,z-pos.z)>7||Math.abs(pos.y-p.y)>1.6){
   pos.set(x,p.y,z);actor.rotation.y=p.yaw;actor.visible=true;
  }
  const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz),step=Math.min(dt*5.5,(1-Math.exp(-dt*10))*d);
  if(d>.001){pos.x+=dx*step/d;pos.z+=dz*step/d}
  pos.y=p.y;
  const a=(d>.35?Math.atan2(dx,dz):p.yaw)-actor.rotation.y;
  actor.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*12));
  walkActor(actor,step,dt);
  if(near){umbrella.position.x=.34*side;umbrella.scale.set(1.43,1.02,1.43)}
 }
 function tick(dt){
  const P=ctx.__P;if(!P)return;
  if(A.equip('umbrella_fold')&&ctx.avatar?.mesh&&!umbrella){umbrella=parasol();ctx.avatar.mesh.add(umbrella)}
  if(umbrella){
   umbrella.visible=!!A.equip('umbrella_fold')&&ctx.getMode()==='walk'&&!A.home()&&!ctx.taxi?.riding&&!ctx.hypermarket?.active;
   umbrella.position.x=.24;umbrella.scale.setScalar(1);
  }
  const now=ctx.game.clock(),home=A.home();
  company(dt,P,home);
  let o;
  for(const x of S.orders){
   if(x.mode!=='door'||(x.status!=='ready'&&x.status!=='riding'))continue;
   if(home!==x.dest.id&&Math.hypot(P.x-x.dest.x,P.z-x.dest.z)>=58)continue;
   if(!o||x.status==='riding'&&o.status==='ready'||x.status===o.status&&x.due>o.due)o=x;
  }
  if(!o){if(models)models.root.visible=false;active=null;return}
  models??=make();
  const {person,bike,root,pack}=models;
  const inside=home===o.dest.id;
  if(active!==o.id+':'+inside){
   active=o.id+':'+inside;
   pack.userData.address(o);
   if(inside){
    t=0;const d=o.dest;const lobby=Math.abs(P.y-ctx.ground(d.x,d.z))<2;
    root.position.set(lobby?d.x+Math.sin(d.yaw||0)*1.1:P.x+Math.sin(P.yaw)*1.8,P.y,lobby?d.z+Math.cos(d.yaw||0)*1.1:P.z+Math.cos(P.yaw)*1.8);
    root.rotation.y=P.yaw+Math.PI;
   }else{
    t=0;root.position.set(o.dest.x,ctx.ground(o.dest.x,o.dest.z)+.025,o.dest.z);
    root.rotation.y=o.dest.yaw||0;
   }
  }
  t+=dt;root.visible=true;
  const ready=o.status==='ready',follow=o.mode==='door',q=ready?1:Math.max(0,1-(o.due-now)/10);
  
  bike.visible=!inside&&follow&&(!ready||now-o.due<8);
  if(bike.visible&&q<.5)for(const w of models.wheels)w.rotation.x+=dt*4;
  bike.position.set(-1.1,0,-1.8-8*Math.max(0,1-q*2));bike.rotation.y=.15;
  const onBike=q<.5&&!inside,leave=ready?Math.min(1,(now-o.due)/8):0;
  const z=inside?0:onBike?bike.position.z:-1.8*(1-(q-.5)*2)-leave*2;
  person.visible=follow&&(!ready||leave<1);
  person.position.set(inside?-.65:onBike?-1.1:-.7,inside?0:onBike?.15:0,z);
  person.rotation.y=leave>.25?Math.PI:0;
  walkActor(person,!inside&&!onBike&&(!ready||leave>.25)?1.2*dt:0,dt);
  if(onBike&&!inside)for(const leg of person.userData.legs||[])leg.rotation.x=-1.05;
  if(onBike)pack.position.set(bike.position.x-.08,1.51,bike.position.z-.56);
  else pack.position.set(ready?.16:person.position.x,ready?.02:.87,ready?.22:z+.39);
  if(!ready&&!onBike)for(const arm of person.userData.arms||[])arm.rotation.x=-.96;
 }
 ctx.onFrame.push(tick);
 return {knock,music};
}
