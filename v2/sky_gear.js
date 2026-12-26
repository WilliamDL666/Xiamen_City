import {skylark,turbinePack} from './sea_air.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {makeAvatarParts} from './avatar_parts.js?v=1012';
const ink='#172438',trim='#425678',silver='#b6cedb',white='#fcf6e7',blue='#176ac1',aqua='#48ffe6',red='#fe5434',gold='#ffbf35';
export const gear=[
 ['逐浪 R9','街头摩托车','电驱双轮 · 倾身过弯'],
 ['浮光 MK2','喷气背包','双涡轮 · 悬停与垂直升降'],
 ['海燕 06','直升机','观景座舱 · 全景玻璃座舱'],
 ['信风 X','电动滑翔翼','三角帆 · 松开动力滑翔']
];
export function actor(c,opts={}){
 const body=makeAvatarParts(c.THREE).build({...c.avatar?.get(),...opts});
 return body;
}
export function aircraft(c,id){
 const T=c.THREE,root=new T.Group(),kit=fitout(T,root,gear[id][1]),{box:b,beam:e,tube:t,oval:o,panel:f}=kit,
 pilot=actor(c,id===0?{helmet:ink}:id<3?{bag:'none'}:{}),wheels=[],jets=[];
 root.name=gear[id][0];root.add(pilot);
 let bar,flight;
 function part(g,G,color,x,y,z,glow=false){
  let mat=glow?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshStandardMaterial({color,roughness:.34,metalness:.25});
  mat.userData.noToy=true;
  let m=new T.Mesh(G,mat);g.add(m);m.position.set(x,y,z);m.castShadow=!glow;return m
 }
 function hoop(g,x,y,z,R,r,C,bright=false){
  const m=part(g,new T.TorusGeometry(R,r,10,36),C,x,y,z,bright);m.rotation.y=Math.PI/2;return m;
 }
 function shell(g,x,y,z,a,d,h,col){
  const m=part(g,new T.SphereGeometry(1,32,18),col,x,y,z);m.scale.set(a,d,h);return m
 }
 function flame(x,y,z,r,a=0){
  const g=new T.Group();root.add(g);g.position.set(x,y,z);g.rotation.x=a;
  for(let i=0;i<2;i++){
   const h=r*(i?3:5),m=part(g,new T.ConeGeometry(r*(i?.65:1),h,14),i?'#edffff':'#55ebff',0,-h*.45,0,true);
   m.rotation.x=Math.PI;m.material.transparent=true;m.material.opacity=i?.93:.44;m.material.depthWrite=false;
  }jets.push(g);
 }
 const signs=[-1,1];
 if(id===0){
  pilot.position.set(0,.322,-.155);
  bar=new T.Object3D();root.add(bar);bar.position.set(0,1.105,.325);
  for(let j of signs){
   const z=j*.78,w=new T.Group();w.position.set(0,.36,z);root.add(w);wheels.push(w);
   hoop(w,0,0,0,.277,.081,ink);
   const rim=fitout(T,w,'轮毂');rim.beam(-.15,0,0,.15,0,0,.068,silver,14);
   for(let s of signs){
    hoop(w,.081*s,0,0,.233,.015,aqua,true);hoop(w,.088*s,0,0,.16,.014,silver);
    for(let k=0;k<9;k++){
     const a=k*.698132;rim.beam(s*.081,.044*Math.cos(a),.044*Math.sin(a),s*.072,.239*Math.cos(a+.35),.239*Math.sin(a+.35),.016,trim,5);
    }
    e(.13*s,.36,z,s*.14,j===1?1:.52,j===1?.54:-.13,.044,j>0?gold:trim,10);
    b(.123*s,.358,z-.14,.06,.12,.096,red);
   }
   rim.flush()
  }
  shell(root,0,.55,0,.22,.27,.44,ink);
  shell(root,0,.845,.23,.217,.2,.346,blue);
  o(0,.816,-.26,.19,.07,.32,ink,14);
  for(let s of signs){
   const x=s*.19;
   f([[x,.32,-.31],[x,.77,-.14],[x*1.18,.89,.52],[x,.62,.53],[x,.29,.31]],blue);
   f([[x*1.03,.38,-.27],[x*1.17,.66,.32],[x*1.25,.85,.52],[x*1.24,.57,.41]],aqua);
   e(x*.67,.327,-.21,x*.84,.309,.29,.038,white);
   e(x,.47,-.16,x,.89,-.75,.038,trim);
   e(x,.48,-.37,x,.55,-.8,.061,silver,10);
   e(x,.53,-.64,x,.554,-.804,.074,ink);
   e(x,1,.48,.292*s,1.105,.325,.023,silver);e(.22*s,1.105,.325,.348*s,1.105,.325,.036,ink); e(.26*s,1,.54,.33*s,1.21,.65,.014,trim);
   o(.33*s,1.22,.65,.083,.043,.04,ink);o(.33*s,1.22,.636,.071,.032,.028,silver);
   e(x*.86,.96,.836,s*.032,.883,.934,.027,'#eeffff');
   e(x*.62,.384,.152,x*1.46,.384,.152,.034,ink);
   for(let i=0;i<5;i++)e(x*1.22,.5+i*.036,-.13,x*1.22,.48+i*.036,.019,.01,silver);
  }
  o(0,.89,.696,.237,.134,.222,blue,16);o(0,1.03,.66,.163,.196,.118,trim,12);
  e(-.26,1.105,.325,.26,1.105,.325,.025,ink);b(0,1.05,.471,.189,.13,.057,trim);b(0,1.09,.439,.155,.07,.016,aqua);
  o(0,.888,-.638,.18,.078,.21,blue,12);
  b(0,.87,-.862,.25,.042,.04,'#ff393b');b(0,.757,-.8,.218,.09,.028,ink);
  kit.sign(0,.762,-.816,.204,.082,'R  0 9','#113764','#ffffff',Math.PI);
 }else if(id<3){
  flight=id===1?turbinePack(T,root,pilot):skylark(T,root,pilot);
 }else{
  bar=new T.Object3D();root.add(bar);bar.position.set(0,.853,.42);
  for(const s of signs){
   const ridge=(u,v)=>[s*u*4.65,2.71-.74*u*u+Math.sin(v*Math.PI)*.31,2.35-3.44*u-v*(3.81-3*u)];
   for(let i=0;i<14;i++){
    const u=i/14,n=(i+1)/14;
    for(let j=0;j<7;j++){
     let v=j/7,w=(j+1)/7;
     f([ridge(u,v),ridge(n,v),ridge(n,w),ridge(u,w)],j===0?ink:i>=12?red:j===1||j===6?aqua:i===6||i===7||i===0?white:blue,1-j*.037)
    }
    e(...ridge(u,0),...ridge(n,0),.045,white);
    if(i%2===0)e(...ridge(u,0),...ridge(u,1),.024,ink);
   }
   e(0,2.61,0,s*.66,.829,.45,.05,trim);
   e(s*.66,.829,.45,...ridge(.85,.69),.014,silver);
   e(s*.66,.829,.45,0,2.655,-1.23,.018,silver);
   e(0,.82,.45,s*.66,.829,.45,.047,ink);
   e(.164*s,.88,-.21,0,2.672,-.29,.045,red);
   hoop(root,s*4.656,1.99,-1.44,.139,.022,aqua,true);
   e(.65*s,2.329,-1.32,.65*s,2.329,-.53,.165,trim,16);flame(.65*s,2.329,-1.32,.131,Math.PI/2);
  }
  e(0,2.615,-1.79,0,2.704,2.346,.062,ink)
 }
 if(!flight){kit.flush();kit.root.children[0].castShadow=true}else root.remove(kit.root);
 root.userData.animate=(dt,time,speed,power,turn,lift=0,height=0,yaw=0,bank=0,cabin=false)=>{
  pilot.userData.pose?.(['bike','jump','sit','bike'][id],time,turn);
  if(bar)pilot.userData.grip?.(bar,true,0);
  for(const w of wheels)w.rotation.x+=speed*dt/.35;
  flight?.animate(dt,time,speed,power,turn,lift,height,yaw,bank,cabin);
  for(const j of jets)j.scale.y=(power?1.64:.66)+.16*Math.sin(time*54);
 };
 root.userData.animate(0,0,0,false,0);
 return root
}