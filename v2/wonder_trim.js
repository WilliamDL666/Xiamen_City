// 花灯、路饰和铺地。每种花器、灯具和花丛通过同一组实例重复利用。
import {PI,TAU,sin,cos,gold,pearl,navy,ice,range,hash,star,heart,arc} from './wonder_kit.js?v=1012';
export const gilt='#d98742',sun='#ffe5a3',light='#fff7bd',leaf='#207761',pine='#154e59';
export function badge(b,x,y,z,r,hue=gold,points=5){
  if(b.far){
    b.relief(x,y,z,points?star(r,points):heart(r),r*.15,hue,.82);return
  }
  const shape=(R)=>points?star(R,points,points===4?.34:.52):heart(R);
  b.relief(x,y,z,shape(r),r*.21,gilt,.28,navy);
  b.relief(x,y,z+.035*r,shape(.92*r),r*.2,hue,.6);
  b.relief(x,y,z+.12*r,shape(.66*r),r*.09,light,1.12);
  b.glow(x,y,z+r*.26,3.7*r,hue,.72)
}
export function lamp(b,x,y,z,r,body='#ee4f36'){
  if(b.far){
    b.orb(x,y,z,r,1.12*r,r,body,8,.78);b.tube(x,y-1.85*r,z,.147*r,.83*r,gold,5,1,.5);return
  }
  b.at(x,y,z,0,r,()=>{
    b.turn(0,0,0,[[0,-1.12,gold],[.45,-1.1,gold],[.58,-.93,body],[.92,-.69,body],[1,0,body,1.24],
      [.91,.64,body],[.56,.92,body],[.45,1.03,gold],[0,1.03,gold]],12,1,.79);
    for(let i=0;i<6;i++){
      const u=sin(i*PI/3),v=cos(i*PI/3);
      b.path([[.51*u,-.97,.51*v],[.931*u,-.69,.931*v],[u,0,v],[.925*u,.64,.925*v],[.51*u,.93,.51*v]],.024,gold,3,.76)
    }
    b.tube(0,-1.33,0,.142,.29,gold,7,1,.71);
    b.turn(0,0,0,[[.12,-1.33,body],[.18,-1.95,body],[0,-1.98,body]],6,1,.39);
    b.glow(0,0,.71,7.18,body,.86)
  })
}
export function petals(b,x,y,z,r,c){
  for(let i=0;i<5;i++){
    const s=sin(i*1.2566),t=cos(i*1.2566);
    b.orb(x+r*.52*s,y+r*.51*t,z,r*.45,r*.47,r*.26,c,6,.17,0,.106*r*t)
  }
  b.ball(x,y,z+.21*r,r*.37,gold,6,.48)
}
export function lotus(b,hue='#ff80a2',water=true){
  if(water)b.disk(0,.018,0,1.28,'#277f68',11,.82);
  for(let i=0;i<7;i++)b.at(0,0,0,i*TAU/7,1,()=>{
    b.turn(0,0,0,[[0,0,hue,.72],[.34,.22,hue,.93,0,.43],[.393,.46,hue,1,0,.696],
      [.23,.631,'#ffb9c4',1,0,.89],[0,.893,pearl,1,0,1.02]],7,.74,.54);
    b.orb(0,.49,.363,.224,.431,.176,pearl,7,.72,0,.259)
  });
  b.orb(0,.67,0,.344,.43,.344,light,9,1.2);b.glow(0,1.03,0,4.5,'#ffaa73',.86);
}
export function planter(b,p,theme,seed=0){
  b.lod(42);
  const hue=seed%2?p[3]:p[0];
  b.turn(0,0,0,[[.78,0,navy],[.826,.125,p[1]],[.91,.14,pearl],[.964,.48,pearl],[.994,.49,gold],[1,.591,gold],[.87,.613,leaf],[0,.637,leaf]],14);
  if(b.far){
    b.orb(0,.909,0,1,.622,1,leaf,9);
    for(let j=0;j<6;j++)b.ball(.76*sin(j*PI/3),1.027,.76*cos(j*PI/3),.24,j%2?hue:pearl,6,.3);
    return
  }
  for(let i=0;i<10;i++){
    const s=sin(i*2.4),c=cos(i*2.4),r=.53+.22*hash(i);
    b.orb(s*r,.731+.15*hash(i+6),c*r,.354,.34,.31,i%3?leaf:'#6baf45',7,0,.086*s,.086*c);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    b.at(.785*sin(a),.986+.181*sin(i*1.7),.785*cos(a),a,1,()=>{
      petals(b,0,0,0,.219,i%3===1?pearl:i%3===0?hue:gold)
    })
  }
  if(theme===1)b.at(0,.77,0,.13,.91,()=>lotus(b,hue,false));
  else{
    b.orb(0,1.19,0,.542,.488,.54,'#3a9764',8);
    for(let i=0;i<5;i++)b.ball(.35*sin(i*1.26),1.57,.35*cos(i*1.26),.139,i%2?pearl:hue,6,.45);
  }
}
export function lamppost(b,p,n,version=0){
  b.lod(53);
  const col=n===1?p[0]:p[1];
  b.turn(0,0,0,[[.43,0,navy],[.42,.14,navy],[.334,.21,gold],[.28,.81,col],[.193,.91,gold],[.11,1.1,col],
    [.089,4.56,col],[.216,4.64,gold],[.132,4.86,p[0]],[0,4.9,gold]],10,1,.12);
  for(const s of [-1,1]){
    b.path([[0,3.35,0],[.32*s,3.682,0],[.55*s,4.21,0],[.81*s,4.42,0],[1.12*s,4.37,0],[1.19*s,4.13,0]],.049,gold,6,.27);
    b.path([[0,4.46,0],[s*.42,4.21,0],[.64*s,4.04,0],[s*.84,4.11,0]],.035,col,5);
    b.bar([s*1.19,4.21,0],[s*1.19,3.96,0],.022,navy,4);
    if(n===1)lamp(b,s*1.19,3.652,0,.316,version?p[3]:p[0]);
    else{
      b.tube(1.19*s,3.934,0,.193,.09,col,8);
      b.orb(1.19*s,3.62,0,.283,.352,.272,light,9,1.31);
      b.ball(1.19*s,3.265,0,.069,gold,7,.62);b.glow(s*1.19,3.66,.16,2.81,gold,1.19);
    }
  }
  if(n===1)b.at(0,4.75,0,0,.51,()=>lotus(b,p[3],false));
  else badge(b,0,5.08,0,.461,version?p[3]:gold,version===1?0:5);
}
export function bunting(b,A,B,height,sag,theme,p,style=0,step=1.04){
  const [x,z]=A,[u,v]=B,angle=Math.atan2(z-v,u-x),dx=u-x,dz=v-z;
  const count=Math.max(3,Math.round(Math.hypot(dx,dz)/step));
  const at=s=>[x+dx*s,height-4*sag*s*(1-s),z+dz*s];
  b.path(range(count+1,i=>at(i/count)),.032,navy,4);
  for(let i=0;i<count;i++){
    const [X,H,Z]=at((i+.5)/count),col=[p[0],gold,p[2],pearl,p[3],p[1]][(i+style)%6];
    b.at(X,H,Z,angle,1,()=>{
      b.ball(0,0,0,.063,light,6,1.43);
      if(theme===1&&i%2===0){
        b.bar([0,0,0],[0,-.24,0],.03,gold,4);
        lamp(b,0,-.499,0,.291,i%4?p[0]:p[3]);
      }else if((i+style)%3===0){
        const L=.297+.29*hash(i);
        b.bar([0,0,0],[0,-L,0],.019,gold,4,.6);badge(b,0,-L-.137,0,.213,col,(i+style)%2?4:5);
      }else if(style%2===0){
        b.panel([[-.36,0,0],[.36,0,0],[.226,-.641,.108],[0,-.475,.077]],col,1,.32);
        b.panel([[-.36,0,0],[0,-.475,.077],[-.29,-.58,.109]],col,.87,.31);
      }else{
        b.bar([0,0,0],[0,-.242,0],.014,gold,4);
        b.orb(0,-.302,0,.112,.167,.124,col,7,.98)
      }
      if(i%2===0)b.glow(0,-.066,.07,1.5,light,.91);
    })
  }
}
export function festoon(b,x,y,z,w,h,col=pearl,beads=14){
  const pt=t=>[x+(t-.5)*w,y-4*t*(1-t)*h,z+.085*sin(t*PI)];
  b.path(range(beads+1,i=>pt(i/beads)),.044,col,5,.18);
  for(let i=0;i<=beads;i++){
    const [X,H,Z]=pt(i/beads);
    b.ball(X,H-.051,Z,.078,i%2?light:gold,6,1.16);
    if(i%4===0)b.glow(X,H,Z+.09,1.17,gold,.77)
  }
}

export function inlay(b,x,y,z,r,p,points=8){
  const point=(a,d)=>[x+r*sin(a)*d,y,z+r*cos(a)*d];
  for(let i=0;i<points*4;i++){
    const a=i*TAU/(points*4),u=a+TAU/(points*4);
    for(const [d,e,col] of [[.61,.649,p[0]],[.86,.944,i%2?p[1]:pearl],[.97,1,gold]]){
      b.panel([point(a,d),point(u,d),point(u,e),point(a,e)],col,1,.34)
    }
    if(i%4===0){
      const k=TAU/(points*3),tip=point(a,.817);
      for(let s of [-1,1])b.panel([point(a,.132),point(a+s*k,.367),tip],s>0?gold:pearl,1,.32);
    }else if(i%4===2)b.panel([point(a,.7),point(a+.1,.518),point(a,.362),point(a-.1,.518)],p[2],1,.23)
  }
  b.disk(x,y+.009,z,r*.194,p[1],points*2,1,.32);
  b.disk(x,y+.013,z,r*.112,gold,points,1,.57)
}
// 双面风车，弯折的叶片捕捉不同亮度，轴心与静止支柱分开。
export function spinner(b,p,count=6){
  for(let i=0;i<count;i++){
    const a=TAU*i/count,c=i%2?p[3]:p[0],point=(x,y,z)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z];
    b.panel([point(0,0,0),point(-.294,.72,.066),point(.108,1,.11),point(.282,.64,.061)],c,1,.34);
    b.panel([point(.108,1,.11),point(.282,.64,.061),point(.214,.453,.211),point(-.08,.624,.246)],i%2?p[2]:pearl,.94,.44);
    b.panel([point(0,0,.03),point(.214,.453,.211),point(.282,.64,.06)],gold,.79,.3)
  }
  b.ball(0,0,.116,.185,gold,9,.49);
  b.ball(-.057,.039,.243,.06,light,7,1)
}
export function shell(b,p){
  for(let i=-4;i<=4;i++){
    const a=i*.303,c=i%2?p[3]:pearl;
    b.orb(.65*sin(a),.15+.541*cos(a),0,.19,.23+.461*cos(a),.12,c,10,.33,.53*sin(a),-.131);
  }
  b.orb(0,.25,.309,.468,.483,.459,ice,14,.53);
  b.ball(-.137,.449,.692,.096,pearl,8,1.19);
  b.path(arc(0,.035,.25,.851,.256,PI,TAU,14),.088,gold,7,.66);
  b.glow(0,.364,.639,2.271,ice,.72)
}
export function clouds(b,x,y,z,r,c=pearl){
  b.at(x,y,z,0,r,()=>{
    b.orb(0,0,0,1,.231,.398,c,11,.231);
    b.orb(-.222,.194,0,.384,.374,.338,c,10,.251);
    b.orb(.282,.097,0,.416,.316,.403,c,10,.24);
    b.orb(.69,-.02,0,.471,.188,.265,c,10,.238);
    b.path([[-.91,-.08,.209],[-.57,-.14,.316],[.27,-.16,.314],[.86,-.11,.201]],.033,gold,6,.411);
  })
}
