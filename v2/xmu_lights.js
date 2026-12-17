// 嘉庚楼群。直接给原建筑的窗玻璃、廊墙、红砖、石柱和歇山瓦面补夜色。
// 不加实时光源，窗扇和明暗变化固定在建筑上，关闭夜景时保留日间材质。
const old=new URLSearchParams(location.search).has('oldharbour');

// Blender 按材质合并了所有门窗。同一片窗格用相同的局部坐标，包括拱顶的三角扇。
function paneCoordinates(T,g,seed) {
  const a=g.attributes.position,index=g.index?.array,n=a.count;
  const leader=Int32Array.from({length:n},(_,i)=>i),weld=new Map();
  function find(i) {
    while(leader[i]!==i){leader[i]=leader[leader[i]];i=leader[i];}
    return i;
  }
  for(let i=0;i<n;i++) {
    const k=Math.round(a.getX(i)*1000)+','+Math.round(a.getY(i)*1000)+','+Math.round(a.getZ(i)*1000);
    const j=weld.get(k);
    if(j!==undefined)leader[i]=j;else weld.set(k,i);
  }
  for(let i=0,m=index?index.length:n;i<m;i+=3) {
    const r=find(index?index[i]:i);
    leader[find(index?index[i+1]:i+1)]=r;
    leader[find(index?index[i+2]:i+2)]=r;
  }
  const bounds=new Map(),uv=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const j=find(i),x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    const b=bounds.get(j);
    if(!b)bounds.set(j,[x,y,z,x,y,z]);
    else {
      b[0]=Math.min(x,b[0]);b[1]=Math.min(y,b[1]);b[2]=Math.min(z,b[2]);
      b[3]=Math.max(x,b[3]);b[4]=Math.max(y,b[4]);b[5]=Math.max(z,b[5]);
    }
  }
  for(const b of bounds.values()) {
    const h=Math.sin(seed+b[0]*127.1+b[1]*33.9+b[2]*87.1)*223.74;
    b[6]=h-Math.floor(h);
  }
  for(let i=0;i<n;i++){
    const b=bounds.get(find(i)),axis=b[3]-b[0]>b[5]-b[2]?0:2;
    uv[3*i]=((axis?a.getZ(i):a.getX(i))-b[axis])/Math.max(.01,b[3+axis]-b[axis]);
    uv[3*i+1]=(a.getY(i)-b[1])/Math.max(.01,b[4]-b[1]);
    uv[3*i+2]=b[6];
  }
  g.setAttribute('archCell',new T.BufferAttribute(uv,3));
}

const facade=`
    vec3 local=galleryPoint;
    float storey=fract((local.y-.60)/galleryParams.x);
    float interval=abs(fract((local.x+local.z)*.151+.5)-.50);
    float falloff=1.-smoothstep(0.,.39,interval);
    float spread=(1.-smoothstep(.03,.72,storey))*(.21+.79*falloff);
    float crown=1.-smoothstep(0.,.20,1.-storey);
    float apron=1.-smoothstep(.5,8.7,local.y);
    vec3 moonWash=vec3(.129,.166,.292);
    vec3 stoneWash=vec3(1.,.572,.264);
    float glaze=galleryParams.y;
    float gable=galleryParams.z;
    float amber=.069+.14*apron+spread*.32+crown*.138;
    // 檐底、瓦垄和花岗岩分开照明。暖光集中在入口和柱基，二楼以上保留月光。
    vec3 tint=moonWash+stoneWash*(amber+glaze*.122);
    tint=mix(tint,vec3(.525,.426,.398)+stoneWash*falloff*.11,gable);
    totalEmissiveRadiance+=galleryNight*(diffuseColor.rgb*tint+glaze*stoneWash*.035);
`;
const openings=`
    vec2 p=galleryCell.xy;
    float dice=galleryCell.z;
    vec2 off=abs(p-.5);
    float sill=smoothstep(.0,.085,p.y)*(1.-smoothstep(.39,.51,off.x));
    float cornice=1.-smoothstep(.05,.95,length((p-vec2(.5,.73))*vec2(1.56,2.3)));
    vec3 lamplight=vec3(1.,.609,.28);
    if(galleryParams.y<1.5) {
      // 教室、图书馆以中性白为主，宿舍暖色灯和熄灯窗交错。
      float occupied=1.-smoothstep(galleryParams.x-.025,galleryParams.x+.025,dice+galleryLate*.24);
      vec3 lamp=mix(vec3(1.21,.747,.377),vec3(.69,.86,1.05),step(galleryParams.z,fract(dice*16.)));
      float curtain=smoothstep(.18+.15*fract(dice*7.),.42,off.x);
      float frame=smoothstep(.012,.028,min(off.x,abs(p.y-.76)));
      float shelf=smoothstep(.025,.105,p.y)*mix(.36,1.,smoothstep(.12,.19,p.y+.12*p.x));
      vec3 blue=vec3(.021,.075,.186)*(.58+p.y+.28*step(.51,fract(dice*44.)));
      vec3 interior=lamp*(.53+.6*cornice)*frame*shelf*(1.-.67*curtain)*(.7+.55*fract(dice*11.));
      totalEmissiveRadiance=mix(totalEmissiveRadiance,blue+interior*occupied*sill,clamp(galleryNight*1.8,0.,1.));
    } else if(galleryParams.y<2.5) {
      // 带进深的拱廊背墙，拱顶嵌入小灯，不在门洞前加板。
      float bulb=1.-smoothstep(.038,.086,length((p-vec2(.5,.846))*vec2(1.,1.63)));
      totalEmissiveRadiance+=galleryNight*(vec3(.177,.153,.168)+lamplight*(.849*cornice+1.38*bulb));
    } else {
      float pane=(1.-smoothstep(.37,.392,off.x))*smoothstep(.49,.502,p.y)*(1.-smoothstep(.827,.848,p.y));
      float lit=pane*step(.035,off.x)*(.3+.48*fract(dice*11.));
      totalEmissiveRadiance+=galleryNight*(vec3(.066,.056,.059)+lamplight*(.113*cornice+lit+.08*sill));
    }
`;

function wash(T,b,key,mesh,night,late) {
  const m=mesh.material;
  if(!m?.isMeshStandardMaterial||!m.name.startsWith('jg_'))return;
  const type=m.name.slice(3),pane=type==='glass'?1:type==='inner'?2:type==='void'?3:0;
  if(pane)paneCoordinates(T,mesh.geometry,b.c[0]+b.c[1]);
  if(m.userData.galleryLight)return;
  m.userData.galleryLight=true;
  const dorm=key.startsWith('fr_'),dining=key==='ng_canteen';
  const settings=pane?new T.Vector3(dorm?.54:dining?.92:.72,pane,dorm?.75:.42):
    new T.Vector3(dorm?3.4:3.6,/stone|soffit|wood|bronze/.test(type)?1:0,/tile|green/.test(type)?1:0);
  const before=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>oldKey+(pane?':campus-window':':campus-brick');
  m.onBeforeCompile=function(sh,renderer){
    before.call(this,sh,renderer);
    Object.assign(sh.uniforms,{galleryNight:night,galleryParams:{value:settings},galleryLate:late});
    const varying=pane?'varying vec3 galleryCell;':'varying vec3 galleryPoint;attribute vec4 srcPos;';   // srcPos：远处合并过的楼才有，存原来的坐标（far_merge.js）
    sh.vertexShader=varying+(pane?'attribute vec3 archCell;':'')+'\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n'+(pane?'galleryCell=archCell;':'galleryPoint=srcPos.w>1.5?srcPos.xyz:position;'));
    sh.fragmentShader=varying.replace('attribute vec4 srcPos;','')+'uniform float galleryNight,galleryLate;uniform vec3 galleryParams;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nif(galleryNight>.001){'+(pane?openings:facade)+'}');
  };
  m.needsUpdate=true;
}

// 将光斑贴合校道坡面，灯罩周围的小光晕和地面合成每段校道一次绘制。
function pools(ctx,s,material){
  const T=ctx.THREE,pos=[],uv=[],idx=[];
  for(const [x,z,h] of s.lamps){
    const ground=(u,v)=>ctx.ground(u+s.X,v+s.Z);
    const y=ground(x,z),base=pos.length/3;
    for(let j=0;j<=6;j++)for(let i=0;i<=6;i++){
      const u=(i-3)/3,v=(j-3)/3,X=x+u*6.2,Z=z+v*6.2;
      pos.push(X,ground(X,Z)+.06,Z);uv.push(u,v,0);
      if(i&&j){
        const k=base+j*7+i;
        idx.push(k-8,k-1,k,k-8,k,k-7);
      }
    }
    const n=pos.length/3;
    for(let j=0;j<4;j++){
      pos.push(x,y+h-.31,z);uv.push(j&1?1:-1,j&2?1:-1,1);
    }
    idx.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('glow',new T.Float32BufferAttribute(uv,3));geo.setIndex(idx);
  const mesh=new T.Mesh(geo,material);mesh.name='校道灯影 · '+s.title;
  s.root.add(mesh);
  return mesh;
}

export function illuminateXmu(ctx,buildings){
  if(old)return;
  const T=ctx.THREE,night=ctx.U.uNight,late={value:0};
  for(const [key,b] of Object.entries(buildings)){
    b.root.traverse(o=>{if(o.isMesh)wash(T,b,key,o,night,late);});
  }
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    forceSinglePass:true,uniforms:{campusGlow:night},
    vertexShader:`
      attribute vec3 glow;
      varying vec3 coord;
      varying float dimmer;
      void main(){
        coord=glow;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        dimmer=1.-smoothstep(82.,200.,-eye.z);
        if(glow.z>.5)eye.xy+=glow.xy*1.87;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float campusGlow;
      varying vec3 coord;
      varying float dimmer;
      void main(){
        float r=dot(coord.xy,coord.xy);
        float pool=max(0.,1.-r);
        float lamp=.032/(r+.027);
        float light=mix(.215*pool*pool,lamp*pool,coord.z);
        gl_FragColor=vec4(1.,.618,.252,light*campusGlow*dimmer);
      }`
  });
  material.userData.noToy=true;
  const lamps=new WeakMap();
  ctx.onFrame.push(()=>{
    if(night.value>.001){
      const hour=((window.__v2?.ride?.G?.min??1200)%1440)/60;
      late.value=hour<6?1:Math.min(1,Math.max(0,(hour-21)/2));
    }
    for(const s of ctx.grounds?.all||[]){
      if(!s.active||!s.lamps?.length)continue;
      let m=lamps.get(s);
      if(!m&&night.value>.001){m=pools(ctx,s,material);lamps.set(s,m);}
      if(m)m.visible=night.value>.001;
    }
  });
}
