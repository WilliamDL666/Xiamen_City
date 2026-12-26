// 商品几何库。展示面板与离线图标共用，固定随机种子确保同一商品前后一致。
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {kitchen} from './retail_food.js?v=1012';
import {serveDish} from './dining_dishes.js?v=1012';
const pi=Math.PI, tau=pi*2, cos=Math.cos, sin=Math.sin;

let g,seed,yaw,tilt;
const colors=['#cf4635','#cc7346','#138378','#764469','#a25138','#ea9a28','#407d52','#225ba6','#d96770','#87a137'];
const navy='#173654',cream='#fff1d5',gold='#edab46',coal='#252736',blue='#20ace4',teal='#05826f',white='#f0f6fa',silver='#aeb9ca',red='#d3432b',green='#489332',bread='#e09a43',rubber='#242333';
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
const pick=arr=>arr[Math.floor(rand()*arr.length)];
const mix=(a,b,v)=>new T.Color(a).lerp(new T.Color(b),v);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function mesh(geo,color,x,y,z){
 const mat=color?.isMaterial?color:new T.MeshPhongMaterial({color,shininess:32,specular:0x242227});
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
function box(x,y,z,w,h,d,c,r=.035){return mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w/2,h/2,d/2,r)),c,x,y,z)}
function ball(x,y,z,w,h,d,c){const m=mesh(new T.SphereGeometry(1,24,18),c,x,y,z);m.scale.set(w,h,d);return m}
function cyl(x,y,z,r,h,c,rb=r){return mesh(new T.CylinderGeometry(r,rb,h,40),c,x,y,z)}
function wheel(x,y,z,r,d,c){const m=cyl(x,y,z,r,d,c);m.rotation.x=pi/2;return m}
function ring(x,y,z,r,d,c){return mesh(new T.TorusGeometry(r,d,14,52),c,x,y,z)}
function halo(x,y,z,r,d,c){const m=ring(x,y,z,r,d,c);m.rotation.x=pi/2;return m}
function line(pts,r,c){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>V(...v))),Math.min(192,Math.max(28,pts.length)),r,10,false),c,0,0,0)}
function spoke(x,y,z,w,h,d,c,a){const m=box(x,y,z,w,h,d,c);m.rotation.z=a;return m}
function front(x,y,z,w,h,paint){
 const cv=document.createElement('canvas');cv.width=512;cv.height=Math.round(512*h/w);
 const k=cv.getContext('2d');k.scale(5.12,5.12);paint(k,100,100*h/w);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({transparent:true,map:tex}),x,y,z);m.castShadow=false;return m;
}
function leaves(x,y,z,s=1){
 for(const u of [-1,1]){ball(x+u*.18*s,y+.09*s,z,.27*s,.077*s,.145*s,u<0?'#5da52d':'#367b28').rotation.z=u*.42}
}
function dish(r=1){
 cyl(0,-.19,0,r,.21,cream,r*.78);halo(0,-.085,0,r-.026,.046,'#fefcef');halo(0,-.117,0,r-.02,.014,teal);
}
function packageArt(o){
 const {id,n,dept,unit}=o;
 const palette={spice:[red,'#732d29',bread],frozen:[navy,blue,'#368296'],meal:[red,'#9a4330','#de772f',teal],dairy:[blue,'#415a99',teal],snack:[red,'#ce8544',teal,'#65365b'],daily:[teal,blue,'#ae6181'],clean:[teal,'#2b72bb','#527b79'],staple:[green,teal,'#bd6733','#8b4453','#ba7c30']};
 const c=({ketchup:red,cola:'#cc0a1f',green_tea:green,choco_milk:'#824226',berries:'#df587d',orangejuice:'#e88409',peachjuice:'#cf456a',soda:'#dc7015',redbean:'#a13f34',greenbean:'#5d9638',black_rice:'#5a3748',olive_oil:'#5e8427',corn_oil:'#dfa528',sesame_oil:'#ae6729',sunscreen:'#ce7823',honey:'#cf7720',chocolate:'#5c301d',hotpot_red:red,hotpot_tomato:'#dd4935',hotpot_green:'#60894e'})[id]||pick(palette[dept]||colors);
 const b=mix(c,cream,.77),dark=mix(c,coal,.43);
 function draw(k,w,h){
  const dot=(x,y,r,col)=>{k.fillStyle=col;k.beginPath();k.arc(x,y,r,0,tau);k.fill()};
  const label=(y,v,size,col)=>{k.fillStyle=col;k.textAlign='center';k.textBaseline='middle';k.font='900 '+size+'px "Microsoft YaHei"';k.fillText(v,50,y,92)};
  k.fillStyle=c;k.beginPath();k.roundRect(.5,.5,99,h-1,7);k.fill();
  k.clip();
  k.fillStyle=cream;k.beginPath();k.moveTo(0,h*.16);k.bezierCurveTo(28,h*.28,79,h*.06,100,h*.17);k.lineTo(100,h*.87);k.quadraticCurveTo(57,h*.74,0,h*.89);k.closePath();k.fill();
  if(h>76)label(h*.095,'鹭  岛  臻  选',8,cream);
  const sz=Math.min(21,86/n.length,h*.23);
  label(h*.35,n,sz,'#252e3b');
  k.save();k.translate(50,h*.65);k.scale(Math.min(1.12,h*.011),Math.min(1.12,h*.011));
  if(['frozen','meal','deli'].includes(dept)){
    k.fillStyle=navy;k.beginPath();k.ellipse(0,2,28,16,0,0,tau);k.fill();
    k.fillStyle='#edb054';k.beginPath();k.ellipse(0,-1,25,13,0,0,tau);k.fill();
    for(let i=0;i<17;i++)dot(36*rand()-18,15*rand()-10,1+rand()*3,pick([red,green,cream,'#973b21']));
  }else if(dept==='pet'){
    dot(0,4,11,c);for(let i=0;i<4;i++)dot(-16+i*10,-13+Math.abs(i-1.5)*5,4.2,c);
  }else if(['clean','daily','dairy'].includes(dept)){
    for(let i=0;i<5;i++)dot((i-2)*11,cos(i*4)*6,4+rand()*4,c);
    dot(0,1,9.5,c);dot(-2,-2,3,cream);
  }else if(dept==='drink'){
    for(let j=0;j<5;j++)dot(j*9-19,sin(j*4)*7,j===2?9:j%2?5:3,c);
    k.fillStyle=cream;k.beginPath();k.ellipse(-2,-9,2,4,.59,0,tau);k.fill();
  }else if(dept==='staple'||dept==='snack'||dept==='spice'){
    for(const f of [-1,1])for(let i=0;i<5;i++){
      k.fillStyle=c;k.beginPath();k.ellipse(f*(8+i*2),-11+i*6,4,7,f*.62,0,tau);k.fill()
    }
    dot(0,-4,4,c);
  }else{
    dot(0,0,15,c);k.fillStyle='#367841';k.beginPath();k.ellipse(9,-11,10,4,-.45,0,tau);k.fill();
    k.fillStyle='#fcf1d0';k.beginPath();k.ellipse(-6,-4,3,6,.5,0,tau);k.fill();
  }
  k.restore();
  if(h>76)label(h*.92,'鹭 岛 好 物   /   '+unit,6,cream);
 }
 function back(k,w,h){
   k.fillStyle='#fff8e6';k.beginPath();k.roundRect(0,0,100,h,3.9);k.fill();
   k.fillStyle=c;k.fillRect(4,4,92,h*.23);
   k.fillStyle='#fff';k.textAlign='center';k.textBaseline='middle';k.font='800 10px "Microsoft YaHei"';
   k.fillText(n,50,4+h*.114,86);k.fillStyle=navy;
   k.font='bold 7px "Microsoft YaHei"';
   k.fillText('鹭岛臻选   ·   '+unit,50,h*.37,86);
   k.font='6px "Microsoft YaHei"';
   const words=(o.d||'').match(/.{1,13}/g)||[];
   for(let i=0;i<Math.min(2,words.length);i++)k.fillText(words[i],50,h*(.5+i*.105),89);
   let v=Array.from(id).reduce((acc,ch)=>(Math.imul(acc,33)+ch.codePointAt(0))>>>0,73);
   for(let j=0,x=11;j<48&&x<89;j++){
     const w=(v>>>(j%31))%5*.46+.44;k.fillRect(x,h*.72,w,h*.158);x+=w+.9;
   }
   k.font='6px monospace';k.fillText('XM   '+String(v).padStart(11,'0'),50,h*.939,81);
 }
 const liquid=/瓶|升|支/.test(unit),can=/罐|杯|桶/.test(unit)||/peanut|honey|greek/.test(id);
 if(liquid||can){
   const pump=/bodywash|shampoo|conditioner|cleanser|handsoap|dishsoap/.test(id);
   const spray=/spray|glass_cleaner|stain_remover/.test(id);
   const low=/罐|杯|桶/.test(unit)&&!['cola','soda','coco_milk','peppermill','cumin'].includes(id);
   const h=low?.98:1.56,r=low?.69:liquid?.47:.43;
   const body=liquid&&['spice','staple'].includes(dept)?(/oil/.test(id)?gold:'#702711'):b;
   cyl(0,0,0,r,h,body);
   halo(0,-h/2+.024,0,r-.02,.034,c);
   if(liquid){
    ball(0,h/2,0,r,.23,r,body);
    cyl(0,h/2+.27,0,.19,.34,body,.24);
    cyl(0,h/2+.46,0,.228,.19,c);
    halo(0,h/2+.39,0,.22,.022,cream);
    if(pump||spray){
      cyl(0,h/2+.61,0,.07,.21,navy);
      box(.12,h/2+.76,0,.68,.15,.29,c,.07);
      if(spray)spoke(.27,h/2+.53,0,.088,.46,.14,navy,.44);
    }
    if(id==='detergent'||id==='fabric_softener')ring(.35,.16,0,.38,.074,b);
   }else{
     cyl(0,h/2+.03,0,r*1.025,.11,c);
     halo(0,h/2+.08,0,r-.04,.03,cream);
     if(!low)halo(0,h/2+.097,.08,.09,.023,silver);
   }
   for(const face of [1,-1]){
     const m=front(0,0,face*(r+.007),r*1.79,h*.82,face>0?draw:back);
     const old=m.geometry;m.geometry=new T.PlaneGeometry(r*2,h*.82,40,1);old.dispose();
     const p=m.geometry.attributes.position;
     for(let i=0;i<p.count;i++){const a=p.getX(i)/r;p.setXYZ(i,r*sin(a),p.getY(i),r*(cos(a)-1))}
     if(face<0)m.rotation.y=pi;
   }
   yaw=.19;tilt=low?.31:.2;
 }else{
  const soft=/包|袋|克|千克/.test(unit)&&!['chocolate','cheese','soap'].includes(id);
  const wide=['deli','frozen','meal'].includes(dept)||['wipes','chocolate','butter_block','cheese','sponge','soap'].includes(id);
  const w=wide?1.92:soft?1.48:1.18,h=wide?1.35:1.81,d=soft?.52:wide?.46:.8;
  box(0,0,0,w,h,d,c,soft?.19:.046);
  if(soft){
    for(const f of [-1,1]){
      box(0,f*h/2,0,w*1.015,.19,.18,c,.046);
      for(let j=-13;j<=13;j++)box(j*w/28,f*h/2,.09,.018,.18,.014,dark);
    }
  }else{
    box(0,-h*.35,0,w+.012,.048,d+.012,cream);
    for(let i=0;i<5;i++)box(w*.5,.11+i*.049,-.03,.012,.016,d*.55,cream);
    if(dept==='dairy')cyl(.19,h*.5+.038,0,.147,.11,cream);
  }
  front(0,0,d/2+.008,w*.91,h*.88,draw);
  front(0,0,-d/2-.008,w*.78,h*.72,back).rotation.y=pi;
  tilt=.22;yaw=.34;
 }
}

function produce({id}){
 const p={chilli:'#bc161a',pepper:'#387f21',cucumber:'#377a24',corn:'#f8bd16',carrot:'#f37b0b',onion:'#9f3873',eggplant:'#552166',daikon:'#f3ede3',broccoli:'#316b0c',pumpkin:'#3e751d',apple:'#be1725',pear:'#dbc24d',orange:'#ee770a',banana:'#fad134',mango:'#fba729',strawberry:'#d71328',durian:'#b2a32d',cherry:'#a90623',grape:'#4a1a63',melon:'#20823b',peach:'#f08278',kiwi:'#82b224',blueberry:'#343c8f',lemon:'#fdd80f',lychee:'#ce3744',green_grape:'#96c433',avocado:'#306b25',tangerine:'#f0830a',pomelo:'#ffb817'};
 const c=p[id],leaf='#46792b';tilt=.28;
 if(['grape','green_grape','blueberry','lychee','cherry'].includes(id)){
    const r=id==='cherry'?.43:id==='lychee'?.39:.24;
    const ns=id==='cherry'?[3]:id==='lychee'?[4,2]:id==='blueberry'?[9,6,3]:[2,4,6,7,4];
    let i=0;
    for(const n of ns){
      const R=r*(n-1)*.32;
      for(let j=0;j<n;j++){
        const t=j*tau/n+i*.38,x=R*cos(t),z=R*sin(t),y=i*r*1.45+rand()*.08;
        ball(x,y,z,r,r*(id.includes('grape')?1.16:.95),r,mix(c,white,rand()*.047));
        if(id==='blueberry'){halo(x,y+r*.92,z,.055,.019,navy);cyl(x,y+r*.92,z,.037,.018,navy)}
        if(id==='cherry')line([[x,y+.3,z],[x*.7,1,z*.56],[.2,1.52,0]],.023,leaf);
        if(id==='lychee')for(let k=0;k<58;k++){const a=rand()*tau,b=Math.acos(2*rand()-1);ball(x+r*cos(a)*sin(b),y+r*.94*cos(b),z+r*sin(a)*sin(b),.047,.039,.044,'#db4953')}
      }
      i++;
    }
    if(id!=='blueberry'){const y=id==='cherry'?1.46:i*r*1.36;leaves(.24,y,.1,1.55);line([[0,y-.19,0],[.2,y,.09],[.27,y+.22,.15]],.04,leaf)}
    return
 }
 if(id==='banana'){
   for(let j=0;j<4;j++){
    let a=.29*j;
    line([[-.72,1,.16],[-.42,.46,.11-a*.32],[.43,.08+a*.22,.47-a],[.98,.42+a,.49-a]],.18,c);
    ball(.98,.42+a,.49-a,.1,.2,.085,bread)
   }
   cyl(-.72,1.11,.16,.13,.34,leaf,.17);return
 }
 if(id==='broccoli'){
   cyl(0,-.32,0,.24,.86,'#83af38',.15);
   for(let j=0;j<13;j++){
    let a=j*2.4,r=.66*Math.sqrt(j/13),x=r*cos(a),z=r*sin(a),y=.52-r*.62;
    line([[0,-.54,0],[x*.6,-.18,z*.6],[x,y,z]],.083,'#83af38');
    for(let k=0;k<14;k++)ball(x+rand()*.34-.17,y+rand()*.26,z+rand()*.34-.17,.15,.16,.14,pick(['#4a9022','#416d1a','#305311']));
   }
   return
 }
 if(id==='corn'){
   for(let h=0;h<14;h++)for(let j=0;j<13;j++){
     const a=tau*j/13,r=.26+.02*sin(h/13*pi);
     ball(cos(a)*r,h*.139,sin(a)*r,.08,.081,.08,mix(c,cream,rand()*.22));
   }
   for(let j of [-1,1])ball(j*.29,.34,.04,.165,.69,.29,'#80ba31').rotation.z=-j*.39;
   g.children.forEach(m=>{m.position.applyAxisAngle(V(0,0,1),-.64);m.rotation.z-=.64});return
 }
 if(id==='melon'){
   for(let j=0;j<2;j++){
    const r=j?.91:1,geo=new T.SphereGeometry(r,40,18,0,tau,pi/2,pi/2);
    mesh(geo,j?'#faebbc':c,0,j?.033:0,0).scale.z=.54
   }
   const m=cyl(0,.046,0,.94,.042,'#f6ecc1');m.scale.z=.54;cyl(0,.07,0,.87,.026,'#ef3945').scale.z=.54;
   for(let j=0;j<24;j++){let a=tau*rand(),r=.32+.39*rand();ball(r*cos(a),.085,r*sin(a)*.54,.029,.012,.04,coal)}
   tilt=.86;yaw=.15;return
 }
 if(['chilli','cucumber','eggplant','carrot','daikon'].includes(id)){
  const count=id==='chilli'?3:2;
  for(let i=0;i<count;i++){
   const x=.25*i-.14,z=i*.41;
   const sizes={chilli:[.15,.022],carrot:[.28,.047],daikon:[.29,.104],cucumber:[.19,.17],eggplant:[.17,.28]}[id];
   const m=cyl(x,.02,z,sizes[0],1.34,c,sizes[1]);m.rotation.z=.62;
   for(const f of [-1,1]){const r=sizes[f<0?1:0];ball(x-.389*f,.02+.545*f,z,r,r,r,c)}
   for(const f of [-1,1])ball(x-.43+f*.074,.74,z,.087,.22,.1,leaf).rotation.z=.5+f*.41;
   if(id==='carrot'||id==='daikon')for(let j=0;j<5;j++){const u=j*.17-.3;line([[x-.57*u-.05,.02+.81*u+.04,z+.17+u*.16],[x-.57*u+.088,.02+.81*u-.03,z+.17+u*.16]],.01,bread)}
  }
  return
 }
 if(id==='avocado'||id==='kiwi'){
  const av=id==='avocado';
  ball(-.42,-.16,-.18,.56,av?.8:.69,.59,av?c:'#966630').rotation.z=.51;
  for(let i=0;i<3;i++)ball(.25,.02,.17+.14*i,.51-.038*i,av?.74-i*.04:.58-i*.03,i?.105:.23,[av?c:'#9a6437',av?'#b9d450':c,av?'#e8ed87':'#e2e9a1'][i]).rotation.z=-.39;
  if(av)ball(.18,-.17,.55,.27,.27,.19,'#95542e');
  else for(let j=0;j<19;j++){const a=tau*j/19;ball(.25+cos(a)*.28,.02+sin(a)*.31,.55,.018,.04,.017,coal).rotation.z=a-pi/2}
  return
 }
 if(id==='strawberry'){
   for(let j=0;j<3;j++){
     const x=j===1?-.35:.31,y=j===2?.51:-.01,z=j===2?-.14:.3;
     ball(x,y,z,.4,.456,.4,c);
     for(let k=0;k<44;k++){const a=k*2.399,b=Math.acos(k/22-1);ball(x+.4*cos(a)*sin(b),y+.455*cos(b),z+.4*sin(a)*sin(b),.019,.027,.017,gold)}
     leaves(x,y+.42,z);leaves(x,y+.38,z+.08,.63);
   }
   return
 }
 const count=['tangerine','lemon','mango','orange','onion','pear','peach','apple','pepper'].includes(id)?2:1;
 for(let i=0;i<count;i++){
   const x=i?-.39:0,y=i?.19:0,z=i?-.78:.17;
   const r=id==='pepper'?.245:id==='pumpkin'?.35:id==='peach'?.33:.56,h=['mango','durian','pepper'].includes(id)?.67:id==='tangerine'?.46:.532;
   const n=id==='pumpkin'?10:id==='pepper'?4:id==='peach'?2:1;
   for(let j=0;j<n;j++){
    const a=tau*j/n,R=n===10?.41:n===4?.21:n===2?.16:0;
    ball(x+cos(a)*R,y,z+sin(a)*R,r,h,n===2?.54:r,c).rotation.z=id==='mango'?.62:id==='lemon'?1:0;
   }
   if(id==='durian')for(let j=0;j<162;j++){
    const a=j*2.4,b=Math.acos(j/81-1),v=V(cos(a)*sin(b),cos(b),sin(a)*sin(b));
    const spike=cyl(x+v.x*r,y+v.y*h,z+v.z*r,.012,.25,mix(c,'#63500c',rand()*.37),.12);
    spike.quaternion.setFromUnitVectors(V(0,1),v)
   }
   if(id==='pear'||id==='onion')ball(x,y+.32,z,.36,.43,.36,c);
   const Y=y+(id==='pear'||id==='onion'?.75:h);
   line([[x,Y-.06,z],[x+.01,Y+.098,z],[x+.1,Y+.21,z]],.041,id==='pepper'?leaf:'#704326');
   if(id!=='onion'&&id!=='durian')leaves(x+.08,Y+.072,z,.92)
 }
}

function food(o){
 const {id,dept}=o;tilt=.55;
 if(id==='mango_ice'){
  cyl(0,-.32,0,.9,.72,'#b4e4df',.52);halo(0,.04,0,.9,.05,cream);
  ball(0,.06,0,.86,.53,.86,'#ffdc75');
  for(let j=0;j<45;j++){let a=j*2.4,r=.77*Math.sqrt(j/45);box(cos(a)*r,.56-r*r*.73,sin(a)*r,.24,.23,.24,pick(['#ed8c05','#f9ac0c','#ffd84a'])).rotation.y=a}
  ball(0,.61,0,.29,.28,.29,cream);leaves(0,.88,0,.67);return
 }
 if(id==='crab'||id==='lobster'){
   const c=id==='crab'?'#b34a25':'#a6221b';
   ball(0,0,0,.58,.28,.41,c);tilt=.88;
   for(const f of [-1,1]){
    for(let j=0;j<4;j++)line([[f*.3,0,j*.14-.25],[f*(.92-j*.075),.09,j*.24-.42],[f*(1.18-j*.069),-.23,j*.25-.55]],.054,c);
    ball(f*.68,.11,.49,.23,.17,.31,c).rotation.y=-f*.37;
    for(const d of [-1,1])ball(f*.59+d*.08,.11,.75,.058,.078,.2,'#c34320').rotation.y=-f*.28-d*.12;
    ball(f*.187,.17,.36,.05,.048,.061,coal);
    if(id==='lobster')line([[f*.246,.17,.36],[f*.38,.24,.91],[f*.7,.36,1.41]],.019,red);
   }
   if(id==='lobster')for(let j=0;j<6;j++)ball(0,0,-.39-j*.136,.39-j*.03,.26-j*.02,.15,c);
   return
 }
 if(id==='scallop'||id==='abalone'){
  for(let j=0;j<3;j++){
   const x=cos(j*tau/3)*.48,z=sin(j*tau/3)*.48;
   ball(x,0,z,.49,.16,.56,'#775446');
   for(let k=0;k<16;k++){const a=k*pi/15;ball(x+cos(a)*.31,.055,z+sin(a)*.32,.086,.09,.232,id==='scallop'?cream:'#465950').rotation.y=pi/2-a}
   ball(x,.075,z,.436,.144,.501,cream);ball(x,.14,z,.28,.16,.33,id==='scallop'?'#e4ae77':'#b56830');
  }return
 }
 if(dept==='bakery'||id==='bag_pizza'||id==='corn_done'||dept==='deli'){
  if(id==='corn_done'){produce({id:'corn'});return}
  dish();
  if(id==='bag_pizza'){
    cyl(0,.01,0,.88,.18,'#d56d2b');halo(0,.08,0,.81,.105,bread);cyl(0,.11,0,.731,.03,'#f4ca74');
    for(let j=0;j<32;j++){const a=j*2.4,r=.67*Math.sqrt(j/32);ball(cos(a)*r,.134,sin(a)*r,.104,.038,.09,pick(['#c83522',cream,green]))}
    return
  }
  if(id==='bagel'||id==='donut'){
    for(let i=0;i<2;i++){
    const x=i?-.36:.31,z=i?-.32:.19,y=i?.27:.14;
    halo(x,y,z,.31,.189,bread);halo(x,y+.068,z,.31,.153,id==='donut'?'#6f3429':'#ca742c');
    for(let j=0;j<35;j++){const a=tau*rand(),r=.28+rand()*.09;ball(x+cos(a)*r,y+.221,z+sin(a)*r,.015,.014,.029,id==='bagel'?cream:pick([red,blue,cream,gold]))}
    }return
  }
  if(id==='toast'||id==='baguette'){
    for(let i=0;i<3;i++){
     if(id==='toast'){
      const y=i*.17+.027;box(0,y,0,1.14,.18,1.04,bread,.09);box(0,y+.092,0,.99,.03,.9,cream);
      for(let j=0;j<38;j++)ball(rand()*.93-.464,y+.105,rand()*.83-.414,.018,.007,.012,'#efc791');
     }else{
      const z=(i-1)*.48,y=i===1?.34:.14;
      ball(0,y,z,1.12,.23,.235,bread);
      for(let j=-2;j<=2;j++)ball(j*.32,y+.217-j*j*.011,z,.061,.015,.155,'#fbd486').rotation.y=.66;
     }
    }return
  }
  if(id==='pretzel'){
    line([[-.38,.08,.45],[.48,.13,-.32],[.72,.08,.06],[0,.09,.58],[-.71,.09,.08],[-.48,.09,-.34],[.38,.21,.45]],.121,'#b9551b');return
  }
  if(id==='salad'){
    for(let j=0;j<52;j++){const a=rand()*tau,r=.72*rand();box(cos(a)*r,rand()*.23+.12,sin(a)*r,.29,.16,.22,pick([green,'#8ece39',red,cream,'#d29869']),.05).rotation.set(rand(),a,rand())}
    return
  }
  if(['roast_chicken','roast_duck'].includes(id)){
    const c=id==='roast_duck'?'#9f3e19':'#c36b1e';
    ball(0,.29,-.16,.53,.443,.68,c);for(let f of [-1,1]){ball(f*.386,.21,.28,.23,.244,.41,c).rotation.y=f*.23;ball(f*.52,.188,.64,.087,.079,.18,'#f8d591').rotation.y=f*.41}
    leaves(-.14,.094,.63);return
  }
  if(dept==='bakery'){
    const r=id==='mochi'?.255:.32;
    for(let j=0;j<5;j++){
      const x=j===4?0:.42*cos(j*pi/2),z=j===4?0:.42*sin(j*pi/2),y=j===4?.48:.11;
      ball(x,y,z,r,.25,r,id==='mochi'?'#f0c488':bread);
      if(id==='puff')halo(x,y,z,r-.021,.044,cream);
      if(id==='pineapple')for(let k=0;k<15;k++){const a=k*2.4,t=.23*Math.sqrt(k/15);ball(x+t*cos(a),y+.218-t*t,z+t*sin(a),.09,.066,.08,gold)}
      if(id==='mochi'||id==='scone')for(let k=0;k<16;k++){const a=k*2.4,t=.221*Math.sqrt(k/16);ball(x+t*cos(a),y+.246-t*t*1.9,z+t*sin(a),.018,.016,.02,'#50251b')}
    }return
  }
 }else{
  box(0,-.17,0,2,.19,1.42,'#f1ece2',.11);box(0,-.055,0,1.89,.059,1.31,'#d3ded4',.04)
 }
 const m={steak:'#c62c28',pork_ribs:'#d76954',chicken:'#f1a88e',pork_loin:'#e57469',duck_leg:'#c06650',pork_mince:'#d94a41',chop:'#e7796b',chicken_leg:'#f2b99e',pork_neck:'#ac4944',sausage:'#a23520',salmon:'#ff8042',bacon:'#932b18',chashao:'#af421a',spareribs:'#a93d0f',duck_neck:'#7e2919',slicedbeef:'#89472b'}[id];
 if(id==='sausage'||id.endsWith('_leg')){
   const legs=id!=='sausage';
   for(let j=0;j<3;j++){
     const z=(j-1)*.39;
     if(legs){ball(-.27,.138,z,.59,.23,.22,m);ball(.33,.126,z,.465,.12,.11,m);ball(.79,.135,z,.116,.115,.123,cream)}
     else line([[-.76,.09,z],[-.1,.15,z-.04],[.76,.09,z+.05]],.139,m);
   }
 }else if(id==='pork_mince'){
   for(let j=0;j<48;j++){
    const z=j%12*.082-.44,y=Math.floor(j/12)*.066;
    line([[-.78,y,z],[-.2,y+rand()*.051,z+.03],[.39,y+rand()*.04,z],[.76,y,z+.09]],.049,mix(m,cream,rand()*.32))
   }
 }else{
   const n=dept==='deli'?7:/ribs|chop/.test(id)?5:id==='steak'?2:3;
   for(let j=0;j<n;j++){
    const dz=1.11/n,z=(j-(n-1)/2)*dz,y=.074+j*.03;
    const w=dept==='deli'?1.17:1.53;
    box(.02,y,z,w,.177,dz*1.35,m,.094).rotation.y=.105;
    for(let k=-3;k<4;k++){
      let x=.185*k+.032*rand();
      if(dept==='deli')ball(x,y+.104,z,.018,.009,.042,cream);
      else line([[x,y+.093,z-dz*.41],[x+.063,y+.101,z],[x+.06,y+.09,z+dz*.39]],id==='salmon'?.016:.022,cream)
    }
   }
 }
 leaves(-.51,.31,.49,.76)
}

function goods(o){
 const {id}=o;
 if(id==='mop'||id==='broom'||id==='razor'){
   const razor=id==='razor';
   const m=cyl(0,.08,0,.038,1.96,silver);cyl(0,-.582,0,razor?.126:.068,.59,teal);
   cyl(0,.898,0,.074,.291,navy);
   if(razor){
    box(0,-.892,0,.876,.365,.166,navy);
    for(let j=-2;j<=2;j++)box(0,-.888+j*.057,.095,.732,.025,.048,silver);
   }else if(id==='mop'){
    box(0,-.911,0,1.21,.155,.481,teal);box(0,-.976,0,1.29,.129,.528,white);
   }else{
     box(0,-.902,0,.787,.131,.245,teal);
     for(let j=0;j<19;j++)spoke((j-9)*.043,-1.083,0,.047,.303,.187,j%2?navy:teal,(j-9)*.017);
   }
   return
 }
 if(['toiletpaper','kitchen_towel'].includes(id)){
  for(let j of [-1,1]){
   const h=id==='toiletpaper'?.84:1.65;
   cyl(j*.458,0,0,.438,h,white);cyl(j*.458,h/2+.002,0,.155,.012,'#a98357');
   for(let k=2;k<6;k++)halo(j*.458,h/2+.004,0,k*.079,.006,'#dce0d9');
   box(j*.458,-.029,.442,.524,h*.33,.056,teal);
   for(let f of [-1,1])wheel(j*.458+.123*f,-.019,.471,.069,.012,cream)
  }return
 }
 if(['pillow','quilt','linen_set','towel','bath_towel','mattress','dishcloth'].includes(id)){
   const kind=id==='pillow'||id==='mattress',n=kind?1:id==='quilt'?2:id==='linen_set'?4:3;
   const pal={pillow:[cream],quilt:['#d88b74',cream],linen_set:[teal,'#f8d59a'],towel:['#ef9777','#eec2ba'],bath_towel:['#78b8bf',cream],mattress:[white],dishcloth:['#dfae5e',cream]}[id];
   for(let j=0;j<n;j++){
     const y=j*.227,depth=id==='mattress'?1.25:.951,c=pal[j%pal.length],h=kind?.39:.254;
     box(0,y,0,1.73,h,depth,c,h*.45);
     for(let f of [-1,1]){
       box(f*.652,y,0,.04,h+.012,depth+.012,id==='mattress'?navy:mix(c,coal,.41));
       box(f*.567,y,0,.012,h+.012,depth+.012,id==='mattress'?teal:mix(c,coal,.41));
     }
     if(kind)for(let k=-2;k<=2;k++)for(let d of [-1,1])ball(k*.214,h*.5,d*.176,.026,.01,.026,silver)
   }
   return
 }
 if(id==='bouquet'){
   cyl(0,-.361,0,.553,.896,'#fcc890',.116);halo(0,-.55,0,.245,.037,red);
   for(let j=0;j<14;j++){
     let a=j*2.4,r=.522*Math.sqrt(j/14),x=r*cos(a),z=r*sin(a),y=.574-r*.512;
     cyl(x,y-.226,z,.017,.55,green);
     for(let k=0;k<6;k++){let aa=k*tau/6;ball(x+.078*cos(aa),y,z+.078*sin(aa),.094,.11,.096,[red,'#ef88a7',cream][j%3])}
     ball(x,y+.068,z,.089,.064,.086,gold);
   }
   leaves(0,.051,.54,1.23);return
 }
 if(id==='slippers'){
  for(let f of [-1,1]){
   box(f*.41,0,0,.69,.21,1.45,'#f4bb83',.1);box(f*.41,.087,0,.64,.12,1.37,cream,.059);
   box(f*.41,.219,-.414,.699,.238,.566,teal,.106);
   for(let j=0;j<3;j++)box(f*.41,.314,-.301-j*.12,.656,.06,.042,cream)
  }
  tilt=.71;return
 }
 if(id==='chopsticks'){
  for(let j=0;j<10;j++){
   const x=(j-4.5)*.077;
   cyl(x,0,0,.035,2,'#b85e27',.022);
   cyl(x,.676,0,.036,.655,navy);
   for(let y of [.417,.467,.9])cyl(x,y,0,.037,.029,gold);
  }
  box(0,-.016,0,.84,.395,.097,'#da9c5b');wheel(0,-.02,.054,.123,.032,red);return
 }
 if(id==='pan'){
   cyl(-.26,0,0,.77,.286,coal,.586);cyl(-.26,.146,0,.746,.014,rubber);
   halo(-.26,.162,0,.742,.024,silver);box(.58,.091,0,.501,.122,.149,silver);
   box(1.016,.108,0,.778,.145,.175,'#96522e');
   tilt=.72;return
 }
 if(id==='airfryer'||id==='ricecooker'||id==='mixer'){
   const mix=id==='mixer',air=id==='airfryer',c=air?navy:mix?'#e6b164':cream;
   const r=mix?.476:.684;
   cyl(0,-.115,0,r,.97,c);halo(0,-.56,0,r,.022,silver);
   cyl(0,.394,0,r*1.008,.102,coal);ball(0,.445,0,r,.146,r,c);
   box(0,.117,r,.673,.241,.135,coal,.069);
   for(const f of [-1,1])wheel(f*.229,.12,r+.074,.058,.033,silver);
   box(0,.127,r+.074,.191,.064,.013,blue);
   if(mix){
    cyl(0,.995,0,.441,1.027,'#ffd289',.317);ring(.424,1.03,0,.26,.054,silver);
    cyl(0,1.516,0,.47,.117,navy);
   }else if(air){
    halo(0,-.065,0,r,.015,silver);box(0,-.182,.794,.137,.486,.153,silver);
   }else{
    box(0,.624,0,.66,.111,.193,'#a5643e');for(const f of [-1,1])box(.696*f,.248,0,.156,.129,.298,coal);
   }
   return
 }
 if(id==='lunchbox'){
  box(0,0,0,1.77,.703,1.16,'#c8e5d9',.119);
  box(0,.366,0,1.83,.138,1.223,teal);box(0,.408,0,1.65,.109,1.023,'#74c6b6');
  for(const f of [-1,1])box(0,.217,.607*f,.533,.24,.072,teal);return
 }
 if(id==='oven'){
   box(0,0,0,2,1.246,1.184,cream,.085);
   box(-.15,0,.608,1.568,1.075,.078,rubber);box(-.15,-.077,.649,1.393,.741,.027,navy);
   for(let j=0;j<3;j++){
     wheel(.779,.353-j*.35,.636,.118,.123,silver);
     box(.779,.41-j*.35,.71,.015,.072,.021,coal);
     box(-.15,.078-j*.187,.675,1.335,.022,.024,'#658aae');
   }
   box(-.15,.401,.745,1.26,.088,.088,silver);return
 }
 if(id==='speaker'){
  box(0,0,0,1.846,1.018,.676,navy,.145);
  for(const f of [-1,1]){
    wheel(f*.442,0,.312,.385,.093,coal);ring(f*.442,0,.359,.348,.024,'#518998');wheel(f*.442,0,.382,.26,.05,navy);ball(f*.442,0,.401,.103,.103,.045,'#637487');
  }
  box(0,.406,.335,.221,.072,.027,gold);
  for(let i=-2;i<=2;i++)cyl(i*.096,.515,0,.033,.03,silver);return
 }
 if(id==='headphone'){
  line([[-.777,.02,0],[-.721,.612,0],[0,.948,0],[.721,.612,0],[.777,.02,0]],.113,coal);
  for(let f of [-1,1]){
    box(f*.754,-.06,0,.127,.592,.132,silver);
    ball(f*.719,-.414,0,.235,.408,.412,navy);ball(f*.53,-.414,0,.122,.441,.433,coal);
    const m=ring(f*.865,-.414,0,.288,.018,blue);m.rotation.y=pi/2;
  }yaw=.59;return
 }
 if(id==='mouse'){
  ball(0,0,0,.61,.428,.866,coal);for(let f of [-1,1])ball(f*.242,.143,-.262,.281,.248,.559,navy);
  ball(0,.381,-.398,.066,.096,.123,blue);ring(0,.354,.437,.084,.017,blue).rotation.x=1;tilt=.93;return
 }
 if(id==='monitor'){
  box(0,.196,0,2,1.236,.104,rubber);box(0,.19,.061,1.909,1.129,.021,navy);
  front(0,.19,.076,1.892,1.095,(k,w,h)=>{
    const grad=k.createLinearGradient(0,0,w,h);grad.addColorStop(0,navy);grad.addColorStop(.7,'#33b393');grad.addColorStop(1,blue);k.fillStyle=grad;k.fillRect(0,0,w,h);
    k.fillStyle='#ffd688';k.beginPath();k.arc(73,25,13,0,tau);k.fill();
    for(let i=0;i<3;i++){k.fillStyle=['#3180ad','#245692','#173b65'][i];k.beginPath();k.moveTo(0,h);k.bezierCurveTo(30,5+i*12,67,h-6,100,25+i*8);k.lineTo(100,h);k.fill()}
  });
  box(0,-.562,0,.203,.401,.13,coal);box(0,-.736,0,.827,.061,.439,coal);tilt=.19;return
 }
 if(id==='camera'||id==='projector'){
  const cam=id==='camera';
  box(0,0,0,1.675,cam?1.196:.851,cam?.569:1.342,cream,.122);
  const z=cam?.27:.664,x=cam?-.075:-.36;
  wheel(x,0,z,.368,.251,coal);wheel(x,0,z+.105,.312,.136,silver);wheel(x,0,z+.174,.247,.081,navy);ball(x,0,z+.223,.16,.16,.034,'#264296');ball(x+.061,.046,z+.267,.048,.048,.026,white);
  if(cam){
   wheel(.528,.075,.294,.127,.099,red);box(.461,.366,.309,.392,.18,.092,silver);cyl(.458,.63,0,.118,.107,red)
  }else for(let j=0;j<6;j++)box(.385,.231-j*.089,z,.55,.038,.044,navy);
  return
 }
 if(id==='gamepad'){
  box(0,.096,0,1.559,.717,.44,white,.2);
  for(const f of [-1,1]){ball(f*.711,-.108,0,.32,.599,.257,white).rotation.z=f*.349;wheel(f*.301,-.013,.243,.144,.127,coal)}
  box(-.611,.195,.26,.321,.094,.087,coal);box(-.611,.195,.26,.094,.321,.087,coal);
  for(let j=0;j<4;j++)wheel(.613+.14*cos(j*pi/2),.181+.14*sin(j*pi/2),.25,.052,.067,[red,blue,green,gold][j]);
  return
 }
 if(id==='charger'){
  box(0,0,0,1.071,1.24,1.081,white,.188);
  for(let f of [-1,1]){box(f*.209,.799,0,.134,.48,.097,silver);box(0,f*.142,.544,.399,.116,.022,coal);box(0,f*.142,.563,.292,.022,.028,'#fb7e23')}
  return
 }
 if(id==='fan'){
  ring(0,.317,0,.724,.073,teal);wheel(0,.32,0,.161,.241,white);
  for(let j=0;j<6;j++){
   let a=j*tau/6;
   ball(cos(a)*.374,.317+sin(a)*.374,0,.274,.142,.047,'#89c9cf').rotation.z=a+.41;
  }
  for(let j=0;j<19;j++){let a=j*tau/19;spoke(cos(a)*.414,.317+sin(a)*.414,.093,.615,.011,.016,teal,a)}
  cyl(0,-.459,-.116,.091,.879,teal);cyl(0,-.821,0,.452,.128,teal);return
 }
 packageArt(o)
}

function car({id,slot,color}){
 const dark='#181d2a',darkblue='#163560',orange='#ff6119',ice='#86eeff';
 yaw=.43;tilt=.3;
 const radial=(n,fn)=>{for(let j=0;j<n;j++){const a=j*tau/n;fn(cos(a),sin(a),a,j)}};
 if(slot==='wheel'){
  const silverWheel=id==='wheel_silver', c=silverWheel?silver:'#ad7538';
  const n=silverWheel?16:5;
  wheel(0,0,0,.91,.291,dark);ring(0,0,.214,.889,.061,c);
  radial(n,(x,y,a)=>spoke(x*.455,y*.455,.185,.847,silverWheel?.045:.15,.104,c,a));
  wheel(0,0,.222,.203,.119,c);wheel(0,0,.299,.087,.06,coal);
  radial(5,(x,y)=>wheel(.151*x,.151*y,.279,.037,.031,silver));
  return
 }
 if(slot==='spoiler'){
  box(0,.28,0,2,.072,.43,coal);
  for(let f of [-1,1]){box(.989*f,.296,0,.043,.237,.582,dark);box(f*.614,.081,0,.056,.456,.278,dark);box(f*.614,-.153,0,.162,.047,.383,rubber)}
  return
 }
 if(id==='sticker_egret'){
   box(0,0,0,1.54,1.311,.026,navy);ball(0,0,.041,.26,.086,.065,white);
   for(let f of [-1,1])for(let k=0;k<4;k++)ball(f*(.31-.035*k),.194-k*.071,.058,.394-k*.026,.079,.05,white).rotation.z=f*.413;
   line([[.179,.006,.042],[.313,.125,.057],[.16,.364,.041],[.241,.493,.04]],.033,white);
   ball(.259,.502,.053,.078,.053,.063,white);ball(.389,.499,.061,.087,.019,.023,gold);return
 }
 if(slot==='paint'){
  cyl(0,0,0,.71,1.5,silver);
  cyl(0,0,0,.719,1.31,color);cyl(0,.79,0,.731,.1,coal);cyl(0,.86,0,.62,.075,color);
  if(id==='paint_sunset')for(let i=0;i<32;i++)cyl(0,.636-i*.04,0,.721,.041,mix(color,'#43188a',i/31));
  for(const f of [-1,1]){halo(0,f*.747,0,.7,.04,silver);box(.73*f,.32,0,.08,.14,.1,navy)}
  line([[-.75,.32,0],[-.71,-.374,.44],[0,-.52,.81],[.71,-.374,.44],[.75,.32,0]],.026,silver);
  const paint=new T.MeshPhongMaterial({color,specular:'#ffffff',shininess:13});
  ball(.632,-.36,.54,.447,.447,.447,paint);
  front(0,.13,.728,.84,.51,(k,w,h)=>{k.fillStyle=cream;k.font='italic 900 33px Arial';k.textAlign='center';k.fillText('GT',50,32);k.fillRect(16,39,68,3)});
  return
 }
 if(slot==='tyre'){
  const patterned=id==='tyre_rain';
  ring(0,0,0,.742,.245,rubber);
  for(let i=0;i<5;i++)ring(0,0,(i-2)*.103,.929,.076,'#252635');
  for(let i of [-1,1]){ring(0,0,i*.253,.826,.033,'#424457');ring(0,0,.248*i,.667,.019,'#4e5061')}
  radial(patterned?53:27,(x,y,a,j)=>{
    for(let f of [-1,1]){
      const m=spoke(.99*x,.99*y,.128*f,.055,patterned?.073:.15,.215,'#2f303c',a);
      m.rotateX(f*(patterned?.4:.075));
    }
  });ring(0,0,.262,.738,.016,patterned?blue:orange);yaw=.71;tilt=.35;return
 }
 if(slot==='stop'||slot==='brake'){
   wheel(0,0,0,.923,.215,silver);ring(0,0,.103,.872,.022,white);
   wheel(0,0,.13,.41,.159,coal);wheel(0,0,.24,.255,.08,silver);
   wheel(0,0,.289,.125,.036,dark);
   radial(5,(x,y)=>wheel(x*.32,y*.32,.227,.053,.044,silver));
   for(const r of [.523,.639,.765])radial(23,(x,y,a)=>wheel(r*cos(a+r*.63),r*sin(a+r*.63),.108,.028,.01,navy));
   radial(13,(x,y,a)=>spoke(x*.651,y*.651,.114,.325,.019,.018,'#858696',a+.32));
   let c=slot==='brake'?orange:'#e4201a';
   box(.748,.075,.164,.418,1.028,.38,c,.128);box(.76,.068,.359,.23,.68,.055,dark,.04);
   for(let j=-2;j<=2;j++)spoke(.76,.068+.116*j,.389,.173,.052,.014,c,-.28);
   return
 }
 if(slot==='seat'){
   const a=.3;
   const back=(x,y,z,w,h,d,c,r)=>{const m=box(x,y,z,w,h,d,c,r);m.rotation.x=-a;return m};
   box(0,-.55,0,1.22,.32,1.19,dark,.144);
   box(0,-.375,.086,.69,.102,1.07,rubber,.071);
   for(let j=-2;j<=2;j++)box(j*.113,-.322,.069,.077,.028,.91,'#414554');
   back(0,.365,-.423,1.04,1.71,.298,rubber,.133);
   back(0,1.146,-.659,.808,.552,.291,dark,.095);
   back(0,1.167,-.513,.525,.322,.101,coal,.067);
   back(0,1.162,-.45,.187,.031,.019,orange,.02);
   for(let f of [-1,1]){
     box(f*.49,-.373,.144,.223,.342,.987,dark,.093);
     back(f*.464,.295,-.307,.251,1.22,.417,dark,.122);
     back(f*.249,.767,-.353,.243,.138,.067,orange,.041);
     back(f*.249,.767,-.315,.175,.091,.02,dark,.029);
     line([[f*.486,-.247,.604],[f*.546,-.18,-.089],[f*.536,.345,-.071],[f*.521,.897,-.285],[f*.286,1.094,-.449]],.019,orange);
   }
   for(let j=0;j<7;j++)back(0,-.067+j*.1,-.121-j*.032,.55,.055,.047,'#46495d',.021);
   return
 }
 if(slot==='helm'){
   ring(0,0,0,.858,.107,dark);
   wheel(0,0,.04,.308,.24,rubber);wheel(0,0,.181,.233,.074,'#444754');wheel(0,0,.226,.146,.022,coal);
   for(let f of [-1,1]){
     box(.509*f,.02,.02,.599,.19,.134,silver);
     box(.481*f,.071,.082,.26,.236,.104,dark,.084);
     for(let j=-1;j<=1;j++)box(.481*f+.061*j,.08,.14,.042,.059,.016,j?white:orange);
     ball(f*.817,.057,.016,.151,.298,.144,'#2f3039')
   }
   box(0,-.539,0,.18,.606,.113,silver);box(0,-.539,.062,.094,.35,.021,dark);box(0,.853,0,.094,.233,.243,orange);
   spoke(0,0,.249,.172,.052,.025,orange,.334);yaw=.24;tilt=.15;return
 }
 if(slot==='grip'){
  for(const f of [-1,1]){
    const x=f*.362;
    cyl(x,0,0,.088,1.69,silver);cyl(x,-.549,0,.136,.677,coal);
    ring(x,-.943,0,.116,.059,dark);
    for(let i=0;i<4;i++)cyl(x,-.247+i*.042,0,.166,.021,gold);
    for(let i of [-.078,.757])cyl(x,i,0,.248,.081,navy);
    line(Array.from({length:124},(_,j)=>[x+.196*cos(j*.364),-.04+j*.006,.195*sin(j*.364)]),.039,orange);
    cyl(x,.883,0,.148,.102,gold);
  }return
 }
 if(slot==='motor'){
   let sport=id==='power_sport',c=sport?orange:blue;
   box(0,0,0,1.48,1.23,.64,dark,.12);
   box(0,0,.318,1.335,1.08,.082,coal,.09);
   for(let j=-3;j<=3;j++)box(j*.149,.095,.367,.073,.717,.077,silver);
   box(0,0,.415,.647,.345,.072,dark);box(0,.139,.451,.64,.049,.019,c);
   front(0,-.028,.461,.51,.212,k=>{k.fillStyle=cream;k.font='italic 900 34px Arial';k.fillText(sport?'GT II':'GT I',9,33)});
   for(const f of [-1,1]){
    box(.613*f,.02,.387,.074,.968,.099,c);box(.801*f,-.098,-.077,.188,.89,.449,silver);
    for(let j=0;j<4;j++)wheel(.735*f,.374-j*.224,.358,.065,.064,dark);
   }
   for(let j=-4;j<=4;j++)box(j*.121,-.638,0,.066,.199,.187,gold);
   if(sport)line([[-.714,.331,.426],[-.66,.732,.215],[.624,.732,.21],[.715,.331,.426]],.066,'#ea4a25');
   return
 }
 if(slot==='lamp'){
   box(0,0,0,1.92,.619,.552,dark,.155);
   for(let i=-2;i<=2;i++){wheel(i*.318,.04,.273,.134,.055,blue);wheel(i*.318,.04,.311,.099,.044,ice);ball(i*.318,.049,.332,.076,.076,.033,white)}
   line([[-.89,.194,.209],[-.781,-.19,.272],[.67,-.19,.272],[.89,.133,.24]],.036,ice);return
 }
 if(slot==='glow'||slot==='cabin'){
  const interior=slot==='cabin';
  if(interior){
    box(0,.15,0,1.85,.59,.5,navy,.112);
    box(.157,.21,.29,.553,.354,.082,dark,.031);
    box(.154,.212,.342,.443,.256,.022,darkblue);
    ring(-.485,.282,.392,.248,.042,dark);wheel(-.485,.28,.395,.092,.05,silver);
    line([[-.913,.001,.235],[-.642,-.044,.28],[.093,-.066,.27],[.919,.034,.219]],.024,ice)
  }else for(let j=0;j<3;j++){
    box(0,j*.252,0,1.812,.148,.149,coal);box(0,j*.252,.078,1.647,.079,.023,ice);
    for(let i=-7;i<8;i++)box(i*.105,j*.252,.091,.04,.052,.023,blue);
  }
  line([[-.77,0,0],[-1,-.161,0],[-.29,-.481,0],[.431,-.369,0]],.033,dark);
  box(.523,-.341,0,.364,.215,.169,darkblue);box(.54,-.341,.085,.201,.036,.056,blue);return
 }
 if(slot==='sticker'){
  for(let j=0;j<2;j++){
    const y=j*.56;
    box(0,y,0,2,.427,.079,cream,.055);
    for(let f of [-1,1])line([[-.941,y+f*.088,.04],[-.552,y+f*.032,.062],[.316,y+f*.078,.062],[.929,y+f*.112,.052]],.045,f>0?navy:blue);
    wheel(.856,y+.036,.079,.151,.157,teal);
  }return
 }
 const carbon=slot==='carbon',c=carbon?dark:navy;
 box(0,.116,0,1.88,.292,.42,c,.06);
 box(0,.184,.22,1.59,.033,.011,carbon?silver:orange);
 for(let f of [-1,1]){
  box(f*.878,.21,.05,.11,.49,.537,coal);
  box(f*.622,-.079,0,.144,.42,.217,rubber);
  spoke(0,f*.489,.112,1.928,.109,.194,c,-.046);
  if(!carbon)line([[f*.398,.392,.1],[f*.682,.769,.13],[f*.972,.452,.1]],.071,silver);
 }
 for(let j=-5;j<=5;j++)spoke(j*.123,.068,.219,.017,.124,.023,carbon?'#596574':'#98a2a8',-.6);
}

// 这些商品缩略图沿用原有手绘稿，近看时使用可旋转的立体模型。
function stock(o){
 const {id,dept}=o;
 if(id==='toothbrush'){
  for(let f of [-1,1]){
   let x=f*.193;
   line([[x,-1,0],[x,.16,.065],[x,.63,0],[x,.83,0]],.074,f>0?teal:red);
   box(x,.727,0,.189,.466,.149,white);
   for(let i=0;i<7;i++)box(x,.554+i*.057,.172,.154,.047,.237,i%3===0?blue:cream)
  }return
 }
 if(id==='umbrella_fold'){
   cyl(0,0,0,.04,1.59,coal);
   line([[0,-.78,0],[-.038,-.99,0],[-.231,-.98,0],[-.277,-.852,0]],.05,navy);
   for(let i=0;i<10;i++){
     const a=i*tau/10;
     const m=mesh(new T.SphereGeometry(1,10,12,a,tau/10,.001,pi/2),i%2?navy:'#214574',0,.19,0);
     m.scale.set(1,.56,1);m.material.side=T.DoubleSide;
     line([[0,-.105,0],[-cos(a)*.48,.411,sin(a)*.48],[-cos(a),.192,sin(a)]],.014,silver)
   }return
 }
 if(id==='knife'||id==='spatula'||id==='ladle'){
   const k=id==='knife',wood=id==='spatula';
   cyl(0,-.455,0,.092,1.04,wood?bread:'#755135');cyl(0,-.06,0,.102,.084,silver);
   if(k){box(.23,.57,0,.593,1.09,.06,silver,.047);box(.51,.57,0,.044,1.044,.041,white)}
   else {cyl(0,.342,0,.047,.76,wood?bread:silver);if(wood)box(0,.911,0,.447,.581,.087,bread,.06);
     else ball(0,.823,0,.3,.294,.136,silver)}
   return
 }
 if(id==='chopboard'){
   box(0,0,0,1.98,.19,1.367,'#ca924a',.091);
   for(let i=-11;i<=11;i++)box(0,.095,i*.054,1.919,.002,.005,'#b78446');
   ring(.984,0,0,.176,.03,silver).rotation.x=pi/2;tilt=.78;return
 }
 if(id==='steamer'||id==='bowl'||id==='pot'||id==='cup'||id==='wok'||id==='kettle'||id==='plate'){
   const pot=id==='pot',tea=id==='kettle',bamboo=id==='steamer',small=id==='cup',wok=id==='wok',plate=id==='plate';
   const h=bamboo?.64:pot||tea?.95:small?1.08:wok?.404:plate?.15:.694;
   const r=small?.543:tea?.486:.868,base=bamboo||pot||small?r*.954:tea?.624:r*.613,c=bamboo?bread:pot?'#b0371c':wok||tea?coal:cream;
   const pts=[[0,0],[base,0],[r,h],[r-.04,h],[base*.96,.055],[0,.055]];
   mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),48),c,0,0,0);
   halo(0,h,0,r-.01,.026,bamboo?bread:pot||wok||tea?silver:teal);
   if(pot||tea){
     ball(0,h+.014,0,r,.126,r,c);cyl(0,h+.168,0,.128,.106,bread);
     for(let f of [-1,1])ring(f*r,h*.819,0,.146,.055,rubber);
     if(tea){ring(0,1,0,.47,.06,bread);line([[.423,.36,0],[.694,.484,0],[.848,.766,0]],.104,coal)}
   }
   if(bamboo){
    for(let i=0;i<5;i++)halo(0,i*.14,0,r-.031,.037,bread);
    for(let j=-5;j<=5;j++)box(0,h,j*.146,1.96*Math.sqrt(.74-j*j*.021),.063,.115,'#efbc79');
   }
   if(small)ring(r,h/2,0,.272,.066,c);
   if(wok)box(1.269,h-.033,0,.92,.127,.154,'#824529');
   tilt=.613;return
 }
 if(id==='lamp_desk'||id==='lamp_floor'||id==='candle'){
  if(id==='candle'){
    cyl(0,0,0,.54,1,'#d98246');cyl(0,.48,0,.498,.072,cream);cyl(0,.571,0,.029,.156,coal);ball(0,.734,0,.068,.158,.064,gold);return
  }
  const floor=id==='lamp_floor';
  cyl(0,-.891,0,.382,.103,teal);
  line([[0,-.844,0],[0,.266,0],[.221,.894,0],[.665,.779,0]],.036,gold);
  cyl(.649,.614,0,.253,.418,floor?cream:teal,.473);ball(.649,.447,0,.154,.17,.16,'#fced91');
  return
 }
 if(id==='plant_succulent'){
  cyl(0,-.361,0,.566,.594,'#d07a44',.41);halo(0,-.059,0,.531,.062,bread);
  for(let i=0;i<35;i++){
   let a=i*2.4,r=.442*Math.sqrt(i/35);
   const m=ball(r*cos(a),.346-.676*r,r*sin(a),.112,.316,.113,i%3?teal:'#90bc61');
   m.quaternion.setFromUnitVectors(V(0,1),V(r*cos(a),.21,r*sin(a)).normalize());
  }return
 }
 if(id==='mirror'){
  wheel(0,0,0,.76,.129,'#98c5d1');ring(0,0,.039,.761,.065,gold);
  for(let j=0;j<18;j++)ball(.756*cos(j*tau/18),.756*sin(j*tau/18),.12,.057,.057,.061,cream);
  spoke(-.1,.04,.069,.106,1.28,.005,'#c7e9f0',-.46);return
 }
 if(id==='pillow_deco'||id==='rug_round'||id==='basket'){
  if(id==='pillow_deco'){
    box(0,0,0,1.46,1.46,.465,'#df7146',.226);
    for(let i=0;i<5;i++)spoke(0,0,.239,.242+i*.167,.242+i*.167,.027-i*.005,i%2?cream:gold,pi/4)
  }else if(id==='basket'){
    for(let i=0;i<12;i++)halo(0,.067*i,0,.68+i*.011,.044,i%2?bread:'#c68944');
    cyl(0,0,0,.666,.07,bread);ring(0,.689,0,.744,.039,'#956b43');
  }else{
    cyl(0,0,0,.914,.066,bread);
    for(let j=1;j<=18;j++)halo(0,.041,0,j*.049,.028,[cream,red,gold,teal][Math.floor(j/4)%4]);
    tilt=.88
  }return
 }
 if(id==='earbuds'){
  box(0,-.389,0,1.408,.761,.618,white,.174);box(0,-.188,0,1.4,.028,.625,silver);wheel(0,-.331,.313,.031,.016,teal);
  for(let f of [-1,1]){cyl(f*.293,.463,0,.09,.608,white);ball(f*.298,.712,0,.243,.186,.192,white);wheel(f*.245,.716,.182,.077,.034,coal)}
  return
 }
 if(id==='powerbank'||id==='tablet'||id==='phonecase'||id==='watch'){
   const wrist=id==='watch',w=wrist?.782:id==='tablet'?1.32:.922,h=wrist?.835:1.78;
   const d=id==='powerbank'?.322:wrist?.21:.121;
   if(wrist){box(0,0,0,.496,2.11,.079,navy,.074);for(let i=0;i<4;i++)wheel(0,-.551-.11*i,.036,.023,.014,coal)}
   box(0,0,0,w,h,d,id==='phonecase'?teal:silver,.091);
   if(wrist||id==='tablet'){
     box(0,0,d/2,w-.083,h-.079,.034,navy,.016);
     front(0,0,d/2+.024,w*.824,h*.685,k=>{k.fillStyle='white';k.font='bold 27px Arial';k.textAlign='center';k.fillText('08:30',50,42)});
   }else if(id==='phonecase'){
     for(let j=-1;j<=1;j++)wheel(-.226+(j===0?.156:0),.643+j*.122,.066,.104,.023,coal);
     ring(0,0,.071,.282,.022,white)
   }else for(let j=0;j<4;j++)wheel(-.126+j*.086,.684,.172,.024,.018,blue);
   return
 }
 if(id==='keyboard'||id==='turntable'){
  const kb=id==='keyboard';box(0,0,0,2,.184,kb?.855:1.57,coal,.074);tilt=.84;
  if(kb){for(let j=-2;j<=2;j++)for(let i=-6;i<=6;i++)box(i*.146,.141,j*.153,.121,.082,.13,i===6?red:j===-2?teal:cream,.013)}
  else{
    cyl(-.186,.159,0,.675,.111,rubber);for(let j=4;j<11;j++)halo(-.186,.211,0,j*.057,.006,navy);
    cyl(-.186,.226,0,.206,.041,red);line([[.79,.226,-.485],[.738,.329,.265],[.332,.27,.356]],.039,silver);
  }return
 }
 if(['cat_wand','petcomb','leash','tennisball','cat_tree','cat_bed','dogbed','catbag','litterbox'].includes(id)){
   if(id==='cat_wand'||id==='leash'){
     if(id==='cat_wand'){cyl(-.513,-.18,0,.036,1.53,teal);leaves(.389,-.174,0,.86)}
     line([[-.514,id==='leash'?-.482:.591,0],[-.326,.86,0],[.281,.779,0],[.384,-.082,0]],id==='leash'?.064:.018,id==='leash'?red:coal);
     ring(.392,-.22,0,.125,.034,gold);
     if(id==='leash')ring(-.513,-.601,0,.279,.076,red)
   }else if(id==='tennisball'){ball(0,0,0,.711,.711,.711,'#b9d83c');for(let f of [-1,1])halo(0,f*.31,0,.638,.034,white)}
   else if(id==='petcomb'){box(0,-.413,0,.17,1.02,.138,teal);box(0,.331,0,1.135,.55,.174,teal);for(let j=-7;j<=7;j++)box(.064*j,.324,.116,.028,.342,.128,silver)}
   else if(id==='cat_tree'){for(let j=0;j<3;j++){cyl(0,j*.642,0,.578,.147,'#bd8149');if(j<2)cyl(.188*(j===1?1:-1),j*.642+.33,0,.115,.588,cream)}}
   else if(id==='catbag'){box(0,0,0,1.27,1.497,.717,teal,.214);ring(0,.138,.366,.386,.055,silver);wheel(0,.138,.364,.35,.064,navy);ring(0,.755,0,.167,.032,coal)}
   else if(id==='litterbox'){box(0,0,0,1.74,.591,1.22,teal,.08);box(0,.301,0,1.491,.025,1,cream)}
   else {cyl(0,0,0,.744,.208,cream);halo(0,.125,0,.661,.194,id==='cat_bed'?bread:teal)}
   return
 }
 if(id==='jidan'||id==='doufu'){
   box(0,-.195,0,1.87,.213,1.31,'#d3bf93',.089);
   for(let x of [-.578,0,.578])for(let z of [-.298,.298]){if(id==='jidan')ball(x,.035,z,.28,.365,.28,x===0?cream:'#edbc84');else box(x,.063,z,.514,.411,.512,cream)}
   return
 }
 if(id==='fanqie'||id==='coconut'||id==='potato'||id==='suan'||id==='melon_wax'){
  const c=({fanqie:'#db321b',coconut:'#7fa131',potato:'#d1a364',suan:cream,melon_wax:'#729653'})[id];
  if(id==='suan'){for(let i=0;i<8;i++){let a=i*pi/4;ball(.326*cos(a),0,.326*sin(a),.211,.402,.212,cream)}cyl(0,.39,0,.082,.347,cream,.218)}
  else if(id==='coconut'){ball(0,0,0,.664,.722,.646,c);cyl(0,.604,0,.32,.252,cream,.514);cyl(.077,.912,0,.03,.5,green).rotation.z=.317}
  else {ball(0,0,0,.693,.528,.685,c);if(id==='fanqie')for(let i=0;i<4;i++)ball(0,.502,0,.443,.054,.103,green).rotation.y=i*pi/4}
  return
 }
 if(id==='shiitake'||id==='enoki'){
   const count=id==='shiitake'?3:29,r=id==='shiitake'?.418:.075;
   for(let j=0;j<count;j++){let a=j*2.4,x=count===3?.47*cos(a):.39*Math.sqrt(j/count)*cos(a),z=count===3?.47*sin(a):.39*Math.sqrt(j/count)*sin(a),h=.621+rand()*.27;
    cyl(x,0,z,r*.416,h,cream);ball(x,h*.5,z,r,r*.495,r,count===3?'#855035':cream)}
   return
 }
 if(['diguaye','qingcai','cong','jiucengta','cabbage'].includes(id)){
   const onion=id==='cong';
   for(let i=0;i<12;i++){
     let a=i*2.4,r=.416*Math.sqrt(i/12);
     const x=r*cos(a),z=r*sin(a);
     cyl(x*.58,-.23,z*.58,.056,.652,'#d5eb75');
     const m=ball(x,.285,z,onion?.048:.18,onion?.622:.391,onion?.046:.261,i%2?'#4b8a2f':'#80ac29');
     m.rotation.z=-x*.74;m.rotation.x=z*.74
   }return
 }
 if(id==='xiaoguan'||id==='xia'||id==='huage'||id==='oyster'||id==='yuwan'){
   if(id==='huage'||id==='oyster')return food({id:id==='oyster'?'abalone':'scallop'});
   if(id==='xiaoguan'){
    ball(0,.27,0,.361,.704,.362,'#eee3e2');
    for(let j=0;j<8;j++){let a=j*pi/4;line([[0,-.23,0],[.154*cos(a),-.584,.153*sin(a)],[.456*cos(a),-.912,.484*sin(a)]],.054,'#a75451')}
   }else{
    dish();
    if(id==='yuwan')for(let i=0;i<9;i++){const a=i*2.4,r=Math.sqrt(i)*.264;ball(r*cos(a),.354-r*.315,r*sin(a),.263,.26,.26,cream)}
    else for(let i=0;i<3;i++){const z=(i-1)*.45;line([[-.661,.141,z],[-.359,.29,z],[.437,.268,z],[.644,.079,z]],.143,'#bd9482');ball(.474,.329,z+.081,.044,.043,.043,coal)}
   }return
 }
 if(id==='changyu'||id.startsWith('sea_')){
   const c=id==='sea_croaker'?gold:id==='sea_bream'?'#bf7c6e':silver;
   ball(0,0,0,.852,.439,.27,c);
   for(const f of [-1,1]){
    ball(-.794,0,.16*f,.064,.064,.032,coal);
    ball(.833,.121*f,0,.156,.245,.091,c).rotation.z=-f*.656;
    ball(0,0,.239*f,.261,.113,.07,navy).rotation.z=-.421;
   }return
 }
 if(dept==='meat')return food({id:({beef:'steak',ribeye:'steak',short_rib:'pork_ribs',chicken_wing:'chicken_leg',tongue:'chop'})[id]||'pork_neck',dept});
 if(id==='croissant'){
   dish();
   for(let j=-4;j<=4;j++)ball(j*.168,.129,.347-j*j*.033,.186,.314-Math.abs(j)*.037,.367-Math.abs(j)*.038,bread).rotation.y=j*.19;
   return
 }
 if(id==='water'||id==='juice'||id==='milk_tea'||id==='coffee'||id==='latte'||id==='lime'||id==='plum'){
   if(id==='water')return packageArt({...o,unit:'瓶'});
   const c=({juice:'#ec594f',milk_tea:'#ba7a3b',coffee:'#391f13',latte:'#c99e65',lime:'#c4cc43',plum:'#60192c'})[id];
   cyl(0,0,0,.545,1.461,c,.395);halo(0,.712,0,.54,.032,white);cyl(.056,.929,.07,.045,.543,teal).rotation.z=-.211;
   if(id==='milk_tea')for(let j=0;j<24;j++){let a=j*2.4;ball(.403*cos(a),-.634+.184*rand(),.403*sin(a),.066,.066,.066,coal)}
   cyl(0,.023,0,.511,.392,cream,.471);front(0,.02,.519,.616,.3,k=>{k.fillStyle=teal;k.font='900 20px "Microsoft YaHei"';k.fillText(o.n,0,32,100)});
   return
 }
 if(id==='sushi'||id==='cake'||id==='peanut_soup'||id==='sweetsoup'||id==='roll'||id==='pancake'){
   const k=kitchen(T);
   serveDish(k,({sushi:'salmon',cake:'cake',peanut_soup:'peanut',sweetsoup:'fruit',roll:'roll',pancake:'pancake'})[id],0,0,0);
   const m=k.mesh(true);m.scale.setScalar(5);g.add(m);tilt=.55;return
 }
 packageArt(o)
}

// 餐厅的分区菜品。沿用食物小模型的镜头、瓷盘与光线。
function platedArt({id}){
 const cocoa='#512524', berry='#b11729', tomato='#ed4732', orange='#ff8c27',peach='#ffad62', icing='#fff9ed';
 const rad=(n,r,fn,a0=.4)=>{for(let i=0;i<n;i++){const a=i*tau/n+a0;fn(r*cos(a),r*sin(a),a,i)}};
 const cherry=(x,y,z,r)=>{ball(x,y,z,r,r,r,berry);line([[x,y+r*.9,z],[x+r*.1,y+r*1.4,z],[x+r*.75,y+r*1.9,z]],.008,green)};
 const whip=(x,y,z,r)=>{for(let i=0;i<5;i++)ball(x+r*i*i*.017,y+i*r*.285,z,r*(1-.18*i),r*.46,r*(1-.18*i),icing)};
 const lemon=(x,y,z,r)=>{cyl(x,y,z,r,.048,gold);cyl(x,y+.027,z,r*.895,.018,'#ffe883');rad(8,0,(u,v,a)=>{box(x,y+.039,z,r*1.8,.007,.015,cream).rotation.y=a})};
 tilt=.63;
 if(id==='dish_hat'){
  tilt=.32;ball(0,-.31,.355,.86,.075,.79,navy);ball(0,-.296,.33,.86,.062,.78,gold);
  cyl(0,-.174,0,.844,.3,navy,.77);cyl(0,-.018,0,.863,.052,gold);cyl(0,.155,0,1.02,.3,white,.839);
  ball(0,.305,0,1.019,.177,1.019,white);wheel(0,.02,.879,.199,.039,navy);
  ring(0,.036,.91,.138,.017,gold);box(0,.03,.921,.03,.183,.03,gold);box(0,.058,.921,.117,.03,.03,gold);
  line([[-.074,.01,.921],[0,-.063,.923],[.077,.01,.921]],.015,gold);
  return
 }
 if(id==='dish_orange'){
  tilt=.33;yaw=.16;
  cyl(0,.0,0,.548,1.5,'#ff9e14',.438);cyl(0,.741,0,.544,.052,'#ffce4a');halo(0,.794,0,.545,.032,white);
  cyl(0,-.795,0,.443,.084,'#d3e8dc');
  rad(5,.279,(x,z,a,i)=>{box(x,.753,z,.239,.121,.179,'#ffeeb3').rotation.y=a;});
  line([[.152,.71,-.189],[.227,1.168,-.252],[.39,1.261,-.26],[.57,1.293,-.252]],.037,teal);
  wheel(-.449,.79,-.124,.347,.131,orange);wheel(-.449,.79,-.05,.307,.023,'#ffca54');
  rad(9,.148,(x,y,a)=>spoke(-.449+x,.79+y,-.031,.282,.019,.013,cream,a));leaves(-.197,.79,.06,.56);
  return
 }
 dish(1.02);
 if(id==='dish_blackforest'){
   tilt=.46;cyl(0,.196,0,.715,.557,cocoa);for(let j=0;j<2;j++)cyl(0,.048+j*.243,0,.718,.079,icing);
   cyl(0,.477,0,.724,.046,'#321726');
   for(let i=0;i<64;i++){const d=.453*Math.sqrt(rand()),a=tau*rand();box(d*sin(a),.512+rand()*.041,d*cos(a),.095,.042,.083,mix(cocoa,cream,rand()*.082)).rotation.y=a}
   rad(8,.576,(x,z)=>{whip(x,.53,z,.119);cherry(x,.713,z,.077)});return
 }
 if(id==='dish_berry'){
   cyl(0,.044,0,.761,.23,bread,.67);cyl(0,.22,0,.715,.157,'#ffe5a9');cyl(0,.303,0,.658,.037,berry);
   rad(38,.728,(x,z,a)=>{ball(x,.106,z,.064,.11,.071,bread)});
   for(let i=0;i<26;i++){
    const d=.109*Math.sqrt(i),a=2.4*i;
    ball(d*cos(a),.501-d*.189,d*sin(a),.118,.142,.119,[berry,tomato,'#482e57'][i%3]);
   }leaves(.099,.558,0,.646);return
 }
 if(id==='dish_tea'||id==='dish_cake_set'){
  tilt=.4;
  if(id==='dish_tea'){
    cyl(0,.651,0,.038,1.53,gold);ring(0,1.533,0,.128,.034,gold);cyl(0,.759,0,.768,.081,cream,.698);halo(0,.795,0,.762,.023,gold);
    rad(6,.507,(x,z,a,i)=>{if(i%2){cyl(x,.917,z,.171,.186,cocoa);whip(x,1.013,z,.128);cherry(x,1.163,z,.058)}
      else{cyl(x,.879,z,.203,.157,bread,.154);ball(x,.97,z,.166,.109,.167,berry);leaves(x,1.055,z,.25)}
    });
    rad(7,.698,(x,z,a,i)=>{const c=[teal,'#ef84a9',gold][i%3];ball(x,.006,z,.224,.101,.224,c);cyl(x,.067,z,.209,.103,cream);ball(x,.134,z,.228,.109,.229,c)});
  }else{
    cyl(-.354,.184,-.254,.425,.522,white,.26);
    halo(-.354,.454,-.254,.41,.035,icing);cyl(-.354,.454,-.254,.381,.017,cocoa);
    ring(-.793,.198,-.248,.163,.05,white);ball(-.4,.47,-.233,.178,.014,.112,cream);
    for(let i=0;i<6;i++)box(.295,i*.073-.03,.331,.648,.081,.41,i%2?cream:cocoa).rotation.y=-.13;
    for(let j=-1;j<=1;j++)whip(.295+j*.161,.403,.338,.084);cherry(.295,.573,.338,.068);
  }return
 }
 if(id==='dish_pizza'){
   tilt=.742;cyl(0,-.019,0,.892,.13,bread);cyl(0,.043,0,.828,.039,tomato);cyl(0,.074,0,.765,.028,'#ffcf50');halo(0,.059,0,.857,.089,bread);
   for(let i=0;i<29;i++){const d=.127*Math.sqrt(i),a=2.36*i,x=cos(a)*d,z=sin(a)*d;
    if(i%3===0)halo(x,.109,z,.057,.015,coal);else if(i%3===1)leaves(x,.094,z,.26);else cyl(x,.109,z,.121,.048,red);
   }
   for(let j=0;j<3;j++)box(0,.117,0,1.742,.008,.009,'#a4531e').rotation.y=j*pi/3;
   return
 }
 if(id==='dish_dumpling'){
   cyl(0,.022,0,.838,.214,bread);halo(0,.127,0,.826,.039,'#ffca73');cyl(0,.12,0,.79,.024,cream);
   rad(5,.495,(x,z,a,i)=>{const c=i%2?gold:icing;cyl(x,.238,z,.206,.249,c,.171);
     rad(8,.153,(u,v)=>ball(x+u,.294,z+v,.068,.135,.067,c));
     ball(x,.371,z,.11,.059,.11,i%2?red:orange);leaves(x,.415,z,.123)
   });return
 }
 if(id==='dish_seafood'){
   tilt=.723;
   rad(11,.663,(x,z,a,i)=>{ball(x,-.017,z,.261,.107,.178,i%2?'#84b33f':'#43843a').rotation.y=-a});
   rad(7,.495,(x,z,a,i)=>{
    if(i%2===0){
     const u=x*1.05,v=z*1.05;
     ball(u,.092,v,.192,.108,.31,'#31465b').rotation.y=-a+pi/2;
     ball(u,.145,v,.174,.091,.273,white).rotation.y=-a+pi/2;
     ball(u,.216,v,.125,.07,.217,orange).rotation.y=-a+pi/2;
    }else for(let j=0;j<9;j++){
     const t=a+j*.459-2;
     ball(x+cos(t)*.215,.162,z+sin(t)*.215,.119-.006*j,.13-.006*j,.114-.006*j,j%2?peach:'#ff633e');
    }
   });lemon(0,.159,0,.24);leaves(0,.218,0,.329);return
 }
 if(id==='dish_sashimi'){
  for(let i=0;i<7;i++){
    const x=(i%4-1.5)*.325+(i>3?.158:0),z=i<4?.28:-.31,y=i<4?.028:.154;
    box(x,y,z,.302,.217,.525,'#ff7040',.067);
    for(let j=-1;j<=1;j++)box(x,y+.109,z+j*.109,.264,.013,.018,'#ffd4a7').rotation.y=.303;
  }
  ball(.626,.078,-.411,.126,.114,.119,green);leaves(-.355,.263,-.606,.483);return
 }
 const salmon=id==='dish_salmon';
 for(let j=-1;j<=1;j++)ball(-.62+j*.142,.062,.321+j*.111,.142,.131,.145,j===0?red:green);
 for(let j=0;j<3;j++)box(.52+j*.08,.088,-.076+j*.054,.076,.092,.854,green).rotation.y=-.137;
 for(let i=0;i<(salmon?1:6);i++){
   const x=salmon?-.136:(i-2.5)*.179-.094,y=.111+sin(i)*.018;
   box(x,y,-.126,salmon?.925:.17,.349,1.046,salmon?'#f98a4b':'#8b3b2c',.129);
   if(!salmon)box(x,y+.015,.395,.121,.164,.024,'#e06d5a');
 }
 for(let j=-2;j<=2;j++)box(-.115,.289,-.113+.165*j,salmon?.826:1.031,.017,.029,salmon?'#ffda9a':'#452121').rotation.y=.077;
 leaves(-.08,.311,-.179,.514);lemon(.426,.134,.544,.209);
}

export function productModel(o){
 seed=Array.from(o.id).reduce((a,ch)=>Math.imul(a,31)+ch.charCodeAt(0)>>>0,5381);
 for(let j=0;j<4;j++)rand();
 g=new T.Group();yaw=.32;tilt=.39;
 if(o.dept==='car')car(o);
 else if(o.dept==='plated')platedArt(o);
 else if((o.modelPic||o.pic)&&!(o.modelPic||o.pic).includes('/goods/'))stock(o);
 else if(['fruit','veg'].includes(o.dept))produce(o);
 else if(['meat','seafood','deli','bakery'].includes(o.dept))food(o);
 else if(['digital','kitchen','home'].includes(o.dept)||['mop','broom','razor','toiletpaper','kitchen_towel','dishcloth'].includes(o.id))goods(o);
 else packageArt(o);

 const model=g;g=null;return {model,yaw,tilt};
}