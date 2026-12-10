// ---------- 中海·国贸上城 3 号楼 1802（生图建模 · 房地产一期 ②，2026-12-10）----------
// 现实：中海·国贸上城在思明区洪文、双十中学枋湖校区旁，地铁 2 号线沿线，精装三房 110 ㎡ 左右挂 485～556 万（方案见 docs/会话笔记/房地产-一期方案.md）
// 游戏地图（map.json）的小区名在 (6974, −4582)，这里原来只有几块 8～16 米的粗楼块：用 city.hideAt 藏掉，自己盖一栋 30 层板式高层
// 一梯两户 + 中间核心筒（电梯厅），南面客厅接 6 米宽阳台（玻璃栏板），外墙米灰色真石漆 + 深灰铝窗框（没找到实景照片，按同年代国贸 / 中海高层的常见样子）
// 1802 室内（home_flat.js 搭，户型 home_plans.js PLANS.shangcheng）：浅灰木地板、白墙、软包床头、布艺沙发、餐桌吊灯、封闭厨房、主卧带卫生间、公卫干湿分离
// 进出：楼北面大堂门按 F「坐电梯」（过场）到 18 楼电梯厅；电梯口按 F 下楼
import {makeFlat, makeWinLights, FURN} from './home_flat.js?v=685';
import {sharedUI} from './mall_act.js?v=685';

export const SITE = {x: 6962, z: -4584, a: 0};   // 楼的西南角（阳台不算）；a = 0：南面是阳台
const FH = 3.0, BASE = .6, NF = 30, FL = 17, UW = 11.6, CU = [11.6, 14.6], L = 26.2, D = 11.2;   // 层高、勒脚、层数、1802 在第 18 层（下标 17）、一户宽、核心筒、楼长、楼深

export function makeShangcheng(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  {const [hx, hz] = L2W(L / 2, D / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(hx, hz, 34); else (ctx.cityHide = ctx.cityHide || []).push({x: hx, z: hz, r: 34});}
  const g0 = ctx.ground(...L2W(L / 2, D / 2)), Y18 = g0 + BASE + FL * FH, TOP = BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 外立面：一层一条贴图（u 用米），米灰真石漆 + 竖向分缝，深灰窗框，楼板处一道深色腰线 ----
  const PX = 64;
  const strip = wins => {const c = document.createElement('canvas'); c.width = L * PX; c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#d9d3c7'; q.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 400; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '90,80,70' : '255,255,255'},${Math.random() * .06})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 6, 6);}
    q.fillStyle = 'rgba(120,110,95,.25)'; for (let x = 0; x < c.width; x += 1.2 * PX) q.fillRect(x, 0, 1.5, c.height);
    q.fillStyle = '#b3ab9e'; q.fillRect(0, c.height - .3 * PX, c.width, .3 * PX); q.fillStyle = 'rgba(0,0,0,.15)'; q.fillRect(0, c.height - .31 * PX, c.width, 2);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      const gr = q.createLinearGradient(x0, t0, x1, t1); gr.addColorStop(0, k === 'frost' ? '#c4ccd0' : '#3a4855'); gr.addColorStop(1, k === 'frost' ? '#aab4b8' : '#26313b'); q.fillStyle = gr; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(190,210,225,.18)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .4, t0); q.lineTo(x0 + (x1 - x0) * .62, t0); q.lineTo(x0 + (x1 - x0) * .22, t1); q.fill();}
      q.strokeStyle = '#4a4e52'; q.lineWidth = 5; q.strokeRect(x0, t0, x1 - x0, t1 - t0); const n = Math.max(1, Math.round((b - a) / 1.1)); q.lineWidth = 3; for (let i = 1; i < n; i++) {const x = x0 + (x1 - x0) * i / n; q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();}
      if (k === 'win' && y0 > .3) {q.beginPath(); q.moveTo(x0, t1 - .9 * PX + y0 * PX); q.lineTo(x1, t1 - .9 * PX + y0 * PX); q.stroke();}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / L, 1 / FH); t.anisotropy = 4; return t;};
  const mir = w => w.flatMap(x => [x, [L - x[1], L - x[0], x[2], x[3], x[4]]]);
  const southW = mir([[.5, 3.3, .5, 2.5, 'win'], [4.2, 8.4, 0, 2.5, 'glass'], [9.0, 11.1, .6, 2.5, 'win']]);
  const northW = mir([[.5, 2.9, .6, 2.5, 'win'], [3.9, 4.9, 1.5, 2.3, 'frost'], [5.9, 8.1, 1.0, 2.4, 'win'], [9.4, 11.0, .9, 2.4, 'win']]).concat([[12.4, 13.8, 1.2, 2.2, 'stair']]);
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(southW)}), northM = MAT({map: strip(northW)}), endM = MAT({map: strip([])});
  const roofM = MAT({color: '#a8a39a'}), paintM = MAT({color: '#ecebe6'}), baseM = MAT({color: '#8f897f'}), stoneM = MAT({color: '#b8b0a2', roughness: .7});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; scene.add(shell);
  const FAC = [endM, endM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const swap = (k, m) => FAC.map((x, i) => i === k ? m : x);
  const y17 = BASE + FL * FH, y18 = y17 + FH;
  sbox(-.15, L + .15, 0, BASE, -.15, D + .15, Array(6).fill(baseM));            // 勒脚
  sbox(0, L, BASE, y17, 0, D);                                                   // 1～17 层
  sbox(CU[1], L, y17, y18, 0, D, swap(1, paintM));                               // 18 层：东户 1801
  sbox(CU[0], CU[1], y17, y18, 0, 4.4, swap(5, paintM));                         //        核心筒南半（电梯厅南墙）
  sbox(CU[0], CU[1], y17, y18, 8.0, D, swap(4, paintM));                         //        核心筒北半（电梯井、楼梯）
  const ph = sbox(0, CU[0], y17, y18, 0, D);                                     //        1802 占位块：室内没画 / 离得远的时候顶上
  sbox(0, L, y18, TOP, 0, D);                                                    // 19～30 层
  const B = (u0, u1, y0, y1, v0, v1, m) => {const o = new T.Mesh(new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m); o.position.set((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); o.castShadow = true; shell.add(o); return o;};
  const metalM = MAT({color: '#5a5e62', roughness: .45, metalness: .5}), railM = MAT({color: '#a9c4cf', transparent: true, opacity: .35, roughness: .1, depthWrite: false}), slabM = MAT({color: '#e2ddd3'});
  // 屋顶：女儿墙、核心筒机房、水箱、顶上一圈装饰框
  B(0, L, TOP, TOP + 1.2, 0, .2, slabM); B(0, L, TOP, TOP + 1.2, D - .2, D, slabM); B(0, .2, TOP, TOP + 1.2, 0, D, slabM); B(L - .2, L, TOP, TOP + 1.2, 0, D, slabM);
  B(CU[0] - .4, CU[1] + .4, TOP, TOP + 4.2, 3.0, 9.0, MAT({map: strip([])})); B(CU[0] - .8, CU[1] + .8, TOP + 4.2, TOP + 4.5, 2.6, 9.4, slabM);
  for (const u of [4, L - 4]) {B(u - 1.2, u + 1.2, TOP, TOP + .3, 4, 7, roofM); const t = new T.Mesh(new T.CylinderGeometry(.9, .9, 2.2, 16), MAT({color: '#d8dcd8'})); t.position.set(u, TOP + 1.4, -5.5); shell.add(t);}
  for (const [a, b] of [[-.3, .3], [L - .3, L + .3]]) B(a, b, TOP - 6, TOP + 2.4, -.3, D + .3, slabM);
  // 阳台：每层东西两户，楼板 + 玻璃栏板 + 金属扶手 + 吊顶晾衣杆上的衣服（1802 的阳台地面、晾衣架在室内画）
  const clothC = ['#d8d2c6', '#4a6a8a', '#e8e4dc', '#b0504a', '#6a7a5a', '#f2f2f2'];
  for (let f = 0; f < NF; f++) for (const [a, b] of [[3.8, 9.8], [L - 9.8, L - 3.8]]) {const yb = BASE + f * FH;
    B(a, b, yb - .15, yb + .02, -1.65, 0, slabM); B(a, b, yb + .02, yb + 1.1, -1.62, -1.6, railM); B(a, a + .02, yb + .02, yb + 1.1, -1.62, 0, railM); B(b - .02, b, yb + .02, yb + 1.1, -1.62, 0, railM);
    B(a, b, yb + 1.1, yb + 1.15, -1.66, -1.56, metalM); B(a - .02, a + .03, yb + 1.1, yb + 1.15, -1.66, 0, metalM); B(b - .03, b + .02, yb + 1.1, yb + 1.15, -1.66, 0, metalM);
    if (f === NF - 1) B(a, b, yb + FH - .15, yb + FH, -1.65, 0, slabM);
    if (!(f === FL && a < 5) && (f * 7 + (a > 5 ? 3 : 0)) % 3 === 0) for (let k = 0; k < 3; k++) B(a + 1 + k * .8, a + 1.4 + k * .8, yb + 1.6, yb + 2.4, -.82, -.78, MAT({color: clothC[(f + k) % clothC.length]}));}
  // 北面空调机位（百叶）
  const louM = MAT({map: (() => {const [c, q] = ctx.cv(64, 64); q.fillStyle = '#6e7276'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#4a4e52'; for (let y = 4; y < 64; y += 8) q.fillRect(0, y, 64, 3); const t = ctx.ctex(c, true); return t;})()});
  for (let f = 0; f < NF; f++) for (const u of [3.0, L - 3.6]) B(u, u + .6, BASE + f * FH + .3, BASE + f * FH + 1.3, D, D + .5, louM);
  // 北面大堂入口（核心筒）：雨棚、玻璃门、楼号牌、台阶、两个花池
  const gateM = MAT({map: (() => {const [c, q] = ctx.cv(256, 256); q.fillStyle = '#2a3440'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(200,220,230,.25)'; q.fillRect(8, 8, 116, 240); q.fillRect(132, 8, 116, 240); q.strokeStyle = '#8a8e92'; q.lineWidth = 8; q.strokeRect(4, 4, 248, 248); q.beginPath(); q.moveTo(128, 4); q.lineTo(128, 252); q.stroke();
    q.fillStyle = '#c8ccd0'; q.fillRect(110, 110, 6, 50); q.fillRect(140, 110, 6, 50); return ctx.ctex(c, true);})()});
  const signM = MAT({map: (() => {const [c, q] = ctx.cv(512, 128); q.fillStyle = '#3a3e42'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#e8d8a8'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 54px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('中海·国贸上城', 256, 50); q.font = '30px "Microsoft YaHei",sans-serif'; q.fillText('3 号楼  1～30 层', 256, 102); return ctx.ctex(c, true);})()});
  {const du = (CU[0] + CU[1]) / 2; B(CU[0] - .4, CU[1] + .4, 0, BASE, D, D + 3.2, stoneM); const d = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), gateM); d.position.set(du, BASE + 1.3, -(D + .02)); d.rotation.y = Math.PI; shell.add(d);
    B(CU[0] - .6, CU[1] + .6, BASE + 2.9, BASE + 3.1, D, D + 2.6, metalM); for (const u of [CU[0] - .5, CU[1] + .4]) B(u, u + .1, BASE, BASE + 2.9, D + 2.4, D + 2.5, metalM);
    const sg = new T.Mesh(new T.PlaneGeometry(2.8, .7), signM); sg.position.set(du, BASE + 3.6, -(D + .03)); sg.rotation.y = Math.PI; shell.add(sg);
    for (const u of [CU[0] - 2.4, CU[1] + 1]) {B(u, u + 1.4, 0, BASE + .5, D + .3, D + 2.6, stoneM); const s = new T.Mesh(new T.SphereGeometry(.6, 10, 8), MAT({color: '#4f7a44'})); s.scale.set(1, .6, 1.4); s.position.set(u + .7, BASE + .75, -(D + 1.45)); shell.add(s);}}

  // ---- 夜里窗户灯：30 层 × 两户 + 楼道；1802 自己那几扇（真墙外皮在 −0.1 / D + 0.1）买了以后天黑必亮 ----
  let fl = null;
  const WL = [];
  for (let f = 0; f < NF; f++) for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const um = (a + b) / 2, stair = k === 'stair', own = f === FL && b <= UW + .01;
    const off = own ? .12 : .03; WL.push({x: um, y: BASE + f * FH + (y0 + y1) / 2, z: south ? off : -(D + off), ry: south ? 0 : Math.PI, w: b - a - .02, h: y1 - y0 - .02, k: stair ? 'stair' : own ? 'own' : 'win'});}
  makeWinLights(ctx, shell, WL, {id: 'shangcheng', seed: 18, hide: () => {const P = ctx.__P; return !!(P && fl && fl.built() && fl.g.visible && Math.abs(P.y - Y18) < 2 && W2L(P.x, P.z)[0] < CU[1] + 1);}});

  // ---- 外壳碰撞：整栋楼 + 阳台挡人（1802 室内和电梯厅那一块除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + TOP + 1.5) return false; const [u, v] = W2L(x, z); if (u < -.35 || u > L + .35 || v < -1.75 || v > D + .15) return false;
    if (fl && fl.built() && fl.inside(x, z, y)) return false; return true;});

  // ---- 1802 室内 + 18 楼电梯厅 ----
  fl = makeFlat(ctx, {id: 'shangcheng', name: '中海·国贸上城 1802', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y18}, W: CU[1], D, H: 2.8, bb: [-.2, -1.75, CU[1] + .1, D + .2],
    style: {paint: '#f3f2ee', frame: '#4a4e52', door: '#cfc6b8', doorFrame: '#c6bcab', sill: '#e6e2da', wallTile: '#ebeae6', skirting: '#e6e3dc', age: .012, rod: '#6a6a6a'},
    build: f => buildFlat(f)});
  function buildFlat(f) {
    const {B: b, E, Cy, Cn, floor, ceiling, wall, tiles, picture, lamp, panel, pool, curtain, addWalk, addSolid, addIA, KIT, fr} = f, H = 2.8;
    const WOOD = ['#cbc2b4', '#bdb3a3', 1.2], GREY = ['#dedcd6', '#a8a59e', .6], BATH = ['#cfcdc8', '#9c9a95', .3];
    // 地面
    floor(0, 0, UW, 4.4, 'wood', WOOD); floor(2.4, 4.4, UW, 7.4, 'wood', WOOD); floor(0, 7.4, 3.4, D, 'wood', WOOD); floor(0, 4.4, 2.4, 7.4, 'tile', BATH); floor(3.4, 7.4, 5.4, D, 'tile', BATH);
    floor(5.4, 7.4, 8.6, D, 'tile', GREY); floor(8.6, 7.4, UW, D, 'tile', GREY); floor(3.8, -1.6, 9.8, 0, 'tile', ['#cfc8bc', '#a49c8e', .6], .022); floor(CU[0], 4.4, CU[1], 8.0, 'stone', ['#e6e1d8', '#c9c3b8']);
    ceiling(0, 0, UW, D); ceiling(CU[0], 4.4, CU[1], 8.0, '#f2f0ea', FH - .1);
    for (const r of [[0, 0, 3.8, 4.4], [3.8, 0, 8.6, 4.4], [8.6, 0, UW, 4.4], [0, 4.4, 2.4, 7.4], [2.4, 4.4, 8.6, 7.4], [8.6, 4.4, UW, 7.4], [0, 7.4, 3.4, D], [3.4, 7.4, 5.4, D], [5.4, 7.4, 8.6, D], [8.6, 7.4, UW, D], [3.8, -1.55, 9.8, 0], [CU[0], 4.4, CU[1], 8.0]]) addWalk(...r);
    // 外墙（厚 0.2，高一层 3 米）：南（卧室窗 + 客厅推拉门）、北、西；东墙对着电梯厅
    const ext = {t: .2, h: FH};
    wall(0, 0, UW, 0, [[.5, 3.3, .5, 2.5, 'win', 0, {cur: '#d6cfc2', long: true}], [4.2, 8.4, 0, 2.5, 'door'], [9.0, 11.1, .6, 2.5, 'win', 0, {cur: '#c2c8cc', long: true}]], {...ext, out: 'S', outer: southM});
    wall(0, D, UW, D, [[.5, 2.9, .6, 2.5, 'win', 0, {cur: '#c8d4dc'}], [3.9, 4.9, 1.5, 2.3, 'frost'], [5.9, 8.1, 1.0, 2.4, 'win'], [9.4, 11.0, .9, 2.4, 'win']], {...ext, out: 'N', outer: northM});
    wall(0, 0, 0, D, [], {...ext, out: 'W', outer: endM});
    wall(UW, 0, UW, D, [[5.4, 6.4, 0, 2.2, 'door']], {t: .2, h: FH});
    // 客厅推拉门：右半两扇玻璃叠着（关着），左半开着能走；纱帘、帘杆
    const gm = f.glassM; for (const [a0, a1, q] of [[6.3, 8.4, -.04], [6.2, 8.3, .04]]) {b(a0, a1, .02, 2.48, q - .008, q + .008, gm); for (const [p0, p1] of [[a0, a0 + .05], [a1 - .05, a1]]) b(p0, p1, .02, 2.48, q - .02, q + .02, '#4a4e52'); b(a0, a1, .02, .07, q - .02, q + .02, '#4a4e52'); b(a0, a1, 2.43, 2.48, q - .02, q + .02, '#4a4e52');}
    b(4.2, 8.4, 0, .02, -.08, .08, '#8a8e90'); addSolid(6.2, -.1, 8.4, .1);
    b(3.9, 8.7, 2.72, 2.745, .16, .19, '#6a6a6a'); curtain(true, .1, 1, 3.95, 4.9, 2.72, .03, '#efece4'); curtain(true, .1, 1, 7.75, 8.7, 2.72, .03, '#efece4');
    // 内墙
    wall(0, 4.4, 3.8, 4.4, [[.5, 1.3, 0, 2.1, 'door', 1], [2.6, 3.5, 0, 2.1, 'door', -1]]); wall(8.6, 4.4, UW, 4.4, [[9.0, 9.8, 0, 2.1, 'door', -1]]);
    wall(3.8, 0, 3.8, 4.4); wall(8.6, 0, 8.6, 4.4); wall(2.4, 4.4, 2.4, 7.4);
    wall(0, 7.4, 8.6, 7.4, [[2.5, 3.3, 0, 2.1, 'door', 1], [3.8, 4.6, 0, 2.1, 'door', 1], [6.0, 7.2, 0, 2.2, 'door']]); wall(8.6, 7.4, UW, 7.4);
    wall(3.4, 7.4, 3.4, D); wall(5.4, 7.4, 5.4, D); wall(8.6, 7.4, 8.6, D, [[9.4, 10.2, 0, 2.1, 'door', 1]]);
    // 厨房玻璃推拉门（半开）
    b(6.9, 7.6, .02, 2.18, 7.3, 7.32, gm); for (const p of [6.9, 7.55]) b(p, p + .05, .02, 2.18, 7.29, 7.33, '#6a6e72'); b(6.9, 7.6, 2.13, 2.18, 7.29, 7.33, '#6a6e72');
    // 墙砖：厨房、两个卫生间（整面大砖）
    tiles(.05, 4.45, .05, 7.35, 0, 2.4, 'E', 0); tiles(2.35, 4.45, 2.35, 7.35, 0, 2.4, 'W', 0); tiles(.05, 7.35, 2.35, 7.35, 0, 2.4, 'S', 0);
    tiles(3.45, 7.45, 3.45, D - .1, 0, 2.4, 'E', 0); tiles(5.35, 7.45, 5.35, D - .1, 0, 2.4, 'W', 0); tiles(3.45, D - .1, 5.35, D - .1, 0, 2.4, 'S', 0);
    tiles(5.45, 7.45, 5.45, D - .1, .85, 1.5, 'E', 0); tiles(5.45, D - .1, 8.55, D - .1, .85, 1.0, 'S', 0);
    // 灯：吸顶灯、餐桌吊灯、落地灯；开关插座
    lamp(1.9, 2.2, .3); lamp(6.2, 2.2, .38); lamp(10.1, 2.2, .26); lamp(1.6, 9.3, .26); lamp(1.2, 5.9, .16); lamp(4.4, 9.8, .16); lamp(7.0, 9.3, .24); lamp(10.1, 9.3, .18); lamp(10.1, 5.9, .2); lamp(3.1, 5.9, .14); lamp(13.1, 6.2, .22);
    Cy(6.2, 5.9, .006, 1.95, H, '#3a3a3a', 6); Cn(6.2, 5.9, .26, 1.7, 1.98, f.shadeM); Cy(6.2, 5.9, .07, 1.74, 1.8, f.lampM, 10); pool(6.2, 5.9, 1.5);
    panel(11.5, 6.65, 1.35, 'W', 'sw', 3); panel(3.7, 3.7, 1.35, 'W', 'sw', 2); panel(2.4, 4.35, 1.35, 'S'); panel(.15, 3.8, .35, 'E', 'so'); panel(.15, .6, .35, 'E', 'so'); panel(3.85, 3.4, .35, 'E', 'so', 2); panel(3.85, 2.2, 1.0, 'E', 'so');
    panel(8.55, 3.7, .35, 'W', 'so'); panel(9.6, 4.35, 1.35, 'S'); panel(8.65, 1.7, .9, 'E', 'so'); panel(3.3, 7.45, 1.35, 'N'); panel(3.35, 9.2, .9, 'W', 'so'); panel(5.45, 8.0, 1.1, 'E', 'so', 2); panel(8.55, 8.8, .35, 'W', 'so');

    // 主卧：1.8 米软包床、两个床头柜（台灯）、整面白色衣柜、地毯、绿植
    FURN.bed(fr(.1, 2.2, 'E'), {w: 1.8, l: 2.0, wood: '#d8d0c4', sheet: '#e8e2d8', turn: '#c9c0b0', pillow: '#f4f2ec', head: '#b9b0a4', headH: 1.15, foot: false});
    FURN.nightstand(fr(.1, .95, 'E'), '#d8d0c4', {clock: false}); FURN.nightstand(fr(.1, 3.45, 'E'), '#d8d0c4');
    FURN.wardrobe(fr(3.75, 1.9, 'W'), {w: 2.4, h: 2.4, d: .6, c: '#ebe7df', mirror: false}); FURN.rug(fr(2.0, 1.0, 'N'), {w: 1.6, d: 2.4, c: '#9a8f80'}); FURN.plant(fr(3.4, .4, 'N'), 0, 0, {s: .9, pot: '#e8e4dc'});
    picture(.11, 2.2, 1.75, 1.2, .55, 'E', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.fillStyle = '#9aa8b0'; q.beginPath(); q.moveTo(0, h * .75); q.quadraticCurveTo(w * .3, h * .4, w * .6, h * .7); q.quadraticCurveTo(w * .8, h * .85, w, h * .6); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.strokeStyle = '#3a3a3a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // 主卫：浴室柜 + 镜柜、坐便、淋浴房（玻璃隔断）、毛巾架
    FURN.vanity(fr(.05, 6.0, 'E'), {w: .8}); FURN.mirrorCab(fr(.05, 6.0, 'E'), {w: .7, y0: 1.15, y1: 1.85, c: '#f2f0ea'}); FURN.toilet(fr(.9, 7.35, 'S'), {c: '#f8f8f6'});
    FURN.shower(fr(2.35, 5.35, 'W'), {curtain: null, w: .9, d: .85}); b(1.5, 2.35, 0, 2.0, 5.8, 5.82, gm); b(1.48, 1.5, 0, 2.0, 5.3, 5.82, gm); b(1.47, 1.51, 0, 2.0, 5.79, 5.83, '#8a8e90'); FURN.towelRack(fr(2.35, 6.85, 'W'), {w: .5, towels: ['#d8d4cc', '#9ab0c0']});
    // 客厅：电视墙（白色矮柜 + 挂墙电视）、布艺沙发、茶几（功夫茶具）、地毯、落地灯、绿植
    const ts = fr(3.85, 2.2, 'E'); FURN.tvStand(ts, {w: 2.2, c: '#ece9e3', h: .42, clutter: false}); b(3.86, 3.92, .95, 1.75, 1.5, 2.9, '#1a1a1c'); f.addTV(3.92, 2.2, 1.35, 1.32, .74, 'E');
    ts.C(-.8, .2, .06, .42, .7, '#c8b8a0', 10); ts.B(.65, .95, .42, .5, .08, .3, '#5a6a7a'); ts.B(.68, .92, .5, .56, .1, .28, '#c8a272'); ts.S(-.95, .6, .22, .1, '#4f7a44', 1.4);
    FURN.sofa(fr(8.55, 2.2, 'W'), {w: 2.4, c: '#9e9a94', leg: '#2a2a2a', pil: ['#d8cbb2', '#6a7f8f']}); FURN.teaTable(fr(7.35, 2.2, 'W'), {w: 1.1, d: .6, c: '#8a6a4a'});
    FURN.rug(fr(7.6, 2.2, 'W'), {w: 2.6, d: 2.3, c: '#b4aa9a'}); FURN.floorLamp(fr(8.3, 3.75, 'W'), 0, 0); FURN.plant(fr(8.25, .5, 'W'), 0, 0, {s: 1.25, pot: '#e8e4dc', leaf: '#3f6f3a'});
    picture(8.55, 2.2, 1.75, 1.6, .6, 'W', (q, w, h) => {q.fillStyle = '#f2efe8'; q.fillRect(0, 0, w, h); for (const [x, c] of [[.12, '#c9a87a'], [.42, '#8a9aa6'], [.7, '#d8c8b0']]) {q.fillStyle = c; q.fillRect(w * x, h * .18, w * .22, h * .64);} q.strokeStyle = '#2a2a2a'; q.lineWidth = 5; q.strokeRect(0, 0, w, h);});
    // 阳台：吊顶晾衣架 + 衣服、两张休闲椅、小圆桌、绿植
    for (const v of [-.5, -.9]) b(4.4, 8.2, 2.55, 2.57, v - .01, v + .01, '#c8ccce'); for (const [u, v, c] of [[5.0, -.5, '#e8e4dc'], [5.6, -.5, '#4a6a8a'], [6.4, -.9, '#b0504a'], [7.2, -.9, '#f2f2f2']]) b(u - .22, u + .22, 1.75, 2.54, v - .02, v + .02, c);
    {const bt = fr(9.2, -.8, 'W'); bt.C(0, 0, .3, .6, .63, '#e8e4dc', 16); bt.C(0, 0, .03, 0, .6, '#3a3a3a', 6); for (const x of [-.55, .55]) {bt.B(x - .22, x + .22, .4, .45, -.22, .22, '#8a6a4a'); bt.B(x - .22, x + .22, .45, .8, x < 0 ? -.22 : .18, x < 0 ? -.18 : .22, '#8a6a4a');}}
    FURN.plant(fr(4.2, -1.2, 'N'), 0, 0, {s: 1.0}); FURN.plant(fr(4.7, -1.25, 'N'), 0, 0, {s: .7, leaf: '#5a8a3a'});
    addSolid(3.75, -1.75, 9.85, -1.55); addSolid(3.7, -1.75, 3.85, 0); addSolid(9.75, -1.75, 9.9, 0);
    // 餐厅：六人实木餐桌 + 餐椅、餐边柜
    const dt = fr(6.2, 5.45, 'N'); FURN.table(dt, {w: 1.6, d: .9, c: '#7a5a3e', top: '#8a6a4a'}); dt.C(0, .45, .14, .75, .79, '#e8e4dc', 16); for (const [x, z] of [[-.3, .35], [0, .55], [.25, .4]]) dt.S(x, .82, z, .04, x ? '#e8892e' : '#c8402e');
    for (const [u, v, d] of [[5.75, 5.2, 'S'], [6.65, 5.2, 'S'], [5.75, 6.6, 'N'], [6.65, 6.6, 'N'], [5.15, 5.9, 'W'], [7.25, 5.9, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#6a4e36');
    {const sb = fr(5.3, 7.35, 'S'); FURN.counter(sb, {w: 1.1, d: .42, h: .8, body: '#d9cfc0', top: '#cbbfae'}); sb.C(-.3, .2, .06, .8, 1.05, '#4a6a7a', 10); sb.B(.15, .45, .8, 1.0, .1, .3, '#c8a272'); sb.B(.18, .42, .82, .98, .3, .302, '#f2ece0');}
    // 玄关：到顶玄关柜、鞋柜 + 拖鞋、穿衣镜
    FURN.wardrobe(fr(10.4, 7.35, 'S'), {w: 1.8, h: 2.4, d: .4, c: '#e9e5dd', mirror: false}); FURN.shoeRack(fr(9.05, 7.35, 'S'), {w: .8, c: '#e9e5dd', d: .32});
    b(11.48, 11.5, .3, 1.9, 4.6, 5.2, '#d8e0e2'); b(10.7, 11.4, 0, .01, 5.5, 6.3, '#6a645c');
    // 次卧一（书房兼客房）：1.2 米床、书桌椅、书架
    FURN.bed(fr(11.55, 2.6, 'W'), {w: 1.2, l: 2.0, wood: '#d8d0c4', sheet: '#a8b8c4', turn: '#e8eef2', head: '#c8c0b4', headH: 1.0, foot: false});
    {const dk = fr(8.65, 1.0, 'E'); FURN.desk(dk, {w: 1.2, c: '#d8d0c4', lampC: '#3a3a3a'}); FURN.chair(fr(9.45, 1.0, 'E'), 0, 0, '#5a5a5a');} FURN.bookshelf(fr(11.55, .8, 'W'), {w: .9, h: 1.8, c: '#d8d0c4'});
    // 次卧二（儿童房）：1.2 米床、衣柜、书桌、书架、地毯
    FURN.bed(fr(.05, 9.9, 'E'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false}); FURN.wardrobe(fr(1.2, 7.45, 'N'), {w: 1.8, h: 2.2, d: .55, c: '#ebe7df', mirror: false});
    {const dk = fr(3.35, 10.2, 'W'); FURN.desk(dk, {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(2.6, 10.2, 'W'), 0, 0, '#d8a040');} FURN.rug(fr(2.2, 8.6, 'N'), {w: 1.4, d: 1.0, c: '#e8c86a'});
    picture(3.35, 8.7, 1.6, .7, .5, 'W', (q, w, h) => {q.fillStyle = '#fdf6e4'; q.fillRect(0, 0, w, h); q.fillStyle = '#e86a4a'; q.beginPath(); q.arc(w * .25, h * .35, 18, 0, 6.3); q.fill(); q.fillStyle = '#4a8ad8'; q.fillRect(w * .5, h * .5, w * .35, h * .3); q.fillStyle = '#3a8a3a'; q.fillRect(0, h * .82, w, h * .18); q.strokeStyle = '#d8a040'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // 公卫：干区浴室柜 + 镜柜，玻璃隔断，湿区坐便、淋浴
    FURN.vanity(fr(5.35, 8.2, 'W'), {w: .8}); FURN.mirrorCab(fr(5.35, 8.2, 'W'), {w: .7}); b(3.4, 4.4, 0, 2.0, 8.99, 9.01, gm); b(4.37, 4.4, 0, 2.0, 8.98, 9.02, '#8a8e90');
    FURN.toilet(fr(3.95, D - .05, 'S'), {c: '#f8f8f6'}); FURN.shower(fr(5.35, 10.65, 'W'), {curtain: null, w: .9, d: .85}); b(4.48, 4.5, 0, 2.0, 10.15, 10.9, gm); FURN.towelRack(fr(3.45, 9.6, 'E'), {w: .5, towels: ['#e8d8c8']});
    // 厨房：U 形橱柜（北面水槽对着窗、西面燃气灶 + 油烟机 + 吊柜）、双开门冰箱、微波炉、电饭煲、调料、碗、砧板
    const k1 = fr(7.0, D - .05, 'S'); FURN.counter(k1, {w: 3.1, d: .6, body: '#f0eeea', top: '#d4d0ca'}); FURN.sink(k1, 0, .3);
    const k2 = fr(5.45, 9.35, 'E'); FURN.counter(k2, {w: 2.2, d: .6, body: '#f0eeea', top: '#d4d0ca'}); FURN.stove(k2, 0, .3, {c: '#1e1e20'}); FURN.hood(k2, 0, {y: 1.55, w: .8, c: '#2a2a2c'});
    FURN.wallCab(fr(5.45, 8.55, 'E'), {w: .6, y0: 1.5, y1: 2.3, c: '#f0eeea'}); FURN.wallCab(fr(5.45, 10.15, 'E'), {w: .6, y0: 1.5, y1: 2.3, c: '#f0eeea'});
    FURN.fridge2(fr(8.55, 8.0, 'W')); FURN.riceCooker(k2, -.75, .3); FURN.kettle(k2, .8, .3); FURN.condiments(k1, 1.2, .45); FURN.bowls(k1, -.7, .35); FURN.board(k1, .75, .3);
    k1.B(-1.45, -1.0, .85, 1.12, .1, .45, '#2a2a2c'); k1.B(-1.42, -1.03, .9, 1.07, .45, .452, '#3a4a5a');   // 微波炉
    b(8.2, 8.55, 1.6, 2.1, 10.3, 10.6, '#f2f2ee'); b(8.45, 8.47, 1.7, 1.75, 10.32, 10.36, '#3a8ad8');   // 燃气热水器
    // 生活阳台：洗衣机、洗衣池、晾衣杆、拖把桶
    FURN.washer(fr(11.55, 10.5, 'W')); {const sk = fr(11.55, 9.2, 'W'); FURN.counter(sk, {w: .7, d: .55, h: .8, body: '#e8e6e0', top: '#d8d6d0'}); FURN.sink(sk, 0, .27, {h: .8});} FURN.mopBucket(fr(9.0, 10.9, 'E'), 0, 0);
    b(9.0, 11.2, 2.45, 2.47, 8.4, 8.42, '#c8ccce'); for (const [u, c] of [[9.5, '#e8e4dc'], [10.2, '#8a5a6a'], [10.8, '#4a6a8a']]) b(u - .2, u + .2, 1.7, 2.44, 8.39, 8.43, c);
    // 18 楼电梯厅：两部电梯（不锈钢门、楼层显示、按钮）、对门 1801、消防栓箱、快递箱
    for (const u of [12.3, 13.9]) {b(u - .5, u + .5, 0, 2.3, 7.86, 7.9, '#8a8e92'); b(u - .43, u + .43, 0, 2.15, 7.84, 7.86, '#b8bcbe'); b(u - .005, u + .005, 0, 2.15, 7.83, 7.84, '#6a6e72');
      picture(u, 7.83, 2.45, .3, .16, 'S', (q, w, h) => {q.fillStyle = '#101418'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff5a3a'; q.font = `bold ${h * .7}px monospace`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('18', w / 2, h / 2);});}
    b(13.05, 13.15, 1.05, 1.35, 7.85, 7.88, '#c8ccce'); Cy(13.1, 7.84, .018, 1.12, 1.14, f.lampM, 8); Cy(13.1, 7.84, .018, 1.25, 1.27, f.lampM, 8);
    picture(CU[1] - .01, 5.9, 1.1, 1.0, 2.2, 'W', (q, w, h) => {q.fillStyle = '#4a4e52'; q.fillRect(0, 0, w, h); q.strokeStyle = '#2a2e32'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.fillStyle = '#c8ccd0'; q.fillRect(w * .78, h * .45, 10, 40); q.fillStyle = '#d8b040'; q.fillRect(w * .4, h * .12, w * .2, 22); q.fillStyle = '#222'; q.font = `bold 18px sans-serif`; q.textAlign = 'center'; q.fillText('1801', w / 2, h * .12 + 17);});
    b(13.3, 14.3, .4, 1.6, 4.4, 4.62, '#b8282a'); picture(13.8, 4.63, 1.0, .9, 1.1, 'N', (q, w, h) => {q.fillStyle = '#c8302a'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2f2f2'; q.font = `bold ${w * .16}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('消火栓', w / 2, h * .25); q.fillStyle = '#9ad0e8'; q.fillRect(w * .15, h * .35, w * .7, h * .5);});
    b(11.75, 12.25, 0, .35, 4.5, 4.9, '#c8a272'); b(11.8, 12.2, .35, .55, 4.55, 4.85, '#d8b88a');
    picture(CU[0] + .01, 6.9, 1.5, .26, .36, 'E', (q, w, h) => {q.fillStyle = '#2a2e32'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8e4dc'; q.font = `bold ${w * .32}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('1802', w / 2, h / 2);});

    // 入户门（1802）：深灰色防盗门、指纹锁，按 F 开关
    const dg = new T.Group(); dg.position.set(UW - .1, 0, -5.4); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 280); q.fillStyle = '#5a5e62'; q.fillRect(0, 0, 128, 280); q.strokeStyle = '#3a3e42'; q.lineWidth = 3; for (const [x, y, w, h] of [[14, 16, 100, 112], [14, 146, 100, 118]]) q.strokeRect(x, y, w, h);
      q.fillStyle = '#1a1c1e'; q.fillRect(14, 126, 26, 50); q.fillStyle = '#4ab0e0'; q.fillRect(19, 136, 16, 4); q.fillStyle = '#c8ccd0'; q.fillRect(20, 150, 14, 18); return ctx.ctex(c, false);})(), roughness: .45, metalness: .3});
    dm.userData.toy = true; const leaf = new T.Mesh(new T.BoxGeometry(.07, 2.18, 1.0), dm); leaf.position.set(.06, 1.09, -.5); dg.add(leaf);
    let open = false, ang = 0; const setDoor = o => {open = o; toast(o ? '开门' : '关门', '国贸上城 1802');};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y18) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > UW - .2 && u < UW + .2 && v > 5.4 && v < 6.4;});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? -Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: UW, v: 5.9, r: 1.0, label: () => open ? ['关门', '1802 入户门'] : ['开门', '1802 · 指纹锁'], act: () => setDoor(!open)});
    addIA({id: 'down', u: 13.1, v: 7.45, r: .7, label: () => ['坐电梯下楼', '国贸上城 3 号楼 · 1 楼大堂'], act: () => goDown()});
    // 交互：三张床、电视、功夫茶、冰箱、做饭、两个淋浴、洗衣机
    const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
    addIA({id: 'bed', u: 2.6, v: 2.2, r: 1.0, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 1.8 米大床'], act: () => KIT.sleep()});
    addIA({id: 'bed2', u: 9.2, v: 2.6, r: .8, own: true, label: () => ['在书房的床上睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed3', u: 2.4, v: 9.9, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'tv', u: 6.2, v: 2.2, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '65 寸挂墙电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 7.1, v: 3.1, r: .55, own: true, label: () => ['泡一壶功夫茶', '铁观音 · 体力 +8'], act: () => KIT.tea([7.05, 2.2])});
    addIA({id: 'fridge', u: 7.45, v: 8.0, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶汽水' : '拿瓶汽水 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的椰子水', id: 'home_coco', st: 12})});
    addIA({id: 'cook', u: 6.55, v: 9.35, r: .9, own: true, label: () => ['做饭', '燃气灶 · 煮面线糊或照菜谱做家常菜'], act: () => KIT.cook([5.95, 9.35], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '煮一碗沙茶面', id: 'home_scm', st: 24, d: '自己熬的沙茶汤底，加了鱿鱼和豆干'})});
    addIA({id: 'shower', u: 1.95, v: 5.15, r: .65, own: true, label: () => ['冲个热水澡', '主卧卫生间 · 体力 +30'], act: () => KIT.shower([1.95, 5.3])});
    addIA({id: 'shower2', u: 4.95, v: 10.3, r: .6, own: true, label: () => ['冲个热水澡', '公共卫生间 · 体力 +30'], act: () => KIT.shower([4.95, 10.6])});
    addIA({id: 'washer', u: 10.6, v: 10.5, r: .7, own: true, label: () => ['洗一桶衣服', '生活阳台 · 40 分钟'], act: () => KIT.washer()});
  }

  // ---- 进出：楼下大堂 ↔ 18 楼电梯厅（坐电梯过场）----
  const standG = (() => {const [x, z] = L2W(13.1, D + 2.4), [tx, tz] = L2W(13.1, D); return {x, z, yaw: Math.atan2(tx - x, tz - z)};})();
  const P_ = () => ctx.__P;
  function goUp() {fl.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    fl.cut('🛗 电梯上行…', '1 → 18 楼 · 叮', () => {const [x, z] = L2W(13.1, 7.2), [tx, tz] = L2W(UW, 5.9); P.x = x; P.z = z; P.y = Y18; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => toast('国贸上城 3 号楼 · 18 楼', ctx.homes && ctx.homes.state().owned.includes('shangcheng') ? '1802 是你家 · 门口按 F 开门' : '1802 样板间 · 门口按 F 开门参观'), 2200);}
  function goDown() {const P = P_(); if (!P) return; fl.cut('🛗 电梯下行…', '18 → 1 楼', () => {if (ctx.teleport) ctx.teleport(standG.x, standG.z); P.x = standG.x; P.z = standG.z; P.y = ctx.ground(standG.x, standG.z); P.vy = 0; P.yaw = standG.yaw + Math.PI;}, () => toast('中海·国贸上城', '洪文 · 双十中学旁 · 地铁 2 号线'), 1800);}
  let nearDoor = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return; const vis = fl.built() && fl.g.visible; if (ph.visible === vis) ph.visible = !vis;
    const [u, v] = W2L(P.x, P.z); const n = walkMode() && !UI.busy() && u > CU[0] - .8 && u < CU[1] + .8 && v > D && v < D + 3.6 && Math.abs(P.y - g0) < 2.5;
    if (n !== nearDoor) {nearDoor = n; UI.prompt('shangcheng_door', n ? '按 F · 坐电梯上楼' : '', n ? '国贸上城 3 号楼 · 18 楼 1802' : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); nearDoor = false; UI.prompt('shangcheng_door', ''); goUp();}, true);
  return ctx.homeShangcheng = {fl, SITE, Y18, g0, stand: standG, goUp, goDown, L2W, W2L};
}
