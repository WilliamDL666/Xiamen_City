// 与捏脸共用骨骼和服装。站姿、坐姿分别烘焙，远景沿用相同关节和轮廓。
import {compactFigure} from './street_twin.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=1012';
import {makeLooks} from './looks.js?v=1012';

import {bounce} from './arcade_kit.js?v=1012';
import {walkAttributes} from './street_walk.js?v=1012';
import {currentCrowd, visitor, strideMaterial, advanceStride} from './shop_walk.js?v=1012';
let CACHE = null;
export function makeFolk(THREE) {
  if (CACHE) return CACHE;
  const T = makeToy(THREE, {lo: true});
  // 生图建模 12-04（总策划：邮轮候船厅几十个人同一个发型、同一种肤色）：8 套固定穿着 → 16 种长相（looks.js：发型 6 种 + 老人、发色、肤色、上衣下装分开、大人老人小孩、高矮胖瘦）
  const PAL = makeLooks(16, 7);
  const library=PAL.map((o,i)=>T.chibi(visitor(o,i)));
  // 旧场景会把静态人物与座椅合并。动画专属的属性只挂在行走几何上。
  const strides=new WeakMap();
  function bakeOne(i,seated,lod=0,tweak=null){
    const ch=library[i],m=ch.userData.inner;
    if(!m.isSkinnedMesh)return mergeGeometries(T.bake(T.chibi({...PAL[i],sit:seated})));
    ch.userData.pose(seated?'sit':'idle',0);
    const s=seated?1:PAL[i].age==='kid'?.72:PAL[i].age==='elder'?.96:1;
    if(tweak)tweak(ch.userData.rig,s);
    ch.updateMatrixWorld(true);
    const g=compactFigure(THREE,m,true,lod);
    if(tweak)ch.userData.pose(seated?'sit':'idle',0);
    g.scale(s,s,s);
    if (!seated&&currentCrowd) strides.set(g,g.attributes.aPart);
    g.deleteAttribute('aPart');g.computeBoundingSphere();return g;
  }
  const stand=PAL.map((o,i)=>bakeOne(i,false)),sit=PAL.map((o,i)=>bakeOne(i,true));
  const LODS = new Map();   // 原几何 → [原样, 中档, 剪影]（用到才做）
  const lodsOf = (g0, o, sitting) => {let L = LODS.get(g0); if (!L) {L = [g0, null, null]; L.o = o; L.sit = sitting; LODS.set(g0, L);} return L;};
  const lodGeo=(L,lv)=>L[lv]??(L[lv]=bakeOne(PAL.indexOf(L.o),L.sit,lv));
  const W=new THREE.Vector3(),inv=new THREE.Matrix4(),eye=new THREE.Vector3();
  // 每个移动批次只有一套步态属性，三个细节档共用；顶点、索引仍引用烘焙缓存。
  const active=new WeakMap();
  function forBatch(im,geo){
    const batch=active.get(im);
    if(!batch)return geo;
    let g=batch.cache.get(geo);
    if(!g){
      g=new THREE.BufferGeometry();
      g.setIndex(geo.index);
      Object.assign(g.attributes,geo.attributes,batch.attributes,{aPart:strides.get(geo)});
      g.boundingSphere=geo.boundingSphere;
      batch.cache.set(geo,g);
    }
    return g;
  }
  function animateBatch(im){
    const {attributes}=walkAttributes(THREE,new THREE.BufferGeometry(),im.count);
    attributes.aPhase.setUsage(THREE.DynamicDrawUsage);
    attributes.aGait.setUsage(THREE.DynamicDrawUsage);
    active.set(im,{attributes,cache:new WeakMap()});
    im.geometry=forBatch(im,im.geometry);im.material=moving;
    return attributes;
  }
  function lodHook(im){
    let passCount=-1;
    im.onBeforeRender=(r,sc,cam)=>{
      const sphere=im.boundingSphere;
      if(!sphere||!im.count)return;
      const world=im.matrixWorld;
      W.copy(sphere.center).applyMatrix4(world);
      const scale=world.getMaxScaleOnAxis();
      eye.setFromMatrixPosition(cam.matrixWorld);
      let d=Math.max(0,eye.distanceTo(W)-sphere.radius*scale);
      // 透视相机下，整批最近的人也小于约 1.4 像素才跳过这次绘制。
      // 保留实例表、碰撞和对话索引。相机变焦或切换到反射视图，各自独立判断。
      const focal=cam.isPerspectiveCamera?Math.abs(cam.projectionMatrix.elements[5]):0;
      const cutoff=cam.isPerspectiveCamera?Math.max(900,focal*(r.domElement?.height||1080)*.707*scale):Infinity;
      if(d>cutoff){
        passCount=im.count;im.count=0;return;
      }
      // 原先一个球囊会同时包住跑道两端，镜头在草场中央时整圈观众都使用近景。
      // 仅在包围球过粗时，才在此批相对坐标中计算视点到最近一个人的距离。
      if(sphere.radius>12&&im.count>1&&d<135&&scale>.0001){
        eye.applyMatrix4(inv.copy(world).invert());
        let nearest=Infinity;
        const p=im.instanceMatrix.array;
        for(let k=12;k<im.count*16;k+=16){
          const h=(p[k]-eye.x)**2+(p[k+1]-eye.y)**2+(p[k+2]-eye.z)**2;
          if(h<nearest)nearest=h;
          if(h<32*32)break;
        }
        d=Math.max(d,Math.sqrt(nearest)*scale-1.92*scale);
      }
      const z=d/Math.max(1,focal*.64),old=im.userData.folkLv;
      const lv=z<(old===0?38:33)?0:z<(old===2?103:114)?1:2;
      if(old!==lv){im.userData.folkLv=lv;const geo=lodGeo(im.userData.folkL,lv);im.geometry=forBatch(im,geo);}
    };
    im.onAfterRender=()=>{
      if(passCount!==-1){im.count=passCount;passCount=-1;}
    };
  }
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75}); mat.userData.toy = true; bounce(mat,.68);
  const moving=strideMaterial(THREE);bounce(moving,.72);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  // items: [{x, y, z, ry, s, v}]（父节点坐标；ry 朝向：0 = 朝 +z；v 穿着编号，可省）→ 每种穿着一个 InstancedMesh，返回 set(i, x, y, z, ry) 用来让人动起来
  function crowd(parent, items, kind = 'stand') {
    const walking=currentCrowd&&library[0].userData.inner.isSkinnedMesh&&['stand','walk','run'].includes(kind);
    const motion=[];
    const geos = kind === 'sit' ? sit : stand, by = geos.map(() => []), where = [];
    items.forEach((o, i) => {const v = (o.v ?? i) % geos.length; where.push([v, by[v].length]); by[v].push(o);});
    const ims = by.map((arr, v) => {if (!arr.length) return null; const im = new THREE.InstancedMesh(geos[v],mat,arr.length); parent.add(im);
      const lk = PAL[v], kk = kind === 'sit' ? 1 : (lk.k || 1), ww = lk.w || 1;   // 高矮（坐着的不动高度，免得屁股离开椅面）、胖瘦
      arr.forEach((o, k) => {const s = o.s ?? 1; im.setMatrixAt(k, m4.compose(V.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(s * ww, s * kk, s * ww)));});
      // 视锥剔除打开（原来关着）：包围球按实例算，再放大 1.5 米；人走出球外就把球撑大
      im.computeBoundingSphere(); im.boundingSphere.radius += 1.5; im.frustumCulled = true;
      im.userData.folkL = lodsOf(geos[v], PAL[v], kind === 'sit'); lodHook(im); return im;});
    const set = (i, x, y, z, ry, s = 1) => {const [v, k] = where[i], im = ims[v], lk = PAL[v], kk = kind === 'sit' ? 1 : (lk.k || 1), ww = lk.w || 1; im.setMatrixAt(k, m4.compose(V.set(x, y, z), q.setFromAxisAngle(Y, ry), S.set(s * ww, s * kk, s * ww))); im.instanceMatrix.needsUpdate = true;
      // 旧场景多用 stand 创建整批人物，只在某个实例真正开始走路时激活这一批。
      if(walking){
        const o=items[i];
        if(!o.sit&&!o.sitting&&!o.vehicle&&!o.ride&&!o.noWalk){
          const now=performance.now(),state=motion[i]??={
            x:o.x,y:o.y,z:o.z,s:o.s??1,time:now-16,phase:(i*2.39996)%6.283185,amount:0,speed:0
          };
          const prev=state.amount;
          advanceStride(state,o,lk,kind,x,y,z,ry,s,now);
          if(state.amount||prev){
            const {aPhase,aGait}=active.get(im)?.attributes??animateBatch(im);
            aPhase.setX(k,state.phase);
            aGait.setXYZW(k,state.amount,state.half,state.style+.89,state.scale);
            aPhase.needsUpdate=aGait.needsUpdate=true;
          }
        }
      }
      const bs = im.boundingSphere; if (bs) {const d = V.distanceTo(bs.center); if (d > bs.radius - 1) bs.radius = d + 1.5;}};
    return {ims: ims.filter(Boolean), set, motionAt:i=>motion[i]};
  }
  return CACHE = {crowd, stand, sit, mat, PAL, custom:(i,seated,fn)=>bakeOne(i,seated,0,fn)};
}
