// 五缘湾 · 泊位沿实测的浮桥线放置。木栈道和游艇共用分段距离判定。
import {kitchen} from './retail_food.js?v=1012';

import {marina,teak,flooring} from './wuyuan_yacht.js?v=1012';

export function buildBay(ctx,north){
  north.labels=[[3756,-10387,'高崎机场 · T3',178],[5382,-11452,'高崎机场 · T4',178],
    [8728,-10240,'五缘湾游艇港',345],[8320,-10900,'五缘大桥',140],[8389,-9349,'五缘湾音乐岛',100]];
  const T=ctx.THREE,k=kitchen(T),posts=[],segs=[],grid=new Map();
  const cells=(x,z)=>Math.floor(x/32)*1024+Math.floor(z/32);
  const map=teak(T),walk=flooring(T,map);
  for(const [id,p] of north.piers.entries())for(let j=1;j<p.length;j++){
    const [x,z]=p[j-1],[u,v]=p[j],L=Math.hypot(u-x,v-z);
    if(L<.4)continue;
    const a=(u-x)/L,b=(v-z)/L,yaw=Math.atan2(a,b),r=L>60||id===143||id===144?1.73:1.12;
    const seg={id,x,z,a,b,L,r,yaw};segs.push(seg);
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
    walk.rect((x+u)/2,(z+v)/2,2*r-.08,L+.18,yaw);
    for(const s of [-1,1])k.box((x+u)/2+b*s*r,1.77,(z+v)/2-a*s*r,.10,.24,L,'#ebead8',yaw);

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
  const group=new T.Group();group.name='五缘湾 · 栈桥和游艇';group.userData.metroKeep=true;ctx.scene.add(group);
  const bay=marina(ctx,group,north,segs,onPier,map);
  group.add(walk.mesh());
  for(const {x,z,a,b,L,r} of segs){
    for(let i=2;i<L-1;i+=13){
      const X=x+a*i+b*r,Z=z+b*i-a*r;
      if(bay.boats.some(q=>{const [u,v]=q.world(-3.5,-7.22);return (X-u)**2+(Z-v)**2<2.07;}))continue;
      posts.push({X,Z,matrix:new T.Matrix4().makeTranslation(X,0,Z)});
    }
  }
  bay.addPiles(posts);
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
  const trees=land.mesh(true);
  group.add(k.mesh(true));ctx.scene.add(trees);
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    group.visible=(p.x-8300)**2+(p.z+10140)**2<3300**2;
    trees.visible=(p.x-7600)**2+(p.z+10540)**2<5000**2;
    trees.material.color.setRGB(1-.8*n,1-.78*n,1-.58*n);
    if(group.visible)for(const m of group.children)m.material.color.setRGB(1-.72*n,1-.62*n,1-.39*n);
    if(group.visible)bay.update(p,n);
  });
}
