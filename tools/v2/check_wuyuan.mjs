// node tools/v2/check_wuyuan.mjs
// 直接运行游戏的建模、步行和导览逻辑。只记录几何位置，不需要浏览器、Three.js 或本地素材。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareWetland, buildWetland} from '../../v2/wuyuan_wetland.js';
import {swanLake, lilyPond, paths} from '../../v2/wuyuan_wetland_data.js';
import {outings} from '../../v2/outings.js';

const json=name=>JSON.parse(readFileSync(new URL('../../v2/data/'+name+'.json',import.meta.url),'utf8'));
const north=json('gaoqi_land'),original=north.water.length;
prepareWetland(north);
prepareWetland(north);
assert.equal(north.water.length,original+2,'两座水域应各加入一次');
assert.deepEqual(north.water.slice(original),[swanLake,lilyPond]);
north.labels=[];
// 独立射线法核对岛北岸线，预先去掉与公园无关的远岸段。
const edges=[];
for(const ring of [...north.land,...north.water,...north.islets]){
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,z]=ring[i],[u,v]=ring[j];
    if(z!==v&&Math.max(x,u)>7750&&Math.max(z,v)>-8900&&Math.min(z,v)<-7958)edges.push([x,z,u,v]);
  }
}
north.height=(x,z)=>{
  let land=false;
  for(const [a,b,c,d] of edges)if((b>z)!==(d>z)&&a+(z-b)*(c-a)/(d-b)>x)land=!land;
  return land?2:-5;
};

// 只收集实例位置和木桥实际顶面数据，忽略材质、字牌、动物动画和水面三角化。
const plants=[];
class Mesh {
  constructor(geometry,material){this.geometry=geometry;this.material=material;}
}
class Geometry {
  setAttribute(key,data){this[key]=data;}
  setIndex(index){this.index=index;}
  computeVertexNormals(){}
  computeBoundingSphere(){this.boundingSphere={center:{},radius:0};}
}
class Material { userData={}; emissive={setRGB(){}}; }
class Vector {
  constructor(x,y,z){Object.assign(this,{x,y,z});}
  normalize(){return this;}
  clone(){return new Vector(this.x,this.y,this.z);}
  multiplyScalar(){return this;}
  addScaledVector(){return this;}
  cross(){return this;}
  crossVectors(){return this;}
}
const THREE={
  Vector2:Vector,Vector3:Vector,Mesh,BufferGeometry:Geometry,MeshBasicMaterial:Material,MeshLambertMaterial:Material,
  Group:class {children=[];add(...objects){this.children.push(...objects);}},
  Color:class {r=1;g=1;b=1;},CanvasTexture:class {},Matrix4:class {makeScale(){return this;}},
  ShapeUtils:{triangulateShape:()=>[]},
  Float32BufferAttribute:class {constructor(data){this.array=Float32Array.from(data);}},
  Object3D:class {
    position={set:(...v)=>{this.matrix=v;}}; rotation={}; scale={setScalar(){}};
    updateMatrix(){}
  },
  InstancedMesh:class extends Mesh {
    computeBoundingSphere(){this.boundingSphere={center:{},radius:0};}
    setMatrixAt(_,position){plants.push(position);}
  }
};
const ctx={THREE,north,scene:new THREE.Group(),surfaces:[],camera:{position:{x:0,y:0,z:0}},
  U:{uNight:{value:0}},waterMat:()=>({}),toast(){}};
const draw=new Proxy({measureText:()=>({width:256})},{get:(obj,key)=>obj[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>draw})};
try{buildWetland(ctx);}finally{delete globalThis.document;}
const {entrance,lookout,keepClear,removeBlock,root}=ctx.wetland;
assert.equal(ctx.surfaces.length,1);
const [floor]=ctx.surfaces;
const mesh=root.children.find(m=>m.material?.emissive&&m.geometry.uv);
assert(mesh,'未生成栈道桥面');
const {position:{array:vertices},index}=mesh.geometry;
const maze=paths.filter(([,kind])=>kind===2);
assert(maze.length>=62,'迷宫水上桥段缺失');
assert.equal(ctx.mapRoads.length,paths.length,'小地图漏画园路');
let samples=0,segment=0;
const graph=new Map();
for(const [way,,line] of paths){
  for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j],[x,z]=a,[u,v]=b,L=Math.hypot(x-u,z-v);
    assert(L>=.03,'无效路径 '+way);
    for(const [from,to] of [[a,b],[b,a]]){
      if(!graph.has(String(from)))graph.set(String(from),new Set());
      graph.get(String(from)).add(String(to));
    }
    // 顶点按每段四角写入。两端桥面必须分别越过对应端点，左右各留出行人宽度。
    for(let h=0;h<4;h++){
      const k=segment*12+h*3,dx=vertices[k]-x,dz=vertices[k+2]-z;
      const along=(dx*(u-x)+dz*(v-z))/L,side=(dx*(v-z)-dz*(u-x))/L;
      assert(h<2?along<=0:along>=L,'桥面未到达端点 '+way);
      assert(h===0||h===3?side<-.7:side>.7,'桥面太窄 '+way);
      assert(Math.abs(vertices[k+1]-2.1)<.001,'桥面标高错误 '+way);
    }
    const n=Math.ceil(L/.5);
    for(let i=0;i<=n;i++){
      const X=x+(u-x)*i/n,Z=z+(v-z)*i/n;
      for(const offset of [0,.4,-.4])assert.equal(floor(X+(v-z)*offset/L,Z-(u-x)*offset/L),2.1,
        `园路 ${way} 在 ${X},${Z} 附近断开`);
      samples++;
    }
    segment++;
  }
}
assert.equal(index.length,segment*6);
function reachable(start){
  const seen=new Set([String(start)]);
  for(const node of seen)for(const next of graph.get(node)??[])seen.add(next);
  return seen;
}
const seen=reachable(entrance);
for(const [id,,q] of maze)for(const pt of q)assert(seen.has(String(pt)),`西门到不了迷宫桥 ${id}`);
assert(reachable(lookout).has('8435.97,-8241.59'),'观鸟亭与东岸断开');
for(const [x,z] of [[8398,-8267],[7958,-8080]]){
  assert.equal(north.height(x,z),-5,'水域被陆地覆盖');
  assert(keepClear(x,z),'水域未排除普通路树');
}
assert.equal(floor(8398,-8267),null,'湖面出现隐形平台');
let landing;
const trips=outings(ctx,(...pos)=>{landing=pos;});
for(const [id,point] of [['wetland',entrance],['swan',lookout]]){
  const trip=trips.choices.find(o=>o.id===id);
  assert(trip&&trips.enter(trip),'缺少导览 '+id);
  const [x,z,yaw]=landing;
  assert.deepEqual([x,z],point,'导览落点偏离入口 '+id);
  assert(north.labels.some(([u,v])=>u===x&&v===z),'地图落点与导览不同 '+id);
  for(let d=0;d<=3;d+=.25)assert.equal(floor(x+d*Math.sin(yaw),z+d*Math.cos(yaw)),2.1,'落地向前会踩空 '+id);
}

// 从正式路网独立提取旁侧道路，检查所有陆生植株中心及 0.71 米余量。
const lanes=[];
for(const [,width,,,line] of json('gaoqi_roads').roads)for(let j=1;j<line.length;j++){
  const [x,z]=line[j-1],[u,v]=line[j],len=Math.hypot(x-u,z-v);
  if(!len||Math.max(x,u)<7750||Math.min(x,u)>8800||Math.max(z,v)<-8900||Math.min(z,v)>-7930)continue;
  lanes.push([x,z,(u-x)/len,(v-z)/len,len,width/2+.71]);
}
assert(lanes.length>0&&plants.length>500,'未取到足够的植被或车道');
let dry=0;
for(const [x,y,z] of plants){
  assert.equal(floor(x,z),null,`植物落在步道 ${x},${z}`);
  if(y!==2)continue;
  dry++;
  assert.equal(north.height(x,z),2,`陆生植物落在水中 ${x},${z}`);
  for(const [a,b,dx,dz,len,r] of lanes){
    const d=Math.max(0,Math.min(len,(x-a)*dx+(z-b)*dz));
    assert((x-a-d*dx)**2+(z-b-d*dz)**2>=r*r,`植物侵入车道 ${x},${z}`);
  }
}
const {b,t}=json('gaoqi_blocks');
let removed=0;
for(const [,height,xy] of b){
  if(height<20||xy[0]<7970||xy[0]>8210||xy[1]<-8460||xy[1]>-8080)continue;
  const ring=Array.from({length:xy.length/2},(_,i)=>xy.slice(i*2,i*2+2));
  assert(removeBlock(ring),'湿地内出现自动生成的高楼 '+ring[0]);
  removed++;
}
assert(removed>0&&dry>0,'未覆盖高楼与陆生植被');
for(const [x,z] of t)if(x>7770&&x<8780&&z< -7958&&z> -8840&&(north.height(x,z)<0||floor(x,z)!=null))
  assert(keepClear(x,z),'旧树未让开水面或步道');
console.log(`五缘湾通过 · ${paths.length} 条园路，${maze.length} 条迷宫桥，${samples} 组步行采样，2 处导览落点，${plants.length} 株植被，${dry} 株陆生，排除 ${removed} 栋高楼`);
