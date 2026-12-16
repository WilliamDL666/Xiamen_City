// ---------- 街边小吃摊（玩法设计 2026-12-03）----------
// 用户反馈：主线「吃一碗沙茶面」光柱到了中山路，却没有店、没有交互点，吃不到。
// 街边小店（game.js findShop）是从楼的临街面里按哈希随机挑「小吃 / 手信 / 便利店」，中山路骑楼模型那一段楼数据里没有临街面，所以根本找不到店。
// 这里摆固定的小吃摊：一辆红白条纹雨篷的小推车 + 「厦门沙茶面」招牌 + 柜台上一碗沙茶面（food3d.js 的模型），走到摊前按 F 点单（菜单就是小吃店那份，沙茶面排第一）。
// 正式店铺以后由地编建（中山路老字号美食店任务），到时这里的摊位可以挪走或留着当夜市摊。
// 接口：ctx.stalls = [{key, x, z, r, kind, name, where}]，game.js 的 findShop 先查这里；整辆车 1 + 招牌 1 + 碗 1 = 3 次绘制
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 摊位表：at 摊位中心；face 摊前朝向（单位向量，人站在 at + face × 1.4 那一侧点单）
// 中山路步行街：主线光柱在 (-1490, -1505)，正好在街心线上（W.zsl 第 13～14 点那段，走向约 (0.994, -0.111)）；摊子摆在光柱北侧 3.2 米，车头朝街心
const LIST = [
  {key: 'stall:zsl', name: '中山路沙茶面摊', sign: '厦门沙茶面', sub: '沙茶面 · 面线糊 · 海蛎煎', kind: 0, where: '中山路', at: [-1490.36, -1508.18], face: [.111, .994]},
  // 手信：每日委托「买两盒馅饼当手信」、支线「手信达人」要用；街边手信店也是随机挑的，中山路那段找不到，摆一个固定的。在街对面（南侧）往东 20 米
  {key: 'stall:zsl_gift', name: '中山路手信铺', sign: '厦门手信', sub: '馅饼 · 鱼皮花生 · 牛轧糖', kind: 1, where: '中山路', at: [-1469.64, -1504.49], face: [-.111, -.994], body: '#2f6fb3', stripe: '#2f6fb3'},
];

export function makeStalls(ctx, list = LIST) {   // list：my_cart.js 用同一套车身摆玩家自己的小摊（own: true，不进点单表）
  const {THREE, scene} = ctx, V3 = THREE.Vector3;
  ctx.stalls = ctx.stalls || [];
  const col = c => new THREE.Color(c);
  for (const S of list) {
    const [x, z] = S.at, [fx, fz] = S.face, yaw = Math.atan2(fx, fz), y = ctx.ground(x, z);
    const parts = [];
    const box = (w, h, d, c, px, py, pz) => {const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(px, py, pz); paint(g, c); parts.push(g);};
    const cyl = (r, h, c, px, py, pz, seg = 12, rx = 0) => {const g = new THREE.CylinderGeometry(r, r, h, seg).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(px, py, pz); paint(g, c); parts.push(g);};
    function paint(g, c) {const k = col(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3));}
    // 车身：红色柜子 + 白色腰线 + 不锈钢台面；两个轮子；四根撑雨篷的杆
    const BODY = S.body || '#c8382c', STRIPE = S.stripe || '#d33a2c';
    box(2.0, .82, .78, BODY, 0, .55, 0); box(2.02, .08, .8, '#f4efe4', 0, .62, 0); box(2.16, .05, .92, '#d8dde2', 0, .985, 0);
    for (const s of [-1, 1]) {const w = new THREE.CylinderGeometry(.2, .2, .1, 14).toNonIndexed(); w.rotateZ(Math.PI / 2); w.translate(s * 1.06, .2, -.2); paint(w, '#2b2d31'); parts.push(w);}   // 两侧两个轮子
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.025, 1.45, '#c9ced3', sx * 1.0, 1.7, sz * .42, 8);
    // 雨篷：红白相间的条纹，稍微往前斜
    for (let i = 0; i < 8; i++) {const g = new THREE.BoxGeometry(2.5 / 8, .05, 1.35).toNonIndexed(); g.rotateX(-.16); g.translate(-1.25 + 2.5 / 16 + i * 2.5 / 8, 2.45, .12); paint(g, i % 2 ? '#f4efe4' : STRIPE); parts.push(g);}
    // 台面上：一口汤锅、一摞碗、调料瓶
    cyl(.24, .3, '#b9c0c6', -.6, 1.16, -.05, 18); cyl(.25, .03, '#8d959d', -.6, 1.32, -.05, 18);
    for (let k = 0; k < 4; k++) cyl(.09 - k * .002, .035, '#f2f0ea', .1, 1.03 + k * .035, -.18, 14);
    for (const [px, c] of [[.5, '#7a3a1c'], [.6, '#2f6f3a'], [.7, '#d8b24a']]) cyl(.035, .14, c, px, 1.08, -.25, 8);
    const g = mergeGeometries(parts); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55}); m.userData.toy = true;
    const cart = new THREE.Mesh(g, m); cart.castShadow = cart.receiveShadow = true;
    const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = yaw; root.add(cart); scene.add(root);
    // 招牌（两面）：红底白字店名 + 一行小字
    const [c, q] = ctx.cv(512, 160);
    q.fillStyle = S.body || '#c8382c'; q.fillRect(0, 0, 512, 160); q.fillStyle = '#f6d27a'; q.fillRect(0, 0, 512, 10); q.fillRect(0, 150, 512, 10);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fffaf0'; q.font = 'bold 70px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText(S.sign, 256, 66);
    q.font = '28px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillStyle = '#ffe6c4'; q.fillText(S.sub, 256, 126);
    const sm = new THREE.MeshStandardMaterial({map: ctx.ctex(c, false), emissive: '#ffffff', emissiveMap: ctx.ctex(c, false), emissiveIntensity: .35}); sm.userData.toy = true;
    const sg = mergeGeometries([new THREE.PlaneGeometry(1.9, .6).translate(0, 0, .01), new THREE.PlaneGeometry(1.9, .6).rotateY(Math.PI).translate(0, 0, -.01)]);   // 两面都是正字
    const sign = new THREE.Mesh(sg, sm); sign.position.set(0, 2.05, .5); root.add(sign); if (S.own) Object.assign(S, {root, signMesh: sign, x, y, z, yaw});
    // 柜台上摆一碗真的沙茶面（food3d.js 的模型，读到了才放）
    const bowl = () => {if (S.kind !== 0) return true; if (!ctx.food3d || !ctx.food3d.geoOf) return false; ctx.food3d.geoOf('scm').then(fg => {if (!fg) return; const fm = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6}); fm.userData.toy = true; const b = new THREE.Mesh(fg, fm); b.position.set(.25, 1.01, .22); root.add(b);}); return true;};
    if (!bowl()) {let n = 0; const t = setInterval(() => {if (bowl() || ++n > 30) clearInterval(t);}, 1000);}
    // 挡人：车身占地 2.5 × 1.0 米
    const c4 = [[-1.25, -.5], [1.25, -.5], [1.25, .5], [-1.25, .5]].map(([a, b]) => {const v = new V3(a, 0, b).applyAxisAngle(new V3(0, 1, 0), yaw); return [x + v.x, z + v.z];});
    const coll = {p: c4, bb: [Math.min(...c4.map(p => p[0])), Math.min(...c4.map(p => p[1])), Math.max(...c4.map(p => p[0])), Math.max(...c4.map(p => p[1]))]};
    if (ctx.addColl) ctx.addColl(coll); else ctx.colliders.push(coll);
    // 点单的位置：摊前 1.4 米，半径 2.4 米内按 F
    if (!S.own) ctx.stalls.push({key: S.key, name: S.name, where: S.where, kind: S.kind, x: x + fx * 1.4, z: z + fz * 1.4, r: 2.4, root});
  }
  return ctx.stalls;
}
