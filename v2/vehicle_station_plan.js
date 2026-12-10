// 只读既有道路/楼块，选择安全车位和通向临近车道的入口。
export function stationProjection(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],v=dx*dx+dz*dz;if(!v)return null;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/v));return {x:a[0]+t*dx,z:a[1]+t*dz};}
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
export function planStation(ctx,site,buildings=[]){
  const lanes=(ctx.street?.ST?.lanes||[]).filter(l=>{let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const[x,z]of l.p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}return x0<site.x+140&&x1>site.x-140&&z0<site.z+140&&z1>site.z-140;});let best=null,score=Infinity;
  const clear=(x,z,y)=>Number.isFinite(y)&&y>.45&&!ctx.blocked?.(x,z,y)&&!buildings.some(b=>!ctx.cityHidden?.(b)&&inside(b.p,x,z));
  for(const r of [0,10,20,30,40,50,65,85])for(let k=0;k<(r?24:1);k++){
    const x=site.x+Math.cos(k/24*Math.PI*2)*r,z=site.z+Math.sin(k/24*Math.PI*2)*r,y=ctx.ground(x,z);if(!clear(x,z,y))continue;
    let road=null,rd=40;
    for(const l of lanes){if(l.y!=null&&l.y>y+2)continue;for(let i=1;i<l.p.length;i++){const a=l.p[i-1],b=l.p[i];if(Math.min(a[0],b[0])-x>40||x-Math.max(a[0],b[0])>40||Math.min(a[1],b[1])-z>40||z-Math.max(a[1],b[1])>40)continue;const q=stationProjection(x,z,a,b);if(!q)continue;const d=Math.hypot(q.x-x,q.z-z);if(d<rd){road=q;rd=d;}}}
    if(!road||rd<8||rd>32||r+Math.abs(rd-13)*.4>=score)continue;const yaw=Math.atan2(x-road.x,z-road.z),sn=Math.sin(yaw),cs=Math.cos(yaw),W=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];let good=true;
    const carClear=(qx,qz,h)=>{if(!ctx.drive?.hit)return true;const hit=ctx.drive.hit(qx,qz,yaw,h,{hl:3,hw:1.25});return !hit||['car','ped'].includes(ctx.drive.lastHit);};
    for(const u of [-3.8,0,3.8])for(const v of [-5,0,5]){const[qx,qz]=W(u,v),h=ctx.ground(qx,qz);if(!clear(qx,qz,h)||Math.abs(h-y)>.8)good=false;}
    if(!good)continue;
    // 从临近车道到车位中心沿通路采样，不把补能点放到被墙围住的空地。
    for(let t=0;t<=1;t+=.1){const qx=road.x+(x-road.x)*t,qz=road.z+(z-road.z)*t,h=ctx.ground(qx,qz);if(!clear(qx,qz,h)||Math.abs(h-y)>1.2||!carClear(qx,qz,h)){good=false;break;}}
    if(!good)continue;const v=r+Math.abs(rd-13)*.4;if(v<score){score=v;best={x,z,y,yaw,entry:{x:road.x,z:road.z,y:ctx.ground(road.x,road.z),yaw},offset:r};}
  }
  return best;
}
