// 一组街区构件合为一个带逐顶点窗光的静态网格。公用几何体只读，不逐窗分配材质。
import * as T from 'three';
const cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),units=new Map();
// 地编 12-18：顶点直接写进按需翻倍的定长数组，不再往普通数组里一个个 push（几十万个顶点时 push 和最后的转换最费时间）
class Buf{
  constructor(A){this.A=A;this.a=new A(1024);this.length=0;}
  need(k){if(this.length+k<=this.a.length)return;let n=this.a.length*2;while(n<this.length+k)n*=2;const b=new this.A(n);b.set(this.a.subarray(0,this.length));this.a=b;}
  push(...v){this.need(v.length);for(const x of v)this.a[this.length++]=x;}
  take(){const r=this.a.slice(0,this.length);this.a=new this.A(1024);this.length=0;return r;}
}
function unit(n,make){if(!units.has(n))units.set(n,make());return units.get(n);}

// 地编 12-18（总策划：海边小景第一次靠近卡 200 多毫秒）：lazy 时 put 只记下摆放矩阵和颜色，逐顶点的活留给 drain(毫秒) 分几帧做完；finish 前没做完的一次补齐
export function masonry(ctx,parent,name,{lazy=false}={}){
  const xyz=new Buf(Float32Array),nn=new Buf(Float32Array),rgb=new Buf(Float32Array),lit=new Buf(Float32Array),ix=new Buf(Uint32Array),color=new T.Color(),halo=new T.Color();
  const v=new T.Vector3(),n=new T.Vector3(),scale=new T.Vector3(),euler=new T.Euler(),q=new T.Quaternion();
  const origin=new T.Vector3(),world=new T.Matrix4(),m=new T.Matrix4(),normal=new T.Matrix3();
  function at(x=0,y=0,z=0,a=0){
    world.makeRotationY(a);world.setPosition(x,y,z);
  }
  function paint(c,glow){
    color.set(c);
    if(typeof glow==='string')halo.set(glow);
    else halo.copy(color).multiplyScalar(glow||0);
  }
  const push=()=>{
    xyz.push(v.x,v.y,v.z);nn.push(n.x,n.y,n.z);
    rgb.push(color.r,color.g,color.b);lit.push(halo.r,halo.g,halo.b);
  };
  const Q=[];let qi=0;
  const put=(g,x,y,z,w,h,d,c,glow=0,yaw=0,rx=0,rz=0)=>{
    q.setFromEuler(euler.set(rx,yaw,rz,'YXZ'));
    m.compose(origin.set(x,y,z),q,scale.set(w,h,d)).premultiply(world);
    paint(c,glow);
    if(lazy){Q.push(g,m.elements.slice(),color.r,color.g,color.b,halo.r,halo.g,halo.b);return;}
    emit(g);
  };
  function drain(ms=Infinity){
    const t0=performance.now();
    while(qi<Q.length){
      const g=Q[qi];m.fromArray(Q[qi+1]);color.setRGB(Q[qi+2],Q[qi+3],Q[qi+4]);halo.setRGB(Q[qi+5],Q[qi+6],Q[qi+7]);qi+=8;
      emit(g);
      if(performance.now()-t0>ms)return false;
    }
    Q.length=0;qi=0;return true;
  }
  function emit(g){
    const off=xyz.length/3,pos=g.attributes.position,nor=g.attributes.normal;
    normal.getNormalMatrix(m);
    if(pos.isInterleavedBufferAttribute||nor.isInterleavedBufferAttribute||pos.itemSize!==3||nor.itemSize!==3||pos.normalized||nor.normalized)
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(m);
        n.fromBufferAttribute(nor,i).applyNormalMatrix(normal);
        push();
      }
    else{   // 同样的算法直接算数组（摆放矩阵没有透视，w 恒为 1），比逐个 Vector3 快几倍
      const e=m.elements,k=normal.elements,P=pos.array,N=nor.array,cr=color.r,cg=color.g,cb=color.b,hr=halo.r,hg=halo.g,hb=halo.b,c3=pos.count*3;
      xyz.need(c3);nn.need(c3);rgb.need(c3);lit.need(c3);
      const X=xyz.a,W=nn.a,C=rgb.a,L=lit.a,o=xyz.length;
      for(let j=0;j<c3;j+=3){
        const x=P[j],y=P[j+1],z=P[j+2],a=N[j],b=N[j+1],c=N[j+2],t=o+j;
        let nx=k[0]*a+k[3]*b+k[6]*c,ny=k[1]*a+k[4]*b+k[7]*c,nz=k[2]*a+k[5]*b+k[8]*c;const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
        X[t]=e[0]*x+e[4]*y+e[8]*z+e[12];X[t+1]=e[1]*x+e[5]*y+e[9]*z+e[13];X[t+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        W[t]=nx/l;W[t+1]=ny/l;W[t+2]=nz/l;C[t]=cr;C[t+1]=cg;C[t+2]=cb;L[t]=hr;L[t+1]=hg;L[t+2]=hb;
      }
      xyz.length=nn.length=rgb.length=lit.length=o+c3;
    }
    const a=g.index?.array,n=a?a.length:pos.count;ix.need(n);const I=ix.a,o=ix.length;
    if(a)for(let i=0;i<n;i++)I[o+i]=a[i]+off;else for(let i=0;i<n;i++)I[o+i]=i+off;
    ix.length=o+n;
  }
  function box(x,y,z,w,h,d,c,g=0,ry=0,rx=0,rz=0){put(cube,x,y,z,w,h,d,c,g,ry,rx,rz);}
  function panel(x,y,z,w,h,c,g=0,ry=0,rx=0,rz=0){put(sheet,x,y,z,w,h,1,c,g,ry,rx,rz);}
  function pole(x,y,z,r,h,c,g=0,segments=10,top=r,rx=0,rz=0){
    const k=Math.round(100*top/r);
    put(unit('p'+segments+'/'+k,()=>new T.CylinderGeometry(k/100,1,1,segments)),x,y,z,r,h,r,c,g,0,rx,rz);
  }
  function orb(x,y,z,w,h,d,c,g=0,level=0,ry=0,rx=0,rz=0){
    put(unit('b'+level,()=>new T.IcosahedronGeometry(1,level)),x,y,z,w,h,d,c,g,ry,rx,rz);
  }
  function beam(a,b,w,c,g=0,d=w){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    box(a[0]+x/2,a[1]+y/2,a[2]+z/2,w,d,Math.hypot(x,y,z)+.004,c,g,Math.atan2(x,z),-Math.atan2(y,Math.hypot(x,z)));
  }
  function face(points,c,g=0){
    const off=xyz.length/3;
    paint(c,g);
    const [a,b,d]=points;
    n.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(v.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize().transformDirection(world);
    for(const p of points){v.fromArray(p).applyMatrix4(world);push();}
    for(let i=2;i<points.length;i++)ix.push(off,off+i-1,off+i);
  }
  function finish({shadow=false,receive=true,transparent=false,opacity=1}={}){
    drain();
    if(!xyz.length)return;
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',xyz],['normal',nn],['color',rgb],['nightLamps',lit]]){
      geo.setAttribute(key,new T.BufferAttribute(data.take(),3));
    }
    const nv=geo.attributes.position.count,id=ix.take();geo.setIndex(new T.BufferAttribute(nv>65535?id:new Uint16Array(id),1));geo.computeBoundingSphere();
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent,opacity,depthWrite:!transparent});
    mat.userData.toy=true;
    mat.customProgramCacheKey=()=> 'coast-lit-v1';
    mat.onBeforeCompile=s=>{
      s.uniforms.coastTime=ctx.U.uNight;
      s.vertexShader='attribute vec3 nightLamps; varying vec3 coastLamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoastLamp=nightLamps;');
      s.fragmentShader='varying vec3 coastLamp; uniform float coastTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight=outgoingLight*.89 + diffuseColor.rgb * mix(.19,.063,coastTime) + coastLamp*coastTime;
        #include <opaque_fragment>`);
    };
    const o=new T.Mesh(geo,mat);o.name=name;o.receiveShadow=receive;o.castShadow=shadow;parent.add(o);return o;
  }
  return {box,panel,pole,orb,beam,face,put,at,finish,drain};
}
