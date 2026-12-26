// 车头指向前方。站台坐标 +X 朝车尾，+Z 朝车道。车和车站只读同一份线路与停车里程。
import {routeShape,sampleBus} from './bus_rules.js?v=1012';
let loading;
export function routeData(){
  return loading??=fetch(new URL('./data/bus_routes.json',import.meta.url))
    .then(r=>{if(!r.ok)throw Error('公交线路未加载');return r.json()})
    .catch(e=>{loading=null;throw e});
}
export const HALF=10.65;
export function stopKey(id,x,z){
  return id+':'+Math.round(x/4)+':'+Math.round(z/4);
}
export function routeBays(data){
  const pads=new Map();
  for(const r of data.routes){
    const shape=routeShape(r.points),rapid=r.ref.startsWith('快'),off=rapid?4.55:6.2;
    for(const stop of r.stops){
      const q=sampleBus(shape,stop.s),yaw=q.yaw+Math.PI/2,c=Math.cos(yaw),s=Math.sin(yaw);
      const x=q.x-s*off,z=q.z-c*off,id=stopKey(stop.id,x,z);
      if(!pads.has(id))pads.set(id,{name:stop.name,x,z,yaw,c,s,id,rapid,qx:q.x,qz:q.z,refs:[]});
      const refs=pads.get(id).refs;
      if(!refs.includes(r.ref))refs.push(r.ref);
    }
  }
  return pads;
}
export function enabled(ctx){
  const q=new URLSearchParams(globalThis.location?.search);
  return !!ctx && !q.has('oldbus')&&!q.has('oldmodel1010')&&!q.has('oldbusdeck');
}
export function protectPoles(ctx,bays){
  const map=new Map();
  for(const b of bays.values()){
    if(b.rapid)continue;
    for(let i=Math.floor((b.x-1.8)/18);i<=Math.floor((b.x+1.8)/18);i++)
      for(let j=Math.floor((b.z-1.8)/18);j<=Math.floor((b.z+1.8)/18);j++){
        const id=i*8192+j;
        if(!map.has(id))map.set(id,[]);
        map.get(id).push(b);
      }
  }
  ctx.nearStopPole=(x,z,kind)=>{
    const a=map.get(Math.floor(x/18)*8192+Math.floor(z/18));
    if(!a)return false;
    const r=kind==='bench'||kind==='bollard'?1.7:.93;
    return a.some(b=>(x-b.x)**2+(z-b.z)**2<r*r);
  };
}
export function onPlatform(p,b){
  if(!b||Math.abs(p.y-b.y)>1.88)return false;
  const dx=p.x-b.x,dz=p.z-b.z;
  return Math.abs(dx*b.c-dz*b.s)<HALF && dx*b.s+dz*b.c > -2.27 && dx*b.s+dz*b.c<b.edge+.15;
}
// 仅裁本站台的 BRT 外护栏。按端点内插保留高差、法线、隔音板信息和其它高架的栏杆。
export function trimPlatformEdge(seg,b){
  const u=(x,z)=> (x-b.x)*b.c-(z-b.z)*b.s,v=(x,z)=>(x-b.x)*b.s+(z-b.z)*b.c;
  const a=u(...seg.p0),d=u(...seg.p1)-a;
  if(Math.abs(d)<.001)return [seg];
  let lo=(-HALF-a)/d,hi=(HALF-a)/d;
  if(lo>hi)[lo,hi]=[hi,lo];
  lo=Math.max(lo,0);hi=Math.min(hi,1);
  if(lo>=hi)return [seg];
  function slice(t){
    const mix=(x,z)=>x+(z-x)*t;
    const p=seg.p0.map((x,i)=>mix(x,seg.p1[i]));
    const n={...seg.a,y:mix(seg.a.y,seg.b.y),nx:mix(seg.a.nx,seg.b.nx),nz:mix(seg.a.nz,seg.b.nz)};
    const mag=Math.hypot(n.nx,n.nz)||1;
    n.nx/=mag;n.nz/=mag;
    return [p,n];
  }
  const mid=v(...slice((lo+hi)*.5)[0]);
  if(mid < -1.32||mid > b.edge+1.15)return [seg];
  const parts=[];
  if(lo>.002){const [p1,end]=slice(lo);parts.push({...seg,p1,b:end,last:true})}
  if(hi<.998){const [p0,start]=slice(hi);parts.push({...seg,p0,a:start,first:true})}
  b.parts=(b.parts||0)+1;
  return parts;
}
export function splitGuardrails(edges,ways,bays){
  if(!bays?.size)return edges;
  const r=[];
  for(const q of edges){
    if(!ways[q.wi]?.busDeck){r.push(q);continue}
    let split=false;
    for(const b of bays.values()){
      if(!b.rapid||Math.abs(q.p0[0]-b.x)>22||Math.abs(q.p0[1]-b.z)>22)continue;
      const parts=trimPlatformEdge(q,b);
      if(parts[0]===q)continue;
      r.push(...parts);split=true;break;
    }
    if(!split)r.push(q);
  }
  return r;
}

let profile;
export function brtProfile(){
  return profile??=fetch(new URL('./data/brt.json',import.meta.url)).then(r=>r.json()).catch(e=>{profile=null;throw e});
}
// 站牌、站台结构和行驶高度共同从线路断面取高，再匹配当前高架的竖曲线。
export function platformElevation(ctx,brt){
  const segments=brt.routes.flatMap(r=>r.p.slice(1).map((b,i)=>[r.p[i],b]));
  return (x,z)=>{
    let best=Infinity,y=ctx.ground(x,z)+14.6;
    for(const[a,b]of segments){
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
      const d=(x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2;
      if(d<best){best=d;y=a[2]+(b[2]-a[2])*t}
    }
    return ctx.deckYAt?.(x,z,y)??y;
  };
}
