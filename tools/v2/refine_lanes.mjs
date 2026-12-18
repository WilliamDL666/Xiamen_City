// node tools/v2/refine_lanes.mjs。保留原有行人折线，并用地块的实际步道面与水岸线复核。
// 旧城小巷、湖滨园路两类。编号指向 street.json.peds；有其他专项建模的公园不参与。
import fs from 'node:fs';
const url=p=>new URL('../../v2/data/'+p+'.json',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(url(p),'utf8'));
const {peds}=read('street'),cache=new Map(),{hypot,floor}=Math;
function inside(rings,x,z){
  let hit=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!=(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit;
  }
  return hit;
}
function tile(x,z){
  const id=floor(x/256)+'_'+floor(z/256);
  if(!cache.has(id))cache.set(id,read('c/'+id));
  return cache.get(id);
}
function safe(x,z,core){
  const q=tile(x,z),at=p=>inside(p,x,z);
  return !(q.car.some(at)||q.side.some(at)||q.water.some(a=>at(a[1]))||q.b.some(b=>b.p&&at([b.p])))&&(!core||q.foot.some(at));
}
// 避开已铺的湖岸平台、主次道路缘和人行道。路网、岸线均按原折线取样。
const protectedCells=new Map(),bin=(x,z)=>floor(x/16)*8192+floor(z/16);
function protect(line,r){
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(hypot(u-x,v-z)/2);
    for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n,k=bin(a,b);
      if(!protectedCells.has(k))protectedCells.set(k,[]);
      protectedCells.get(k).push([a,b,r]);
    }
  }
}
for(const {r} of read('lake_edge').lakes)for(const {p} of r)protect(p,5.2);
for(const [k,[,x,z,u,v]] of Object.entries(read('refine/index').tiles)){
  if(u<-2100||x>2400||z>-1900||v<-5150)continue;
  for(const d of read('refine/'+k))protect(d.line||d.path||d.quay,8.5);
}
function overlaps(x,z){
  const k=bin(x,z);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)
    if(protectedCells.get(k+a*8192+b)?.some(([u,v,r])=>hypot(u-x,v-z)<r))return true;
  return false;
}
const lines=[],selected=[
  ['湖滨园路','park',[21406,21414,21405,21407,21412,21413,21689,21692,21700,21718,21727,21734,21790]],
  ['老城街巷','lane',[21600,21606]]
];
const occupied=[];
for(const [district,type,ids] of selected)for(const src of ids){
  const raw=peds[src];if(raw.w!==.8)throw Error('地图步道编号变更 '+src);
  const points=raw.p;
  let line=[];
  function flush(){
    if(line.length>=7){
      lines.push({name:district+' · '+src+'-'+lines.length,type,src,line});
      occupied.push(...line);
    }
    line=[];
  }
  for(let i=1;i<points.length-1;i++){
    const [x,z]=points[i],[a,b]=points[i-1],[c,d]=points[i+1],len=hypot(c-a,d-b);
    if(len<2||overlaps(x,z)||occupied.some(([u,v])=>hypot(u-x,v-z)<3.3)){flush();continue;}
    const side=(x,z)=>safe(x,z,true)&&[-1,1].every(w=>
      safe(x+w*(b-d)/len*.8,z+w*(c-a)/len*.8,true)&&safe(x+w*(b-d)/len*1.46,z+w*(c-a)/len*1.46,false));
    if(!side(x,z)||!side((a+x)/2,(b+z)/2)){flush();continue;}
    line.push([x,z]);
  }
  flush();
}
fs.writeFileSync(url('refine_lanes'),JSON.stringify(lines)+'\n');
console.log(lines.map(l=>[l.name,l.line.length,l.line[0],l.line.at(-1)]));