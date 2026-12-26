// 厦门岛北端，© OpenStreetMap contributors / ODbL，见 tools/v2/gaoqi_roads.py。
// 中心线只下载一份。街道、导航和路面条带共同使用节点及车道法向。
// 保留原有 street.json 顺序以兼容已保存的比赛和任务。
import {fitout} from './arcade_kit.js?v=1012';
import {basketArch} from './gaoqi_roads_bridge.js?v=1012';

const cell=560;
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const key=([x,z])=>Math.round(x*100)*2000000+Math.round(z*100);
const normal=(a,b)=>{
  const L=length(a,b)||1;
  return [(a[1]-b[1])/L,(b[0]-a[0])/L];
};
const right=(p,lateral)=>[p.x+p.nx*lateral,p.z+p.nz*lateral];

// 在折点用两段切线的交点作路肩。急弯限制斜接，避免出现几十米长的尖角。
function axis(path,junctions,w,edge,bridge,ground){
  const out=[];
  let D=0;
  for(let i=0;i<path.length;i++){
    const p=path[i],a=path[i-1]||p,b=path[i+1]||p;
    const L=length(p,a),[u,v]=normal(a,p),[s,t]=normal(p,b);
    const scale=1/Math.max(.92,1+u*s+v*t);
    const node=junctions.get(key(p));
    D+=L;
    out.push({x:p[0],z:p[1],nx:(u+s)*scale,nz:(v+t)*scale,d:D,j:node.count>=3,pad:Math.max(0,node.half-w*.5)});
  }
  // 同一 OSM way 中的支路口也要在虚线与人行道上留口。
  let last=-1e6;
  for(const p of out){if(p.j)last=p.d+p.pad;p.from=p.d-last;}
  last=1e6;
  for(let j=out.length-1;j>=0;j--){const p=out[j];if(p.j)last=p.d-p.pad;p.to=last-p.d;}
  const chain=[];
  for(let i=1;i<out.length;i++){
    const a=out[i-1],b=out[i],len=b.d-a.d;
    // 只在边界衔接、过水桥面和较长直线上加密。其他路段保留原图曲线。
    const steps=Math.max(1,Math.ceil(len/(Math.max(a.z,b.z)>edge-70?4:bridge?7:38)));
    for(let k=0;k<steps;k++){
      const f=k/steps;
      const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
      chain.push({x,z,d:a.d+len*f,nx:a.nx+(b.nx-a.nx)*f,nz:a.nz+(b.nz-a.nz)*f,
        j:!k&&a.j,from:a.from+len*f,to:b.to+len*(1-f)});
    }
  }
  chain.push(out[out.length-1]);
  // 老路按 Z 平面水平裁切，斜切后的路面半宽为 w/(2*cosθ)。
  // 端面沿原切线投影，过渡段随道路宽度衰减，以免斜接时一侧露地。
  for(const end of [chain[0],chain.at(-1)]){
    if(Math.abs(end.z-edge)>.01||Math.abs(end.nx)<.06)continue;
    const dx=1/end.nx-end.nx,dz=-end.nz;
    const run=Math.min(D,10+(w/2+2.5)*Math.hypot(dx,dz));
    for(const p of chain){
      const f=1-Math.abs(p.d-end.d)/run;
      if(f<=0)continue;
      p.nx+=f*dx;p.nz+=f*dz;
    }
  }
  for(const p of chain){
    const land=ground(p.x,p.z);
    const top=bridge?2+5.4*Math.sin(Math.PI*p.d/D)**2:(land>.38?land:2);
    p.y=top+.073;
    p.water=land<.4;
  }
  return chain;
}

function carriageways(chain,lanes,peds,idx,n,w,one,lvl,deck,walk){
  const count=one?n:Math.max(n,2);
  const pitch=(w-.92)/count;
  const v=[0,15,13,11,8,5][lvl];
  let start=0;
  for(let i=1;i<chain.length;i++){
    if(!chain[i].j&&i!==chain.length-1)continue;
    if(chain[i].d-chain[start].d<.62&&i!==chain.length-1)continue;
    for(let lane=0;lane<count;lane++){
      const backwards=!one&&lane<Math.floor(count*.5);
      const p=[],y=deck?[]:null;
      const offset=(lane-(count-1)*.5)*pitch;
      for(let k=start;k<i;k++){
        const a=chain[k],b=chain[k+1],q=right(a,offset),r=right(b,offset);
        const m=Math.max(1,Math.ceil(length(q,r)/8.8));
        for(let j=0;j<m;j++){
          const f=j/m;
          p.push([q[0]+(r[0]-q[0])*f,q[1]+(r[1]-q[1])*f]);
          if(y)y.push(a.y+(b.y-a.y)*f);
        }
      }
      p.push(right(chain[i],offset));
      if(y)y.push(chain[i].y);
      if(backwards){p.reverse();y?.reverse();}
      if(p.length>2||length(p[0],p[1])>.6)lanes.push({p,r:400000+idx,v,north:true,...(y?{deck:y}:{})});
    }
    if(walk&&chain[i].d-chain[start].d>24&&!deck){
      for(const sign of [-1,1])peds.push({p:chain.slice(start,i+1).map(p=>right(p,sign*(w*.5+1.24))),w:.78,n:1});
    }
    start=i;
  }
}

// 车道线在一个材质内按路宽、单行方向和距路口的实际米数绘制。
// 沥青和铺装纹理复用主城素材，不为每段路分配纹理或单独绘制。
function streetSurface(ctx){
  const T=ctx.THREE;
  const mat=new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-.02});
  const asphalt=ctx.img('asphalt_02'),paving=ctx.img('concrete_pavement');
  mat.userData.noToy=true;
  mat.customProgramCacheKey=()=> 'gaoqi-island-asphalt-2';
  mat.onBeforeCompile=sh=>{
    sh.uniforms.nAsphalt={value:asphalt};sh.uniforms.nPave={value:paving};
    sh.uniforms.nSand=ctx.U.uSand;sh.uniforms.nNight=ctx.U.uNight;
    const vars='varying vec4 vLane; varying vec4 vCut; varying vec2 vNorth;\n';
    sh.vertexShader=vars+'attribute vec4 aLane;attribute vec4 aCut;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLane=aLane;vCut=aCut;vNorth=position.xz;
    `).replace('#include <project_vertex>',`
      #include <project_vertex>
      // 远景地面与道路的深度差接近 24 位深度缓冲精度，给车行道一个单位的优先级。
      if(aCut.z<.5)gl_Position.z-=1.3e-7*gl_Position.w;
    `);
    sh.fragmentShader=vars+'uniform sampler2D nAsphalt,nPave;uniform float nSand,nNight;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float halfW=vLane.z, pitch=(2.*halfW-.92)/abs(vLane.w);
      float x=abs(vLane.x), along=vLane.y, junction=min(vCut.x,vCut.y);
      float margin=halfW-.45;
      vec3 c;
      if(vCut.z>0.5){
        c=mix(texture2D(nPave,vNorth/3.).rgb*.9,vec3(.59,.56,.52),.16);
        c=mix(c,vec3(.31,.325,.326),1.-smoothstep(.02,.19,abs(x-halfW)));
        float curbs=1.-smoothstep(.12,.19,abs(x-halfW-.12));
        c=mix(c,vec3(.59,.56,.51),curbs);
        float tactile=1.-smoothstep(.134,.165,abs(x-halfW-1.43));
        c=mix(c,vec3(.8,.481,.114),tactile*smoothstep(halfW+.5,halfW+1.,junction)*.72);
        c=mix(c,vec3(.79,.79,.77),nSand);
      }else{
        c=mix(texture2D(nAsphalt,vNorth/6.).rgb*vec3(.44,.47,.51),vec3(.124,.136,.149),.27);
        float aa=max(.013,fwidth(vLane.x));
        float line=abs(mod(vLane.x+margin+pitch*.5,pitch)-pitch*.5);
        float fade=1.-smoothstep(.18,.5,aa);
        float J=junction-halfW;
        float cut=smoothstep(4.4,4.65,J);
        // 离交叉口先停线、再留过街空间。路口长度按相接道路中最宽的一条计算。
        if(vCut.w>1.5 && vCut.w<4.5 && halfW>=3.4 && J>.65 && J<4.35){
          float band=smoothstep(.74,.94,J)*(1.-smoothstep(3.36,3.55,J));
          float zebra=1.-smoothstep(.16,.22+aa,abs(fract((vLane.x+.42)/.88)-.5));
          float approach=vLane.w>0.||((vCut.x<vCut.y)!=(vLane.x>0.))?1.:0.;
          float stopLine=approach*(1.-smoothstep(.101,.154+aa,abs(J-4.12)));
          c=mix(c,vec3(.85,.83,.76),max(zebra*band,stopLine)*fade*(1.-smoothstep(margin-.2,margin,x))*.9);
        }
        if(vCut.w<4.5 && fade>.01 && halfW>3.){
          bool middle=vLane.w<0. && abs(vLane.x)<.6;
          float paint=1.-smoothstep(.057,.074+aa,line);
          float dash=step(mod(along,9.),3.1);
          if(middle)paint=1.-smoothstep(.058,.075+aa,abs(x-.116));
          if(x>margin-.3)paint=1.-smoothstep(.055,.075+aa,abs(x-margin));
          else if(!middle)paint*=dash;
          if(abs(vLane.w)<1.5&&halfW<3.)paint=0.;
          c=mix(c,middle?vec3(.96,.58,.09):vec3(.82,.825,.799),paint*cut*fade*.84);
        }
        if(halfW<=3.||vCut.w>=4.5){
          float lip=1.-smoothstep(.08,.19+aa,abs(x-halfW+.18));
          c=mix(c,vec3(.50,.495,.46),lip*fade*smoothstep(.38,.72,J)*.73);
          c*=1.06+.13*exp(-.45*x*x);
        }
        c=mix(c,vec3(.921,.917,.901),nSand);
      }
      diffuseColor.rgb=c;
      totalEmissiveRadiance+=c*nNight*(vCut.z>.5?.197:.139)*vec3(.86,.968,1.21);
    `);
  };
  return mat;
}

function pavement(ctx,group,tiles){
  const T=ctx.THREE,mat=streetSurface(ctx);
  const ids=[];
  for(const tile of tiles.values()){
    const geo=new T.BufferGeometry();
    for(const [name,a,n] of [['position',tile.pos,3],['aLane',tile.lane,4],['aCut',tile.cut,4],['normal',tile.normal,3]]){
      geo.setAttribute(name,new T.Float32BufferAttribute(a,n));
    }
    geo.setIndex(tile.idx);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;
    mesh.frustumCulled=true;group.add(mesh);
    const bs=geo.boundingSphere;
    ids.push([mesh,bs.center.x,bs.center.z,bs.radius]);
  }
  let lastX=Infinity,lastZ=Infinity,lastY=Infinity;
  function update(){
    const {x,y,z}=ctx.camera.position;
    if(Math.abs(x-lastX)+Math.abs(y-lastY)+Math.abs(z-lastZ)<37)return;
    lastX=x;lastY=y;lastZ=z;
    const range=1850+Math.min(14500,Math.max(0,y-50)*7);
    for(const [m,u,v,r] of ids)m.visible=(x-u)**2+(z-v)**2<(range+r)**2;
  }
  update();(ctx.onFrame??=[]).push(update);return update;
}

// 每个路段在相邻接头共用斜接边；同一切线的车道和路肩无缝。
// 人行道低于路面 3 厘米，横街穿过时被沥青自然裁切。
function ribbon(tiles,chain,n,w,one,lvl,walk){
  for(let i=1;i<chain.length;i++){
    const a=chain[i-1],b=chain[i],L=b.d-a.d;
    const id=Math.floor((a.x+b.x)/(cell*2))*512+Math.floor((a.z+b.z)/(cell*2));
    let tile=tiles.get(id);
    if(!tile){tile={pos:[],normal:[],lane:[],cut:[],idx:[]};tiles.set(id,tile);}
    for(let sw=0;sw<=+walk;sw++){
      const wide=w/2+sw*2.5;
      const k=tile.pos.length/3;
      for(const p of [a,b])for(const sign of [-1,1]){
        const at=p===a?0:L;
        const [x,z]=right(p,sign*wide);
        // 在 -7960 的旧道路切口仅做厘米级重叠。
        const edge=Math.abs(p.z+7960)<.01;
        tile.pos.push(x,p.y-.036*sw+(5-lvl)*.002,edge?z+.16:z);
        tile.normal.push(0,1,0);
        tile.lane.push(sign*wide,p.d,w/2,one?n:-Math.max(2,n));
        tile.cut.push(Math.min(a.from,100)+at,Math.min(b.to,100)+L-at,sw,lvl);
      }
      tile.idx.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
}

// 五缘湾桥和市内跨水道路既要看得到也要能承托玩家、汽车；水中不铺陆地。
function waterSpan(K,grid,chain,w,high,walk){
  let distance=0;
  for(let i=1;i<chain.length;i++){
    const a=chain[i-1],b=chain[i],L=b.d-a.d;
    if(!high&&!a.water&&!b.water)continue;
    const half=w/2+(walk?2.5:0);
    const [ax,az]=right(a,half),[bx,bz]=right(b,half),[cx,cz]=right(a,-half),[dx,dz]=right(b,-half);
    for(const [x,z,u,v] of [[ax,az,bx,bz],[cx,cz,dx,dz]]){
      K.panel([[x,a.y,z],[u,b.y,v],[u,b.y-.57,v],[x,a.y-.57,z]],'#c3c9c8');
      K.beam(x,a.y+.81,z,u,b.y+.81,v,.064,'#c3ded9',6);
      K.beam(x,a.y+.28,z,u,b.y+.28,v,.085,'#638fa2',6);
      for(let j=0;j<L;j+=2.8){
        const f=j/L;
        K.tube(x+(u-x)*f,a.y+(b.y-a.y)*f,z+(v-z)*f,.045,.82,'#7295ab',5);
      }
    }
    K.panel([[ax,a.y-.57,az],[cx,a.y-.57,cz],[dx,b.y-.57,dz],[bx,b.y-.57,bz]],'#9ba4ab');
    if(a.d>=distance&&(!high||Math.abs(a.d-chain.at(-1).d/2)>170)){
      K.tube(a.x,-1.4,a.z,1.446,a.y+.9,'#adb6ba',10);
      distance=a.d+32;
    }
    const h=high?7.24:half+.14;
    const seg={a,b,h,ux:b.x-a.x,uz:b.z-a.z,D:L*L};
    for(let x=Math.floor((Math.min(a.x,b.x)-h-1)/32);x<=Math.floor((Math.max(a.x,b.x)+h+1)/32);x++)
      for(let z=Math.floor((Math.min(a.z,b.z)-h-1)/32);z<=Math.floor((Math.max(a.z,b.z)+h+1)/32);z++){
        const id=x*4096+z;
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(seg);
      }
  }
}

export function buildGaoqiLanes({roads,edge},ground,draw){
  const lanes=[],peds=[],mapRoads=[],junctions=new Map();
  for(const [,w,,,ps] of roads)for(let i=0;i<ps.length;i++){
    const k=key(ps[i]),j=junctions.get(k)||{count:0,half:0};
    j.count+=i===0||i===ps.length-1?1:2;
    j.half=Math.max(w*.5,j.half);junctions.set(k,j);
  }
  for(let i=0;i<roads.length;i++){
    const [level,w,n,one,path,name]=roads[i];
    const high=name.startsWith('五缘大桥');
    const walk=level!==5&&(!one||n>1)&&!high;
    const chain=axis(path,junctions,w,edge,high,ground);
    const deck=high||chain.some(p=>p.water);
    carriageways(chain,lanes,peds,i,n,w,one,level,deck,walk);
    if(high)peds.push({p:chain.map(p=>right(p,5.51)),ys:chain.map(p=>p.y+.035),w:.69,n:1});
    draw?.(chain,n,w,one,level,walk,deck,high);
    mapRoads.push([level,path]);
  }
  return {lanes,peds,mapRoads,roads};
}

export async function makeGaoqiRoads(ctx){
  const response=await fetch('data/gaoqi_roads.json?v=1012');
  if(!response.ok)throw Error('岛北道路数据加载失败 '+response.status);
  const data=await response.json(),edge=data.edge;
  const tiles=new Map(),water=new Map();
  const group=new ctx.THREE.Group();group.name='高崎、五缘湾 · 岛北道路';
  const kits=new Map(),frames=[];
  const network=buildGaoqiLanes(data,ctx.ground,(chain,n,w,one,level,walk,deck,high)=>{
    ribbon(tiles,chain,n,w,one,level,walk);
    if(!deck)return;
    const mid=chain[chain.length>>1];
    const id=high?'五缘大桥':Math.floor(mid.x/1250)*50+Math.floor(mid.z/1250);
    if(!kits.has(id))kits.set(id,fitout(ctx.THREE,group,'岛北桥面 · 栏杆与桥墩'));
    waterSpan(kits.get(id),water,chain,w,high,walk);
    if(high)frames.push(chain);
  });
  const at=(x,z,y)=>{
    if(z>edge+1)return null;
    const bucket=water.get(Math.floor(x/32)*4096+Math.floor(z/32));
    if(!bucket)return null;
    for(const {a,b,h,ux,uz,D} of bucket){
      const f=Math.min(1,Math.max(0,((x-a.x)*ux+(z-a.z)*uz)/D));
      if((x-a.x-f*ux)**2+(z-a.z-f*uz)**2<h*h)return a.y+(b.y-a.y)*f;
    }
    return null;
  };
  const metal=[...kits.values()].map(k=>k.flush().children[0].material);
  (ctx.onFrame??=[]).push(()=>{
    const n=ctx.U.uNight.value;
    for(const m of metal)m.color.setRGB(1-.73*n,1-.65*n,1-.53*n);
  });
  basketArch(ctx,group,frames);
  const update=pavement(ctx,group,tiles);
  ctx.surfaces.push(at);ctx.scene.add(group);(ctx.mapRoads??=[]).push(...network.mapRoads);
  return {...network,group,update,surface:at};
}
