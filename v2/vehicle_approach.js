// 坐标取车头 +Z，驾驶位在 +X。寻路和动画共用米制距离，拐弯时不从车身中间抄近路。
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function approach(start,stand,hw,hl){
  const x=hw+.40,z=hl+.52;
  const [u,v]=start;
  const path=[start];
  const add=p=>{if(dist(path.at(-1),p)>.015)path.push(p)};
  if(u<x-.05){
    const end=[z,-z].sort((a,b)=>dist(start,[-x,a])+Math.abs(stand[1]-a)-dist(start,[-x,b])-Math.abs(stand[1]-b))[0];
    const edge=Math.abs(v)>=z-.08?Math.sign(v)*z:end;
    if(u<=-hw&&Math.abs(v)<z)add([-x,edge]);
    if(Math.abs(v)>=z-.08 || u<=-hw || Math.abs(v)>hl-.05)add([x,edge]);
  }
  add(stand);
  // 进弯、出弯留净空，用圆角代替 90° 硬转身。
  const points=[start];
  for(let i=1;i<path.length-1;i++){
    const a=path[i-1],b=path[i],c=path[i+1],step=Math.min(.45,dist(a,b)*.42,dist(c,b)*.42);
    const near=d=>d.map((t,j)=>b[j]+(t-b[j])*step/dist(d,b));
    const l=near(a),r=near(c);
    for(let k=0;k<=6;k++){
      const t=k/6;
      points.push(b.map((t0,j)=>l[j]*(1-t)**2+2*t0*t*(1-t)+r[j]*t*t));
    }
  }
  points.push(stand);
  const lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+dist(points[i-1],points[i]));
  const length=lengths.at(-1);
  function sample(m){
    m=clamp(m,0,length);
    let i=1;while(i<points.length-1&&m>lengths[i])i++;
    const a=points[i-1],b=points[i],k=(m-lengths[i-1])/Math.max(.0001,lengths[i]-lengths[i-1]);
    return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  }
  return {sample,length};
}

// 旧的重置函数只挑车道节点，长直路上有时会叫到几十米外。这里投影到车道线段上，
// 优先选靠驾驶侧、能打开车门的位置，玩家在车道内时沿前进方向错开半个车长。
export function callSite(lanes,x,z,hw,hl,tunnel=false,free=()=>true){
  let best=Infinity,site=null;
  const margin=hw+.97;
  for(const lane of lanes){
    if(!!lane.tunnel!==tunnel)continue;
    for(let i=1;i<lane.p.length;i++){
      const [a,b]=lane.p[i-1],[c,d]=lane.p[i];
      if(x<Math.min(a,c)-24||x>Math.max(a,c)+24||z<Math.min(b,d)-24||z>Math.max(b,d)+24)continue;
      const dx=c-a,dz=d-b,n=Math.hypot(dx,dz);
      if(n<.05)continue;
      const f=dx/n,l=dz/n,s=(x-a)*l-(z-b)*f,along=(x-a)*f+(z-b)*l;
      if(Math.abs(s)>20)continue;
      const lead=Math.abs(s)<margin?hl+1.52:1.06;
      for(const offset of [lead,-lead,lead+2.2,-lead-2.2,0]){
        const t=clamp(along+offset,0,n),g=along-t;
        if(Math.abs(s)<hw+.58&&Math.abs(g)<hl+.75)continue;
        const cost=Math.hypot(s-margin*.8,g+1.05)+Math.hypot(s,g)*.32+(s<0?1.6:0);
        if(cost>=best)continue;
        const px=a+f*t,pz=b+l*t,yaw=Math.atan2(f,l);
        if(!free(px,pz,yaw))continue;
        best=cost;site={x:px,z:pz,yaw};
      }
    }
  }
  return site;
}
