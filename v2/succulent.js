// 多肉植物区。地图坐标取片区中心，顺原等高线错开两馆，海螺馆约 730㎡。
import {streetscape,bollard} from './foreshore.js?v=1012';
import {palm} from './native_grove.js?v=1012';
import {winding} from './garden_trail.js?v=1012';
import {terrace} from './hillside.js?v=1012';
import {shell,glazing} from './succulent_house.js?v=1012';
import {cacti} from './cactus_bed.js?v=1012';

const upper=134.55,lower=130.97;
const {abs,cos,sin,PI,min,max}=Math;
export const desertGarden={
  dx:0,dz:17.7,w:18,d:19,
  garden:{
    y:upper,spot:[-1.23,6.35],
    clear:(x,z)=>((x/18)**2+(z/16.8)**2<1||((x+27)/12.7)**2+((z-4.6)/11.5)**2<1||
      (z>10&&z<26&&x>-41&&x<14)||(z>21&&z<36&&abs(x)<11)||(x>=-46&&x<4&&z>33&&z<41)||(x>=-50&&x<-39&&z>12&&z<21)),
    install(ctx,s){
      streetscape(ctx,{id:'desert',title:'多肉植物区 · 海螺与扇贝',at:[s.x,s.z,0],radius:51,horizon:1520,labels:10,near:115,build});
    }
  }
};
function build(k){
  const {q,fine,sign,land,stop,world,ctx}=k,plants=cacti(k),{bed,rosette,bulb,prickly,giant}=plants;
  const {glass,finish}=glazing(k);
  shell(k,glass,0,upper,0,15.87,14.55);
  shell(k,glass,-27.4,lower,4.6,10.45,9.74,true);
  finish();
  const {front}=paving(k);
  const label=(x,y,z,str,latin,w=1.66)=>{
    for(const u of [-.37,.37])fine.pole(x+u*w,y+.49,z,.043,.98,'#675039',.18,6);
    fine.box(x,y+.978,z,w+.08,.51,.12,'#765738',.24);
    sign(x,y+.978,z+.071,w,.448,str,latin,'#25574c','#fff1c6',0);
    stop(x,z,w,.11,y-.4,y+1.13);
  };
  bed(-6.58,upper,3.04,4.65,4.57,1.21,'gold',4);
  bed(6.79,upper,1.6,4.52,5.06,.75,'column',2);
  bed(-6.99,upper,-7.14,4.65,2.87,.86,'wild',1);
  bed(2.23,upper,-8.56,5.91,3.11,.74,'flower',1);
  label(-3.56,upper,6.66,'金琥 · 观察点','Echinocactus grusonii',2.47);
  label(4.52,upper,6.2,'武伦柱','Pachycereus pringlei');
  label(1.4,upper,-5.2,'仙人球花展','Cactaceae');
  for(let j=0;j<10;j++){
    const a=(j-5.35)*.26,x=13.09*sin(a),z=-12.53*cos(a),r=1.175+.45*cos(j);
    q.orb(x,upper+r*.62,z,r*1.42,r*1.16,1.07,['#a56d51','#bf8454','#e1a372','#a56c46'][j%4],.12,0,-a);
    if(j%2)giant(x,upper+r*.76,z,3.1+1.77*cos(j),.177,j);
    else prickly(x,upper+r*1.47,z,1.75,j);
    stop(x,z,r*2.4,1.94,upper-1,upper+4);
  }
  // 扇贝馆的岛形石台、分色莲座和独立盆栽。
  bed(-27.4,lower,3.56,3.7,3.06,.54,'rose',1);
  label(-27.4,lower,6.55,'莲座多肉','Echeveria');
  for(let j=-8;j<=8;j++){
    const a=j*PI/10,x=-27.4+8.52*sin(a),z=4.6-8.04*cos(a);
    for(const u of [-.8,.8]){
      q.box(x+u*cos(a),lower+.41,z+u*sin(a),.27,.82,.97,'#b07952',.19,-a);
      for(let i=1;i<5;i++)fine.box(x+u*cos(a),lower+i*.158,z+u*sin(a),.29,.033,.99,'#c79b72',.19,-a);
    }
    q.box(x,lower+.868,z,2.56,.159,1.43,'#fff9d8',.25,-a);
    stop(x,z,1.27+1.18*abs(cos(a)),1.27+1.18*abs(sin(a)),lower-1,lower+2);
    for(let i=0;i<8;i++){
      const dx=(i%4-1.54)*.579,dz=i<4?-.294:.295,u=x+dx*cos(a)-dz*sin(a),v=z+dx*sin(a)+dz*cos(a);
      fine.pole(u,lower+1.087,v,.141,.264,['#a44726','#ac5938','#3f8887','#c88956'][(i+j+8)%4],.13,9,.213);
      fine.pole(u,lower+1.23,v,.23,.074,'#de8051',.18,9);
      fine.pole(u,lower+1.27,v,.184,.024,'#7c4e34',.18,9);
      if(i%3)rosette(u,lower+1.265,v,.322,i+j+8);
      else bulb(u,lower+1.377,v,.171,.165+.08*cos(j),0,'#659652');
    }
  }
  label(-21.4,lower,8.93,'十二卷与景天','Haworthia');
  landscape(k,front,plants);
  plants.finish();
  // 游路上的石刻，后方保留旱生植物露天展床。
  const y=land(7.96,25.1);
  for(let i=0;i<13;i++){
    let x=6.17+i*.56,z=22.1+1.36*cos(3*i),base=land(x,z);
    q.orb(x,base+.27,z,1.1,.917,1.32,i%2?'#e3b076':'#ad744a',.14,0,i*.8);
    if(i%3)giant(x,base+.53,z,3.87+1.54*sin(i*.86),.167,i);
    else prickly(x,base+.59,z,2,i);
    stop(x,z,1.6,1.58,base-.6,base+6);
  }
  q.orb(8.17,y+1.03,25,4.06,1.53,1.36,'#c39c69',.15,1,.055,.054,-.06);
  q.orb(8.52,y+.73,25.86,3.3,1.58,.67,'#d8ba8c',.19,1);
  stop(8.26,25,7.42,2.94,y-1,y+3);
  sign(8.42,y+1.42,26.54,4.77,1.02,'多肉植物区','',null,'#8f2e21',0,(c,w,h)=>{
    c.font='bold 92px KaiTi,serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#ffe5be';c.fillText('多肉植物区',w/2,h/2+5,w*.98);
    c.fillStyle='#a34034';c.fillText('多肉植物区',w/2,h/2,w*.98);
  });
  for(let i=0;i<8;i++){
    const x=4.76+i*1.013,z=26.241+.253*sin(i),Y=land(x,z);
    q.orb(x,Y+.18,z,.71,.456,.674,'#b08362',.18,0,i);
    rosette(x,Y+.57,z,.67,i);
  }
  const path=[-29,-27,-22,-17,-12,-8,-4,0,3].map(x=>[...world(x,17.86),front.height(x,17.86)]);
  ctx.streetRhythm?.promenade(38,path,.64,7,7,19);
}
function paving(k){
  const {q,fine,land,floors}=k;
  function pave(X,Z,f,part){
    const t=terrace(X,Z,land,f,.081);
    floors.push(t.height);
    t.faces((p,i,j)=>q.face(p,(i+j)%2===0?'#e5c79d':'#dfc096',.22));
    function edge(p){
      for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i];
        q.face([a,b,[b[0],b[1]-5.61,b[2]],[a[0],a[1]-5.61,a[2]]],'#b5926b',.11);
        q.beam(a,b,.118,'#eed6a7',.22);
      }
    }
    if(part){
      for(const j of [0,Z.length-1]){
        const seg=t.node[j];
        edge(seg.filter(p=>p[0]<=(j?-3.4:-2.94)));
        edge(seg.filter(p=>p[0]>=(j?3.4:2.94)));
      }
    }
    for(const i of [0,X.length-1])edge(t.node.map(a=>a[i]));
    return t;
  }
  const height=x=>min(upper,max(lower,upper+(x+4.25)*(upper-lower)/18.5));
  winding(k,[[-44.6,35.7],[-42,36.4],[-39,36.8],[-36,37.7],[-33,38],[-30,38.65],[-27,38],[-24,36.65],[-21,35.64],[-18,35.4],[-15,35.8],[-12,36.6],[-10,37.1],[-7,37.53],[-5,37],[-3.4,36.6],[-2,36.6],[0,36.6],[2,36.6],[3.4,36.6]],3.2);
  const X=[-49.3,-47,-45,-43,-41,-39,-37,-35,-33,-31,-29,-27.4,-25,-22.75,-21,-19,-17,-15,-13,-11,-9,-7,-5,-4.25,-3.4,-2,0,2,3.4,5,7,9,11,13];
  const front=pave(X,[13.46,14.48,15.68,17.08,18.45,19.43,20.21],x=>x<-33?lower+(lower-127.14)*(x+33)/10:height(x),true);
  const walk=pave([-3.4,-2.93,-1.5,0,1.5,2.93,3.4],[20.21,21.4,23,25,27,29,31,33,35],
    (x,z)=>upper-(z-20.21)*.196,false);
  for(const x of [-37,-32,-25,-20,-14,-8,-4.7,4.7,10.3]){
    const h=front.height(x,19.82);
    bollard(k,x,h,19.82);
    if(h-land(x,19.82)>.62){
      for(let i=0;i<5;i++){
        const u=x+.74*i-1.52,v=20.9+.21*sin(i),y=land(u,v);
        q.orb(u,y+.35,v,1.11,.92+abs(cos(i)),1.14,['#ba8759','#9f7857','#357047','#578651','#b48b5a'][i],.18,1,i*.33);
      }
    }
  }
  for(const x of [-3,3])for(const v of [22,27,32])bollard(k,x,walk.height(x,v),v);
  return {front};
}

function landscape(k,front,plants){
  const {q,fine,land,stop}=k,{rosette}=plants;
  // 用散铺卵石和剑叶围边，局部在坡脚做分层种植。
  const stone=(u,v,h,n)=>{
    const y=land(u,v);
    for(let j=0;j<4;j++){
      const t=j*2.41+n,x=u+cos(t)*.89,z=v+sin(t)*.82;
      const r=.68+.25*cos(t*3);
      q.orb(x,y+h*.36,z,r*1.31,h*(.6+.17*sin(t)),r*1.34,['#bc8b63','#c89666','#ab8056','#d9af7c'][(j+n)%4],.17,0,t,.32*sin(t));
      if(j%2)rosette(x,y+h*.8,z,.88+.26*sin(u+j),n%2);
    }
  };
  for(let j=0;j<16;j++){
    const a=2.9+j*.315,x=17.34*cos(a),z=16.72*sin(a);
    const h=land(x,z);
    if(j%3===0||j>12)palm(q,x,h-.34,z,8.6+3.3*cos(j*2.2),j*.64,true);
    if(j%3!==1)stone(x,z,2.4+.96*sin(j),j);
    if(j>3&&j<11)for(let b=0;b<4;b++){
      const u=x+1.35*b-1.5,v=z+.92*sin(b*2.3),y=land(u,v),H=4+.7*b+2.22*cos(j);
      q.pole(u,y+H*.43,v,.162,H*.86,'#714934',.08,7,.09);
      for(let r=0;r<4;r++)q.orb(u+cos(r*2.32)*1.2,y+H+(r%2)*1.83,v+sin(r*2.32)*1.08,2.48,2.51,2.05,['#347551','#276348','#54883e','#85ac43'][r],.153,0,r);
    }
  }
  for(const j of [5,6]){
    const x=-37+3.64*j;
    stone(x,10.87+1.26*sin(j),1.94+.76*cos(j),j+6);
    palm(q,x,land(x,10.87)-.38,10.87,6.7+(j%3)*1.59,j,true);
  }
  for(let j=0;j<7;j++){
    const x=-38+4.64*j,z=32.35+sin(j)*.93,y=land(x,z);
    if(j%3===1)palm(q,x,y-.2,z,5.5+.84*sin(j),j,true);
    else{
      for(let l=0;l<5;l++){
        fine.box(x,y+.434,z+.135*l,2.77,.106,.118,'#b76432',.22);
        if(l<3)fine.box(x,y+.68+l*.152,z,2.77,.12,.092,'#b76432',.2);
      }
      for(const d of [-.9,.9])q.box(x+d,y+.155,z+.28,.22,.47,.493,'#665042',.18);
      stop(x,z+.25,2.62,.64,y-.3,y+.89);
    }
  }
  for(let j=0;j<15;j++){
    const a=j*.49,x=9.37+4.21*sin(a),z=24.63-3.65*cos(a);
    if(j>=4&&j<10)continue;
    stone(x,z,.97,j);
  }
  for(let j=0;j<8;j++){
    const x=-7.2-2.47*j,z=24.15+sin(j)*1.53,y=land(x,z);
    stone(x,z,1.66+.45*sin(j),j);
    if(j===2||j===4||j===7)palm(q,x,y-.43,z,9.7+2*sin(j),j*53,true);
  }
  // 临空侧短栏、收边和泄水槽，南面留出正门的无障碍坡道。
  for(const [a,b,z] of [[-33,-4,20.07],[-23.6,-4,13.62],[4,12.96,20.07],[3.9,12.96,13.62]]){
    const n=Math.ceil((b-a)/1.69);
    let prev;
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n,y=front.height(x,z);
      q.pole(x,y+.45,z,.057,.94,'#684432',.25,7);
      if(prev)for(const h of [.29,.57,.92]){
        q.beam([prev[0],prev[1]+h,z],[x,y+h,z],h===.92?.083:.032,h>.9?'#a7673e':'#fdd592',.31);
      }
      prev=[x,y];stop(x,z,(b-a)/n,.05,y-.5,y+1);
    }
  }
}
