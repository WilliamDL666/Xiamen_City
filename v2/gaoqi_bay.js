// 五缘湾 · 泊位沿实测的浮桥线放置。木栈道和游艇共用分段距离判定。
import {kitchen} from './retail_food.js?v=984';

function yacht(T,sail){
  const k=kitchen(T),b=k.box,white='#faf8e9',blue='#194268',rail='#c9e3e4';
  // 艉部平台、舷窗和翘起的船艏
  const stations=[[-5.3,1.39,1],[-4,1.67,1],[-1,1.79,1],[2,1.52,1.04],[4,.94,1.13],[5.5,.08,1.24]];
  for(let i=1;i<stations.length;i++){
    const shape=(j,w,y,s)=>[stations[j][1]*w*s,y*stations[j][2],stations[j][0]];
    for(const s of [-1,1]){
      let a=shape(i-1,.49,-.48,s),d=shape(i,.49,-.48,s);
      for(const [w,y,tint] of [[.91,.26,blue],[.96,.69,white],[.99,.85,'#346489'],[1,1.14,white],[.97,1.21,rail],[0,1.21,white]]){
        const c=shape(i,w,y,s),v=shape(i-1,w,y,s);
        k.panel([a,d,c,v],tint,s===1?.88:1);a=v;d=c;
      }
    }
  }
  b(0,1.21,-3.3,2.63,.06,3.5,'#cc955e');
  b(0,.54,-5.52,2.5,.16,.68,'#b16f48');
  for(const s of [-1,1]){
    b(s*1.34,1.21,-3.4,.23,.52,2.94,white);
    b(s*1.24,1.21,.05,.12,1.01,3.47,rail);
    b(s*1.31,1.56,.05,.04,.61,3.22,blue);
    for(const z of [-1.48,-.18,1.56])b(s*1.344,1.56,z,.04,.67,.064,white);
    b(s*1.5,1.18,-2.2,.07,.64,.065,rail);
    b(s*1.5,1.18,1.88,.07,.64,.065,rail);
    b(s*1.5,1.82,-.16,.05,.045,4.1,rail);
  }
  b(0,1.21,0,2.55,1,3.5,white);
  b(0,1.56,-.11,2.39,.61,3.8,blue);
  k.panel([[-1.25,1.53,2.51],[1.25,1.53,2.51],[1.25,2.22,1.69],[-1.25,2.22,1.69]],'#4888a1');
  b(0,2.21,-.23,2.82,.16,4.2,white);
  b(0,1.26,-4.57,2.43,.54,.59,'#edab64');
  const tip=sail?12.8:3.7;
  k.tube(0,2.37,0,.058,tip-2.37,rail,6);
  if(sail){
    b(0,3.2,-1.92,.13,.14,4,rail);
    k.panel([[0,3.35,0],[0,3.35,-3.9],[0,3.69,-3.67],[0,12.25,-.06]],'#e3eef4');
    k.panel([[0,3.35,-3.9],[0,3.35,-3.14],[0,5.35,-3.03],[0,5.13,-3.22]],'#ed6654');
  }else{
    b(0,2.38,-.9,1.5,.35,1.4,'#6a9ba4');
    k.tube(0,3.31,0,.31,.19,white,9);
  }
  b(.22,tip-.29,0,.53,.29,.05,sail?'#f24e33':'#ff9854');
  return k.mesh(true);
}

export function buildBay(ctx,north){
  north.labels=[[3756,-10387,'高崎机场 · T3',178],[5382,-11452,'高崎机场 · T4',178],
    [8728,-10240,'五缘湾游艇港',345],[8320,-10900,'五缘大桥',140],[8389,-9349,'五缘湾音乐岛',100]];
  const T=ctx.THREE,k=kitchen(T),lights=kitchen(T),segs=[],grid=new Map();
  const cells=(x,z)=>Math.floor(x/32)*1024+Math.floor(z/32);
  for(const p of north.piers)for(let j=1;j<p.length;j++){
    const [x,z]=p[j-1],[u,v]=p[j],L=Math.hypot(u-x,v-z);
    if(L<.4)continue;
    const a=(u-x)/L,b=(v-z)/L,yaw=Math.atan2(a,b),r=L>60?1.73:1.12;
    const seg={x,z,a,b,L,r,yaw};segs.push(seg);
    const m=Math.ceil(L/6);
    for(let i=0;i<=m;i++){
      const key=cells(x+a*i*L/m,z+b*i*L/m);
      for(const dx of [-1024,0,1024])for(const dz of [-1,0,1]){
        const id=key+dx+dz;
        if(!grid.has(id))grid.set(id,new Set());
        grid.get(id).add(seg);
      }
    }
    k.box((x+u)/2,1.16,(z+v)/2,2*r,.74,L+.32,'#375469',yaw);
    k.box((x+u)/2,1.90,(z+v)/2,2*r-.08,.10,L+.18,'#bf8d62',yaw);
    for(const s of [-1,1])k.box((x+u)/2+b*s*r,1.77,(z+v)/2-a*s*r,.10,.24,L,'#ebead8',yaw);
    for(let i=0;i<L;i+=15){
      const X=x+a*i+b*r,Z=z+b*i-a*r;
      k.tube(X,-.45,Z,.16,3.05,'#24475c',6);
      lights.tube(X,2.60,Z,.18,.18,'#ffe5a8',6);
    }
  }
  function onPier(x,z,margin=0){
    const nearby=grid.get(cells(x,z));if(!nearby)return false;
    for(const p of nearby){
      const dx=x-p.x,dz=z-p.z,t=dx*p.a+dz*p.b;
      if(t>=-margin-.15&&t<=p.L+margin+.15&&Math.abs(dx*p.b-dz*p.a)<=p.r+margin)return true;
    }
    return false;
  }
  ctx.surfaces.push((x,z)=>x>=7400&&x<=10300&&z< -8900&&z> -11000&&onPier(x,z)?2:null);
  const boats=[[],[]],spots=[],dummy=new T.Object3D();
  for(const {x,z,a,b,L,r,yaw} of segs){
    if(L<13)continue;
    for(let t=6.6;t<L-6;t+=14)for(const side of [1,-1]){
      const X=x+a*t+side*b*(r+2.35),Z=z+b*t-side*a*(r+2.35);
      if([-5,0,5].some(d=>onPier(X+d*a,Z+d*b,1.88)||north.height(X+d*a,Z+d*b)>0))continue;
      if(spots.some(([u,v])=>(u-X)**2+(v-Z)**2<145))continue;
      spots.push([X,Z]);dummy.position.set(X,0,Z);dummy.rotation.y=yaw+(side>0?Math.PI:0);
      dummy.scale.setScalar(.85+.14*Math.sin(4.2*spots.length));dummy.updateMatrix();
      boats[+(spots.length%5===0)].push(dummy.matrix.clone());
    }
  }
  const group=new T.Group();group.name='五缘湾 · 栈桥和游艇';ctx.scene.add(group);
  for(const [i,list] of boats.entries()){
    const shape=yacht(T,i),fleet=new T.InstancedMesh(shape.geometry,shape.material,list.length);
    list.forEach((m,j)=>fleet.setMatrixAt(j,m));group.add(fleet);
  }
  const land=kitchen(T);
  for(const ring of north.islets){
    const xs=ring.map(([x])=>x),zs=ring.map(([,z])=>z),x1=Math.max(...xs),z1=Math.max(...zs);
    for(let x=Math.min(...xs);x<x1;x+=12)for(let z=Math.min(...zs);z<z1;z+=13){
      const j=Math.sin(3*x+z),X=x+4*j,Z=z+4*Math.cos(x-z);
      if(j<-.55||north.height(X,Z)<0)continue;
      land.tube(X,2,Z,.34,3.7,'#644332',5);
      land.oval(X,7+j,Z,4+j,3.8+j,4.25,j>.75?'#83b33f':j>.3?'#398858':'#286f55',6);
    }
  }
  const trees=land.mesh(true),lamps=lights.mesh(true);
  group.add(k.mesh(true),lamps);ctx.scene.add(trees);
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    group.visible=(p.x-8300)**2+(p.z+10140)**2<3300**2;
    trees.visible=(p.x-7600)**2+(p.z+10540)**2<5000**2;
    trees.material.color.setRGB(1-.8*n,1-.78*n,1-.58*n);
    if(group.visible)for(const m of group.children)if(m!==lamps)m.material.color.setRGB(1-.72*n,1-.62*n,1-.39*n);
  });
}
