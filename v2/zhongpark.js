// 中山公园湖心区。以原门内游路为起点，沿魁星山、史迹馆两侧走上两座湖心岛。
import {streetscape} from './foreshore.js?v=1012';
import {routes,bridges,zhongPass,zhongTree} from './zhongpark_plan.js?v=1012';
import {flowerHouse,watersideHall} from './zhongpark_hall.js?v=1012';
import {yuan} from './zhongpark_yuan.js?v=1012';
import {parkside} from './zhongpark_grove.js?v=1012';

const X=-550,Z=-2010,{cos,sin,hypot}=Math;
export function zhongPark(ctx){
  ctx.zhongPass=zhongPass;
  const old=ctx.noTree;
  ctx.noTree=(x,z,r)=>zhongTree(x,z)||!!old?.(x,z,r);
  return streetscape(ctx,{id:'zhongpark',title:'中山公园 · 魁星湖',at:[X,Z,0],radius:203,near:91,horizon:1094,labels:24,build});
}
function build(scene){
  const {q,fine,stop,floors,sign,site,ctx}=scene;
  let x=0,z=0,a=0,c=1,s=0;
  // 一条步道相邻石板共享顶点。只在铺路期间缓存高程，运行时不累积采样点。
  let heights=new Map();
  const land=(u,v)=>{
    if(!heights)return scene.land(u-X,v-Z);
    const id=Math.round(u*1000)*10000000+Math.round(v*1000);
    let h=heights.get(id);
    if(h==null){h=scene.land(u-X,v-Z);heights.set(id,h);}
    return h;
  };
  const pt=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  const pose=(u=0,v=0,rot=0)=>{
    x=u;z=v;a=rot;c=cos(a);s=sin(a);
    q.at(x-X,0,z-Z,a);fine.at(x-X,0,z-Z,a);
  };
  const tiles=new Map(),key=(i,j)=>(i<<12)+j;
  function area(x0,z0,x1,z1,get){
    for(let i=Math.floor(x0/16);i<=Math.floor(x1/16);i++)for(let j=Math.floor(z0/16);j<=Math.floor(z1/16);j++){
      const id=key(i,j);
      if(!tiles.has(id))tiles.set(id,[]);
      tiles.get(id).push(get);
    }
  }
  function rectangle(u,v,w,d,get){
    const [x,z]=pt(u,v),C=c,S=s,r=hypot(w,d)*.5;
    area(x-r,z-r,x+r,z+r,(U,V)=>{
      const dx=U-x,dz=V-z,b=dx*C-dz*S,e=dz*C+dx*S;
      if(Math.abs(b)<w*.5&&Math.abs(e)<d*.5)return get(b,e);
    });
  }
  const solids=[],k={
    ...scene,pose,pt,land,area,rectangle,
    level:(u,v)=>land(...pt(u,v)),
    solid(u,v,w,d,lo=-10,hi=60){
      const [x,z]=pt(u,v);
      if(w>5&&d>4&&hi-lo>4&&a){
        const p=[pt(u-w/2,v-d/2),pt(u+w/2,v-d/2),pt(u+w/2,v+d/2),pt(u-w/2,v+d/2)];
        const radius=hypot(w,d)/2;
        ctx.addColl?.({p,bb:[x-radius,z-radius,x+radius,z+radius],y0:lo,y1:hi});
      }
      if(!a)stop(x-X,z-Z,w,d,lo,hi);
      else solids.push([x,z,c,s,w*.5+.16,d*.5+.16,lo,hi]);
    },
    flat:(u,v,w,d,h)=>rectangle(u,v,w,d,()=>h),
    sign(u,h,v,w,d,label,sub,bg,ink,r=0,draw){
      const [px,pz]=pt(u,v);sign(px-X,h,pz-Z,w,d,label,sub,bg,ink,a+r,draw);
    }
  };
  function floor(u,v){
    const cells=tiles.get(key(Math.floor(u/16),Math.floor(v/16)));
    if(!cells)return;
    let h;
    for(let f of cells){const t=f(u,v);if(t!=null&&(h==null||t>h))h=t;}
    return h;
  }
  floors.push((u,v)=>floor(u+X,v+Z));
  ctx.blockers.push((u,v,h)=>{
    if(u< -725||u> -386||v< -2155||v> -1809)return false;
    // 只拦住没有桥面或登廊的深水，避免穿过旧岸线的装饰栏杆后站到湖底。
    if(u> -604&&u< -409&&v> -2138&&v< -1992&&h>.4&&h<5.1&&ctx.ground(u,v)<1.42&&floor(u,v)==null)return true;
    for(const [x,z,c,s,a,b,lo,hi] of solids){
      if(h<lo||h>hi)continue;
      const dx=u-x,dz=v-z;
      if(Math.abs(dx*c-dz*s)<a&&Math.abs(dx*s+dz*c)<b)return true;
    }
    return false;
  });
  pose();
  site.routes=routes;site.crossings=bridges;
  routes.forEach((P,i)=>trail(k,P,[3.552,1.88,1.331,2.21,2.1,1.88,1.862,1.641,1.616,2.03,1.62,1.69,1.538,1.38,1.634][i],i));
  bridges.forEach(([a,b,w,h],i)=>stoneBridge(k,a,b,w,h,i===1));
  watersideHall(k);flowerHouse(k);yuan(k);parkside(k);
  if(ctx.streetRhythm){
    // 台地和湖岸有坡度，行人沿途复用步道标高，避免只在两个拐点间直线插值。
    const add=(id,route,n,m)=>{
      const samples=[];
      for(let i=1;i<route.length;i++){
        const [a,b]=route[i-1],[u,v]=route[i];
        const count=Math.ceil(hypot(u-a,v-b)/2.013);
        for(let j=i===1?0:1;j<=count;j++){
          const x=a+(u-a)*j/count,z=b+(v-b)*j/count;
          samples.push([x,z,Math.max(land(x,z),floor(x,z)??-1e3)]);
        }
      }
      ctx.streetRhythm.promenade(id,samples,m,n,6.3,22);
    };
    add(83,routes[0],7,.81);
    add(84,routes[7],10,.53);
    add(85,routes[6],4,.66);
    add(86,routes[3].slice(1),7,.86);
  }
  heights=null;
}
function trail(k,P,w,index){
  const {q,fine,land,area}=k;
  const edge=P.slice(1).map(([x,z],i)=>{
    const [u,v]=P[i],d=hypot(x-u,z-v);
    return {x:u,z:v,dx:(x-u)/d,dz:(z-v)/d,d};
  });
  const half=P.map((_,i)=>{
    const a=edge[i-1]||edge[i],b=edge[i]||a,div=Math.max(.6,1+a.dx*b.dx+a.dz*b.dz);
    return [(a.dz+b.dz)/div,(-a.dx-b.dx)/div];
  });
  const base=(x,z)=>Math.max(2.08,land(x,z))+.14;
  const colors=index===2?['#b7afa0','#b3a794']:index===0?['#dfd8bd','#d5ccaf']:['#d0b499','#d9c2ab'];
  edge.forEach(({x,z,dx,dz,d},i)=>{
    const n=Math.ceil(d/(index===2?.52:1.64)),[X,Z]=half[i],[U,V]=half[i+1];
    function point(t,j=0,m=0){
      const u=x+dx*t*d+j*(X+t*(U-X)),v=z+dz*t*d+j*(Z+t*(V-Z));
      return [u,base(u,v)+m,v];
    }
    for(let j=0;j<n;j++){
      const t=j/n,r=(j+1)/n;
      if(index===0&&i===0&&j===0){
        // 南门原路终点压一次窄缝。
        q.face([point(t,-w),point(t,w),point(-.084,w,-.04),point(-.084,-w,-.04)],colors[0],.164);
      }
      const stripe=(a,b,c,m=0)=>q.face([point(t,a,m),point(t,b,m),point(r,b,m),point(r,a,m)],c,.168);
      stripe(-w,0,colors[j%2]);stripe(0,w,colors[j%2]);
      const side=index===2?.114:.197;
      for(let s of [-1,1]){
        const a=point(t,s*w),b=point(r,s*w);
        q.face([a,b,[b[0],b[1]-.51,b[2]],[a[0],a[1]-.51,a[2]]],'#a18b77',.147);
        stripe(s*w,s*(w-side),index===2?'#88776a':'#946648',.016);
        if(j%6===3&&index!==2)fine.beam(point(t,s*(w-.094),.034),point(r,s*(w-.094),.034),.042,'#ffce8f',.69);
      }
      if(index===2||index===0)fine.beam(point(t,-w+.19,.012),point(t,w-.19,.012),.024,'#927965',.14);
    }
    const e=x+dx*d,f=z+dz*d;
    area(Math.min(x,e)-w,Math.min(z,f)-w,Math.max(x,e)+w,Math.max(z,f)+w,(u,v)=>{
      const t=(u-x)*dx+(v-z)*dz,l=(u-x)*dz-(v-z)*dx;
      if(l*l+Math.max(0,-t,t-d)**2<w*w)return base(u,v);
    });
  });
}
function stoneBridge(k,A,B,w,h,openEnd){
  const {q,fine,land}=k;
  const L=hypot(A[0]-B[0],A[1]-B[1]),r=Math.atan2(B[0]-A[0],B[1]-A[1]);
  const low=Math.max(2.199,land(...A)+.126),high=Math.max(2.199,land(...B)+.126);
  k.pose(A[0],A[1],r);
  const ramp=t=>low+(high-low)*t+4*h*t*(1-t),bottom=t=>ramp(t)-.462-1.663*(2*t-1)**6;
  const white='#eee0c7',bone='#c9baa3',shadow='#9b8f7d',gold='#ffd793';
  const n=Math.ceil(L/1.43),P=(t,x,y)=>[x,ramp(t)+y,L*t];
  k.rectangle(0,L/2,w*2,L+.14,(_,v)=>ramp(.5+v/L));
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    q.face([P(a,-w,0),P(a,w,0),P(b,w,0),P(b,-w,0)],i%2?'#d5c8b8':'#d8cabb',.187);
    q.face([[-w,bottom(a),L*a],[-w,bottom(b),L*b],[w,bottom(b),L*b],[w,bottom(a),L*a]],shadow,.134);
    fine.beam(P(a,-w,.011),P(a,w,.011),.027,shadow,.171);
    for(const s of [-1,1]){
      const u=(w-.16)*s;
      q.face([P(a,w*s,0),P(b,w*s,0),[w*s,bottom(b),L*b],[w*s,bottom(a),L*a]],bone,.256);
      q.beam([w*s,bottom(a),L*a],[w*s,bottom(b),L*b],.11,white,.364,.123);
      if(i===n-1&&openEnd)continue; // 东侧落桥点直连环线，最后一格向两侧打开。
      q.beam(P(a,u,.093),P(b,u,.093),.271,bone,.181,.195);
      q.beam(P(a,u,.998),P(b,u,.998),.164,white,.253,.136);
      q.beam(P(a,u,.716),P(b,u,.716),.138,white,.277,.123);
      fine.beam(P(a,u,.051),P(b,u,.051),.284,gold,.78,.033);
      for(let j=1;j<5;j++)fine.box(...P(a+(b-a)*j/5,u,.41),.128,.569,.097,bone,.312);
      if(i%2===0||i===n-1){
        const t=i===n-1?1:a;
        q.box(...P(t,u,.598),.238,1.206,.243,white,.246);
        q.box(...P(t,u,1.175),.315,.12,.32,bone,.31);
        q.orb(...P(t,u,1.361),.145,.188,.147,i%4?white:gold,i%4?.19:.943,1);
      }
      k.solid(u,(a+b)*L/2,.156,L/n,ramp(a)-.48,ramp(b)+1.29);
    }
  }
  k.pose();
}
