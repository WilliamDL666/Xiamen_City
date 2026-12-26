// 观音山海滨的户外展区和运动场。以往届沙雕文化展的分区为参考，展品和布置为原创。
import {masonry} from './coast_batch.js?v=1012';
import {bench,bollard,garden} from './foreshore.js?v=1012';
const {PI,sin,cos,abs}=Math;
const TAU=2*PI,sand='#dba35e',sun='#edc07a',milk='#ffda91',warm='#be7947',night='#e4a363',dark='#66402b',white='#fff5db';
function showpiece(k,x,z,type){
 const {q,fine,land,stop,sign}=k;
 const r=type?5.7:7,y=land(x,z)+.48;
 q.pole(x,y-.355,z,r,.995,sand,.15,32,r*.926);
 q.pole(x,y+.135,z,r*.926,.16,sun,.19,32,r*.895);
 for(let i=0;i<24;i++){
   const a=i*PI/12,s=sin(a),c=cos(a);
   if(Math.abs(c)<.11||Math.abs(s)<.31)continue;
   const R=r*.73,scale=.212+.45*sin(i+type)*sin(i+type);
   fine.orb(x+R*s,y+.17,z+R*c,scale*.82,scale*.68,scale,i%2?sun:sand,.24,0,a);
 }
 // 灯座跟着地形标高，朝向展品，铭牌留在步道一侧。
 for(let i of [-1,1]){
   for(let d of [-1,1]){
     const X=x+i*r*.78,Z=z+d*r*.755,h=land(X,Z);
     fine.pole(X,h+.11,Z,.287,.31,'#1f4853',.24,12,.224);
     fine.pole(X,h+.27,Z,.19,.058,'#ffd687',1.33,12);
   }
   q.box(x+i*.896,y-.217,z-r-.18,.108,.95,.11,'#254151',.23);
 }
 q.box(x,y+.255,z-r-.18,2.558,.862,.145,'#184e62',.2);
 sign(x,y+.246,z-r-.262,2.49,.81,['海上城堡','双帆入海','逐浪白海豚'][type],'观音山  ·  沙雕展区  0'+(type+1),'#184e62','#ffefca');
 stop(x,z-r-.17,2.64,.275);
 // 圆底按弦切成窄条作碰撞，留足绕行宽度。
 for(let i=-6;i<=6;i++)stop(x,z+i*r/6,2*r*Math.sqrt(1-(i/6.4)**2),r/6);
 if(!type)castle(q,fine,x,y+.16,z);
 else if(type===1)towers(q,fine,x,y+.16,z);
 else dolphins(q,fine,x,y+.16,z);
}
function castle(q,fine,x,y,z){
 function fort(u,v,r,h,cap){
   const X=x+u,Z=z+v;
   q.pole(X,y+.5*h,Z,r*1.11,h,sand,.29,18,r*.89);
   q.pole(X,y+.18,Z,r*1.2,.444,warm,.23,18,r*1.09);
   q.pole(X,y+h-.201,Z,r*.918,.471,sun,.32,18,r*1.043);
   q.pole(X,y+h+.104,Z,r*1.087,.161,milk,.34,18);
   if(cap){
     q.pole(X,y+h+r*.78,Z,r*1.071,r*1.5,sun,.24,18,.086);
     for(let i=0;i<8;i++){
       const a=i*PI/4;
       q.beam([X+r*cos(a),y+h+.114,Z+r*sin(a)],[X,y+h+1.55*r,Z],.069,milk,.26);
     }
     q.orb(X,y+h+r*1.6,Z,r*.128,r*.229,r*.128,milk,.36,1);
   }else for(let i=0;i<10;i++){
     const a=TAU*i/10;
     q.box(X+r*.91*sin(a),y+h+.284,Z+r*.91*cos(a),r*.317,.43,r*.276,sun,.29,a);
   }
   for(let i=0;i<9;i++){
     const a=i*TAU/9,U=X+r*.973*sin(a),V=Z+r*.973*cos(a);
     fine.box(U,y+h*.698,V,.187,.48,.055,dark,.18,a);
     fine.orb(U,y+h*.737+.139,V,.094,.113,.033,dark,.19,0,a);
   }
   for(let i=0;i<3;i++)q.pole(X,y+h*(.22+i*.176),Z,r*(1.082-i*.042),.112,sun,.22,15);
 }
 fort(0,.43,1.52,5.5,1);
 fort(-2.62,1.5,1.07,4.25,1);fort(2.62,1.5,1.11,4.29,1);
 for(const s of [-1,1]){
  fort(3.5*s,-1.47,1.118,2.86,0);
  q.box(x+s*2.27,y+1.172,z-1.45,2.74,2.451,1.48,sand,.21);
  q.box(x+s*2.27,y+2.392,z-1.45,2.74,.281,1.63,sun,.24);
  for(let j=0;j<3;j++)q.box(x+s*(1.35+.574*j),y+2.623,z-2,.339,.36,.469,sun,.24);
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)fine.box(x+s*(1.378+i*.458+.21*(j%2)),y+.42+j*.473,z-2.193,.395,.281,.02,i%2?night:warm,.21);
 }
 q.box(x,y+1.523,z-2.081,2.54,3.1,1.37,sun,.26);
 for(let j=0;j<13;j++){
   const a=(j+.5)*PI/13;
   q.box(x+.849*cos(a),y+1.33+.849*sin(a),z-2.82,.41,.171,.247,milk,.29,0,0,a);
 }
 q.pole(x,y+1.295,z-2.786,.707,.061,warm,.22,20,.707,PI*.5);
 q.box(x,y+.68,z-2.792,1.408,1.23,.072,warm,.21);
 for(let i=0;i<4;i++)q.box(x,y+.088*i,z-3.819+.214*i,1.93,.16,.652-i*.063,milk,.27);
 for(const s of [-1,1])q.box(x+s*.873,y+.653,z-2.861,.249,1.382,.208,milk,.27);
}
function towers(q,fine,x,y,z){
 for(let j=0;j<2;j++){
   const s=j?-1:1,u=x+1.463*s,h=j?5.89:4.36;
   function p(t,i){
     const a=i*TAU/22,v=1-.35*t*t;
     return [u+1.025*v*cos(a)-s*t*t*.326,y+.67+h*t-.64*t**3*(cos(a)+1),z+v*.827*sin(a)];
   }
   for(let i=0;i<22;i++){
     for(let b=0;b<11;b++){
       const t=b/11,r=(b+1)/11;
       q.face([p(t,i),p(r,i),p(r,i+1),p(t,i+1)],i%2?sun:sand,.24);
       fine.beam(p(r,i),p(r,i+1),.048,milk,.26);
     }
     q.face([p(1,i),[u-s*.326,y+h-.61,z],p(1,i+1)],night,.26);
   }
   q.box(u,y+.462,z,2.317,.904,2.513,sand,.29);
   q.box(u,y+.99,z,2.49,.171,2.565,milk,.24);
 }
 q.pole(x,y+.186,z,3.38,.411,warm,.22,24,3.15);
 // 桥拐向海面，桥墩立在底座上。
 for(let i=0;i<17;i++){
   const pt=j=>[x-3.54+j*.399,y+.912-.02*j,z-2.09-.575*sin(j*.372)];
   q.beam(pt(i),pt(i+1),.543,sun,.25,.234);
   if(i%2===0)q.pole(pt(i)[0],y+.365,pt(i)[2],.118,.749,milk,.22,8);
 }
}
function dolphins(q,fine,x,y,z){
 // 海豚的截面绕脊线的法线展开。背鳍、胸鳍和尾叶的根部各自埋进躯干。
 const profile=[[-1.64,1.01,.096],[-1.459,1.608,.153],[-1.226,2.23,.254],[-.775,2.731,.408],
   [-.139,3.044,.542],[.554,3.119,.615],[1.23,3.067,.59],[1.708,2.983,.491],
   [1.99,2.892,.357],[2.157,2.766,.151],[2.527,2.741,.109],[2.69,2.783,.023]];
 function blend(t){
   const i=Math.min(profile.length-2,Math.floor(t)),k=t-i;
   const a=profile[Math.max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[Math.min(i+2,profile.length-1)];
   return b.map((v,j)=>v+.5*k*((c[j]-a[j])+k*((2*a[j]-5*v+4*c[j]-d[j])+k*(3*(v-c[j])+d[j]-a[j]))));
 }
 const pose=(t,a)=>{
   const [u,h,r]=blend(t),A=blend(Math.max(.0,t-.013)),B=blend(Math.min(11,t+.013));
   const angle=Math.atan2(B[1]-A[1],B[0]-A[0]);
   return [u-sin(angle)*cos(a)*r,h+cos(angle)*cos(a)*r,sin(a)*r*.847];
 };
 for(let j of [0,1]){
   const s=j?.665:1,u=x+(j?-1.356:1.048),v=z+(j?1.366:-1.043);
   const p=([a,b,c])=>[u+s*a,y+s*b,v+s*c];
   const connect=(pt,ns,ne,shade)=>{
     let prev;
     for(let a=0;a<=ns;a++){
       const row=[];
       for(let b=0;b<=ne;b++){
         row.push(p(pt(a/ns,b/ne*TAU)));
         if(a&&b)q.face([prev[b-1],row[b-1],row[b],prev[b]],shade(a/ns,b/ne*TAU),.32);
       }
       prev=row;
     }
   };
   connect((t,a)=>pose(11*t,a),33,14,(t,a)=>cos(a-.2)<-.39?milk:sun);
   connect((t,a)=>[.05-1.029*t+.39*t*t+.694*(1-t)**1.53*cos(a),3.392+.988*t,.167*(1-t)*sin(a)],7,10,()=>sand);
   for(let a of [-1,1]){
     const eye=p(pose(7.453,a*1.808));
     q.orb(...eye,s*.076,s*.065,s*.052,dark,.23,1);
     connect((t,r)=>[1.105-1.19*t+.375*(1-t**1.8)*cos(r),2.789-.508*t+.086*(1-t)*sin(r),a*(.289+1.074*t)],7,9,()=>sand);
     connect((t,r)=>[-1.604-.69*t+.417*sin(t*PI)*cos(r),1.131+.261*t+.122*sin(PI*t)*sin(r),a*(.043+1.074*t)],6,9,()=>sun);
     for(let i=0;i<9;i++){
       const pt=t=>p(pose(8.3+t*.285,a*(1.82+.26*sin(t*.26))));
       fine.beam(pt(i),pt(i+1),.026*s,warm,.37);
     }
   }
   // 浪尖从底座向上卷住尾部，去掉露在外面的圆柱支撑。
   for(let i=0;i<3;i++){
     connect((t,r)=>[-1.873+.358*t+.7*(1-t)*cos(r),1.393*t+.163*(i%2),.575*(i-1)+.443*(1-t)*sin(r)],5,9,()=>i%2?sand:sun);
   }
   for(let b=0;b<6;b++){
     const a=TAU*b/6;
     q.orb(...p([-1.813+.687*cos(a),.552+.139*sin(a),.732*sin(a)]),s*.478,s*.526,s*.471,milk,.232,1);
   }
 }
 for(let j=0;j<21;j++){
   const a=TAU*j/21;
   q.orb(x+2.72*cos(a),y+.184,z+2.573*sin(a),.653,.364+.221*(j%2),.692,j%3?sand:milk,.24,1,a);
 }
}

function sandPatch(k,x,z,w,d){
 const {q,land}=k;
 const X=Math.ceil(w/2.1),Z=Math.ceil(d/1.9);
 const y=(u,v)=>land(u,v)+.07;
 let prev;
 for(let i=0;i<=X;i++){
   const u=x-w*.5+i*w/X,pts=[];
   for(let j=0;j<=Z;j++){
     const v=z-d*.5+j*d/Z;
     pts.push([u,y(u,v),v]);
     if(j&&i){
       const quad=[prev[j-1],prev[j],pts[j],pts[j-1]];
       q.face(quad,(i+j*5)%7?'#e8bf85':'#eabf82',.085);
     }
   }
   prev=pts;
 }
 return y;
}
function sports(k){
 const {q,stop,fine,sign}=k,red='#dc6035',teal='#117f90',rope='#3b5955';
 function stand(x,z,n){
   const Y=k.land(x,z);
   q.box(x,Y+.599,z,.144,1.324,.152,teal,.16);q.box(x,Y+1.337,z,2.277,.843,.11,teal,.12);
   sign(x,Y+1.337,z-.063,2.196,.796,n?'沙滩排球':'沙滩足球',n?'VOLLEYBALL':'FOOTBALL','#136069',white);
   stop(x,z,1.87,.29);
 }
 function sandRect(x,z,w,d,y,C,l){
   for(const a of [-1,1]){
     const u=x+a*w*.5,v=z+a*d*.5;
     for(let i=0;i<w;i++){
       const t=x-w*.5+i;
       q.beam([t,y(t,v)+.034,v],[t+1,y(t+1,v)+.034,v],l,C,.2,.025);
     }
     for(let i=0;i<d;i++){
       const t=z-d*.5+i;
       q.beam([u,y(u,t)+.035,t],[u,y(u,t+1)+.035,t+1],l,C,.2,.022);
     }
   }
 }
 // 海滩足球区。球网在球门后留出纵深，场线贴沙地高程。
 const x=-94,z=-25,ground=sandPatch(k,x,z,44,31);
 sandRect(x,z,36,26,ground,white,.123);
 for(const a of [-1,1]){
   const u=x+18*a,X=u+1.17*a,Y=ground(u,z)+2.165;
   for(let b of [-1,1]){
     const v=z+2.69*b;
     q.beam([u,ground(u,v)-.12,v],[u,Y,v],.148,red,.24);
     stop(u,v,.18,.18);
     q.beam([u,Y,v],[X,Y-.39,v],.061,white,.17);
     q.beam([X,Y-.39,v],[X,ground(X,v),v],.084,red,.22);
   }
   q.beam([u,Y,z-2.78],[u,Y,z+2.78],.157,red,.22);
   for(let j=0;j<=18;j++){
     const v=z-2.689+.299*j;
     fine.beam([u,Y,v],[X,Y-.39,v],.016,white,.26);
     fine.beam([X,Y-.39,v],[X,ground(X,v),v],.016,white,.28);
   }
   for(let j=0;j<=7;j++){
     const pt=(v)=>[X,ground(X,v)+(Y-.39-ground(X,v))*j/7,v];
     fine.beam(pt(z-2.693),pt(z+2.693),.016,white,.24);
   }
   stop(X,z,.09,5.39);
 }
 for(let j=0;j<20;j++){
   const a=i=>[x+3.75*cos(i*PI/10),z+3.75*sin(i*PI/10)];
   const p=i=>{const [u,v]=a(i);return [u,ground(u,v)+.058,v]};
   q.beam(p(j),p(j+1),.106,white,.15,.02);
 }
 stand(-112,-41.8,0);
 for(const X of [38,63,88]){
   const y=sandPatch(k,X,-30,21,14);
   sandRect(X,-30,16,8,y,X===63?red:teal,.116);
   const top=y(X,-30)+2.387;
   for(let s of [-1,1]){
     const v=-30+s*5;
     q.pole(X,(top+y(X,v))/2,v,.093,top-y(X,v)+.43,white,.23,8);
     q.pole(X,y(X,v)+.676,v,.158,1.399,X===63?teal:red,.26,9);stop(X,v,.31);
   }
   for(let j=0;j<8;j++)q.box(X,top-.979+j*.139,-30,.023,j===7||!j?.081:.017,10,j===7||!j?white:rope,.17);
   for(let i=0;i<=61;i++)fine.box(X,top-.507,-34.925+i*.161,.019,1.02,.022,rope,.16);
   stop(X,-30,.15,9.75,0,top);
 }
 stand(30,-39,1);
 for(let x of [-92,33,59,84]){
   const Y=k.land(x,-41);
   q.box(x,Y+.124,-41,2.42,.27,1.2,'#215f75',.21);
   q.box(x,Y+.47,-41.4,2.42,.47,.409,'#398997',.22);
   stop(x,-41,2.57,1.21);
   for(let i=0;i<3;i++){
     q.orb(x+i*.372-.374,Y+.42,-40.76,.143,.144,.143,i%2?white:'#e9a224',.28,1);
     fine.pole(x+.846,Y+.439,-40.76,.078,.342,white,.27,8);
   }
 }
}
function walkway(k){
 const {q,fine,world,floors,land,ctx}=k;
 const stone='#c69258',navy='#214d5a',stem='#d8a562';
 for(let i=0;i<605;i++){
   const x=-142+i*.446,v=-47.7;
   q.box(x,2.014,v,.439,.176,4.57,[stone,'#d59b5b',stem,'#cf985c','#dea76d'][i%5],.198);
 }
 for(let v of [-50.05,-45.35])q.box(-7.31,2.023,v,270,.192,.162,navy,.26);
 floors.push((x,v)=>x>=-142.2&&x<=127.62&&abs(v+47.7)<2.438?2.11:null);
 for(const x of [-132,-117,-59,-7.23,18.87,51,105]){
   const acc=x===-7.23?3.95:1.81,to=x===51?-37.47:-15.75;
   const start=-55.086,n=Math.ceil((to-start)*2.4);
   let prev;
   for(let j=0;j<=n;j++){
     const v=start+j*(to-start)/n;
     const row=[-acc,acc].map(a=>[x+a,land(x+a,v)+.071,v]);
     if(j&&!(v> -49.62&&v< -45.56)){
       q.face([prev[0],row[0],row[1],prev[1]],j%2?stem:stone,.18);
       fine.beam(row[0],row[1],.017,'#744831',.13,.005);
       for(let s=0;s<2;s++){
         const A=prev[s],B=row[s];
         q.face([A,B,[B[0],B[1]-.177,B[2]],[A[0],A[1]-.177,A[2]]],stone,.18);
       }
     }
     prev=row;
   }
   floors.push((u,v)=>abs(u-x)<acc&&v>=start&&v<to?land(u,v)+.071:null);
 }
 for(let n=0;n<3;n++){
   const p=Array.from({length:5},(_,j)=>[...world(-138+88*n+21*j,-47.68),2.111]);
   ctx.streetRhythm?.promenade(23+n,p,.714,7,5.47,22);
 }
 // 日照下保留开阔沙面。东边组团的帆布伞朝海，客席与运动场隔开。
 for(let x of [-138,-120,-103,-70,-62,-35,-17,14,33,61,84,103,121]){
   if(x>77||x< -77)garden(k,x,-52.21,Math.round(x),6.82+.92*sin(x));
   bollard(k,x,1.94,-44.619);
 }
 for(let x of [-126,-81,-50,-23,12,46,71,96,113.5])bench(k,x,1.987,-43.744);
 for(let x of [-138,-124,-65,112,120]){
   const v=x<-110?-31:-33,y=land(x,v);
   q.pole(x,y+1.499,v,.071,3.162,white,.21,9);k.stop(x,v,.15);
   for(let j=0;j<18;j++){
     const p=i=>[x+2.832*sin(i*PI/9),y+2.423,v+2.832*cos(i*PI/9)];
     q.face([p(j),p(j+1),[x,y+3.091,v]],j%2?white:x===120||x===-124?'#ef7039':'#158a99',.27);
     fine.beam(p(j),[x,y+3.071,v],.033,milk,.18);
   }
   for(const s of [-1,1]){
     const X=x+s*1.08,Z=v+.52,Y=land(X,Z);
     q.box(X,Y+.379,Z,.926,.14,1.58,white,.22);
     q.box(X,Y+.68,Z-1.052,.926,.126,.899,white,.2,0,.761);
     for(let a of [-1,1]){
       q.box(X,Y+.159,Z+.68*a,.827,.383,.103,stone,.16);
       q.box(X+a*.248,Y+.459,Z,.132,.027,1.475,'#247d91',.25);
     }
     k.stop(X,Z-.31,1,2.18);
   }
 }
}
function display(k){
 const sculpt=masonry(k.ctx,k.root,'观音山 · 海沙作品');
 const part={...k,q:sculpt};
 showpiece(part,-37,-33.54,0);
 showpiece(part,-20,-33.258,1);
 showpiece(part,6,-32.73,2);
 const mesh=sculpt.finish({shadow:true});
 const m=mesh.material,previous=m.onBeforeCompile;
 m.customProgramCacheKey=()=> 'gys-sculpt-1';
 m.onBeforeCompile=(s,r)=>{
   previous(s,r);
   s.vertexShader='varying vec3 localSand;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalSand=position;');
   s.fragmentShader='varying vec3 localSand;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 a=localSand;
      vec3 b=fract(floor(a*71.)*vec3(.167,.3785,.5942));
      b+=dot(b,b.zxy+20.98);
      float grit=fract((b.x+b.z)*b.y)-.5;
      float rake=sin(a.y*39.+sin(a.z*2.4)+.484*sin(a.x*4.4));
      float closeUp=1.-smoothstep(.008,.052,length(fwidth(a)));
      float light=mix(1.,.95+.326*grit,closeUp);
      outgoingLight*=light+.042*rake*(1.-smoothstep(.021,.084,length(fwidth(a))));
      outgoingLight+=vec3(.214,.109,.035)*coastTime*(1.-smoothstep(1.2,7.9,a.y));
      #include <opaque_fragment>`);
 };
}
export function sandShow(k){
 walkway(k);sports(k);display(k);
}
