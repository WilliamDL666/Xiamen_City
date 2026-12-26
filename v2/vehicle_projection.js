// 用当前车辆可见的外壳做一次临时扫描。只借用顶点，不替换原车的玻璃、车漆、灯光或改装材质。
import * as T from 'three';

export const newBoarding = !new URLSearchParams(globalThis.location?.search).has('oldboarding');
const split = .715;
const vertex = `
  varying vec3 local;
  varying vec3 N;
  varying vec3 view;
  void main(){
    local=position;
    N=normalMatrix * normal;
    vec4 p=modelViewMatrix*vec4(position,1.);
    view=-p.xyz;
    gl_Position=projectionMatrix*p;
  }`;
const colorOut = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`;
const shell = `
  varying vec3 local, N, view;
  uniform float t, height;
  float rule(float v){
    float fw=max(.001, fwidth(v));
    return (1.-smoothstep(.0,fw*1.28,abs(fract(v+.5)-.5)))*(1.-smoothstep(.2,.56,fw));
  }
  void main(){
    float h=local.y/height;
    float top=mix(-.08,1.11,smoothstep(.07,.657,t));
    float delta=top-h;
    float rim=pow(1.-clamp(abs(dot(normalize(N),normalize(view))),0.,1.),2.);
    float band=exp(-abs(delta)*28.);
    float trace=rule(local.y*23.-t*4.);
    float lines=max(rule(local.x*3.7),rule(local.z*3.7))*.35+rule(local.y*3.7)*.42;
    float field=smoothstep(-.013,.022,delta);
    float preview=smoothstep(-.36,.036,delta)*.27+smoothstep(.1,.35,t)*.15;
    float pulse=exp(-pow(abs(t-.715)*17.,2.));
    vec3 low=vec3(.012,.046,.185), high=vec3(.01,.52,1.);
    vec3 c=mix(low,high,clamp(.08+rim*.65+lines*.47+.25*normalize(N).y,0.,1.));
    c+=vec3(.10,.89,1.1)*(rim*.65+trace*.35+lines*.67);
    c+=vec3(.55,1.25,1.45)*(band*1.48+pulse*.65);
    float a=max((.72+rim*.28)*field,preview*(.3+rim+lines+trace));
    a*=smoothstep(.04,.15,t)*(1.-smoothstep(.73,.95,t));
    if(a<.014)discard;
    gl_FragColor=vec4(c,min(1.,a));`+colorOut;
const disc = `
  varying vec3 local;
  uniform float t, radius;
  const float TAU=6.2831853;
  float ring(float r,float mid,float w){
    return 1.-smoothstep(w,w+max(.0018,fwidth(r)),abs(r-mid));
  }
  void main(){
    vec2 v=local.xz/radius;
    float r=length(v);
    float a=atan(v.y,v.x)/TAU+.5;
    float start=smoothstep(.0,.235,t);
    float R=.89*start;
    float angle=a+t*.18;
    float d=abs(fract(angle*4.+.5)-.5);
    float ticks=1.-smoothstep(.09,.21,abs(fract((a-.06*t)*108.+.5)-.5));
    float marks=ring(r,R+.045,.017)*ticks;
    float halo=exp(-abs(r-R)*42.)*.48;
    float arc=ring(r,R,.0036)+ring(r,R-.036,.011)*step(.19,d);
    float pulse=ring(r,.17+.82*fract(t*2.),.005)*(1.-fract(t*2.));
    float rays=ring(r,R-.125,.0018)*(.25+step(.41,d));
    float grid=(1.-smoothstep(.0,.019,min(abs(fract(v.x*9.+.5)-.5),abs(fract(v.y*9.+.5)-.5))))*.085;
    float dotIn=(1.-smoothstep(R-.46,R+.016,r))*(.13+grid);
    float s=marks+arc+pulse+rays;
    float fade=start*(1.-smoothstep(.72,1.,t));
    float amt=(s+halo+dotIn)*fade;
    if(amt<.006)discard;
    gl_FragColor=vec4(mix(vec3(.01,.39,.98),vec3(.28,1.08,1.3),min(1.,s)),min(1.,amt));`+colorOut;
const sparks = `
  uniform float t, height;
  attribute float seed;
  varying float intensity;
  void main(){
    float h=fract(seed + t*1.8);
    vec3 p=position;
    p.y+=h*height*.96;
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(21./max(.01,-view.z),1.8,6.)*(.55+fract(seed*31.));
    intensity=sin(3.141593*h)*smoothstep(.04,.24,t)*(1.-smoothstep(.65,1.,t));
  }`;
const sparkFrag = `
  varying float intensity;
  void main(){
    vec2 p=(gl_PointCoord-.5)*2.;
    float d=length(p);
    float a=max(0.,1.-d)*.38+max(0.,1.-min(abs(p.x),abs(p.y))*5.)*(1.-smoothstep(.0,.96,d));
    gl_FragColor=vec4(.53,1.,1.,a*intensity);`+colorOut;

// 与车库预览、玩家车辆和网约车共用模型，顶点按当前的车身局部坐标合批，避免每个零件增加一次绘制。
function scanGeometry(root,swatch){
  const inv=new T.Matrix4().copy(root.matrixWorld).invert(), tmp=new T.Matrix4();
  const v=new T.Vector3(),norm=new T.Matrix3(), parts=[];
  let verts=0,count=0;
  root.traverseVisible(m=>{
    const g=m.geometry;
    if(!m.isMesh||m.isSkinnedMesh||!g?.attributes.position||!g.attributes.normal||
       m.material?.visible===false||m.material?.opacity<.17||m.material?.isShaderMaterial||
       m.material?.depthTest===false||/shadow|接地|光晕|光锥/i.test(m.name))return;
    const copies=m.isInstancedMesh?Math.min(256,m.count):1;
    const size=g.attributes.position.count*copies;
    if(verts+size>550000)return;
    parts.push([m,copies]);verts+=size;count+=(g.index||g.attributes.position).count*copies;
  });
  if(!verts)return null;
  const p=new Float32Array(verts*3),n=new Float32Array(verts*3),idx=verts>65534?new Uint32Array(count):new Uint16Array(count);
  const mat=new T.Matrix4();
  let offset=0,at=0;
  for(const [m,num] of parts){
    const {index,attributes:{position,normal}}=m.geometry;
    for(let i=0;i<num;i++){
      mat.multiplyMatrices(inv,m.matrixWorld);
      if(m.isInstancedMesh){m.getMatrixAt(i,tmp);mat.multiply(tmp)}
      norm.getNormalMatrix(mat);
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j).applyMatrix4(mat).toArray(p,3*(offset+j));
        v.fromBufferAttribute(normal,j).applyNormalMatrix(norm).toArray(n,3*(offset+j));
      }
      const end=(index||position).count, flip=mat.determinant()<0;
      for(let j=0;j<end;j++){
        const k=flip?(j%3===1?j+1:j%3===2?j-1:j):j;
        idx[at++]=offset+(index?index.getX(k):k);
      }
      offset+=position.count;
    }
  }
  const g=new T.BufferGeometry();
  if(swatch){
    const rgba=new Float32Array(verts*4);
    let from=0;
    for(const [m,num] of parts)for(let i=0;i<num;i++){
      swatch(m,rgba,from);from+=m.geometry.attributes.position.count;
    }
    g.setAttribute('swatch',new T.BufferAttribute(rgba,4));
  }
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3));
  g.setIndex(new T.BufferAttribute(idx,1));
  return g;
}

export function projectVehicle(ctx,root,{h=1.5,hl=2.25,hw=.96,duration=2.16,depart=false,swatch}={}){
  root.updateWorldMatrix(true,true);
  const shape=scanGeometry(root,swatch);
  if(!shape)return null;
  const group=new T.Group();
  group.name='鹭岛 · 唤车投影';group.userData.noFarCull=true;
  const radius=Math.hypot(hl,hw)*1.24, uniforms={t:{value:0},height:{value:h},radius:{value:radius}};
  const material=(fs,vs=vertex)=>new T.ShaderMaterial({
    uniforms,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,toneMapped:false
  });
  const halo=new T.Mesh(new T.PlaneGeometry(radius*2,radius*2).rotateX(-Math.PI*.5),material(disc));
  halo.position.y=.043;
  halo.material.polygonOffset=true;halo.material.polygonOffsetFactor=-2;halo.material.polygonOffsetUnits=-3;
  const body=new T.Mesh(shape,material(shell));
  body.material.polygonOffset=true;body.material.polygonOffsetFactor=-1;body.material.polygonOffsetUnits=-2;
  body.material.depthWrite=true;body.renderOrder=3;
  const cloud=new T.BufferGeometry(),ps=[],seeds=[];
  for(let i=0;i<108;i++){
    const x=i*2.399963,r=.64+.42*(i*71%109)/109;
    ps.push(Math.cos(x)*hw*1.49*r,.048,Math.sin(x)*hl*1.18*r);seeds.push((i*37%109)/109);
  }
  cloud.setAttribute('position',new T.Float32BufferAttribute(ps,3));
  cloud.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
  const dust=new T.Points(cloud,material(sparkFrag,sparks));dust.renderOrder=4;dust.frustumCulled=false;
  group.add(halo,body,dust);ctx.scene.add(group);
  let elapsed=0,done=false;
  function dispose(show=true){
    if(done)return;
    done=true;root.visible=show;group.removeFromParent();
    for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  }
  function step(dt,preview){
    if(done)return true;
    elapsed+=Math.max(0,dt);const u=Math.min(1,elapsed/duration),t=depart?1-u:u;
    uniforms.t.value=t;
    root.updateWorldMatrix(true,false);
    root.matrixWorld.decompose(group.position,group.quaternion,group.scale);
    group.updateMatrixWorld(true);
    root.visible=t>=split;
    if(preview)preview(t);
    if(u===1)dispose(!depart);
    return done;
  }
  step(0);
  return {step,dispose,group,get progress(){return uniforms.t.value}};
}
