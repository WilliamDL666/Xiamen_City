import {finishMedical} from './finish_clinic.js?v=1012';
// 医院街区内的二楼。步行、台阶、角色位置、服务点和小地图都在同一局部坐标系。
import {makeFolk} from './toyfolk.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {buildEmergency} from './zs_emergency.js?v=1012';
import {medicalStaff} from './zs_hall.js?v=1012';

export const rise=5.12;
const x0=11.24,x1=19.08,z0=8.58,L=x1-x0,n=28,pi=Math.PI;
const white='#fffef6',gray='#85a4b4',ink='#193752',red='#c7464c',mint='#73caba';
export const onSteps=(u,v)=>v>z0&&u>=x0&&u<x1&&v<11;
export function wardFloor(u,v,h){
  if(onSteps(u,v))return (u-x0)*rise/L;
  return h>rise-.85&&Math.abs(v)<=11&&Math.abs(u)<=21?rise:0;
}
export function wardDeck(B){
  B(0,4.8,(z0-11.25)/2,42.7,.32,z0+11.25,white);
  B((x0-21.35)/2,4.8,(z0+11.25)/2,x0+21.35,.32,11.25-z0,white);
  B((21.35+x1)/2,4.8,(z0+11.25)/2,21.35-x1,.32,11.25-z0,white);
  B((x0+x1)/2,4.8,11.08,L,.32,.34,white);
}
export function stairs(I,b){
  const {box:B,beam,tube:T,sign,stop}=I,wood=b.key==='tcm',rail=wood?b.ink:gray;
  const step=L/n;
  for(let j=0;j<n;j++){
    const x=x0+step*(j+.5),h=(j+1)*rise/n;
    B(x,0,9.72,step+.001,h,2.28,wood?'#d2a36b':'#c2d1dc');
    B(x,h-.044,9.72,step,.046,2.28,white);
    B(x-.107,h+.003,9.72,.03,.006,2.19,b.tint);
    if(j%2===0)for(const z of [8.68,10.76])T(x,h-.09,z,.022,1.09,rail,7);
  }
  for(const z of [8.68,10.76])for(const h of [.61,1.075])beam(x0,h,z,x1,rise+h,z,.039,rail,8);
  stop((x0+x1)/2,z0,L,.116,rise+1.36);
  B(10.9,2.66,9.78,.145,.682,2.27,b.tint);
  sign(10.81,2.667,9.78,2.21,.659,'↑  2F  住院病区',b.tint,white,-pi/2,'WARD   ·   LEVEL 2');
  for(const z of [8.947,10.54])T(10.9,3.31,z,.024,1.46,gray);
  for(let i=0;i<2;i++)for(const s of [-1,1])B(10.55-i*.643,.025,9.71+s*.188,.568,.02,.081,b.tint,s*.76);
  B(15.13,1.37,8.485,5.8,.764,.095,b.ink);
  sign(15.13,1.39,8.428,5.65,.719,'住院病区   2F   /   护士站  →',b.tint,white,pi);
}

export function buildWard(I,r,b,use){
  const {ctx}=I,G=ctx.grounds,TC=b.key==='tcm',U=fitout(ctx.THREE,I.root,b.short+' · 住院及综合治疗层');
  const {box:B,tube:T,beam,plant,sign,oval:O,turn}=U;
  U.root.position.y=rise;
      finishMedical(U.root,b.key+'ward');
  const points=[],obs=[],staff=[[],[],[]];
  const stop=(x,z,w,d,h=3.5)=>obs.push([x,z,w*.5+.18,d*.5+.18,0,h]);
  const seat=(x,z,v,a=0,s=false,h=0)=>I.person(x,z,v,a,s,h+rise);
  const point=(id,u,v,label,range=1.58)=>{
    const [x,z]=r.at(u,v);
    I.act(x-r.X,z-r.Z,label,()=>use(id),range,rise);
    points.push({id,x:u,z:v,label,r:range});
  };
  const title=TC?'2F · 调剂工坊与康复病区':'2F · 急诊观察及住院病区';
  const upper={key:b.key+'_2',branch:b,level:2,groundLevel:r,caption:title,title:b.short+' · '+title,
    X:r.X,Y:r.Y+rise,Z:r.Z,a:r.a,at:r.at,local:r.local,landing:r.landing,root:U.root,world:true,w:21,d:11,
    obs,layout:{points,spawn:[19.92,7.58,pi*1.5]},
    goto:(u,v,a=pi)=>{const [x,z]=r.at(u,v);G.place(x,r.Y+rise+.016,z,r.a+a);}};
  r.upper=upper;
  const kit=buildEmergency(ctx,{...U,stop,person:seat,tick:I.tick},'equipment');
  const {bed,computer,cart,curtain,basin,picture,seats,flat,monitor,bottle}=kit;
  const tile=TC?'#f5e6d3':'#dcebf2',wood=TC?'#865034':'#497997',panel=TC?'#dbc6a6':'#afcdda',trim=b.trim,tint=b.tint;
  // 开敞楼梯井与防护栏，最后一段为转弯平台。
  for(const [x,z,w,d] of [[0,(z0-11)*.5,42,11+z0],[(x0-21)*.5,(z0+11)*.5,x0+21,11-z0],[(x1+21)*.5,(z0+11)*.5,21-x1,11-z0]]){
    flat(x,.003,z,w,d,tile);
  }
  for(let j=-20;j<=20;j+=2)flat(j,.004,-1,.013,19,'#bcc6c5');
  for(let j=-10;j<=8;j+=2)flat(0,.004,j,41.8,.012,'#bdc6c9');
  for(let i=0;i<=14;i++)T(x0+L*i/14,0,z0,.027,1.08,wood,7);
  for(const h of [.49,1.083])B((x0+x1)/2,h,z0,L,.072,.071,wood);
  for(const h of [.49,1.083])B(x0,h,9.72,.07,.07,2.3,wood);
  stop((x0+x1)/2,z0,L,.116);stop(x0,9.72,.08,2.27);
  B(15.23,.28,8.56,4.93,.655,.092,panel);
  sign(15.23,.29,8.492,4.85,.624,'←  下楼  ·  门诊 1F',tint,white,pi);
  for(const [x,z,w,d] of [[-21,0,.18,22],[21,0,.18,22],[0,-10.8,42,.18],[0,10.82,42,.18]]){
    B(x,0,z,w,3.5,d,white);B(x,.02,z,w+.04,.145,d+.04,wood);
    B(x,.18,z,w+.045,.87,d+.045,panel);B(x,1.04,z,w+.12,.047,d+.12,trim);
    stop(x,z,w,d);
  }
  flat(0,3.471,0,42,22,TC?'#efdbc4':'#eef1ed');
  for(let i=-20;i<=20;i+=2){
    B(i,3.371,0,.055,.093,21.45,TC?wood:gray);
    for(let j=-9;j<=10;j+=4){
      flat(i+(!TC?.225:0),3.316,j,.65,1.64,gray);
      flat(i+(!TC?.225:0),3.309,j,.57,1.575,'#fffaec',1.38);
    }
  }
  for(const s of [-1,1]){
    flat(0,.014,.78+s*1.21,40,.11,tint);flat(0,.015,.78+s*1.353,40,.032,trim);
    flat(18.98+s*.68,.013,4.863,.083,6.4,tint);
    picture(20.84*s,3.274,-s*pi*.5,s);
  }
  const staffAt=(x,z,v,yaw=0)=>{staff[v].push([x,z,yaw]);stop(x,z,.31,.328);};
  function lintel(x,z,name,sub,c,w=4){
    B(x,2.392,z,w,.589,.182,c);
    for(const s of [-1,1]){
      T(x+s*w*.38,2.946,z,.017,.518,gray);
      sign(x,2.401,z+s*.104,w-.031,.554,name,c,white,s<0?pi:0,sub);
    }
  }
  function wall(x,z,w,d){
    stop(x,z,w,d);B(x,0,z,w,3.45,d,white);
    B(x,.02,z,w+.05,.145,d+.05,wood);B(x,.18,z,w+.04,.792,d+.04,panel);B(x,.972,z,w+.091,.086,d+.091,trim);
    B(x,3.12,z,w+.08,.24,d+.08,wood);
  }
  // 西端留抢救室，另设观察床、留陪护位和中央仪器区。
  const rooms=TC?[
    [-21,-12,'急诊留观','OBSERVATION',red],[-12,1,'康复病房','REHABILITATION',tint],[1,12,'调剂与煎药','HERBAL DISPENSARY',wood],[12,21,'病房  202','WARD  202',tint]
  ]:[
    [-21,-9,'急诊抢救','RESUSCITATION',red],[-9,0,'输液观察','INFUSION',tint],[0,11,'监护病房','MONITORED CARE',tint],[11,21,'病房  202','WARD 202',tint]
  ];
  for(const [l,h,n,sub,c] of rooms){
    const x=(l+h)/2,w=(h-l)/2,door=1.55;
    if(l>-21)wall(l,-6.05,.18,9.42);
    for(const s of [-1,1]){
      const u=x+s*(w+door)*.5;
      wall(u,-1.42,w-door,.192);B(x+s*door,0,-1.411,.142,2.38,.24,c);
      B(u,1.264,-1.304,w-door-.39,.82,.078,TC?'#b9cac4':'#8bafbe');
      for(let j=-1;j<2;j++)B(u+j*(w-door)*.245,1.305,-1.252,.054,.841,.061,white);
      B(u,1.19,-1.287,w-door-.3,.108,.194,wood);
      B(x+s*(door+.59),.15,-1.223,1.15,2.158,.05,panel);
      B(x+s*(door+.39),1.18,-1.173,.326,.814,.044,gray);
    }
    lintel(x,-1.43,n,sub,c,3.61);
    flat(x,.016,-1.454,2.87,.213,c);
  }
  // 床边急救设备、可调无影灯、双臂吊塔、转运车与医嘱工作站。
  function surgicalLight(x,z){
    T(x,2.939,z,.072,.49,gray);
    T(x,3.264,z,.242,.148,white,16);
    beam(x,2.98,z,x+.631,2.825,z+.664,.067,gray);
    beam(x+.631,2.825,z+.664,x+.18,2.496,z+1.15,.069,white);
    T(x+.18,2.282,z+1.15,.514,.203,white,22);
    T(x+.18,2.269,z+1.15,.453,.029,gray,24);
    for(let k=0;k<8;k++)O(x+.18+.32*Math.cos(k*pi/4),2.255,z+1.15+.32*Math.sin(k*pi/4),.094,.039,.094,'#fff8d1',9);
    T(x+.18,2.091,z+1.15,.039,.213,tint,12);
  }
  const acuteX=TC?-18.9:-18.2;
  bed(acuteX,-9.088,'01',true);bed(acuteX+3.52,-9.088,'02',true);
  surgicalLight(acuteX,-9.409);curtain(acuteX+1.84,-8.76,3.648);
  cart(acuteX+1.094,-6.807,true);cart(acuteX+4.64,-7.137,true);
  staffAt(acuteX-1.46,-7.51,2,.761);
  staffAt(acuteX+4.955,-8.91,0,-1.257);
  lintel(acuteX+1.741,-6.22,'监护区   01 — 02','MONITORING',red,3.391);
  point('triage',acuteX,-6.328,'急诊处置 · 伤者交接');
  point('observe',acuteX+3.48,-6.15,'急诊留观');
  basin(-19.984,-3.137);point('wash',-19.93,-2.121,'洗手');
  if(TC){
    for(const x of [-9.936,-4.167]){bed(x,-9.15,x<-7?'11':'12');curtain(x+1.78,-8.42,3.5);}
    picture(-6.748,-10.642,0,4);picture(-1.365,-10.642,0,5);
    for(const x of [-9,-7.669]){
      for(const z of [-6.298,-3.402]){T(x,0,z,.052,.9,gray);T(x,0,z,.175,.067,wood);}
      B(x,.85,-4.851,.093,.083,3.075,wood);
    }
    B(-8.34,.007,-4.85,1.89,.045,3.197,'#accca7');staffAt(-9.672,-4.153,0,1.327);
    point('rehab',-8.332,-4.461,'步行训练 · 康复室');
    seats(-1.342,-6.006,4,false,2);cart(-2.392,-8.527);
    point('visit',-1.335,-4.881,'康复病房 · 探视');
    for(const x of [3.628,9.389]){
      B(x,.04,-9.962,4.266,2.787,.834,wood);stop(x,-9.962,4.266,.834);
      for(let i=-3;i<=3;i++)for(let j=0;j<7;j++){
        const u=x+.59*i,h=.122+.374*j;
        B(u,h,-9.53,.562,.342,.074,(i+j)%2?'#915531':'#b56d42');
        sign(u,h+.139,-9.481,.307,.136,['当归','白芍','陈皮','薄荷','甘草','茯苓','桂花'][(i+j+7)%7],white,wood);
        B(u,h+.055,-9.464,.123,.052,.056,trim);
      }
      B(x,.02,-6.35,4.08,.868,1.27,panel);B(x,.88,-6.35,4.216,.094,1.353,wood);
      stop(x,-6.35,4.2,1.31);staffAt(x-.53,-7.741,1);
      for(let k=-1;k<2;k++){
        const u=x+k*1.166;
        turn(u,.98,-6.34,[[.171,0,ink],[.289,.139,tint],[.273,.312,tint],[.203,.379,wood],[.235,.419,trim],[.233,.45,wood],[0,.451,ink]],18);
        T(u,1.415,-6.34,.061,.072,wood);beam(u-.216,1.158,-6.34,u-.369,1.332,-6.34,.055,wood);
        beam(u+.219,1.185,-6.34,u+.391,1.267,-6.34,.036,trim);beam(u+.391,1.267,-6.34,u+.219,1.349,-6.34,.034,trim);
        T(u,2.761,-6.34,.219,.362,'#ffe3ad',8);T(u,3.1,-6.34,.029,.38,wood,8);
      }
    }
    point('herbs',3.598,-5.012,'调剂台 · 辨认药材');
    point('tea',9.384,-5.012,'体验煎茶');
    lintel(6.46,-8.954,'本草调剂工坊','DISPENSARY',wood,4.48);
    for(let i=0;i<13;i++)B(6.418+.07*i,.047,-9.995,.042,3.3,.16,wood);
  }else{
    seats(-4.549,-9.25,5,true,2);seats(-4.549,-6.93,5,true,4);
    seats(-4.549,-4.68,5,true,0);staffAt(-8.221,-6.533,1,.951);
    monitor(-4.832,1.729,-10.566);cart(-7.78,-3.16);
    point('observe',-4.486,-3.481,'输液区 · 按医嘱输液');
    for(const x of [2.071,5.521,8.923]){
      bed(x,-9.117,'0'+(x<4?3:x>7?5:4),true);
      if(x<8)curtain(x+1.637,-8.467,3.822);
    }
    cart(2.993,-6.241);staffAt(8.231,-6.026,1,-1.164);
    point('rest',5.525,-6.761,'监护病房 · 住院休息');
    picture(10.872,-5.828,-pi/2,3);
    seats(8.724,-3.487,4,false,1);
    point('visit',8.52,-2.41,'病房探视');
    // 急救区的升降吊塔。
    B(-10.653,1.843,-8.443,.43,1.546,.43,white);
    B(-10.653,1.6,-8.443,1.14,.872,.639,gray);
    monitor(-10.653,1.842,-8.097);
    for(let j=0;j<4;j++)B(-11.101+j*.29,1.692,-8.09,.138,.065,.112,j%2?mint:red);
    stop(-10.653,-8.443,1.15,.76);
  }
  for(const x of [14.396,18.622])bed(x,-9.07,x<16?'21':'22');
  curtain(16.634,-8.706,3.187);picture(20.817,-6.61,-pi/2,1);
  cart(13.294,-5.618);staffAt(14.012,-5.687,0,-.651);
  point('rest',18.621,-6.652,'202 病房 · 住院休息');
  point('visit',14.953,-6.633,'202 病房 · 探视');

  // 走廊内侧的患者服务岛、护士站与陪护休息区。
  const hub=TC?-3.26:2.06;
  B(hub,.045,4.782,5.4,.936,.919,panel);
  B(hub,.935,4.782,5.623,.088,1.019,white);stop(hub,4.782,5.6,1.016);
  for(const a of [-1,1]){
    sign(hub,.247,4.782+a*.469,2.893,.522,'护士站  ·  入院登记',tint,white,a<0?pi:0);
    computer(hub+1.381*a,1.031,4.782);bottle(hub+.731*a,1.03,4.807);
    staffAt(hub+a,3.829,a<0?0:1);plant(hub+a*3.494,.02,4.824,.986);
    stop(hub+a*3.494,4.824,.771,.774);
  }
  lintel(hub,4.795,'2F  ·  护士站','NURSE STATION',tint,4.675);
  point('nurse',hub,6.12,'护士站 · 入院登记');
  point('help',hub,2.762,'二楼导诊');
  point('stairs',19.931,7.496,'返回门诊 · 楼梯指引',1.37);
  for(let i=0;i<3;i++){
    const x=-18.091+i*4.391;
    seats(x,4.033,4,false,(i+1)%4);seats(x,6.558,4,false,i);
    picture(x,10.697,pi,4+i);
    plant(x-1.724,.02,5.187);stop(x-1.724,5.18,.718,.697);
  }
  point('lounge',-13.659,7.739,'陪护休息区');
  const x=TC?6.332:10.296;
  if(TC){
    B(x,.01,5.099,6.931,.303,1.285,wood);stop(x,5.099,6.932,1.286);
    for(let j=-6;j<=6;j++){
      const u=x+j*.502;
      T(u,.317,5.091,.243,.323,'#98694c',10);
      for(let k=0;k<6;k++)O(u+.159*Math.sin(2.33*k),.866+.052*k,5.091+.152*Math.cos(k*2.33),.126,.193+k*.036,.121,['#397c5d','#73ae65','#2f6247'][k%3],7);
    }
    for(const s of [-1,1])T(x+3.517*s,0,5.1,.147,3.428,wood);
    for(let j=0;j<32;j++){
      const ring=k=>[x+1.253*Math.sin(k*pi/16),1.828+1.253*Math.cos(k*pi/16),5.131];
      beam(...ring(j),...ring(j+1),.072,wood,8);
    }
    point('garden',x,6.64,'本草园 · 休息');
  }else{
    for(const k of [-1,1]){
      const u=x+k*1.353;
      B(u,.051,5.3,2.062,.134,2.87,panel);
      for(const s of [-1,1]){
        T(u+s*.58,.187,4.293,.041,1.219,gray);B(u+s*.58,1.063,4.636,.078,.066,.873,ink);
      }
      B(u,1.257,4.281,1.138,.452,.147,ink);sign(u,1.277,4.367,1.013,.394,'康复训练',tint,white);
      B(u,.19,5.486,1.218,.03,2.198,gray);
      stop(u,4.284,1.247,.34);
    }
    staffAt(x+2.943,5.105,2,-1.59);
    point('rehab',x+1.353,5.817,'步行训练 · 康复区');
  }
  lintel(14.394,4.295,TC?'← 护士站  ·  煎药室 ↑':'← 护士站  ·  病房 ↑','WARD  /  NURSE STATION',tint,4.431);
  medicalStaff(ctx.THREE,U.root,staff);
  kit.finish();U.flush();
  let walkers;
  I.tick((dt,time)=>{
    const p=ctx.__P,cam=ctx.camera.position;
    U.root.visible=Math.abs(cam.x-r.X)<45&&Math.abs(cam.z-r.Z)<45&&Math.abs(cam.y-upper.Y)<13||
      p&&r.contains(p.x,p.z,6)&&p.y>r.Y+.43&&p.y<upper.Y+5;
    if(!U.root.visible||Math.abs(cam.y-upper.Y)>4.02)return;
    walkers??=makeFolk(ctx.THREE).crowd(U.root,[{x:-10,y:.018,z:.34,v:TC?2:4,ry:0},{x:8,y:.018,z:1.22,v:TC?10:6,ry:pi}],'walk');
    const [px,pz]=r.local(p.x,p.z);
    for(let i=0;i<2;i++){
      const a=time*(i?.146:.159)+i*3.07,u=Math.cos(a),x=(i?9:-9)+7.59*Math.sin(a),v=(i?1.36:.25)+.24*u;
      // 两条错开的巡视路线，擦肩时给玩家留出走廊。
      const avoid=Math.max(0,1-Math.abs(x-px)*.58)*Math.max(0,.96-Math.abs(v-pz));
      const z=Math.max(-.68,Math.min(2.43,v+(pz<v?avoid:-avoid)));
      walkers.set(i,x,.018,z,Math.atan2(7.59*u,-.24*Math.sin(a)),1,Math.sin(time*7.7)*Math.abs(u));
    }
  });
}
