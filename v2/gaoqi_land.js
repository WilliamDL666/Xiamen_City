// 厦门本岛北段。地面、近岸水色、步行判定和地图共用 OSM 多边形。
// 分带查找边界，避免为每次路面采样都遍历全岛；保留原南侧地块和道路编号。
import {buildBay} from './gaoqi_bay.js?v=1012';
import {buildWaterfront} from './wuyuan_wharf.js?v=1012';
import {prepareWetland,buildWetland} from './wuyuan_wetland.js?v=1012';
const edge=-7960;
export async function northernCoast(){
  const res=await fetch('data/gaoqi_land.json?v=1012');
  if(!res.ok)throw Error('岛北岸线加载失败 '+res.status);
  const data=await res.json(),rows=new Map();
  prepareWetland(data);
  for(const ring of [...data.land,...data.water,...data.islets]){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if(b===d)continue;
      const e=[a,b,c,d];
      for(let k=Math.floor(Math.min(b,d)/16);k<=Math.floor(Math.max(b,d)/16);k++){
        if(!rows.has(k))rows.set(k,[]);
        rows.get(k).push(e);
      }
    }
  }
  function height(x,z){
    const row=rows.get(Math.floor(z/16));
    if(!row)return -5;
    let inside=false;
    for(let i=0;i<row.length;i++){
      const e=row[i];
      if((e[1]>z)!==(e[3]>z)&&x<e[0]+(e[2]-e[0])*(z-e[1])/(e[3]-e[1]))inside=!inside;
    }
    return inside?2:-5;
  }
  return {...data,height};
}

// 近岸色带跨过旧地形首行。南侧沿用原高程数据，不改变任何图块或高架的索引。
export function shoreGrid(G,GH,north){
  const extra=Math.ceil((G.z0+13400)/G.cell),nx=G.nx,nz=G.nz+extra,z0=G.z0-extra*G.cell;
  const heights=new Float32Array(nx*nz);
  heights.set(GH,extra*nx);
  for(let j=0;z0+j*G.cell<edge;j++){
    const z=z0+j*G.cell;
    for(let i=0;i<nx;i++)heights[j*nx+i]=north.height(G.x0+i*G.cell,z);
  }
  return {nx,nz,z0,heights};
}
export function drawNorth(ctx,north){
  const T=ctx.THREE;
  ctx.north=north;
  ctx.camBounds=[ctx.W.bounds[0],-13450,ctx.W.bounds[2],ctx.W.bounds[3]];
  ctx.mapLand=[...north.land,...north.islets].map(r=>[r]);
  const root=new T.Group();root.name='湖里北岸 · 高崎至五通';ctx.scene.add(root);
  const map=document.createElement('canvas');
  map.width=2048;map.height=1024;
  const g=map.getContext('2d');
  g.setTransform(1/6,0,0,1/6,200,2350);
  function fill(r,col){
    g.fillStyle=col;g.beginPath();
    for(const [x,z] of r)g.lineTo(x,z);
    g.closePath();g.fill();
  }
  // 港区、空港和居住区按真实地块边界铺底。近处地面叠加细小的铺装缝和色差。
  g.fillStyle='#a7b690';g.fillRect(-1200,-14100,12288,6144);
  const palette={aerodrome:'#8faa62',commercial:'#c8c4b9',residential:'#d6c8ae',
    industrial:'#a8afb1',retail:'#dbc4a4',railway:'#9e9f96',brownfield:'#c5b594',construction:'#c5ae8a'};
  for(const [type,ring] of north.zones)fill(ring,palette[type]||'#b0be88');
  for(const ring of [...north.green,...north.islets])fill(ring,'#7cab58');
  const mask=new T.CanvasTexture(map);mask.colorSpace=T.SRGBColorSpace;mask.flipY=false;
  // 楼脚与树影烘进已有用地图，分区保留地块材质，不增加渲染通道。
  north.stamp=(buildings,trees)=>{
    if(/oldnorthfloor/.test(location.search))return;
    g.save();g.lineJoin='round';
    for(const [s,h,a]of buildings){
      g.beginPath();for(let j=0;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);g.closePath();
      g.fillStyle=s===8?'#babfc0':s===3?'#dec8ad':s===2?'#cccaba':'#cdc2ac';
      g.lineWidth=s===8?15:9;g.strokeStyle=g.fillStyle;g.stroke();g.fill();
      g.lineWidth=4;g.strokeStyle='rgba(45,58,76,.56)';g.stroke();
    }
    g.fillStyle='rgba(25,87,64,.26)';g.beginPath();
    for(const [x,z,h] of trees)if(h>4){
      g.moveTo(x+h*.43,z);g.arc(x,z,h*.43,0,Math.PI*2);
    }
    g.fill();g.restore();mask.needsUpdate=true;
  };
  const material=new T.MeshLambertMaterial({map:mask,side:T.DoubleSide});
  material.userData.noToy=true;
  const grain=ctx.img('concrete_wall_008'),meadow=ctx.img('aerial_grass_rock');
  material.onBeforeCompile=shader=>{
    shader.uniforms.uGrain={value:grain};
    shader.uniforms.uMeadow={value:meadow};shader.uniforms.uNNight=ctx.U.uNight;
    shader.vertexShader='varying vec2 vParcel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vParcel=position.xz;');
    shader.fragmentShader='varying vec2 vParcel;uniform sampler2D uGrain,uMeadow;uniform float uNNight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 q=vParcel/vec2(1.05,.59),aa=max(vec2(.001),fwidth(q)*.5);
      q.x+=.5*mod(floor(q.y),2.);
      vec2 joint=1.-smoothstep(vec2(.005,.009)-aa,vec2(.005,.009)+aa,.5-abs(fract(q)-.5));
      float fine=1.-smoothstep(.07,.48,length(aa));
      float h=fract(dot(fract(floor(q)*vec2(.1031,.1030)),vec2(15.53,19.31)));
      float lawn=smoothstep(.015,.12,diffuseColor.g-diffuseColor.r);
      float tileTint=.9+.45*texture2D(uGrain,vParcel*.24).g+fine*((h-.5)*.099-.32*max(joint.x,joint.y));
      float bed=smoothstep(.064,.31,texture2D(uGrain,vParcel*.0087).r);
      float grass=.81+.66*texture2D(uMeadow,vParcel*.072).g+.19*bed;
      vec2 joints=abs(fract(vParcel*.22)-.5);
      float coarse=1.-smoothstep(.001,.006+.22*aa.x,min(joints.x,joints.y));
      tileTint*=.95+.087*bed-.17*coarse*fine;
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.126,.303,.126),vec3(.358,.561,.108),bed),.34*lawn);
      diffuseColor.rgb*=mix(vec3(tileTint),vec3(.92,1.04,.98)*grass,lawn);
    `).replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=uNNight*diffuseColor.rgb*vec3(.083,.109,.139);
    `);
  };
  const ring=north.land[0],all=[ring,...north.water,...north.islets],p=[],idx=[],uv=[],wall=[],clr=[];
  const vectors=all.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
  const count=1+north.water.length;
  for(const t of T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1,count)))idx.push(t[0],t[1],t[2]);
  let base=vectors.slice(0,count).reduce((n,r)=>n+r.length,0);
  for(const r of vectors.slice(count)){
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(r,[]))idx.push(base+a,base+b,base+c);
    base+=r.length;
  }
  const shades=['#a5adb1','#6e8689','#a6a58a','#838867'].map(c=>new T.Color(c));
  for(const path of all){
    const lake=path!==ring;
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],[u,v]=path[(i+1)%path.length];
      p.push(x,2,z);uv.push((x+1200)/12288,(z+14100)/6144);
      if(z===edge&&v===edge)continue;
      for(const [a,y,b] of [[x,2,z],[x,-1,z],[u,2,v],[x,-1,z],[u,-1,v],[u,2,v]]){
        wall.push(a,y,b);
        const c=shades[(lake?2:0)+(y<1?1:0)];
        clr.push(c.r,c.g,c.b);
      }
    }
  }
  const tile=new T.BufferGeometry();
  const buffer=(v,n=3)=>new T.Float32BufferAttribute(v,n);
  tile.setIndex(idx);tile.setAttribute('position',buffer(p));tile.setAttribute('uv',buffer(uv,2));
  tile.computeVertexNormals();
  const floor=new T.Mesh(tile,material);floor.receiveShadow=true;root.add(floor);
  const bank=new T.BufferGeometry();
  bank.setAttribute('position',buffer(wall));bank.setAttribute('color',buffer(clr));bank.computeVertexNormals();
  root.add(new T.Mesh(bank,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})));
  buildBay(ctx,north);
  buildWetland(ctx);
  buildWaterfront(ctx,north);
  root.name='岛北 · 湖里沿海与五缘湾';
  return root;
}
