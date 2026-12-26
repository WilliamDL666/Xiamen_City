// ---------- 厦门美食 3D（生图建模 2026-12-03）----------
// 模型：assets/bld/food/<id>.glb（tools/v2/bld/food/food_all.py，26 样，连碗盘，单位米、原点底面中心）；图标：assets/ui/food/<id>.png
// ① 吃东西的时候（ctx 的 'eat' 事件，小店点单、商场叫号取餐都走这个）：玩家前面 0.5 米有桌面（离脚 0.4～1.2 米）就摆在桌上，没有就端在手边（镜头右下），吃完慢慢缩没
// ② 商场 3F 美食广场有人坐的座位：mall_more.js 把位置推进 ctx.foodDecor，这里换成真的菜（一个合并网格，1 次绘制）
// ③ 中山路骑楼廊下摆几张红色塑料小桌 + 小凳，桌上两三份小吃（桌凳一个网格、菜一个网格，共 2 次绘制）
// 所有菜都换成「顶点色单网格」：一份菜 1 次绘制，装饰合并后整片 1 次绘制。?nofood3d 关掉
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const FOOD3D = ['scm', 'hst', 'tsd', 'hlj', 'ywt', 'rz', 'xb', 'yp', 'tea', 'water', 'tea2', 'ice', 'bun',
  'mxh', 'jmy', 'bb', 'jch', 'yb', 'sgt', 'zwx', 'mc', 'nzt', 'fls', 'mjg', 'hxz', 'yrz'];
export const foodIcon = id => FOOD3D.includes(id) ? `../assets/ui/food/${id}.png` : null;

export function makeFood3D(ctx) {
  if (/nofood3d/.test(location.search)) return null;
  const {THREE, scene, camera, GL} = ctx, V3 = THREE.Vector3;
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6, metalness: 0}); mat.userData.toy = true;
  const SCALE = 1.25;   // 总策划 12-03 定：玩具小人头大，真实尺寸的菜看着偏小 → 所有菜统一放大 1.25 倍（碗口 15～22 厘米）
  // ---- GLB → 一块顶点色几何（材质颜色烘进顶点色）----
  const cache = new Map();
  const geoOf = id => {
    if (!FOOD3D.includes(id)) return Promise.resolve(null);
    if (!cache.has(id)) cache.set(id, GL.loadAsync(`../assets/bld/food/${id}.glb?v=1012`).then(g => {
      const gs = []; g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {if (!o.isMesh) return; let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
        const c = o.material.color || new THREE.Color(1, 1, 1), n = q.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;} q.setAttribute('color', new THREE.BufferAttribute(a, 3)); gs.push(q);});
      const m = mergeGeometries(gs); m.scale(SCALE, SCALE, SCALE); m.computeBoundingSphere(); return m;}).catch(e => {console.warn('美食模型', id, e); return null;}));
    return cache.get(id);
  };
  // 一批摆放 [{x, y, z, ry, id}] → 合并成一个网格（父节点坐标系里）
  const bake = async (list, parent) => {
    const gs = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(1, 1, 1);
    for (const d of list) {const g = await geoOf(d.id); if (!g) continue; gs.push(g.clone().applyMatrix4(m4.compose(new V3(d.x, d.y, d.z), q.setFromEuler(new THREE.Euler(0, d.ry || 0, 0)), s)));}
    if (!gs.length) return null;
    const me = new THREE.Mesh(mergeGeometries(gs), mat); me.castShadow = false; me.receiveShadow = true; (parent || scene).add(me); return me;
  };

  // ---- ① 吃的时候摆出来 ----
  const ray = new THREE.Raycaster(), shown = [];
  const findTable = (x, z, y0) => {   // 从上往下打一条线，找离脚 0.4～1.2 米高的桌面
    ray.set(new V3(x, y0 + 1.6, z), new V3(0, -1, 0)); ray.far = 1.4; ray.camera = camera;   // 场景里有 Sprite（头顶标签），射线要带相机，不然报错
    const cand = []; for (const o of scene.children) {if (!o.visible) continue; if (o.isMesh || o.isGroup || o.isInstancedMesh) cand.push(o);}
    let hits = []; try {hits = ray.intersectObjects(cand, true);} catch (e) {}
    let best = null;   // 取这个高度范围里最低的那个面（上面可能先打到站在桌边的人、灯笼）
    for (const h of hits) {const hy = h.point.y - y0; if (h.object.userData.food3d || h.object.isSkinnedMesh || h.object.isPoints) continue; if (hy > .35 && hy < 1.25 && (best === null || h.point.y < best)) best = h.point.y;}
    return best;
  };
  ctx.on && ctx.on('eat', async id => {
    const g = await geoOf(id); if (!g) return;
    const P = ctx.__P, cam = camera; if (!P) return;
    const dir = new V3(); cam.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
    let tx = 0, tz = 0, ty = null;   // 前方几个点轮流试（正前 0.5 / 0.35 / 0.65 米，左右偏 0.2 米），第一个落在桌面上的就用
    for (const [f, s] of [[.5, 0], [.35, 0], [.65, 0], [.45, .2], [.45, -.2], [.7, .2], [.7, -.2]]) {
      tx = P.x + dir.x * f - dir.z * s; tz = P.z + dir.z * f + dir.x * s; ty = findTable(tx, tz, P.y); if (ty !== null) break;}
    const me = new THREE.Mesh(g, mat); me.userData.food3d = true; me.castShadow = true;
    const item = {me, t: 0, life: ty !== null ? 40 : 7, table: ty !== null, x0: P.x, z0: P.z};
    if (item.table) {me.position.set(tx, ty + .002, tz); me.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;}
    scene.add(me); shown.push(item);
    while (shown.length > 3) {const o = shown.shift(); scene.remove(o.me);}
  });
  const tmp = new V3(), qy = new THREE.Quaternion();
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    for (let i = shown.length - 1; i >= 0; i--) {const o = shown[i]; o.t += dt || 0;
      if (!o.table) {   // 端在手边：镜头右下方 0.5 米，略朝下倾
        tmp.set(.2, -.3, -.62).applyQuaternion(camera.quaternion).add(camera.position); o.me.position.copy(tmp);
        o.me.quaternion.copy(camera.quaternion).multiply(qy.setFromAxisAngle(new V3(1, 0, 0), .55));}
      const P = ctx.__P, away = P && Math.hypot(P.x - o.x0, P.z - o.z0) > 4;
      const k = o.t > o.life - 3 ? Math.max(0, (o.life - o.t) / 3) : 1;   // 最后 3 秒慢慢「吃完」
      o.me.scale.setScalar(.25 + .75 * k);
      if (o.t > o.life || (o.table && away)) {scene.remove(o.me); shown.splice(i, 1);}
    }
  });

  // ---- ② 商场美食广场：mall_more.js 推进来的座位 ----
  let mallN = 0;
  const mallTick = () => {const L = ctx.foodDecor; if (!L || L.length <= mallN) return; const add = L.slice(mallN); mallN = L.length;
    const byP = new Map(); for (const d of add) {const p = d.parent || scene; if (!byP.has(p)) byP.set(p, []); byP.get(p).push(d);}
    for (const [p, l] of byP) bake(l, p);};
  setInterval(mallTick, 2000); mallTick();

  // ---- ③ 中山路骑楼廊下的小吃桌 ----
  const zsl = async () => {
    const W = ctx.W; if (!W || !W.zsl) return;
    const KIT = await fetch('../assets/qilou/kit.json?v=1012').then(r => r.json()).catch(() => null); if (!KIT) return;
    const kits = Object.values(KIT), Z = W.zsl;
    const nearZ = (x, z) => {for (let i = 0; i < Z.length - 1; i++) {const [ax, az] = Z[i], [bx, bz] = Z[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 30) return true;} return false;};
    const PL = [];
    for (const im of scene.children) {if (!im.isInstancedMesh || !/^qilou_body/.test(im.material && im.material.name || '')) continue;
      const g = im.geometry; if (!g.boundingBox) g.computeBoundingBox(); const w = g.boundingBox.max.x - g.boundingBox.min.x, h = g.boundingBox.max.y - g.boundingBox.min.y;
      const v = kits.find(k => !k.corner && Math.abs(k.w - w) < .8 && Math.abs(k.h - h) < 1.2); if (!v) continue;
      const m4 = new THREE.Matrix4(); for (let n = 0; n < im.count; n++) {im.getMatrixAt(n, m4); if (nearZ(m4.elements[12], m4.elements[14])) PL.push({mat: m4.clone(), v});}}
    if (!PL.length) return;
    PL.sort((a, b) => a.mat.elements[12] - b.mat.elements[12]);
    const DISH = ['scm', 'hlj', 'tsd', 'mxh', 'sgt', 'ywt', 'bb', 'zwx', 'yb', 'hxz'];
    const T = [], F = [], C = [];   // 桌凳几何、菜的摆放、碰撞
    const red = new THREE.Color('#d2352b'), blue = new THREE.Color('#2f6fc0'), steel = new THREE.Color('#b8bec4');
    const piece = (geo, col, m4) => {geo = geo.toNonIndexed(); geo.applyMatrix4(m4); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} geo.deleteAttribute('uv'); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); T.push(geo);};
    const step = Math.max(1, Math.floor(PL.length / 9));
    for (let i = 0, n = 0; i < PL.length && n < 9; i += step, n++) {
      const {mat: M, v} = PL[i], bay = Math.min(v.bays - 1, 1), lx = (v.x0 || 0) + (bay + .5) * v.bay, lz = -2.5;   // 廊下中间（骑楼廊 0～-4.6 米）
      const L = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new V3(lx + x, y, lz + z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(1, 1, 1)).premultiply(M);
      // 红色塑料方桌（桌面 0.6×0.6、高 0.5，大排档那种矮桌）+ 四只塑料凳（红蓝各半）
      piece(new THREE.BoxGeometry(.62, .03, .62), red, L(0, .5, 0)); for (const [a, b] of [[-.27, -.27], [.27, -.27], [.27, .27], [-.27, .27]]) piece(new THREE.BoxGeometry(.04, .5, .04), red, L(a, .25, b));
      for (const [a, b] of [[0, .55], [0, -.55], [.55, 0], [-.55, 0]].slice(0, 2 + (n % 3))) {const col = (n + a * 10 + b * 7) % 2 > .5 ? blue : red; piece(new THREE.CylinderGeometry(.15, .17, .03, 14), col, L(a, .42, b)); piece(new THREE.CylinderGeometry(.13, .16, .41, 14, 1, true), col, L(a, .205, b));}
      // 桌上两三份
      // 桌面 0.62×0.62：两份斜对角摆（中心距 0.38 米）；三份时第三份放小碗小吃（花生汤 / 麻糍 / 韭菜盒）在另一角，放大 1.25 倍后也不叠
      const k = 2 + (n % 2), y = new V3().setFromMatrixPosition(L(0, .515, 0)).y, SPOT = [[-.15, -.13], [.15, .14], [.17, -.16]], SMALL = ['hst', 'mc', 'jch'];
      for (let j = 0; j < k; j++) {const p = new V3().setFromMatrixPosition(L(SPOT[j][0], .515, SPOT[j][1])); F.push({x: p.x, y, z: p.z, ry: n + j, id: j < 2 ? DISH[(n * 2 + j) % DISH.length] : SMALL[n % SMALL.length]});}
      const c4 = [[-.35, -.35], [.35, -.35], [.35, .35], [-.35, .35]].map(([a, b]) => {const p = new V3().setFromMatrixPosition(L(a, 0, b)); return [p.x, p.z];});
      C.push({p: c4, bb: [Math.min(...c4.map(q => q[0])), Math.min(...c4.map(q => q[1])), Math.max(...c4.map(q => q[0])), Math.max(...c4.map(q => q[1]))]});
    }
    const tm = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5}); tm.userData.toy = true;
    const tables = new THREE.Mesh(mergeGeometries(T), tm); tables.castShadow = tables.receiveShadow = true; scene.add(tables);
    const foods = await bake(F);
    for (const c of C) {if (ctx.addColl) ctx.addColl(c); else ctx.colliders.push(c);}
    ctx.food3d.zsl = {tables, foods, n: C.length};
    console.log(`中山路小吃桌 ${C.length} 张、菜 ${F.length} 份（2 次绘制）`);
  };
  setTimeout(() => zsl().catch(e => console.warn('中山路小吃桌', e)), 1500);
  return ctx.food3d = {geoOf, bake, icon: foodIcon, ids: FOOD3D};
}
