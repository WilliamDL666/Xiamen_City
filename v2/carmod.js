// ---------- 改车：车漆、轮毂、白鹭车贴、尾翼（生图建模 2026-12-05，总策划第三期；商品照 data/content/shop_items.json 的 car 8 样）----------
// 用法：import {applyMod, clear} from './carmod.js'
//   const now = await applyMod(car, {paint: 'paint_ocean', wheel: 'wheel_bronze', sticker: 'sticker_egret', spoiler: 'spoiler_carbon'})
//   car：车库 model(id) 返回的 {group, wheels, doors…}，或者直接一辆车的 Object3D（assets/cars/<glb> 那套：车头 +Z、原点车底中心、真实尺寸）
//   每一项：给 id（或车漆直接给 '#rrggbb'）= 换上；null / false = 卸掉这一项；不写 = 不动。返回现在装着的 {paint, wheel, sticker, spoiler}
//   clear(car) 全部卸掉、车漆还原。买和存档由玩法设计接（存这个返回值，上车 / 换车后再 applyMod 一次）
// 怎么对齐（每台车自己量，不用一台一台写挂点）：
//   车漆：材质名 c_body 的（车门上的同一个材质也算）+ 和车身同色的 c_roof / c_body2 换色（双色车的白顶、出租车上半截不动）；整张贴图的 Tripo 车（敞篷车）换贴图里车身主色那一片，加一点光泽（粗糙 0.3、金属 0.25）；车窗、灯、轮胎、内饰不动
//   轮毂：每个 wheel-* 节点里材质 c_rim 的藏起来，换成 carmod_wheel_*.glb，按原轮毂的半径、朝外那一面对齐，挂在轮子节点下（跟着转、跟着打方向）
//   车贴：从车两侧往里打射线，打在前门（door_fl / door_fr，没有就车身中段）离地 0.42 车高处，贴上去、跟着车门开；左边镜像，两边都是往车头飞
//   尾翼：从车顶往下在车尾往前找第一块够高（≥ 0.6 车高）的水平面，装在上面，宽 = 车宽 × 0.85；装在车顶后沿的（SUV、旅行车、两厢车）缩到 60%
//     不装：越野车（offroad、benz_g）、皮卡、车高 > 2.1 米（厢式货车）
//   警车、出租车（工作用车）不让改：applyMod 什么都不动，返回 {…, blocked: 原因}；canMod(car) 先问能不能改
//   认车型：车库 model(id) 的 src（'cars:car_xxx'）；直接给 Object3D 就设 userData.carId = 'car_xxx'
//   摩托（车宽 < 1 米）：只换车漆和轮毂，车贴、尾翼跳过
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

import {rebuildKit,dressCockpit} from './car_bodykit.js?v=1012';
export const PAINT = {paint_platinum:'#aebdce',paint_citrus:'#ee5711',paint_sunset:'#df4c32',paint_pearl: '#e9e6df', paint_ocean: '#1f6fb2', paint_black: '#1b1c1e', paint_champagne: '#b9a37c'};
const FILE = {wheel_silver: 'carmod_wheel_silver', wheel_bronze: 'carmod_wheel_bronze', sticker_egret: 'carmod_sticker_egret', spoiler_carbon: 'carmod_spoiler_carbon'};
const GL = new GLTFLoader(), cache = {};
const load = id => cache[id] || (cache[id] = GL.loadAsync(`../assets/bld/${FILE[id]}.glb?v=1012`).then(g => {g.scene.traverse(o => {if (o.isMesh) {o.castShadow = true; o.material.userData.toy = true; if (/mod_(silver|bronze|nut)/.test(o.material.name)) {o.material.metalness = .45; o.material.roughness = .3;} if (/sticker/.test(o.material.name)) {o.material.side = THREE.DoubleSide; o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2; o.castShadow = false;}}}); return g.scene;}));

const rootOf = car => car && (car.group || car);
// 哪台车：车库 model(id) 的 src 是 'cars:car_xxx'；直接给 Object3D 时看 userData.carId（没有就不按车型限制）
const carKey = (car, root) => {const s = (car && car.src) || (root && root.userData.carId) || ''; return String(s).replace(/^cars:/, '');};
// 总策划 12-05：警车、出租车是工作用车，不让改；越野车和皮卡不装尾翼
const NO_MOD = {car_police: '警车是工作用车，不能改装', car_taxi: '出租车是工作用车，不能改装', car_taxi_st: '出租车是工作用车，不能改装'};
const NO_SPOILER = new Set(['car_offroad', 'car_benz_g', 'car_pickup']);
const applied=new WeakMap();
function stateOf(root) {if(!applied.has(root))applied.set(root,{cur: {paint: null, wheel: null, sticker: null, spoiler: null}, paint: [], rims: [], added: {wheel: [], sticker: [], spoiler: []}});return applied.get(root);}
// 车在自己坐标里的尺寸（不管车现在摆在世界哪儿、朝哪边）
function measure(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), b = new THREE.Box3(), tmp = new THREE.Box3(), m4 = new THREE.Matrix4();
  root.traverse(o => {if (!o.isMesh || !o.visible || o.userData.carmodPart) return; let v = o, vis = true; while (v && v !== root) {if (!v.visible) vis = false; v = v.parent;} if (!vis) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); b.union(tmp);});
  return {box: b, size: b.getSize(new THREE.Vector3()), inv};
}
function meshes(root, ok) {const out = []; root.traverse(o => {if (o.isMesh && !o.userData.carmodPart && ok(o)) {let v = o, vis = true; while (v && v !== root) {if (!v.visible) vis = false; v = v.parent;} if (vis) out.push(o);}}); return out;}
const bodyLike = o => {const n = (o.material && o.material.name) || ''; return !o.material.userData.glass && !/^i_|tire|rim|wheelin|glass|light|lens|siren/.test(n);};
// 在车自己的坐标里打一条射线（起点、方向都是车坐标）→ {point（车坐标）, normal（车坐标）, object}
function cast(root, M, o, d, list) {
  const ray = new THREE.Raycaster(), wo = o.clone().applyMatrix4(root.matrixWorld), wd = d.clone().transformDirection(root.matrixWorld);
  ray.set(wo, wd); ray.layers.enableAll(); const h = ray.intersectObjects(list, false)[0]; if (!h) return null;
  const p = h.point.clone().applyMatrix4(M.inv), n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(M.inv) : d.clone().negate();
  return {point: p, normal: n, object: h.object};
}
const isMoto = M => M.size.x < 1;

// ---------------- 车漆 ----------------
function setPaint(root, S, val) {
  for (const [m, c, r, mt, map] of S.paint) {m.color.copy(c); m.roughness = r; m.metalness = mt; if (m.map !== map) {m.map = map; m.needsUpdate = true;}} S.paint = [];
  if (!val) return null; const hex = PAINT[val] || (/^#/.test(val) ? val : null); if (!hex) return null;
  let body = null; const mats = new Set();
  root.traverse(o => {if (o.isMesh && o.material && o.material.name === 'c_body') {body = body || o.material; mats.add(o.material);}});
  if (!body) root.traverse(o => {if (o.isMesh && o.material && /body/.test(o.material.name) && !/body2|cage/.test(o.material.name)) mats.add(o.material);});
  const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < .06;   // 车顶和车身同色才一起换（白顶、黑顶的双色车顶不动）
  if (body) root.traverse(o => {if (o.isMesh && o.material && /^c_(roof|body2)$/.test(o.material.name) && near(o.material.color, body.color)) mats.add(o.material);});
  const col = new THREE.Color(hex);
  for (const m of mats) {S.paint.push([m, m.color.clone(), m.roughness, m.metalness, m.map]);
    if (m.map && m.map.image) {const t = recolorMap(m.map, col); if (t) {m.map = t; m.needsUpdate = true;}}   // 整张贴图的车（Tripo 敞篷车）：把车身主色那一片换色、明暗保留
    else m.color.copy(col);
    m.roughness = .3; m.metalness = .25;}
  return val;
}
// 贴图换色：找贴图里占得最多的那个有颜色的色相（车身主色），色相差 20° 以内、够饱和的像素换成车漆色（亮度跟着原来的明暗走）
function recolorMap(map, col) {
  const img = map.image, W = img.width, H = img.height; if (!W || !H) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, W, H), d = D.data;
  const hsl = {}, c = new THREE.Color(), hist = new Float32Array(36), lsum = new Float32Array(36);
  for (let i = 0; i < d.length; i += 16) {c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); c.getHSL(hsl); if (hsl.s > .2 && hsl.l > .15 && hsl.l < .9) {const k = Math.floor(hsl.h * 36) % 36; hist[k]++; lsum[k] += hsl.l;}}
  let kb = 0; for (let k = 1; k < 36; k++) if (hist[k] > hist[kb]) kb = k; if (!hist[kb]) return null;
  const h0 = (kb + .5) / 36, l0 = lsum[kb] / hist[kb], tg = {}; col.getHSL(tg);
  for (let i = 0; i < d.length; i += 4) {c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); c.getHSL(hsl); let dh = Math.abs(hsl.h - h0); dh = Math.min(dh, 1 - dh);
    if (dh < .056 && hsl.s > .12) {c.setHSL(tg.h, tg.s * Math.min(1, hsl.s / .35 + .3), Math.max(0, Math.min(1, tg.l + (hsl.l - l0) * .8))); d[i] = c.r * 255; d[i + 1] = c.g * 255; d[i + 2] = c.b * 255;}}
  g.putImageData(D, 0, 0); const t = map.clone(); t.image = cv; t.needsUpdate = true; return t;
}
// ---------------- 轮毂 ----------------
async function setWheel(root, S, id) {
  for (const o of S.added.wheel) o.parent && o.parent.remove(o); S.added.wheel = []; for (const o of S.rims) o.visible = true; S.rims = [];
  if (!id || !FILE[id]) return null;
  const src = await load(id), M = measure(root), side = new THREE.Vector3(), m4 = new THREE.Matrix4(), tmp = new THREE.Box3();
  const wheels = []; root.traverse(o => {if (/^wheel-(front|back)/i.test(o.name) && !wheels.some(w => w === o.parent || o.parent && o.parent.name === w.name)) wheels.push(o);});
  for (const w of wheels) {
    const rims = []; w.traverse(o => {if (o.isMesh && /rim/.test((o.material && o.material.name) || '')) rims.push(o);}); if (!rims.length) continue;
    w.updateMatrixWorld(true); const winv = w.matrixWorld.clone().invert(), b = new THREE.Box3();
    for (const r of rims) {if (!r.geometry.boundingBox) r.geometry.computeBoundingBox(); tmp.copy(r.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(winv, r.matrixWorld)); b.union(tmp);}
    const sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const ax = sz.x <= sz.y && sz.x <= sz.z ? 'x' : sz.y <= sz.z ? 'y' : 'z', a = new THREE.Vector3(); a[ax] = 1;
    const rad = Math.max(...['x', 'y', 'z'].filter(k => k !== ax).map(k => sz[k])) / 2;
    // 朝车外：轮子在车的哪一边
    const wc = c.clone().applyMatrix4(w.matrixWorld).applyMatrix4(M.inv), out = Math.sign(wc.x) || 1;
    side.copy(a).transformDirection(w.matrixWorld).transformDirection(M.inv); if (side.x * out < 0) a.negate();
    const rim = src.clone(true); rim.userData.carmodPart = true; rim.traverse(o => {o.userData.carmodPart = true;});
    rim.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), a);
    rim.scale.setScalar(rad * .98); rim.position.copy(c).addScaledVector(a, sz[ax] / 2 * .9);
    w.add(rim); S.added.wheel.push(rim); for (const r of rims) {r.visible = false; S.rims.push(r);}
  }
  return id;
}
// ---------------- 车贴 ----------------
async function setSticker(root, S, id) {
  for (const o of S.added.sticker) o.parent && o.parent.remove(o); S.added.sticker = [];
  if (!id || !FILE[id]) return null;
  const src = await load(id), M = measure(root); if (isMoto(M)) return null;
  const {box, size} = M, list = meshes(root, bodyLike), y = box.min.y + size.y * .42;
  for (const s of [1, -1]) {
    // 前门中间；没有门就车身中段稍靠前
    let door = null; root.traverse(o => {if (o.name === (s > 0 ? 'door_fl' : 'door_fr')) door = o;});
    let z = box.min.z + size.z * .55;
    if (door) {const db = new THREE.Box3(), t = new THREE.Box3(), m4 = new THREE.Matrix4(); door.traverse(o => {if (o.isMesh && o.material && o.material.name === 'c_body') {if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(M.inv, o.matrixWorld)); db.union(t);}}); if (!db.isEmpty()) z = db.getCenter(new THREE.Vector3()).z;}
    const h = cast(root, M, new THREE.Vector3(s * (size.x + 1), y, z), new THREE.Vector3(-s, 0, 0), list); if (!h) continue;
    const n = h.normal.normalize(); if (n.x * s < .3) n.set(s, 0, 0);
    const st = src.clone(true); st.traverse(o => {o.userData.carmodPart = true;});
    // 车坐标里摆好：正面朝外（+Z → n），往车头飞（左边镜像）
    const xAxis = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize().multiplyScalar(-s), yAxis = new THREE.Vector3().crossVectors(n, xAxis).normalize();
    const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, n), w = Math.min(.75, size.z * .16);
    const local = new THREE.Matrix4().compose(h.point.clone().addScaledVector(n, .004), new THREE.Quaternion().setFromRotationMatrix(basis), new THREE.Vector3(w, w, w));
    if (s > 0) local.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    // 挂到打中的那块（车门就跟着门开）：先算世界矩阵，再换成父节点的局部
    const par = h.object.parent || root, wm = root.matrixWorld.clone().multiply(local), pm = par.matrixWorld.clone().invert().multiply(wm);
    pm.decompose(st.position, st.quaternion, st.scale); par.add(st); S.added.sticker.push(st);
  }
  return S.added.sticker.length ? id : null;
}
// ---------------- 尾翼 ----------------
async function setSpoiler(root, S, id, key) {
  for (const o of S.added.spoiler) o.parent && o.parent.remove(o); S.added.spoiler = [];
  if (!id || !FILE[id] || NO_SPOILER.has(key)) return null;
  const src = await load(id), M = measure(root); if (isMoto(M) || M.size.y > 2.1) return null;   // 摩托、厢式货车（箱子顶上装尾翼不像话）跳过
  const {box, size} = M, list = meshes(root, bodyLike); let hit = null;
  for (let z = box.min.z + .12; z < box.min.z + size.z * .45; z += .05) {
    const h = cast(root, M, new THREE.Vector3(0, box.max.y + 1, z), new THREE.Vector3(0, -1, 0), list);
    if (h && h.normal.y > .55 && h.point.y > box.min.y + size.y * .6) {hit = h; break;}
  }
  if (!hit) return null;
  const sp = src.clone(true); sp.traverse(o => {o.userData.carmodPart = true;});
  // 装在车顶后沿的（SUV、旅行车、两厢车：打中的面高过 0.8 车高）是顶翼，缩到 60%
  const roof = hit.point.y > box.min.y + size.y * .8, f = roof ? .6 : 1, k = size.x * .85 / 1.4 * f;
  sp.scale.set(k, Math.min(1, .6 + size.y * .25) * f, f); sp.position.copy(hit.point); sp.position.z += .08 * f;
  // 挂在车身根节点上（尾门不单独开）
  const wm = root.matrixWorld.clone().multiply(new THREE.Matrix4().compose(sp.position, sp.quaternion, sp.scale)), pm = root.matrixWorld.clone().invert().multiply(wm); pm.decompose(sp.position, sp.quaternion, sp.scale);
  root.add(sp); S.added.spoiler.push(sp);
  return id;
}

export async function applyMod(car, mod = {}) {
  const root = rootOf(car); if (!root) return null; const S = stateOf(root), key = carKey(car, root);
  if (NO_MOD[key]) return {...S.cur, blocked: NO_MOD[key]};   // 工作用车：一样都不动，返回原因给界面提示
  if ('paint' in mod) S.cur.paint = setPaint(root, S, mod.paint);
  if ('wheel' in mod) S.cur.wheel = await setWheel(root, S, mod.wheel);
  if ('sticker' in mod) {S.cur.sticker = await setSticker(root, S, mod.sticker);if(mod.sticker==='sticker_surf')S.cur.sticker=mod.sticker;}
  if ('spoiler' in mod) S.cur.spoiler = await setSpoiler(root, S, mod.spoiler, key);
  for(const [slot,v] of Object.entries(mod))if(!['paint','wheel','sticker','spoiler'].includes(slot))S.cur[slot]=v;
  rebuildKit(car,S.cur);dressCockpit(car,S.cur);
  return {...S.cur};
}
export async function clear(car) {return applyMod(car, {paint: null, wheel: null, sticker: null, spoiler: null});}
export const canMod = car => {const r = rootOf(car), k = carKey(car, r); return NO_MOD[k] ? {ok: false, why: NO_MOD[k]} : {ok: true, spoiler: !NO_SPOILER.has(k)};};
export const current = car => {const r = rootOf(car); return r && applied.has(r) ? {...applied.get(r).cur} : {paint: null, wheel: null, sticker: null, spoiler: null};};
