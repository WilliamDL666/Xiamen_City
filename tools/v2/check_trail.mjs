// 从仓库根运行 node tools/v2/check_trail.mjs。离线核验步道拓扑、上下层选择和专用桥索引。
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildTrails} from '../../v2/trail.js';
import {decks} from '../../v2/trail_data.js';

const world=JSON.parse(await readFile(new URL('../../v2/data/world.json',import.meta.url),'utf8'));
const {chains,tours,query,stops,segments}=buildTrails();
const point=p=>[p.x,p.z,p.y];
const eq=(a,b)=>assert.deepEqual(point(a),point(b));
const [x0,z0,x1,z1]=world.bounds;
const seen=new Set();
const hash=p=>point(p).join(',');
for(const {indices,length} of tours.slice(1)){
  let last;
  for(const i of indices){
    const {pts}=chains[i];
    if(last)eq(last,pts[0]);
    last=pts.at(-1);
    for(const p of pts)seen.add(hash(p));
  }
  assert(length>15000);
}
assert.equal(new Set(decks).size,decks.length);
for(const i of decks)assert.equal(world.decks[i]?.k,'foot','专用桥索引有变 '+i);
let grew=true;
while(grew){
  const n=seen.size;
  for(const c of chains){
    const a=hash(c.pts[0]),b=hash(c.pts.at(-1));
    if(seen.has(a)||seen.has(b))for(const p of c.pts)seen.add(hash(p));
  }
  grew=seen.size>n;
}
const ends=new Set(chains.flatMap(c=>[hash(c.pts[0]),hash(c.pts.at(-1))]));
const locked=new Set();
for(const s of segments)if(!s.open){locked.add(s.a);locked.add(s.b);}
let samples=0,forks=0;
for(const {line,pts} of chains){
  assert(seen.has(hash(pts[0])),'支路脱离主线 '+line);
  for(const p of pts.slice(1,-1))if(ends.has(hash(p))){
    assert(p.hub&&!locked.has(p),'接驳点缺平台或护栏没有开口 '+line);
    forks++;
  }
  for(const path of [pts,[...pts].reverse()]){
    let prev=path[0].y;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.25);
      assert(n>0);
      for(let j=0;j<=n;j++){
        const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
        const h=query(x,z,prev,'floor');
        assert(x>=x0&&x<=x1&&z>=z0&&z<=z1);
        assert(h!==null&&Math.abs(h-y)<.01&&Math.abs(h-prev)<.7,'高差或错层 '+[line,i,x,z,h,y]);
        assert.equal(query(x,z,prev,'rail'),false,'扶手挡路 '+line);
        prev=h;samples++;
      }
    }
  }
}
assert.equal(new Set(stops.map(s=>s.id)).size,20);
for(const s of stops)assert.equal(query(s.x,s.z,s.y,'floor'),s.y,s.title);
assert(forks>=16);
const km=a=>(a.reduce((s,c)=>s+c.d,0)/1000).toFixed(2);
console.log('主线公里数',tours.slice(1).map(t=>(t.length/1000).toFixed(2)),'分岔路径总数',chains.length,'去重长度（公里）',km(chains),'其中环湖',km([chains[19]]),'林间接驳',km(chains.slice(20)),'站点',stops.length,'中段接驳点',forks,'双向采样',samples);
