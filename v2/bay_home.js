import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clamp,random,release} from './bay_art.js?v=1012';
const kinds=[
 ['云朵沙发',3.38,1.16],['单人椅',1.25,1.14],['岩板茶几',2.04,.91],['落地灯',.72,.72],
 ['琴叶榕',.9,.9],['海景书桌',2.12,.89],['餐桌组',2.74,2.38],['软包床',2.7,2.46],
 ['黑胶边柜',2.12,.58],['石雕',.85,.85],['陈列柜',2.02,.48],['贵妃榻',1.05,2.15]
];
const plans=[
 [[0,0,1.48,2],[1,-2.68,-.1,1,1],[1,2.76,-.1,3,1],[2,0,0,0],[3,2.4,1.52,0],[4,-4.82,-2.76,0],[5,-2.35,-2.84,0],[6,4.94,1.6,0],[8,-5.65,1.35,1],[10,-5.91,-.94,1],[4,5.67,-2.83,0],[11,4.08,-2.28,0,2]],
 [[7,-4.78,-.2,1],[0,1.24,1.5,2,2],[2,1.25,-.14,0],[3,-2.68,-1.7,0],[4,-5.7,-2.8,0],[5,4.34,-2.91,0],[8,5.85,.5,3],[9,2,-2.92,0],[11,-1.83,.43,0,1]]
];
const cloth=[0xf1dbc0,0x4c9493,0xb46d49,0x394869,0xe8ae8a],gold=0xe3af5a,oak=0x74462f,ink=0x22293b;
function furnish(T,art,scene,item){
 const {G,box,disc,puff,rod,ring,mesh,shade,plant,batch}=art;
 const [k,x,z,r,tone=0]=item,g=G(scene,x,0,z),[name,w,d]=kinds[k],fab=cloth[tone];
 g.rotation.y=-r*Math.PI/2;g.name=name;
 const pad=(m,x,y,z,w,h,d,r=.09)=>mesh(g,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
 const sides=[-1,1];
 const legs=(w,d,h)=>{for(let f of sides)for(let l of sides)rod(g,gold,f*w,.01,l*d,f*w*.94,h,l*d*.94,.033)};
 shade(g,0,.016,0,w*1.54,d*1.62,.64);
 if(k===0||k===1||k===11){
   const count=k===0?3:1;
   legs(w*.41,d*.4,.28);
   pad(oak,0,.23,0,w-.06,.16,d-.08);
   for(let i=0;i<count;i++){
     const dx=(w-.34)/count,xx=dx*(i-(count-1)/2);
     pad(fab,xx,.43,.05,dx,.31,d-.19,.14);
     pad(fab,xx,.735,-d*.35,dx+.02,.72,.33,.15).rotation.x=-.16;
     if(k===0&&i===1)continue;
     const p=pad(cloth[(tone+1+i)%5],xx,.77,-d*.19,.48,.48,.19,.09);
     p.rotation.set(-.31,.11,-.28+i*.27);
   }
   if(k!==11)for(const s of sides)pad(fab,s*(w/2-.094),.52,0,.23,.56,d,.11);
 }else if(k===2){
   disc(g,oak,0,.21,0,1.39,.37,.57);disc(g,gold,0,.39,0,1.5,.045,.66);
   disc(g,fab,0,.445,0,w,.088,d);
   for(let i=0;i<3;i++)box(g,[ink,0xd9794e,0xfff3d1][i],-.35,.512+i*.038,.04,.44,.036,.31).rotation.y=.14*i;
   puff(g,0x4a9c92,.43,.63,0,.29,.31,.29);disc(g,gold,.43,.79,0,.134,.113);
   for(let i=0;i<7;i++){const x=.41+Math.sin(i*2.4)*.17,y=.92+i*.042,z=.15*Math.cos(i*2.3);rod(g,0x518041,.43,.82,0,x,y,z,.007);puff(g,i%2?0xf18673:0xfff6c0,x,y,z,.12,.12,.12)}
 }else if(k===3){
   disc(g,ink,0,.05,0,.59,.08);disc(g,gold,0,.91,0,.044,1.7);
   const warm=new T.MeshBasicMaterial({color:tone?fab:0xffdf98});
   mesh(g,new T.CylinderGeometry(.248,.354,.46,24),warm,0,1.66,0);
   for(const s of sides)ring(g,gold,0,1.66+.23*s,0,.3-.052*s,.013).rotation.x=Math.PI/2;
   const l=new T.PointLight(0xffb561,2.9,3);l.position.y=1.39;g.add(l);
 }else if(k===4)plant(g,0,.02,0,1.35,fab);
 else if(k===5){
   legs(.92,.34,.82);pad(tone?fab:oak,0,.8,0,w,.118,d,.041);
   disc(g,ink,0,1,-.23,.062,.34);pad(ink,0,1.36,-.23,1.18,.64,.065,.06);
   box(g,0x539cae,0,1.36,-.19,1.09,.56,.012);
   pad(ink,.05,.89,.16,.61,.044,.18,.01);
   for(let i=0;i<13;i++)box(g,0x9ab6ca,-.22+i*.044,.913,.16,.033,.004,.13);
   disc(g,fab,.75,.95,.08,.14,.187);ring(g,fab,.825,.95,.08,.044,.009);
   for(let i=0;i<3;i++)box(g,0xfbd97d,-.8,.9+i*.042,.02,.265,.041,.39);
 }else if(k===6){
   disc(g,oak,0,.44,0,.72,.83);disc(g,fab,0,.88,0,1.72,.09,1.47);
   for(let i=0;i<4;i++){
     const u=i*Math.PI/2,x=Math.sin(u),z=Math.cos(u);
     disc(g,oak,x,.25,z*.91,.16,.49);disc(g,0x446c6f,x,.52,z*.91,.54,.14);
     pad(tone?fab:0x446c6f,1.19*x,.75,z*1.09,.51,.58,.106).rotation.y=u;
     disc(g,0xf9eede,.55*x,.95,.5*z,.31,.035);
     ring(g,gold,.55*x,.97,.5*z,.136,.007).rotation.x=Math.PI/2;
     disc(g,0xb69a77,x*.47+.216,.99,z*.45+.15,.068,.126);
   }
   puff(g,0x93988d,0,1.055,0,.2,.28,.2);
 }else if(k===7){
   pad(oak,0,.25,0,w,.45,d);pad(fab,0,.55,0,w-.11,.39,d-.15,.16);
   pad(0xfff5df,0,.73,.395,w,.21,1.58);pad(fab,0,.845,.79,w,.08,.42);
   for(let j=-2;j<=2;j++)pad(fab,j*.52,.92,-1.11,.52,1.2,.17);
   for(let j of sides)pad(0xfff5de,j*.61,.86,-.68,1.07,.27,.61,.16);
 }else if(k===8||k===10){
   legs(.88,.21,.24);pad(oak,0,.54,0,w,.72,d,.06);
   for(let i=-13;i<14;i++)box(g,fab,i*.07,.53,d*.5,.024,.6,.03);
   for(let i of sides)disc(g,ink,i*.73,1.1,0,.32,.41);
   if(k===8){
     box(g,ink,0,.94,0,.68,.14,.48);disc(g,0x636268,0,1.02,0,.41,.049);
     disc(g,0xf3a768,0,1.051,0,.16,.018);rod(g,gold,.27,1.05,-.12,.1,1.07,.078,.012);
   }else{
     for(let i of sides)box(g,oak,i*.98,1.77,0,.062,1.85,d);
     for(let j=0;j<3;j++){
       const y=1.48+j*.59;box(g,oak,0,y,0,w,.068,d);
       for(let i=-6;i<7;i++)if(j!==0||Math.abs(i)<4)box(g,cloth[(7+i+j)%5],i*.114,y-.37,0,.1,.34,.31);
     }
   }
 }else{
   disc(g,ink,0,.42,0,.62,.84);disc(g,gold,0,.86,0,.66,.035);
   mesh(g,new T.TorusKnotGeometry(.26,.061,96,9),tone?fab:gold,0,1.36,0);
 }
 return batch(g);
}
export function enter(a){
 const {T,cam,art,scene,keys}=a,{G,light,box,mesh,rod,puff,ring,disc,map,batch}=art;
 a.place(-1400,86,1325,1.48);a.tod('dusk',1095);
 const {sun,sky}=light(1.92,2.23),r=random(8),room=G(),roof=G(),floor=G();
 const strip=new T.MeshBasicMaterial({color:0xffde9d});
 for(let i=0;i<21;i++){
   let x=-6.62;
   for(let j=0;x<6.6;j++){
     const size=Math.min(6.62-x,j===0?1.27+r()*2:2.6+r());
     box(floor,[0xb38b69,0xc09774,0xb08966,0xba9071][Math.floor(r()*4)],x+size/2,-.071,4.4-i*.44,size-.009,.137,.433);
     x+=size;
   }
 }
 for(const s of [-1,1]){
   box(room,0xfce2c1,s*6.58,2.15,0,.22,4.3,9.2);
   box(room,oak,s*6.43,.104,0,.094,.208,9.2);
   for(let i=0;i<18;i++)box(room,oak,s*6.404,2.08,-4.32+i*.12,.13,4.16,.061);
   for(let j=0;j<13;j++)puff(room,j%2?0xf5e6d2:0xe8d7bf,s*(5.01+.1*j),2.03,-4.3+.12*Math.cos(j*2),.29,4.86,.26);
   box(roof,oak,s*6.08,4.04,0,.93,.23,9.4);
   box(roof,strip,s*5.605,4.01,0,.028,.065,9.1);
 }
 box(room,0xffe8cf,0,2.08,4.64,13.3,4.2,.11);
 box(room,oak,0,1.44,4.551,1.8,2.88,.1);
 for(let i=-2;i<=2;i++)box(room,ink,i*2.12,2.12,-4.47,.04,4.24,.063);
 box(room,ink,0,.073,-4.47,13,.15,.07);box(room,ink,0,4.03,-4.42,13,.2,.15);
 box(roof,0xfff1d3,0,4.24,0,13.36,.16,9.6);
 for(let j=0;j<3;j++){
   const y=3.65-.255*j;
   rod(roof,gold,0,4.14,.16,.62,y,.16,.012);
   const P=ring(roof,strip,0,y,.16,1.25-.23*j,.038);P.rotation.x=Math.PI/2;P.rotation.y=j*.24-.18;
 }
 for(let j=0;j<17;j++){
   const x=-2.14+.269*j;
   for(const s of [-1,1])rod(floor,0xe8d5a9,x,.014,s*1.87,x,.014,s*1.96,.016);
 }
 const textile=map(384,320,(k,w,h)=>{
   k.fillStyle='#eddfc3';k.fillRect(0,0,w,h);k.strokeStyle='#ad7451';k.lineWidth=4;
   for(let j=0;j<4;j++)k.strokeRect(12+6*j,12+6*j,w-24-12*j,h-24-12*j);
   for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
     k.save();k.translate(192+i*46,160+j*46);k.rotate(Math.PI/4);k.fillStyle=(j+i)%2?'#d2c2a3':'#dac9b3';k.fillRect(-13,-13,26,26);k.restore();
   }
 });
 box(floor,new T.MeshStandardMaterial({map:textile}),0,.005,0,4.65,.019,3.8);batch(room);batch(floor);batch(roof);
 const selector=mesh(scene,new T.RingGeometry(.46,.5,48),new T.MeshBasicMaterial({color:0xffd968,depthTest:false,transparent:true,opacity:.82}),0,.024,0);
 selector.rotation.x=-Math.PI/2;selector.renderOrder=42;
 let plan=structuredClone(a.state.plan||plans[0]),selected=0,edit=false,dirty=false,style=0,walk=new T.Vector3(0,2.02,4.16),yaw=0,pitch=-.12,variant=0;
 const items=[],history=[];
 const valid=(o,idx)=>{
   const [k,x,z,r]=o,[,w,d]=kinds[k],W=r%2?d:w,D=r%2?w:d;
   if(Math.abs(x)+W/2>6.38||Math.abs(z)+D/2>4.23)return false;
   return !plan.some(([j,b,c,p],i)=>i!==idx&&Math.abs(b-x)*2< W+kinds[j][p%2?2:1]&&Math.abs(c-z)*2<D+kinds[j][p%2?1:2]);
 };
 function changed(){history.push(structuredClone(plan));if(history.length>30)history.shift();dirty=true}
 function build(){
   // 共用的几何资源随整组重建而释放。
   for(const m of items)release(m);
   items.length=0;
   for(const o of plan)items.push(furnish(T,art,scene,o));
   selected=clamp(selected,0,items.length-1);
 }
 build();
 const mat=box(scene,new T.MeshBasicMaterial({color:0x15374a}),0,-.3,0,170,.11,170);
 const tray=a.extra.appendChild(document.createElement('div'));
 tray.style.cssText='position:absolute;top:102px;left:12px;display:grid;gap:6px;max-height:calc(100dvh - 238px);overflow:auto;max-width:134px;padding:5px;pointer-events:auto;overscroll-behavior:contain';
 kinds.forEach(([n],i)=>a.bind('item'+i,'＋ '+n,()=>{
   if(plan.length>=28)return a.note('最多放 28 件家具');
   for(let layer=0;layer<=33;layer++){
     for(let j=0;j<38;j++){
       const x=Math.round(layer*2.1*Math.sin(j*2.49))/10,z=Math.round(layer*2.1*Math.cos(j*2.49))/10,o=[i,x,z,0];
       if(!valid(o,-1))continue;
       changed();plan.push(o);items.push(furnish(T,art,scene,o));selected=items.length-1;return;
     }
   }
   a.note('没有足够空间，先腾出空地');
 },tray));
 const flip=a.bind('KeyB','布置 B',()=>{edit=!edit;update()});
 const time=a.bind('KeyT','切换灯光 T',()=>{
   style=(style+1)%3;a.tod(['dusk','night','day'][style],[1095,1260,790][style]);sky.intensity=[1.92,1.29,2.16][style];sun.intensity=[2.23,.72,2.36][style];
 });
 const save=a.bind('KeyP','保存 P',()=>{
   a.state.plan=structuredClone(plan);
   if(!a.save())return a.note('空间不足，未能保存');
   if(dirty)a.stamp('home');dirty=false;a.note('已保存　·　下次进入保留布置');
 });
 const controls=[
   a.bind('KeyR','旋转 R',()=>{const o=plan[selected],next=[...o];next[3]=(o[3]+1)%4;
     if(!valid(next,selected))return a.note('先移开旁边家具再转向');
     changed();plan[selected]=next;items[selected].rotation.y=-next[3]*Math.PI/2;
   }),
   a.bind('KeyG','换色 G',()=>{changed();const o=plan[selected];o[4]=((o[4]||0)+1)%cloth.length;release(items[selected]);items[selected]=furnish(T,art,scene,o)}),
   a.bind('Delete','收起',()=>{if(plan.length===1)return a.note('至少保留一件家具');changed();plan.splice(selected,1);release(items.splice(selected,1)[0]);selected=Math.max(0,selected-1)}),
   a.bind('KeyU','撤销 U',()=>{if(!history.length)return a.note('没有更早的布局');plan=history.pop();dirty=true;build()}),
   a.bind('KeyL','样板间',()=>{changed();plan=structuredClone(plans[variant=1-variant]);build()})
 ];
 for(const b of controls){const code=b.dataset.a,fn=a.callbacks[code];a.callbacks[code]=()=>{if(edit)fn()}}
 let exitTime=-5;
 a.askExit=()=>{if(dirty&&a.t-exitTime>3){exitTime=a.t;a.note('有未保存的改动，按 P 保存，或再次结束放弃改动');return}a.end()};
 a.callbacks.end=a.askExit;
 function update(){
   flip.textContent=edit?'漫游 B':'布置 B';tray.style.display=edit?'grid':'none';roof.visible=!edit;room.visible=!edit;mat.visible=selector.visible=edit;
   controls.forEach(b=>b.hidden=!edit);
   a.hint(edit?'点家具拖动 · 支持 10 厘米对齐　·　R 旋转　·　U 撤销':'拖动看房　·　WASD 走动　·　B 自由布置');
   a.pad(edit?[]:[['KeyA','←'],['KeyW','↑'],['KeyD','→'],['KeyS','↓']]);
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3(),mouse=new T.Vector2();
 function hit(x,y){
   cam.updateMatrixWorld(true);
   mouse.set(x/innerWidth*2-1,1-y/innerHeight*2);
   ray.setFromCamera(mouse,cam);return ray.ray.intersectPlane(plane,point);
 }
 let held=null;
 a.down=(x,y)=>{
   held=null;if(!edit||!hit(x,y))return;
   const q=ray.intersectObjects(items,true)[0];if(!q)return;
   let m=q.object;while(m.parent&&m.parent!==scene)m=m.parent;
   const idx=items.indexOf(m);if(idx<0)return;selected=idx;
   held={dx:point.x-m.position.x,dz:point.z-m.position.z};
 };
 a.drag=(dx,dy,x,y)=>{
   if(!edit){yaw-=dx*.004;pitch=clamp(pitch-dy*.004,-1.18,1.03);return}
   if(!held||!hit(x,y))return;
   const o=[...plan[selected]];o[1]=Math.round((point.x-held.dx)*10)/10;o[2]=Math.round((point.z-held.dz)*10)/10;
   const good=valid(o,selected);selector.material.color.set(good?0xfbd579:0xec5839);
   if(good){if(!held.edited){changed();held.edited=true}plan[selected]=o;items[selected].position.set(o[1],0,o[2])}
 };
 a.up=()=>{held=null;selector.material.color.set(0xfbd579)};
 const heldKey=k=>+keys.has(k);
 update();
 a.step=dt=>{
   const o=plan[selected];
   a.stats('海景宅　/　'+(dirty?'未保存':'我的布置'),edit?kinds[o[0]][0]+'　'+o[1].toFixed(1)+' / '+o[2].toFixed(1)+' m':plan.length+' 件家具　·　'+['日落','夜景','晴天'][style],plan.length/28);
   if(edit){
     selector.position.set(o[1],.025,o[2]);selector.scale.set(kinds[o[0]][1]+.2,kinds[o[0]][2]+.2,1);selector.rotation.z=o[3]*Math.PI/2;
     cam.position.set(0,Math.max(11.6,16/cam.aspect),2);cam.lookAt(0,0,0);cam.fov=55;
   }else{
     yaw+=(heldKey('ArrowLeft')-heldKey('ArrowRight'))*dt*1.5;
     const f=heldKey('KeyW')-heldKey('KeyS'),l=heldKey('KeyD')-heldKey('KeyA');
     const x=clamp(walk.x+(l*Math.cos(yaw)-f*Math.sin(yaw))*dt*2.86,-6.06,6.06);
     const z=clamp(walk.z-(f*Math.cos(yaw)+l*Math.sin(yaw))*dt*2.86,-4.03,4.18);
     const free=(x,z)=>plan.every(([k,b,c,r])=>Math.abs(x-b)>kinds[k][r%2?2:1]*.5+.09||Math.abs(z-c)>kinds[k][r%2?1:2]*.5+.09);
     if(!free(walk.x,walk.z)){
       // 改完家具后寻找最近通道，避免人被困在沙发或床里。
       let best=Infinity,X=0,Z=0;
       for(let u=-6;u<=6;u+=.25)for(let v=-4;v<=4;v+=.25){
         const d=(u-walk.x)**2+(v-walk.z)**2;
         if(d<best&&free(u,v)){best=d;X=u;Z=v}
       }
       walk.set(X,2.02,Z);
     }else{
       if(free(x,walk.z))walk.x=x;if(free(walk.x,z))walk.z=z;
     }
     cam.position.copy(walk);cam.rotation.set(pitch,yaw,0,'YXZ');cam.fov=71;
   }
   cam.updateProjectionMatrix();
 };
}
