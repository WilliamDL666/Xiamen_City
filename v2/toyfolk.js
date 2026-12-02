// ---------- 室内的人：统一用 toy.js 的 Q 版小人（大头、圆身子），和街上的行人一个样 ----------
// 站着、坐着各 8 种穿着，每种烘成一个带顶点色的几何体，按种类实例化（一种一次绘制）
// 坐姿：腿往前抬平，屁股高约 0.46 米（坐在 0.45 米高的椅子上）；都朝 +z
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=551';

let CACHE = null;
export function makeFolk(THREE) {
  if (CACHE) return CACHE;
  const T = makeToy(THREE, {lo: true});
  const PAL = [{shirt: '#4f86e0', pants: '#3a3f47', hair: '#2b211c', collar: true}, {shirt: '#e2554a', pants: '#3a4a6a', hair: '#4a3428'}, {shirt: '#3fb07a', pants: '#5a6f8f', hair: '#1d1a18'},
    {shirt: '#f2b632', pants: '#3a3f47', hair: '#6b4a32'}, {shirt: '#f08ab0', pants: '#f4f2ea', hair: '#3a2c26'}, {shirt: '#9a6ad6', pants: '#5a6f8f', hair: '#2b211c', collar: true},
    {shirt: '#f4f2ea', pants: '#2b2d31', hair: '#1d1a18'}, {shirt: '#ff8a5c', pants: '#3a5a9a', hair: '#4a3428'}];
  const bakeOne = o => {const g = mergeGeometries(T.bake(T.chibi(o))); g.computeBoundingSphere(); return g;};
  const stand = PAL.map(o => bakeOne(o)), sit = PAL.map(o => bakeOne({...o, sit: true}).translate(0, -.1, .02));
  // ---- 按距离分档（生图建模 2026-11-30 降面数，同街上行人那套）：35 米内原样（2.2k 面）；110 米内中档（胶囊 / 球分段少、去掉眼睛高光腮红小嘴，约 0.8k）；再远剪影（方块 + 圆脑袋，约 0.2k）
  const T3 = {...THREE,
    CapsuleGeometry: class extends THREE.CapsuleGeometry {constructor(r, l) {super(r, l, 1, 5);}},
    SphereGeometry: class extends THREE.SphereGeometry {constructor(r, w = 32, h = 16, ...o) {super(r, Math.min(w, 8), Math.min(h, 6), ...o);}}};
  const TM = makeToy(T3, {lo: true});
  const midOne = o => {const ch = TM.chibi(o), drop = []; ch.traverse(q => {if (q.isMesh) {q.geometry.computeBoundingSphere(); if (q.geometry.boundingSphere.radius * Math.max(q.scale.x, q.scale.y) < .041) drop.push(q);}});
    drop.forEach(q => q.parent.remove(q)); const g = mergeGeometries(TM.bake(ch)); g.computeBoundingSphere(); return g;};
  const farOne = (o, sitting) => {
    const out = [], add = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      const n = g.attributes.position.count, cc = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); out.push(g);};
    for (const sd of [-1, 1]) {
      add(sitting ? new THREE.BoxGeometry(.18, .18, .52).translate(sd * .11, .52, .2) : new THREE.BoxGeometry(.18, .52, .2).translate(sd * .11, .32, 0), o.pants || '#3a3f47');
      add(new THREE.BoxGeometry(.13, .36, .13).translate(sd * .28, .8, 0), o.shirt);
    }
    add(new THREE.BoxGeometry(.46, .46, .3).translate(0, .8, 0), o.shirt);
    add(new THREE.SphereGeometry(.3, 8, 6).scale(1, .96, .95).translate(0, 1.32, 0), '#f6d2b8');
    add(new THREE.SphereGeometry(.315, 8, 3, 0, Math.PI * 2, 0, Math.PI * .52).rotateX(-.35).translate(0, 1.34, -.02), o.hair || '#4a3428');
    const g = mergeGeometries(out); if (sitting) g.translate(0, -.1, .02); g.computeBoundingSphere(); return g;};
  const LODS = new Map();   // 原几何 → [原样, 中档, 剪影]（用到才做）
  const lodsOf = (g0, o, sitting) => {let L = LODS.get(g0); if (!L) {L = [g0, null, null]; L.o = o; L.sit = sitting; LODS.set(g0, L);} return L;};
  const lodGeo = (L, lv) => lv === 0 ? L[0] : (L[lv] || (L[lv] = lv === 1 ? (L.sit ? midOne({...L.o, sit: true}).translate(0, -.1, .02) : midOne(L.o)) : farOne(L.o, L.sit)));
  const W = new THREE.Vector3();
  const lodHook = im => {im.onBeforeRender = (r, sc, cam) => {   // 下一帧生效：离镜头最近处的距离选档
    const bs = im.boundingSphere; if (!bs) return; W.copy(bs.center).applyMatrix4(im.matrixWorld); const d = Math.max(0, cam.position.distanceTo(W) - bs.radius);
    const lv = d < 35 ? 0 : d < 110 ? 1 : 2; if (im.userData.folkLv !== lv) {im.userData.folkLv = lv; im.geometry = lodGeo(im.userData.folkL, lv);}};};
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75}); mat.userData.toy = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  // items: [{x, y, z, ry, s, v}]（父节点坐标；ry 朝向：0 = 朝 +z；v 穿着编号，可省）→ 每种穿着一个 InstancedMesh，返回 set(i, x, y, z, ry) 用来让人动起来
  function crowd(parent, items, kind = 'stand') {
    const geos = kind === 'sit' ? sit : stand, by = geos.map(() => []), where = [];
    items.forEach((o, i) => {const v = (o.v ?? i) % geos.length; where.push([v, by[v].length]); by[v].push(o);});
    const ims = by.map((arr, v) => {if (!arr.length) return null; const im = new THREE.InstancedMesh(geos[v], mat, arr.length); parent.add(im);
      arr.forEach((o, k) => {const s = o.s || 1; im.setMatrixAt(k, m4.compose(V.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(s, s, s)));});
      // 视锥剔除打开（原来关着）：包围球按实例算，再放大 1.5 米；人走出球外就把球撑大
      im.computeBoundingSphere(); im.boundingSphere.radius += 1.5; im.frustumCulled = true;
      im.userData.folkL = lodsOf(geos[v], PAL[v], kind === 'sit'); lodHook(im); return im;});
    const set = (i, x, y, z, ry, s = 1) => {const [v, k] = where[i], im = ims[v]; im.setMatrixAt(k, m4.compose(V.set(x, y, z), q.setFromAxisAngle(Y, ry), S.set(s, s, s))); im.instanceMatrix.needsUpdate = true;
      const bs = im.boundingSphere; if (bs) {const d = V.distanceTo(bs.center); if (d > bs.radius - 1) bs.radius = d + 1.5;}};
    return {ims: ims.filter(Boolean), set};
  }
  return CACHE = {crowd, stand, sit, mat, PAL};
}
