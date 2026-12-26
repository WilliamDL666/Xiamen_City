// 乘客和接单司机共用 rideGraph 的有向路网。路肩取道路右侧，沿人行路线择近落脚。
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function rideQuote(metres,tier){
  return Math.round((10+metres*.0025)*[1,1.5,2][tier]);
}

// 长车在弯道内侧会切角。发车前沿轨迹扫一遍车身，在有空间的路段平缓侧移。
// 只修正局部渲染姿态，里程、计价、上下客位置以及存档中的原始节点保持一致。
function guardTurns(ctx,len,base,obstacles){
  if((!ctx?.railBox&&!ctx?.supportAt)||len<18)return base;
  function blocked(p,k=0,tight=false){
    const L=tight?2.65:2.76,W=tight?1.065:1.17,yaw=p.yaw;
    const u=Math.sin(yaw),w=Math.cos(yaw),x=p.x-w*k,z=p.z+u*k;
    const a=L*u,b=L*w,c=W*w,d=W*u;
    const corners=[[x+a-c,z+b+d],[x+a+c,z+b-d],[x-a+c,z-b-d],[x-a-c,z-b+d]];
    return ctx.railBox?.(corners,p.y+.3)||
      (ctx.supportAt&&(ctx.supportAt(x,z,p.y+.5)||corners.some(([u,v])=>ctx.supportAt(u,v,p.y+.5))))||
      (k!==0&&ctx.blockedB?.(x,z,p.y));
  }
  const zones=[];
  for(let s=5;s<len-5;s+=1){
    const p=base(s);
    if(!blocked(p))continue;
    const q=zones.at(-1);
    if(q&&s-q.b<14)q.b=s;
    else zones.push({a:s,b:s});
  }
  const shifts=[];
  for(const {a,b} of zones){
    const pts=[];let found=false;
    for(let s=Math.max(0,a-3.6);s<Math.min(len,b+3.7);s+=.6)pts.push(base(s));
    for(let i=1;i<=20;i++){
      const k=(i%2?1:-1)*Math.ceil(i/2)*.188;
      if(pts.some(p=>blocked(p,k)))continue;
      found=true;shifts.push({a:a-3.6,b:b+3.6,k});break;
    }
    // 附加余量不足但真实轮廓可通过的窄道无需绕行。
    if(!found&&pts.some(p=>blocked(p,0,true)))for(let s=a;s<=b;s+=5)obstacles.push(base(s));
  }
  if(!shifts.length)return base;
  // 邻近的弯道在中点平顺交接，避免两段渐变相交的地方突然换边。
  for(let i=0;i<shifts.length;i++){
    const q=shifts[i],prev=shifts[i-1],next=shifts[i+1];
    q.before=Math.min(15,prev?(q.a-prev.b)/2:q.a);
    q.after=Math.min(15,next?(next.a-q.b)/2:len-q.b);
  }
  return s=>{
    const p=base(s);
    for(const {a,b,k,before,after} of shifts){
      const dir=s<a?1:s>b?-1:0;
      const span=dir>0?before:after;
      const t=dir>0?(a-s)/span:dir<0?(s-b)/span:0;
      if(t>=1)continue;
      const d=k*(1-t*t*(3-2*t)),slope=dir*k*6*t*(1-t)/span;
      p.x-=Math.cos(p.yaw)*d;p.z+=Math.sin(p.yaw)*d;
      p.yaw-=Math.atan(slope);
      break;
    }
    return p;
  };
}

export function cabPath(route,ground,ctx){
  let sum=0;
  const p=route.pts.map(([x,z,y],i,a)=>{
    if(i)sum+=distance(a[i-1],a[i]);
    return {x,z,y:y??ground(x,z),s:sum};
  });
  function at(s){
    s=clamp(s,0,sum);
    let a=0,b=p.length-1;
    while(b>a+1){const m=(a+b)>>1;if(p[m].s<=s)a=m;else b=m;}
    const u=p[a],v=p[b],t=(s-u.s)/Math.max(.001,v.s-u.s);
    return {x:u.x+(v.x-u.x)*t,z:u.z+(v.z-u.z)*t,y:u.y+(v.y-u.y)*t};
  }
  function basePose(s){
    const u=at(s-3.2),v=at(s+3.2),pt=at(s);
    // 斜接段的两端用等距三点平滑，仅调整弯道，起终点与停车位保持重合。
    const span=Math.min(2.94,s*.52,(sum-s)*.52);
    if(span>0){
      const left=at(s-span),right=at(s+span);
      pt.x+=.214*(left.x+right.x-2*pt.x);pt.z+=.214*(left.z+right.z-2*pt.z);
    }
    return {...pt,yaw:Math.atan2(v.x-u.x,v.z-u.z),pitch:clamp(-Math.atan2(v.y-u.y,Math.hypot(v.x-u.x,v.z-u.z)),-.2,.2)};
  }
  const obstacles=[],pose=guardTurns(ctx,sum,basePose,obstacles);
  return {len:sum,pose,pts:route.pts,obstacles};
}

export function streetPlanner(ctx,ride,blocked){
  const {streetStops,findRoute}=ride,{ground}=ctx;
  let pavement,medians;
  // 绿化带属于街景网格，旧路网的点位碰撞不会命中它。仅检查候选上、下车点附近的环。
  function median(x,z){
    if(!medians)medians=(ctx.street.ST.med||[]).map(({o})=>{
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
      for(const [a,b] of o){x0=Math.min(x0,a);z0=Math.min(z0,b);x1=Math.max(x1,a);z1=Math.max(z1,b);}
      return {o,x0,x1,z0,z1};
    });
    return medians.some(({o,x0,x1,z0,z1})=>{
      if(x<x0||x>x1||z<z0||z>z1)return false;
      let inside=false;
      for(let j=0,i=o.length-1;j<o.length;i=j++){
        const [a,b]=o[i],[c,d]=o[j];
        if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
      }
      return inside;
    });
  }
  function valid(x,z,y){
    const g=ground(x,z);
    return g>.45&&Math.abs(g-y)<1.2&&!ctx.bikeHole?.(x,z)&&!blocked(x,z,g)&&!median(x,z);
  }
  function stop(pt,dx,dz){
    const [x,z]=pt,y=ground(x,z),len=Math.hypot(dx,dz)||1;
    dx/=len;dz/=len;
    if(ctx.railBox){
      const box=[[2.76,1.72],[2.76,-1.17],[-2.76,-1.17],[-2.76,1.72]].map(([s,k])=>[x+dx*s-dz*k,z+dz*s+dx*k]);
      if(ctx.railBox(box,y+.3))return null;
    }
    // 预留前后保险杠、右后门开启空间，排除树池、绿篱、台阶和停车障碍。
    for(const along of [-2.42,-1.1,0,1.3,2.42])for(const right of [-.32,.55,1.42]){
      if(!valid(x+along*dx-right*dz,z+along*dz+right*dx,y))return null;
    }
    const doorX=x-.95*dx-2.09*dz,doorZ=z-.95*dz+2.09*dx;
    if(!valid(doorX,doorZ,y))return null;
    // 柜体或围栏夹在车与人行道之间时，排除隔栏下车点。
    function clear(a,b){
      const n=Math.ceil(Math.hypot(a-doorX,b-doorZ)/.48);
      for(let j=1;j<=n;j++){
        const xx=doorX+(a-doorX)*j/n,zz=doorZ+(b-doorZ)*j/n;
        if(!valid(xx,zz,y))return false;
      }
      return true;
    }
    if(!pavement) pavement=(ctx.street.ST.peds||[]).flatMap(l=>l.p);
    let side=null,best=9;
    for(const [a,b] of pavement){
      if(Math.abs(x-a)>13||Math.abs(z-b)>13)continue;
      const right=dx*(b-z)-dz*(a-x),forward=dx*(a-x)+dz*(b-z);
      if(right<2.1||right>6||Math.abs(forward)>3)continue;
      const score=Math.abs(forward+.95)*1.4+Math.abs(right-3.5);
      if(score<best&&clear(a,b)){side=[a,b];best=score;}
    }
    if(!side)for(const d of [2.7,3.2,4,4.6]){
      const a=x-dz*d-dx*.95,b=z+dx*d-dz*.95;
      if(clear(a,b)){side=[a,b];break;}
    }
    return side?{x:side[0],z:side[1],yaw:Math.atan2(dz,-dx)}:null;
  }
  // 允许多个近邻入口，避免孤立的道路端点或单行道使整片街区无法打车。
  function nearby(x,z,radius=260){
    return streetStops(x,z,radius).filter(({p:[x,z]})=>{
      const y=ground(x,z);
      return y>.45&&!ctx.camBlocked?.(x,z,y);
    });
  }
  // 同一条车道最近的采样点可能正对树池或单行道末端。保留其前后可停位置，
  // 并优先考虑面向入口的车道，避免把商场另一面当作几米外就能走到的地点。
  function access(place,lanes,radius){
    const options=[];
    for(const o of lanes){
      const {p,L}=o.l;
      const shifts=o.d<=lanes[0].d+60?[0,-2,2,-5,5]:[0];
      for(const shift of shifts){
        const k=o.k+shift;
        if(k<1||k>=p.length-1||Math.abs(L[k]-L[o.k])>36)continue;
        const [x,z]=p[k],d=Math.hypot(x-place.x,z-place.z);
        if(d>radius)continue;
        const yaw=Math.atan2(p[k+1][0]-x,p[k+1][1]-z);
        const n=d<55?1:Math.ceil(d/3);
        let walls=0;
        for(let i=1;i<n&&walls<3;i++){
          const u=x+(place.x-x)*i/n,v=z+(place.z-z)*i/n,y=ground(u,v);
          if(y<=.45||ctx.blockedB?.(u,v,y))walls++;
        }
        options.push({...o,k,id:o.id+shift,p:p[k],yaw,d:d*2+(walls>=3?240:0)});
      }
    }
    return options.sort((a,b)=>a.d-b.d);
  }
  function pickupRoute(origin){
    // 由同一条有向车道的上游出发，若刚好处在路口则从可达支路派车。
    const {k,l,p}=origin;
    let j=k;
    while(j>0&&l.L[k]-l.L[j]<96)j--;
    if(l.L[k]-l.L[j]>38)return {pts:l.p.slice(j,k+1)};
    const [x,z]=p;
    for(const [dx,dz] of [[-96,0],[0,96],[96,0],[0,-96]]){
      const r=findRoute(x+dx,z+dz,undefined,x,z);
      if(r&&r.len>28&&r.len<325&&distance(r.end,p)<2)return r;
    }
    return j<k&&l.L[k]-l.L[j]>7?{pts:l.p.slice(j,k+1)}:null;
  }
  function plan(P,dest,change=false,radius=260,opposite=null){
    const from=nearby(P.x,P.z,radius),to=nearby(dest.x,dest.z,radius);
    if(!from.length)return {error:'附近没有合适的上车点，请先到可通车的街边。'};
    if(!to.length)return {error:'目的地附近没有可停车的车道，请改选入口或换乘。'};
    const direct=Math.hypot(P.x-dest.x,P.z-dest.z);
    const limit=change?radius:Math.min(radius,direct*.68);
    const stops={from:change?from.filter(o=>o.d<9&&Math.cos(o.yaw-P.yaw)>.1):
      access(P,from,limit).filter(o=>o.k>1&&(opposite===null||Math.cos(o.yaw-opposite)<-.6)),
      to:access(dest,to,limit)};
    for(let j=0;j<6&&stops.from.length&&stops.to.length;j++){
      const r=findRoute(P.x,P.z,change?P.yaw:undefined,dest.x,dest.z,stops);
      if(!r||r.len<32||r.len>direct*4+950)break;
      const o=stops.from.find(o=>o.id===r.startId);
      const feeder=change?null:pickupRoute(o);
      if(change)r.pts.unshift([P.x,P.z,P.y]);
      const start=cabPath(r,ground,ctx),feed=feeder&&cabPath(feeder,ground,ctx);
      if(feed?.obstacles.length&&!change){
        stops.from=stops.from.filter(a=>a.id!==o.id);continue;
      }
      if(start.obstacles.length){
        // 跨越护栏的整条车道无法用微调方向解决，退回选路尝试相邻车道。
        (stops.obstacles??=[]).push(...start.obstacles);continue;
      }
      const at=start.pose(0),come=feed?.pose(feed.len);
      const pick=change?null:stop(r.pts[0],Math.sin(at.yaw),Math.cos(at.yaw));
      if(!change&&(!feed||!pick||Math.cos(come.yaw-at.yaw)<.75)){
        stops.from=stops.from.filter(a=>a.id!==o.id);continue;
      }
      const end=start.pose(start.len),drop=stop(r.end,Math.sin(end.yaw),Math.cos(end.yaw));
      if(!drop){stops.to=stops.to.filter(a=>distance(a.p,r.end)>1);continue;}
      const walk=Math.round(Math.hypot(drop.x-dest.x,drop.z-dest.z));
      const entry=pick?Math.round(Math.hypot(P.x-pick.x,P.z-pick.z)):0;
      if(!change&&entry+walk>=direct)return {error:'这段路直接步行更近，无需叫车。'};
      return {dest,pick,drop,feed,path:start,walk,curb:end.yaw,entry,at,end};
    }
    if(!change&&limit<radius)return {error:'附近没有合适的短途车道，建议步行到目的地。'};
    if(!change&&radius===260)return plan(P,dest,false,405,opposite);
    return {error:'没有连通且能安全停靠的车道，请换一个路口或目的地。'};
  }
  return {plan,nearby};
}
