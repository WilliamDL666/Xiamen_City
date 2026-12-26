// 鹭岛飞行装备。局部坐标 +Z 为机头，机身、舱窗、仪表和传动机构独立，随试驾会话释放。
import {fitout} from './arcade_kit.js?v=1012';
const {sin,cos,PI}=Math, tau=2*PI;
const ink='#11233b',iron='#304967',graph='#506986',rim='#adc8da',shine='#f5faff',porcelain='#e3edf7',blue='#155dbb',azure='#278fe0',lagoon='#17d8dc',signal='#ff6642',honey='#ffb438',ice='#adffff';
const sides=[-1,1];
function fan(T,parent,xyz,r,axis,n,label){
 const g=fitout(T,parent,label);
 g.root.position.set(...xyz);
 for(let j=0;j<n;j++){
   const a=j*tau/n,P=(R,q,y)=>[r*R*cos(a+q),r*y,r*R*sin(a+q)];
   g.panel([P(.19,0,0),P(.92,.27,.05),P(.95,.52,-.025),P(.23,.63,-.04)],j%2?rim:graph);
   g.beam(...P(.24,0,0),...P(.92,.27,.05),r*.021,shine,4)
 }
 g.turn(0,0,0,[[r*.27,-r*.08,ink],[r*.25,r*.09,iron],[r*.2,r*.13,shine],[0,r*.2,rim]],16);
 if(axis==='x')g.root.rotation.z=-PI/2;
 return g.flush()
}
function ribbon(q,path,r,c,N=7){
 for(let i=1;i<path.length;i++)q.beam(...path[i-1],...path[i],r,c,N);
}
function boltRing(q,x,y,z,r,n,rad,col){
 for(let i=0;i<n;i++)q.tube(x+sin(tau*i/n)*r,y,z+cos(tau*i/n)*r,rad,rad,col,6)
}
function glow(T,parent,c,r,xyz){
 const tex=document.createElement('canvas');tex.width=tex.height=96;
 const ctx=tex.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [a,o]of [[0,1],[.11,.97],[.24,.44],[.54,.13],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+o+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const m=new T.SpriteMaterial({map:new T.CanvasTexture(tex),color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const a=new T.Sprite(m);a.position.set(...xyz);parent.add(a);a.scale.setScalar(r);a.renderOrder=4;return a
}
function deck(T,parent,name,xyz){
 let q=fitout(T,parent,name);q.root.position.set(...xyz);return q
}
function marker(T,parent,pos){
 const bar=new T.Object3D();bar.position.set(...pos);parent.add(bar);return bar
}
export function turbinePack(T,root,pilot){
 const q=fitout(T,root,'浮光 · 承力架与肩带');
 const {box:b,beam:e,tube:t,turn,oval:o,panel:p}=q,exhaust=[],fans=[];
 const grip=marker(T,root,[0,.922,.305]);
 // 脊柱保护板、主电池与两道软垫
 b(0,.569,-.209,.391,.572,.17,ink);
 b(0,.561,-.31,.365,.637,.11,iron);
 b(0,.63,-.372,.347,.482,.066,blue);
 b(0,.686,-.411,.288,.35,.048,ink);
 for(let j=0;j<6;j++)b(0,.706+j*.044,-.44,.206-j*.008,.022,.02,j<4?lagoon:graph);
 b(0,1.002,-.442,.172,.032,.014,honey);
 q.sign(0,1.049,-.413,.274,.092,'MK • 02',blue,shine,PI);
 q.sign(0,.583,-.374,.226,.069,'P O W E R',ink,porcelain,PI);
 for(const s of sides){
  const S=(a,c,d)=>[s*a,c,d];
  // 肩带沿肩峰弯折，握把与右左手控制点同源
  const belt=[[.151,.675,.132],[.169,.921,.16],[.179,1.068,.126],[.181,1.139,.043],[.174,1.134,-.078],[.17,1.085,-.185],[.153,.756,-.21]];
  for(let j=1;j<belt.length;j++){
    const pt=(i,d)=>S(belt[i][0]+d,belt[i][1],belt[i][2]);
    p([pt(j-1,-.034),pt(j-1,.034),pt(j,.034),pt(j,-.034)],ink);
    e(...pt(j-1,.034),...pt(j,.034),.007,signal);
  }
  b(.16*s,.852,.167,.085,.089,.037,rim);b(.16*s,.87,.189,.048,.057,.012,iron);
  e(...S(.291,.836,.308),...S(.291,1.011,.308),.029,ink,10);
  t(s*.291,.991,.308,.038,.032,graph);t(s*.291,1.025,.308,.022,.018,signal);
  ribbon(q,[[.292,.84,.31],[.3,.77,.25],[.305,.726,.062],[.298,.781,-.14],[.289,.829,-.319]].map(v=>S(...v)),.012,ink);
  b(.183*s,.592,-.384,.039,.562,.068,rim);
  for(let y of [.665,1.05]){
   e(...S(.132,y,-.312),...S(.416,y,-.385),.067,graph,10);
   e(...S(.219,y,-.331),...S(.267,y,-.344),.085,honey,10);
   o(.18*s,y,-.427,.022,.023,.018,shine)
  }
  const x=.396*s,z=-.362;
  // 喇叭口、凹入式涡扇、夹层隔热罩、可转向喷口
  turn(x,.0,z,[[0,.57,iron],[.124,.57,ink],[.151,.608,graph],[.157,.649,rim],[.174,.68,blue],[.185,.742,blue],[.188,.78,porcelain],[.174,1.108,shine],[.179,1.139,iron],[.198,1.19,blue],[.202,1.265,azure],[.196,1.293,shine],[.162,1.301,shine],[.152,1.289,ink],[.143,1.246,iron],[0,1.246,ink]],32);
  for(let [y,r,h,C] of [[.649,.165,.018,lagoon],[.697,.182,.017,azure],[.753,.191,.026,signal],[1.112,.184,.015,graph],[1.14,.188,.026,lagoon],[1.217,.204,.018,ink],[1.248,.205,.009,ice]]){
   // 不封死进气口
   turn(x,y,z,[[r,0,C],[r,h,C],[r-.012,h,C]],28)
  }
  fans.push(fan(T,root,[x,1.265,z],.146,'y',12,'涵道风扇'));
  boltRing(q,x,1.298,z,.181,10,.0065,iron);
  const skin=(a,y,R=.19)=>[x+s*R*sin(a),y,z-R*cos(a)];
  for(let j=0;j<7;j++){
   const a=(j-3)*.166;
   p([skin(a,.775),skin(a+.163,.775),skin(a+.56,1.113,.182),skin(a+.4,1.113,.182)],j<5?blue:j===5?lagoon:ink)
  }
  for(let y of [.81,.995])for(let j=0;j<4;j++){
    const a=-1.47+j*.149;
    e(...skin(a,y),...skin(a+.139,y+.081),.012,iron,6)
  }
  for(let j=0;j<4;j++)e(...skin(1.09,.841+j*.052),...skin(1.86,.87+j*.052),.012,graph);
  ribbon(q,[[.165,1.12,-.396],[.207,1.188,-.448],[.246,1.125,-.517],[.265,.845,-.532],[.242,.765,-.505],[.148,.714,-.39]].map(v=>S(...v)),.014,honey);
  ribbon(q,[[.169,.616,-.381],[.235,.526,-.44],[.285,.591,-.468],[.3,.708,-.511]].map(v=>S(...v)),.013,ink);
  b(x,.85,z-.183,.139,.186,.04,ink);
  for(let k=0;k<5;k++)b(x,.864+.031*k,z-.212,.11,.013,.021,k===4?ice:graph);
  const fin=S(.57,.765,-.32);
  p([fin,S(.59,1.061,-.35),S(.74,1.147,-.51),S(.731,1.065,-.51)],blue);
  p([S(.74,1.147,-.51),S(.731,1.065,-.51),S(.76,1.108,-.532),S(.762,1.158,-.532)],signal);
  e(...fin,...S(.749,1.105,-.519),.014,rim);
  const out=deck(T,root,'浮光 · 矢量喷管',[x,.602,z]);
  out.turn(0,0,0,[[0,-.18,ice],[.081,-.18,lagoon],[.098,-.207,blue],[.119,-.209,rim],[.15,-.091,graph],[.148,-.067,ink],[.131,-.062,lagoon],[.136,-.014,ink],[.119,.011,iron]],28);
  for(let j=0;j<14;j++){
    const a=tau*j/14,F=(w,H,R)=>[R*sin(a+w),H,R*cos(a+w)];
    out.panel([F(.021,-.09,.152),F(.403,-.09,.152),F(.39,-.188,.127),F(.05,-.188,.127)],j%2?iron:graph);
    out.beam(...F(.02,-.086,.154),...F(.05,-.183,.129),.005,rim,4)
  }
  out.flush();
  const fire=deck(T,out.root,'浮光 · 蓝焰',[0,-.184,0]);
  fire.turn(0,0,0,[[0,-.52,blue],[.038,-.286,lagoon],[.071,-.164,ice],[.089,-.041,shine],[.087,0,ice]],18);
  const plume=fire.flush(),lamp=glow(T,out.root,'#49e7ff',.52,[0,-.276,0]);
  exhaust.push({s,nozzle:out.root,plume,lamp});
 }
 q.flush();
 return {grip,animate(dt,time,speed,power,turn,lift){
   const push=Math.min(1,Math.abs(speed)/30+Math.max(0,lift)/15+(power?.38:0));
   for(let i=0;i<2;i++){
    const {s,nozzle,plume,lamp}=exhaust[i];
    fans[i].rotation.y+=(11+push*23)*s*dt;
    nozzle.rotation.set(.012*speed,0,-s*.094+turn*.22);
    plume.scale.y=.41+.87*push+.034*sin(time*42+i);
    lamp.scale.setScalar(.38+push*.3+.03*sin(time*31));
   }
   pilot.userData.grip?.(grip,true,0);
 }}
}

// 窗框与玻璃使用同一套曲面取样。没有在风挡后再画不透明整壳。
function canopy(T,root,points){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:`varying vec3 eye; varying vec3 cabin;
   void main(){cabin=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 eye; varying vec3 cabin;
   void main(){
     vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
     float f=pow(1.-abs(dot(n,normalize(eye))),2.);
     float d=cabin.y+.23*abs(cabin.x)+.22*cabin.z;
     float sun=(1.-smoothstep(0.,.11,abs(d-2.625)))*.34+(1.-smoothstep(0.,.026,abs(d-2.48)))*.35;
     float blue=smoothstep(1.23,2.32,cabin.y);
     vec3 tint=mix(vec3(.015,.135,.23),vec3(.22,.63,.83),blue)+vec3(.28,.42,.45)*f+sun;
     gl_FragColor=vec4(tint,min(.87,.24+blue*.14+f*.39+sun));
     #include <colorspace_fragment>
   }`
 });
 mat.forceSinglePass=true;mat.userData.noToy=true;
 const m=new T.Mesh(geometry,mat);m.name='海燕 · 夹层弧面风挡与舷窗';m.renderOrder=2;root.add(m);return m
}
function instruments(T,root){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=256;
 const g=cv.getContext('2d'),map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});mat.userData.noToy=true;
 const obj=new T.Mesh(new T.PlaneGeometry(1.364,.341),mat);
 obj.name='海燕 · 数字航电';obj.position.set(0,1.337,1.262);obj.rotation.order='YXZ';obj.rotation.y=PI;obj.rotation.x=-.23;root.add(obj);
 const text=(s,x,y,size,C='#fff')=>{g.fillStyle=C;g.font='bold '+size+'px Consolas,monospace';g.fillText(s,x,y)};
 let old='';
 return (speed,height,yaw,bank)=>{
   let v=Math.round(Math.abs(speed)*3.6),a=Math.max(0,Math.round(height)),h=(Math.round(yaw*180/PI)%360+360)%360;
   const key=[v,a,h,bank.toFixed(1)].join(',');
   if(key===old)return;old=key;
   g.fillStyle='#071423';g.fillRect(0,0,1024,256);
   for(let i=0;i<3;i++){
     let x=i*343+5;g.fillStyle='#21536e';g.fillRect(x,5,327,246);g.fillStyle='#092334';g.fillRect(x+5,10,317,236);
     if(i!==1){
       text(i?'ALT    M':'SPD  KM/H',x+28,50,29,lagoon);text(String(i?a:v).padStart(3,'0'),x+27,164,105);
       for(let k=0;k<18;k++){g.fillStyle=k<=(i?a/20:v/12)?lagoon:iron;g.fillRect(x+26+k*15.5,196,10,28)}
     }else{
       g.save();g.translate(512,125);g.beginPath();g.arc(0,0,112,0,tau);g.clip();g.rotate(-bank);
       g.fillStyle='#226fbc';g.fillRect(-200,-200,400,200);g.fillStyle='#b5754c';g.fillRect(-200,0,400,200);
       g.fillStyle=shine;for(let j=-3;j<=3;j++)g.fillRect(j?-28:-115,j*23,j?56:230,3);g.restore();
       g.fillStyle=ice;g.fillRect(424,122,66,7);g.fillRect(535,122,66,7);
       g.fillStyle=ink;g.fillRect(455,5,112,41);text(String(h).padStart(3,'0')+'°',468,38,33,honey)
     }
   }map.needsUpdate=true
 }
}
export function skylark(T,root,pilot){
 const q=fitout(T,root,'海燕 · 复合机身'),{beam:e,tube:t,panel:p,box:b,oval:o,turn}=q;
 const inside=fitout(T,root,'海燕 · 驾驶舱'),glass=[],fans=[];
 pilot.position.set(.415,.596,.459);
 const helm=marker(T,root,[.415,1.283,.847]);
 const screens=instruments(T,root);
 // 纵剖面为 [纵坐标，半宽，腹底，腰线，顶高]
 const hull=[[-2.5,.286,1.13,1.58,1.93],[-2.2,.615,.785,1.47,2.29],[-1.82,.917,.56,1.308,2.42],[-1.41,1.04,.465,1.248,2.479],[-1.19,1.105,.438,1.235,2.508],[-.79,1.147,.417,1.226,2.539],[-.22,1.165,.414,1.197,2.552],[.014,1.17,.409,1.157,2.55],[.48,1.165,.405,1.13,2.539],[.91,1.127,.43,1.093,2.482],[1.29,1.045,.492,1.05,2.365],[1.55,.946,.548,1.038,2.239],[1.835,.82,.631,1.038,2.04],[2.054,.645,.713,1.061,1.822],[2.196,.446,.822,1.087,1.611],[2.293,.248,.93,1.136,1.416],[2.331,.005,1.166,1.194,1.23]];
 const upper=(s,i,j,d=0)=>{
   const [z,r,,y,H]=hull[i],a=PI*j/32;
   return [s*(r+d)*Math.pow(Math.max(0,cos(a)),.71),y+(H-y+d)*Math.pow(sin(a),.84),z]
 };
 const lower=(s,i,j,d=0)=>{
   const [z,r,L,y]=hull[i],a=PI*j/24;
   return [s*(r+d)*cos(a),y-(y-L+d)*sin(a),z]
 };
 for(const s of sides){
  for(let i=1;i<hull.length;i++){
   for(let j=1;j<=16;j++){
    let Q=[upper(s,i-1,j-1),upper(s,i,j-1),upper(s,i,j),upper(s,i-1,j)];
    if((i>=5&&i<=6&&j<=9&&j>1)||(i>=8&&i<=10&&j<=10)||(i>=11&&i<=15))glass.push(...Q[0],...Q[1],...Q[2],...Q[0],...Q[2],...Q[3]);
    else p(Q,i===16?blue:i<=4||j>=13?porcelain:i===7?blue:iron,.69+j*.024)
   }
   for(let j=1;j<=12;j++){
    const Q=[lower(s,i-1,j-1),lower(s,i,j-1),lower(s,i,j),lower(s,i-1,j)];
    p(Q,i===16?blue:j>=10?ink:j===3?lagoon:j<3?blue:j===4?shine:j<=8?azure:iron,1.14-j*.046)
   }
  }
  const along=(f,i,n,j,r,C)=>ribbon(q,Array.from({length:n-i+1},(_,m)=>f(s,m+i,j,.009)),r,C);
  for(const [i,j0,j1,r,C]of [[4,1,9,.031,iron],[6,1,9,.031,iron],[7,0,10,.029,ink],[10,0,11,.042,ink],[10,11,16,.034,blue],[15,0,16,.021,blue]]){
   ribbon(q,Array.from({length:j1-j0+1},(_,a)=>upper(s,i,a+j0,.007)),r,C);
  }
  for(let j of [1,9])along(upper,4,6,j,.033,iron);
  along(upper,7,10,0,.034,ink);along(upper,7,10,10,.039,blue);
  along(upper,10,15,0,.037,ink);along(upper,10,15,1,.016,rim);
  along(lower,3,9,5,.011,ice);
  for(let i of [4,6,7,10])ribbon(q,Array.from({length:8},(_,a)=>lower(s,i,a,.007)),.012,iron);
  for(let z of [-.405,.202]){
   b(1.164*s,1.026,z,.043,.067,.241,ink);e(s*1.193,1.08,z-.088,s*1.193,1.08,z+.088,.017,shine)
  }
  for(let j of [0,1]){
   const z=j?.53:-.76;
   for(let u of [-.28,.28])e(s*.79,.65,z+u,s*1.265,.54,z+u,.029,rim);
   b(s*1.214,.524,z,.204,.046,.726,graph);
   for(let a=-3;a<=3;a++)b(s*1.22,.573,z+a*.089,.178,.013,.025,rim);
  }
  // 防滑撬杠、减震斜撑和着陆灯
  for(let z of [-1.078,1.126]){
   e(s*.408,.683,z*.68,s*1.039,.149,z,.063,graph,10);
   e(s*.502,.604,z*.749,s*.779,.368,z*.868,.069,shine,10);
   e(s*.92,.222,z*.968,s*1.049,.126,z,.084,iron,10);
   e(s*1.037,.111,z-.123,s*1.037,.111,z+.13,.092,rim,12);
  }
  ribbon(q,[[s*1.039,.174,-1.968],[s*1.039,.107,-1.82],[s*1.039,.109,1.388],[s*1.039,.157,1.644],[s*1.039,.278,1.834],[s*1.039,.394,1.905]],.075,ink,12);
  e(s*1.039,.314,1.861,s*1.039,.412,1.913,.077,honey,10);
  for(let j=0;j<3;j++)e(.412*s+j*s*.082,.91,2.118-j*.046,.413*s+j*s*.082,.964,2.128-j*.046,.038,ice,10);
  e(.47*s,.79,1.88,.47*s,.885,2.048,.109,iron,16);e(.47*s,.874,2.016,.47*s,.913,2.07,.092,shine,16);
  const L=s<0?'#00fda3':'#ff322c';
  o(s*1.128,1.3,-1.089,.099,.081,.087,L,12);
  fans.push(glow(T,root,L,.52,[s*1.201,1.3,-1.08]));
  // 双排靠背、头枕、缝线、安全带
  for(const z of [.407,-.668]){
   const x=.415*s;
   inside.box(x,.61,z,.545,.388,.486,iron);
   inside.box(x,.991,z,.578,.115,.58,graph);
   inside.box(x,1.018,z-.246,.581,.679,.152,iron);
   inside.box(x,1.076,z-.164,.46,.603,.067,'#587b8b');
   inside.box(x,1.718,z-.232,.37,.207,.149,graph);
   for(let j of sides){
    inside.beam(x+.243*j,1.648,z-.154,x+.054*j,1.111,z+.067,.027,ink);
    inside.beam(x+.26*j,1.094,z+.197,x+.26*j,1.106,z-.156,.012,honey)
   }
  }
  inside.beam(s*.415,.678,.851,s*.415,1.279,.849,.03,iron);
  inside.beam(s*.415-.168,1.286,.85,s*.415+.168,1.286,.85,.022,graph);
  for(let a of sides){
   inside.beam(s*.415+.158*a,1.226,.85,s*.415+.158*a,1.343,.85,.031,ink);
   inside.tube(s*.415+.158*a,1.337,.85,.03,.017,signal);
  }
 }
 ribbon(q,Array.from({length:6},(_,j)=>upper(1,j+10,16,.004)),.034,ink);
 for(let s of sides)ribbon(q,[upper(s,12,.3),upper(s,12,4),upper(s,11,6.4)],.014,iron);
 canopy(T,root,glass);
 inside.box(0,.579,0,1.64,.112,2.802,ink);
 inside.box(0,.688,-1.428,1.756,1.449,.123,graph);
 inside.box(0,1.106,1.453,1.514,.451,.25,ink);
 inside.box(0,1.531,1.406,1.582,.056,.416,iron);
 // 中控台防眩罩、除雾风口、锁扣及面向乘员的按键背光
 for(const s of sides){
  const x=.42*s;
  inside.box(x,1.236,1.583,.506,.174,.034,iron);
  for(let j=0;j<5;j++)inside.box(x,1.249+j*.032,1.609,.427,.013,.028,ink);
  for(let j=0;j<7;j++)inside.box(x-.216+j*.072,1.587,1.462,.028,.005,.116,ink);
  inside.box(x,1.116,1.312,.467,.045,.035,graph);
  inside.beam(.728*s,1.439,1.33,.728*s,1.439,1.236,.031,rim,12);
  inside.beam(.728*s,1.252,1.33,.728*s,1.252,1.238,.034,ink,12);
  inside.box(s*.747,1.095,1.568,.109,.426,.04,iron);
  inside.box(s*.743,1.183,1.591,.034,.254,.023,rim)
 }
 inside.box(0,1.165,1.586,.206,.291,.039,iron);
 inside.box(0,1.571,1.195,1.546,.01,.009,lagoon);
 inside.box(0,1.533,1.195,1.559,.029,.017,graph);
 for(let a=-2;a<=2;a++)inside.box(a*.035,1.596,1.341,.023,.017,.042,[signal,ice,lagoon,ice,honey][a+2]);
 inside.box(0,1.557,1.358,.242,.039,.113,ink);
 inside.box(0,.819,1.173,.369,.283,.681,graph);
 for(let j=0;j<14;j++){
  inside.box(.104*(j-6.5),1.112,1.304,.063,.025,.048,[lagoon,honey,rim,rim][j%4]);
  inside.box((j%2?1:-1)*.071,1.105,.951+Math.floor(j/2)*.052,.071,.021,.036,[iron,signal,rim][j%3])
 }
 inside.flush();

 // 顶部双进气道、检修格栅与尾喷口
 for(const s of sides){
  const x=s*.409;
  e(x,2.476,-1.478,x,2.507,.483,.317,blue,24);
  for(let [z,r,C]of [[.47,.317,shine],[.49,.286,iron],[.506,.225,ink],[-1.56,.249,rim],[-1.624,.199,graph],[-1.65,.136,ink]]){
    const y=z>0?2.507:2.476;
    e(x,y,z,x,y,z+(z>0?.026:-.036),r,C,20);
    const path=Array.from({length:25},(_,k)=>[x+r*cos(k*tau/24),y+r*sin(k*tau/24),z]);
    for(let j=0;j<24;j++)p([[x,y,z],path[j],path[j+1]],C);
  }
  for(let j=-2;j<=2;j++)e(x-.193,2.507+j*.07,.537,x+.193,2.507+j*.07,.537,.012,graph);
  for(let j=0;j<8;j++)e(.694*s,2.464,-1.192+j*.108,.656*s,2.681,-1.092+j*.108,.027,rim);
 }
 turn(0,2.45,-.173,[[.44,0,blue],[.425,.297,blue],[.311,.429,porcelain],[.214,.47,ink]],24,1.22);
 t(0,2.864,-.173,.142,.409,graph,16);
 for(let j=0;j<3;j++)t(0,2.94+j*.096,-.173,.223,.061,j===1?signal:rim,16);
 const rotor=deck(T,root,'海燕 · 四叶变距主桨',[0,3.257,-.173]);
 for(let j=0;j<4;j++){
   const a=j*PI/2,pt=(r,x,y)=>[r*sin(a)+x*cos(a),y,r*cos(a)-x*sin(a)];
   rotor.beam(...pt(.067,0,0),...pt(.731,0,0),.076,rim,12);
   rotor.beam(...pt(.14,.03,-.276),...pt(.459,.134,-.009),.023,porcelain,8);
   rotor.beam(...pt(.402,0,0),...pt(.552,0,0),.095,iron,12);
   for(const [l,r,C]of [[.642,.86,graph],[.86,4.23,ink],[4.23,4.34,ice],[4.34,4.59,ink],[4.59,4.852,honey]]){
    const edge=(z,u,h)=>pt(z,u*(.174-.01*z)-Math.max(0,z-4.44)*.41,.018*z+h+.011*u);
    for(const side of sides)rotor.panel([edge(l,-1,.021*side),edge(r,-1,.021*side),edge(r,1,.021*side),edge(l,1,.021*side)],C);
    rotor.beam(...edge(l,1,0),...edge(r,1,0),.022,graph,6)
   }
 }
 rotor.turn(0,0,0,[[.234,-.052,iron],[.261,.057,graph],[.201,.127,shine],[0,.16,blue]],22);
 boltRing(rotor,0,.103,0,.22,8,.029,rim);
 rotor.flush();
 // 流线形锥尾、水平安定面、垂尾和内埋式尾桨
 const boom=[[-1.72,1.51,.624],[-2.44,1.595,.411],[-2.66,1.64,.328],[-3.96,1.871,.245],[-4.75,2,.193],[-5.27,2.112,.151]];
 function edge(i,a){
   const [z,y,r]=boom[i];return [cos(a*tau/24)*r,y+r*1.14*sin(a*tau/24),z]
 }
 for(let i=1;i<boom.length;i++)for(let j=0;j<24;j++)
   p([edge(i,j),edge(i,j+1),edge(i-1,j+1),edge(i-1,j)],j<2||j>=10&&j<12?lagoon:j>=2&&j<10?porcelain:blue,.81+.16*sin((j+1)*tau/24));
 for(let s of sides){
   const pt=(x,y,z)=>[s*x,y,z];
   for(let d of [0,.082]){
    p([pt(0,2+d,-4.005),pt(1.376,2.074+d,-4.347),pt(1.391,2.071+d,-4.606),pt(0,2+d,-4.543)],d?porcelain:blue);
   }
   e(0,2.02,-4.007,s*1.376,2.119,-4.34,.054,blue);
   p([pt(1.384,2.006,-4.288),pt(1.384,2.335,-4.498),pt(1.384,2.381,-4.653),pt(1.384,1.922,-4.606)],signal);
   for(const [C,path]of [[blue,[[2.03,-4.83],[2.47,-5.22],[3.329,-5.949],[3.407,-6.54],[2.794,-6.321],[2.06,-5.299]]],
     [signal,[[3.254,-5.889],[3.652,-6.235],[3.671,-6.63],[3.324,-6.529]]],
     [blue,[[2.083,-5.039],[1.641,-5.467],[1.121,-5.94],[1.117,-6.175],[1.78,-6.09]]]]){
     p(path.map(([y,z])=>pt(.081,y,z)),C)
   }
   e(.081*s,3.301,-5.96,.081*s,3.322,-6.542,.026,shine);
   q.sign(s*.259,1.79,-3.696,.94,.169,'X M   0 6',blue,shine,s*PI/2)
 }
 const ring=deck(T,root,'海燕 · 尾部涵道',[0,2.342,-5.786]);
 ring.root.rotation.z=-PI/2;
 ring.turn(0,0,0,[[.601,-.164,iron],[.697,-.185,shine],[.766,-.122,signal],[.781,0,signal],[.757,.122,signal],[.694,.186,shine],[.605,.17,shine],[.573,.096,iron],[.574,-.111,graph],[.601,-.164,iron]],48);
 for(let s of sides)boltRing(ring,0,s*.176,0,.662,16,.014,iron);
 ring.flush();
 const tail=fan(T,root,[0,2.342,-5.786],.606,'x',10,'海燕 · 尾桨');
 const beacon=glow(T,root,'#ff3824',.89,[0,3.708,-6.422]);
 o(0,3.704,-6.422,.086,.076,.086,signal,10);
 e(0,2.274,-1.445,0,2.973,-1.95,.018,iron);
 q.flush();q.root.children[0].castShadow=true;
 return {grip:helm,animate(dt,time,speed,power,turn,lift,height,yaw,bank,cabinView){
   rotor.root.rotation.y+=dt*(21+Math.abs(lift)*.139);
   tail.rotation.x+=dt*31;
   beacon.visible=time%1.22<.166;
   for(let i=0;i<2;i++)fans[i].material.opacity=.62+.318*sin(time*4+i);
   pilot.visible=!cabinView;
   if(!cabinView)pilot.userData.grip?.(helm,false,0);
   screens(speed,height,yaw,bank);
 }}
}

