// ---------- 曾厝垵夜市（地编 2026-12-04，总策划：第二批打工「夜市摊主」要用）----------
// 依据：docs/外包/夜市导游实景/资料.md 第一部分「一、曾厝垵」+ 图/地图_曾厝垵_范围.jpg
//   · 「五街十八巷」，主街从环岛南路往北进村；国办街路口有「曾厝垵」大牌坊（游戏里放在主巷南口，位置是推定的）
//   · 店面一家挨一家，门口外摆小吃推车 / 摊位；竖挂小招牌 + 灯箱，颜色杂；夜里灯箱 + 串灯，巷子窄、灯光密（资料标「建议按灯泡串 + 灯箱做」）
//   · 17:00 出摊，19:30–21:00 最热闹，22:00 起陆续收；白天只有店面开着，摊子收起
//   · 卖：沙茶面、海蛎煎、土笋冻、烧仙草、五香卷、沙茶烤肉串、烤生蚝、姜母鸭、满煎糕、四果汤 / 花生汤、手撕鸡（招牌只写品类，不编店名）
//   · 烤串摊：炭火，沙茶里脊肉串刷沙茶酱，烤生蚝铺蒜蓉小米辣
// 主巷：OSM way 1445419469（村子中间往南直通环岛南路，约 250 米）。摊位沿巷子两侧每 4.5 米试一个位置，压到楼（读地块数据的楼轮廓）就跳过，巷子中间 4.8 米留着走人。
// 接口：ctx.workShops.nightmarket = {stations: {bbq}, cam, queue, counter, hours: [1020, 1320], open()}；ctx.work 在了就 setStation('stall', …)
import {makeShopDetails,shopBoxGeometry} from './shop_details.js?v=958';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=958';

const LANE = [[3041.0, 1433.9], [3036.3, 1446.0], [3021.9, 1545.6], [3027.1, 1563.2], [3012.0, 1643.3], [2993.3, 1681.5]];
const FOODS = ['沙茶面', '海蛎煎', '土笋冻', '烧仙草', '五香卷', '烤生蚝', '姜母鸭', '满煎糕', '四果汤', '花生汤', '手撕鸡', '铁板鱿鱼', '手工冰淇淋', '鱼丸汤', '芋包'];
const OPEN = 17 * 60, CLOSE = 22 * 60 + 30;

export async function makeNightMarket(ctx) {
  for (let n = 0; n < 240 && !(ctx.city && ctx.city.CK && ctx.city.fetchChunk); n++) await new Promise(r => setTimeout(r, 500));
  const {THREE, scene, ground} = ctx, PI = Math.PI;
  let detailShopS=null;
  // 地块里的楼（摊位不能压楼）
  const B = [];
  {const xs = LANE.map(p => p[0]), zs = LANE.map(p => p[1]), CH = ctx.W ? ctx.W.chunk : 256;
    for (let ci = Math.floor((Math.min(...xs) - 30) / CH); ci <= Math.floor((Math.max(...xs) + 30) / CH); ci++) for (let cj = Math.floor((Math.min(...zs) - 30) / CH); cj <= Math.floor((Math.max(...zs) + 30) / CH); cj++) {
      const c = ctx.city.CK.get(ci + ',' + cj); if (!c) continue; try {const d = await ctx.city.fetchChunk(c); for (const b of d.b || []) B.push(b.p);} catch (e) {}}}
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
  const inBld = (x, z) => B.some(r => pip(r, x, z));
  // 巷子按 1 米重采样：位置、切向、法向、里程
  const P = []; {let acc = 0; for (let k = 0; k + 1 < LANE.length; k++) {const [ax, az] = LANE[k], [bx, bz] = LANE[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L));
    for (let i = 0; i < n; i++) {const t = i / n; P.push({x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L, s: acc + L * t});} acc += L;}}
  const at = s => P[Math.max(0, Math.min(P.length - 1, Math.round(s)))];
  const W = (s, v) => {const p = at(s), nx = -p.tz, nz = p.tx; return [p.x + nx * v, p.z + nz * v];};   // v：往巷子一侧偏（+ 左手 / - 右手）
  const yawAt = (s, fu, fv) => {const p = at(s), nx = -p.tz, nz = p.tx; return Math.atan2(p.tx * fu + nx * fv, p.tz * fu + nz * fv);};
  const LEN = P[P.length - 1].s;
  const col = c => new THREE.Color(c), parts = [], lit = [], signs = [];
  const paint = (gm, c) => {const k = col(c), n = gm.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} if (gm.attributes.uv) gm.deleteAttribute('uv'); gm.setAttribute('color', new THREE.BufferAttribute(a, 3)); return gm;};
  // 局部盒子：以巷子 s 处为基准，a 顺巷子、v 横向，转到世界
  const box = (s, a0, a1, v0, v1, y0, y1, c, arr = parts) => {const p = at(s), nx = -p.tz, nz = p.tx, rawG = (s===detailShopS ? shopBoxGeometry(THREE,a1-a0,y1-y0,v1-v0,'bbq') : new THREE.BoxGeometry(a1-a0,y1-y0,v1-v0)), gm=rawG.index?rawG.toNonIndexed():rawG;
    const m4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(p.tx, 0, p.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz)); const cx = p.x + p.tx * (a0 + a1) / 2 + nx * (v0 + v1) / 2, cz = p.z + p.tz * (a0 + a1) / 2 + nz * (v0 + v1) / 2;
    m4.setPosition(cx, ground(cx, cz) + (y0 + y1) / 2, cz); gm.applyMatrix4(m4); arr.push(paint(gm, c));};
  const HEI = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif', KAI = '"KaiTi","STKaiti","SimHei",serif';
  const signTex = (txt, bg, fg) => {const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, 256, 96); q.strokeStyle = fg; q.lineWidth = 4; q.strokeRect(6, 6, 244, 84);
    q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${txt.length > 4 ? 44 : 56}px ${KAI}`; q.fillText(txt, 128, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;};
  const G = new THREE.Group(); G.name = 'nightmarket';         // 夜里才出的摊（白天整组藏起来）
  const FIX = new THREE.Group(); FIX.name = 'nightmarket_fix';   // 一直在的：牌坊、烤串摊的架子
  const signAt = (grp, s, a, v, y, face, txt, bg, fg, w = 1.3, h = .49) => {const t = signTex(txt, bg, fg), m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .6, side: THREE.DoubleSide}); m.userData.noToy = true;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); const p = at(s), nx = -p.tz, nz = p.tx, x = p.x + p.tx * a + nx * v, z = p.z + p.tz * a + nz * v; me.position.set(x, ground(x, z) + y, z); me.rotation.y = face; grp.add(me); signs.push(m); return me;};
  const coll = [], blkR = (s, a0, a1, v0, v1, h = 1.4) => {const p = at(s), nx = -p.tz, nz = p.tx, cs = [[a0, v0], [a1, v0], [a1, v1], [a0, v1]].map(([a, v]) => [p.x + p.tx * a + nx * v, p.z + p.tz * a + nz * v]); coll.push({cs, h});};
  const clear = (s, a0, a1, v0, v1) => {for (let a = a0; a <= a1 + .01; a += .5) for (let v = v0; v <= v1 + .01; v += .5) {const [x, z] = (() => {const p = at(s), nx = -p.tz, nz = p.tx; return [p.x + p.tx * a + nx * v, p.z + p.tz * a + nz * v];})(); if (inBld(x, z)) return false;} return true;};

  const fixParts = [];
  // ===== 1. 南口牌坊「曾厝垵」（实景在国办街口；这里放主巷南口，位置推定）=====
  // 牌坊在主巷南口（巷子点从村子中间往南排，南口在末端）
  {const s = LEN - 4, wv = 3.6;
    for (const v of [-wv, wv]) {box(s, -.3, .3, v - .3, v + .3, 0, 5.2, '#a8302a', fixParts); box(s, -.45, .45, v - .45, v + .45, 0, .5, '#8a8a84', fixParts);}
    box(s, -.4, .4, -wv - .6, wv + .6, 4.6, 5.2, '#a8302a', fixParts); box(s, -1.0, 1.0, -wv - 1.4, wv + 1.4, 5.2, 5.55, '#4a4f55', fixParts); box(s, -.7, .7, -wv - 1.0, wv + 1.0, 5.55, 5.85, '#4a4f55', fixParts);
    box(s, -.9, .9, -wv - 1.3, -wv - .9, 5.55, 6.1, '#4a4f55', fixParts); box(s, -.9, .9, wv + .9, wv + 1.3, 5.55, 6.1, '#4a4f55', fixParts);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#a8302a'; q.fillRect(0, 0, 512, 160); q.strokeStyle = '#e6c25a'; q.lineWidth = 8; q.strokeRect(10, 10, 492, 140);
    q.fillStyle = '#f2cd5c'; q.font = `bold 104px ${KAI}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('曾厝垵', 256, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25, roughness: .5, side: THREE.DoubleSide}); m.userData.noToy = true;
    for (const d of [-.42, .42]) {const me = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), m); const [x, z] = W(s + d, 0); me.position.set(x, ground(x, z) + 4.2, z); me.rotation.y = yawAt(s, d < 0 ? -1 : 1, 0); FIX.add(me);}
    for (const v of [-wv, wv]) blkR(s, -.35, .35, v - .35, v + .35, 5);}

  // ===== 2. 烧烤店「阿海烧烤」（打工员工位；用户：「烤串要有专门的店铺」；店名虚构通用，不用真品牌）=====
  //   单层小店：开间 6.4 米、进深 7.5 米，门楣红底白字灯箱；临街明档一条长炭烤炉（炭火发光、冒烟、架上摆串）+ 玻璃生串冷柜 + 沙茶酱罐；
  //   店里三张矮桌、塑料凳，后墙中文菜单灯箱；门口一排灯泡串。白天（17:00 前、22:30 后）卷帘拉下一半、炉子不亮、没客人
  let bbq = null; const BULB = [], STRS = [];   // STRS：[一端, 另一端, 下垂量]，下面统一画电线 + 灯泡
  // 从南口往北找第一块放得下的空地
  for (let s = LEN - 14; s > 12 && !bbq; s -= 1) for (const sg of [1, -1]) {if (bbq) break; const v0 = sg * 2.5, v1 = sg * 10.2; if (!clear(s, -3.4, 3.4, Math.min(v0, v1), Math.max(v0, v1))) continue; bbq = {s, sg};}
  const OPENG = new THREE.Group(); OPENG.name = 'bbq_open';   // 开张才有的：炭火、烟、坐着的客人、灯泡亮
  let shutter = null, smoke = [];
  if (bbq) {const {s, sg} = bbq, V = v => sg * v, A0 = -3.2, A1 = 3.2, F = 2.5, BK = 10, H = 3.6, WALL = '#ece6da'; detailShopS=s;
    // 墙、顶、地
    box(s, A0, A0 + .2, V(F), V(BK), 0, H, WALL, fixParts); box(s, A1 - .2, A1, V(F), V(BK), 0, H, WALL, fixParts);
    box(s, A0, A1, Math.min(V(BK - .2), V(BK)), Math.max(V(BK - .2), V(BK)), 0, H, WALL, fixParts);
    box(s, A0 - .1, A1 + .1, Math.min(V(F - .1), V(BK)), Math.max(V(F - .1), V(BK)), H, H + .15, '#8a8f94', fixParts);
    box(s, A0 + .2, A1 - .2, Math.min(V(F), V(BK)), Math.max(V(F), V(BK)), -.03, .02, '#9a958c', fixParts);
    box(s, A0, A1, Math.min(V(F), V(F + .25)), Math.max(V(F), V(F + .25)), 2.85, H, WALL, fixParts);   // 门楣墙
    // 门楣灯箱：红底白字「阿海烧烤」
    {const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const q = c.getContext('2d'); q.fillStyle = '#c8261f'; q.fillRect(0, 0, 1024, 192); q.fillStyle = '#ffffff'; q.font = `bold 120px ${HEI}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('阿海烧烤', 430, 96);
      q.fillStyle = '#ffd86a'; q.font = `bold 40px ${HEI}`; q.fillText('沙茶烤肉 · 烤生蚝', 850, 66); q.fillText('宵夜 · 啤酒', 850, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .7, roughness: .5, side: THREE.DoubleSide}); m.userData.noToy = true; signs.push(m);
      const me = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.0), m); const [x, z] = W(s, V(F - .12)); me.position.set(x, ground(x, z) + 3.15, z); me.rotation.y = yawAt(s, 0, -sg); me.name='bbq_sign_legacy'; FIX.add(me);
      box(s, A0, A1, Math.min(V(F - .1), V(F)), Math.max(V(F - .1), V(F)), 2.62, 3.68, '#3a3a3a', fixParts);}
    // 明档：长条炭烤炉（a -2.9 ~ 0.3）+ 玻璃生串冷柜（a 0.6 ~ 2.2）；2.2 ~ 3.0 留进店的口子
    const G0 = -2.9, G1 = .3, GV0 = F + .2, GV1 = F + .85;
    box(s, G0, G1, Math.min(V(GV0), V(GV1)), Math.max(V(GV0), V(GV1)), 0, .9, '#3a3d42', fixParts); box(s, G0 + .05, G1 - .05, Math.min(V(GV0 + .05), V(GV1 - .05)), Math.max(V(GV0 + .05), V(GV1 - .05)), .9, .95, '#1d1e20', fixParts);
    box(s, G0 + .1, G1 - .1, Math.min(V(GV0 + .1), V(GV1 - .1)), Math.max(V(GV0 + .1), V(GV1 - .1)), .95, .99, '#ff6a20', lit);   // 炭火（开张才亮，lit 网格放 OPENG）
    for (let i = 0; i < 20; i++) box(s, G0 + .15 + i * .15, G0 + .19 + i * .15, Math.min(V(GV0 + .05), V(GV1 - .05)), Math.max(V(GV0 + .05), V(GV1 - .05)), 1.0, 1.03, ['#8a4a2a', '#b05a30', '#e8e0d0', '#6b3a2a'][i % 4], fixParts);   // 架上的串、生蚝
    box(s, .6, 2.2, Math.min(V(GV0), V(GV1)), Math.max(V(GV0), V(GV1)), 0, .75, '#dfe3e6', fixParts); box(s, .62, 2.18, Math.min(V(GV0 + .02), V(GV1 - .02)), Math.max(V(GV0 + .02), V(GV1 - .02)), .75, 1.15, '#cfe8f0', fixParts);   // 冷柜 + 玻璃罩
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) box(s, .7 + i * .16, .78 + i * .16, Math.min(V(GV0 + .1 + r * .17), V(GV0 + .2 + r * .17)), Math.max(V(GV0 + .1 + r * .17), V(GV0 + .2 + r * .17)), .78, .82, ['#b8503a', '#e8c9a0', '#7a3a2a', '#d6a06a'][(i + r) % 4], fixParts);   // 柜里一排排生串
    for (let i = 0; i < 3; i++) {const gm = new THREE.CylinderGeometry(.09, .09, .18, 10).toNonIndexed(); const [x, z] = W(s + G1 - .2 - i * .25, V(GV1 + .12)); gm.translate(x, ground(x, z) + 1.04, z); fixParts.push(paint(gm, ['#9a4a1e', '#b8602a', '#7a3a18'][i]));}   // 沙茶酱罐
    // 店里：三张矮桌 + 塑料凳，后墙菜单灯箱
    const tables = [[-1.9, 6.4], [1.2, 6.4], [-.4, 8.6]];
    for (const [ta, tv] of tables) {box(s, ta - .45, ta + .45, Math.min(V(tv - .35), V(tv + .35)), Math.max(V(tv - .35), V(tv + .35)), .55, .6, '#d9c7a2', fixParts); box(s, ta - .04, ta + .04, V(tv) - .04, V(tv) + .04, 0, .55, '#8a8f94', fixParts);
      for (const [da, dv] of [[-.7, 0], [.7, 0], [0, -.6], [0, .6]]) {const sa = ta + da, sv = tv + dv; box(s, sa - .15, sa + .15, Math.min(V(sv - .15), V(sv + .15)), Math.max(V(sv - .15), V(sv + .15)), .3, .34, ['#3f6fd8', '#d63a30'][(Math.round(sa * 3) & 1)], fixParts); box(s, sa - .12, sa + .12, Math.min(V(sv - .12), V(sv + .12)), Math.max(V(sv - .12), V(sv + .12)), 0, .3, ['#2f58c0', '#b8302a'][(Math.round(sa * 3) & 1)], fixParts);}}
    {const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const q = c.getContext('2d'); q.fillStyle = '#1e1a16'; q.fillRect(0, 0, 1024, 384); q.fillStyle = '#ffcf6a'; q.font = `bold 56px ${HEI}`; q.fillText('菜单', 40, 70);
      const M_ = [['沙茶里脊串', '6 元'], ['羊肉串', '5 元'], ['鸡翅', '8 元'], ['烤生蚝', '8 元 / 只'], ['烤鱿鱼', '15 元'], ['烤韭菜', '3 元'], ['烤馒头片', '3 元'], ['啤酒', '8 元']];
      q.font = `bold 40px ${HEI}`; M_.forEach(([n, p_], i) => {const x = 40 + (i % 2) * 500, y = 140 + Math.floor(i / 2) * 62; q.fillStyle = '#ffffff'; q.fillText(n, x, y); q.fillStyle = '#ff7a4a'; q.fillText(p_, x + 300, y);});
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .5}); m.userData.noToy = true; signs.push(m);
      const me = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), m); const [x, z] = W(s, V(BK - .23)); me.position.set(x, ground(x, z) + 2.1, z); me.rotation.y = yawAt(s, 0, -sg); me.name='bbq_menu_legacy'; FIX.add(me);}
    // 卷帘门：白天拉下一半（门洞上半截），开张时收起
    {const gm = new THREE.BoxGeometry(6.0, 1.5, .06).toNonIndexed(); const m = new THREE.MeshStandardMaterial({color: '#a9aeb2', roughness: .5, metalness: .3}); m.userData.noToy = true;
      shutter = new THREE.Mesh(gm, m); const [x, z] = W(s, V(F + .05)); shutter.position.set(x, ground(x, z) + 2.1, z); shutter.rotation.y = yawAt(s, 1, 0) - PI / 2; FIX.add(shutter);
      for (let k = 0; k < 8; k++) {const ln = new THREE.Mesh(new THREE.BoxGeometry(6.0, .02, .08), new THREE.MeshStandardMaterial({color: '#8a8f94'})); ln.position.set(0, -.7 + k * .2, 0); shutter.add(ln);}}
    // 炉上的烟：几团半透明灰白，慢慢往上飘（开张才有）
    {const sm = new THREE.MeshStandardMaterial({color: '#e8e6e2', transparent: true, opacity: .10, depthWrite: false, roughness: 1}); sm.userData.noToy = true;
      for (let i = 0; i < 6; i++) {const me = new THREE.Mesh(new THREE.SphereGeometry(.35 + (i % 3) * .12, 8, 6), sm); const [x, z] = W(s + G0 + .5 + (i % 3) * 1.1, V((GV0 + GV1) / 2)); me.userData.base = [x, ground(x, z) + 1.4, z, i * 1.7]; me.position.set(...me.userData.base.slice(0, 3)); OPENG.add(me); smoke.push(me);}}
    // 店里、炉前两盏暖光（开张才亮）：日光灯管 + 炭火照亮门口排队的人
    {const [x1, z1] = W(s, V(6.5)), [x2, z2] = W(s - 1.2, V(1.0)); const L1 = new THREE.PointLight('#ffe2b0', 16, 13, 1.4), L2 = new THREE.PointLight('#ffb468', 12, 11, 1.5); L1.position.set(x1, ground(x1, z1) + 3.2, z1); L2.position.set(x2, ground(x2, z2) + 2.6, z2); OPENG.add(L1, L2);
      for (let k = 0; k < 2; k++) {const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, .05, .08), new THREE.MeshStandardMaterial({color: '#fff', emissive: '#fff6e0', emissiveIntensity: 1.2})); const [x, z] = W(s - 1.2 + k * 2.4, V(6.5)); t.position.set(x, ground(x, z) + 3.5, z); t.rotation.y = yawAt(s, 1, 0) - PI / 2; OPENG.add(t);}}
    // 门口灯泡串（亮）
    {const [x0, z0] = W(s + A0 + .1, V(F - .15)), [x1, z1] = W(s + A1 - .1, V(F - .15)); STRS.push([[x0, ground(x0, z0) + 2.85, z0], [x1, ground(x1, z1) + 2.85, z1], .14]);}   // 门口一串
    // 坐着吃宵夜的人（开张才有）
    {const FKb = makeFolk(THREE), sitters = []; tables.forEach(([ta, tv], k) => {for (const [da, dv, fu, fv] of [[-.7, 0, 1, 0], [.7, 0, -1, 0], [0, .6, 0, -1]]) {if ((k + da) % 2 === 0 && k === 2) continue; const [x, z] = W(s + ta + da, V(tv + dv)); sitters.push({x, y: ground(x, z), z, ry: yawAt(s, fu, sg * fv), v: 300 + k * 3 + Math.round(da)});}});
      FKb.crowd(OPENG, sitters, 'sit');}
    // 碰撞：两侧墙、后墙、门楣以下的墙垛、炉子、冷柜、桌子
    blkR(s, A0, A0 + .25, Math.min(V(F), V(BK)), Math.max(V(F), V(BK)), 3.6); blkR(s, A1 - .25, A1, Math.min(V(F), V(BK)), Math.max(V(F), V(BK)), 3.6); blkR(s, A0, A1, Math.min(V(BK - .25), V(BK)), Math.max(V(BK - .25), V(BK)), 3.6);
    blkR(s, G0, G1, Math.min(V(GV0), V(GV1)), Math.max(V(GV0), V(GV1)), 1.0); blkR(s, .6, 2.2, Math.min(V(GV0), V(GV1)), Math.max(V(GV0), V(GV1)), 1.2);
    for (const [ta, tv] of tables) blkR(s, ta - .5, ta + .5, Math.min(V(tv - .4), V(tv + .4)), Math.max(V(tv - .4), V(tv + .4)), .7);}
  OPENG.visible = false;
  // ===== 3. 两侧摊位：推车 / 帐篷轮流，每 4.5 米一个 =====
  const stalls = [], STALLC = ['#c8342a', '#2f6fb8', '#e8a33d', '#3f8f45', '#7a4a8a', '#d86f97'];
  let fi = 0;
  for (let s = 10; s < LEN - 6; s += 4.5) for (const sg of [1, -1]) {
    if (bbq && Math.abs(s - bbq.s) < 5.6 && sg === bbq.sg) continue;   // 让开烧烤店
    const v0 = sg * 2.5, v1 = sg * 4.0; if (!clear(s, -1.2, 1.2, Math.min(v0, v1), Math.max(v0, v1))) continue;
    const V = v => sg * v, kind = (stalls.length + (sg > 0 ? 0 : 1)) % 2, c = STALLC[stalls.length % STALLC.length], food = FOODS[fi++ % FOODS.length];
    if (kind === 0) {   // 推车：柜身、不锈钢台面、两个轮子、四根杆撑的小雨篷
      box(s, -1.0, 1.0, V(2.7), V(3.5), .25, 1.0, c); box(s, -1.05, 1.05, V(2.65), V(3.55), 1.0, 1.04, '#d8dde0');
      for (const a of [-.75, .75]) box(s, a - .05, a + .05, V(3.45), V(3.55), 0, .35, '#222');
      for (const a of [-1, 1]) for (const v of [2.7, 3.5]) box(s, a - .03, a + .03, V(v) - .03, V(v) + .03, 1.04, 2.3, '#bfc4c8');
      box(s, -1.15, 1.15, V(2.55), V(3.65), 2.3, 2.36, c);
    } else {            // 帐篷：白顶四脚帐 + 折叠桌
      for (const a of [-1.2, 1.2]) for (const v of [2.5, 4.0]) box(s, a - .03, a + .03, V(v) - .03, V(v) + .03, 0, 2.4, '#d0d4d7');
      box(s, -1.3, 1.3, V(2.4), V(4.1), 2.4, 2.48, '#f4f2ec'); box(s, -1.3, 1.3, V(2.4), V(2.45), 2.2, 2.4, c);
      box(s, -1.0, 1.0, V(2.7), V(3.4), .72, .76, '#f0ece4'); for (const a of [-.9, .9]) box(s, a - .03, a + .03, V(2.75), V(3.35), 0, .72, '#9aa1a8');
    }
    for (let k = 0; k < 4; k++) box(s, -.8 + k * .45, -.5 + k * .45, V(2.85), V(3.25), 1.04 - (kind ? .28 : 0), 1.12 - (kind ? .28 : 0), ['#e8c9a0', '#c0392b', '#f1e3c4', '#6b3a2a'][(k + stalls.length) % 4]);   // 台面上的吃食
    signAt(G, s, 0, V(2.48), 1.85, yawAt(s, 0, -sg), food, c, '#fff8e0');
    blkR(s, -1.15, 1.15, Math.min(V(2.55), V(3.6)), Math.max(V(2.55), V(3.6)), 1.2);
    stalls.push({s, sg, food});}

  // ===== 4. 串灯（总策划 12-04 验收意见：要画电线、下垂成弧，灯泡小、暖黄、光晕小）=====
  //   一根根电线横拉在摊棚檐下（顺着巷子，每 5 米一个挂点）和过巷子（每 10 米一根）；灯泡直径 7 厘米、间距 40 厘米、#FFC46B，
  //   发光只比泛光门槛高一点（光晕只有灯泡周围一圈），白天不亮
  for (const sg of [1, -1]) for (let s = 8; s + 5 < LEN - 4; s += 5) {const [x0, z0] = W(s, sg * 2.45), [x1, z1] = W(s + 5, sg * 2.45); STRS.push([[x0, ground(x0, z0) + 2.6, z0], [x1, ground(x1, z1) + 2.6, z1], .18]);}
  for (let s = 12; s < LEN - 6; s += 10) {const [x0, z0] = W(s, -2.6), [x1, z1] = W(s + 2.5, 2.6); STRS.push([[x0, ground(x0, z0) + 3.7, z0], [x1, ground(x1, z1) + 3.7, z1], .45]);}
  const WIRE = [];
  for (const [A, B_, sag] of STRS) {const L = Math.hypot(B_[0] - A[0], B_[2] - A[2]), n = Math.max(2, Math.round(L / .2)), P_ = [];
    for (let i = 0; i <= n; i++) {const t = i / n; P_.push([A[0] + (B_[0] - A[0]) * t, A[1] + (B_[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B_[2] - A[2]) * t]);}
    for (let i = 0; i < n; i++) WIRE.push(...P_[i], ...P_[i + 1]);
    const nb = Math.max(1, Math.round(L / .4)); for (let i = 1; i < nb; i++) {const t = i / nb; BULB.push([A[0] + (B_[0] - A[0]) * t, A[1] + (B_[1] - A[1]) * t - sag * 4 * t * (1 - t) - .05, A[2] + (B_[2] - A[2]) * t]);}}
  {const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(WIRE, 3)); const wm = new THREE.LineBasicMaterial({color: '#1c1c1c'}); FIX.add(new THREE.LineSegments(gw, wm));}   // 电线白天也挂着
  const bulbM = new THREE.MeshStandardMaterial({color: '#4a3a22', emissive: '#ffc46b', emissiveIntensity: 0, roughness: .3}); bulbM.userData.noToy = true;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 8, 6), bulbM, BULB.length); {const m4 = new THREE.Matrix4(); BULB.forEach(([x, y, z], i) => {m4.makeTranslation(x, y, z); bulbs.setMatrixAt(i, m4);});} FIX.add(bulbs);

  // ===== 5. 合并、暖光 =====
  const vc = () => {const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6}); m.userData.noToy = true; return m;};
  if (parts.length) {const me = new THREE.Mesh(mergeGeometries(parts), vc()); me.castShadow = true; me.receiveShadow = true;
    G.add(me);}
  if (fixParts.length) {const me = new THREE.Mesh(mergeGeometries(fixParts), vc()); me.castShadow = true; me.receiveShadow = true; FIX.add(me);}
  if (lit.length) {const m = new THREE.MeshStandardMaterial({color: '#ff7a2a', emissive: '#ff5a10', emissiveIntensity: 1.4}); m.userData.noToy = true; G.add(new THREE.Mesh(mergeGeometries(lit), m));}
  const LTS = []; for (let s = 25; s < LEN - 10; s += 55) {const [x, z] = W(s, 0); const L = new THREE.PointLight('#ffb866', 0, 22, 1.6); L.position.set(x, ground(x, z) + 3.2, z); G.add(L); LTS.push(L);}
  scene.add(G); scene.add(FIX); scene.add(OPENG);

  // ===== 6. 夜里的人：每个摊子前站一两个，巷子里零星几个 =====
  const FK = makeFolk(THREE), crowd = [];
  stalls.forEach((st, i) => {const n = 1 + (i % 2); for (let k = 0; k < n; k++) {const [x, z] = W(st.s - .5 + k * .9, st.sg * 1.6); crowd.push({x, y: ground(x, z), z, ry: yawAt(st.s, 0, st.sg), v: i * 3 + k});}});
  if(ctx.streetRhythm?.old) for (let s = 15; s < LEN - 10; s += 7) {const [x, z] = W(s, ((s * 7) % 3 - 1) * .7); crowd.push({x, y: ground(x, z), z, ry: yawAt(s, (s % 2) ? 1 : -1, 0), v: 200 + s});}
  if (crowd.length) {const cg = new THREE.Group(); FK.crowd(cg, crowd, 'stand'); G.add(cg);}

  // ===== 7. 碰撞（摊子、牌坊、烤串摊）=====
  for (const {cs, h} of coll) {const xs = cs.map(q => q[0]), zs = cs.map(q => q[1]), y0 = ground(xs[0], zs[0]); const o = {p: cs, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: y0 - 1, y1: y0 + h};
    if (ctx.addColl) ctx.addColl(o); else (ctx.colliders = ctx.colliders || []).push(o);}

  // ===== 8. 出摊时间：17:00–22:30 摊子出来、灯亮；白天只剩牌坊和烤串摊架子（挂「17:00 出摊」）=====
  const mday = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : null; if (c == null) return null; return ((c % 1440) + 1440) % 1440;};
  const isOpen = () => {const m = mday(); return m == null ? false : m >= OPEN && m < CLOSE;};
  let tk = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {tk -= dt || 0; if (tk > 0) return; tk = .5; const P_ = ctx.camera && ctx.camera.position; if (!P_) return;
    const [cx, cz] = W(LEN / 2, 0), d = Math.hypot(P_.x - cx, P_.z - cz), open = isOpen(), near = d < 700;
    G.visible = near && open; FIX.visible = near; OPENG.visible = near && open; if (shutter) shutter.visible = !open;   // 白天卷帘拉下一半、炉子不亮、没客人
    const night = ctx.tod ? ctx.tod.night : (mday() != null && (mday() > 18 * 60 + 30 || mday() < 6 * 60) ? 1 : 0);
    for (const L of LTS) L.intensity = open && d < 120 ? 8 * Math.max(.3, night) : 0;
    for (const m of signs) m.emissiveIntensity = .35 + .9 * night; bulbM.emissiveIntensity = open ? .2 + .55 * night : 0;});   // 暖黄小亮点：只比泛光门槛高一点

  {let tt = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {if (!OPENG.visible || !smoke.length) return; tt += dt || 0; for (const me of smoke) {const [x, y, z, ph] = me.userData.base, k = ((tt * .35 + ph) % 2.4) / 2.4; me.position.set(x + Math.sin(tt + ph) * .055, y + k * .7, z); me.scale.setScalar(.45 + k * .35); me.material.opacity = .10 * (1 - k);}});}
  // ===== 9. 给打工框架的点位（阿海烧烤）=====
  let out = {name: '曾厝垵夜市', hours: [OPEN, CLOSE], stalls: stalls.length, bulbs: BULB.length, open: isOpen, group: G};
  if (bbq) {const {s, sg} = bbq, pt = (a, v, fu, fv) => {const [x, z] = W(s + a, v); return {x: +x.toFixed(2), z: +z.toFixed(2), y: +ground(x, z).toFixed(2), yaw: +yawAt(s, fu, fv).toFixed(3)};};
    const st = pt(-1.3, sg * 3.85, 0, -sg), [cpx, cpz] = W(s - 1.3, sg * 5.0), [clx, clz] = W(s - 1.0, -sg * 2.5);   // 员工位：烤炉后面朝街；镜头从炉后往外看
    out = Object.assign(out, {stations: {bbq: st}, cam: {pos: {x: +cpx.toFixed(2), y: +(ground(cpx, cpz) + 1.75).toFixed(2), z: +cpz.toFixed(2)}, look: {x: +clx.toFixed(2), y: +(ground(clx, clz) + 1.15).toFixed(2), z: +clz.toFixed(2)}},
      counter: pt(-1.3, sg * 2.85, 0, sg), queue: [pt(-1.3, sg * 1.6, 0, sg), ...[1, 2, 3, 4].map(k => pt(-1.3 - 1.2 * k, sg * .6, 1, 0))], shop: '阿海烧烤'});   // 第一个站炉前，后面顺着巷子排
    (async () => {for (let n = 0; n < 240 && !(ctx.work && ctx.work.setStation); n++) await new Promise(r => setTimeout(r, 500)); try {ctx.work && ctx.work.setStation && ctx.work.setStation('stall', out.stations.bbq);} catch (e) {}})();}
  if(bbq){const p=at(bbq.s),[x,z]=W(bbq.s,0);makeShopDetails(ctx,'bbq',FIX,{position:[x,ground(x,z),z],yaw:Math.atan2(-p.tz,p.tx),sg:bbq.sg});}
  ctx.workShops = ctx.workShops || {}; ctx.workShops.nightmarket = out;
  console.log('曾厝垵夜市', {stalls: stalls.length, bulbs: BULB.length, bbq: !!bbq, crowd: crowd.length});
  return out;
}
