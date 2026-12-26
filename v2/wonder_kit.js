// 小型景观的合批工具。局部坐标以米为单位，+Z 朝游客，所有旋转角均用弧度。
// 同种饰件只保留一份顶点，时间、昼夜和透视缩放由当前场景提供。
import {paradeBatches} from './wonder_batches.js?v=1012';
export const {PI,sin,cos,hypot}=Math, TAU=PI*2;
export const gold='#ffbe51', pearl='#fff2ce', navy='#26335f', coral='#ef5274', mint='#43cbbf', ice='#caffff';
export const palettes=[
  ['#e74676','#4b67c5','#56bde0','#f690b2','#7e5aae'],
  ['#d5513f','#186471','#41afa1','#ff96a7','#942e48'],
  ['#209ac6','#235294','#42dad1','#ff9670','#da648c'],
  ['#4864be','#3b387a','#36bdc1','#fa7991','#984893'],
  ['#ed695c','#265497','#26bdb5','#ffb250','#6a64cb']
];
export const range=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/n));
export const hash=i=>{const k=sin(71.11*i+12.76)*7531.13;return k-Math.floor(k)};
export const arc=(x,y,z,rx,ry,start=0,end=TAU,n=28)=>range(n+1,(_,t)=>{
  const a=start+(end-start)*t*(n+1)/n;return [x+rx*cos(a),y+ry*sin(a),z]
});
export const loop=(x,y,z,r,d=r,n=32)=>range(n+1,i=>[x+r*sin(i*TAU/n),y,z+d*cos(i*TAU/n)]);
export const star=(r,points=5,cut=.48,rot=0)=>range(points*2,(i,t)=>[r*sin(TAU*t+rot)*(i%2?cut:1),r*cos(TAU*t+rot)*(i%2?cut:1)]);
export const heart=r=>range(36,(i,t)=>{const a=t*TAU;return [r*sin(a)**3,r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16]});

function sculpt(T,far=false){
  let lod=0;
  const pos=[],rgb=[],idx=[],light=[],tones=new Map(),glints=[];
  let ox=0,oy=0,oz=0,k=1,ang=0,ac=1,as=0;
  const world=(x,y,z)=>[ox+ac*x+as*z,oy+k*y,oz+ac*z-as*x];
  function at(x,y,z,a,s,draw){
    const last=[ox,oy,oz,k,ang,ac,as];
    [ox,oy,oz]=world(x,y,z);k*=s;ang+=a;ac=k*cos(ang);as=k*sin(ang);
    draw(b);[ox,oy,oz,k,ang,ac,as]=last;
  }
  function point(x,y,z,c,t=1,e=0){
    let col=tones.get(c);if(!col){col=new T.Color(c);tones.set(c,col)}
    pos.push(ox+ac*x+as*z,oy+k*y,oz+ac*z-as*x);
    rgb.push(t*col.r,t*col.g,t*col.b);light.push(e);
    return light.length-1;
  }
  function panel(list,c,t=1,e=0){
    const h=light.length;
    for(const [x,y,z,g=1] of list)point(x,y,z,c,t*g,e);
    for(let j=2;j<list.length;j++)idx.push(h,h+j-1,h+j);
  }
  // 各圈使用相同采样数，剖面可以带单个零半径顶点。
  function join(a,m,b,n){
    for(let i=0;i<Math.max(m,n);i++){
      const a0=a+i%m,a1=a+(i+1)%m,b0=b+i%n,b1=b+(i+1)%n;
      if(m>1)idx.push(a0,b0,a1);
      if(n>1)idx.push(a1,b0,b1);
    }
  }
  function turn(x,y,z,rows,N=16,d=1,e=0,phase=0){
    if(far)N=Math.min(N,N>19?12:N>10?7:5);
    let p=0,m=0;
    for(const [r,h,c,t=1,dx=0,dz=0,lit=e] of rows){
      const n=r===0?1:N,start=light.length;
      for(let i=0;i<n;i++){
        const a=i*TAU/N+phase;
        point(x+dx+r*sin(a),y+h,z+dz+d*r*cos(a),c,t*(r?.88+.14*cos(a+.66+ang):1),lit);
      }
      if(m)join(p,m,start,n);p=start;m=n;
    }
  }
  const tube=(x,y,z,r,h,c,n=14,d=1,e=0)=>turn(x,y,z,[[0,0,c,.52],[r,0,c,.63],[r,h,c,1],[0,h,c,1.1]],n,d,e);
  const disk=(x,y,z,r,c,n=20,d=1,e=0)=>turn(x,y,z,[[r,0,c],[0,0,c]],n,d,e);
  function orb(x,y,z,r,h,d,c,n=10,e=0,lean=0,skew=0){
    const m=far?(n>8?3:2):Math.max(3,Math.round(n*.51));
    turn(x,y,z,range(m+1,i=>{
      const a=PI*i/m,ct=-cos(a);
      return [i===0||i===m?0:r*sin(a),h*ct,c,.86+.29*ct,ct*lean,ct*skew]
    }),n,d/r,e);
  }
  const ball=(x,y,z,r,c,n=8,e=0)=>orb(x,y,z,r,r,r,c,n,e);
  function box(x,y,z,w,h,d,c,a=0,e=0){
    const l=w*.5,r=d*.5,co=cos(a),si=sin(a),p=(u,v,t)=>[x+co*u+si*v,y+t,z-si*u+co*v];
    const low=[p(-l,r,0),p(l,r,0),p(l,-r,0),p(-l,-r,0)];
    const high=low.map(([u,v,t])=>[u,v+h,t]);
    for(let i=0;i<4;i++){const j=(i+1)%4;panel([low[i],low[j],high[j],high[i]],c,.82+.13*cos(i*1.57+.6+a+ang),e)}
    panel(high,c,1.12,e);panel(low,c,.56,e);
  }
  function path(line,r,c,n=6,e=0){
    if(far)n=3;
    const v=new T.Vector3(),u=new T.Vector3(),dir=new T.Vector3();
    let prev;
    for(let j=0;j<line.length;j++){
      const a=line[Math.max(j-1,0)],b=line[Math.min(j+1,line.length-1)],p=line[j];
      dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      if(j===0||Math.abs(dir.dot(u))>.99)u.set(0,Math.abs(dir.y)<.9?1:0,Math.abs(dir.y)<.9?0:1);
      v.crossVectors(dir,u).normalize();u.crossVectors(v,dir).normalize();
      const start=light.length;
      for(let i=0;i<n;i++){
        const ca=cos(i*TAU/n),sa=sin(i*TAU/n),dx=u.x*ca+v.x*sa,dy=u.y*ca+v.y*sa,dz=u.z*ca+v.z*sa;
        const R=typeof r==='number'?r:r[j];
        point(p[0]+dx*R,p[1]+dy*R,p[2]+dz*R,c,.89+.19*dy-.09*dx,e);
      }
      if(j)join(prev,n,start,n);prev=start;
    }
  }
  const bar=(p,q,r,c,n=6,e=0)=>path([p,q],r,c,n,e);
  function relief(x,y,z,xy,d,c,e=0,edge=c){
    if(far&&d<.12)d=0;
    const tris=T.ShapeUtils.triangulateShape(xy.map(([u,v])=>new T.Vector2(u,v)),[]);
    const p=light.length,m=xy.length;
    for(const sign of [-1,1])for(const [u,v] of xy)point(x+u,y+v,z+d*.5*sign,c,sign<0?.84:1,e);
    for(const [a,b,j] of tris)idx.push(p+a,p+b,p+j,p+m+a,p+m+b,p+m+j);
    if(d>0)for(let i=0;i<m;i++){
      const [u,v]=xy[i],[w,h]=xy[(i+1)%m];
      panel([[x+u,y+v,z+d*.5],[x+w,y+h,z+d*.5],[x+w,y+h,z-d*.5],[x+u,y+v,z-d*.5]],edge,.69+.19*cos(i*1.4),e*.6);
    }
  }
  function glow(x,y,z,r,c,f=1){glints.push([...world(x,y,z),r*k,c,f])}
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('glaze',new T.Float32BufferAttribute(light,1));g.setIndex(idx);
    g.computeBoundingSphere();return {geometry:g,glints,lod};
  }
  const b={at,panel,turn,tube,disk,orb,ball,box,path,bar,relief,glow,world,finish,far,lod:meters=>{lod=meters}};return b;
}

// 透光彩釉和瓷面按顶点分开处理，灯组、织物、花叶可以一起绘制。
const tintVert=`
attribute float glaze;
uniform float uNight;
varying vec3 tint;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  vec3 paint=color * mix(vec3(1.),vec3(.275,.305,.49),uNight);
  tint=paint+color*glaze*(.065+1.58*uNight);
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
const tintFrag=`
varying vec3 tint;
void main(){
  gl_FragColor=vec4(tint,1.);
  #include <colorspace_fragment>
}`;
const lightVert=`
uniform float uNight,uTime,uScreen;
attribute vec2 bulb;
varying vec3 tint;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  float v=.87+.13*sin(uTime*2.9+position.x+position.z);
  float w=bulb.x*uScreen*projectionMatrix[1][1]/max(.25,-mv.z);
  gl_PointSize=clamp(w,1.,210.);
  tint=color*v*bulb.y*smoothstep(.07,.92,uNight)*smoothstep(.7,3.,w);
}`;
const lightFrag=`
varying vec3 tint;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float d=dot(p,p);
  float a=max(0.,1.-d);
  gl_FragColor=vec4(tint,a*a*(.18*exp(-5.*d)+.82*exp(-23.*d)));
  #include <colorspace_fragment>
}`;
export function wonderKit(c,parent,n){
  const T=c.THREE,root=new T.Group(),molds=new Map(),loc=new T.Object3D();
  const uniforms={uNight:c.U.uNight,uTime:c.U.uTime,uScreen:{value:c.renderer.domElement.height*.5}};
  root.name=['星钟王国','月下长安','珍珠海湾','星轨迎宾广场','风浪云港'][n]+' · 童话花园';
  parent.add(root);
  const mat=new T.ShaderMaterial({vertexShader:tintVert,fragmentShader:tintFrag,uniforms,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  mat.userData.noToy=true;
  const sparkle=[],motions=[],jobs=[];
  function stamp(label,recipe,x=0,y=0,z=0,a=0,s=1,move=null){
    let m=molds.get(label);
    if(!m){
      const b=sculpt(T);recipe(b);
      m={...b.finish(),rows:[],recipe};molds.set(label,m);
    }
    const row={x,y,z,a,s,move};m.rows.push(row);return row;
  }
  function draw(label,recipe){return stamp(label,recipe)}
  function pose(row,t){
    const {x,y,z,a,s,move}=row;
    loc.position.set(x,y,z);loc.rotation.set(0,a,0,'YXZ');loc.scale.setScalar(s);
    move?.(loc,t,row);loc.updateMatrix();return loc.matrix;
  }
  function finish(){
    const v=new T.Vector3();
    const add=paradeBatches(T,root,mat);
    for(const [label,model] of molds){
      const {rows,glints,lod,recipe}=model;
      for(const row of rows){
        const base=pose(row,0);
        for(const [x,y,z,r,c,f] of glints){
          v.set(x,y,z).applyMatrix4(base);
          sparkle.push([v.x,v.y,v.z,r*row.s,c,f]);
        }
      }
      let far=null;
      if(lod){
        const low=sculpt(T,true);
        recipe(low);far=low.finish();
      }
      const move=add(label,model,rows,far,pose);
      if(move)motions.push(move);
    }
    molds.clear();
    if(sparkle.length){
      const pts=[],rgb=[],sz=[],col=new T.Color();
      for(const [x,y,z,r,c,f] of sparkle){
        col.set(c);pts.push(x,y,z);rgb.push(col.r,col.g,col.b);sz.push(r,f)
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setAttribute('bulb',new T.Float32BufferAttribute(sz,2));
      const glow=new T.ShaderMaterial({uniforms,vertexShader:lightVert,fragmentShader:lightFrag,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
      glow.userData.noToy=true;
      const m=new T.Points(g,glow);m.name='灯芯柔光';m.renderOrder=4;root.add(m);
      motions.push(()=>{m.visible=uniforms.uNight.value>.06});sparkle.length=0;
    }
    return function update(t){
      uniforms.uScreen.value=c.renderer.domElement.height*.5;
      for(const fn of motions)fn(t);
      for(const fn of jobs)fn(t,uniforms.uNight.value);
    }
  }
  return {c,T,n,root,uniforms,p:palettes[n],stamp,draw,animate:fn=>jobs.push(fn),finish};
}
