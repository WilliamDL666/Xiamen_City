import {freePix} from './freepix.js?v=1012';
import {refinedHome, accent} from './residence_finish.js?v=1012';
// ---------- 中海·国贸上城 3 号楼 1802（生图建模 · 房地产一期 ②，2026-12-10）----------
// 现实：中海·国贸上城在思明区洪文、双十中学枋湖校区旁，地铁 2 号线沿线，精装三房 110 ㎡ 左右挂 485～556 万（方案见 docs/会话笔记/房地产-一期方案.md）
// 游戏地图（map.json）的小区名在 (6974, −4582)，这里原来只有几块 8～16 米的粗楼块：用 city.hideAt 藏掉，自己盖一栋 30 层板式高层
// 户型照吉屋网「中海国贸上城 D 户型 110 ㎡」开发商户型图（东西镜像）：南面次卧、客厅落地窗、主卧，北面儿童房、餐厅、玄关、厨房；v687 重排
// 一梯两户 + 中间核心筒（电梯厅），入户门开在北面开放连廊上，两头南角缩进做空调位，外墙米灰色真石漆 + 深灰铝窗框（没找到实景照片，按同年代国贸 / 中海高层的常见样子）
// 1802 室内（home_flat.js 搭，户型 home_plans.js PLANS.shangcheng）：浅灰木地板、白墙、软包床头、布艺沙发、餐桌吊灯、封闭厨房、主卧带卫生间、公卫干湿分离
// 进出：楼北面大堂门按 F「坐电梯」（过场）到 18 楼电梯厅；电梯口按 F 下楼
import {makeFlat, makeWinLights, makeYardLights, FURN, makeWarp, OLDHOME, OLDLOOK} from './home_flat.js?v=1012';
import {sharedUI} from './mall_act.js?v=1012';

export const SITE = {x: 6962, z: -4584, a: 0};   // 楼的西南角（缩进的空调位不算，北面那排房间的西南角）；a = 0：南面是客厅落地窗
const FH = OLDHOME ? 3.0 : 3.15, BASE = .6, NF = 30, FL = 17, UW = 11.6, DU = 8.6, DC = 10.0, CU = [11.6, 15.6], L = 2 * UW + 4.0, NW = 1.2, NE = 10.6, NV = 6.0, WK = 7.4;
// 层高、勒脚、层数、1802 在第 18 层（下标 17）、一户宽、一户深、核心筒 / 连廊外沿、核心筒、楼长；南面那排房间 u NW..NE（两头缩进到 v NV）；连廊 u WK..UW、v DU..DC

// 生图建模 12-12 房子放大 ×1.3（总策划）：层高 3.0 → 3.15（室内净高 2.95），平面墙线 × 1.3，家具不放大。
// W：室内墙线（R 0.5，家具贴墙）；WS：楼外壳只认外轮廓线、R 1.5（空调位、连廊栏板这些离外墙一两米的东西跟着外墙走）
const KX = 1.3, LUI = [0, 1.2, 2.8, 4.0, 7.4, 8.6, 9.0, 10.6, 11.6, 15.6], LUS = [0, 1.2, 7.4, 10.6, 11.6, 15.6];
const sym = a => [...new Set([...a, ...a.map(x => +(L - x).toFixed(2))])];
const W = makeWarp(KX, sym(LUI), [0, 3.6, 4.1, 6.0, 8.6, 10.0]), WS = makeWarp(KX, sym(LUS), [0, 6.0, 8.6, 10.0], 1.5);
const L1 = W.u(L), DC1 = W.v(DC), DU1 = W.v(DU), UW1 = W.u(UW), CU1 = CU.map(W.u), NV1 = W.v(NV);

export function makeShangcheng(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  {const [hx, hz] = L2W(L1 / 2, DC1 / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(hx, hz, 34); else (ctx.cityHide = ctx.cityHide || []).push({x: hx, z: hz, r: 34});}
  const g0 = ctx.ground(...L2W(L1 / 2, DC1 / 2)), Y18 = g0 + BASE + FL * FH, TOP = BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 外立面：一层一条贴图（u 用米），米灰真石漆 + 竖向分缝，深灰窗框，楼板处一道深色腰线 ----
  const PX = 64;
  const strip = (wins, len = L1) => {const c = document.createElement('canvas'); c.width = Math.round(len * PX); c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#d9d3c7'; q.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 400; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '90,80,70' : '255,255,255'},${Math.random() * .06})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 6, 6);}
    q.fillStyle = 'rgba(120,110,95,.25)'; for (let x = 0; x < c.width; x += 1.2 * PX) q.fillRect(x, 0, 1.5, c.height);
    q.fillStyle = '#b3ab9e'; q.fillRect(0, c.height - .3 * PX, c.width, .3 * PX); q.fillStyle = 'rgba(0,0,0,.15)'; q.fillRect(0, c.height - .31 * PX, c.width, 2);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      if (k === 'door') {q.fillStyle = '#5a5e62'; q.fillRect(x0, t0, x1 - x0, t1 - t0); q.strokeStyle = '#3a3e42'; q.lineWidth = 4; q.strokeRect(x0 + 6, t0 + 6, x1 - x0 - 12, t1 - t0 - 12); continue;}
      const gr = q.createLinearGradient(x0, t0, x1, t1); gr.addColorStop(0, k === 'frost' ? '#c4ccd0' : '#5d6a74'); gr.addColorStop(1, k === 'frost' ? '#aab4b8' : '#3c474f'); q.fillStyle = gr; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(190,210,225,.18)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .4, t0); q.lineTo(x0 + (x1 - x0) * .62, t0); q.lineTo(x0 + (x1 - x0) * .22, t1); q.fill();}
      q.strokeStyle = '#4a4e52'; q.lineWidth = 5; q.strokeRect(x0, t0, x1 - x0, t1 - t0); const n = Math.max(1, Math.round((b - a) / 1.1)); q.lineWidth = 3; for (let i = 1; i < n; i++) {const x = x0 + (x1 - x0) * i / n; q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();}
      if (k === 'win' && y0 > .3) {q.beginPath(); q.moveTo(x0, t1 - .9 * PX + y0 * PX); q.lineTo(x1, t1 - .9 * PX + y0 * PX); q.stroke();}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(PX / c.width, 1 / FH); t.anisotropy = 4; return freePix(t, '小区外墙');};
  const mir = w => w.flatMap(x => [x, [L - x[1], L - x[0], x[2], x[3], x[4]]]);
  // 南面：次卧窗、客厅落地窗、主卧窗；北面：儿童房、餐厅窗，连廊里的入户门、厨房窗，核心筒电梯厅窗；山墙：儿童房侧窗（贴图 u = v）
  const southW0 = mir([[1.6, 3.6, .6, 2.4, 'win'], [4.4, 7.0, .05, 2.55, 'glass'], [7.8, 10.2, .6, 2.4, 'win']]).concat([[13.0, 14.2, 1.4, 2.3, 'frost']]);
  const northU0 = mir([[.6, 2.8, 1.0, 2.3, 'win'], [4.4, 7.0, .9, 2.4, 'win'], [7.8, 8.7, 0, 2.2, 'door'], [9.6, 11.2, 1.0, 2.2, 'win']]), northC0 = [[12.4, 14.8, .9, 2.4, 'stair']];
  const endWin0 = [[6.4, 8.2, .6, 2.5, 'win']];
  const southW = southW0.map(o => W.op(o, 'u')), northU = northU0.map(o => W.op(o, 'u')), northC = northC0.map(o => W.op(o, 'u')), endWin = endWin0.map(o => W.op(o, 'v'));
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(southW)}), northM = MAT({map: strip(northU.concat(northC))}), endM = MAT({map: strip(endWin, DC1)}), plainM = MAT({map: strip([])});
  const roofM = MAT({color: '#a8a39a'}), paintM = MAT({color: '#ecebe6'}), baseM = MAT({color: '#8f897f'}), stoneM = MAT({color: '#b8b0a2', roughness: .7});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; shell.userData.homeShell = 'shangcheng'; scene.add(shell);
  const FAC = [endM, endM, roofM, roofM, southM, northM], FAC2 = [plainM, plainM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {[u0, u1] = WS.eu(u0, u1); [v0, v1] = WS.ev(v0, v1); const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const swap = (k, m, base = FAC) => base.map((x, i) => i === k ? m : x);
  // 一户 = 南面那排（两头缩进）+ 北面那排；核心筒在两户中间，北面伸到连廊外沿
  const unitW = (y0, y1) => [sbox(NW, NE, y0, y1, 0, NV, FAC2), sbox(0, UW, y0, y1, NV, DU)];
  const unitE = (y0, y1) => [sbox(L - NE, L - NW, y0, y1, 0, NV, FAC2), sbox(L - UW, L, y0, y1, NV, DU)];
  const y17 = BASE + FL * FH, y18 = y17 + FH;
  sbox(-.15, L + .15, 0, BASE, -.15, DC + .15, Array(6).fill(baseM));             // 勒脚
  unitW(BASE, y17); unitE(BASE, y17); sbox(CU[0], CU[1], BASE, y17, 0, DC, FAC2);   // 1～17 层
  unitE(y17, y18); sbox(CU[0], CU[1], y17, y18, 0, NV, swap(5, paintM, FAC2));      // 18 层：东户 1801、核心筒南半（电梯井）
  const ph = [...unitW(y17, y18), sbox(CU[0], CU[1], y17, y18, NV, DC, FAC2)];       //        1802 + 电梯厅占位块：室内没画 / 离得远的时候顶上
  unitW(y18, TOP); unitE(y18, TOP); sbox(CU[0], CU[1], y18, TOP, 0, DC, FAC2);      // 19～30 层
  const B = (u0, u1, y0, y1, v0, v1, m) => {[u0, u1] = WS.eu(u0, u1); [v0, v1] = WS.ev(v0, v1); const o = new T.Mesh(new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m); o.position.set((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); o.castShadow = true; shell.add(o); return o;};
  const metalM = MAT({color: '#5a5e62', roughness: .45, metalness: .5}), railM = MAT({color: '#a9c4cf', transparent: true, opacity: .35, roughness: .1, depthWrite: false}), slabM = MAT({color: '#e2ddd3'});
  // 屋顶：女儿墙、核心筒机房、水箱、两头竖向装饰框
  B(NW, NE, TOP, TOP + 1.2, 0, .2, slabM); B(L - NE, L - NW, TOP, TOP + 1.2, 0, .2, slabM); B(0, UW, TOP, TOP + 1.2, DU - .2, DU, slabM); B(L - UW, L, TOP, TOP + 1.2, DU - .2, DU, slabM);
  B(0, .2, TOP, TOP + 1.2, NV, DU, slabM); B(L - .2, L, TOP, TOP + 1.2, NV, DU, slabM); B(NW, NW + .2, TOP, TOP + 1.2, 0, NV, slabM); B(L - NW - .2, L - NW, TOP, TOP + 1.2, 0, NV, slabM);
  B(CU[0] - .4, CU[1] + .4, TOP, TOP + 4.2, 2.0, 8.6, MAT({map: strip([])})); B(CU[0] - .8, CU[1] + .8, TOP + 4.2, TOP + 4.5, 1.6, 9.0, slabM);
  for (const u of [5, L - 5]) {B(u - 1.2, u + 1.2, TOP, TOP + .3, 3, 6, roofM); const t = new T.Mesh(new T.CylinderGeometry(.9, .9, 2.2, 16), MAT({color: '#d8dcd8'})); t.position.set(WS.u(u), TOP + 1.4, -WS.v(4.5)); shell.add(t);}
  for (const [a, b] of [[-.3, .3], [L - .3, L + .3]]) B(a, b, TOP - 6, TOP + 2.4, NV - .3, DU + .3, slabM);
  // 每层：北面开放连廊（楼板 + 玻璃栏板 + 扶手），南面两头缩进处的空调机位（百叶）
  const louM = MAT({map: (() => {const [c, q] = ctx.cv(64, 64); q.fillStyle = '#6e7276'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#4a4e52'; for (let y = 4; y < 64; y += 8) q.fillRect(0, y, 64, 3); const t = ctx.ctex(c, true); return t;})()});
  for (let f = 0; f < NF; f++) {const yb = BASE + f * FH;
    for (const [a, b, end] of [[WK, UW, WK], [L - UW, L - WK, L - WK]]) {B(a, b, yb - .15, f === FL && a < CU[0] ? yb - .01 : yb + .02, DU, DC, slabM); B(a, b, yb + .02, yb + 1.1, DC - .04, DC - .02, railM); B(end - .02, end + .02, yb + .02, yb + 1.1, DU, DC, railM);
      B(a, b, yb + 1.1, yb + 1.15, DC - .08, DC + .02, metalM); B(end - .04, end + .04, yb + 1.1, yb + 1.15, DU, DC, metalM);}
    for (const [a, b] of [[NE, UW], [L - UW, L - NE], [0, NW], [L - NW, L]]) {B(a, b, yb - .12, yb + .02, NV - 1.4, NV, slabM); B(a, b, yb + .02, yb + 1.2, NV - 1.42, NV - 1.36, louM);}}
  B(WK, UW, TOP - .15, TOP, DU, DC, slabM); B(L - UW, L - WK, TOP - .15, TOP, DU, DC, slabM);
  // 北面大堂入口（核心筒）：雨棚、玻璃门、楼号牌、台阶、两个花池
  const gateM = MAT({map: (() => {const [c, q] = ctx.cv(256, 256); q.fillStyle = '#2a3440'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(200,220,230,.25)'; q.fillRect(8, 8, 116, 240); q.fillRect(132, 8, 116, 240); q.strokeStyle = '#8a8e92'; q.lineWidth = 8; q.strokeRect(4, 4, 248, 248); q.beginPath(); q.moveTo(128, 4); q.lineTo(128, 252); q.stroke();
    q.fillStyle = '#c8ccd0'; q.fillRect(110, 110, 6, 50); q.fillRect(140, 110, 6, 50); return ctx.ctex(c, true);})()});
  const signM = MAT({map: (() => {const [c, q] = ctx.cv(512, 128); q.fillStyle = '#3a3e42'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#e8d8a8'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 54px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('中海·国贸上城', 256, 50); q.font = '30px "Microsoft YaHei",sans-serif'; q.fillText('3 号楼  1～30 层', 256, 102); return ctx.ctex(c, true);})()});
  const DU0 = (CU[0] + CU[1]) / 2, DU01 = (CU1[0] + CU1[1]) / 2;
  {B(CU[0] - .4, CU[1] + .4, 0, BASE, DC, DC + 3.2, stoneM); const d = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), gateM); d.position.set(DU01, BASE + 1.3, -(DC1 + .02)); d.rotation.y = Math.PI; shell.add(d);
    B(CU[0] - .6, CU[1] + .6, BASE + 2.9, BASE + 3.1, DC, DC + 2.6, metalM); for (const u of [CU[0] - .5, CU[1] + .4]) B(u, u + .1, BASE, BASE + 2.9, DC + 2.4, DC + 2.5, metalM);
    const sg = new T.Mesh(new T.PlaneGeometry(2.8, .7), signM); sg.position.set(DU01, BASE + 3.6, -(DC1 + .03)); sg.rotation.y = Math.PI; shell.add(sg);
    for (const u of [CU[0] - 2.4, CU[1] + 1]) {B(u, u + 1.4, 0, BASE + .5, DC + .3, DC + 2.6, stoneM); const s = new T.Mesh(new T.SphereGeometry(.6, 10, 8), MAT({color: '#4f7a44'})); s.scale.set(1, .6, 1.4); s.position.set(WS.u(u) + .7, BASE + .75, -(DC1 + 1.45)); shell.add(s);}}

  // ---- 夜里窗户灯：30 层 × 两户 + 电梯厅；1802 自己那几扇（真墙外皮外一点）买了以后天黑必亮 ----
  let fl = null;
  const WL = [];
  for (let f = 0; f < NF; f++) {const yb = BASE + f * FH, push = (x, y, z, ry, w, h, k) => WL.push({x, y, z, ry, w, h, k});
    for (const [a, b, y0, y1] of southW) {const own = f === FL && b <= UW1; push((a + b) / 2, yb + (y0 + y1) / 2, own ? .12 : .03, 0, b - a - .02, y1 - y0 - .02, own ? 'own' : 'win');}
    for (const [a, b, y0, y1, k] of northU.concat(northC)) {if (k === 'door') continue; const core = k === 'stair', own = f === FL && b <= UW1, v = core ? DC1 : DU1; push((a + b) / 2, yb + (y0 + y1) / 2, -(v + (own ? .12 : .03)), Math.PI, b - a - .02, y1 - y0 - .02, core ? 'stair' : own ? 'own' : 'win');}
    for (const [a, b, y0, y1] of endWin) {const own = f === FL; push(own ? -.12 : -.03, yb + (y0 + y1) / 2, -(a + b) / 2, -Math.PI / 2, b - a - .02, y1 - y0 - .02, own ? 'own' : 'win'); push(L1 + .03, yb + (y0 + y1) / 2, -(a + b) / 2, Math.PI / 2, b - a - .02, y1 - y0 - .02, 'win');}}
  makeWinLights(ctx, shell, WL, {id: 'shangcheng', seed: 18, hide: () => {const P = ctx.__P; return !!(P && fl && fl.built() && fl.g.visible && Math.abs(P.y - Y18) < 2 && W2L(P.x, P.z)[0] < CU1[1] + 1);}});
  // 夜灯（v692）：大堂雨棚下两盏筒灯、玻璃门和楼牌夜里发光、门前两盏路灯 + 楼四角路灯、入口小路两盏矮灯
  makeYardLights(ctx, shell, [{u: DU01 - .9, v: DC1 + 1.3, y: BASE + 2.88, k: 'down'}, {u: DU01 + .9, v: DC1 + 1.3, y: BASE + 2.88, k: 'down'}, {u: DU01 - 5, v: DC1 + 4.5, k: 'post'}, {u: DU01 + 5, v: DC1 + 4.5, k: 'post'}, {u: -3, v: DC1 + 3, k: 'post'}, {u: L1 + 3, v: DC1 + 3, k: 'post'}, {u: -3, v: -4, k: 'post'}, {u: L1 + 3, v: -4, k: 'post'}, {u: DU01 - 2, v: DC1 + 6.5, k: 'garden'}, {u: DU01 + 2, v: DC1 + 6.5, k: 'garden'}], {glow: [gateM, signM]});

  // ---- 外壳碰撞：整栋楼 + 连廊挡人（1802 室内、18 楼连廊和电梯厅那一块除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + TOP + 1.5) return false; const [u, v] = W2L(x, z); if (u < -.35 || u > L1 + .35 || v < -.15 || v > DC1 + .15) return false;
    if (fl && fl.built() && fl.inside(x, z, y)) return false; return true;});

  // ---- 1802 室内 + 18 楼连廊、电梯厅 ----
  fl = makeFlat(ctx, {id: 'shangcheng', name: '中海·国贸上城 1802', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y18}, W: CU[1], D: DC, H: OLDHOME ? 2.8 : 2.95, warp: W, probe: [5.7, 2.8], mood: true, bb: [-.2, -.2, CU[1] + .1, DC + .2],
    style: {paint: '#f3f2ee', frame: '#4a4e52', door: '#cfc6b8', doorFrame: '#c6bcab', sill: '#e6e2da', wallTile: '#ebeae6', skirting: OLDLOOK ? '#e6e3dc' : '#b8ad9c', age: .012, rod: '#6a6a6a'},
    build: f => buildFlat(f)});
  function buildFlat(f) {
    const {B: b, E, Cy, Cn, floor, ceiling, wall, tiles, picture, lamp, panel, pool, curtain, addWalk, addSolid, addIA, KIT, fr} = f, H = f.H;
    const WOOD = ['#cbc2b4', '#bdb3a3', 1.2], GREY = ['#dedcd6', '#a8a59e', .6], BATH = ['#cfcdc8', '#9c9a95', .3], STONE = ['#e6e1d8', '#c9c3b8'];
    // 房间（照 D 户型镜像）：次卧 1.2–4.0 × 0–3.6，公卫 1.2–2.8 × 3.6–6.0，过道 2.8–4.0 × 3.6–6.0，儿童房 0–4.0 × 6.0–8.6，客厅 4.0–7.4 × 0–5.6，餐厅 4.0–7.4 × 5.6–8.6，
    //                     主卧 7.4–10.6 × 0–4.1，小过道 7.4–8.6 × 4.1–6.0，主卫 8.6–10.6 × 4.1–6.0，玄关 7.4–9.0 × 6.0–8.6，厨房 9.0–11.6 × 6.0–8.6；连廊 7.4–11.6 × 8.6–10.0；电梯厅 11.6–15.6 × 6.0–10.0
    const RW = [[1.2, 0, 4.0, 3.6], [2.8, 3.6, 4.0, 6.0], [0, 6.0, 4.0, 8.6], [4.0, 0, 7.4, 8.6], [7.4, 0, 10.6, 4.1], [7.4, 4.1, 8.6, 6.0], [7.4, 6.0, 9.0, 8.6]];
    for (const r of RW) floor(...r, 'wood', WOOD);
    floor(1.2, 3.6, 2.8, 6.0, 'tile', BATH); floor(8.6, 4.1, 10.6, 6.0, 'tile', BATH); floor(9.0, 6.0, UW, DU, 'tile', GREY);
    floor(WK, DU, UW, DC, 'stone', ['#cfcac0', '#aaa499']); floor(CU[0], NV, CU[1], DC, 'stone', STONE);
    ceiling(NW, 0, NE, NV); ceiling(0, NV, UW, DU); f.trough(4.0, .35, 7.4, 5.6, {w: .4});   // 客厅灯槽（质感） ceiling(CU[0], NV, CU[1], DC, '#f2f0ea', FH - .1);
    for (const r of [...RW, [1.2, 3.6, 2.8, 6.0], [8.6, 4.1, 10.6, 6.0], [9.0, 6.0, UW, DU], [WK, DU, UW, DC - .1], [CU[0], NV, CU[1], DC]]) addWalk(...r);
    // 外墙（厚 0.2，高一层 3 米）
    const ext = {t: .2, h: FH};
    wall(NW, 0, NE, 0, [[1.6, 3.6, .6, 2.4, 'win', 0, {cur: '#c8d4dc', long: true}], [4.4, 7.0, .05, 2.55, 'win', 0, {cur: '#efece4', long: true}], [7.8, 10.2, .6, 2.4, 'win', 0, {cur: '#d6cfc2', long: true}]], {...ext, out: 'S', outer: southM});
    wall(NW, 0, NW, NV, [], {...ext, out: 'W', outer: plainM}); wall(0, NV, NW, NV, [], {...ext, out: 'S', outer: southM}); wall(0, NV, 0, DU, [[6.4, 8.2, .6, 2.5, 'win', 0, {cur: '#e8c86a'}]], {...ext, out: 'W', outer: endM});
    wall(NE, 0, NE, NV, [], {...ext, out: 'E', outer: plainM}); wall(NE, NV, UW, NV, [], {...ext, out: 'S', outer: southM}); wall(UW, NV, UW, DU, [], ext);
    wall(0, DU, WK, DU, [[.6, 2.8, 1.0, 2.3, 'win'], [4.4, 7.0, .9, 2.4, 'win', 0, {cur: '#efece4'}]], {...ext, out: 'N', outer: northM});
    wall(WK, DU, UW, DU, [[7.75, 8.75, 0, 2.2, 'door'], [9.6, 11.2, 1.0, 2.2, 'win']], {...ext, out: 'N', outer: northM});
    // 内墙
    wall(1.2, 3.6, 4.0, 3.6, [[2.9, 3.8, 0, 2.1, 'door', -1]]); wall(2.8, 3.6, 2.8, NV, [[4.6, 5.4, 0, 2.1, 'door', 1]]); wall(1.2, NV, 4.0, NV, [[2.9, 3.8, 0, 2.1, 'door', 1]]);
    wall(4.0, 0, 4.0, DU, [[3.8, 5.8, 0, 2.2, 'door']]); wall(7.4, 0, 7.4, 4.1);
    wall(7.4, 4.1, NE, 4.1, [[7.5, 8.4, 0, 2.1, 'door', -1]]); wall(8.6, 4.1, 8.6, NV, [[4.4, 5.2, 0, 2.1, 'door', 1]]); wall(8.6, NV, NE, NV); wall(9.0, NV, 9.0, DU, [[6.5, 8.1, 0, f.H, 'slide', -1]]);
    // 电梯厅：南墙两部电梯，北墙窗，东墙（对着 1801 那边的连廊）
    wall(CU[0], NV, CU[1], NV, [], {t: .2, h: FH}); wall(CU[0], DC, CU[1], DC, [[12.4, 14.8, .9, 2.4, 'win']], {t: .2, h: FH, out: 'N', outer: northM}); wall(CU[1], NV, CU[1], DC, [], {t: .2, h: FH});
    // 连廊：栏杆挡人；头顶是上一层楼板（外壳里画了）
    addSolid(WK, DC - .12, UW, DC + .1); addSolid(WK - .1, DU, WK + .05, DC);
    const gm = f.glassM;
    // 墙砖：两个卫生间整面大砖、厨房灶台和水槽后面
    tiles(1.35, 3.65, 1.35, 5.95, 0, 2.4, 'E', 0); tiles(2.75, 3.65, 2.75, 5.95, 0, 2.4, 'W', 0); tiles(1.35, 5.95, 2.75, 5.95, 0, 2.4, 'S', 0); tiles(1.35, 3.65, 2.75, 3.65, 0, 2.4, 'N', 0);
    tiles(8.65, 4.15, 8.65, 5.95, 0, 2.4, 'E', 0); tiles(10.45, 4.15, 10.45, 5.95, 0, 2.4, 'W', 0); tiles(8.65, 5.95, 10.45, 5.95, 0, 2.4, 'S', 0); tiles(8.65, 4.15, 10.45, 4.15, 0, 2.4, 'N', 0);
    tiles(11.45, 6.1, 11.45, 8.45, .85, 1.5, 'W', 0); tiles(9.05, 8.45, 11.45, 8.45, .85, 1.0, 'S', 0);
    // 灯：吸顶灯、餐桌吊灯、落地灯；开关插座
    lamp(9.0, 1.9, .3); lamp(5.7, 2.6, .36); lamp(2.6, 1.8, .24); lamp(2.0, 7.3, .24); lamp(2.0, 4.8, .14); lamp(3.4, 4.8, .12); lamp(9.6, 5.05, .14); lamp(8.0, 5.0, .12); lamp(8.2, 7.4, .16); lamp(10.3, 7.3, .2); lamp(13.6, 8.0, .22); lamp(9.5, 9.3, .14);
    Cy(5.7, 7.0, .006, 1.95, H, '#3a3a3a', 6); Cn(5.7, 7.0, .26, 1.7, 1.98, f.shadeM); Cy(5.7, 7.0, .07, 1.74, 1.8, f.lampM, 10); pool(5.7, 7.0, 1.5);
    panel(7.6, 8.45, 1.35, 'S', 'sw', 3); panel(7.45, 3.6, 1.35, 'E', 'sw', 2); panel(3.95, 3.3, 1.35, 'W'); panel(4.05, 6.3, .35, 'E', 'so'); panel(7.35, 1.0, .35, 'W', 'so', 2); panel(10.45, .7, .35, 'W', 'so');
    panel(10.45, 3.3, .35, 'W', 'so'); panel(3.1, 3.55, 1.35, 'S'); panel(1.35, 2.8, .35, 'E', 'so'); panel(3.1, 6.05, 1.35, 'N'); panel(3.95, 6.5, .35, 'W', 'so'); panel(9.05, 7.8, 1.1, 'E', 'so', 2); panel(11.45, 6.9, 1.1, 'W', 'so');

    // 主卧：1.8 米软包床（床头靠东墙）、两个床头柜（台灯）、北墙整面白色衣柜、地毯、绿植、挂画
    f.rigid(10.5, 1.9, () => {
    FURN.bed(fr(10.5, 1.9, 'W'), {w: 1.8, l: 2.0, wood: '#d8d0c4', sheet: '#e8e2d8', turn: '#c9c0b0', pillow: '#f4f2ec', head: '#b9b0a4', headH: 1.15, foot: false});
    FURN.nightstand(fr(10.5, .75, 'W'), '#d8d0c4', {clock: false}); FURN.nightstand(fr(10.5, 3.05, 'W'), '#d8d0c4');
    });
    FURN.wardrobe(fr(9.45, 4.05, 'S'), {w: 2.0, h: 2.4, d: .6, c: '#ebe7df', mirror: false}); FURN.rug(fr(8.5, 1.9, 'W'), {w: 2.4, d: .9, c: '#9a8f80'}); FURN.plant(fr(7.8, .4, 'N'), 0, 0, {s: .9, pot: '#e8e4dc'});
    picture(10.49, 1.9, 1.75, 1.2, .55, 'W', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.fillStyle = '#9aa8b0'; q.beginPath(); q.moveTo(0, h * .75); q.quadraticCurveTo(w * .3, h * .4, w * .6, h * .7); q.quadraticCurveTo(w * .8, h * .85, w, h * .6); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.strokeStyle = '#3a3a3a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // 主卫：浴室柜 + 镜柜（北墙）、坐便、东南角淋浴房（玻璃隔断）、毛巾架
    FURN.vanity(fr(9.3, 5.95, 'S'), {w: .8}); FURN.mirrorCab(fr(9.3, 5.95, 'S'), {w: .7, y0: 1.15, y1: 1.85, c: '#f2f0ea'}); FURN.toilet(fr(10.45, 5.4, 'W'), {c: '#f8f8f6'});
    f.rigid(10.45, 4.15, () => {
    FURN.shower(fr(10.45, 4.6, 'W'), {curtain: null, w: .9, d: .85}); b(9.58, 9.6, 0, 2.0, 4.15, 5.05, gm); b(9.6, 10.45, 0, 2.0, 5.05, 5.07, gm); b(9.57, 9.61, 0, 2.0, 5.04, 5.08, '#8a8e90');
    }); FURN.towelRack(fr(8.65, 5.6, 'E'), {w: .45, towels: ['#d8d4cc', '#9ab0c0']});
    // 客厅：东墙电视墙（白色矮柜 + 挂墙电视）、西墙布艺沙发、茶几（功夫茶具）、地毯、落地灯、绿植、挂画；南面落地窗
    const ts = fr(7.35, 2.4, 'W'); FURN.tvStand(ts, {w: 2.0, c: '#ece9e3', h: .42, clutter: true}); b(7.29, 7.35, .95, 1.75, 1.7, 3.1, '#1a1a1c'); f.addTV(7.28, 2.4, 1.35, 1.32, .74, 'W');
    if(refinedHome) accent(fr(4.055,2.4,'E'),3.41,2.73,'#6e5140','#bcb6a9');
    FURN.sofa(fr(4.05, 2.4, 'E'), {w: 2.4, c: '#9e9a94', leg: '#2a2a2a', pil: ['#d8cbb2', '#6a7f8f']}); FURN.teaTable(fr(5.25, 2.4, 'E'), {w: 1.1, d: .6, c: '#8a6a4a', tray: true, remote: true, fruit: true});
    FURN.rug(fr(5.0, 2.4, 'E'), {w: 2.6, d: 2.0, c: '#b4aa9a'}); FURN.floorLamp(fr(4.3, .55, 'E'), 0, 0); FURN.plant(fr(7.0, .45, 'N'), 0, 0, {s: 1.25, pot: '#e8e4dc', leaf: '#3f6f3a'});
    picture(4.06, 2.4, 1.75, 1.6, .6, 'E', (q, w, h) => {q.fillStyle = '#f2efe8'; q.fillRect(0, 0, w, h); for (const [x, c] of [[.12, '#c9a87a'], [.42, '#8a9aa6'], [.7, '#d8c8b0']]) {q.fillStyle = c; q.fillRect(w * x, h * .18, w * .22, h * .64);} q.strokeStyle = '#2a2a2a'; q.lineWidth = 5; q.strokeRect(0, 0, w, h);});
    // 餐厅：六人实木餐桌 + 餐椅、北窗下餐边柜
    f.rigid(5.7, 7.0, () => {
    const dt = fr(5.7, 6.55, 'N'); FURN.table(dt, {w: 1.6, d: .9, c: '#7a5a3e', top: '#8a6a4a'}); dt.C(0, .45, .14, .75, .79, '#e8e4dc', 16); for (const [x, z] of [[-.3, .35], [0, .55], [.25, .4]]) dt.S(x, .82, z, .04, x ? '#e8892e' : '#c8402e');
    for (const [u, v, d] of [[5.3, 6.3, 'S'], [6.1, 6.3, 'S'], [5.3, 7.65, 'N'], [6.1, 7.65, 'N'], [4.65, 7.0, 'W'], [6.75, 7.0, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#6a4e36');
    });
    {const sb = fr(5.7, 8.45, 'S'); FURN.counter(sb, {w: 1.6, d: .4, h: .8, body: '#d9cfc0', top: '#cbbfae'}); sb.C(-.5, .2, .06, .8, 1.05, '#4a6a7a', 10); sb.B(.25, .55, .8, 1.0, .1, .3, '#c8a272'); sb.B(.28, .52, .82, .98, .3, .302, '#f2ece0');}
    // 玄关：鞋柜 + 拖鞋（东墙）、穿衣镜、地垫
    FURN.shoeRack(fr(8.95, 7.95, 'W'), {w: .85, c: '#e9e5dd', d: .34}); b(7.85, 8.65, 0, .01, 7.9, 8.4, '#6a645c');
    picture(7.45, 7.2, 1.6, .9, 1.1, 'E', (q, w, h) => {q.fillStyle = '#d8e0e2'; q.fillRect(0, 0, w, h); q.strokeStyle = '#c6bcab'; q.lineWidth = 10; q.strokeRect(0, 0, w, h);});
    // 次卧（南）：1.5 米床（床头靠西墙）、北墙衣柜、床头柜、绿植
    f.rigid(1.3, 1.5, () => {
    FURN.bed(fr(1.3, 1.5, 'E'), {w: 1.5, l: 2.0, wood: '#d8d0c4', sheet: '#a8b8c4', turn: '#e8eef2', head: '#c8c0b4', headH: 1.0, foot: false}); FURN.nightstand(fr(1.3, .45, 'E'), '#d8d0c4');
    });
    FURN.wardrobe(fr(2.05, 3.55, 'S'), {w: 1.5, h: 2.3, d: .55, c: '#ebe7df', mirror: false}); FURN.plant(fr(3.6, .4, 'N'), 0, 0, {s: .8, pot: '#e8e4dc'});
    // 儿童房（北）：1.5 米床（床头靠北墙）、北墙衣柜、东墙书桌椅、西窗、地毯、画
    FURN.bed(fr(1.0, 8.5, 'S'), {w: 1.5, l: 2.0, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false}); FURN.wardrobe(fr(2.85, 8.5, 'S'), {w: 2.0, h: 2.2, d: .55, c: '#ebe7df', mirror: false});
    f.rigid(3.95, 7.4, () => {const dk = fr(3.95, 7.4, 'W'); FURN.desk(dk, {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(3.2, 7.4, 'W'), 0, 0, '#d8a040');}); FURN.rug(fr(2.4, 6.4, 'N'), {w: 1.2, d: 1.0, c: '#e8c86a'});
    picture(3.95, 7.4, 1.65, .7, .45, 'W', (q, w, h) => {q.fillStyle = '#fdf6e4'; q.fillRect(0, 0, w, h); q.fillStyle = '#e86a4a'; q.beginPath(); q.arc(w * .25, h * .35, 18, 0, 6.3); q.fill(); q.fillStyle = '#4a8ad8'; q.fillRect(w * .5, h * .5, w * .35, h * .3); q.fillStyle = '#3a8a3a'; q.fillRect(0, h * .82, w, h * .18); q.strokeStyle = '#d8a040'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // 公卫：浴室柜 + 镜柜（西墙）、坐便（北墙）、西南角淋浴（玻璃隔断）、毛巾架、拖把桶
    FURN.vanity(fr(1.35, 5.3, 'E'), {w: .7}); FURN.mirrorCab(fr(1.35, 5.3, 'E'), {w: .6}); FURN.toilet(fr(2.2, 5.95, 'S'), {c: '#f8f8f6'});
    f.rigid(1.35, 3.65, () => {
    FURN.shower(fr(1.35, 4.1, 'E'), {curtain: null, w: .9, d: .8}); b(2.15, 2.17, 0, 2.0, 3.65, 4.2, gm); b(2.14, 2.18, 0, 2.0, 4.18, 4.22, '#8a8e90');
    }); FURN.towelRack(fr(2.75, 4.0, 'W'), {w: .4, towels: ['#e8d8c8']});
    FURN.mopBucket(fr(2.6, 3.7, 'N'), 0, 0);
    // 厨房：北窗下水槽台面、东墙燃气灶 + 油烟机 + 吊柜、东南角双开门冰箱、南墙洗衣机；电饭煲、调料、碗、砧板、微波炉、热水器
    f.rigid(11.45, 8.45, () => {
    const k1 = fr(9.97, 8.45, 'S'); FURN.counter(k1, {w: 1.65, d: .6, body: '#f0eeea', top: '#d4d0ca'}); FURN.sink(k1, 0, .3);
    const k2 = fr(11.45, 7.72, 'W'); FURN.counter(k2, {w: 1.45, d: .6, body: '#f0eeea', top: '#d4d0ca'}); FURN.stove(k2, 0, .3, {c: '#1e1e20'}); FURN.hood(k2, 0, {y: 1.55, w: .8, c: '#2a2a2c'});
    FURN.wallCab(fr(11.45, 7.05, 'W'), {w: .5, y0: 1.5, y1: 2.3, c: '#f0eeea'}); FURN.wallCab(fr(11.45, 8.25, 'W'), {w: .4, y0: 1.5, y1: 2.3, c: '#f0eeea'});
    FURN.fridge2(fr(11.45, 6.5, 'W'));  FURN.riceCooker(k1, -.6, .3); FURN.kettle(k2, .55, .3); FURN.condiments(k1, .6, .45); FURN.bowls(k1, -.3, .4); FURN.board(k2, -.5, .3);
    k1.B(.45, .8, .85, 1.1, .1, .4, '#2a2a2c'); b(9.1, 9.45, 1.6, 2.1, 8.15, 8.45, '#f2f2ee'); b(9.27, 9.29, 1.7, 1.75, 8.13, 8.15, '#3a8ad8');
    });
    FURN.washer(fr(9.75, 6.05, 'N'));
    // 18 楼电梯厅：两部电梯（不锈钢门、楼层显示、按钮）、消防栓箱、快递箱；连廊的门牌、地垫、盆栽
    for (const u of [12.6, 14.6]) {b(u - .5, u + .5, 0, 2.3, NV + .1, NV + .14, '#8a8e92'); b(u - .43, u + .43, 0, 2.15, NV + .14, NV + .16, '#b8bcbe'); b(u - .005, u + .005, 0, 2.15, NV + .16, NV + .17, '#6a6e72');
      picture(u, NV + .17, 2.45, .3, .16, 'N', (q, w, h) => {q.fillStyle = '#101418'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff5a3a'; q.font = `bold ${h * .7}px monospace`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('18', w / 2, h / 2);});}
    b(13.55, 13.65, 1.05, 1.35, NV + .1, NV + .13, '#c8ccce'); Cy(13.6, NV + .14, .018, 1.12, 1.14, f.lampM, 8); Cy(13.6, NV + .14, .018, 1.25, 1.27, f.lampM, 8);
    b(15.28, 15.5, .4, 1.6, 6.6, 7.6, '#b8282a'); picture(15.27, 7.1, 1.1, .9, 1.1, 'W', (q, w, h) => {q.fillStyle = '#c8302a'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2f2f2'; q.font = `bold ${w * .16}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('消火栓', w / 2, h * .25); q.fillStyle = '#9ad0e8'; q.fillRect(w * .15, h * .35, w * .7, h * .5);});
    b(15.0, 15.45, 0, .35, 8.8, 9.3, '#c8a272'); b(15.05, 15.4, .35, .55, 8.85, 9.25, '#d8b88a');
    picture(9.2, DU + .11, 1.6, .4, .2, 'N', (q, w, h) => {q.fillStyle = '#2a2e32'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8e4dc'; q.font = `bold ${h * .62}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('1802', w / 2, h / 2);});
    b(7.9, 8.6, 0, .01, DU + .15, DU + .65, '#6a645c'); FURN.plant(fr(11.4, DC - .15, 'S'), 0, 0, {s: .9, pot: '#8a8e90'});

    // 入户门（1802，北墙连廊上）：深灰色防盗门、指纹锁，合页在西边，往屋里开，按 F 开关
    const DD = f.W ? f.W.door(7.75, 8.75, 'u') : [7.75, 8.75], DV = f.W ? f.W.v(DU) : DU; const dg = new T.Group(); dg.position.set(DD[0], 0, -DV); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 280); q.fillStyle = '#5a5e62'; q.fillRect(0, 0, 128, 280); q.strokeStyle = '#3a3e42'; q.lineWidth = 3; for (const [x, y, w, h] of [[14, 16, 100, 112], [14, 146, 100, 118]]) q.strokeRect(x, y, w, h);
      q.fillStyle = '#1a1c1e'; q.fillRect(88, 126, 26, 50); q.fillStyle = '#4ab0e0'; q.fillRect(93, 136, 16, 4); q.fillStyle = '#c8ccd0'; q.fillRect(94, 150, 14, 18); return ctx.ctex(c, false);})(), roughness: .45, metalness: .3});
    dm.userData.toy = true; const leaf = new T.Mesh(new T.BoxGeometry(1.0, 2.18, .07), dm); leaf.position.set(.5, 1.09, 0); dg.add(leaf);
    let open = false, ang = 0; const setDoor = o => {open = o; toast(o ? '开门' : '关门', '国贸上城 1802');};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y18) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > DD[0] && u < DD[1] && v > DV - .15 && v < DV + .15;});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? -Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: 8.25, v: DU, r: 1.0, label: () => open ? ['关门', '1802 入户门'] : ['开门', '1802 · 指纹锁'], act: () => setDoor(!open)});
    addIA({id: 'down', u: 13.6, v: NV + .6, r: .7, label: () => ['坐电梯下楼', '国贸上城 3 号楼 · 1 楼大堂'], act: () => goDown()});
    // 交互：三张床、电视、功夫茶、冰箱、做饭、两个淋浴、洗衣机
    const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
    addIA({id: 'bed', u: 8.2, v: 1.9, r: 1.0, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 1.8 米大床'], act: () => KIT.sleep()});
    addIA({id: 'bed2', u: 3.6, v: 1.5, r: .8, own: true, label: () => ['在次卧睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed3', u: 2.1, v: 7.3, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'tv', u: 6.2, v: 2.4, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '65 寸挂墙电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 5.55, v: 3.3, r: .55, own: true, label: () => ['泡一壶功夫茶', '铁观音 · 体力 +8'], act: () => KIT.tea([5.55, 2.4])});
    f.rigid(11.45, 8.45, () => {
    addIA({id: 'fridge', u: 10.4, v: 6.5, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶汽水' : '拿瓶汽水 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的椰子水', id: 'home_coco', st: 12})});
    addIA({id: 'cook', u: 10.4, v: 7.7, r: .8, own: true, label: () => ['做饭', '燃气灶 · 煮面线糊或照菜谱做家常菜'], act: () => KIT.cook([11.15, 7.72], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '煮一碗沙茶面', id: 'home_scm', st: 24, d: '自己熬的沙茶汤底，加了鱿鱼和豆干'})});
    });
    f.rigid(10.45, 4.15, () => {
    addIA({id: 'shower', u: 9.3, v: 4.6, r: .6, own: true, label: () => ['冲个热水澡', '主卫 · 体力 +30'], act: () => KIT.shower([10.0, 4.6])});
    });
    f.rigid(1.35, 3.65, () => {
    addIA({id: 'shower2', u: 2.4, v: 4.1, r: .6, own: true, label: () => ['冲个热水澡', '公卫 · 体力 +30'], act: () => KIT.shower([1.75, 4.1])});
    });
    addIA({id: 'washer', u: 9.75, v: 6.95, r: .6, own: true, label: () => ['洗一桶衣服', '厨房洗衣机 · 40 分钟'], act: () => KIT.washer()});
  }

  // ---- 进出：楼下大堂 ↔ 18 楼电梯厅（坐电梯过场）----
  const standG = (() => {const [x, z] = L2W(DU01, DC1 + 2.4), [tx, tz] = L2W(DU01, DC1); return {x, z, yaw: Math.atan2(tx - x, tz - z)};})();
  const P_ = () => ctx.__P;
  function goUp() {fl.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    fl.cut('🛗 电梯上行…', '1 → 18 楼 · 叮', () => {const [x, z] = L2W(W.u(13.6), W.v(7.2)), [tx, tz] = L2W(W.u(9.0), W.v(9.3)); P.x = x; P.z = z; P.y = Y18; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => toast('国贸上城 3 号楼 · 18 楼', ctx.homes && ctx.homes.state().owned.includes('shangcheng') ? '1802 是你家 · 出电梯往西走连廊，门口按 F 开门' : '1802 样板间 · 出电梯往西走连廊，门口按 F 开门参观'), 2200);}
  function goDown() {const P = P_(); if (!P) return; fl.cut('🛗 电梯下行…', '18 → 1 楼', () => {if (ctx.teleport) ctx.teleport(standG.x, standG.z); P.x = standG.x; P.z = standG.z; P.y = ctx.ground(standG.x, standG.z); P.vy = 0; P.yaw = standG.yaw + Math.PI;}, () => toast('中海·国贸上城', '洪文 · 双十中学旁 · 地铁 2 号线'), 1800);}
  let nearDoor = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return; const vis = fl.built() && fl.g.visible; if (ph[0].visible === vis) for (const o of ph) o.visible = !vis;
    const [u, v] = W2L(P.x, P.z); const n = walkMode() && !UI.busy() && u > CU1[0] - .8 && u < CU1[1] + .8 && v > DC1 && v < DC1 + 3.6 && Math.abs(P.y - g0) < 2.5;
    if (n !== nearDoor) {nearDoor = n; UI.prompt('shangcheng_door', n ? '按 F · 坐电梯上楼' : '', n ? '国贸上城 3 号楼 · 18 楼 1802' : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); nearDoor = false; UI.prompt('shangcheng_door', ''); goUp();}, true);
  return ctx.homeShangcheng = {fl, SITE, Y18, g0, stand: standG, goUp, goDown, L2W, W2L};
}
