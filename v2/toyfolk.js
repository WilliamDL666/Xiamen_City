// 与捏脸共用骨骼和服装。站姿、坐姿分别烘焙，远景沿用相同关节和轮廓。
import {compactFigure} from './street_twin.js?v=912';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=912';
import {makeLooks} from './looks.js?v=912';

import {bounce} from './arcade_kit.js?v=912';
let CACHE = null;
export function makeFolk(THREE) {
  if (CACHE) return CACHE;
  const T = makeToy(THREE, {lo: true});
  // 生图建模 12-04（总策划：邮轮候船厅几十个人同一个发型、同一种肤色）：8 套固定穿着 → 16 种长相（looks.js：发型 6 种 + 老人、发色、肤色、上衣下装分开、大人老人小孩、高矮胖瘦）
  const PAL = makeLooks(16, 7);
  const library=PAL.map((o,i)=>T.chibi({...o,top:['tee','shirt','hoodie','shirt'][i%4],face:['oval','heart','soft','square'][i%4]}));
  function bakeOne(i,seated,lod=0){
    const ch=library[i],m=ch.userData.inner;
    if(!m.isSkinnedMesh)return mergeGeometries(T.bake(T.chibi({...PAL[i],sit:seated})));
    ch.userData.pose(seated?'sit':'idle',0);ch.updateMatrixWorld(true);
    const g=compactFigure(THREE,m,true,lod);
    const s=seated?1:PAL[i].age==='kid'?.72:PAL[i].age==='elder'?.96:1;
    g.scale(s,s,s);g.deleteAttribute('aPart');g.computeBoundingSphere();return g;
  }
  const stand=PAL.map((o,i)=>bakeOne(i,false)),sit=PAL.map((o,i)=>bakeOne(i,true));
  const LODS = new Map();   // 原几何 → [原样, 中档, 剪影]（用到才做）
  const lodsOf = (g0, o, sitting) => {let L = LODS.get(g0); if (!L) {L = [g0, null, null]; L.o = o; L.sit = sitting; LODS.set(g0, L);} return L;};
  const lodGeo=(L,lv)=>L[lv]??(L[lv]=bakeOne(PAL.indexOf(L.o),L.sit,lv));
  const W = new THREE.Vector3();
  const lodHook = im => {im.onBeforeRender = (r, sc, cam) => {   // 下一帧生效：离镜头最近处的距离选档
    const bs = im.boundingSphere; if (!bs) return; W.copy(bs.center).applyMatrix4(im.matrixWorld); const d = Math.max(0, cam.position.distanceTo(W) - bs.radius);
    const lv = d < 35 ? 0 : d < 110 ? 1 : 2; if (im.userData.folkLv !== lv) {im.userData.folkLv = lv; im.geometry = lodGeo(im.userData.folkL, lv);}};};
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75}); mat.userData.toy = true; bounce(mat,.68);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  // items: [{x, y, z, ry, s, v}]（父节点坐标；ry 朝向：0 = 朝 +z；v 穿着编号，可省）→ 每种穿着一个 InstancedMesh，返回 set(i, x, y, z, ry) 用来让人动起来
  function crowd(parent, items, kind = 'stand') {
    const geos = kind === 'sit' ? sit : stand, by = geos.map(() => []), where = [];
    items.forEach((o, i) => {const v = (o.v ?? i) % geos.length; where.push([v, by[v].length]); by[v].push(o);});
    const ims = by.map((arr, v) => {if (!arr.length) return null; const im = new THREE.InstancedMesh(geos[v], mat, arr.length); parent.add(im);
      const lk = PAL[v], kk = kind === 'sit' ? 1 : (lk.k || 1), ww = lk.w || 1;   // 高矮（坐着的不动高度，免得屁股离开椅面）、胖瘦
      arr.forEach((o, k) => {const s = o.s || 1; im.setMatrixAt(k, m4.compose(V.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(s * ww, s * kk, s * ww)));});
      // 视锥剔除打开（原来关着）：包围球按实例算，再放大 1.5 米；人走出球外就把球撑大
      im.computeBoundingSphere(); im.boundingSphere.radius += 1.5; im.frustumCulled = true;
      im.userData.folkL = lodsOf(geos[v], PAL[v], kind === 'sit'); lodHook(im); return im;});
    const set = (i, x, y, z, ry, s = 1) => {const [v, k] = where[i], im = ims[v], lk = PAL[v], kk = kind === 'sit' ? 1 : (lk.k || 1), ww = lk.w || 1; im.setMatrixAt(k, m4.compose(V.set(x, y, z), q.setFromAxisAngle(Y, ry), S.set(s * ww, s * kk, s * ww))); im.instanceMatrix.needsUpdate = true;
      const bs = im.boundingSphere; if (bs) {const d = V.distanceTo(bs.center); if (d > bs.radius - 1) bs.radius = d + 1.5;}};
    return {ims: ims.filter(Boolean), set};
  }
  return CACHE = {crowd, stand, sit, mat, PAL};
}
