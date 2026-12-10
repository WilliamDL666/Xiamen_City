// ---------- 湖畔润璟 2 号楼 2501（生图建模 · 房地产一期 ③，2026-12-10）----------
// 现实：湖畔润璟在湖里区湖边水库片区（金盛路与金湫路交叉口西北），五栋纯板式高层、2 梯 2 户，170 ㎡ 是四房两厅三卫「双套房」，
// 横厅，西面无遮挡直面湖边水库；另有入户前厅、开放茶室、独立储藏间（网易房产两篇介绍，方案见 docs/会话笔记/房地产-一期方案.md）
// 游戏地图（map.json）小区名在 (7515, −5292)，湖边水库的水面在它西北 350～550 米：楼顺着周围街坊转 −25°，西山墙（客厅、主卧）正对湖
// 外立面没找到实景照片：按近几年厦门改善盘常见的样子做——浅米灰石材感外墙 + 大玻璃 + 香槟金竖线条，顶上一圈框架
// 2501 室内（home_flat.js 搭，户型 home_plans.js PLANS.hupan）：大理石客餐厅、木地板卧室，客厅西面落地窗 + 景观阳台看湖，主卧套房（衣帽间、双台盆），
// 次卧套房，儿童房，书房兼茶室，西厨岛台 + 封闭中厨，储藏间放洗衣机烘干机
// 进出：楼北面大堂按 F「坐电梯」到 25 楼电梯厅；电梯口按 F 下楼
import {makeFlat, makeWinLights, FURN} from './home_flat.js?v=687';
import {sharedUI} from './mall_act.js?v=687';

export const SITE = {x: 7486, z: -5294, a: -.44};   // 楼的西南角（西阳台不算）；a = −0.44：西山墙朝西北偏西，正对湖边水库
const FH = 3.15, BASE = .6, NF = 32, FL = 24, UW = 16, CU = [16, 20], L = 36, D = 12.6;   // 层高、勒脚、层数、2501 在第 25 层（下标 24）、一户宽、核心筒、楼长、楼深

export function makeHupan(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  {const [hx, hz] = L2W(L / 2, D / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(hx, hz, 26); else (ctx.cityHide = ctx.cityHide || []).push({x: hx, z: hz, r: 26});}
  const g0 = ctx.ground(...L2W(L / 2, D / 2)), Y25 = g0 + BASE + FL * FH, TOP = BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 外立面：一层一条贴图（米制 uv），浅米灰石材分格 + 香槟金楼层线，深灰窗框 ----
  const PX = 64;
  const strip = (len, wins) => {const c = document.createElement('canvas'); c.width = Math.round(len * PX); c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#e3ddd1'; q.fillRect(0, 0, c.width, c.height); for (let i = 0; i < len * 14; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '110,100,85' : '255,255,250'},${Math.random() * .07})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 10, 6);}
    q.fillStyle = 'rgba(120,110,95,.22)'; for (let x = 0; x < c.width; x += .9 * PX) q.fillRect(x, 0, 1.5, c.height); q.fillRect(0, c.height * .5, c.width, 1.5);
    q.fillStyle = '#bba37c'; q.fillRect(0, c.height - .22 * PX, c.width, .22 * PX); q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, c.height - .23 * PX, c.width, 2);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      const gr = q.createLinearGradient(x0, t0, x1, t1); gr.addColorStop(0, k === 'frost' ? '#c4ccd0' : '#3c4a56'); gr.addColorStop(1, k === 'frost' ? '#aab4b8' : '#24303a'); q.fillStyle = gr; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(200,220,232,.2)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .4, t0); q.lineTo(x0 + (x1 - x0) * .6, t0); q.lineTo(x0 + (x1 - x0) * .2, t1); q.fill();}
      q.strokeStyle = '#3e4246'; q.lineWidth = 5; q.strokeRect(x0, t0, x1 - x0, t1 - t0); const n = Math.max(1, Math.round((b - a) / 1.3)); q.lineWidth = 3; for (let i = 1; i < n; i++) {const x = x0 + (x1 - x0) * i / n; q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / len, 1 / FH); t.anisotropy = 4; return t;};
  const mir = w => w.flatMap(x => [x, [L - x[1], L - x[0], x[2], x[3], x[4]]]);
  const southW = mir([[.5, 4.1, .1, 2.75, 'win'], [6.8, 7.4, 1.4, 2.2, 'frost'], [7.9, 10.5, .5, 2.6, 'win'], [11.2, 13.6, .5, 2.6, 'win']]);
  const northW = mir([[.3, 5.1, .1, 2.75, 'win'], [6.0, 9.6, .1, 2.75, 'win'], [10.4, 12.2, 1.0, 2.4, 'win'], [13.0, 15.6, .6, 2.5, 'win']]).concat([[17.2, 18.8, 1.2, 2.2, 'stair']]);
  const endW = [[.4, 4.0, .1, 2.75, 'win'], [4.8, 6.2, .1, 2.75, 'win'], [6.4, 8.4, 0, 2.5, 'glass'], [8.6, 12.2, .1, 2.75, 'win']];
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .8}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(L, southW)}), northM = MAT({map: strip(L, northW)}), endM = MAT({map: strip(D, endW)}), blankM = MAT({map: strip(D, [])});
  const roofM = MAT({color: '#a8a39a'}), paintM = MAT({color: '#ecebe6'}), baseM = MAT({color: '#6e6a64', roughness: .6}), stoneM = MAT({color: '#b8b0a2', roughness: .6});
  const goldM = MAT({color: '#b9a27a', roughness: .35, metalness: .6}), slabM = MAT({color: '#e6e1d6'}), metalM = MAT({color: '#4a4e52', roughness: .4, metalness: .5});
  const railM = MAT({color: '#a9c4cf', transparent: true, opacity: .35, roughness: .1, depthWrite: false});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; scene.add(shell);
  const FAC = [endM, endM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const swap = (k, m) => FAC.map((x, i) => i === k ? m : x);
  const B = (u0, u1, y0, y1, v0, v1, m) => {const o = new T.Mesh(new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m); o.position.set((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); o.castShadow = true; shell.add(o); return o;};
  const y24 = BASE + FL * FH, y25 = y24 + FH;
  sbox(-.2, L + .2, 0, BASE, -.2, D + .2, Array(6).fill(baseM));                // 勒脚（深灰石材）
  sbox(0, L, BASE, y24, 0, D);                                                   // 1～24 层
  sbox(CU[1], L, y24, y25, 0, D, swap(1, paintM));                               // 25 层：东户 2502
  sbox(CU[0], CU[1], y24, y25, 0, 4.4, swap(5, paintM));                         //        核心筒南半
  sbox(CU[0], CU[1], y24, y25, 8.4, D, swap(4, paintM));                         //        核心筒北半（电梯井、楼梯）
  const ph = sbox(0, CU[0], y24, y25, 0, D);                                     //        2501 占位块：室内没画 / 离得远的时候顶上
  sbox(0, L, y25, TOP, 0, D);                                                    // 26～32 层
  // 一层大堂：通高玻璃（盖在勒脚上面那层外皮前）
  // 香槟金竖线条：南北立面每户分界 + 楼角，从二层通到楼顶框架
  for (const u of [0, 5.4, 10.4, CU[0], CU[1], L - 10.4, L - 5.4, L]) for (const [v0, v1] of [[-.28, -.02], [D + .02, D + .28]]) B(u - .09, u + .09, BASE + FH, TOP + 3.2, v0, v1, goldM);
  // 楼顶：女儿墙、机房、一圈框架（皇冠）
  B(0, L, TOP, TOP + 1.2, 0, .2, slabM); B(0, L, TOP, TOP + 1.2, D - .2, D, slabM); B(0, .2, TOP, TOP + 1.2, 0, D, slabM); B(L - .2, L, TOP, TOP + 1.2, 0, D, slabM);
  B(CU[0] - .6, CU[1] + .6, TOP, TOP + 4.5, 2.8, 10, MAT({map: strip(D, [])})); B(CU[0] - 1, CU[1] + 1, TOP + 4.5, TOP + 4.8, 2.4, 10.4, slabM);
  for (const [v0, v1] of [[-.3, 0], [D, D + .3]]) {B(-.3, L + .3, TOP + 3.0, TOP + 3.3, v0, v1, goldM); B(-.3, L + .3, TOP + 1.2, TOP + 1.4, v0, v1, slabM);}
  for (const u of [-.3, L]) B(u, u + .3, TOP + 1.2, TOP + 3.3, -.3, D + .3, goldM);
  // 东西山墙的景观阳台（每层；2501 那层的地面、家具在室内画）
  for (let f = 1; f < NF; f++) for (const [a, b] of [[-1.8, 0], [L, L + 1.8]]) {const yb = BASE + f * FH, o = a < 0 ? a : b;
    B(a, b, yb - .15, yb + .02, 5.2, 11.8, slabM); B(o - .02 * Math.sign(o - L / 2), o, yb + .02, yb + 1.1, 5.2, 11.8, railM); B(a, b, yb + .02, yb + 1.1, 5.18, 5.22, railM); B(a, b, yb + .02, yb + 1.1, 11.78, 11.82, railM);
    B(o - .06 * Math.sign(o - L / 2), o, yb + 1.1, yb + 1.15, 5.2, 11.8, goldM); if (f === NF - 1) B(a, b, yb + FH - .15, yb + FH, 5.2, 11.8, slabM);}
  // 北面空调机位（百叶）
  const louM = MAT({map: (() => {const [c, q] = ctx.cv(64, 64); q.fillStyle = '#7a7670'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#56524c'; for (let y = 4; y < 64; y += 8) q.fillRect(0, y, 64, 3); return ctx.ctex(c, true);})()});
  for (let f = 1; f < NF; f++) for (const u of [5.5, L - 6.1]) B(u, u + .6, BASE + f * FH + .3, BASE + f * FH + 1.3, D, D + .5, louM);
  // 一楼：北面大堂（通高玻璃、雨棚、楼牌、台阶、花池）
  const gateM = MAT({map: (() => {const [c, q] = ctx.cv(256, 256); q.fillStyle = '#26303a'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(255,226,170,.35)'; q.fillRect(8, 8, 116, 240); q.fillRect(132, 8, 116, 240); q.strokeStyle = '#b9a27a'; q.lineWidth = 8; q.strokeRect(4, 4, 248, 248); q.beginPath(); q.moveTo(128, 4); q.lineTo(128, 252); q.stroke();
    q.fillStyle = '#d8c8a0'; q.fillRect(112, 100, 5, 60); q.fillRect(139, 100, 5, 60); return ctx.ctex(c, true);})()});
  const signM = MAT({map: (() => {const [c, q] = ctx.cv(512, 128); q.fillStyle = '#2e2c2a'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#d8c08a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 58px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('湖畔润璟', 256, 50); q.font = '30px "Microsoft YaHei",sans-serif'; q.fillText('2 号楼  1～32 层', 256, 102); return ctx.ctex(c, true);})()});
  {const du = (CU[0] + CU[1]) / 2; B(CU[0] - .6, CU[1] + .6, 0, BASE, D, D + 3.4, stoneM); const d = new T.Mesh(new T.PlaneGeometry(3.0, 2.8), gateM); d.position.set(du, BASE + 1.4, -(D + .02)); d.rotation.y = Math.PI; shell.add(d);
    B(CU[0] - .9, CU[1] + .9, BASE + 3.1, BASE + 3.35, D, D + 3.0, goldM); for (const u of [CU[0] - .8, CU[1] + .7]) B(u, u + .1, BASE, BASE + 3.1, D + 2.8, D + 2.9, metalM);
    const sg = new T.Mesh(new T.PlaneGeometry(3.0, .75), signM); sg.position.set(du, BASE + 3.9, -(D + .03)); sg.rotation.y = Math.PI; shell.add(sg);
    for (const u of [CU[0] - 3, CU[1] + 1.2]) {B(u, u + 1.8, 0, BASE + .5, D + .3, D + 2.8, stoneM); for (const k of [0, 1]) {const s = new T.Mesh(new T.SphereGeometry(.5, 10, 8), MAT({color: k ? '#5a8a4a' : '#466e3c'})); s.scale.set(1, .7, 1.2); s.position.set(u + .5 + k * .8, BASE + .8, -(D + 1.5)); shell.add(s);}}}

  // ---- 夜里窗户灯：32 层 × 两户（南北立面 + 两头山墙）+ 楼道；2501 自己那几扇（真墙外皮）买了以后天黑必亮 ----
  let fl = null;
  const WL = [];
  for (let f = 1; f < NF; f++) {
    for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const own = f === FL && b <= UW + .01, off = own ? .12 : .03;
      WL.push({x: (a + b) / 2, y: BASE + f * FH + (y0 + y1) / 2, z: south ? off : -(D + off), ry: south ? 0 : Math.PI, w: b - a - .02, h: y1 - y0 - .02, k: k === 'stair' ? 'stair' : own ? 'own' : 'win'});}
    for (const west of [true, false]) for (const [a, b, y0, y1] of endW) {const own = f === FL && west, off = own ? .12 : .03;
      WL.push({x: west ? -off : L + off, y: BASE + f * FH + (y0 + y1) / 2, z: -(a + b) / 2, ry: west ? -Math.PI / 2 : Math.PI / 2, w: b - a - .02, h: y1 - y0 - .02, k: own ? 'own' : 'win'});}}
  makeWinLights(ctx, shell, WL, {id: 'hupan', seed: 25, hide: () => {const P = ctx.__P; return !!(P && fl && fl.built() && fl.g.visible && Math.abs(P.y - Y25) < 2 && W2L(P.x, P.z)[0] < CU[1] + 1);}});

  // ---- 外壳碰撞：整栋楼 + 两头阳台挡人（2501 室内和电梯厅那一块除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + TOP + 1.5) return false; const [u, v] = W2L(x, z); if (u < -1.95 || u > L + 1.95 || v < -.35 || v > D + .35) return false;
    if ((u < 0 || u > L) && (v < 5.1 || v > 11.9)) return false; if (fl && fl.built() && fl.inside(x, z, y)) return false; return true;});

  // ---- 2501 室内 + 25 楼电梯厅 ----
  fl = makeFlat(ctx, {id: 'hupan', name: '湖畔润璟 2501', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y25}, W: CU[1], D, H: 2.9, bb: [-1.95, -.2, CU[1] + .1, D + .2],
    style: {paint: '#f2f0ea', frame: '#3e4246', door: '#b89c7c', doorFrame: '#a88c6c', sill: '#e2ddd3', wallTile: '#e9e6e0', skirting: '#d8d2c6', age: .01, rod: '#8a7a5a'},
    build: f => buildFlat(f)});
  function rugTex(f, u, v, w, d, rot, draw) {const t = f.tex(256, Math.round(256 * d / w), draw); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1);
    const o = f.one(new T.PlaneGeometry(w, d), f.TM(t, {r: .95}), u, .012, v); o.rotation.x = -Math.PI / 2; o.rotation.z = rot; o.receiveShadow = true; return o;}
  function closet(f, {w = 1.8, h = 2.4, d = .55, c = '#d9cfc0', clothes = ['#3a3e48', '#e8e4dc', '#8a6a5a', '#c8b8a0', '#5a6a7a', '#f2f2ee', '#9a3a3a']} = {}) {   // 开放式衣柜：侧板、搁板、挂衣杆、衣服、鞋格
    for (const x of [-w / 2, w / 2 - .03, 0]) f.B(x, x + .03, 0, h, 0, d, c); f.B(-w / 2, w / 2, h - .03, h, 0, d, c); f.B(-w / 2, w / 2, 1.7, 1.73, 0, d, c); f.B(-w / 2, w / 2, .35, .38, 0, d, c);
    for (const s of [-1, 1]) {const x0 = s < 0 ? -w / 2 + .05 : .05, x1 = s < 0 ? -.05 : w / 2 - .05; f.C((x0 + x1) / 2, d / 2, .01, 1.62, 1.64, '#c8ccce', 6); f.B(x0, x1, 1.62, 1.63, d / 2 - .005, d / 2 + .005, '#c8ccce');
      const n = Math.floor((x1 - x0) / .07); for (let i = 0; i < n; i++) {const x = x0 + .035 + i * (x1 - x0) / n; f.B(x - .012, x + .012, s < 0 ? .5 : .95, 1.6, .08, d - .08, clothes[(i * 3 + (s > 0 ? 2 : 0)) % clothes.length]);}}
    for (let i = 0; i < 4; i++) f.B(-w / 2 + .1 + i * (w - .2) / 4, -w / 2 + .1 + i * (w - .2) / 4 + .18, .38, .48, .1, .4, ['#2a2a2a', '#c8a272', '#f2f2ee', '#8a3a2a'][i]);
    for (let i = 0; i < 3; i++) f.B(-w / 2 + .15 + i * .5, -w / 2 + .45 + i * .5, 1.73, 1.95, .1, .45, ['#c8b090', '#7a5a4a', '#e8e0d0'][i]);
    f.solid(-w / 2, w / 2, 0, d);}
  function buildFlat(f) {
    const {B: b, Cy, Cn, floor, ceiling, wall, tiles, picture, lamp, panel, pool, curtain, addWalk, addSolid, addIA, KIT, fr} = f, H = 2.9, gm = f.glassM;
    const MARBLE = ['#ece8e1', '#cfc8bc'], OAK = ['#c4ad90', '#ad9478', 1.2], BATH = ['#d6d2cb', '#a29e96', .6], KTILE = ['#e2e0dc', '#aaa7a0', .6];
    // 地面：客餐厅、过道、前厅大理石；卧室、衣帽间、书房木地板；卫生间、厨房、储藏间地砖；西阳台、电梯厅
    floor(0, 4.4, 10, D, 'stone', MARBLE); floor(10, 4.4, 12.6, 5.8, 'stone', MARBLE); floor(12.6, 4.4, UW, 8.4, 'stone', MARBLE);
    floor(0, 0, 4.6, 4.4, 'wood', OAK); floor(4.6, 2.2, 7.6, 4.4, 'wood', OAK); floor(7.6, 0, 9.2, 4.4, 'wood', OAK); floor(9.2, 0, 10.8, 2.6, 'wood', OAK); floor(10.8, 0, 14, 4.4, 'wood', OAK); floor(12.6, 8.4, UW, D, 'wood', OAK);
    floor(4.6, 0, 7.6, 2.2, 'tile', BATH); floor(9.2, 2.6, 10.8, 4.4, 'tile', BATH); floor(10, 5.8, 12.6, 8.4, 'tile', BATH); floor(10, 8.4, 12.6, D, 'tile', KTILE); floor(14, 0, UW, 4.4, 'tile', KTILE);
    floor(-1.8, 5.2, 0, 11.8, 'tile', ['#cfc8bc', '#a49c8e', .6], .022); floor(CU[0], 4.4, CU[1], 8.4, 'stone', ['#e8e2d6', '#c9c1b2']);
    ceiling(0, 0, UW, D); ceiling(CU[0], 4.4, CU[1], 8.4, '#f2f0ea', FH - .1);
    for (const r of [[0, 4.4, 10, D], [10, 4.4, 12.6, 5.8], [12.6, 4.4, UW, 8.4], [0, 0, 4.6, 4.4], [4.6, 0, 7.6, 4.4], [7.6, 0, 10.8, 4.4], [10.8, 0, 14, 4.4], [14, 0, UW, 4.4],
      [10, 5.8, 12.6, 8.4], [10, 8.4, 12.6, D], [12.6, 8.4, UW, D], [-1.75, 5.25, 0, 11.75], [CU[0], 4.4, CU[1], 8.4]]) addWalk(...r);
    // 外墙（厚 0.2，高一层）：南（卧室窗）、北（客餐厅落地窗、厨房、书房）、西（主卧湖景窗、客厅落地窗 + 阳台门）；东墙对电梯厅
    const ext = {t: .2, h: FH};
    wall(0, 0, UW, 0, [[.5, 4.1, .1, 2.75, 'win', 0, {cur: '#d8d0c2', long: true}], [6.8, 7.4, 1.4, 2.2, 'frost'], [7.9, 10.5, .5, 2.6, 'win', 0, {cur: '#c8ccd0', long: true}], [11.2, 13.6, .5, 2.6, 'win', 0, {cur: '#e8d8b0'}]], {...ext, out: 'S', outer: southM});
    wall(0, D, UW, D, [[.3, 5.1, .1, 2.75, 'win', 0, {cur: '#e4ddd0', long: true}], [6.0, 9.6, .1, 2.75, 'win', 0, {cur: '#e4ddd0', long: true}], [10.4, 12.2, 1.0, 2.4, 'win'], [13.0, 15.6, .6, 2.5, 'win', 0, {cur: '#cfc6b4'}]], {...ext, out: 'N', outer: northM});
    wall(0, 0, 0, D, [[.4, 4.0, .1, 2.75, 'win', 0, {cur: '#d8d0c2', long: true}], [4.8, 6.2, .1, 2.75, 'win'], [6.4, 8.4, 0, 2.5, 'door'], [8.6, 12.2, .1, 2.75, 'win']], {...ext, out: 'W', outer: endM});
    wall(UW, 0, UW, D, [[6.0, 7.0, 0, 2.2, 'door']], {t: .2, h: FH});
    // 客厅阳台门：一扇玻璃推拉门开着（叠在右边那扇后面）
    for (const [a0, a1, q] of [[7.4, 8.4, -.04], [7.3, 8.3, .04]]) {b(q - .008, q + .008, .02, 2.48, a0, a1, gm); for (const [p0, p1] of [[a0, a0 + .05], [a1 - .05, a1]]) b(q - .02, q + .02, .02, 2.48, p0, p1, '#3e4246'); b(q - .02, q + .02, .02, .07, a0, a1, '#3e4246'); b(q - .02, q + .02, 2.43, 2.48, a0, a1, '#3e4246');}
    b(-.08, .08, 0, .02, 6.4, 8.4, '#8a8e90'); addSolid(-.1, 7.3, .1, 8.4);
    b(.16, .19, 2.8, 2.825, 4.7, 12.3, '#8a7a5a'); curtain(false, .12, 1, 4.7, 5.5, 2.8, .03, '#efece4'); curtain(false, .12, 1, 11.5, 12.3, 2.8, .03, '#efece4');
    // 内墙
    wall(0, 4.4, 7.6, 4.4, [[5.8, 6.6, 0, 2.2, 'door']]); wall(7.6, 4.4, UW, 4.4, [[7.8, 8.6, 0, 2.1, 'door', -1], [11.0, 11.8, 0, 2.1, 'door', -1], [14.6, 15.4, 0, 2.1, 'door', 1]]);
    wall(4.6, 0, 4.6, 4.4, [[2.6, 3.8, 0, 2.2, 'door']]); wall(4.6, 2.2, 7.6, 2.2, [[4.8, 5.6, 0, 2.1, 'door', 1]]); wall(7.6, 0, 7.6, 4.4); wall(10.8, 0, 10.8, 4.4); wall(14, 0, 14, 4.4);
    wall(9.2, 2.6, 10.8, 2.6); wall(9.2, 2.6, 9.2, 4.4, [[3.0, 3.8, 0, 2.1, 'door', -1]]);
    wall(10, 5.8, 12.6, 5.8, [[10.4, 11.2, 0, 2.1, 'door', -1]]); wall(10, 5.8, 10, 8.4); wall(12.6, 5.8, 12.6, 8.4);
    wall(10, 8.4, UW, 8.4, [[12.9, 13.7, 0, 2.1, 'door', 1]]); wall(10, 8.4, 10, D, [[8.7, 9.7, 0, 2.2, 'door']]); wall(12.6, 8.4, 12.6, D);
    // 中厨玻璃推拉门（半开）
    b(9.99, 10.01, .02, 2.18, 9.2, 9.75, gm); for (const p of [9.2, 9.7]) b(9.98, 10.02, .02, 2.18, p, p + .05, '#5a5048'); b(9.98, 10.02, 2.13, 2.18, 9.2, 9.75, '#5a5048');
    // 墙砖：三个卫生间、中厨
    tiles(4.65, .05, 4.65, 2.15, 0, 2.5, 'E', 0); tiles(7.55, .05, 7.55, 2.15, 0, 2.5, 'W', 0); tiles(4.65, .05, 7.55, .05, 0, 2.5, 'N', 0);
    tiles(9.25, 2.65, 9.25, 4.35, 0, 2.4, 'E', 0); tiles(10.75, 2.65, 10.75, 4.35, 0, 2.4, 'W', 0); tiles(9.25, 4.35, 10.75, 4.35, 0, 2.4, 'S', 0);
    tiles(10.05, 5.85, 10.05, 8.35, 0, 2.4, 'E', 0); tiles(12.55, 5.85, 12.55, 8.35, 0, 2.4, 'W', 0); tiles(10.05, 8.35, 12.55, 8.35, 0, 2.4, 'S', 0);
    tiles(12.55, 8.45, 12.55, D - .1, .85, 1.5, 'W', 0); tiles(10.05, D - .1, 12.55, D - .1, .85, 1.0, 'S', 0);
    // 灯：客厅大吸顶灯、餐桌条形吊灯、各屋吸顶灯；开关插座
    lamp(2.7, 7.4, .5); lamp(2.2, 2.2, .34); lamp(6.1, 3.3, .16); lamp(6.1, 1.1, .16); lamp(9.2, 1.4, .26); lamp(12.4, 2.2, .26); lamp(15, 2.2, .14); lamp(10, 3.5, .12); lamp(11.3, 7.1, .16);
    lamp(11.3, 10.5, .22); lamp(14.3, 10.5, .26); lamp(14.3, 6.4, .2); lamp(8.0, 5.1, .14); lamp(-.9, 8.5, .14); lamp(18, 6.4, .24); lamp(7.6, 7.2, .2);
    b(6.7, 8.5, 2.0, 2.06, 10.2, 10.4, '#2a2a2a'); b(6.75, 8.45, 1.98, 2.0, 10.24, 10.36, f.lampM); for (const u of [6.9, 8.3]) Cy(u, 10.3, .005, 2.06, H, '#2a2a2a', 4); pool(7.6, 10.3, 1.8);
    panel(15.9, 7.4, 1.35, 'W', 'sw', 3); panel(4.5, 4.35, 1.35, 'S', 'sw', 2); panel(.15, 4.55, .35, 'E', 'so'); panel(4.9, 4.45, .35, 'N', 'so', 2); panel(.15, 11.2, .35, 'E', 'so'); panel(4.45, 2.0, 1.35, 'W', 'sw');
    panel(.15, .3, .35, 'E', 'so'); panel(8.0, 4.35, 1.35, 'S'); panel(11.4, 4.35, 1.35, 'S'); panel(9.95, 11.6, .35, 'W', 'so'); panel(12.55, 9.6, 1.1, 'W', 'so', 2); panel(15.9, 11.0, .35, 'W', 'so'); panel(14.05, 3.6, 1.1, 'E', 'so', 2);

    // ===== 客厅（横厅，西面湖景）=====
    // 电视墙：整面浅色岩板 + 悬空电视柜（杂物）+ 挂墙电视；两边小画
    b(.3, 4.5, 0, 2.86, 4.4, 4.43, '#ddd7cc'); for (const u of [.3, 4.47]) b(u, u + .03, 0, 2.86, 4.4, 4.46, '#b9a27a');
    const ts = fr(2.4, 4.45, 'N'); FURN.tvStand(ts, {w: 2.6, c: '#efece6', h: .42, clutter: true}); b(1.6, 3.2, .98, 1.92, 4.45, 4.5, '#141416'); f.addTV(2.4, 4.52, 1.45, 1.52, .86, 'N');
    ts.C(.95, .22, .05, .42, .72, '#3a5a4a', 10); ts.S(.95, .78, .22, .07, '#4f7a44', 1.6); ts.B(.4, .62, .42, .47, .08, .3, '#c8a272'); ts.B(.42, .6, .47, .5, .1, .28, '#3a3e48');   // 花瓶、几本书
    FURN.plant(fr(.45, 4.85, 'N'), 0, 0, {s: 1.5, pot: '#d8d2c6', leaf: '#3f6f3a'});
    // 沙发：三人位布艺 + 单人椅，大理石茶几（茶具、果盘），几何花纹地毯
    FURN.sofa(fr(2.6, 9.35, 'S'), {w: 3.0, c: '#cdc4b4', leg: '#2a2a2a', d: .95, pil: ['#9aa8a0', '#d8a878']}); FURN.sofa(fr(4.95, 6.9, 'W'), {w: .95, c: '#7a6a5a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']});
    FURN.teaTable(fr(2.6, 7.95, 'S'), {w: 1.3, d: .7, c: '#e8e4dc'});
    rugTex(f, 2.6, 7.2, 3.4, 2.6, 0, (q, w, h) => {q.fillStyle = '#d8cfc0'; q.fillRect(0, 0, w, h); q.strokeStyle = '#8a7a66'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.lineWidth = 2; q.strokeRect(20, 20, w - 40, h - 40);
      q.strokeStyle = 'rgba(110,96,80,.55)'; q.lineWidth = 3; for (let i = -6; i < 12; i++) {q.beginPath(); q.moveTo(i * 30, 24); q.lineTo(i * 30 + (h - 48), h - 24); q.stroke(); q.beginPath(); q.moveTo(i * 30 + (h - 48), 24); q.lineTo(i * 30, h - 24); q.stroke();}
      q.fillStyle = '#b07a52'; for (const [x, y] of [[.25, .5], [.5, .5], [.75, .5]]) {q.beginPath(); q.moveTo(w * x, h * y - 16); q.lineTo(w * x + 16, h * y); q.lineTo(w * x, h * y + 16); q.lineTo(w * x - 16, h * y); q.fill();}});
    // 沙发后面的边柜（花瓶、书、相框、香薰），北窗前看湖椅 + 落地灯 + 绿植
    {const cs = fr(2.6, 9.78, 'S'); FURN.counter(cs, {w: 2.0, d: .36, h: .78, body: '#8a6a4a', top: '#6a4e36'}); cs.C(-.7, .18, .07, .78, 1.12, '#e8e4dc', 12); cs.S(-.7, 1.2, .18, .09, '#c8a0a8', 1.4);
      cs.B(-.25, .05, .78, .82, .06, .3, '#3a4a5a'); cs.B(-.22, .02, .82, .85, .08, .28, '#d8c8a8'); cs.B(.25, .45, .78, 1.0, .2, .22, '#b9a27a'); cs.B(.27, .43, .8, .98, .222, .224, '#e8d8c0'); cs.C(.75, .16, .05, .78, .9, '#2a2a2a', 10); for (const x of [.7, .78]) cs.C(x, .16, .004, .9, 1.1, '#8a6a4a', 3);}
    FURN.sofa(fr(1.7, 11.0, 'W'), {w: .9, c: '#b8ac98', leg: '#4a3a2a', d: .85, pil: ['#7a8a96', '#7a8a96']}); FURN.floorLamp(fr(1.95, 11.9, 'S'), 0, 0, {c: '#b9a27a'});
    FURN.plant(fr(.45, 12.15, 'S'), 0, 0, {s: 1.6, pot: '#e8e4dc', leaf: '#3a6a34'}); FURN.plant(fr(4.8, 12.15, 'S'), 0, 0, {s: 1.2, pot: '#8a7a66', leaf: '#4f7a44'}); FURN.plant(fr(.4, 9.6, 'E'), 0, 0, {s: .9, pot: '#e8e4dc', leaf: '#5a8a3a'});
    // ===== 西景观阳台：两把躺椅、小圆桌、绿植 =====
    {const bt = fr(-1.2, 9.7, 'W'); bt.C(0, 0, .28, .55, .58, '#e8e4dc', 16); bt.C(0, 0, .03, 0, .55, '#3a3a3a', 6); bt.C(.1, -.05, .05, .58, .66, '#f2ece0', 8);   // 两把躺椅靠栏杆朝湖，东边留出走道
      for (const x of [-1.0, 1.0]) {bt.B(x - .3, x + .3, .3, .38, -.35, .3, '#8a6a4a'); bt.B(x - .3, x + .3, .38, .8, .22, .3, '#8a6a4a'); bt.B(x - .28, x + .28, .38, .46, -.33, .22, '#e8e2d6');}
      bt.solid(-1.32, 1.32, -.38, .32, .8);}
    FURN.plant(fr(-1.5, 5.55, 'N'), 0, 0, {s: 1.1}); FURN.plant(fr(-1.5, 11.45, 'S'), 0, 0, {s: .9, leaf: '#5a8a3a'}); FURN.plant(fr(-.4, 11.45, 'S'), 0, 0, {s: .7, pot: '#e8e4dc'});
    // ===== 餐厅 + 西厨：黑色岛台（大理石台面、吧凳、咖啡机）、六人餐桌、边柜、双开门冰箱 + 高柜 =====
    {const isl = fr(7.6, 7.7, 'S'); FURN.counter(isl, {w: 2.4, d: .9, h: .9, body: '#3a3e42', top: '#ece8e1'}); isl.B(-.95, -.65, .9, 1.25, .25, .6, '#2a2a2c'); isl.C(-.8, .4, .04, .9, 1.0, '#e8e4dc', 8);
      isl.C(.2, .45, .16, .9, .96, '#e8e4dc', 14); for (const [x, z] of [[.1, .4], [.3, .5]]) isl.S(x, .99, z, .05, '#e8892e'); isl.B(.6, .95, .9, .93, .3, .6, '#c8a272');
      for (const x of [-.8, 0, .8]) {isl.C(x, 1.25, .2, .72, .76, '#2a2a2a', 14); isl.C(x, 1.25, .02, 0, .72, '#b9a27a', 6); isl.C(x, 1.25, .16, 0, .02, '#b9a27a', 12);}}
    const dt = fr(7.6, 9.85, 'N'); FURN.table(dt, {w: 2.0, d: 1.0, c: '#5a4434', top: '#ece8e1'}); dt.C(0, .5, .05, .76, .95, '#d8d2c6', 10); dt.S(0, 1.0, .5, .1, '#d8a0a0', 1.3);
    for (const [u, v, d] of [[7.0, 9.6, 'S'], [8.2, 9.6, 'S'], [7.0, 11.1, 'N'], [8.2, 11.1, 'N'], [6.3, 10.35, 'W'], [8.9, 10.35, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#c8bca8');
    {const sb = fr(9.95, 11.1, 'W'); FURN.counter(sb, {w: 2.0, d: .45, h: .85, body: '#8a6a4a', top: '#ece8e1'}); sb.C(-.7, .22, .08, .85, 1.25, '#3a5a6a', 12); sb.B(-.2, .2, .85, 1.12, .1, .14, '#d8c8a8'); sb.B(-.18, .18, .87, 1.1, .14, .142, '#6a8a9a');
      sb.C(.55, .2, .16, .85, .92, '#d8d2c6', 14); for (const [x, z] of [[.5, .15], [.62, .25]]) sb.S(x, .96, z, .05, '#c8402e'); sb.C(.85, .25, .03, .85, 1.1, '#5a2a2a', 8);}
    picture(9.95, 11.1, 1.85, 1.4, .8, 'W', (q, w, h) => {q.fillStyle = '#e8e4dc'; q.fillRect(0, 0, w, h); q.fillStyle = '#8aa4b4'; q.fillRect(0, h * .55, w, h * .45); q.fillStyle = '#5a7a5a'; q.beginPath(); q.moveTo(0, h * .58); q.quadraticCurveTo(w * .3, h * .3, w * .55, h * .55); q.quadraticCurveTo(w * .8, h * .4, w, h * .56); q.lineTo(w, h * .6); q.lineTo(0, h * .6); q.fill(); q.strokeStyle = '#b9a27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    FURN.fridge2(fr(9.95, 7.8, 'W'), {c: '#d8d6d0'}); FURN.wardrobe(fr(9.95, 6.55, 'W'), {w: 1.4, h: 2.5, d: .6, c: '#ece9e3', mirror: false});
    FURN.plant(fr(5.85, 12.15, 'S'), 0, 0, {s: 1.3, pot: '#3a3a3a', leaf: '#3f6f3a'});
    // ===== 主卧套房：湖景双面窗、1.8 米软包床、床头柜台灯、看湖单人椅、衣帽间、双台盆主卫 =====
    FURN.bed(fr(2.2, 4.35, 'S'), {w: 1.8, l: 2.0, wood: '#d8d0c4', sheet: '#e8e2d8', turn: '#b8a890', pillow: '#f4f2ec', head: '#a89c8c', headH: 1.2, foot: false});
    FURN.nightstand(fr(.95, 4.35, 'S'), '#d8d0c4', {clock: false}); FURN.nightstand(fr(3.45, 4.35, 'S'), '#d8d0c4');
    picture(2.2, 4.35, 1.9, 1.4, .5, 'S', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.strokeStyle = '#8aa4b4'; q.lineWidth = 4; for (let i = 0; i < 5; i++) {q.beginPath(); q.moveTo(0, h * (.3 + i * .12)); q.bezierCurveTo(w * .3, h * (.2 + i * .12), w * .6, h * (.45 + i * .12), w, h * (.3 + i * .12)); q.stroke();} q.strokeStyle = '#b9a27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    FURN.sofa(fr(1.35, 1.0, 'W'), {w: .8, c: '#a89880', leg: '#4a3a2a', d: .8, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(.35, 1.9, 'E'), 0, 0, {c: '#b9a27a'}); FURN.plant(fr(4.2, .45, 'N'), 0, 0, {s: .9, pot: '#e8e4dc'});
    FURN.rug(fr(2.2, 1.0, 'N'), {w: 2.4, d: 1.3, c: '#a89c8c'});
    closet(fr(7.55, 3.3, 'W'), {w: 2.0}); closet(fr(6.6, 2.25, 'N'), {w: 1.8});
    FURN.vanity(fr(5.6, .05, 'N'), {w: 1.4, n: 2, c: '#3a3e42', top: '#ece8e1'}); FURN.mirrorCab(fr(5.6, .05, 'N'), {w: 1.3, y0: 1.15, y1: 1.95, c: '#3a3e42'}); FURN.toilet(fr(7.55, .6, 'W'), {c: '#f8f8f6'});
    FURN.shower(fr(7.55, 1.7, 'W'), {curtain: null, w: .9, d: .9}); b(6.6, 6.62, 0, 2.0, 1.3, 2.15, gm); FURN.towelRack(fr(4.65, 1.4, 'E'), {w: .5, towels: ['#e8e2d8', '#b8a890']});
    // ===== 次卧（套房）：1.5 米床、衣柜、书桌、自带小卫生间 =====
    FURN.bed(fr(7.65, 1.3, 'E'), {w: 1.5, l: 2.0, wood: '#d8d0c4', sheet: '#c8d0d8', turn: '#eef0f2', head: '#b8b4ac', headH: 1.05, foot: false});
    FURN.nightstand(fr(7.65, .3, 'E'), '#d8d0c4', {clock: false}); FURN.wardrobe(fr(10.75, 1.3, 'W'), {w: 2.2, h: 2.4, d: .6, c: '#ece9e3', mirror: false});
    FURN.toilet(fr(10.75, 3.05, 'W'), {c: '#f8f8f6'}); FURN.vanity(fr(9.7, 4.35, 'S'), {w: .6}); FURN.mirrorCab(fr(9.7, 4.35, 'S'), {w: .55}); FURN.shower(fr(10.75, 4.0, 'W'), {curtain: null, w: .75, d: .75}); b(10.0, 10.02, 0, 2.0, 3.6, 4.4, gm);
    // ===== 儿童房：1.2 米床、书桌、衣柜、地毯、墙上贴画 =====
    FURN.bed(fr(13.95, 1.4, 'W'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false});
    {const dk = fr(10.85, 1.0, 'E'); FURN.desk(dk, {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(11.55, 1.0, 'E'), 0, 0, '#d8a040');} FURN.wardrobe(fr(13.0, 4.35, 'S'), {w: 1.6, h: 2.2, d: .55, c: '#ebe7df', mirror: false});
    FURN.rug(fr(12.4, 2.4, 'N'), {w: 1.4, d: 1.0, c: '#e8c86a'});
    picture(13.95, 3.0, 1.6, .9, .6, 'W', (q, w, h) => {q.fillStyle = '#fdf6e4'; q.fillRect(0, 0, w, h); q.fillStyle = '#4a8ad8'; q.fillRect(0, h * .6, w, h * .4); q.fillStyle = '#f2f2f2'; q.beginPath(); q.moveTo(w * .3, h * .6); q.lineTo(w * .5, h * .2); q.lineTo(w * .5, h * .6); q.fill(); q.fillStyle = '#e86a4a'; q.fillRect(w * .28, h * .6, w * .3, h * .08); q.strokeStyle = '#d8a040'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // ===== 储藏间：洗衣机 + 烘干机、杂物架、拖把桶 =====
    FURN.washer(fr(15.95, .7, 'W')); FURN.washer(fr(15.95, 1.4, 'W'), {c: '#d8dade'}); FURN.bookshelf(fr(14.05, 2.2, 'E'), {w: 1.6, h: 2.2, d: .4, c: '#d8d4cc'}); FURN.mopBucket(fr(15.6, 3.6, 'W'), 0, 0);
    // ===== 公卫：浴室柜 + 镜柜、坐便、淋浴（玻璃隔断）=====
    FURN.vanity(fr(10.05, 7.0, 'E'), {w: .9}); FURN.mirrorCab(fr(10.05, 7.0, 'E'), {w: .8}); FURN.toilet(fr(12.55, 6.4, 'W'), {c: '#f8f8f6'});
    FURN.shower(fr(12.55, 7.85, 'W'), {curtain: null, w: .9, d: .9}); b(11.6, 11.62, 0, 2.0, 7.3, 8.4, gm); FURN.towelRack(fr(11.4, 8.35, 'S'), {w: .5, towels: ['#e8d8c8']});
    // ===== 中厨（封闭）：东墙燃气灶 + 油烟机 + 吊柜，北窗下水槽，电饭煲、调料、碗、砧板 =====
    const k1 = fr(12.55, 10.4, 'W'); FURN.counter(k1, {w: 3.6, d: .6, body: '#efece6', top: '#d4d0ca'}); FURN.stove(k1, .6, .3, {c: '#1e1e20'}); FURN.hood(k1, .6, {y: 1.55, w: .8, c: '#c8ccce'});
    FURN.riceCooker(k1, -.6, .3); FURN.kettle(k1, -1.2, .3); FURN.condiments(k1, 1.4, .45); FURN.wallCab(fr(12.55, 9.4, 'W'), {w: 1.4, y0: 1.5, y1: 2.3, c: '#efece6'}); FURN.wallCab(fr(12.55, 11.6, 'W'), {w: 1.0, y0: 1.5, y1: 2.3, c: '#efece6'});
    const k2 = fr(11.0, D - .05, 'S'); FURN.counter(k2, {w: 1.9, d: .6, body: '#efece6', top: '#d4d0ca'}); FURN.sink(k2, 0, .3); FURN.bowls(k2, .6, .35); FURN.board(k2, -.6, .3);
    b(10.05, 10.4, 1.6, 2.1, 10.0, 10.3, '#f2f2ee'); b(10.38, 10.4, 1.7, 1.75, 10.1, 10.14, '#3a8ad8');   // 燃气热水器
    // ===== 前厅：到顶玄关柜（换鞋凳）、穿衣镜、端景台（花、钥匙盘）、地垫 =====
    FURN.wardrobe(fr(14.9, 8.35, 'S'), {w: 1.9, h: 2.5, d: .4, c: '#e9e5dd', mirror: false}); FURN.shoeRack(fr(15.95, 5.1, 'W'), {w: .9, c: '#e9e5dd', d: .32});
    b(12.65, 12.67, .3, 1.95, 6.2, 6.9, '#d8e0e2');
    {const ec = fr(13.2, 4.45, 'N'); FURN.counter(ec, {w: 1.0, d: .32, h: .82, body: '#8a6a4a', top: '#ece8e1'}); ec.C(-.25, .16, .07, .82, 1.15, '#e8e4dc', 12); ec.S(-.25, 1.25, .16, .1, '#e8a0a8', 1.4); ec.C(.25, .16, .1, .82, .85, '#b9a27a', 12);}
    picture(13.2, 4.45, 1.75, .9, .6, 'N', (q, w, h) => {q.fillStyle = '#f0ece2'; q.fillRect(0, 0, w, h); q.fillStyle = '#c84a3a'; q.beginPath(); q.arc(w * .7, h * .35, h * .14, 0, 6.3); q.fill(); q.strokeStyle = '#4a4a4a'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, h * .8); q.lineTo(w * .3, h * .45); q.lineTo(w * .5, h * .7); q.lineTo(w * .75, h * .5); q.lineTo(w, h * .8); q.stroke(); q.strokeStyle = '#b9a27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    b(14.8, 15.6, 0, .01, 6.0, 7.0, '#5a544c');
    // ===== 书房兼茶室：北窗下书桌、东墙书架、中间实木茶台 + 两张茶凳 =====
    {const dk = fr(14.3, D - .05, 'S'); FURN.desk(dk, {w: 1.4, c: '#6a4e36', lampC: '#2a2a2a'}); FURN.chair(fr(14.3, 11.8, 'S'), 0, 0, '#3a3a3a');} FURN.bookshelf(fr(15.95, 9.8, 'W'), {w: 1.6, h: 2.3, d: .34, c: '#6a4e36'});
    {const tt = fr(13.6, 10.0, 'N'); FURN.table(tt, {w: 1.2, d: .6, h: .6, c: '#5a3a24', top: '#6a4a30'}); tt.B(-.35, .15, .6, .64, .1, .45, '#3a2a1c'); for (const [x, z] of [[-.25, .2], [-.12, .3], [0, .2]]) tt.C(x, z, .03, .64, .68, '#f2ece0', 8); tt.C(-.12, .28, .05, .64, .74, '#7a3a2a', 10);
      FURN.stool(fr(13.6, 9.6, 'N'), 0, 0, '#5a3a24'); FURN.stool(fr(13.6, 10.95, 'N'), 0, 0, '#5a3a24');}
    FURN.plant(fr(12.95, 12.15, 'S'), 0, 0, {s: .8, pot: '#8a7a66'});
    // ===== 25 楼电梯厅：两部电梯、对门 2502、消防栓箱 =====
    for (const u of [16.9, 19.1]) {b(u - .55, u + .55, 0, 2.4, 8.36, 8.4, '#b9a27a'); b(u - .48, u + .48, 0, 2.2, 8.34, 8.36, '#c8c4bc'); b(u - .005, u + .005, 0, 2.2, 8.33, 8.34, '#6a6e72');
      picture(u, 8.33, 2.55, .3, .16, 'S', (q, w, h) => {q.fillStyle = '#101418'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff5a3a'; q.font = `bold ${h * .7}px monospace`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('25', w / 2, h / 2);});}
    b(17.95, 18.05, 1.05, 1.35, 8.35, 8.38, '#c8ccce'); Cy(18, 8.34, .018, 1.12, 1.14, f.lampM, 8); Cy(18, 8.34, .018, 1.25, 1.27, f.lampM, 8);
    picture(CU[1] - .01, 6.5, 1.1, 1.0, 2.2, 'W', (q, w, h) => {q.fillStyle = '#4a4440'; q.fillRect(0, 0, w, h); q.strokeStyle = '#2a2622'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.fillStyle = '#c8b890'; q.fillRect(w * .78, h * .45, 10, 40); q.fillStyle = '#b9a27a'; q.fillRect(w * .4, h * .12, w * .2, 22); q.fillStyle = '#222'; q.font = `bold 18px sans-serif`; q.textAlign = 'center'; q.fillText('2502', w / 2, h * .12 + 17);});
    b(18.6, 19.6, .4, 1.6, 4.4, 4.62, '#b8282a'); picture(19.1, 4.63, 1.0, .9, 1.1, 'N', (q, w, h) => {q.fillStyle = '#c8302a'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2f2f2'; q.font = `bold ${w * .16}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('消火栓', w / 2, h * .25); q.fillStyle = '#9ad0e8'; q.fillRect(w * .15, h * .35, w * .7, h * .5);});
    picture(CU[0] + .01, 7.6, 1.5, .26, .36, 'E', (q, w, h) => {q.fillStyle = '#2e2a26'; q.fillRect(0, 0, w, h); q.fillStyle = '#d8c08a'; q.font = `bold ${w * .32}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('2501', w / 2, h / 2);});
    FURN.plant(fr(16.4, 4.85, 'N'), 0, 0, {s: 1.2, pot: '#3a3a3a'});

    // 入户门（2501）：深色木纹防盗门、指纹锁，按 F 开关
    const dg = new T.Group(); dg.position.set(UW - .1, 0, -6.0); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 280); q.fillStyle = '#4a3a2e'; q.fillRect(0, 0, 128, 280); q.strokeStyle = '#2e241c'; q.lineWidth = 2; for (let x = 8; x < 128; x += 10) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 3, 280); q.stroke();}
      q.strokeStyle = '#b9a27a'; q.lineWidth = 3; q.strokeRect(12, 14, 104, 252); q.fillStyle = '#1a1c1e'; q.fillRect(14, 126, 26, 50); q.fillStyle = '#4ab0e0'; q.fillRect(19, 136, 16, 4); q.fillStyle = '#c8b890'; q.fillRect(20, 150, 14, 18); return ctx.ctex(c, false);})(), roughness: .5, metalness: .2});
    dm.userData.toy = true; const leaf = new T.Mesh(new T.BoxGeometry(.07, 2.18, 1.0), dm); leaf.position.set(.06, 1.09, -.5); dg.add(leaf);
    let open = false, ang = 0; const setDoor = o => {open = o; toast(o ? '开门' : '关门', '湖畔润璟 2501');};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y25) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > UW - .2 && u < UW + .2 && v > 6.0 && v < 7.0;});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? -Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: UW, v: 6.5, r: 1.0, label: () => open ? ['关门', '2501 入户门'] : ['开门', '2501 · 指纹锁'], act: () => setDoor(!open)});
    addIA({id: 'down', u: 18, v: 7.9, r: .7, label: () => ['坐电梯下楼', '湖畔润璟 2 号楼 · 1 楼大堂'], act: () => goDown()});
    // 交互：三张床、电视、功夫茶、冰箱、做饭、两个淋浴、洗衣机、阳台看湖
    const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
    addIA({id: 'bed', u: 2.2, v: 2.0, r: 1.0, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 湖景大床'], act: () => KIT.sleep()});
    addIA({id: 'bed2', u: 8.9, v: 2.6, r: .8, own: true, label: () => ['在次卧睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed3', u: 12.9, v: 2.5, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'tv', u: 2.6, v: 6.4, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '75 寸挂墙电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 14.3, v: 10.3, r: .6, own: true, label: () => ['泡一壶功夫茶', '书房茶台 · 大红袍 · 体力 +8'], act: () => KIT.tea([13.48, 10.28])});
    addIA({id: 'fridge', u: 9.1, v: 7.8, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶杨桃汁' : '拿瓶杨桃汁 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的冰镇杨桃汁', id: 'home_ytz', st: 12})});
    addIA({id: 'cook', u: 11.4, v: 9.8, r: .9, own: true, label: () => ['做饭', '中厨燃气灶 · 炖姜母鸭或照菜谱做家常菜'], act: () => KIT.cook([12.25, 9.8], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '炖一锅姜母鸭', id: 'home_jmy', st: 30, d: '老姜、麻油炖的番鸭，满屋子香'})});
    addIA({id: 'shower', u: 6.6, v: .9, r: .6, own: true, label: () => ['冲个热水澡', '主卫 · 体力 +30'], act: () => KIT.shower([7.1, 1.7])});
    addIA({id: 'shower2', u: 11.1, v: 7.6, r: .6, own: true, label: () => ['冲个热水澡', '公共卫生间 · 体力 +30'], act: () => KIT.shower([12.1, 7.85])});
    addIA({id: 'washer', u: 15.1, v: 1.05, r: .7, own: true, label: () => ['洗一桶衣服', '储藏间 · 洗完直接烘干'], act: () => KIT.washer()});
    addIA({id: 'lake', u: -.5, v: 8.2, r: .8, label: () => ['看湖', '湖边水库 · 环湖步道'], act: () => toast('湖边水库', night() ? '对岸灯一圈一圈亮着，湖面很静' : '湖面在西边铺开，环湖步道上有人在跑步')});
  }

  // ---- 进出：楼下大堂 ↔ 25 楼电梯厅（坐电梯过场）----
  const standG = (() => {const [x, z] = L2W(18, D + 2.6), [tx, tz] = L2W(18, D); return {x, z, yaw: Math.atan2(tx - x, tz - z)};})();
  const P_ = () => ctx.__P;
  function goUp() {fl.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    fl.cut('🛗 电梯上行…', '1 → 25 楼 · 叮', () => {const [x, z] = L2W(18, 7.6), [tx, tz] = L2W(UW, 6.5); P.x = x; P.z = z; P.y = Y25; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => toast('湖畔润璟 2 号楼 · 25 楼', ctx.homes && ctx.homes.state().owned.includes('hupan') ? '2501 是你家 · 门口按 F 开门' : '2501 样板间 · 门口按 F 开门参观'), 2400);}
  function goDown() {const P = P_(); if (!P) return; fl.cut('🛗 电梯下行…', '25 → 1 楼', () => {if (ctx.teleport) ctx.teleport(standG.x, standG.z); P.x = standG.x; P.z = standG.z; P.y = ctx.ground(standG.x, standG.z); P.vy = 0; P.yaw = standG.yaw + Math.PI;}, () => toast('湖畔润璟', '湖边水库东岸 · 湖景四房'), 1800);}
  let nearDoor = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return; const vis = fl.built() && fl.g.visible; if (ph.visible === vis) ph.visible = !vis;
    const [u, v] = W2L(P.x, P.z); const n = walkMode() && !UI.busy() && u > CU[0] - 1 && u < CU[1] + 1 && v > D && v < D + 3.8 && Math.abs(P.y - g0) < 2.5;
    if (n !== nearDoor) {nearDoor = n; UI.prompt('hupan_door', n ? '按 F · 坐电梯上楼' : '', n ? '湖畔润璟 2 号楼 · 25 楼 2501' : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); nearDoor = false; UI.prompt('hupan_door', ''); goUp();}, true);
  return ctx.homeHupan = {fl, SITE, Y25, g0, stand: standG, goUp, goDown, L2W, W2L};
}
