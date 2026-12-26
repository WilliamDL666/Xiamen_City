// 游园的家庭沿宽路往返，在尽头走半圆掉头。与原街道共用服饰、步幅和骨骼。
import {makeFolk} from './toyfolk.js?v=1012';
import {cos,sin,PI,hypot,hash} from './wonder_kit.js?v=1012';

// points 为按弧长等距采样的铺路中心线，头尾各留两个采样点做转弯带。
export function walkingLoop(points,w){
  const len=points.length-1,L=.5*(hypot(points[0][0]-points[1][0],points[0][1]-points[1][1])+
    hypot(points[len][0]-points[len-1][0],points[len][1]-points[len-1][1]));
  const r=Math.min(1.87,w*.183),straight=(len-4)*L,curve=PI*r,half=straight+curve;
  function point(dist,step,out){
    const back=dist>=half,d=dist%half,u=d>straight?(d-straight)/r:0;
    const run=d>straight?straight+(r+step)*sin(u):d;
    const k=back?2+(straight-run)/L:2+run/L;
    const j=Math.floor(k),alpha=k-j,side=back?-1:1;
    const [x,z]=points[j],[X,Z]=points[j+1],lo=points[j-1],hi=points[j+2];
    const a=Math.atan2((X-lo[0])*(1-alpha)+(hi[0]-x)*alpha,(Z-lo[1])*(1-alpha)+(hi[1]-z)*alpha);
    const shift=side*(r+step)*cos(u);
    out.x=x+(X-x)*alpha+shift*cos(a);
    out.z=z+(Z-z)*alpha-shift*sin(a);
    out.ry=a+(back?PI:0)-u;
  }
  return {length:2*half,point}
}
export function strollers(kit,points,w,count,height=.097){
  if(!kit.c.avatar||points.length<12)return;
  const {root,T,n}=kit,walk=walkingLoop(points,w),group=new T.Group(),rows=[];
  group.name='结伴逛乐园';root.add(group);
  for(let i=0;i<count;i++){
    const start=walk.length*(i+.061+hash(13*i+91)*.29)/count;
    const together=(i+n)%3!==1;
    for(let j=0;j<=(together?1:0);j++){
      const row={s:j?.826+.123*hash(i+4):.985+.088*hash(i),y:height,
        shift:together?(j?-.476:.511):0,start:start+.321*j,v:(i*7+j*4+2*n)%9};
      walk.point(row.start%walk.length,row.shift,row);rows.push(row)
    }
  }
  const set=makeFolk(T).crowd(group,rows,'walk').set;
  kit.animate(t=>{
    if(n===4){
      group.visible=kit.c.camera.position.distanceToSquared(root.parent.position)<240**2;
      if(!group.visible)return
    }
    for(let i=0;i<rows.length;i++){
      const a=rows[i];
      walk.point((1.153*t+a.start)%walk.length,a.shift,a);
      set(i,a.x,height,a.z,a.ry,a.s)
    }
  })
}
