// © OpenStreetMap contributors (ODbL), 128827158 后埔二路西段，1449314197 梧桐路。
// 梧桐路已有车道，原小地图没有收录。只补到本场景北边界。
// 后埔二路横跨 18_-25 与 19_-25，车道、路面和标线共用接缝。
export const houpu = [[4615.9,-6175.2],[4738.9,-6216.8],[4778.8,-6230.2],[4879.6,-6248.1],[4956.3,-6249.5],[4979.9,-6250],[5025.2,-6246.3],[5043,-6244.9]];
export const wutong = [[5185.8,-7608.1],[5180.6,-7646.2],[5149,-7859.1],[5145,-7884],[5134,-7960]];

const axis=[];
for(let i=1;i<houpu.length;i++){
  const [x,z]=houpu[i-1],[u,v]=houpu[i];
  const n=Math.ceil(Math.hypot(u-x,v-z)/3.7);
  for(let j=0;j<n;j++)axis.push([x+(u-x)*j/n,z+(v-z)*j/n]);
}
axis.push(houpu.at(-1));
function offset(r) {
  return axis.map(([x,z],i)=>{
    const [a,b]=axis[Math.max(i-1,0)], [u,v]=axis[Math.min(i+1,axis.length-1)];
    const k=r/Math.hypot(u-a,v-b);
    return [x-(v-b)*k,z+(u-a)*k];
  });
}

export function linkTraffic(lanes) {
  for(const lane of lanes){
    if(lane.r!==349)continue;
    const near=([x,z])=>Math.hypot(x-5043,z+6245)<3;
    // 续接原有东段，不变动车道编号和存档。
    if(near(lane.p[0]))lane.p=offset(2.2).slice(0,-1).concat(lane.p);
    else if(near(lane.p.at(-1)))lane.p.push(...offset(-2.2).slice(0,-1).reverse());
  }
}

export function linkMap(data) {
  data.roads.push([3,houpu],[4,wutong]);
  data.bld=data.bld.filter(p=>p[0][0]!==4988||p[0][1]!==-6242);
}

export function linkChunk(d,i,j) {
  if(j!==-25||(i!==18&&i!==19))return;
  const inRoad=([x,z])=>x>4618&&x<5041&&axis.some(([u,v])=>Math.hypot(u-x,v-z)<5.8);
  d.t=d.t.filter(p=>!inRoad(p));d.l=d.l.filter(p=>!inRoad(p));
  d.b=d.b.filter(b=>b.n||b.p[0][0]!==4987.8||b.p[0][1]!==-6242.1);
  const clip=(r,skip=0)=>{
    const p=offset(r).slice(skip);
    const k=p.findIndex(q=>q[0]>=4864),a=p[k-1],b=p[k];
    const seam=[4864,a[1]+(b[1]-a[1])*(4864-a[0])/(b[0]-a[0])];
    return i===18?[...p.slice(0,k),seam]:[seam,...p.slice(k)];
  };
  d.car.push([[...clip(4.5),...clip(-4.5).reverse()]]);
  for(const side of [-1,1]){
    d.side.push([[...clip(6.6*side,2),...clip(4.5*side,2).reverse()]]);
    d.mk.e.push(clip(3.93*side,2));
    d.mk.y.push(clip(.15*side,2));
    const edge=clip(5.3*side,4);
    for(let k=side===1?4:8;k<edge.length-1;k+=10){
      const [x,z]=edge[k],[a,b]=edge[k+1];
      const yaw=Math.atan2(z-b,a-x)+(side===1?Math.PI:0);
      d.l.push([x,z,yaw]);
    }
  }
  // 西端丁字口留出转弯空间，避免边线封口。
  if(i===18){
    const ring=d.side[0][0];
    if(ring[0][0]===4608&&ring[0][1]===-6228.79){
      const [a,b,c,e]=ring;
      const at=(u,v,z)=>[u[0]+(v[0]-u[0])*(z-u[1])/(v[1]-u[1]),z];
      d.side.splice(0,1,[[a,b,at(b,c,-6183),at(a,e,-6183)]],[[at(a,e,-6170),at(b,c,-6170),c,e]]);
    }
  }
  d.mk.e=d.mk.e.flatMap(line=>{
    if(i!==18||line[0][0]!==4608||line.at(-1)[0]<4628||line.length!==2)return [line];
    const [a,b]=line;
    if(a[1]>-6184||b[1]<-6168)return [line];
    const point=z=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
    return [[a,point(-6183)],[point(-6170),b]];
  });
}
