import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {energyProfile} from './vehicle_catalog.js?v=1012';
// 改装挂点取自原车轮心和保险杠。每种材质合成一批，拆装时只释放本模块生成的几何。
const trim=new T.MeshStandardMaterial({color:'#19212b',roughness:.42,metalness:.44,side:T.DoubleSide});
const alloy=new T.MeshStandardMaterial({color:'#bbced9',roughness:.27,metalness:.73,side:T.DoubleSide});
const inside=new T.MeshBasicMaterial({color:'#090e18',side:T.DoubleSide});
const cyan=new T.MeshBasicMaterial({color:'#3bf8ff',toneMapped:false});
const amber=new T.MeshBasicMaterial({color:'#ff8046',toneMapped:false});
const sets=new WeakMap();
function batch(root){
  const store=new Map();
  function put(m,g,x,y,z,a=0){
    g.rotateY(a).translate(x,y,z);
    if(!store.has(m))store.set(m,[]);
    store.get(m).push(g);
  }
  function block(m,x,y,z,w,h,d,a){put(m,new T.BoxGeometry(w,h,d),x,y,z,a)}
  function finish(){
    for(const [mat,gs] of store){
      const geo=mergeGeometries(gs);
      for(const g of gs)g.dispose();
      const mesh=new T.Mesh(geo,mat);
      mesh.userData.carmodPart=true;mesh.name='鹭岛车坊 · 套件';root.add(mesh);
    }
  }
  return {put,block,finish};
}
function bounds(m,pattern){
  const inv=m.group.matrixWorld.clone().invert(),box=new T.Box3();
  m.group.traverse(o=>{
    if(!o.isMesh||!pattern.test(o.material.name))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)));
  });
  return box;
}
let glowMap;
// 前铲按保险杠的平面轮廓弯曲，内侧延伸到车底，避免四角悬空。
function apron(u,m,w,z,y,sign,depth,thickness,reach){
  const g=new T.BoxGeometry(w*1.78,thickness,depth,30,1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/(w*.89),a=x*x;
    p.setZ(i,p.getZ(i)-sign*(depth*.5+.125*a+.213*a*a-reach));
    p.setY(i,p.getY(i)+.052*a);
  }
  g.computeVertexNormals();u(m,g,0,y,z);
}
function glow(){
  if(!glowMap){
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const p=cv.getContext('2d'),g=p.createRadialGradient(64,64,2,64,64,62);
    g.addColorStop(0,'rgba(20,255,255,.91)');g.addColorStop(.4,'rgba(15,250,255,.57)');g.addColorStop(1,'rgba(3,180,255,0)');
    p.fillStyle=g;p.fillRect(0,0,128,128);
    glowMap=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  }
  return glowMap;
}
// 车身模型有的左右对称合并，有的轮子是分组。直接在车体局部坐标量前后轴。
export function finishBody(m,c){
  if(c.moto||c.st?.moto||c.bike||sets.has(m.group)||new URLSearchParams(location.search).has('oldcarlook'))return;
  const root=m.group;
  root.updateWorldMatrix(true,true);
  const tyre=bounds(m,/^c_tire$/),under=bounds(m,/^c_under$/),body=bounds(m,/^c_body$/);
  if(body.isEmpty()||tyre.isEmpty()||tyre.max.x<.42)return;
  const width=tyre.max.x,front=body.max.z,rear=body.min.z,r=(tyre.max.y-tyre.min.y)*.5;
  const radius=Math.min(.46,r),axF=tyre.max.z-radius,axB=tyre.min.z+radius;
  const low=under.isEmpty()?.20:Math.max(.11,Math.min(.29,under.min.y));
  const sport=['sport','lambo','wedge','hothatch','convert'].includes(c.id);
  const shell=new T.Group();shell.name='鹭岛车坊 · 原厂细节';root.add(shell);
  const {put,block,finish}=batch(shell);
  const hasPipe=energyProfile(c).type==='fuel'&&!['pickup','van','offroad','benz_g'].includes(c.id);
  // 后裙蜂窝散热口、亮边和内凹双出排气管。
  if(hasPipe&&!m.axleSpan){
    const z=rear+.145,h=low+.089;
    for(const side of [-1,1]){
      const x=side*width*.60;
      block(trim,x,h,z+.137,.295,.124,.388,-.16*side);
      const outlet=sport?[-.064,.064]:[0];
      for(const dx of outlet){
        const a=x+dx;
        put(alloy,new T.TorusGeometry(.053,.009,5,20),a,h,z-.065);
        put(inside,new T.CircleGeometry(.052,20),a,h,z-.062);
      }
    }
  }
  if(sport&&!m.axleSpan){
    apron(put,trim,width,rear,low+.024,-1,.38,.071,-.067);
    for(let n=-2;n<=2;n++)block(trim,.155*n,low+.012,rear+.111,.022,.096,.23);
    apron(put,trim,width,front,low+.035,1,.42,.068,-.025);
  }
  finish();
  const group=new T.Group();root.add(group);
  const mats=new Map();
  root.traverse(o=>{if(o.isMesh&&/^(i_seat|i_head|i_trim|i_metal|i_door_soft|c_caliper|c_tire|c_rim|c_roof|c_headlight)$/.test(o.material.name)){
    const q=o.material;if(!mats.has(q))mats.set(q,[q.color.clone(),q.emissive?.clone(),q.emissiveIntensity,q.roughness]);
  }});
  const anchors={width,front,rear,axF,axB,low,radius,group,mats,roof:bounds(m,/^c_roof$/)};
  sets.set(root,anchors);
  if(hasPipe&&!m.axleSpan)m.exhaust={x:width*.60,y:low+.085,z:rear+.06};
}
export function rebuildKit(m,k){
  const root=m.group,A=sets.get(root);
  if(!A)return;
  const {width:w,front:f,rear:b,axF,axB,low:h,radius:r,group,mats}=A;
  root.userData.kit={gradient:k.paint==='paint_sunset',stripe:k.sticker==='sticker_surf',ice:!!k.lamp,carbon:!!k.carbon};
  for(const obj of [...group.children]){obj.geometry.dispose();group.remove(obj)}
  const {block,put,finish}=batch(group),L=axF-axB-2*r-.06,mid=(axF+axB)*.5;
  for(const [mat,[base,e,i,rough]] of mats){
    if(mat.name==='c_roof')continue;
    mat.color.copy(base);mat.roughness=rough;
    if(e){mat.emissive.copy(e);mat.emissiveIntensity=i;}
    if(k.tyre&&mat.name==='c_tire'){mat.color.set(k.tyre==='tyre_rain'?'#26323b':'#10141c');mat.roughness=.56}
    if(k.brake&&mat.name==='c_caliper'){mat.color.set('#ff5420');mat.emissive.set('#ad2705');mat.emissiveIntensity=.4}
    if(k.seat&&/^i_(seat|head)$/.test(mat.name)){mat.color.set('#3a2b30');mat.roughness=.64}
    if(k.cabin&&/^i_(door_soft|trim)$/.test(mat.name)){mat.color.set('#204658');mat.emissive.set('#007a97');mat.emissiveIntensity=.26}
    if(k.helm&&mat.name==='i_metal')mat.color.set('#ff8842');
  }
  if(k.aero){
    // 梯形前铲与向内收的侧翼。轮拱只包住轮胎上半部，保持转向空间。
    apron(put,trim,w,f,h-.004,1,.45,.071,.067);
    apron(put,alloy,w,f,h-.027,1,.032,.012,.07);
    apron(put,trim,w,b,h+.008,-1,.44,.087,-.034);
    for(let j=-3;j<=3;j++)block(trim,j*.192,h-.008,b+.066,.027,.147,.317);
    for(const s of [-1,1]){
      block(trim,s*w*.813,h+.109,f-.336,.122,.118,.265,s*.5);
      block(trim,s*w*.972,h+.051,mid,.172,.145,L);
      block(alloy,s*(w+.063),h+.007,mid,.014,.013,L*.97);
      for(const z of [axF,axB]){
        const curve=new T.CatmullRomCurve3(Array.from({length:19},(_,i)=>{
          const a=Math.PI*i/18;
          return new T.Vector3(s*(w-.016+.031*Math.sin(a)),r+.035+(r+.042)*Math.sin(a),z+(r+.048)*Math.cos(a));
        }));
        put(trim,new T.TubeGeometry(curve,20,.054,6,false),0,0,0);
      }
    }
  }
  if(k.carbon)for(const s of [-1,1]){
    block(trim,s*w,h+.095,mid,.09,.13,L);
    block(trim,.84*w*s,h+.11,f-.194,.073,.16,.34,.36*s);
  }
  if(k.glow){
    for(const s of [-1,1]){
      block(cyan,s*w,h-.013,mid,.037,.026,L*.93);
      put(glow(),new T.PlaneGeometry(1.25,L*1.4).rotateX(-Math.PI/2),s*w,.049,mid);
    }
    apron(put,cyan,w,f,h-.043,1,.057,.016,k.aero?.069:-.03);
    put(glow(),new T.PlaneGeometry(w*2.42,1.42).rotateX(-Math.PI/2),0,.049,f-.04);
  }
  finish();
}
// 从原车座椅和方向盘所在坐标生成座垫侧翼、三辐标与氛围灯。只在驾驶位/内饰预览中显示。
export function dressCockpit(m,k){
  const A=sets.get(m.group);
  if(!A||!m.interior)return;
  for(const holder of [A.cabin,A.steer])if(holder){for(const obj of [...holder.children])obj.geometry.dispose();holder.removeFromParent()}
  m.group.updateWorldMatrix(true,true);
  const b=bounds(m,/^i_seat$/),center=b.getCenter(new T.Vector3()),height=b.max.y-b.min.y;
  if(b.isEmpty())return;
  const cabin=A.cabin=new T.Group();
  m.interior.add(cabin);
  m.interior.updateWorldMatrix(true,true);
  const local=m.interior.matrixWorld.clone().invert().multiply(m.group.matrixWorld);
  local.decompose(cabin.position,cabin.quaternion,cabin.scale);
  const {block,finish}=batch(cabin);
  if(k.seat){
    for(const s of [-1,1]){
      const x=(b.max.x-.199)*s,z=b.max.z-.402;
      for(const side of [-1,1]){
        block(trim,x+side*.182,center.y+.09,z,.075,height*.65,.148);
        block(amber,x+side*.155,center.y+.102,z+.08,.018,height*.60,.015);
      }
      block(amber,x,b.max.y-.11,z+.072,.183,.023,.036);
    }
  }
  if(k.cabin){
    const y=m.steer?m.group.worldToLocal(m.steer.getWorldPosition(new T.Vector3())).y-.034:center.y+.13;
    block(cyan,0,y,b.max.z+.055,A.width*1.55,.012,.018);
    for(const side of [-1,1])block(cyan,side*A.width*.834,y-.12,center.z,.013,.012,.795);
  }
  finish();
  if(k.helm&&m.steer){
    const holder=A.steer=new T.Group();m.steer.add(holder);
    const bb=new T.Box3(),inv=m.steer.matrixWorld.clone().invert();
    m.steer.traverse(t=>{if(!t.isMesh)return;t.geometry.computeBoundingBox();bb.union(t.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,t.matrixWorld)))});
    if(bb.isEmpty())return;
    const p=bb.getCenter(new T.Vector3()),d=bb.getSize(new T.Vector3()),r=Math.max(d.x,d.y,d.z)*.46;
    const u=batch(holder);
    if(d.y<d.z)holder.rotation.x=Math.PI/2;
    holder.position.copy(p);
    u.put(trim,new T.TorusGeometry(r,.022,6,28),0,0,0);
    u.block(amber,0,r,0,.043,.05,.052);
    u.finish();
  }
}

