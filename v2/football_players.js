import {makeAvatarParts} from './avatar_parts.js?v=969';
import {figureMaterial} from './street_twin.js?v=969';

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

function pose(body,p,m,hero){
  const {rig:r,pose:set}=body.userData;
  const speed=hypot(p.vx,p.vz),swing=min(1,speed/6),phase=p.run*.82;
  const goal=m.celebration, cheer=goal?.team===p.team, t=goal?m.time-goal.start:0;
  const dive=goal?0:sin(PI*p.dive/.64), tilt=dive*(p.diveDir||1)*sin(p.yaw);
  const strike=goal?0:sin(PI*min(1,p.strike/.33));
  const hop=p.jump>0?sin(PI*min(1,p.jump/.47)):0;
  const jump=cheer?max(0,sin(t*6.6+(hero?0:p.no*.65)))*(hero?.54:.28):hop*.44;
  body.position.set(p.x,.012+jump+dive*.33,p.z);
  body.rotation.set(0,hero?.18*sin(5*t):p.yaw,tilt*1.32,'YXZ');
  if(!r)return;
  set(cheer?'jump':goal||speed<.4?'idle':speed>5?'run':'walk',goal||speed<.4?m.time:phase,0);
  if(cheer){
    r.spine.rotation.z=.14*sin(t*7);
    for(const i of [0,1]){
      r.arms[i].rotation.z=(i?1:-1)*(2.26+.31*sin(9*t));
      r.elbows[i].rotation.x=-.52;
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
    if(guard){r.hips.position.y-=.09+.022*sin(m.time*8);r.spine.rotation.x=.15;r.spine.rotation.z=.085*sin(m.time*5)}
    for(const i of [0,1]){
      const dir=i?1:-1;
      if(guard){r.legs[i].rotation.x-=.32;r.knees[i].rotation.x+=.66;}
      r.arms[i].rotation.set(-.37-dive*.65,0,dir*(.52+2.17*dive));
      r.elbows[i].rotation.x=-.5;
    }
  }
  if(p.spread>0){
    for(const i of [0,1])r.arms[i].rotation.set(0,0,i?1.44:-1.44);
  }
  if(strike>0){
    if(p.action==='throw'){
      for(const i of [0,1])r.arms[i].rotation.set(-2.48+.91*strike,0,i?.3:-.3);
    }else{
      const tackle=p.action==='tackle';
      if(tackle){
        r.hips.position.y-=.25*strike;
        r.knees[0].rotation.x=1.06*strike;
        body.rotation.z+=.31*strike;
      }
      r.spine.rotation.x+=(tackle?.32:-.21)*strike;
      r.spine.rotation.y+=.52*strike;
      r.arms[0].rotation.z-=strike;
      r.arms[1].rotation.z+=strike*.62;
      r.legs[1].rotation.x=-strike*(p.action==='shot'?1.55:1.12);
      r.knees[1].rotation.x=.27*strike;
      r.feet[1].rotation.x=.45*strike;
      r.legs[0].rotation.x=tackle?-.71*strike:-.12;
      if(!tackle)r.knees[0].rotation.x=.27;
    }
  }else if(p===m.owner&&!p.keeper){
    r.spine.rotation.x+=.085*swing;
    if(m.charge){
      const q=m.charge;
      r.spine.rotation.y-=.48*q;r.spine.rotation.z+=.18*q;
      r.legs[1].rotation.x=.48*q;r.knees[1].rotation.x=1.19*q;
      r.arms[0].rotation.z-=.92*q;r.arms[1].rotation.z+=.62*q;
    }
    r.feet[0].rotation.y=.26;
  }
  if(p!==m.owner)r.feet[0].rotation.y=0;
}

export function squads(ctx,root,m){
  const T=ctx.THREE, parts=makeAvatarParts(T),numbers=new Map();
  const plane=new T.PlaneGeometry(.257,.243);
  function jersey(p){
    const key=p.team*100+p.no;
    if(numbers.has(key))return numbers.get(key);
    const c=document.createElement('canvas');c.width=c.height=128;
    const q=c.getContext('2d');
    q.textAlign='center';q.fillStyle=p.team?'#112347':'#fff8dc';q.font='900 92px Arial';
    q.fillText(p.no,64,105);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map,alphaTest:.32});
    mat.userData.noToy=true;numbers.set(key,mat);return mat;
  }
  function build(p,i){
    const body=parts.build({
      ...(i===9?ctx.avatar?.get?.():{
        hairStyle:['short','bun','curly','bob','short','ponytail'][i%6],face:i%2?'oval':'round',
        eyes:i%3?'round':'big',hairColor:['#2d2121','#4e352b','#20212c','#704124'][i%4],
        skin:['#ffd7b2','#c78b67','#f8ca9e','#ac7055','#eeb993'][i%5]
      }),av:1,age:'adult',sit:false,hat:null,acc:null,glasses:null,bag:null,
      top:'tee',topColor:p.keeper?(p.team?'#ffe42e':'#078fa2'):(p.team?'#fff7d8':'#ff561d'),
      bottom:'sportshorts',bottomColor:'#162948',shoe:'sneaker',shoeColor:i%3?'#fff4db':'#193f62',
    });
    const {inner,rig}=body.userData;
    let hi,lo,num,chest;
    if(rig){
      hi=inner.geometry;
      inner.material=figureMaterial(ctx,inner.material);
      // 同一网格绘出长袜、袖口与门将手套，不额外拆成多批绘制。
      const {position:a,color,skinIndex:j}=hi.attributes;
      const sock=new T.Color(p.team?'#fdf8e4':'#ed4921'),navy=new T.Color('#102749');
      for(let k=0;k<a.count;k++){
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
      chest=new T.Mesh(plane,num.material);chest.position.set(0,.214,.137);chest.scale.setScalar(.72);
      rig.spine.add(num,chest);
    }
    body.scale.setScalar(1.105);
    root.add(body);
    return {body,hi,lo,inner,num,chest,keeper:p.keeper};
  }
  const players=m.players.map(build);
  function dispose(a){
    root.remove(a.body);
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
        const near=hero||m.selected===p||hypot(eye.x-p.x,eye.y,eye.z-p.z)<17;
        if(a.lo){
          a.inner.castShadow=near;
          a.inner.geometry=near?a.hi:a.lo;
          a.num.visible=a.chest.visible=near;
          if(near)a.num.material=a.chest.material=jersey(p);
        }
        pose(a.body,p,m,hero);
      });
    },
    close(){
      players.forEach(dispose);
      plane.dispose();
      for(const mat of numbers.values()){mat.map.dispose();mat.dispose()}
    }
  };
}
