// ---------- 打工用的店（地编 2026-12-03，总策划《总策划-打工玩法设计》）----------
// 第一家：月华沙茶面店（镇邦路 78 号，民立小学斜对面；外包资料 docs/外包/沙茶面老店/资料.md 第 2 节 + 照片 01~06）
//   实景：单开间旧二层老屋（一层是店，二层旧木窗、深色水刷石墙），门楣白底红字毛笔招牌「傅陈｜月华沙茶面店」「本店独家没有分店」（实景招牌上还有电话和登记编号，游戏里不放真实店铺的联系方式，总策划 12-03），
//   二层顶上红黄条纹布篷；一层整面敞开、白瓷砖墙，门口玻璃配料柜（柜面竖排红字「沙茶面 清汤面 烧肉粽」，柜上一摞白纸碗），柜后不锈钢灶台、一锅橙红沙茶汤、一排配料盆；
//   店里只放得下两三张小桌，大部分座位在门口街边：木纹折叠长桌 + 蓝、红塑料矮凳；门牌蓝底白字「78」钉在门右侧墙上。
//   游戏里：店址在镇邦路西侧（升平路口往南约 40 米，游戏里那块正好是空地），店门口那块空地铺水泥摆 6 张折叠桌（服务员玩法的堂食区）。
// 接口：ctx.workShops.yuehua = {stations: {cook, waiter}, tables: [{id, x, z, y, yaw, inside, seats: [{x, z, y, yaw}]}], pass（出菜口台面）, cashier（收银）, counter（配料柜前客人点单处）, door（进门点）, cookCam: {pos, look}}
//   ctx.work 在了就 setStation('cook' | 'waiter', {x, z, y, yaw})。坐标都是世界坐标，yaw = atan2(朝向 x, 朝向 z)
import {crafted} from './finish_carve.js?v=1012';
import {parcels,streetTea,streetNoodles} from './finish_street.js?v=1012';
import {makeShopDetails,shopBoxGeometry,oldShops} from './shop_details.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeWorkShops(ctx) {
  const {THREE, scene, ground} = ctx;
  const out = ctx.workShops = ctx.workShops || {};
  out.yuehua = yuehua(ctx, THREE, scene, ground);
  out.milktea = milktea(ctx, THREE, scene, ground);
  out.courier = courier(ctx, THREE, scene, ground);
  // 邮轮中心候船厅补满（cruise_hall.js，等 cruise.js 的航站楼起来）
  import('./cruise_hall.js?v=1012').then(m => m.makeCruiseHall(ctx)).catch(e => console.error('候船厅补满', e));
  // 曾厝垵夜市（nightmarket.js，第二批打工「夜市摊主」）
  import('./nightmarket.js?v=1012').then(m => m.makeNightMarket(ctx)).catch(e => console.error('曾厝垵夜市', e));
  // 沙坡尾民宿小屋没有室内（homes.js：门口按 F 进屋睡觉），做饭、冰箱的点位先放在门口，virtual 表示没有实物灶台（玩法设计用门口菜单）
  {const BNB = {x: -692.7, z: 261.3, nx: -.878, nz: -.479}, x = BNB.x + BNB.nx * 1.6, z = BNB.z + BNB.nz * 1.6, p = {x, z, y: ctx.ground(x, z), yaw: Math.atan2(-BNB.nx, -BNB.nz), virtual: true};
    (ctx.homeKitchens = ctx.homeKitchens || {}).bnb = {n: '沙坡尾民宿小屋', stove: p, fridge: p, virtual: true};}
  // 八市（bashi.js，买菜：grocery.js 读 ctx.market.stalls）
  import('./bashi.js?v=1012').then(m => m.makeBashi(ctx)).catch(e => console.error('八市', e));
  // 海上世界（seaworld.js，第三期：海边街区 + 摩天轮底座；点位 ctx.places.seaworld）
  import('./seaworld.js?v=1012').then(m => m.makeSeaWorld(ctx)).then(() => import('./ferris.js?v=1012')).then(m => m.makeFerris(ctx)).catch(e => console.error('海上世界', e));   // 生图建模 12-05：底座摆好以后接着装摩天轮转盘 + 吊舱（ferris.js）
  // 高崎机场（airport.js，厦门岛北部双航站楼；点位 ctx.places.airport）
  import('./airport.js?v=1012').then(m => m.makeAirport(ctx)).then(() => import('./airliner.js?v=1012')).then(m => m.makeAirliner(ctx)).catch(e => console.error('高崎机场', e));   // 生图建模 12-05：场地摆好以后接着放客机（airliner.js：停机位 / 滑行 / 起降）
  // 地图北边界外远处的对岸和山、两处断头收尾（farshore.js）
  import('./farshore.js?v=1012').then(m => m.makeFarShore(ctx)).catch(e => console.error('远处对岸', e));
  // 夜空表演观赏点（showspots.js：海上世界看烟花、鹭江边看无人机秀；ctx.places.showSpots）
  import('./showspots.js?v=1012').then(m => m.makeShowSpots(ctx)).catch(e => console.error('观赏点', e));
  // 家里摆家具的格子（homegrid.js：ctx.homeGrid[帝景苑 / 康莱德 / 民宿]）
  import('./homegrid.js?v=1012').then(m => m.makeHomeGrid(ctx)).catch(e => console.error('摆家具格子', e));
  // 员工位交给打工框架（jobs.js 晚一点才起来，等它）
  (async () => {for (let n = 0; n < 240 && !(ctx.work && ctx.work.setStation); n++) await new Promise(r => setTimeout(r, 500));
    if (!ctx.work || !ctx.work.setStation) return;
    const Y = out.yuehua; for (const id of ['cook', 'waiter']) try {ctx.work.setStation(id, Y.stations[id]);} catch (e) {}
    try {ctx.work.setStation('milktea', out.milktea.stations.milktea);} catch (e) {}
    try {ctx.work.setStation('courier', out.courier.stations.courier);} catch (e) {}})();
  return out;
}

function yuehua(ctx, THREE, scene, ground) {
  // 局部坐标：原点 = 镇邦路路中心（升平路口往南约 40 米），u 顺路往南（往中山路），v 往西离开路面；路宽 9 米、人行道 3.2 米 → 人行道外沿 v = 7.7
  const O = [-1917.88, -1554.99], D = [.474, .8805], N = [-.8805, .474];
  const W = (u, v) => [O[0] + D[0] * u + N[0] * v, O[1] + D[1] * u + N[1] * v];
  const yawOf = (fu, fv) => {const x = D[0] * fu + N[0] * fv, z = D[1] * fu + N[1] * fv; return Math.atan2(x, z);};
  const TH = Math.atan2(-D[1], D[0]);                 // 组的旋转：局部 x → D，局部 z → N
  // 地面：店里和门口空地取最高处 + 3 厘米铺平（地形有点坡，平地铺装盖住）
  let y0 = -1e9; for (let u = -8; u <= 6.5; u += 1.5) for (let v = 7.9; v <= 18; v += 1.5) {const [x, z] = W(u, v); y0 = Math.max(y0, ground(x, z));}
  y0 += .03;
  const G = new THREE.Group(); G.position.set(O[0], y0, O[1]); G.rotation.y = TH; G.name = 'yuehua';
  const parts = [], col = c => new THREE.Color(c);
  const paint = (g, c) => {const k = col(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} if (g.attributes.uv) g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  // box：u0~u1、y0~y1、v0~v1（局部）
  const box = (u0, u1, a0, a1, v0, v1, c, arr = parts) => {const g = shopBoxGeometry(THREE,u1 - u0,a1 - a0,v1 - v0,'noodle'); g.translate((u0 + u1) / 2, (a0 + a1) / 2, (v0 + v1) / 2); arr.push(paint(g, c)); return g;};
  const cyl = (r0, r1, h, c, u, a, v, seg = 16, arr = parts) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); g.translate(u, a + h / 2, v); arr.push(paint(g, c)); return g;};
  const cv = (w, h) => {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];};
  const tex = (c, rep) => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;};
  const KAI = '"KaiTi","STKaiti","SimHei",serif', HEI = '"Microsoft YaHei","SimHei",sans-serif';
  const quad = (mat, w, h, u, a, v, ry = 0) => {const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(u, a, v); m.rotation.y = ry; G.add(m); return m;};
  const FRONT = Math.PI;   // 朝街（局部 -z）的面：PlaneGeometry 默认朝 +z，转 180°

  // ===== 店面外壳（u 2.3~6.4 宽 4.1 米，v 7.9~17.9 进深 10 米，一层 3.4 米、二层到 6.8 米）=====
  const U0 = 2.3, U1 = 6.4, V0 = 7.9, V1 = 17.9, F1 = 3.4, TOP = 6.8;
  const STUCCO = '#7d7268', TILE_W = '#e9ebe6';
  box(U0, U0 + .25, 0, TOP, V0, V1, STUCCO); box(U1 - .25, U1, 0, TOP, V0, V1, STUCCO);           // 两侧山墙（南边贴着隔壁楼）
  box(U0, U1, 0, TOP, V1 - .25, V1, STUCCO);                                                      // 后墙
  box(U0, U1, F1, F1 + .2, V0, V1, '#d9d6cf');                                                    // 一二层之间楼板（下面是白色吊顶）
  box(U0 - .05, U1 + .05, TOP, TOP + .12, V0 - .05, V1, '#4b4540');                               // 屋顶女儿墙压顶
  // 二层正面：旧木窗（照片 02：窗在正中，木框、玻璃发暗）
  const WU0 = 3.75, WU1 = 4.95, WA0 = 4.45, WA1 = 5.85;
  box(U0, WU0, F1, TOP, V0, V0 + .25, STUCCO); box(WU1, U1, F1, TOP, V0, V0 + .25, STUCCO);
  box(WU0, WU1, F1, WA0, V0, V0 + .25, STUCCO); box(WU0, WU1, WA1, TOP, V0, V0 + .25, STUCCO);
  box(WU0 - .08, WU1 + .08, WA0 - .08, WA0, V0 - .06, V0 + .05, '#8a5a32'); box(WU0 - .08, WU1 + .08, WA1, WA1 + .08, V0 - .06, V0 + .05, '#8a5a32');
  box(WU0 - .08, WU0, WA0, WA1, V0 - .06, V0 + .05, '#8a5a32'); box(WU1, WU1 + .08, WA0, WA1, V0 - .06, V0 + .05, '#8a5a32'); box(4.31, 4.39, WA0, WA1, V0 - .04, V0 + .05, '#8a5a32');
  box(WU0, WU1, WA0, WA1, V0 + .1, V0 + .14, '#2e3236');                                          // 窗玻璃（暗）
  // 一层正面两根窄墙垛（白瓷砖）
  box(U0, U0 + .38, 0, F1, V0, V0 + .3, TILE_W); box(U1 - .38, U1, 0, F1, V0, V0 + .3, TILE_W);
  // 店里：地面浅灰地砖、墙面白瓷砖到 2.2 米（以上刷白）、吊顶白
  box(U0 + .25, U1 - .25, -.05, .02, V0, V1 - .25, '#c9c7c0');
  box(U0 + .25, U0 + .27, .02, 2.2, V0 + .3, V1 - .25, '#eef0ec'); box(U1 - .27, U1 - .25, .02, 2.2, V0 + .3, V1 - .25, '#eef0ec'); box(U0 + .25, U1 - .25, .02, 2.2, V1 - .27, V1 - .25, '#eef0ec');
  box(U0 + .25, U0 + .27, 2.2, F1, V0 + .3, V1 - .25, '#f4f2ec'); box(U1 - .27, U1 - .25, 2.2, F1, V0 + .3, V1 - .25, '#f4f2ec'); box(U0 + .25, U1 - .25, 2.2, F1, V1 - .27, V1 - .25, '#f4f2ec');
  // 瓷砖缝：一张小方砖贴图贴在三面墙上（15 厘米见方）
  {const [c, g] = cv(64, 64); g.fillStyle = '#f2f3ef'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c9ccc6'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64);
    const t = tex(c, true), mk = (w, h) => {const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(w / .15, h / .15); const m = new THREE.MeshStandardMaterial({map: tt, roughness: .35}); m.userData.noToy = true; return m;};
    const dl = V1 - .27 - (V0 + .3), wl = U1 - U0 - .54;
    const a = quad(mk(dl, 2.18), dl, 2.18, U0 + .28, 1.11, (V0 + .3 + V1 - .27) / 2, Math.PI / 2);
    const b = quad(mk(dl, 2.18), dl, 2.18, U1 - .28, 1.11, (V0 + .3 + V1 - .27) / 2, -Math.PI / 2);
    const cc = quad(mk(wl, 2.18), wl, 2.18, (U0 + U1) / 2, 1.11, V1 - .28, FRONT);
    // 墙垛正面也是白瓷砖
    quad(mk(.38, F1), .38, F1, U0 + .19, F1 / 2, V0 - .005, FRONT); quad(mk(.38, F1), .38, F1, U1 - .19, F1 / 2, V0 - .005, FRONT);}

  // ===== 招牌（门楣，白底红字毛笔字；不发光，下面一根日光灯管）=====
  {const [c, g] = cv(1024, 200); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 1024, 200);
    g.fillStyle = '#c8261f'; g.textBaseline = 'middle';
    g.font = `bold 118px ${KAI}`; g.textAlign = 'center'; g.fillText('月华沙茶面店', 560, 92);
    g.font = `bold 38px ${KAI}`; g.fillText('傅', 92, 70); g.fillText('陈', 92, 118);
    g.fillStyle = '#ffffff'; g.fillRect(300, 152, 240, 38); g.fillStyle = '#c8261f'; g.font = `bold 26px ${KAI}`; g.fillText('本店独家没有分店', 308, 172);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .6}); m.userData.noToy = true;
    box(U0 - .05, U1 + .05, 2.55, 3.35, V0 - .2, V0 - .02, '#e8e4da');
    quad(m, U1 - U0 + .1, .8, (U0 + U1) / 2, 2.95, V0 - .205, FRONT);}
  const tubeM = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: .9}); tubeM.userData.noToy = true;
  {const t = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.6, 8), tubeM); t.rotation.z = Math.PI / 2; t.position.set((U0 + U1) / 2, 2.46, V0 + .1); G.add(t);
    const t2 = t.clone(); t2.position.set((U0 + U1) / 2, 3.32, V0 + 2.2); G.add(t2); const t3 = t.clone(); t3.position.set((U0 + U1) / 2, 3.32, V0 + 6); G.add(t3);}
  // 门牌：蓝底白字「镇邦路 78」（从街上看门右侧的墙垛，照片 01）
  {const [c, g] = cv(128, 96); g.fillStyle = '#1f4fa0'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(5, 5, 118, 86);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold 20px ${HEI}`; g.fillText('镇邦路', 64, 30); g.font = `bold 46px ${HEI}`; g.fillText('78', 64, 76);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .5}); m.userData.noToy = true; quad(m, .3, .23, U0 + .19, 2.15, V0 - .012, FRONT);}   // 从街上看在门的右手边（照片 01）
  // 从街上看门左侧墙垛：蓝牌「中国好味道 · 厦门老字号」和小红牌「收银处」
  {const [c, g] = cv(160, 128); g.fillStyle = '#e8eef6'; g.fillRect(0, 0, 160, 128); g.fillStyle = '#2b5aa6'; g.fillRect(0, 0, 160, 26); g.fillStyle = '#fff'; g.font = `bold 18px ${HEI}`; g.textAlign = 'center'; g.fillText('中国好味道', 80, 19);
    g.fillStyle = '#2b5aa6'; g.font = `bold 22px ${KAI}`; g.fillText('厦门老字号', 80, 62); g.font = `16px ${HEI}`; g.fillText('月华沙茶面店', 80, 96);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .5}); m.userData.noToy = true; quad(m, .34, .27, U1 - .19, 1.75, V0 - .012, FRONT);
    const [c2, g2] = cv(96, 40); g2.fillStyle = '#c8261f'; g2.fillRect(0, 0, 96, 40); g2.fillStyle = '#ffe9a8'; g2.font = `bold 24px ${KAI}`; g2.textAlign = 'center'; g2.fillText('收银处', 48, 29);
    const m2 = new THREE.MeshStandardMaterial({map: tex(c2), roughness: .5}); m2.userData.noToy = true; quad(m2, .3, .125, U1 - .19, 1.25, V0 - .012, FRONT);}
  // ===== 布篷：二层顶上，红黄条纹，往街上挑出 1.3 米，篷面印着褪色的店名电话（照片 02）=====
  {const [c, g] = cv(512, 256); const sw = 512 / 18; for (let i = 0; i < 18; i++) {g.fillStyle = i % 2 ? '#f2c443' : '#d9473a'; g.fillRect(i * sw, 0, sw + 1, 256);}
    g.globalAlpha = .55; g.fillStyle = '#3b4fa0'; g.font = `bold 46px ${KAI}`; g.textAlign = 'center'; g.fillText('月华沙茶面店', 256, 150); g.globalAlpha = 1;
    const t = tex(c), m = new THREE.MeshStandardMaterial({map: t, roughness: .8, side: THREE.DoubleSide}); m.userData.noToy = true;
    {const a = U0 - .25, b = U1 + .25, g = new THREE.BufferGeometry();   // 斜板：墙根（v = V0，高 TOP - .05）→ 篷沿（v = V0 - 1.3，高 TOP - .62）
      g.setAttribute('position', new THREE.Float32BufferAttribute([a, TOP - .05, V0, b, TOP - .05, V0, b, TOP - .62, V0 - 1.3, a, TOP - .05, V0, b, TOP - .62, V0 - 1.3, a, TOP - .62, V0 - 1.3], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0], 2)); g.computeVertexNormals();
      const aw = new THREE.Mesh(g, m); aw.castShadow = true; G.add(aw);}
    // 篷前垂边（波浪边，同色条纹）
    const [c2, g2] = cv(512, 64); for (let i = 0; i < 18; i++) {g2.fillStyle = i % 2 ? '#f2c443' : '#d9473a'; g2.fillRect(i * sw, 0, sw + 1, 40);}
    g2.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 24; i++) {g2.beginPath(); g2.arc(i * 512 / 24 + 10.6, 54, 14, 0, 7); g2.fill();}
    const m2 = new THREE.MeshStandardMaterial({map: tex(c2), roughness: .8, side: THREE.DoubleSide, transparent: true, alphaTest: .4}); m2.userData.noToy = true;
    quad(m2, U1 - U0 + .5, .28, (U0 + U1) / 2, TOP - .72, V0 - 1.28, FRONT);
    box(U0 - .25, U0 - .2, TOP - .75, TOP, V0 - 1.3, V0, '#8d9296'); box(U1 + .2, U1 + .25, TOP - .75, TOP, V0 - 1.3, V0, '#8d9296');}   // 两根篷架

  // ===== 门口玻璃配料柜（照片 02 / 01：不锈钢框、三层玻璃，柜面竖排红字「沙茶面 清汤面 烧肉粽」，柜上码着纸碗）=====
  const CU0 = 2.75, CU1 = 4.85, CV0 = 8.15, CV1 = 8.85, CH = 1.05;
  box(CU0, CU1, 0, .28, CV0, CV1, '#b8bec4'); box(CU0, CU1, CH, CH + .04, CV0 - .04, CV1 + .04, '#d4d9dd');
  for (const u of [CU0, CU1 - .04]) box(u, u + .04, .28, CH, CV0, CV1, '#c9ced3');
  for (const a of [.55, .8]) box(CU0 + .04, CU1 - .04, a, a + .02, CV0 + .05, CV1 - .05, '#dfe5e8');                // 玻璃隔板
  // 柜里的配料：一盆盆（卤大肠、猪肝、鱿鱼、鱼丸、豆腐、鸭血……）
  const ING = ['#7a4a33', '#5b2f2a', '#efe3cf', '#e9d9b8', '#d9b77e', '#4a2226', '#c98a5a', '#f1ece0', '#9a5a3a', '#b86f5a'];
  ING.forEach((c, i) => {const u = CU0 + .2 + (i % 5) * .38, a = i < 5 ? .3 : .57, v = CV0 + .35; cyl(.15, .12, .07, '#c8ccd0', u, a, v, 14); cyl(.13, .13, .03, c, u, a + .055, v, 12);});
  {const gm = new THREE.MeshStandardMaterial({color: '#dff2f6', transparent: true, opacity: .22, roughness: .05, metalness: .1, depthWrite: false}); gm.userData.noToy = true;
    quad(gm, CU1 - CU0 - .08, CH - .28, (CU0 + CU1) / 2, (.28 + CH) / 2, CV0 - .002, FRONT);
    const [c, g] = cv(256, 128); g.clearRect(0, 0, 256, 128); g.fillStyle = '#d0261f'; g.font = `bold 34px ${KAI}`; g.textAlign = 'center';
    [['沙', '茶', '面'], ['清', '汤', '面'], ['烧', '肉', '粽']].forEach((w, i) => w.forEach((ch, k) => g.fillText(ch, 48 + i * 80, 38 + k * 38)));
    const m = new THREE.MeshStandardMaterial({map: tex(c), transparent: true, alphaTest: .3, roughness: .4}); m.userData.noToy = true; quad(m, 1.5, .75, (CU0 + CU1) / 2, .64, CV0 - .006, FRONT);}
  // 柜面上：一摞白纸碗（橙红印字的一圈）、一筒筷子、一篮烧肉粽
  for (const [u, n] of [[CU0 + .25, 14], [CU0 + .55, 10]]) {cyl(.08, .065, n * .025, '#f6f4ee', u, CH + .04, CV0 + .3, 14); cyl(.081, .081, .02, '#e2683a', u, CH + .04 + n * .025 - .04, CV0 + .3, 14);}
  cyl(.06, .06, .16, '#e9e3d4', CU0 + .9, CH + .04, CV0 + .25, 10); for (let i = 0; i < 7; i++) box(CU0 + .86 + (i % 4) * .025, CU0 + .875 + (i % 4) * .025, CH + .2, CH + .32, CV0 + .22 + (i >> 2) * .03, CV0 + .235 + (i >> 2) * .03, '#d8c9a8');
  box(CU0 + 1.15, CU0 + 1.6, CH + .04, CH + .2, CV0 + .1, CV0 + .5, '#5f8ac0'); for (let i = 0; i < 4; i++) box(CU0 + 1.2 + i * .1, CU0 + 1.28 + i * .1, CH + .2, CH + .27, CV0 + .2, CV0 + .4, '#6d7d3c');   // 一筐烧肉粽（竹叶绿）
  // ===== 柜后灶台：不锈钢台面 + 一大锅沙茶汤（橙红）+ 煮面的汤锅 + 一排配料盆（照片 05）=====
  const SV0 = 9.35, SV1 = 10.05, SH = .82, SU1 = 5.15;   // 灶台南头留 0.85 米过道，后厨从门口绕到灶台后面
  box(U0 + .45, SU1, 0, SH, SV0, SV1, '#aeb4ba'); box(U0 + .42, SU1 + .03, SH, SH + .03, SV0 - .03, SV1 + .03, '#d6dbdf');
  cyl(.36, .32, .26, '#9ea4aa', 3.5, SH + .03, 9.7, 24); cyl(.34, .34, .02, '#c8572a', 3.5, SH + .28, 9.7, 24);              // 沙茶汤大锅
  for (let i = 0; i < 9; i++) {const a = i * .7, r = .18 + (i % 3) * .05; cyl(.035, .035, .025, '#f3e2c6', 3.5 + Math.cos(a) * r, SH + .29, 9.7 + Math.sin(a) * r, 8);}   // 汤里的鱼丸
  cyl(.3, .28, .34, '#a8aeb4', 4.65, SH + .03, 9.7, 22); cyl(.29, .29, .02, '#d9cfa8', 4.65, SH + .36, 9.7, 22);             // 煮面汤锅（清汤）
  box(3.78, 4.12, SH + .3, SH + .33, 9.56, 9.6, '#8f6a42');                                                              // 汤勺柄（架在锅沿上）
  cyl(.13, .11, .08, '#c8ccd0', 2.98, SH + .03, 9.85, 12); cyl(.11, .09, .06, '#c8ccd0', 2.98, SH + .11, 9.85, 12);            // 漏勺（叠着）
  // 后面墙上：调料架、一台挂墙电风扇（照片 04）、一台红色排气扇
  const shelfH=oldShops?1.5:1.3;
  box(U0 + .4, U1 - .4, shelfH, shelfH+.03, V1 - .55, V1 - .27, '#c4c9cd'); for (let i = 0; i < 9; i++) cyl(.05, .05, .16, ['#c8261f', '#3a6a2a', '#e8c040', '#8a5a2a'][i % 4], U0 + .6 + i * .33, shelfH+.03, V1 - .42, 8);
  cyl(.2, .2, .06, '#2a2d31', U1 - .5, 2.6, V0 + 2.5, 18); box(U1 - .3, U1 - .27, 2.4, 2.8, V0 + 2.45, V0 + 2.55, '#2a2d31');
  // ===== 店里两张小桌（靠北墙，木纹桌面 + 矮凳）、一台冰柜 =====
  const tables = [];
  const STOOL = ['#3f6fd8', '#d63a30', '#2f58c0', '#e0463a'];
  const table = (u, v, rotU, id, inside) => {   // rotU：长边顺 u；桌子 1.4 × 0.7，面高 0.62；凳 0.42 高
    const L = inside ? .9 : 1.4, Wd = inside ? .6 : .72, H = .62;
    const lu = rotU ? L / 2 : Wd / 2, lv = rotU ? Wd / 2 : L / 2;
    box(u - lu, u + lu, H - .03, H, v - lv, v + lv, '#c9995a');
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(u + a * (lu - .08) - .015, u + a * (lu - .08) + .015, 0, H - .03, v + b * (lv - .08) - .015, v + b * (lv - .08) + .015, '#9aa0a6');
    const seats = []; const off = rotU ? [[-.4, -1], [.4, -1], [-.4, 1], [.4, 1]] : [[-1, -.4], [-1, .4], [1, -.4], [1, .4]];
    off.forEach(([a, b], k) => {if (inside && k % 2) return; const su = rotU ? u + a * (L / 2 - .3) : u + a * (Wd / 2 + .32), sv = rotU ? v + b * (Wd / 2 + .32) : v + b * (L / 2 - .3);
      const c = STOOL[(k + id) % 4]; box(su - .16, su + .16, .38, .42, sv - .16, sv + .16, c); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(su + p * .13 - .02, su + p * .13 + .02, 0, .38, sv + q * .13 - .02, sv + q * .13 + .02, c);
      const [x, z] = W(su, sv), fu = rotU ? 0 : -a, fv = rotU ? -b : 0; seats.push({x: +x.toFixed(2), z: +z.toFixed(2), y: +(y0 + .42).toFixed(2), yaw: +yawOf(fu, fv).toFixed(3)});});
    const [x, z] = W(u, v); tables.push({id, x: +x.toFixed(2), z: +z.toFixed(2), y: +(y0 + H).toFixed(2), yaw: +yawOf(rotU ? 1 : 0, rotU ? 0 : 1).toFixed(3), inside: !!inside, seats, lu, lv, u, v});
  };
  table(3.1, 12.6, false, 7, true); table(3.1, 15.2, false, 8, true);
  box(U1 - 1.05, U1 - .3, 0, .9, 13.4, 15.6, '#e9ecee'); box(U1 - 1.05, U1 - .3, .9, .93, 13.4, 15.6, '#bfe3ef');                 // 冰柜（玻璃盖）
  // ===== 门口空地：水泥地，6 张木纹折叠长桌 + 蓝红塑料矮凳（照片 01 / 04），一把彩色太阳伞 =====
  const PU0 = -7.8, PU1 = U0, PV0 = 7.75, PV1 = 17.2;
  box(PU0, PU1, -.06, .0, PV0, PV1, '#a29e96');
  let tid = 1; for (const v of [10.3, 14.1]) for (const u of [-6.2, -3.3, -.4]) table(u, v, true, tid++, false);
  {const pu = -7.2, pv = 8.4; cyl(.025, .025, 2.3, '#cfd3d6', pu, 0, pv, 6); const cols = ['#e83a3a', '#f0c22a', '#2f8ad8', '#3aa84a'];
    for (let i = 0; i < 8; i++) {const g = new THREE.ConeGeometry(1.25, .45, 8, 1, true, i * Math.PI / 4, Math.PI / 4).toNonIndexed(); g.translate(pu, 2.25, pv); parts.push(paint(g, cols[i % 4]));}}
  // 门口两摞叠起来的塑料凳、一个红色周转筐（照片 02 右边）
  for (let i = 0; i < 4; i++) box(U1 + .15, U1 + .5, .38 + i * .06, .42 + i * .06, V0 - .55, V0 - .2, '#d63a30');
  box(U1 + .1, U1 + .65, 0, .3, V0 + .05, V0 + .5, '#d8302a');

  // ===== 合并成一个网格 =====
  {const g = mergeGeometries(parts); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7}); m.userData.noToy = true;
    const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; G.add(me);}
  G.traverse(o => {if (o.isMesh && o.castShadow === false) o.receiveShadow = true;});
  // 店里一盏日光灯的光（暖白，8 米内），镜头 60 米外关掉
  const LT = new THREE.PointLight('#fff4e0', 6, 9, 1.6); LT.position.set((U0 + U1) / 2, 3.1, V0 + 2.5); G.add(LT);
  makeShopDetails(ctx,'noodle',G);streetNoodles(G);
  scene.add(G);
  // 远了不画（800 米外）
  {const [cx, cz] = W(0, 12), C = new THREE.Vector3(cx, y0, cz); let t = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || 0; if (t > 0) return; t = .5; const P = ctx.camera && ctx.camera.position; if (P) {const d = P.distanceTo(C); G.visible = d < 800; LT.visible = d < 60;}});}

  // ===== 碰撞：山墙、后墙、配料柜 + 灶台、冰柜、桌凳 =====
  const poly = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
  const coll = (u0, u1, v0, v1, y1 = y0 + 4) => {const p = poly(u0, u1, v0, v1), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const o = {p, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: y0 - 1, y1}; if (ctx.addColl) ctx.addColl(o); else (ctx.colliders = ctx.colliders || []).push(o);};   // addColl 还没起来时先放 colliders，main.js 统一登记
  coll(U0, U0 + .38, V0, V1); coll(U1 - .38, U1, V0, V1); coll(U0, U1, V1 - .3, V1);
  coll(CU0, CU1, CV0, CV1, y0 + 1.1); coll(U0 + .4, SU1, SV0, SV1, y0 + 1.1); coll(U1 - 1.05, U1 - .3, 13.4, 15.6, y0 + 1);
  for (const T of tables) {coll(T.u - T.lu, T.u + T.lu, T.v - T.lv, T.v + T.lv, y0 + .66);}
  // 店里、门口水泥地是能走的平面（地形有坡的地方别陷下去）
  const inShop = (x, z) => {const u = (x - O[0]) * D[0] + (z - O[1]) * D[1], v = (x - O[0]) * N[0] + (z - O[1]) * N[1]; return u > PU0 && u < U1 && v > PV0 && v < V1;};
  (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => inShop(x, z) && yNow > y0 - 1.5 && yNow < y0 + 2 ? y0 : null);

  // ===== 给打工框架的点位 =====
  const pt = (u, v, fu, fv, h = 0) => {const [x, z] = W(u, v); return {x: +x.toFixed(2), z: +z.toFixed(2), y: +(y0 + h).toFixed(2), yaw: +yawOf(fu, fv).toFixed(3)};};
  const cook = pt(3.9, 10.55, 0, -1);                       // 后厨：站在灶台后面朝街（锅在面前）
  const waiter = pt(1.7, 8.9, -1, 0);                       // 服务员：出菜口（配料柜北头）旁边，面朝门口的桌子
  const pass = pt(CU0 + .2, CV0 + .35, 0, -1, CH + .05);    // 出菜口：配料柜北头那块台面
  const camP = W(3.9, 11.3), camL = W(3.9, 7.2);
  const res = {name: '月华沙茶面店', addr: '镇邦路 78 号', stations: {cook, waiter}, tables: tables.map(({id, x, z, y, yaw, inside, seats}) => ({id, x, z, y, yaw, inside, seats})),
    pass, door: pt((U0 + U1) / 2, V0 - .5, 0, 1), counter: pt((CU0 + CU1) / 2, CV0 - .45, 0, 1), cashier: pt(5.45, 8.5, 0, -1),   // 收银：配料柜南头走道上（「收银处」小红牌就挂在旁边墙垛上），面朝街
    cookCam: {pos: {x: +camP[0].toFixed(2), y: +(y0 + 1.8).toFixed(2), z: +camP[1].toFixed(2)}, look: {x: +camL[0].toFixed(2), y: +(y0 + 1.0).toFixed(2), z: +camL[1].toFixed(2)}},
    y: y0, group: G};
  return res;
}

// ---------- 第二家：奶茶店「鹭岛茶语」（通用店名，不用真品牌；总策划：中山路骑楼底下）----------
// 位置：中山路南侧骑楼一层，莱雅百货往东那段（玩法设计原来的占位点就在这一间门口）。骑楼柱子离街中线 8.4 米，店面玻璃 12.4 米，这一间柱距 4 米。
// 做法：骑楼模型的店面不动，开间里贴一套奶茶店门脸——门头绿底白字灯箱、点单柜台（右头 0.75 米活动门）、柜台两边菜单灯箱；
//   店里自己围一个 3 × 3.6 米的小间（盖住模型里原来的书店）：后墙菜单灯箱、后柜上茶桶 / 封口机 / 摇杯机 / 冰槽 / 糖浆瓶 / 杯架，一台立式冷柜。
//   人能走进柜台里（ctx.freeZones 放行这一小间，墙和柜台另外用 ctx.blockers 挡），员工位在柜台后面朝街；客人在骑楼廊下排队。
// 接口：ctx.workShops.milktea = {stations: {milktea}, cam: {pos, look}, queue: [{x, z, y, yaw}...]（第一个是柜台前点单的位置）, counter, door}
function milktea(ctx, THREE, scene, ground) {
  const O = [-1613.3, -1491.65], D = [.9938, -.111], N = [.111, .9938];   // 原点：中山路街心；u 顺街往东，v 往南（这一侧骑楼）
  const W = (u, v) => [O[0] + D[0] * u + N[0] * v, O[1] + D[1] * u + N[1] * v];
  const yawOf = (fu, fv) => Math.atan2(D[0] * fu + N[0] * fv, D[1] * fu + N[1] * fv);
  const U0 = -2.75, U1 = .25, F = 12.32, B = 15.9;    // 开间（两根柱子之间净宽 3 米）、门脸线、后墙
  let y0 = -1e9; for (let u = U0; u <= U1; u += .5) for (const v of [F - 3, F, B]) {const [x, z] = W(u, v); y0 = Math.max(y0, ground(x, z));}
  const G = new THREE.Group(); G.position.set(O[0], y0, O[1]); G.rotation.y = Math.atan2(-D[1], D[0]); G.name = 'milktea';
  const parts = [], col = c => new THREE.Color(c);
  const paint = (g, c) => {const k = col(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} if (g.attributes.uv) g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const box = (u0, u1, a0, a1, v0, v1, c) => {const g = shopBoxGeometry(THREE,u1 - u0,a1 - a0,v1 - v0,'milktea'); g.translate((u0 + u1) / 2, (a0 + a1) / 2, (v0 + v1) / 2); parts.push(paint(g, c));};
  const cyl = (r0, r1, h, c, u, a, v, seg = 16) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); g.translate(u, a + h / 2, v); parts.push(paint(g, c));};
  const cv = (w, h) => {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];};
  const tex = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const HEI = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const quad = (mat, w, h, u, a, v, ry = 0) => {const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(u, a, v); m.rotation.y = ry; G.add(m); return m;};
  const FRONT = Math.PI, GREEN = '#2f7d5b', H = 3.5;
  // ===== 小间：两侧墙、后墙、吊顶、地砖（盖住骑楼模型里原来那间店）=====
  box(U0 - .12, U0, 0, H, F, B, '#f3f1ec'); box(U1, U1 + .12, 0, H, F, B, '#f3f1ec'); box(U0, U1, 0, H, B, B + .12, '#eef3ef');
  box(U0 - .12, U1 + .12, H - .08, H, F, B + .12, '#f7f7f4'); box(U0, U1, -.04, .015, F - .1, B, '#d9d4cb');
  // ===== 门头灯箱：绿底白字「鹭岛茶语」+ 小字 =====
  {const [c, g] = cv(1024, 192); g.fillStyle = GREEN; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#f6efe0'; g.fillRect(0, 168, 1024, 24);
    g.fillStyle = '#ffffff'; g.font = `bold 104px ${HEI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹭岛茶语', 470, 86);
    g.beginPath(); g.arc(150, 86, 56, 0, 7); g.fillStyle = '#f6efe0'; g.fill(); g.fillStyle = GREEN; g.font = `bold 60px ${HEI}`; g.fillText('茶', 150, 90);
    g.fillStyle = '#d7efe2'; g.font = `bold 30px ${HEI}`; g.fillText('鲜茶 · 奶茶 · 果茶', 850, 70); g.fillText('现点现摇', 850, 112);
    const m = new THREE.MeshStandardMaterial({map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: .35, roughness: .5}); m.userData.noToy = true;
    box(U0 - .1, U1 + .1, 2.62, 3.42, F - .3, F - .05, '#e9ece8'); quad(m, U1 - U0 + .2, .8, (U0 + U1) / 2, 3.02, F - .305, FRONT);}
  // ===== 点单柜台：白色台身 + 木纹台面，正面贴一圈绿色腰线和菜单贴纸；右头留 0.75 米活动门 =====
  const CG = U1 - .75, CV0 = F - .1, CV1 = F + .5, CH = 1.05;
  box(U0, CG, 0, CH, CV0, CV1, '#f4f3ef'); box(U0 - .02, CG + .02, CH, CH + .05, CV0 - .06, CV1 + .02, '#b98a58'); box(U0, CG, .78, .86, CV0 - .005, CV0 + .01, GREEN);
  box(CG + .05, U1, CH - .02, CH + .03, CV0, CV1, '#b98a58');                                                    // 活动门上翻板
  {const [c, g] = cv(512, 192); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 512, 192); g.fillStyle = GREEN; g.font = `bold 34px ${HEI}`; g.fillText('点单', 24, 48);
    g.fillStyle = '#555'; g.font = `24px ${HEI}`; ['珍珠奶茶  ¥12', '四季春轻乳茶  ¥14', '满杯百香果  ¥13', '杨枝甘露  ¥16'].forEach((t, i) => g.fillText(t, 24 + (i % 2) * 250, 104 + Math.floor(i / 2) * 44));
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .6}); m.userData.noToy = true; quad(m, 1.5, .56, (U0 + CG) / 2, .45, CV0 - .012, FRONT).name='milk_front_menu_legacy';}
  // 台面上：收银机、一排展示杯（三种颜色的饮品）、取餐提示牌
  box(U0 + .15, U0 + .55, CH + .05, CH + .1, CV0 + .1, CV0 + .4, '#2c2f33'); box(U0 + .2, U0 + .5, CH + .1, CH + .32, CV0 + .3, CV0 + .34, '#1d2024');
  if(!crafted)[['#e8dcc6', '#3b2a22'], ['#f0c44a', '#f8f2e0'], ['#f29a6a', '#fff2e4']].forEach(([a, b], i) => {const u = U0 + .9 + i * .28; cyl(.045, .04, .16, a, u, CH + .05, CV0 + .2, 12); cyl(.046, .046, .015, b, u, CH + .21, CV0 + .2, 12); box(u - .004, u + .004, CH + .21, CH + .33, CV0 + .2, CV0 + .208, '#e65a4a');});
  {const [c, g] = cv(128, 96); g.fillStyle = GREEN; g.fillRect(0, 0, 128, 96); g.fillStyle = '#fff'; g.font = `bold 30px ${HEI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('取餐', 64, 50);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .6}); m.userData.noToy = true; quad(m, .26, .195, CG - .3, CH + .17, CV0 + .02, FRONT); box(CG - .43, CG - .17, CH + .05, CH + .07, CV0 + .01, CV0 + .1, '#e0e0dc');}
  // ===== 后柜：不锈钢操作台 + 机器 =====
  const BV0 = B - .65, BH = .9;
  box(U0, U1, 0, BH, BV0, B, '#b3b9bf'); box(U0, U1, BH, BH + .04, BV0 - .02, B, '#dde2e5');
  for (let i = 0; i < 3; i++) {const u = U0 + .35 + i * .42; cyl(.16, .16, .5, '#c9ced2', u, BH + .04, BV0 + .32, 18); cyl(.03, .03, .08, '#555', u, BH + .1, BV0 + .1, 8); box(u - .12, u + .12, BH + .44, BH + .48, BV0 + .2, BV0 + .44, ['#7b4a2a', '#5a7a2a', '#a8742a'][i]);}   // 三个茶桶（红茶、绿茶、乌龙）
  box(U0 + 1.62, U0 + 1.98, BH + .04, BH + .5, BV0 + .1, BV0 + .5, '#e9eaec'); box(U0 + 1.66, U0 + 1.94, BH + .2, BH + .32, BV0 + .05, BV0 + .1, '#2c2f33');   // 封口机
  box(U0 + 2.1, U0 + 2.6, BH + .04, BH + .42, BV0 + .1, BV0 + .5, '#dfe3e6'); cyl(.06, .06, .14, '#f4f4f0', U0 + 2.35, BH + .42, BV0 + .3, 12);              // 摇杯机 + 雪克杯
  box(U0 + .1, U0 + 1.4, BH - .02, BH + .04, BV0 - .55, BV0 - .02, '#c3c9ce'); box(U0 + .15, U0 + 1.35, BH + .02, BH + .03, BV0 - .5, BV0 - .07, '#eaf6fb');   // 冰槽（后柜前沿）
  for (let i = 0; i < 6; i++) cyl(.04, .04, .24, ['#7a3a1a', '#e8c24a', '#f08aa0', '#9ad04a', '#f4f0e8', '#c86a2a'][i], U0 + .25 + i * .2, BH + .04, BV0 - .3, 10);          // 糖浆 / 果酱瓶
  if(oldShops){box(U0 + .1, U1 - .1, 1.55, 1.58, B - .28, B - .02, '#d0d4d7'); for (let i = 0; i < 9; i++) cyl(.05, .04, .14 + (i % 3) * .04, '#f4f6f6', U0 + .25 + i * .3, 1.58, B - .15, 10);  // 杯架
  }
  box(U1 - .7, U1 - .05, 0, 1.9, F + 1.1, F + 1.75, '#e7ebee'); box(U1 - .66, U1 - .09, .2, 1.8, F + 1.08, F + 1.1, '#cfe6ee');                              // 立式冷柜（侧墙边）
  // 后墙菜单灯箱：三块，饮品色块 + 名字 + 价格
  {const [c, g] = cv(1024, 320); g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 1024, 320); const M = [['招牌鲜奶茶', '#3b2a22'], ['珍珠奶茶', '#5a3a28'], ['四季春轻乳', '#e8dcc6'], ['满杯百香果', '#f0c44a'], ['杨枝甘露', '#f29a6a'], ['柠檬绿茶', '#b9d86a'], ['芋泥波波', '#b9a2d8'], ['海盐芝士', '#f4efe0']];
    M.forEach(([n, cc], i) => {const x = 20 + (i % 4) * 252, y = i < 4 ? 20 : 170; g.fillStyle = cc; g.beginPath(); g.moveTo(x + 30, y + 10); g.lineTo(x + 80, y + 10); g.lineTo(x + 72, y + 120); g.lineTo(x + 38, y + 120); g.fill(); g.fillStyle = GREEN; g.fillRect(x + 28, y + 2, 54, 10);
      g.fillStyle = '#333'; g.font = `bold 28px ${HEI}`; g.fillText(n, x + 96, y + 56); g.fillStyle = '#d0493a'; g.font = `bold 26px ${HEI}`; g.fillText('¥' + (11 + (i * 3) % 7), x + 96, y + 100);});
    const m = new THREE.MeshStandardMaterial({map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: .3, roughness: .5}); m.userData.noToy = true; quad(m, 2.7, .84, (U0 + U1) / 2, 2.35, B - .02, FRONT).name='milk_menu_legacy';}
  // 门脸两侧竖条菜单灯箱（贴在柱子内侧的墙面上）
  for (const [u, t] of [[U0 - .05, '今日推荐'], [U1 + .05, '第二杯半价']]) {const [c, g] = cv(96, 384); g.fillStyle = GREEN; g.fillRect(0, 0, 96, 384); g.fillStyle = '#fff'; g.font = `bold 40px ${HEI}`; g.textAlign = 'center'; [...t].forEach((ch, i) => g.fillText(ch, 48, 60 + i * 64));
    const m = new THREE.MeshStandardMaterial({map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: .25}); m.userData.noToy = true; quad(m, .3, 1.2, u, 1.7, F - .31, FRONT);}
  // 合并
  {const g = mergeGeometries(parts); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; G.add(me);}
  const LT = new THREE.PointLight('#fff6e8', 5, 7, 1.6); LT.position.set((U0 + U1) / 2, 3.1, (F + B) / 2); G.add(LT);
  makeShopDetails(ctx,'milktea',G);streetTea(G);
  scene.add(G);
  {const [cx, cz] = W(-1.25, 13), C = new THREE.Vector3(cx, y0, cz); let t = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || 0; if (t > 0) return; t = .5; const P = ctx.camera && ctx.camera.position; if (P) {const d = P.distanceTo(C); G.visible = d < 600; LT.visible = d < 50;}});}
  // ===== 走动：小间里放行（盖过骑楼楼块的碰撞），墙、柜台、后柜、冷柜挡人 =====
  const loc = (x, z) => [(x - O[0]) * D[0] + (z - O[1]) * D[1], (x - O[0]) * N[0] + (z - O[1]) * N[1]];
  const solid = [[U0 - .2, U0 + .02, F - .3, B + .2], [U1 - .02, U1 + .2, F - .3, B + .2], [U0, U1, B - .02, B + .2], [U0, CG, CV0, CV1], [U0, U1, BV0 - .55, B], [U1 - .7, U1 - .05, F + 1.1, F + 1.75]];
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y > y0 + 2.6 || y < y0 - 1.5) return false; const [u, v] = loc(x, z); if (u < U0 - .3 || u > U1 + .3 || v < F - .4 || v > B + .3) return false; return solid.some(([a, b, c, d]) => u > a && u < b && v > c && v < d);});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (y > y0 + 2.6 || y < y0 - 1.5) return false; const [u, v] = loc(x, z); return u > U0 && u < U1 && v > F - .5 && v < B;});
  // ===== 给打工框架的点位 =====
  const pt = (u, v, fu, fv, h = 0) => {const [x, z] = W(u, v); return {x: +x.toFixed(2), z: +z.toFixed(2), y: +(y0 + h).toFixed(2), yaw: +yawOf(fu, fv).toFixed(3)};};
  const st = pt(-1.55, F + 1.0, 0, -1);
  const [cpx, cpz] = W(-1.55, F + 2.25), [clx, clz] = W(-1.4, F - 3.2);
  const queue = [pt(-1.55, F - .85, 0, 1)]; for (let k = 1; k < 6; k++) queue.push(pt(-1.55 + k * .85, F - 1.9, -1, 0));   // 第一个站柜台前，后面顺着廊下往东排
  return {name: '鹭岛茶语', addr: '中山路（骑楼下）', stations: {milktea: st}, cam: {pos: {x: +cpx.toFixed(2), y: +(y0 + 1.75).toFixed(2), z: +cpz.toFixed(2)}, look: {x: +clx.toFixed(2), y: +(y0 + 1.25).toFixed(2), z: +clz.toFixed(2)}},
    queue, counter: pt(-1.55, F - .4, 0, 1, CH), door: pt(U1 - .37, F - .5, 0, 1), y: y0, group: G};
}

// ---------- 第三家：鹭岛快递驿站（通用店名；总策划：镇海路或文灶的老小区附近）----------
// 位置：镇海路东头（中山公园南边那段）北侧，人行道外一块 8 米宽的空地；周围 80 米内是一片 4~9 层的老楼。
// 驿站：单层小铺面 6 × 5.4 米，蓝底灯箱「鹭岛快递驿站」，一半玻璃门脸、一半卷帘门开着；里面一排货架堆满纸箱、柜台（电脑、扫码枪、秤）；
//   门口一排智能快递柜；人行道上停一辆电动三轮（送件车，装饰），路边是货车停靠点。
// 楼门：附近 9 栋老楼，各在朝空地 / 路的那面墙正中做一个楼门（雨棚、深绿铁门、白底楼号牌），门边挂一台小快递柜——送快递的放件点。
//   楼里面不做（门是装饰，人走到门口按 F 放件）。
// 接口：ctx.workShops.courier = {stations: {courier}, sort（驿站门口装车的点）, park: {tricycle, van}, lockers（驿站门口快递柜）, doors: [{id, name, x, z, y, yaw, locker: {x, z, y}}]}
function courier(ctx, THREE, scene, ground) {
  const O = [-589.46, -1580.69], D = [-.6625, .749], N = [-.749, -.6625];   // 原点：镇海路（北幅）路中心；u 顺着车流方向，v 往北离开路面（人行道外沿 v = 8.25）
  const W = (u, v) => [O[0] + D[0] * u + N[0] * v, O[1] + D[1] * u + N[1] * v];
  const yawOf = (fu, fv) => Math.atan2(D[0] * fu + N[0] * fv, D[1] * fu + N[1] * fv);
  let y0 = -1e9; for (let u = -4; u <= 7; u += 1) for (const v of [8.4, 11, 14]) {const [x, z] = W(u, v); y0 = Math.max(y0, ground(x, z));}
  y0 += .02;
  const G = new THREE.Group(); G.position.set(O[0], y0, O[1]); G.rotation.y = Math.atan2(-D[1], D[0]); G.name = 'courier';
  const parts = [], col = c => new THREE.Color(c);
  const paint = (g, c) => {const k = col(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} if (g.attributes.uv) g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const box = (u0, u1, a0, a1, v0, v1, c, arr = parts) => {const g = new THREE.BoxGeometry(u1 - u0, a1 - a0, v1 - v0).toNonIndexed(); g.translate((u0 + u1) / 2, (a0 + a1) / 2, (v0 + v1) / 2); arr.push(paint(g, c));};
  const cyl = (r0, r1, h, c, u, a, v, seg = 14, rx = 0) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(u, a + (rx ? 0 : h / 2), v); parts.push(paint(g, c));};
  const cv = (w, h) => {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];};
  const tex = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const HEI = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const quad = (mat, w, h, u, a, v, ry = 0, grp = G) => {const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(u, a, v); m.rotation.y = ry; grp.add(m); return m;};
  const FRONT = Math.PI, BLUE = '#1f5fae';
  // ===== 驿站小铺面（u -3~3，v 8.6~14，高 3.4）=====
  const U0 = -3, U1 = 3, V0 = 8.6, V1 = 14, H = 3.4;
  box(U0, U0 + .2, 0, H, V0, V1, '#e6e4df'); box(U1 - .2, U1, 0, H, V0, V1, '#e6e4df'); box(U0, U1, 0, H, V1 - .2, V1, '#e6e4df');
  box(U0 - .1, U1 + .1, H, H + .15, V0 - .1, V1 + .1, '#9aa0a6'); box(U0, U1, -.03, .02, V0, V1, '#c8c4bb');
  box(U0, -.2, 2.55, H, V0, V0 + .2, '#e6e4df'); box(-.2, U1, 2.55, H, V0, V0 + .2, '#e6e4df');
  // 左半：玻璃门脸（铝框）；右半：卷帘门卷上去（门洞上沿一个卷帘盒）
  {const gm = new THREE.MeshStandardMaterial({color: '#cfe6ef', transparent: true, opacity: .28, roughness: .05, depthWrite: false}); gm.userData.noToy = true; quad(gm, 2.6, 2.5, -1.6, 1.27, V0 + .1, FRONT);
    for (const u of [U0 + .2, -1.6, -.25]) box(u - .04, u + .04, 0, 2.55, V0 + .05, V0 + .15, '#8d949a'); box(U0 + .2, -.2, 1.0, 1.06, V0 + .05, V0 + .15, '#8d949a');
    box(-.2, U1 - .2, 2.35, 2.55, V0 - .05, V0 + .25, '#b7bcc1');}
  // 门头灯箱：蓝底白字「鹭岛快递驿站」+ 橙色小字
  {const [c, g] = cv(1024, 160); g.fillStyle = BLUE; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#f39a2a'; g.fillRect(0, 140, 1024, 20);
    g.fillStyle = '#fff'; g.font = `bold 88px ${HEI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹭岛快递驿站', 440, 74);
    g.fillStyle = '#ffd59a'; g.font = `bold 28px ${HEI}`; g.fillText('代收 · 寄件', 880, 52); g.fillText('凭取件码取件', 880, 96);
    const m = new THREE.MeshStandardMaterial({map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: .3, roughness: .5}); m.userData.noToy = true;
    box(U0 - .1, U1 + .1, 2.6, 3.35, V0 - .25, V0 - .02, '#d9dde0'); quad(m, U1 - U0 + .2, .72, 0, 2.975, V0 - .255, FRONT);}
  // 里面：两排货架堆满纸箱（靠左墙、后墙）、柜台
  const BOXC = ['#b88a55', '#c99a62', '#a9784a', '#d4ad78', '#9c7046'];
  const rack = (u0, u1, v0, v1) => {for (const a of [.05, .7, 1.35, 1.95]) box(u0, u1, a, a + .04, v0, v1, '#7d858c'); for (const u of [u0, u1 - .05]) for (const v of [v0, v1 - .05]) box(u, u + .05, 0, 2.3, v, v + .05, '#6b7379');
    let k = 0; for (const a of [.09, .74, 1.39, 1.99]) for (let u = u0 + .05; u < u1 - .3; u += .42) {const w = .3 + (k % 3) * .04, h = .22 + (k % 4) * .07; box(u, u + w, a, a + h, v0 + .05, v1 - .08, BOXC[k++ % 5]);}};
  rack(U0 + .25, U0 + .85, V0 + 1.2, V1 - .3);   // 左墙一排（顺进深）
  rack(U0 + 1.1, U1 - .3, V1 - .85, V1 - .25);   // 后墙一排
  box(.4, 2.6, 0, 1.0, V0 + 2.0, V0 + 2.6, '#f0f0ec'); box(.35, 2.65, 1.0, 1.04, V0 + 1.95, V0 + 2.65, '#c8b28a');   // 柜台
  box(1.6, 2.1, 1.04, 1.38, V0 + 2.3, V0 + 2.34, '#1d2024'); box(1.8, 1.9, 1.04, 1.18, V0 + 2.36, V0 + 2.4, '#2c2f33');   // 电脑
  box(.6, 1.05, 1.04, 1.1, V0 + 2.1, V0 + 2.5, '#d8dde0'); box(1.15, 1.3, 1.04, 1.2, V0 + 2.15, V0 + 2.3, '#ffcf3a');   // 秤、扫码枪
  for (let i = 0; i < 6; i++) box(.5 + i * .33, .78 + i * .33, 0, .25 + (i % 3) * .1, V0 + .8, V0 + 1.15, BOXC[i % 5]);   // 门口地上一摞待分拣的件
  // ===== 门口一排智能快递柜（u 3.4~7.6，靠人行道外沿，柜门朝街）=====
  const LU0 = 3.4, LU1 = 7.6, LV = 8.75;
  box(LU0, LU1, 0, 1.95, LV, LV + .55, '#c9ced3'); box(LU0, LU1, 1.95, 2.15, LV - .02, LV + .57, BLUE);
  {const [c, g] = cv(512, 256); g.fillStyle = '#d3d8dc'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#9aa1a8'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if (!(i === 3 && j < 3)) g.strokeRect(6 + i * 63, 6 + j * 61, 57, 55);
    g.fillStyle = '#1d2a3a'; g.fillRect(196, 14, 52, 70); g.fillStyle = '#5ab0e8'; g.fillRect(200, 18, 44, 40); g.fillStyle = '#f39a2a'; g.fillRect(200, 66, 44, 10);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .45, metalness: .2}); m.userData.noToy = true; quad(m, LU1 - LU0, 1.9, (LU0 + LU1) / 2, 1.0, LV - .005, FRONT);
    const [c2, g2] = cv(512, 48); g2.fillStyle = BLUE; g2.fillRect(0, 0, 512, 48); g2.fillStyle = '#fff'; g2.font = `bold 32px ${HEI}`; g2.textAlign = 'center'; g2.fillText('智能快递柜 · 24 小时取件', 256, 35);
    const m2 = new THREE.MeshStandardMaterial({map: tex(c2), roughness: .5}); m2.userData.noToy = true; quad(m2, LU1 - LU0, .19, (LU0 + LU1) / 2, 2.05, LV - .03, FRONT);}
  // ===== 电动三轮（送件车，装饰）：停在驿站左边空地 =====
  {const u = -4.6, v = 10.6; box(u - .45, u + .45, .55, 1.65, v - .2, v + 1.3, '#2f6fb8'); box(u - .47, u + .47, 1.65, 1.7, v - .22, v + 1.32, '#245a96');   // 货厢
    box(u - .3, u + .3, .45, .6, v - 1.1, v - .2, '#3b3f44'); box(u - .2, u + .2, .6, 1.05, v - 1.05, v - .8, '#2a2d31'); box(u - .35, u + .35, 1.15, 1.2, v - 1.2, v - 1.1, '#2a2d31');   // 车身、座、把手
    for (const [a, b] of [[0, -1.2], [-.5, .9], [.5, .9]]) cyl(.24, .24, .1, '#1e2023', u + a, .24, v + b, 14, Math.PI / 2);}
  {const g = mergeGeometries(parts); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; G.add(me);}
  const LT = new THREE.PointLight('#f4f8ff', 4, 8, 1.6); LT.position.set(0, 3.0, (V0 + V1) / 2); G.add(LT);
  parcels(G);scene.add(G);
  // 碰撞
  const poly = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
  const coll = (u0, u1, v0, v1, y1 = y0 + 3.6) => {const p = poly(u0, u1, v0, v1), xs = p.map(q => q[0]), zs = p.map(q => q[1]); const o = {p, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: y0 - 1, y1}; if (ctx.addColl) ctx.addColl(o); else (ctx.colliders = ctx.colliders || []).push(o);};
  coll(U0, U0 + .2, V0, V1); coll(U1 - .2, U1, V0, V1); coll(U0, U1, V1 - .2, V1); coll(U0, -.2, V0, V0 + .2);   // 墙、玻璃门脸（右半卷帘门洞能进）
  coll(U0 + .25, U0 + .85, V0 + 1.2, V1 - .3); coll(U0 + 1.1, U1 - .3, V1 - .85, V1 - .25); coll(.35, 2.65, V0 + 1.95, V0 + 2.65, y0 + 1.1);
  coll(LU0, LU1, LV, LV + .55); coll(-5.1, -4.1, 9.4, 12, y0 + 1.8);
  // ===== 老楼楼门（9 栋）：门洞、雨棚、铁门、楼号牌，门边一台小快递柜 =====
  // [门中点 x, z, 外法线 x, z]（墙面中点；Python 按楼轮廓、朝空地 / 路的那面墙挑的）
  // 墙面位置按游戏里实际的楼（居民楼模型比数据轮廓凸出或缩进 0~1.2 米）射线量过，门贴在真墙上
  const DOORS = [[-622.66, -1556.13, .623, .783], [-622.79, -1602.43, -.982, -.188], [-563.69, -1546.24, -.147, .989], [-595.65, -1539.4, -.78, -.626], [-543.63, -1573.29, .151, -.989],
    [-620.3, -1624.95, .109, -.994], [-574.71, -1634.03, .912, .41], [-527.45, -1604.38, -.969, -.246], [-565.85, -1651.98, .689, .725]];
  const NAMES = DOORS.map((d, i) => (i + 1) + ' 号楼');   // 这片老小区的真名查不到，不编小区名，只写楼号
  const DP = [], doors = [];
  const doorM = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55}); doorM.userData.noToy = true;
  for (const d of DOORS) {d[0] += d[2] * .1; d[1] += d[3] * .1;}   // 再往外 0.1 米，免得和墙面打架
  DOORS.forEach(([mx, mz, ox, oz], i) => {
    const y = ground(mx + ox, mz + oz) + .02, tx = -oz, tz = ox;   // 沿墙方向
    const L = (a, b, h, c, w, d, hh, dd) => {const g = new THREE.BoxGeometry(w, hh, d).toNonIndexed(); const m4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ox, 0, oz)); m4.setPosition(mx + tx * a + ox * b, y + h + hh / 2, mz + tz * a + oz * b); g.applyMatrix4(m4); DP.push(paint(g, c));};
    L(0, .02, 0, '#2f4a3a', 1.3, .08, 2.15);                 // 深绿铁门
    L(0, .07, 1.05, '#c9b27a', .05, .02, .05);               // 门把手
    L(0, .04, 2.15, '#d8d4cc', 1.6, .12, .15);               // 门楣
    L(-.7, .05, 0, '#d8d4cc', .12, .12, 2.15); L(.7, .05, 0, '#d8d4cc', .12, .12, 2.15);   // 门框
    L(0, .45, 2.5, '#8f969c', 1.9, .9, .08);                 // 雨棚
    L(-1.55, .25, .1, '#c9ced3', .9, .45, 1.6); L(-1.55, .25, 1.7, '#1f5fae', .92, .47, .1);   // 门边小快递柜（灰柜身 + 蓝顶）
    L(-1.55, .48, .25, '#9aa1a8', .8, .01, 1.3);             // 柜门格
    L(.95, .03, 1.75, '#ffffff', .5, .02, .22);              // 楼号牌（白底）
    const yaw = Math.atan2(-ox, -oz);
    doors.push({id: i + 1, name: NAMES[i], x: +(mx + ox * 1.1).toFixed(2), z: +(mz + oz * 1.1).toFixed(2), y: +y.toFixed(2), yaw: +yaw.toFixed(3),
      locker: {x: +(mx + tx * -1.55 + ox * .75).toFixed(2), z: +(mz + tz * -1.55 + oz * .75).toFixed(2), y: +(y + 1.0).toFixed(2)}});
    // 快递柜挡人
    const p = [[-2, 0], [-1.1, 0], [-1.1, .5], [-2, .5]].map(([a, b]) => [mx + tx * a + ox * b, mz + tz * a + oz * b]), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const o = {p, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: y - 1, y1: y + 1.8}; if (ctx.addColl) ctx.addColl(o); else (ctx.colliders = ctx.colliders || []).push(o);
  });
  {const g = mergeGeometries(DP); g.computeVertexNormals(); const me = new THREE.Mesh(g, doorM); me.castShadow = true; me.receiveShadow = true; me.name = 'courierDoors'; scene.add(me);}
  // 楼号牌上的字：每个门一块小平面贴字
  doors.forEach((d, i) => {const [mx, mz, ox, oz] = DOORS[i], tx = -oz, tz = ox; const [c, g] = cv(256, 112); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 112); g.strokeStyle = '#2b5aa6'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 104);
    g.fillStyle = '#2b5aa6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 56px ${HEI}`; g.fillText(d.name.replace(' ', ''), 128, 58);
    const m = new THREE.MeshStandardMaterial({map: tex(c), roughness: .5}); m.userData.noToy = true; const pl = new THREE.Mesh(new THREE.PlaneGeometry(.48, .21), m);
    pl.position.set(mx + tx * .95 + ox * .045, d.y - .02 + 1.86, mz + tz * .95 + oz * .045); pl.rotation.y = Math.atan2(ox, oz); scene.add(pl);});
  {const [cx, cz] = W(0, 11), C = new THREE.Vector3(cx, y0, cz); let t = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || 0; if (t > 0) return; t = .5; const P = ctx.camera && ctx.camera.position; if (P) {const d = P.distanceTo(C); G.visible = d < 700; LT.visible = d < 50;}});}
  const pt = (u, v, fu, fv, h = 0) => {const [x, z] = W(u, v); return {x: +x.toFixed(2), z: +z.toFixed(2), y: +(y0 + h).toFixed(2), yaw: +yawOf(fu, fv).toFixed(3)};};
  return {name: '鹭岛快递驿站', addr: '镇海路', stations: {courier: pt(1.5, V0 + 3.2, 0, -1)}, sort: pt(1.4, V0 - .9, 0, 1),
    park: {tricycle: pt(-1.5, 6.4, 1, 0), van: pt(0, 2.0, 1, 0)}, lockers: pt((LU0 + LU1) / 2, LV - .6, 0, 1, 1.0), doors, y: y0, group: G};
}
