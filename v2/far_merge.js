// 远处的楼并起来画（地编 2026-12-17，流畅度第 2 样；?oldskip 退回）
// 形状、材质都是原来那些，只是远看时不再一块一块分着画：厦大二十来栋精模（站在中山路要画一百多次）、自家几个小区的外壳（每片几百个小方块）。
// 走近到 near 米以内换回原来的楼，原来的东西一样没动。材质自己改过着色的只和自己并；厦大的廊灯按每栋楼自己的坐标算，合并时把原坐标带上（xmu_lights.js 的 srcPos）。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeFarMerge(ctx, {name, roots, near, far = 1e9, kind = () => ''}) {
  const {THREE: T, scene, camera} = ctx; if (!ctx.renderSkip) return null;
  const OLD = /[?&]oldfarmerge\b/.test(location.search);
  const G = new T.Group(); G.name = name; G.visible = false; scene.add(G);
  const box = new T.Box3(), src = new Set(), done = new Set(); let L = null, st = -1, t = 2, jobs = null, on = false;
  const own = m => Object.hasOwn(m, 'onBeforeCompile'), noR = T.Object3D.prototype.onBeforeRender;
  const sigM = (m, r) => own(m) && !m.userData.galleryLight ? m.uuid : [m.type, m.name, own(m), m.userData.galleryLight ? kind(r) : '', m.color?.getHexString(), m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.normalMap?.uuid, m.roughnessMap?.uuid, m.emissiveMap?.uuid, m.alphaMap?.uuid, m.roughness, m.metalness, m.emissive?.getHexString(), m.emissiveIntensity, m.side, m.transparent, m.opacity, m.alphaTest, m.depthWrite, m.blending, m.polygonOffset, m.vertexColors, m.toneMapped, m.fog].join('|');
  const sig = (o, r) => [].concat(o.material).map(m => sigM(m, r)).join('&') + [!!o.geometry.index, o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(o.geometry.attributes).sort().map(k => k + o.geometry.attributes[k].itemSize + o.geometry.attributes[k].normalized + o.geometry.attributes[k].array.constructor.name)].join('|');
  const shown = o => {for (; o && o !== scene; o = o.parent) if (!o.visible) return false; return true;};
  function plan() {   // 只并普通的、正常显示着的网格；带渲染回调的、骨骼的、成批的照旧自己画
    const K = new Map(); for (const r of L) {r.updateMatrixWorld(true); box.expandByObject(r); r.traverse(o => {if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.onBeforeRender !== noR || Object.keys(o.geometry.morphAttributes || {}).length || !shown(o)) return;
      const k = sig(o, r); (K.get(k) || K.set(k, []).get(k)).push(o);});}
    const out = [...K.values()].filter(q => q.length > 1 || Array.isArray(q[0].material));
    if (OLD) return out;
    // 地编 12-18（总策划：并一批一下 84 毫秒）：一组按顶点数切成小份（每份约 6 万个顶点以内），一帧只并一份；切出来只剩一件的普通网格不用并
    const cut = []; for (const q of out) {let cur = [], n = 0; for (const o of q) {const c = o.geometry.attributes.position?.count || 0; if (cur.length && n + c > 60000) {cut.push(cur); cur = []; n = 0;} cur.push(o); n += c;} if (cur.length) cut.push(cur);}
    return cut.filter(q => q.length > 1 || Array.isArray(q[0].material));
  }
  function bake(o) {const a = o.geometry, g = a.clone(); if ([].concat(o.material)[0].userData.galleryLight) {const p = a.attributes.position, s = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) {s[i * 4] = p.getX(i); s[i * 4 + 1] = p.getY(i); s[i * 4 + 2] = p.getZ(i); s[i * 4 + 3] = 2;} g.setAttribute('srcPos', new T.BufferAttribute(s, 4));}
    return g.applyMatrix4(o.matrixWorld);}
  function part(g, q) {   // 六面不同材质的盒子：把分组拆成一段一段，同一种材质的并在一起
    const m = new T.Mesh(g, q.material); m.castShadow = q.castShadow; m.receiveShadow = q.receiveShadow; m.renderOrder = q.renderOrder; G.add(m);}
  function join(g) {const A = Array.isArray(g[0].material);
    if (!A) {const q = mergeGeometries(g.map(bake), false); if (!q) return false; part(q, g[0]); return true;}
    const per = new Map(); for (const o of g) {const b = bake(o), ix = b.index; if (!ix) return false;
      for (const r of b.groups) {const m = o.material[r.materialIndex], c = new T.BufferGeometry(); for (const k in b.attributes) c.setAttribute(k, b.attributes[k]); c.setIndex(Array.from(ix.array.subarray(r.start, r.start + r.count))); (per.get(m) || per.set(m, []).get(m)).push(c.toNonIndexed());}}
    for (const [m, L2] of per) {const q = mergeGeometries(L2, false); if (!q) return false; part(q, {material: m, castShadow: g[0].castShadow, receiveShadow: g[0].receiveShadow, renderOrder: g[0].renderOrder});}
    return true;}
  // 整栋都并进去的，整栋跳过；还有别的东西（灯、成批的窗光）的，只跳过并进去的那些。后来又往楼上加东西（比如装了空调外机）就重新分一遍
  let kids = -1; const count = () => L.reduce((a, r) => a + r.children.length, 0);
  function sortOut() {kids = count(); done.clear(); for (const r of L) {let all = true; r.traverse(o => {if ((o.isMesh || o.isLine || o.isPoints || o.isSprite || o.isLight) && !src.has(o)) all = false;}); if (all) done.add(r); else r.traverse(o => {if (src.has(o)) done.add(o);});}}
  const dist = () => box.distanceToPoint(camera.position);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if ((t -= dt || 0) > 0) return;
    if (st === -1) {t = 2; L = roots(); if (L && L.length) {st = 0; t = 15;} return;}   // 东西摆好以后再等十五秒，让后加的先弄完
    if (st === 0) {box.makeEmpty(); for (const r of L) box.expandByObject(r); if (dist() < near) {t = 3; return;} jobs = plan(); st = 1; t = .3; return;}   // 人在跟前时有的东西是藏着的，走远了再并
    if (st === 1) {const g = jobs.pop(); t = OLD ? .12 : 0; if (g) {if (join(g)) g.forEach(o => src.add(o)); else console.warn(name, '这组没并成', g.length);}   // 一次并一种，不卡
      if (!jobs.length) {st = 2; sortOut();}
      return;}
    t = .25; if (count() !== kids) sortOut(); const d = dist(); on = d > near && d < far; if (G.visible !== on) G.visible = on;});
  ctx.renderSkip.add(() => on && G.visible ? done : null);
  return {name, G, done, box, get on() {return on;}, get ready() {return st === 2;}};
}

export function makeFarMerges(ctx) {
  const M = ctx.farMerge = {};
  M.xmu = makeFarMerge(ctx, {name: 'xmu_far', near: 600, far: 3400, roots: () => ctx.xmu?.bld && Object.values(ctx.xmu.bld).map(b => b.root).filter(Boolean),
    kind: r => {const k = Object.keys(ctx.xmu.bld).find(q => ctx.xmu.bld[q].root === r) || ''; return k.startsWith('fr_') ? '宿舍' : k === 'ng_canteen' ? '餐厅' : '';}});
  for (const id of ['jinshang', 'lianban', 'hupan', 'shangcheng', 'taiwan']) M[id] = makeFarMerge(ctx, {name: id + '_far', near: 160, roots: () => ctx.scene.children.filter(o => o.userData.homeShell === id)});
  return M;
}
