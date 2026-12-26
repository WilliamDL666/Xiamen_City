// 各门前落客坪按门槛本地坐标建模，弯道出口接回原街边。中间保留无障碍过街线。
import {facadeAt} from './hotel_facades.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
const courts={
  kempinski:{width:29,depth:10.6,road:18.36,slope:.044,turn:19,dark:'#243657',stone:['#dbba91','#d7b089','#dbb693'],metal:'#ebb15c',flower:'#d82b55'},
  panji:{width:22,depth:7,road:43.7,slope:.17,turn:14,dark:'#502738',stone:['#ca9f79','#e4c099','#d0a67b'],metal:'#da9946',flower:'#f4a74e'},
  westin:{width:23,depth:7.24,road:25.08,slope:.006,turn:16,dark:'#183959',stone:['#abbbc3','#a7b0bc','#acbfcd'],metal:'#accdd6',flower:'#9084d4'},
  sheraton:{width:11,depth:6.83,road:15.04,slope:.15,turn:6,dark:'#184238',stone:['#ddc49b','#dbc59e','#dbc29c'],metal:'#ebb455',flower:'#fa7778'}
};
export function hotelCourt(ctx,parent,id,Y,world,local){
  facadeAt(ctx,parent,id);
  const site=courts[id];if(!site)return;
  const T=ctx.THREE,{width:w,depth:d,turn,road,slope,dark,stone,metal,flower}=site;
  const k=fitout(T,parent,'酒店落客区 · '+id),{box:b,beam,tube:t,oval:o,panel,sign}=k;
  const grand=id==='kempinski',modern=id==='westin',green=id==='sheraton',gallery=id==='panji';
  const start=grand?30:0,F=grand?.036:-.03,R=grand?.019:-.097,ivory='#fff5d4';
  k.root.position.z=start;
  const far=fitout(T,parent,'远景落客道 · '+id);
  far.root.position.z=start;
  far.box(0,F+.024,d*.5,w*2,.131,d,stone[1]);
  far.box(0,F+.154,d*.5,grand?5.93:4.07,.051,d,grand?'#a54a36':dark);
  for(const j of [-1,1])for(const n of [1,2]){
    const x=j*(n===1?.56:.89)*w,len=n===1?w*.29:w*.164;
    far.box(x,F+.16,d-1.08,len,.55,.94,dark);
    far.box(x,F+.71,d-1.08,len-.13,.39,.78,'#367853');
  }
  for(let i=-4;i<=4;i++)far.box(i*.451,R+.167,d+2.33,.24,.052,3.39,ivory);
  const solids=[],block=(x,z,w,d)=>solids.push([x,z,w*.5,d*.5]);
  // 石材面层。镶边与地灯从门廊接到落客道。
  b(0,F-.25,d/2,2*w,.235,d,'#8f8170');
  const rows=grand?9:6,wd=2*w/Math.round(w*1.28),dep=d/rows;
  for(let j=0;j<rows;j++)for(let i=0;i<Math.round(w*1.28);i++){
    const x=-w+wd*(i+.5);
    b(x,F-.02,(j+.5)*dep,wd-.014,.02,dep-.014,stone[(j+i*i+2*i)%3]);
  }
  for(const j of [-1,1]){
    for(const x of [grand?3.31:2.43,grand?11.51:5.31,w-.33]){
      b(j*x,F+.004,d/2,.147,.013,d-.03,dark);
      b(j*(x+.01),F+.018,d/2,.043,.005,d-.03,metal);
    }
    for(const z of [.35,d-.51]){
      const off=grand?3.48:5.38;
      b(j*(w+off)*.5,F+.005,z,w-off,.011,.151,dark);
      b(j*(w+off)*.5,F+.017,z,w-off,.007,.047,metal);
    }
    for(let n=0;n<5;n++){
      const x=(grand?3.18:2.59)*j,z=n*.97+d-1.01;
      if(!grand&&z<5)continue;
      t(x,F+.003,z,.122,.009,dark,12);t(x,F+.013,z,.088,.015,'#fff098',12);
    }
  }
  const path=(x,z)=>world(x,z+start);
  const ring=[[-w,.01],[w,.01],[w,d+.26],[-w,d+.26]].map(([x,z])=>path(x,z));
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  ctx.plazas?.push({rings:[ring],ch:'foot',clear:true,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
  // 一车道弧形匝口。磐基东侧接斜街，西侧绕过相邻楼。
  const cz=d+2.33,half=2.287,points=[];
  for(const j of [-1,1]){
    const end=gallery?(j===1?22:-10):j*(turn+4.43),endZ=gallery&&j===1?34.19:road+slope*end;
    const a=[[end,endZ],[end,endZ-.92]];
    if(endZ-cz>9)a.push([end,cz+6.18]);
    if(gallery&&j<0)a.push([-10.31,cz+4.36],[-10.01,cz+1.35],[-7.5,cz]);
    else a.push([j*(turn+3.16),cz+1.04],[j*turn,cz]);
    if(j===1)a.reverse();
    points.push(...a);if(j===-1)points.push([0,cz]);
  }
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,R,z)));
  const strips=Math.ceil(curve.getLength()/.91);
  let prev;
  for(let i=0;i<=strips;i++){
    const f=i/strips,p=curve.getPointAt(f),a=curve.getTangentAt(f);
    // 道口最后两米降到道路标高。
    const edge=Math.min(1,Math.min(i,strips-i)*.43);
    const y=R-(grand?.017:.076)*(1-edge);
    const at=(u,v)=>[p.x+a.z*u,y+v,p.z-a.x*u];
    if(i){
      const strip=(x,x2,dy,color)=>panel([prev(x,dy),at(x,dy),at(x2,dy),prev(x2,dy)],color);
      strip(-half,half,0,modern?'#536073':'#585765');
      far.panel([prev(-half,.152),at(-half,.152),at(half,.152),prev(half,.152)],'#585765');
      for(const j of [-1,1]){
        strip(j*2.21,j*2.28,.003,'#c1b6a0');
        strip(j*1.99,j*2.06,.009,j===1?'#ebba63':ivory);
      }
    }
    prev=at;
  }
  // 恢复落客道内侧的低沿、斑马线及单向引导符号。
  for(const j of [-1,1]){
    const n=Math.floor((turn-2.15)/1.1);
    for(let i=0;i<n;i++)b(j*(2.69+i*1.1),R-.014,d+.06,1.08,F-R+.031,.23,i%3?stone[0]:'#bca689');
    const x=(green?4.51:grand?10.31:6.24)*j;
    b(x,R+.018,cz,2.31,.019,.123,ivory);
    for(const q of [-1,1])b(x-.847,R+.017,cz+q*.207,.842,.018,.116,ivory,-q*.52);
  }
  for(let i=-4;i<=4;i++)b(i*.451,R+.018,cz,.24,.012,3.39,'#e8e4d5');
  function post(x,z){
    t(x,F,z,.163,.084,dark,10);
    t(x,F+.076,z,.088,.632,dark,10);
    t(x,F+.69,z,.103,.149,ivory,10);
    t(x,F+.825,z,.116,.049,metal,10);
    block(x,z,.26,.26);
  }
  function boxGarden(x,z,len){
    b(x,F,z,len,.34,.92,dark);b(x,F+.31,z,len+.108,.083,1.02,metal);
    b(x,F+.39,z,len-.11,.024,.86,'#4d392c');
    for(let i=0;i<Math.round(len*3.4);i++){
      const u=x-len*.5+.18+i*.282;
      o(u,F+.53,z,.24,.221,.336,i%2?'#1f6d43':'#35814f',7);
      for(let j=-1;j<=1;j++){
        const p=u+j*.093,v=z+.19*Math.cos(i+j);
        o(p,F+.72-.05*(i%2),v,.089,.107,.088,(j+i)%5?flower:ivory,6);
      }
    }
    block(x,z,len+.13,1);
  }
  function marker(x,z){
    b(x,F,z,1.066,.129,.673,dark);
    b(x,F+.121,z,.929,1.32,.262,metal);
    b(x,F+.22,z,.837,1.33,.299,dark);
    sign(x,F+.99,z+.164,.75,.384,'落客区',dark,ivory,0,'DROP OFF');
    sign(x,F+.654,z+.164,.764,.246,'即停即走',dark,ivory);
    b(x,F+1.53,z,.88,.061,.328,metal);
    block(x,z,1.06,.65);
  }
  for(const j of [-1,1]){
    for(const a of (grand?[4.32,8.72,14.41]:[2.89,5.4]))post(a*j,d-.46);
    boxGarden(j*(grand?14.28:7.68),d-1.16,grand?5.71:3.39);
    if(grand||modern||gallery)boxGarden(j*(w-3.83),2.76,5.81);
    if(!grand){
      // 双侧礼宾绳，给门口保留 5 米净宽。
      const x=j*2.88;
      t(x,F+.041,4.31,.109,.871,metal,9);
      o(x,F+.919,4.31,.101,.105,.101,metal);
      beam(x,F+.803,4.31,x,F+.58,(4.31+d-.46)/2,.033,modern?'#47789f':'#a13b51');
      beam(x,F+.58,(4.31+d-.46)/2,x,F+.739,d-.46,.033,modern?'#47789f':'#a13b51');
      block(x,4.31,.21,.21);
    }
  }
  marker(grand?6.18:4.32,d-.75);
  // 为迎宾牌和路沿灯登记碰撞，不改变原门柱及自动门判定。
  const [X,Z]=path(0,0);
  (ctx.blockers??=[]).push((u,v,y)=>{
    if(y-Y>2.26||y-Y<-1||Math.abs(u-X)>w+14||Math.abs(v-Z)>w+14)return false;
    const [x,q]=local(u,v),z=q-start;
    return z>=0&&z<=d&&solids.some(([a,b,w,h])=>Math.abs(x-a)<w+.09&&Math.abs(z-b)<h+.09);
  });
  ctx.surfaces.push((u,v,y)=>{
    if(y-Y>2.28||y-Y<-.98||Math.abs(u-X)>w+14||Math.abs(v-Z)>w+14)return null;
    const [x,q]=local(u,v),z=q-start;
    if(z>.03&&z<=d&&Math.abs(x)<w)return Y+F+.006;
    if(z>d&&z<=d+4.66&&Math.abs(x)<turn)return Y+R+.022;
    return null;
  });
  const g=k.flush(),fg=far.flush();
  ctx.onFrame.push(()=>{
    const c=ctx.camera.position,n=ctx.U.uNight.value,ds=(c.x-X)**2+(c.y-Y)**2+(c.z-Z)**2;
    g.visible=ds<116**2;
    fg.visible=ds>=116**2&&ds<476**2;
    if(g.visible||fg.visible)(g.visible?g:fg).children[0].material.color.setRGB(1-.51*n,1-.45*n,1-.37*n);
  });
}
