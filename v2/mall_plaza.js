// 商场门前广场小品（地编 12-23）：第三轮万达北门（花坛、座椅、景观灯、旗杆、小水景）；第四轮宝龙一城南门水幕广场（水池、喷泉、一道水幕、座椅、灯）
// 两处都留消防车道和门口直路。下面先是万达（Blender 坐标），再是宝龙（门口坐标系：u 沿楼面、v 往外）。
// 坐标用万达外壳脚本的 Blender 坐标（bx 右、by 进深，北面朝 -by），和 tools/v2/mall_parking.py 的 LB() 一样换成游戏坐标；高度按地面放。
// 留空：贴着楼的 7 米消防车道（by -133 ～ -124）；门口直路（bx -12 ～ +0.6，对着北门 bx = -5.7）。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const F = -2.77, C = Math.cos(F), S = Math.sin(F);
const pl = (x, z) => (a, d) => [x + a * C + d * S, z - a * S + d * C];
const O0 = pl(8363.9, -7118.9)(-1.0, -2.8), LB = (bx, by) => pl(O0[0], O0[1])(bx, -by);
const DOOR = -5.7;
// 宝龙一城南门：门口坐标（v2/data/mall_park.json 的 door）、楼心（tripo_landmarks.json），f 朝外，t 沿楼面
const PD = [7960.1, -4989.3], PC = [7953, -5034], PF = (() => {const x = PD[0] - PC[0], z = PD[1] - PC[1], n = Math.hypot(x, z); return [x / n, z / n];})(), PT = [-PF[1], PF[0]];
const PLM = (u, v) => [PD[0] + PT[0] * u + PF[0] * v, PD[1] + PT[1] * u + PF[1] * v];
export function makeMallPlaza(ctx) {
  const T = ctx.THREE, ground = ctx.ground, G = {}, glow = [];
  const add = (m, geo) => (G[m] = G[m] || []).push(geo);
  let MAP = LB, ANG = F;                                                  // 当前这块广场的坐标换算和朝向
  // 以 Blender 坐标 (bx, by) 为中心放一个盒子：w 沿 bx、d 沿 by、高 h，底在地面 + z0
  const box = (m, bx, by, w, d, h, z0 = 0, coll = false) => {
    const [x, z] = MAP(bx, by), y = ground(x, z) + z0, g = new T.BoxGeometry(w, h, d);
    g.rotateY(ANG); g.translate(x, y + h / 2, z); add(m, g);
    if (coll) {const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => MAP(bx + a, by + b));
      const o = {p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))], y0: y - 1, y1: y + h};
      if (ctx.addColl) ctx.addColl(o); else ctx.colliders?.push(o);}
  };
  const cyl = (m, bx, by, r, h, z0 = 0, n = 12, r2 = r) => {const [x, z] = MAP(bx, by), g = new T.CylinderGeometry(r2, r, h, n); g.translate(x, ground(x, z) + z0 + h / 2, z); add(m, g);};
  const ball = (m, bx, by, r, z0) => {const [x, z] = MAP(bx, by), g = new T.IcosahedronGeometry(r, 1); g.translate(x, ground(x, z) + z0, z); add(m, g);};
  // 花坛：花岗岩围边 + 草面 + 几簇花 + 灌木球
  const bed = (cx, cy, w, d) => {
    box('granite', cx, cy, w, d, .55, 0, true); box('lawn', cx, cy, w - .6, d - .6, .05, .55);
    for (let i = 0; i < 7; i++) {const u = (i / 6 - .5) * (w - 2), v = ((i * 37) % 5 / 4 - .5) * (d - 2); ball(i % 3 ? 'shrub' : (i % 2 ? 'flowerR' : 'flowerY'), cx + u, cy + v, i % 3 ? .75 : .5, .9);}
  };
  const BEDS = [[-23, -145, 12, 5], [9.5, -145, 11, 5], [-23, -153, 9, 4], [9.5, -153, 9, 4]];   // 东边 bx ≥ 16 是一栋 136 米的塔楼（城市数据），花坛不碰它
  for (const [cx, cy, w, d] of BEDS) bed(cx, cy, w, d);
  for (const [cx, cy, w, d] of BEDS.slice(0, 2)) for (const k of [-1, 0, 1]) {const bx = cx + k * 3.6, by = cy + d / 2 + .9;   // 座椅：前排花坛靠楼一侧，靠背贴着花坛，人朝楼门坐
    box('wood', bx, by, 2.0, .5, .08, .45); box('wood', bx, by - .24, 2.0, .06, .45, .5); for (const s of [-.8, .8]) box('metal', bx + s, by, .08, .45, .45, 0);}
  // 景观灯：直路两侧每 9 米一对（灯头夜里亮）
  for (const by of [-137, -146, -155]) for (const s of [-1, 1]) {const bx = DOOR + s * 8.2;
    cyl('metal', bx, by, .12, 4.2, 0, 8, .08); cyl('granite', bx, by, .3, .4, 0, 8); box('lamp', bx, by, .55, .55, .45, 4.2); box('metal', bx, by, .7, .7, .08, 4.65);}
  // 旗杆：西侧（bx -40）三根，石台座
  box('granite', -39, -141, 3, 9, .45, 0, true);
  ['flagR', 'flagB', 'flagW'].forEach((fm, i) => {const by = -137.5 - i * 3.5; cyl('metal', -39, by, .07, 12, .45, 8, .05); ball('metal', -39, by, .14, 12.5);
    box(fm, -39.0 + .95, by, 1.8, .03, 1.2, 10.9);});
  // 小水景：西南角（bx -36）一个圆形浅水池 + 一圈喷泉柱（东侧被塔楼占了）
  cyl('granite', -36, -154, 4.6, .5, 0, 28); cyl('water', -36, -154, 4.2, .06, .46, 28); cyl('granite', -36, -154, .7, .9, 0, 12);
  for (let i = 0; i < 8; i++) {const a = i / 8 * Math.PI * 2; cyl('jet', -36 + Math.cos(a) * 2.4, -154 + Math.sin(a) * 2.4, .06, 1.1, .5, 6, .02);}
  cyl('jet', -36, -154, .08, 1.8, .9, 6, .03);
  const roundColl = (cx, cy, r) => {const p = []; for (let i = 0; i < 12; i++) {const a = i / 12 * Math.PI * 2; p.push(MAP(cx + Math.cos(a) * r, cy + Math.sin(a) * r));}
    const [x, z] = MAP(cx, cy), y = ground(x, z); const o = {p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))], y0: y - 1, y1: y + .5};
    if (ctx.addColl) ctx.addColl(o); else ctx.colliders?.push(o);};
  roundColl(-36, -154, 4.6);
  // ---- 宝龙一城南门水幕广场（12-23 第四轮）：门口直路 u -5～5、贴楼 8 米消防车道（v 0～8）留空 ----
  MAP = PLM; ANG = Math.atan2(-PT[1], PT[0]);
  // 水幕池：东侧 u 10～32、v 15～25；池子后沿（靠楼一侧）立一道 18 米宽、4 米高的水幕（mall_plaza 的 curtain，会流动），前沿一排 9 个喷泉
  box('granite', 21, 20, 22, 10, .5, 0, true); box('water', 21, 20, 21.2, 9.2, .06, .44);
  for (const s of [-1, 1]) box('metal', 21 + s * 9.3, 16.2, .5, .5, 4.8, .4);          // 水幕两边立柱
  box('metal', 21, 16.2, 19.1, .7, .35, 4.9);                                            // 顶上出水槽
  for (let i = 0; i < 9; i++) cyl('jet', 12.5 + i * 2.1, 23.2, .07, 1.4 + (i % 3) * .4, .5, 6, .02);
  const CUR = {u: 21, v: 16.2, w: 18.2, h: 4.4, z0: .5};
  // 圆形喷泉池：西侧
  cyl('granite', -21, 21, 4.4, .5, 0, 28); cyl('water', -21, 21, 4.0, .06, .44, 28); cyl('granite', -21, 21, .7, .9, 0, 12);
  for (let i = 0; i < 8; i++) {const a = i / 8 * Math.PI * 2; cyl('jet', -21 + Math.cos(a) * 2.3, 21 + Math.sin(a) * 2.3, .06, 1.1, .5, 6, .02);}
  cyl('jet', -21, 21, .08, 1.8, .9, 6, .03); roundColl(-21, 21, 4.4);
  // 座椅：两个池子朝街一侧各一排，人朝水坐（靠背在外侧）
  for (const [u0, n] of [[14, 4], [-25, 3]]) for (let k = 0; k < n; k++) {const u = u0 + k * 4.2, v = 29;
    box('wood', u, v, 2.0, .5, .08, .45); box('wood', u, v + .24, 2.0, .06, .45, .5); for (const s of [-.8, .8]) box('metal', u + s, v, .08, .45, .45, 0);}
  bed(-36, 20, 7, 5); bed(38, 34, 7, 5);
  // 景观灯：直路两侧 v 12、22、32、42 各一对；池边再四盏矮灯
  for (const v of [12, 22, 32, 42]) for (const s of [-1, 1]) {const u = s * 7;
    cyl('metal', u, v, .12, 4.2, 0, 8, .08); cyl('granite', u, v, .3, .4, 0, 8); box('lamp', u, v, .55, .55, .45, 4.2); box('metal', u, v, .7, .7, .08, 4.65);}
  for (const [u, v] of [[9, 27], [33, 27], [-27, 27], [-15, 27]]) {cyl('metal', u, v, .1, 3.4, 0, 8, .07); box('lamp', u, v, .45, .45, .4, 3.4);}
  const curMap = MAP, curAng = ANG;
  MAP = LB; ANG = F;
  const MAT = {
    granite: {color: '#b8b3aa', roughness: .85}, lawn: {color: '#5f9a3e', roughness: .95}, shrub: {color: '#3f7a35', roughness: .9},
    flowerR: {color: '#d9465a', roughness: .8}, flowerY: {color: '#f2c84b', roughness: .8}, wood: {color: '#a06a3c', roughness: .8},
    metal: {color: '#5c6166', roughness: .5, metalness: .4}, lamp: {color: '#fff4dc', emissive: '#ffd9a0', emissiveIntensity: 0},
    flagR: {color: '#c8262d', side: T.DoubleSide}, flagB: {color: '#2a5aa8', side: T.DoubleSide}, flagW: {color: '#f2f2f2', side: T.DoubleSide},
    water: {color: '#4f97b5', roughness: .15, metalness: .1}, jet: {color: '#dff3ff', transparent: true, opacity: .7, emissive: '#9fd8ff', emissiveIntensity: 0},
  };
  const grp = new T.Group(); grp.name = 'mall_plaza';
  for (const [m, gs] of Object.entries(G)) {
    const mat = new T.MeshStandardMaterial(MAT[m]); mat.userData.toy = true;
    const mesh = new T.Mesh(mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g)), mat); mesh.castShadow = !/water|jet|lawn/.test(m); mesh.receiveShadow = true; grp.add(mesh);
    if (m === 'lamp') glow.push([mat, 1.6]); if (m === 'jet') glow.push([mat, .5]); gs.forEach(g => g.dispose());
  }
  // 水幕：一片半透明竖条纹，贴图往下流；夜里自己发蓝白光
  {const [c, g] = ctx.cv(64, 256); g.fillStyle = 'rgba(200,235,255,.35)'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i++) {const x = Math.random() * 64, y = Math.random() * 256; g.fillStyle = `rgba(255,255,255,${.25 + Math.random() * .5})`; g.fillRect(x, y, 1 + Math.random() * 1.5, 18 + Math.random() * 40);}
    const tx = ctx.ctex(c, true); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(CUR.w / 1.5, 1);
    const cm = new T.MeshStandardMaterial({map: tx, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, roughness: .2, emissive: '#bfe6ff', emissiveMap: tx, emissiveIntensity: 0}); cm.userData.toy = true;
    const [x, z] = curMap(CUR.u, CUR.v), m = new T.Mesh(new T.PlaneGeometry(CUR.w, CUR.h), cm);
    m.position.set(x, ground(x, z) + CUR.z0 + CUR.h / 2, z); m.rotation.y = curAng; m.name = 'mall_curtain'; grp.add(m); glow.push([cm, .9]);
    (ctx.onFrame = ctx.onFrame || []).push(dt => {tx.offset.y += (dt || .016) * .9;});}
  ctx.scene.add(grp);
  ctx.onTod = ctx.onTod || []; ctx.onTod.push(t => {const n = t.night || 0; for (const [m, k] of glow) m.emissiveIntensity = k * n;});
  return {grp};
}
