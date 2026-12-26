// 观音山海滨休闲区。依据思明国控介绍的闽南骑楼商业街、浴场和沙滩，对应现有地图空地。
// https://www.simingkonggu.com/business/projectdetail/12554536011694150/38
// 店名与橱窗为原创游戏外景。柱廊和广场可以走通，店面不作新室内入口。
import {sandShow} from './sand_show.js?v=1012';
import {streetscape,garden,bench,bollard} from './foreshore.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';
const {sin,cos,PI,abs}=Math;
const milk='#ffedca',white='#fff5da',ochre='#d7af77',teal='#116663',ink='#1c384a',tile='#b45133',slate='#275467',blue='#1095ab';
const shops=[
 ['海浪书社','BOOKS & POSTCARDS','#21475c','#f4dbc3'],
 ['白帆小馆','FISH  ·  GRILL',teal,'#f9dfac'],
 ['四果汤','SWEET  ·  FRUIT','#be4b34','#de976c'],
 ['山海旅拍','PORTRAITS',ink,'#e8ac7b'],
 ['听潮咖啡','COASTAL COFFEE','#51403b','#f8ce9e'],
 ['鹭岛冰室','ICE & TEA','#0b7795','#ffe4bb'],
 ['海边面包房','BREAD  ·  BUTTER','#b94929','#ebbb82'],
 ['乘风冲浪','SURF  ·  RENTALS','#167d87','#ffdda5'],
 ['南洋茶铺','TEA ROOM','#136150','#eb9f7d'],
 ['航海日记','LOCAL DESIGN','#283d65','#f2c19a'],
 ['香山海味','SEAFOOD','#b94835','#ffdda5']
];

function homefront(k,u,v,id,pos,n){
 const {q,fine,sign,stop}=k;
 const [name,sub,accent,wall]=shops[id];
 const wide=6.55,half=wide/2,dy=2.13,levels=[2,2,3,3,2,2,2,3,2,2,2][id],height=4.85+(levels-1)*3.92;
 const b=(x,y,z,w,h,d,c,g=0)=>q.box(u+x,dy+y,v+z,w,h,d,c,g);
 const f=(x,y,z,w,h,d,c,g=0)=>fine.box(u+x,dy+y,v+z,w,h,d,c,g);
 const front=v-3.33;
 b(0,2.21,-8.03,wide,4.68,9.42,wall,.14);
 b(0,4.58+(height-4.58)/2,-6.39,wide,height-4.58,12.7,wall,.11);
 stop(u,v-8.03,wide,9.42);
 b(0,2.04,-3.3,wide-.28,3.93,.188,ink,.14);
 b(0,1.97,-3.19,5.79,3.31,.109,id%2?'#38758c':'#327391',id%2?'#f2ac56':'#df9546');
 b(0,.19,-3.077,5.86,.34,.18,accent,.14);
 for(let a of [-1,1]){
   // 临街陈列在雨廊里，通过颜色、进深和灯箱区分不同店铺。
   for(let j=0;j<3;j++){
     f(a*1.99,.67+j*.67,-3.043,1.77,.078,.37,'#9b673a',.39);
     for(let l=0;l<5;l++){
       const x=u+a*(1.35+l*.304),h=.25+.16*cos(id+j-l*5),y=dy+.707+j*.67,z=front+.291;
       const c=[milk,'#d56639','#e4a83e','#85c591','#dcb594'][(id+l+j)%5];
       if(id%3===0){
         fine.box(x,y+.19,z,.21,.38+.093*sin(l+j*5),.21,c,.31);
         fine.box(x,y+.11,z+.12,.2,.044,.016,white,.32);
       }else if(id%3===1){
         fine.pole(x,y+.155,z,.1,.31,c,.22,7,.142);
         fine.pole(x,y+.334,z,.137,.055,ink,.21,7,.12);
       }else{
         fine.orb(x,y+.135,z,.139,.149,.153,c,.29);
         fine.pole(x,y+.055,z,.123,.085,milk,.29,7,.164);
       }
     }
   }
   for(let l of [.93,2.91])b(a*l,1.89,-2.934,.085,3.53,.112,accent,.18);
   f(a*.112,1.39,-2.996,.046,.79,.049,'#feca61',.31);
   for(let k=0;k<3;k++)f(a*1.9,.42+k*.67,-2.994,1.89,.058,.071,ink,.11);
 }
 b(0,1.73,-3.058,.068,3.13,.059,accent,.16);
 b(0,3.01,-3.012,5.96,.103,.114,ink,.11);
 b(0,3.641,-2.946,5.99,1,.24,accent,.23);
 sign(u,dy+3.64,v-2.815,5.86,.97,name,sub,accent,'#ffefbd',0);
 b(0,4.5,-1.56,wide,.29,3.69,'#ffe5b2',.27);
 b(0,4.32,-1.6,4.69,.045,.092,'#fff0b2',1.3);
 const pillar=(x)=>{
   b(x,1.71,-.125,.513,3.52,.582,milk,.21);
   b(x,.266,-.125,.714,.576,.742,'#927059',.14);
   b(x,.637,-.125,.683,.142,.747,ochre,.24);
   b(x,2.939,-.125,.684,.236,.78,milk,.2);
   b(x,3.085,-.125,.777,.092,.865,ochre,.31);
   stop(u+x,v-.125,.666,.75);
 };
 pillar(-half);if(pos===n-1)pillar(half);
 const pt=(a,rad,z)=>[u+cos(a)*rad*2.99,dy+2.999+sin(a)*rad*1.226,v+z];
 for(let j=0;j<18;j++){
   const a=j*PI/18,t=(j+1)*PI/18,A=pt(a,1,.17),B=pt(t,1,.17);
   q.face([A,B,[B[0],dy+4.492,B[2]],[A[0],dy+4.492,A[2]]],wall,.16);
   q.face([A,B,pt(t,1,-.46),pt(a,1,-.46)],milk,.28);
   q.face([pt(a,1,.205),pt(t,1,.205),pt(t,1.143,.205),pt(a,1.143,.205)],j%3?white:milk,.27);
   fine.beam(pt(a,.99,.214),pt(t,.99,.214),.056,ochre,.72);
 }
 b(0,4.223,.247,.32,.48,.225,white,.26);
 for(let l=1;l<levels;l++){
   const cy=4.77+(l-1)*3.92;
   b(0,cy-.09,-6.34,wide+.021,.172,13.68,milk,.34);
   b(0,cy-.24,.27,wide,.087,.23,ochre,.38);
   for(let s=-1;s<=1;s++){
     const x=s*1.929,lit=(l+s+id)%3!==0;
     b(x,cy+1.725,.018,1.44,2.764,.179,milk,.22);
     b(x,cy+1.695,.122,1.182,2.547,.09,slate,.12);
     b(x,cy+1.712,.182,1.044,2.397,.057,lit?'#709699':'#396484',lit?'#f0af64':.18);
     f(x,cy+1.71,.239,.068,2.491,.074,ink,.22);
     f(x,cy+2.371,.234,1.096,.064,.065,ink,.22);
     b(x,cy+3.126,.18,1.66,.19,.355,milk,.39);
     b(x,cy+.34,.165,1.68,.16,.27,ochre,.32);
     f(x,cy+3.326,.141,.715,.194,.15,'#dfb579',.21);
     b(x,cy+1.744,-12.796,1.341,2.23,.121,milk,.2);
     b(x,cy+1.75,-12.891,1.164,2.054,.139,slate,(s+id+l)%2?.23:'#d08639');
   }
   for(let d of [-1,1]){
     b(d*3.023,cy+1.86,.13,.302,3.68,.262,white,.19);
     if(pos!==0&&pos!==n-1&&l===1)continue;
     if(pos>0&&d<0&&l===1||pos<n-1&&d>0&&l===1)continue;
     for(let j=1;j<=4;j++){
       const z=-j*2.75;
       b(d*(half+.031),cy+1.88,z,.078,2.24,1.49,milk,.22);
       b(d*(half+.08),cy+1.88,z,.058,2.08,1.27,slate,j%3===1?'#f0b66f':.2);
     }
   }
   if(l===1&&id%4!==0){
     b(0,cy+.097,.589,5.96,.189,1.193,milk,.26);
     b(0,cy+.024,1.18,5.94,.065,.053,'#ffd890',.96);
     b(0,cy+1.187,1.123,5.917,.096,.108,ink,.22);
     b(0,cy+.319,1.123,5.917,.063,.087,ink,.22);
     for(let j=-10;j<=10;j++)f(j*.285,cy+.695,1.111,.035,.918,.038,ink,.2);
     for(let a of [-1,1]){
       b(a*2.88,cy+.728,.674,.114,.973,1.027,milk,.19);
       b(a*1.78,cy+.427,1.217,1.49,.42,.45,'#995038',.32);
       for(let j=0;j<5;j++){
         q.orb(u+a*(1.14+.319*j),dy+cy+.58,v+1.25,.293,.267,.323,'#3e7632',.23);
         fine.orb(u+a*(1.14+.319*j),dy+cy+.531+.15*sin(j*3.91),v+1.497,.215,.211,.201,id%3?'#ed456b':'#fc7639',.42);
       }
     }
   }
 }
 const roof=height+.16;
 for(let j=0;j<3;j++)b(0,roof-.282+j*.208,-6.291,wide+.014+(pos===0||pos===n-1?.16:0),.22,13.51+.35*j,[ochre,white,milk][j],.33);
 b(0,roof-.372,.516,wide,.071,.077,'#ffce7a',.91);
 if(id%3!==1){
   const ridge=z=>[u,dy+roof+1.83,v+z];
   for(const a of [-1,1]){
     const e=(x,z)=>[u+a*x,dy+roof+.127,v+z];
     q.face([ridge(-13.3),ridge(.88),e(half,.88),e(half,-13.3)],tile,.145);
     q.face([ridge(.61),e(0,.61),e(half,.61)],wall,.2);
     q.face([ridge(-12.998),e(0,-12.998),e(half,-12.998)],wall,.17);
     q.beam(ridge(.86),e(half,.86),.155,milk,.39,.22);
     q.beam(ridge(-13.25),e(half,-13.25),.131,milk,.24,.193);
     for(let j=0;j<12;j++)fine.beam(ridge(.69-j*1.219),e(half,.69-j*1.219),.062,'#eb9765',.14);
   }
   b(0,roof+1.847,-6.19,.23,.25,14.46,'#95402c',.19);
   q.pole(u,dy+roof+.759,v+.641,.494,.133,milk,.4,14,.494,PI/2);
   q.pole(u,dy+roof+.759,v+.731,.345,.106,accent,.34,14,.345,PI/2);
 }else{
   b(0,roof+.44,.369,wide,.744,.194,milk,.24);
   for(let a=-2;a<=2;a++)b(a*1.229,roof+.593,.526,.967,.36,.177,accent,.14);
   b(0,roof+.9,.396,wide,.17,.268,tile,.19);
 }
 for(const x of [-2.41,2.41]){
   f(x,2.79,.181,.097,.212,.982,ink,.11);
   q.orb(u+x,dy+2.622,v+.482,.197,.278,.203,'#ffcb73',1.21,1);
   q.pole(u+x,dy+2.918,v+.482,.245,.153,ink,.14,8,.127);
 }
}

function alley(k){
 const {q,fine,sign,stop,floors}=k,m=-7.23;
 const dark='#174b59',pine='#156363';
 q.box(m,2.027,-81.61,12.58,.162,26.55,'#ebd7b5',.23);
 for(let j=0;j<22;j++){
   const z=-69.1-j*1.194;
   q.box(m,2.111,z,12.56,.005,.016,'#b7a282',.18);
   for(let a of [-1,1]){
     q.box(m+a*3.62,2.12,z,.51,.027,1.199,j%2?blue:slate,.25);
     q.box(m+a*3.62,2.139,z,.28,.019,.28,milk,.38,PI*.25);
   }
 }
 floors.push((x,z)=>abs(x-m)<6.29&&z>=-94.88&&z< -68.325?2.108:null);
 // 背街与海滨通过一条穿堂巷连在一起，两端楼梯间做弧形拱券和陶板画。
 let mural=(g,w,h)=>{
   g.fillStyle='#eed09a';g.fillRect(0,0,w,h);
   const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#4389c8');grad.addColorStop(1,'#d0f5f3');
   g.fillStyle=grad;g.fillRect(4,4,w-8,h-8);
   g.fillStyle='#ffe59e';g.beginPath();g.arc(w*.75,h*.32,h*.174,0,Math.PI*2);g.fill();
   for(let j=0;j<4;j++){
     g.beginPath();g.moveTo(5,h-5);
     for(let r=0;r<131;r++){
       const x=r/130;
       g.lineTo(5+(w-10)*x,h*(.43+.134*j+.063*sin(12*x+j)+.026*sin(28*x+3*j)));
     }
     g.lineTo(w-5,h-5);g.closePath();
     g.fillStyle=['#527897','#e6f0df','#14aaa5','#1c657b'][j];g.fill();
   }
   for(let j=0;j<3;j++){
     const x=w*(.56+.133*j),y=h*(.74-.108*j),s=j===1?.62:1;
     g.fillStyle='#ffefcf';g.beginPath();g.moveTo(x,y-4);g.lineTo(x,y-h*.44*s);g.lineTo(x-h*.21*s,y-4);g.fill();
     g.fillStyle='#e45a37';g.beginPath();g.moveTo(x,y-4);g.lineTo(x+4,y-h*.39*s);g.lineTo(x+h*.17*s,y-4);g.fill();g.fillRect(x-23*s,y,46*s,5*s);
   }
   g.fillStyle='#fff8de';g.font='bold 41px "Microsoft YaHei",sans-serif';g.fillText('看海去',38,59);g.font='bold 15px Arial';g.fillText('GUANYINSHAN   /   XIAMEN',40,84);
 };
 for(let [x,dir] of [[-52.975,-1],[-13.675,1],[-.715,-1],[32.035,1]]){
   const X=x+dir*.139;
   q.box(x,4.358,-75.35,.23,3.98,8.6,milk,.19);
   q.box(X,4.28,-75.94,.2,3.26,7.643,dark,.19);
   for(let i=-2;i<=2;i++){
     q.box(X+dir*.14,4.27,-75.94+i*1.47,.16,2.97,1.36,i%2?'#488aa1':'#4790a3',i%2?.13:'#d9a058');
     fine.box(X+dir*.248,4.92,-75.96+i*1.472,.073,.071,1.39,ink,.19);
   }
   q.box(X,6.41,-75.75,.86,.166,9.81,ochre,.27);
   q.box(X,6.32,-75.75,.71,.101,9.22,white,.87);
   q.box(X+dir*.255,4.28,-75.94,.088,2.226,5.853,ink,.17);
   sign(X+dir*.307,4.28,-75.94,5.746,2.124,'看海去','海滨商业街',ink,milk,dir*PI/2,mural);
   for(let j of [-1,1]){
     const z=-75.77+4.84*j;
     q.box(X,4.43,z,.421,4.65,.438,milk,.23);
     q.box(X,2.381,z,.562,.682,.537,ochre,.22);
     stop(X,z,.444,.442);
   }
 }
 for(let x of [-50.44,-43.41,-36.69,-29.4,-23,-16.82,2.21,8.88,15.4,22,28.6]){
   const i=Math.floor(abs(x)),z=-81.4;
   for(let j of [-1,0,1]){
     const u=x+j*1.72;
     if(j||i%3===0){
       q.box(u,4.247,z,1.27,2.031,.077,white,.19);
       q.box(u,4.264,z-.063,1.137,1.918,.109,slate,i%3===0?'#f9ad54':.21);
       q.box(u,4.447,z-.124,1.151,.082,.081,milk,.22);
       fine.box(u,4.283,z-.131,.056,1.911,.077,milk,.2);
     }else{
       q.box(u,3.605,z,1.42,2.84,.139,pine,.17);
       fine.box(u,3.681,z-.087,.05,2.639,.101,milk,.14);
     }
     fine.box(u,8.575,z-.04,.059,2.2,.102,milk,.2);
   }
   q.box(x,5.819,z-.273,5.34,.121,.964,i%2?pine:'#ab502f',.22,0,-.137);
   q.box(x,5.856,z-.73,5.42,.161,.089,milk,.24);
 }
 for(let [x,z] of [[-12.24,-91.65],[-2.06,-89.14],[-28.5,-84.4],[10,-85.3]]){
   garden(k,x,z,Math.floor(x),5.32);
   bollard(k,x+.9,2.04,z+1.34);
 }
 // 拱顶下暖色串灯不超过门楣，吊点固定在两面立柱上。
 for(let j=0;j<2;j++){
   const z=-76.71-3.61*j;
   const point=i=>[m+(i-9)*.716,7.597+.711*((i-9)/9)**2,z];
   for(let i=0;i<18;i++){
     const a=point(i);q.beam(a,point(i+1),.025,ink,.16);
     if(i>0){q.pole(a[0],a[1]-.107,z,.021,.225,ink,.14,6);q.orb(a[0],a[1]-.234,z,.108,.116,.108,'#ffe1a2',1.33);}
   }
 }
}

function street(k) {
 const {q,sign,stop,floors,ctx,world,fine}=k;
 const coast=-68.4,base=2.11;
 const lit='#ffdf99';
 for(let j=0;j<6;j++)homefront(k,-49.7+6.55*j,coast,j,j,6);
 for(let j=0;j<5;j++)homefront(k,2.56+6.55*j,coast,6+j,j,5);
 for(const [a,b] of [[-53,-13.62],[-.73,32.06]]){
   for(let j=0;j<10;j++){
     q.box(a+(b-a)*(j+.5)/10,2.059,coast-1.56,(b-a)/10,.13,3.57,j%2?'#cdab81':'#debd91',.23);
     const x=a+(j+.5)*(b-a)/10;
     q.box(x,4.18,coast-12.774,(b-a)/11.4,2.97,.076,j%4===0?ink:ochre,.19);
     if(j%4===0)q.box(x,4.18,coast-12.83,.078,2.97,.064,milk,.2);
   }
   q.box((a+b)/2,2.688,coast-12.71,b-a,1.4,.139,'#b7795e',.15);
 }
 floors.push((u,v)=>u>=-76&&u<=75&&v>=-68.33&&v<=-55?base:u>=-53&&u<=32.05&&v>=-71.7&&v<=-68.33&&(u< -13.62||u>-.72)?2.125:null);
 const floor=masonry(ctx,k.root,'骨白石板与蓝瓷导向带');
 const stripes=[[-68.36,-67.78,'#f8d4a4'],[-67.78,-67.61,'#266996'],[-67.61,-66.94,'#6eb8b7'],[-66.94,-66.8,'#325d75'],[-66.8,-57,'#efdbb8'],[-57,-56.81,'#326685'],[-56.81,-56.35,'#67b3af'],[-56.35,-56.18,slate],[-56.18,-55,'#e7c19b']];
 for(const [a,b,c] of stripes)floor.box(-.5,2.028,(a+b)/2,151,.164,b-a,c,.2);
 const pavement=floor.finish(),orig=pavement.material.onBeforeCompile;
 pavement.material.customProgramCacheKey=()=> 'xm-arcade-square';
 pavement.material.onBeforeCompile=(s,r)=>{
   orig(s,r);
   s.vertexShader='varying vec2 walkPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwalkPt=position.xz;');
   s.fragmentShader='varying vec2 walkPt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 p=walkPt;
     float f=length(fwidth(p));
     p.x+=.648*mod(floor(p.y*1.57),2.);
     vec2 tile=p*vec2(.772,1.57);
     float shade=fract(dot(floor(tile),vec2(.532,.1027)));
     vec2 m=abs(fract(tile)-.5);
     float grout=smoothstep(.471,.498,max(m.x,m.y));
     float near=1.-smoothstep(.052,.209,f);
     outgoingLight*=1.+(.085*(shade-.43)-.245*grout)*near;
     #include <opaque_fragment>`);
 };
 for(let i=0;i<153;i++){
   const x=-75.66+i*.987;
   q.box(x,base+.011,-67.279,.283,.022,.283,i%2?milk:'#174e77',.24,PI/4);
 }
 // 两排骑楼间留露天窄巷，在海侧广场刻航海罗盘，蓝瓷纹向木栈道延伸。
 const cx=-7.23,cz=-61.75;
 q.pole(cx,base+.018,cz,4.93,.029,ink,.24,64);
 q.pole(cx,base+.038,cz,4.71,.023,milk,.27,64);
 q.pole(cx,base+.059,cz,4.24,.021,'#459698',.27,64);
 for(let i=0;i<16;i++){
   const a=i*PI/8,r=i%2?2.41:i%4?3.52:4.5;
   const pt=(u,s)=>[cx+u*sin(s),base+.08,cz+u*cos(s)];
   for(let d of [-1,1])q.face([pt(.005,a),pt(.981,a+d*.186),pt(r,a)],d<0?ink:milk,.38);
 }
 q.pole(cx,base+.098,cz,.579,.053,ochre,.28,24);
 for(const s of [-1,1]){
   q.box(cx+s*4.42,4.557,-72.25,.495,5,.48,milk,.2);
   q.box(cx+s*4.42,2.51,-72.25,.734,.847,.78,blue,.2);
   q.box(cx+s*4.42,6.47,-72.25,.881,.379,.896,ochre,.27);
   stop(cx+s*4.42,-72.25,.69,.67);
 }
 q.box(cx,7.089,-72.25,10.57,1.596,.53,ink,.21);
 q.box(cx,7.888,-72.25,10.91,.181,1.055,'#bb5434',.25);
 for(let s of [-1,1])sign(cx,7.11,-72.25+s*.276,10.506,1.45,'观音山　海滨休闲区','GUANYINSHAN    ·    SEASIDE     PROMENADE','#104f57','#ffdb96',s===1?0:PI);
 // 沿街摊位、折臂篷与户外桌椅分开放，留出宽的双向通行面。
 for(let [x,id] of [[-47,1],[-32,3],[-20,5],[6.8,6],[22.74,8]]){
   const z=-57.63,accent=shops[id][2];
   for(const s of [-1,1]){
     const u=x+2.91*s;
     q.pole(u,3.33,z,.079,2.56,white,.24,8);stop(u,z,.19);
     q.orb(u,4.51,z,.193,.194,.194,'#fff2be',1.21);
   }
   for(let i=0;i<14;i++){
     const c=i%2?milk:accent;
     q.box(x+(i-6.5)*.481,4.956,z,.484,.098,3.259,c,.21,0,.041);
     q.box(x+(i-6.5)*.481,4.769,z+1.628,.483,.293,.068,c,.22);
     q.box(x+(i-6.5)*.481,4.922,z-1.623,.482,.253,.064,c,.22);
   }
   for(const s of [-1,1]){
     const u=x+s*1.49;
     q.pole(u,2.847,z,.668,.082,'#dea264',.22,16);
     q.pole(u,2.474,z,.103,.71,ink,.21,9);
     q.pole(u,2.173,z,.387,.065,ink,.21,12);
     stop(u,z,2.447,.87);
     fine.pole(u,3.018,z,.117,.26,white,.27,9,.068);
     for(let j=-1;j<=1;j++)fine.orb(u+j*.074,3.191,z+.056*j,.078,.122,.085,'#e55e3c',.33);
     for(let d of [-1,1]){
       const X=u+d;
       q.box(X,2.561,z,.473,.117,.491,accent,.29);
       q.box(X+.21*d,2.843,z,.083,.601,.475,accent,.27);
       for(let a of [-1,1])q.box(X+a*.189,2.307,z,.064,.489,.43,'#936043',.19);
       fine.pole(u+d*.382,2.99,z,.084,.206,d>0?'#fff5dd':'#f07942',.26,8,.099);
     }
   }
 }
 for(let x of [-74,-65,-53,-39,-26,-14,0,15,30,46,61,74]){
   const s=Math.round(x*.27);
   garden(k,x,-52.5,s,6.7+cos(x)*1.34,x<0?'#f04e60':'#e57949');
   if(abs(x)>16)bench(k,x+1.52,2.03,-54.166);
   bollard(k,x-1.43,2,-54);
 }
 for(let [id,u,start,end] of [[0,-62,-73,72],[1,-69.83,-52,-14.5],[2,-69.83,.4,31]]){
   const path=Array.from({length:12},(_,i)=>[...world(start+(end-start)*i/11,u),id?2.125:2.113]);
   ctx.streetRhythm?.promenade(20+id,path,id?.558:.82,id?7:14,6.2,22.4);
 }
}
export function guanyin(ctx){
 return streetscape(ctx,{id:'guanyin',title:'观音山海滨商业街',at:[10689,-6478,PI/2],radius:164,labels:20,build(k){
   street(k);alley(k);sandShow(k);
 }});
}
