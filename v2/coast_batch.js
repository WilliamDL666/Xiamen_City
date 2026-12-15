// 一组街区构件合为一个带逐顶点窗光的静态网格。公用几何体只读，不逐窗分配材质。
import * as T from 'three';
const cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),units=new Map();
function unit(n,make){if(!units.has(n))units.set(n,make());return units.get(n);}

export function masonry(ctx,parent,name){
  const xyz=[],nn=[],rgb=[],lit=[],ix=[],color=new T.Color(),halo=new T.Color();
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
  const put=(g,x,y,z,w,h,d,c,glow=0,yaw=0,rx=0,rz=0)=>{
    const off=xyz.length/3,pos=g.attributes.position,nor=g.attributes.normal;
    q.setFromEuler(euler.set(rx,yaw,rz,'YXZ'));
    m.compose(origin.set(x,y,z),q,scale.set(w,h,d)).premultiply(world);
    normal.getNormalMatrix(m);paint(c,glow);
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(m);
      n.fromBufferAttribute(nor,i).applyNormalMatrix(normal);
      push();
    }
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)ix.push(a[i]+off);}
    else for(let i=0;i<pos.count;i++)ix.push(i+off);
  };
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
    if(!xyz.length)return;
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',xyz],['normal',nn],['color',rgb],['nightLamps',lit]]){
      geo.setAttribute(key,new T.Float32BufferAttribute(data,3));data.length=0;
    }
    geo.setIndex(ix);geo.computeBoundingSphere();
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
  return {box,panel,pole,orb,beam,face,put,at,finish};
}
