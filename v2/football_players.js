import {newKit,playerLook,kitDetails} from './football_kit.js?v=1012';
import {makeAvatarParts} from './avatar_parts.js?v=1012';
import {figureMaterial} from './street_twin.js?v=1012';

import {courtMotion,setBase} from './court_motion.js?v=1012';

const {PI,abs,sin,cos,min,max,hypot}=Math;
// 简化远景时只合并同一骨骼、相近颜色的顶点。保留完整的双骨权重和原法线。
function distant(T,g){
  const {position:p,skinIndex:j,color:c}=g.attributes, cells=new Map(), map=new Uint32Array(p.count);
  const vertices=[], indices=[];
  for(let i=0;i<p.count;i++){
    const tone=(c.getX(i)*3|0)*16+(c.getY(i)*3|0)*4+(c.getZ(i)*3|0);
    const key=((((Math.round(p.getX(i)*19)+32)*96+Math.round(p.getY(i)*19))*96+
      Math.round(p.getZ(i)*19)+32)*64+j.getX(i))*64+tone;
    if(!cells.has(key)){cells.set(key,vertices.length);vertices.push(i)}
    map[i]=cells.get(key);
  }
  const idx=g.index.array;
  for(let i=0;i<idx.length;i+=3){
    const a=map[idx[i]],b=map[idx[i+1]],c=map[idx[i+2]];
    if(a!==b&&a!==c&&b!==c)indices.push(a,b,c);
  }
  const low=new T.BufferGeometry();
  for(const [key,src]of Object.entries(g.attributes)){
    const size=src.itemSize, data=new src.array.constructor(vertices.length*size);
    for(let k=0;k<vertices.length;k++)for(let l=0;l<size;l++)data[k*size+l]=src.array[vertices[k]*size+l];
    low.setAttribute(key,new T.BufferAttribute(data,size,src.normalized));
  }
  low.setIndex(indices);
  return low;
}

// 支撑腿屈膝时从骨长反算髋部高度，动作混合时脚不陷进草皮。
function slide(r, left){
  const s=Math.pow(Math.max(0,sin(PI*min(1,left/.66))),.65);
  r.spine.rotation.set(-.69*s,-.42*s,.27*s);
  r.head.rotation.x=.58*s;
  let support=0;
  for(let i=0;i<2;i++){
    const a=i?-1.59*s:-1.94*s, b=i?.12*s:1.02*s;
    r.legs[i].rotation.set(a,i?-.085*s:-.28*s,(i?1:-1)*.1*s);
    r.knees[i].rotation.x=b;
    r.feet[i].rotation.set(-(a+b)*(1-.68*s),(i?.24:-.36)*s,0);
    support=max(support,-r.knees[i].position.y*cos(a)-r.feet[i].position.y*cos(a+b));
    r.arms[i].rotation.set((i?-.91:.48)*s,0,(i?1:-1)*(.25+.64*s));
    r.elbows[i].rotation.x=-(i?.71:.25)*s;
  }
  r.hips.position.y=.105+support;
}
function strikePose(r,phase,power,loading){
  // 蓄力提踵、脚背触球、随球摆腿、收势。出球瞬间脚背在球后侧。
  const sweep=loading?0:sin(PI*Math.pow(phase,.62));
  const drive=loading?-power:(1-phase)*.38+sweep*.72;
  setBase(r,.16+.16*Math.abs(drive),.071);
  r.spine.rotation.set(.1-.19*drive,.58*drive,-.17*drive);
  r.head.rotation.y-=.42*drive;
  r.legs[1].rotation.set(loading?.57*power:-.66*(1-phase)-(.52+.51*power)*sweep,0,.045);
  r.knees[1].rotation.x=loading?1.31*power:.12+.14*(1-sweep)+.48*sin(PI*phase)**3;
  r.feet[1].rotation.set(loading?.47*power:.41*(1-phase),-.08,.08*drive);
  r.arms[0].rotation.set(-.3+.63*drive,0,-.37-abs(drive));
  r.arms[1].rotation.set(.14-.92*drive,0,.28+.51*abs(drive));
  r.elbows[0].rotation.x=-.47;r.elbows[1].rotation.x=-.56;
}

function pose(body,p,m,hero,motion,palm){
  const {rig:r,pose:set}=body.userData;
  const speed=hypot(p.vx,p.vz),swing=min(1,speed/6),phase=p.run*.82;
  const goal=m.celebration, cheer=goal?.team===p.team, t=goal?m.time-goal.start:0;
  // 低机位下让门将提前读球。仅改变扑救姿态，是否接到球仍由比赛逻辑判定。
  const b=m.ball;
  const lead=(Math.sign(p.x)*52.61-b.x)/(b.vx||.01);
  const gap=b.z+b.vz*lead-p.z;
  const chase=newKit&&p.keeper&&!goal&&!m.owner&&!m.restart&&!p.dive&&abs(b.vx)>16&&
    lead>0&&lead<.16&&abs(gap)>1.61&&abs(gap)<4.7&&p.x*b.vx>0;
  const missed=goal&&!cheer&&p.keeper&&abs(p.x-goal.ball.x)<12;
  const side=chase?Math.sign(gap):missed?Math.sign(goal.ball.z-p.z||1):p.diveDir||1;
  const yaw=missed||chase?-Math.sign(p.x)*PI/2:p.yaw;
  const dive=chase?sin(PI*(.16-lead)/.8):missed?sin(PI*min(1,(t+(newKit?.16:.135))/.8)):goal?0:sin(PI*p.dive/.64);
  const tilt=dive*side*sin(yaw);
  const strike=goal?0:sin(PI*min(1,p.strike/.33));
  const hop=p.jump>0?sin(PI*min(1,p.jump/.47)):0;
  const jump=cheer?max(0,sin(t*6.6+(hero?0:p.no*.65)))*(hero?.54:.28):hop*.44;
  const height=missed||chase?.24+.4*min(1,(goal?.ball.h??b.h)/1.5):.33;
  body.position.set(p.x,.012+jump+dive*height,p.z+(missed||chase?side*.42*dive:0));
  body.rotation.set(0,hero?.18*sin(5*t):yaw,tilt*(newKit?1.11:1.32),'YXZ');
  if(!r)return;
  const planted=goal||speed<.4||p.strike>0||(p===m.owner&&m.charge);
  // p.run 是全程跑动米数乘 2.6。只累计本帧步子，减速时不重置相位。
  const run=speed>3.12, gait=run?.379:.194, step=body.userData;
  if(newKit){
    const delta=max(0,p.run-(step.previousDistance??p.run));
    step.previousDistance=p.run;
    step.phase=(step.phase??0)+delta/(2.6*body.scale.z*gait);
  }
  const movement=(newKit?run:speed>5)?'run':'walk';
  set(cheer?'jump':planted?'idle':movement,planted?m.time:newKit?step.phase:phase,0,newKit?gait:0);
  for(let i=0;i<2;i++)r.feet[i].rotation.y=r.feet[i].rotation.z=0;
  if(cheer){
    r.spine.rotation.z=.14*sin(t*7);
    for(const i of [0,1]){
      r.arms[i].rotation.z=(i?1:-1)*(2.26+.31*sin(9*t));
      r.elbows[i].rotation.x=-.52;
    }
    return;
  }
  if((missed||chase)&&dive>.01){
    r.spine.rotation.x=.25*dive;
    r.head.rotation.x=.05;
    for(let i=0;i<2;i++){
      const dir=i?1:-1;
      r.arms[i].rotation.set(-.24*dive,0,dir*(.33+dive*(dir*tilt<0?2.72:2.36)));
      r.elbows[i].rotation.x=-.32*dive;
      r.legs[i].rotation.set((i?.29:-.43)*dive,0,dir*.18*dive);
      r.knees[i].rotation.x=(i?.54:.94)*dive;
    }
    return;
  }
  if(goal){r.head.rotation.x=.34;return}
  const toward=Math.atan2(m.ball.x-p.x,m.ball.z-p.z)-p.yaw;
  r.head.rotation.y=max(-.58,min(.58,Math.atan2(sin(toward),cos(toward))))*.75;
  r.head.rotation.x+=p===m.owner?.18:-min(.19,m.ball.h*.07);
  if(p===m.owner&&m.restart?.kind==='界外球'){
    r.spine.rotation.x=-.19;
    for(const i of [0,1]){
      r.arms[i].rotation.set(-2.86,0,i?.26:-.26);
      r.elbows[i].rotation.x=-.86;
      motion.reach({u:body.userData},i,palm.set(p.x+(i?1:-1)*cos(p.yaw)*.17,2.06,p.z-(i?1:-1)*sin(p.yaw)*.17));
    }
    return;
  }
  if(p.wall&&(p.jump>0||m.restart)){
    r.head.rotation.x=.13;
    r.hips.position.y-=.045*(1-hop);
    for(const i of [0,1]){
      r.arms[i].rotation.set(-.51,0,i?-.32:.32);
      r.elbows[i].rotation.x=-.22;
      r.legs[i].rotation.x=-.21-.28*hop;
      r.knees[i].rotation.x=.41+.57*hop;
    }
    return;
  }
  if(p.keeper){
    const guard=p!==m.owner&&!dive&&abs(m.ball.x-p.x)<22;
    if(guard){
      if(swing<.4)setBase(r,.44+.05*sin(m.time*8),.31);
      r.spine.rotation.x=.19;r.spine.rotation.z=.085*sin(m.time*5);
    }
    for(const i of [0,1]){
      const dir=i?1:-1;
      r.arms[i].rotation.set(-.37-dive*.65,0,dir*(.52+2.17*dive));
      r.elbows[i].rotation.x=-.5;
      if(dive>0&&m.owner===p){
        r.legs[i].rotation.x+=dive*(i?.3:-.46);
        r.knees[i].rotation.x+=dive*(i?.72:.37);
        palm.set(m.ball.x+dir*.14*cos(p.yaw),m.ball.h+.205,m.ball.z-dir*.14*sin(p.yaw));
        motion.reach({u:body.userData},i,palm,min(1,dive*1.8));
      }
    }
  }
  if(p.spread>0){
    for(const i of [0,1])r.arms[i].rotation.set(0,0,i?1.44:-1.44);
  }
  if(p.strike>0){
    if(p.action==='throw'){
      for(const i of [0,1])r.arms[i].rotation.set(-2.48+.91*strike,0,i?.3:-.3);
    }else if(p.action==='tackle'){
      slide(r,p.strike);
    }else{
      strikePose(r,max(0,1-p.strike/.32),p.action==='shot'?p.power:.29,false);
    }
  }else if(p===m.owner){
    if(m.charge)strikePose(r,0,m.charge,true);
    else {
      r.spine.rotation.x+=.085*swing;
      r.feet[0].rotation.y=.26;
    }
  }
}

export function squads(ctx,root,m){
  const T=ctx.THREE, parts=makeAvatarParts(T),numbers=new Map();
  const motion=courtMotion(T,root),palm=new T.Vector3();
  const plane=new T.PlaneGeometry(.257,.243,newKit?8:1,1);
  if(newKit){
    const a=plane.attributes.position;
    for(let i=0;i<a.count;i++)a.setZ(i,-(a.getX(i)**2)*1.65);
    plane.computeVertexNormals();
  }
  function jersey(p){
    const key=p.team*100+p.no;
    if(numbers.has(key))return numbers.get(key);
    const c=document.createElement('canvas');c.width=c.height=128;
    const q=c.getContext('2d');
    q.textAlign='center';q.fillStyle=p.team?'#112347':'#fff8dc';q.font='900 92px Arial';
    if(newKit){
      q.fillStyle=p.team?'#112347':'#fff9e0';
      q.font='bold 20px Arial';
      q.fillText(p.team?'HAIFENG':'XIAMEN',64,23);
      q.font='900 85px Arial';
      q.fillText(p.no,64,98);
      q.fillRect(38,111,52,4);
    }else q.fillText(p.no,64,105);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map,alphaTest:.32});
    mat.userData.noToy=true;numbers.set(key,mat);return mat;
  }
  function build(p,i){
    const custom=i===9?ctx.avatar?.get?.():null;
    const body=parts.build(newKit?playerLook(p,i,custom):{
      ...(custom||{
        hairStyle:['short','bun','curly','bob','short','ponytail'][i%6],face:i%2?'oval':'round',
        eyes:i%3?'round':'big',hairColor:['#2d2121','#4e352b','#20212c','#704124'][i%4],
        skin:['#ffd7b2','#c78b67','#f8ca9e','#ac7055','#eeb993'][i%5]
      }),av:1,age:'adult',sit:false,hat:null,acc:null,bag:null,child:false,
      top:'tee',topColor:custom?.topColor||(p.keeper?(p.team?'#ffe42e':'#078fa2'):(p.team?'#fff7d8':'#ff561d')),
      bottom:'sportshorts',bottomColor:custom?.bottomColor||'#162948',shoe:'sneaker',shoeColor:custom?.shoeColor||(i%3?'#fff4db':'#193f62'),
    });
    const {inner,rig}=body.userData;
    let hi,lo,num,chest;
    if(rig){
      hi=inner.geometry;
      inner.material=figureMaterial(ctx,inner.material);
      // 同一网格绘出长袜、袖口与门将手套，不额外拆成多批绘制。
      const {position:a,color,skinIndex:j}=hi.attributes;
      const sock=new T.Color(p.team?'#fdf8e4':'#ed4921'),navy=new T.Color('#102749');
      if(newKit)kitDetails(T,inner,p);
      else for(let k=0;k<a.count;k++){
        const y=a.getY(k),x=abs(a.getX(k)),bone=inner.skeleton.bones[j.getX(k)].name;
        const tone=y>.14&&y<.383&&x<.21?(y>.335?navy:sock):
          p.keeper&&bone.startsWith('hand')?navy:
          bone.startsWith('arm')&&y>1.055&&y<1.094?navy:null;
        if(tone)color.setXYZ(k,tone.r,tone.g,tone.b);
      }
      lo=distant(T,hi);
      inner.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.5);
      inner.frustumCulled=true;
      num=new T.Mesh(plane,jersey(p));num.position.set(0,.22,-.133);num.rotation.y=PI;
      chest=new T.Mesh(plane,num.material);chest.position.set(0,.214,.137);chest.scale.setScalar(newKit?.56:.72);
      rig.spine.add(num,chest);
    }
    body.scale.set(custom?.w||1,custom?.k||1,custom?.w||1).multiplyScalar(1.105);
    root.add(body);
    return {body,hi,lo,inner,num,chest,keeper:p.keeper};
  }
  const players=m.players.map(build);
  function dispose(a){
    root.remove(a.body);
    if(a.hi)a.inner.geometry=a.hi;
    a.lo?.dispose();
    if(a.body.userData.disposeRig)a.body.userData.disposeRig();
    else a.body.traverse(o=>o.geometry?.dispose());
  }
  return {
    draw(eye){
      const list=m.celebration?.players||m.players;
      list.forEach((p,i)=>{
        let a=players[i];
        if(!p.red&&a.keeper!==p.keeper){dispose(a);a=players[i]=build(p,i)}
        a.body.visible=!p.red;
        if(p.red)return;
        const hero=m.celebration?.index===i;
        const near=hero||m.selected===p||hypot(eye.x-p.x,eye.y,eye.z-p.z)<(newKit?20:17);
        if(a.lo){
          a.inner.castShadow=near;
          a.inner.geometry=near?a.hi:a.lo;
          a.num.visible=a.chest.visible=near;
          if(near)a.num.material=a.chest.material=jersey(p);
        }
        pose(a.body,p,m,hero,motion,palm);
      });
    },
    close(){
      players.forEach(dispose);
      plane.dispose();
      for(const mat of numbers.values()){mat.map.dispose();mat.dispose()}
    }
  };
}
