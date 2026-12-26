import {freePix} from './freepix.js?v=1012';
import {refinedHome, accent} from './residence_finish.js?v=1012';
// ---------- 莲坂小区 13 号楼 402（生图建模 · 房地产一期 ①，2026-12-10）----------
// 现实：莲坂小区是 1990 年代的 6 层楼梯房小区（思明 · 湖滨南路一带）。同片区挂牌「莲坂地铁口 2 房南北通透」62.81 ㎡（方案见 docs/会话笔记/房地产-一期方案.md）
// 游戏地图这一片的 OSM 楼块都是后来的高层，中间有块绿地；整栋楼自己盖：长 18.4 × 深 8 米，一梯两户，6 层，南面阳台、北面单元门
// 外立面：米白马赛克砖 + 每层一道灰色腰线，窗户全装老式防盗网（外挑铁笼），阳台晾衣杆，屋顶水箱、太阳能热水器
// 402 室内（home_flat.js 搭，户型 home_plans.js PLANS.lianban）：瓷砖地、淡绿墙裙、木家具、吊扇；楼道是水磨石地、对门贴着春联
// 进出：北面单元门按 F「上楼」（过场），到 4 楼楼梯间；楼梯口按 F 下楼
import {makeFlat, makeWinLights, makeYardLights, FURN, makeWarp, OLDHOME} from './home_flat.js?v=1012';
import {sharedUI} from './mall_act.js?v=1012';

export const SITE = {x: 2316, z: -4624, a: 0};   // 楼的西南角（阳台不算）；a = 0：楼长边朝东西，南面是阳台
const FH = OLDHOME ? 2.9 : 3.15, BASE = .45, L = 18.4, D = 8, NF = 6, SU = [7.8, 10.6];   // 层高、勒脚、楼长、楼深、层数、楼梯间 u 范围（L、D、SU 是老户型尺寸，下面的 W 换成放大后的）
// 生图建模 12-12 房子放大 ×1.3（总策划）：层高 2.9 → 3.15（室内净高 2.95），平面墙线 × 1.3，家具不放大；两户对称，墙线也对称
const KX = 1.3, LU0 = [0, 2.9, 3.6, 5.1, 6.8, 7.8], W = makeWarp(KX, [...new Set([...LU0, ...LU0.map(x => +(L - x).toFixed(2))])], [-1.2, 0, 3.4, 3.6, 4.8, 5.4, 8]);
const L1 = W.u(L), D1 = W.v(D), SU1 = SU.map(W.u);   // 放大后的楼长、楼深、楼梯间

export function makeLianban(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  const g0 = ctx.ground(...L2W(L / 2, D / 2)), Y4 = g0 + BASE + 3 * FH, TOP = g0 + BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 外立面贴图：一层一条（u 用米，repeat = 1/L、1/FH，所以每层窗户位置都对得上 402 自己的真窗）----
  const PX = 80;
  const strip = (wins) => {const c = document.createElement('canvas'); c.width = Math.round(L1 * PX); c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#e3ddd1'; q.fillRect(0, 0, c.width, c.height); q.strokeStyle = 'rgba(150,140,125,.22)'; q.lineWidth = 1;
    for (let x = 0; x < c.width; x += 8) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x, c.height); q.stroke();} for (let y = 0; y < c.height; y += 8) {q.beginPath(); q.moveTo(0, y); q.lineTo(c.width, y); q.stroke();}
    for (let i = 0; i < 260; i++) {q.fillStyle = `rgba(120,105,85,${Math.random() * .12})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 8, 8);}
    q.fillStyle = '#c9c0b0'; q.fillRect(0, c.height - .16 * PX, c.width, .16 * PX);   // 楼板腰线
    q.fillStyle = 'rgba(90,80,70,.18)'; q.fillRect(0, c.height - .17 * PX, c.width, 2);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      q.fillStyle = k === 'door' ? '#4a3a30' : k === 'frost' ? '#b9c4c8' : '#46525b'; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'door' && k !== 'frost') {q.fillStyle = 'rgba(200,220,230,.22)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .45, t0); q.lineTo(x0 + (x1 - x0) * .7, t0); q.lineTo(x0 + (x1 - x0) * .25, t1); q.fill();}
      q.strokeStyle = '#c4c9c6'; q.lineWidth = 4; q.strokeRect(x0, t0, x1 - x0, t1 - t0); if (b - a > 1.1) {q.beginPath(); q.moveTo((x0 + x1) / 2, t0); q.lineTo((x0 + x1) / 2, t1); q.stroke();}
      q.fillStyle = '#d6d0c4'; q.fillRect(x0 - 4, t1, x1 - x0 + 8, 5);   // 窗台
      if (k === 'bar') {q.strokeStyle = 'rgba(95,103,100,.95)'; q.lineWidth = 2.2; const pad = 8; for (let x = x0 - pad; x <= x1 + pad; x += 9) {q.beginPath(); q.moveTo(x, t0 - 10); q.lineTo(x, t1 + 12); q.stroke();}
        for (const y of [t0 - 10, (t0 + t1) / 2, t1 + 12]) {q.lineWidth = 3; q.beginPath(); q.moveTo(x0 - pad, y); q.lineTo(x1 + pad, y); q.stroke();}
        q.fillStyle = 'rgba(0,0,0,.12)'; q.fillRect(x0 - pad, t1 + 12, x1 - x0 + pad * 2, 6);}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(PX / c.width, 1 / FH); t.anisotropy = 4; return freePix(t, '小区外墙');};
  const mir = w => w.flatMap(x => [x, [L - x[1], L - x[0], x[2], x[3], x[4]]]);
  const southW0 = mir([[.5, 2.0, .9, 2.3, 'win'], [2.3, 3.2, 0, 2.2, 'door'], [4.4, 7.0, .9, 2.3, 'bar'], [8.7, 9.2, 1.0, 1.8, 'bar']]);
  const northW0 = mir([[.7, 2.2, .9, 2.3, 'bar'], [3.4, 4.6, 1.0, 2.3, 'bar'], [5.6, 6.3, 1.5, 2.2, 'frost'], [8.6, 9.2, 1.2, 2.4, 'win']]);
  const southW = southW0.map(o => W.op(o, 'u')), northW = northW0.map(o => W.op(o, 'u'));
  const MAT = (o) => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(southW)}), northM = MAT({map: strip(northW)}), endM = MAT({map: strip([])});
  const roofM = MAT({map: (() => {const [c, q] = ctx.cv(128, 128); q.fillStyle = '#aaa49a'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#8e887e'; q.lineWidth = 3; q.strokeRect(0, 0, 128, 128); for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(60,50,40,${Math.random() * .1})`; q.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);} const t = ctx.ctex(c, true); t.repeat.set(2, 2); return t;})()});
  const paintM = MAT({color: '#ece8de'}), baseM = MAT({color: '#9d978d'});

  // ---- 外壳：带「米制 uv」的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北] ----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; shell.userData.homeShell = 'lianban'; scene.add(shell);
  const FAC = [endM, endM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {[u0, u1] = W.eu(u0, u1); [v0, v1] = W.ev(v0, v1); const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const swap = (k, m) => FAC.map((x, i) => i === k ? m : x);
  const y3 = BASE + 3 * FH, y4 = BASE + 4 * FH, yT = BASE + NF * FH;
  sbox(-.12, L + .12, 0, BASE, -.12, D + .12, Array(6).fill(baseM));                         // 勒脚
  sbox(0, SU[0], BASE, y3, 0, D, swap(0, paintM));                                         // 1～3 层：西户
  sbox(SU[1], L, BASE, y3, 0, D, swap(1, paintM));                                         //          东户
  sbox(SU[0], SU[1], BASE, y3, 0, 5.4, swap(5, paintM));                                   //          楼梯间南半（楼梯井往下看得见的面刷白）
  sbox(SU[0], SU[1], BASE, y3 - 1.6, 5.4, D);                                               //          楼梯井（4 楼往下看到半层平台为止）
  sbox(SU[0], SU[1], y3 - 1.6, y3, D - .12, D, swap(4, paintM));                            //          楼梯井北墙那一截
  sbox(SU[0], SU[1], y3, y4, 0, 3.4, swap(5, paintM));                                      // 4 层：楼梯间南半
  sbox(SU[1], L, y3, y4, 0, D, swap(1, paintM));                                            //       东户 401
  const ph = sbox(0, SU[1], y3, y4, 0, D);                                                  //       402 + 楼梯间的占位块：离得远、室内没画的时候顶上
  sbox(0, L, y4, yT, 0, D);                                                                 // 5～6 层
  // 屋顶：女儿墙、水箱、太阳能热水器、天线
  const BN = (u0, u1, y0, y1, v0, v1, m) => {const o = new T.Mesh(new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m); o.position.set((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); o.castShadow = true; shell.add(o); return o;};
  const B = (u0, u1, y0, y1, v0, v1, m) => {[u0, u1] = W.eu(u0, u1); [v0, v1] = W.ev(v0, v1); return BN(u0, u1, y0, y1, v0, v1, m);};
  const parM = MAT({color: '#dcd5c8'}), ironM = MAT({color: '#6f7774', roughness: .6, metalness: .3}), tankM = MAT({color: '#eeeeea'}), panelM = MAT({color: '#2a3a5a', roughness: .3, metalness: .4});
  B(0, L, yT, yT + .9, -.0, .15, parM); B(0, L, yT, yT + .9, D - .15, D, parM); B(0, .15, yT, yT + .9, 0, D, parM); B(L - .15, L, yT, yT + .9, 0, D, parM);
  {const t = new T.Mesh(new T.CylinderGeometry(.75, .75, 1.6, 16), tankM); t.position.set(W.u(9.2), yT + 1.4, -W.v(6)); shell.add(t); B(8.4, 10, yT, yT + .6, 5.2, 6.8, parM);
    for (const u of [3, 14]) {const p = new T.Mesh(new T.BoxGeometry(2, .05, 1.2), panelM); p.position.set(W.u(u), yT + 1.0, -W.v(4.5)); p.rotation.x = -.5; shell.add(p); const tk = new T.Mesh(new T.CylinderGeometry(.18, .18, 2, 10), tankM); tk.rotation.z = Math.PI / 2; tk.position.set(u, yT + 1.45, -5.1); shell.add(tk); B(u - .9, u - .85, yT, yT + 1.4, 4.9, 5.0, ironM); B(u + .85, u + .9, yT, yT + 1.4, 4.9, 5.0, ironM);}
    const an = new T.Mesh(new T.CylinderGeometry(.02, .02, 2.4, 6), ironM); an.position.set(W.u(16), yT + 1.2, -W.v(1)); shell.add(an);}
  // 阳台：每层东西各一个（402 那个的地面、洗衣机这些在室内里画），老式外挑铁笼 + 晾衣杆
  const barP = [], barM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), ironM, 4000); let nb = 0; const m4 = new T.Matrix4();
  const bar = (u0, u1, y0, y1, v0, v1) => {[u0, u1] = W.eu(u0, u1); [v0, v1] = W.ev(v0, v1); barN(u0, u1, y0, y1, v0, v1);};
  const barN = (u0, u1, y0, y1, v0, v1) => {if (nb >= 4000) return; m4.makeScale(u1 - u0, y1 - y0, v1 - v0); m4.setPosition((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); barM.setMatrixAt(nb++, m4);};
  const clothC = ['#c8574a', '#3f6a9a', '#e8e2d4', '#d8b04a', '#6a8a5a', '#f0f0f0', '#8a5a8a'], cl = [];
  for (let f = 0; f < NF; f++) for (const [a, b] of [[.3, 3.3], [L - 3.3, L - .3]]) {const yb = BASE + f * FH;
    B(a, b, yb - .12, yb + .02, -1.2, 0, parM); B(a, b, yb, yb + 1.0, -1.2, -1.08, parM); B(a, a + .12, yb, yb + 1.0, -1.2, 0, parM); B(b - .12, b, yb, yb + 1.0, -1.2, 0, parM);
    {const [A, Bb] = W.eu(a, b); for (let u = A + .08; u <= Bb - .07; u += .12) barN(u - .01, u + .01, yb + 1.0, yb + 2.65, -1.26, -1.24);}
    for (const y of [yb + 1.0, yb + 1.8, yb + 2.65]) {bar(a, b, y - .015, y + .015, -1.27, -1.23); bar(a - .01, a + .01, y - .015, y + .015, -1.25, 0); bar(b - .01, b + .01, y - .015, y + .015, -1.25, 0);}
    bar(a, b, yb + 2.65, yb + 2.7, -1.27, 0);
    if (f === NF - 1) B(a, b, yb + FH - .12, yb + FH, -1.3, 0, parM);
    if (!(f === 3 && a < 1)) {bar(a + .1, b - .1, yb + 2.25, yb + 2.27, -.5, -.48); if ((f + (a > 1 ? 1 : 0)) % 2 === 0) for (let k = 0; k < 4; k++) {const u = a + .5 + k * .62; cl.push([u, yb, clothC[(f * 3 + k + (a > 1 ? 2 : 0)) % clothC.length]]);}}}
  barM.count = nb; barM.instanceMatrix.needsUpdate = true; shell.add(barM);
  for (const [u, yb, c] of cl) B(u - .2, u + .2, yb + 1.55, yb + 2.25, -.51, -.47, MAT({color: c}));
  // 空调外机（南面客厅窗下、北面卧室窗边），挂在铁架上
  const acM = MAT({color: '#ecebe6'});
  for (let f = 0; f < NF; f++) {const yb = BASE + f * FH; if (f === 3) continue;
    if (f % 2 === 0) {B(5.0, 5.8, yb + .25, yb + .8, -.42, 0, acM); B(L - 5.8, L - 5.0, yb + .25, yb + .8, -.42, 0, acM);}
    if (f % 3 !== 1) {B(2.4, 3.2, yb + .2, yb + .75, D, D + .42, acM);}}
  // 单元门（北面楼梯间）：墨绿铁门、雨棚、门牌、信报箱
  const doorM = MAT({map: (() => {const [c, q] = ctx.cv(256, 300); q.fillStyle = '#2f5a48'; q.fillRect(0, 0, 256, 300); q.strokeStyle = '#1f3a30'; q.lineWidth = 6; q.strokeRect(6, 6, 244, 288); q.beginPath(); q.moveTo(128, 6); q.lineTo(128, 294); q.stroke();
    for (let y = 40; y < 140; y += 12) {q.beginPath(); q.moveTo(20, y); q.lineTo(236, y); q.stroke();} q.fillStyle = '#d8d0b8'; q.fillRect(150, 170, 40, 20); q.fillStyle = '#c8a040'; q.fillRect(110, 160, 8, 30); q.fillRect(138, 160, 8, 30); return ctx.ctex(c, false);})()});
  const signM = MAT({map: (() => {const [c, q] = ctx.cv(512, 160); q.fillStyle = '#1d4f8a'; q.fillRect(0, 0, 512, 160); q.strokeStyle = '#f4f4f0'; q.lineWidth = 6; q.strokeRect(8, 8, 496, 144); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.font = 'bold 60px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('莲坂小区 13 号', 256, 62); q.font = '30px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('1～6 层 · 101～602', 256, 122); return ctx.ctex(c, false);})()});
  const boxM = MAT({map: (() => {const [c, q] = ctx.cv(256, 192); q.fillStyle = '#5a8a6a'; q.fillRect(0, 0, 256, 192); q.strokeStyle = '#2f4a3a'; q.lineWidth = 3; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {q.strokeRect(6 + i * 62, 6 + j * 62, 58, 58); q.fillStyle = '#e8e0c8'; q.fillRect(14 + i * 62, 14 + j * 62, 30, 8); q.fillStyle = '#20302a'; q.fillRect(16 + i * 62, 40 + j * 62, 40, 3);} return ctx.ctex(c, false);})()});
  {const du = 9.2; B(du - 1.0, du + 1.0, BASE, BASE + 2.35, D, D + .02, MAT({color: '#5a5650'})); const d = new T.Mesh(new T.PlaneGeometry(1.6, 2.1), doorM); d.position.set(W.u(du), BASE + 1.05, -(D1 + .03)); d.rotation.y = Math.PI; shell.add(d);
    B(du - 1.3, du + 1.3, BASE + 2.45, BASE + 2.58, D, D + 1.1, parM); const sg = new T.Mesh(new T.PlaneGeometry(1.3, .4), signM); sg.position.set(W.u(du), BASE + 2.85, -(D1 + .02)); sg.rotation.y = Math.PI; shell.add(sg);
    const mb = new T.Mesh(new T.PlaneGeometry(.9, .68), boxM); mb.position.set(W.u(du + 1.7), BASE + 1.3, -(D1 + .03)); mb.rotation.y = Math.PI; shell.add(mb); B(du - 1.4, du + 1.4, 0, BASE, D, D + 1.4, baseM);}
  // 楼前铺一小块水泥地（单元门到草地）
  B(SU[0] - 1.5, SU[1] + 1.5, 0, .04, D, D + 4, MAT({color: '#b8b2a6', roughness: .95}));

  // ---- 夜里窗户亮灯：全楼 6 层 × 两户 + 楼道；402 自己那几扇（墙外皮在 −0.1）买下以后天黑必亮，人在 4 楼室内时不画（看得见真的屋里）----
  const WL = [];
  for (let f = 0; f < NF; f++) for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const um = (a + b) / 2, stair = um > SU1[0] && um < SU1[1], own = f === 3 && b <= SU1[0] + .01;
    const off = own || (f === 3 && stair && !south) ? .12 : .03; WL.push({x: um, y: BASE + f * FH + (y0 + y1) / 2, z: south ? off : -(D1 + off), ry: south ? 0 : Math.PI, w: b - a - .02, h: y1 - y0 - .02, k: stair ? 'stair' : own ? 'own' : k === 'bar' ? 'bar' : 'win'});}
  let fl = null;
  makeWinLights(ctx, shell, WL, {id: 'lianban', seed: 13, hide: () => {const P = ctx.__P; return !!(P && fl && fl.built() && Math.abs(P.y - Y4) < 2 && fl.g.visible && Math.hypot(...(([u, v]) => [u - 5.2, v - 5.2])(W2L(P.x, P.z))) < 11.7);}});
  // 夜灯（v692）：单元门雨棚下筒灯、楼四角和门前的路灯、南面草地两盏矮灯；门牌夜里发光
  makeYardLights(ctx, shell, [{u: W.u(9.2), v: D1 + .6, y: BASE + 2.42, k: 'down'}, {u: W.u(9.2), v: D1 + .05, y: BASE + 1.9, k: 'wall'}, {u: -3, v: D1 + 4, k: 'post'}, {u: L1 + 3, v: D1 + 4, k: 'post'}, {u: W.u(9.2) + 4.5, v: D1 + 6.5, k: 'post'}, {u: -3, v: -4, k: 'post'}, {u: L1 + 3, v: -4, k: 'post'}, {u: W.u(4.5), v: -2.6, k: 'garden'}, {u: W.u(14), v: -2.6, k: 'garden'}], {glow: [signM]});

  // ---- 外壳碰撞：楼身、阳台都挡人（402 室内和楼梯间那一块除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + yT + 1.5) return false; const [u, v] = W2L(x, z); if (u < -.15 || u > L1 + .15 || v < -1.3 || v > D1 + .15) return false;
    if (u > SU1[0] - 1.2 && u < SU1[1] + 1.2 && v > D1 && y < g0 + BASE + .5) return false;   // 单元门前那块台阶
    if (fl && fl.built() && fl.inside(x, z, y)) return false; return true;});

  // ---- 402 室内 + 4 楼楼梯间 ----
  fl = makeFlat(ctx, {id: 'lianban', name: '莲坂小区 13 号 402', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y4}, W: L, D, H: OLDHOME ? 2.75 : 2.95, warp: W, probe: [5.5, 2.0], mood: true, bb: [-.2, -1.3, SU[1] + .1, D + .2],
    style: {paint: '#f1eee6', skirt: '#b4c3ab', skirtH: 1.05, frame: '#c4c9c6', bar: '#6f7774', door: '#8a5a3a', doorFrame: '#7a4e30', sill: '#d6d0c4', wallTile: '#eef0ec', skirting: '#cdbfa6', age: .028, rod: '#8a6a4a'},
    build: f => buildFlat(f)});
  function buildFlat(f) {
    const {B: b, Cy, floor, ceiling, wall, tiles, picture, fan, lamp, tube, panel, pool, addWalk, addSolid, addIA, KIT, fr} = f, H = f.H;
    // 地面
    floor(0, 0, 7.8, 4.8, 'tile', ['#e3d8c4', '#a99c84', .5]); floor(0, 4.8, 2.9, 8, 'tile', ['#e3d8c4', '#a99c84', .5]);
    floor(2.9, 4.8, 6.8, 8, 'stile'); floor(.3, -1.2, 3.3, 0, 'terr', ['#c9c4ba'], .022); floor(7.8, 3.4, 10.6, 5.4, 'terr');
    ceiling(0, 0, 7.8, 8); ceiling(7.8, 3.4, 10.6, 5.4, '#ece8de', FH - .02);
    for (const r of [[0, 0, 3.6, 3.6], [3.6, 0, 7.8, 3.6], [0, 3.6, 7.8, 4.8], [0, 4.8, 2.9, 8], [2.9, 4.8, 5.1, 8], [5.1, 4.8, 6.8, 8], [.3, -1.2, 3.3, 0], [7.8, 3.4, 10.6, 5.4]]) addWalk(...r);
    // 外墙（厚 0.2，做到层高 2.9 跟上下层外壳接上）：南、北贴外立面，西山墙；东墙对着楼梯间，两面都是白墙
    const ext = {t: .2, h: FH};
    wall(0, 0, 7.8, 0, [[.5, 2.0, .9, 2.3, 'win', 0, {cur: '#c9b48c'}], [2.3, 3.2, 0, 2.2, 'door'], [4.4, 7.0, .9, 2.3, 'bar', 0, {cur: '#9fb09a'}]], {...ext, out: 'S', outer: southM});
    wall(0, 8, 7.8, 8, [[.7, 2.2, .9, 2.3, 'bar', 0, {cur: '#b9c7d2'}], [3.4, 4.6, 1.0, 2.3, 'bar'], [5.6, 6.3, 1.5, 2.2, 'frost']], {...ext, out: 'N', outer: northM});
    wall(0, 0, 0, 8, [], {...ext, out: 'W', outer: endM});
    wall(7.8, 0, 7.8, 8, [[3.7, 4.7, 0, 2.1, 'door']], {t: .2, h: FH});
    // 楼梯间的墙：北墙（窗）、东墙（对门 401）、南墙
    wall(SU[0], 8, SU[1], 8, [[8.6, 9.2, 1.2, 2.4, 'win'], [9.2, 9.8, 1.2, 2.4, 'win']], {...ext, out: 'N', outer: northM});
    wall(SU[1], 3.4, SU[1], 8, [], {t: .12, h: FH}); wall(SU[0], 3.4, SU[1], 3.4, [], {t: .12, h: FH});
    // 内墙
    wall(0, 3.6, 3.6, 3.6, [[2.45, 3.35, 0, 2.05, 'door', -1]]); wall(3.6, 3.6, 7.8, 3.6, [[4.2, 7.2, 0, 2.4, 'door']]); wall(3.6, 0, 3.6, 3.6);
    wall(0, 4.8, 2.9, 4.8, [[1.55, 2.45, 0, 2.05, 'door', 1]]); wall(2.9, 4.8, 5.1, 4.8, [[3.15, 4.05, 0, 2.05, 'door', 1]]); wall(5.1, 4.8, 6.8, 4.8, [[5.35, 6.15, 0, 2.05, 'door', -1]]); wall(6.8, 4.8, 7.8, 4.8);
    wall(2.9, 4.8, 2.9, 8); wall(5.1, 4.8, 5.1, 8); wall(6.8, 4.8, 6.8, 8);
    b(7.0, 7.6, 0, 2.0, 4.73, 4.745, '#9a6b45'); b(7.48, 7.52, .95, 1.05, 4.71, 4.73, '#c8a040'); addSolid(6.85, 4.85, 7.75, 7.95);   // 储物间：关着的门
    // 墙砖：厨房、卫生间
    tiles(2.95, 7.9, 5.05, 7.9, 0, .95, 'S', 0); tiles(5.05, 4.85, 5.05, 7.9, 0, 1.75, 'W', 0);
    tiles(5.15, 4.85, 5.15, 7.9, 0, 2.0, 'E', 0); tiles(6.75, 4.85, 6.75, 7.9, 0, 2.0, 'W', 0); tiles(5.15, 7.9, 6.75, 7.9, 0, 1.45, 'S', 0);
    // 灯、吊扇
    fan(1.8, 1.9); fan(5.7, 1.8); lamp(1.45, 6.4, .25); tube(4.0, 6.3, 1.0); lamp(5.95, 6.4, .18); lamp(5.0, 4.2, .15); lamp(9.2, 4.4, .12);
    // 墙上的老式日光灯（主卧北墙、客厅南墙窗上）：白铁灯架 + 灯管，天黑了亮
    b(.55, 1.85, 2.42, 2.52, 3.5, 3.55, '#eeece6'); b(.6, 1.8, 2.44, 2.5, 3.45, 3.5, f.lampM); pool(1.2, 2.6, 1.5);
    b(4.55, 5.85, 2.42, 2.52, .1, .15, '#eeece6'); b(4.6, 5.8, 2.44, 2.5, .15, .2, f.lampM); pool(5.2, 1.4, 1.6);
    // 开关、插座
    panel(7.7, 4.95, 1.35, 'W', 'sw', 2); panel(2.25, 3.55, 1.35, 'S'); panel(1.4, 4.85, 1.35, 'N'); panel(4.2, 4.85, 1.35, 'N'); panel(6.3, 4.85, 1.35, 'N');
    panel(7.7, 2.65, .3, 'W', 'so', 2); panel(.1, 3.3, .35, 'E', 'so'); panel(.1, .65, .35, 'E', 'so'); panel(2.85, 6.3, .9, 'W', 'so'); panel(3.35, 7.9, 1.1, 'S', 'so', 2); panel(7.7, 2.85, .3, 'W', 'so'); panel(5.05, 5.0, 1.2, 'W', 'so'); panel(3.65, 2.9, .3, 'E', 'so');

    // 主卧：1.5 米木床（碎花被）、两个床头柜、带镜大衣柜、结婚照
    f.rigid(.05, 2.0, () => {FURN.bed(fr(.05, 2.0, 'E'), {w: 1.5, l: 2.0, wood: '#8a5a3a', sheet: '#c77b6a', turn: '#f2e6d4'}); FURN.nightstand(fr(.05, .95, 'E')); FURN.nightstand(fr(.05, 3.05, 'E'));});
    FURN.wardrobe(fr(3.55, 1.7, 'W'), {w: 1.6, c: '#9a6b45'});
    picture(.1, 2.0, 1.6, .9, .6, 'E', (q, w, h) => {q.fillStyle = '#8a5a3a'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8dcc8'; q.fillRect(12, 12, w - 24, h - 24); q.fillStyle = '#c84a4a'; q.fillRect(w * .3, h * .3, w * .16, h * .5); q.fillStyle = '#2a2a2a'; q.fillRect(w * .52, h * .28, w * .16, h * .52); q.fillStyle = '#f0d8c0'; q.beginPath(); q.arc(w * .38, h * .26, 12, 0, 6.3); q.arc(w * .6, h * .24, 12, 0, 6.3); q.fill();});
    // 客厅：木沙发 + 功夫茶几、电视柜 + 电视、方桌红塑料凳、冰箱、挂历、山水画
    if(refinedHome){
      accent(fr(3.655,1.8,'E'),2.48,2.52,'#744933','#d3c6ae');
      FURN.rug(fr(4.08,1.8,'E'),{w:2.21,d:1.93,c:'#795447'});
    }
    FURN.sofaWood(fr(3.65, 1.8, 'E'), {w: 1.8, cush: '#a9b79a'}); FURN.teaTable(fr(4.55, 1.8, 'E'));
    const ts = fr(7.75, 1.8, 'W'); FURN.tvStand(ts, {w: 1.2, h: .5}); FURN.tvBox(ts, {w: .8, h: .48, y: .5}); f.addTV(7.75 - .17, 1.8, .805, .76, .44, 'W');
    const dt = fr(6.4, .35, 'N'); FURN.table(dt, {w: .8, d: .8, c: '#8a5a3a'}); FURN.stool(dt, -.6, .4); FURN.stool(dt, .6, .4); FURN.stool(dt, 0, 1.0, '#2f6fae');
    FURN.fridge(fr(7.75, 3.25, 'W'), {h: 1.55, c: '#eceee8'}); FURN.plantStand(fr(3.95, 3.2, 'N'), 0, 0, {s: .75});   // 沙发北头和隔墙之间的角落：花架 + 绿萝 b(7.0, 7.6, 0, .01, 3.85, 4.6, '#8a3a2a');
    // 年画「年年有余」（客厅门洞左边）、电视上方的挂钟
    picture(3.95, 3.55, 1.6, .42, .58, 'S', (q, w, h) => {q.fillStyle = '#f4ead2'; q.fillRect(0, 0, w, h); q.fillStyle = '#c62a2a'; q.fillRect(0, 0, w, 10); q.fillRect(0, h - 10, w, 10); q.fillStyle = '#f0c8a8'; q.beginPath(); q.arc(w * .5, h * .34, w * .16, 0, 6.3); q.fill(); q.fillStyle = '#d42a22'; q.fillRect(w * .3, h * .44, w * .4, h * .26);
      q.fillStyle = '#e8862e'; q.beginPath(); q.ellipse(w * .5, h * .62, w * .3, h * .1, -.3, 0, 6.3); q.fill(); q.fillStyle = '#2a2a2a'; q.fillRect(w * .44, h * .26, 5, 5); q.fillRect(w * .54, h * .26, 5, 5); q.fillStyle = '#3a8a3a'; q.beginPath(); q.ellipse(w * .2, h * .8, w * .12, h * .06, .5, 0, 6.3); q.fill();
      q.fillStyle = '#c62a2a'; q.font = `bold ${w * .13}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('年年有余', w / 2, h * .93);});
    picture(7.69, 1.8, 2.15, .34, .34, 'W', (q, w, h) => {q.fillStyle = '#6a4028'; q.beginPath(); q.arc(w / 2, h / 2, w / 2, 0, 6.3); q.fill(); q.fillStyle = '#f6f2e6'; q.beginPath(); q.arc(w / 2, h / 2, w * .42, 0, 6.3); q.fill(); q.fillStyle = '#222';
      for (let i = 0; i < 12; i++) {const a = i / 12 * 6.283; q.fillRect(w / 2 + Math.cos(a) * w * .36 - 2, h / 2 + Math.sin(a) * h * .36 - 2, 4, 4);} q.strokeStyle = '#222'; q.lineWidth = 5; q.beginPath(); q.moveTo(w / 2, h / 2); q.lineTo(w / 2 + w * .2, h / 2 - h * .1); q.stroke(); q.lineWidth = 3; q.beginPath(); q.moveTo(w / 2, h / 2); q.lineTo(w / 2 - w * .05, h / 2 - h * .32); q.stroke();});
    picture(3.66, 3.15, 1.7, .36, .5, 'E', (q, w, h) => {q.fillStyle = '#fbf6ea'; q.fillRect(0, 0, w, h); q.fillStyle = '#c62a2a'; q.fillRect(0, 0, w, h * .3); q.fillStyle = '#fff'; q.font = `bold ${w * .2}px sans-serif`; q.textAlign = 'center'; q.fillText('2026', w / 2, h * .2);
      q.fillStyle = '#333'; q.font = `${w * .09}px sans-serif`; for (let i = 0; i < 31; i++) q.fillText(String(i + 1), w * (.12 + (i % 7) * .127), h * (.42 + Math.floor(i / 7) * .12)); q.fillStyle = '#c62a2a'; q.font = `bold ${w * .11}px sans-serif`; q.fillText('十二月', w / 2, h * .96);});
    picture(3.66, 1.8, 1.55, 1.1, .45, 'E', (q, w, h) => {const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8e0cc'); gr.addColorStop(1, '#d4c8ac'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(60,70,60,.55)'; for (let k = 0; k < 3; k++) {q.beginPath(); q.moveTo(0, h * .85); for (let x = 0; x <= w; x += 8) q.lineTo(x, h * (.5 + .25 * Math.sin(x / w * 6 + k * 2) - k * .08)); q.lineTo(w, h); q.lineTo(0, h); q.fill();} q.strokeStyle = '#6a4a2a'; q.lineWidth = 8; q.strokeRect(0, 0, w, h);});
    // 次卧：1.2 米单人床、书桌台灯、书架、奖状
    f.rigid(.05, 7.9, () => {FURN.bed(fr(.05, 7.3, 'E'), {w: 1.2, l: 2.0, sheet: '#6f93b8', turn: '#e8eef2'}); FURN.nightstand(fr(.05, 6.45, 'E'), '#8a5a3a', {clock: false});}); const dk = fr(2.85, 5.6, 'W'); FURN.desk(dk, {w: 1.1}); FURN.chair(dk, 0, .75); FURN.bookshelf(fr(.05, 5.3, 'E'), {w: .9, h: 1.6});
    picture(1.45, 7.86, 1.65, .5, .36, 'S', (q, w, h) => {q.fillStyle = '#f6efd8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#c8a040'; q.lineWidth = 8; q.strokeRect(4, 4, w - 8, h - 8); q.fillStyle = '#c62a2a'; q.font = `bold ${w * .16}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('奖  状', w / 2, h * .4); q.fillStyle = '#555'; q.font = `${w * .06}px sans-serif`; q.fillText('三好学生', w / 2, h * .7);});
    // 厨房：L 形瓷砖台面、水槽、双眼煤气灶 + 抽油烟机、液化气罐
    f.rigid(5.05, 7.95, () => {
    const k1 = fr(4.0, 7.95, 'S'); FURN.counter(k1, {w: 2.1, d: .6, body: '#e6e2d8', top: '#cfd3cf'}); FURN.sink(k1, .5, .3);
    const k2 = fr(5.05, 6.4, 'W'); FURN.counter(k2, {w: 1.3, d: .6, body: '#e6e2d8', top: '#cfd3cf'}); FURN.stove(k2, 0, .3); FURN.hood(k2, 0, {y: 1.6, w: .75});
    Cy(4.75, 5.35, .16, 0, .6, '#9aa4ae', 12); Cy(4.75, 5.35, .05, .6, .7, '#6a7078', 8);
    FURN.wallCab(fr(5.05, 5.45, 'W'), {w: .8, y0: 1.5, y1: 2.15, c: '#e6e2d8'}); FURN.wallCab(fr(5.05, 7.25, 'W'), {w: .6, y0: 1.5, y1: 2.15, c: '#e6e2d8'});
    FURN.condiments(k1, .9, .4); FURN.bowls(k1, .05, .35); FURN.board(k1, -.4, .3); FURN.riceCooker(k1, -.82, .32); FURN.kettle(k2, -.5, .3);
    b(3.1, 3.5, 1.3, 1.32, 7.86, 7.9, '#c8ccce'); for (const u of [3.15, 3.27, 3.39]) b(u, u + .05, 1.08, 1.3, 7.84, 7.86, '#8a8e90');   // 墙上挂锅铲勺子
    });
    // 卫生间：坐便、洗手盆 + 镜子、电热水器、淋浴 + 浴帘
    FURN.toilet(fr(5.95, 7.95, 'S')); FURN.basin(fr(5.15, 5.6, 'E'), {mirror: false}); FURN.mirrorCab(fr(5.15, 5.6, 'E')); FURN.towelRack(fr(6.75, 7.5, 'W'), {w: .5, towels: ['#e8a0a0', '#a0c0e0']}); FURN.mopBucket(fr(5.35, 7.6, 'E'), 0, 0); FURN.heater(fr(6.75, 5.3, 'W')); FURN.shower(fr(6.75, 6.4, 'W'), {curtain: '#cfe0e8'});
    // 过道：鞋柜
    FURN.shoeRack(fr(6.6, 4.78, 'S'), {d: .25});   // 浅一点：进门走 v 4.2 那条线不碰
    // 阳台：洗衣机、晾衣杆上的衣服、盆栽
    FURN.washer(fr(.35, -.6, 'E')); const pl = fr(3.0, -.25, 'S'); FURN.plant(pl, 0, 0, {s: .9}); FURN.plant(pl, .4, -.4, {s: .7, leaf: '#5a8a3a'});
    for (const v of [-.45, -.95]) b(.4, 3.2, 2.25, 2.27, v - .01, v + .01, '#c8ccce'); for (const [u, v, c] of [[1.2, -.45, '#c84a3a'], [1.7, -.45, '#f0f0f0'], [2.2, -.95, '#3f6a9a'], [1.0, -.95, '#e8d080']]) b(u - .22, u + .22, 1.6, 2.24, v - .02, v + .02, c);
    addSolid(.25, -1.3, 3.35, -1.08); addSolid(.25, -1.3, .42, 0); addSolid(3.18, -1.3, 3.35, 0);

    // 防盗门（402）：暗红色，贴「福」，按 F 开关
    const DV = f.W ? f.W.door(3.7, 4.7, 'v') : [3.7, 4.7], DU = f.W ? f.W.u(7.8) : 7.8; const dg = new T.Group(); dg.position.set(DU - .1, 0, -DV[0]); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 280); q.fillStyle = '#7a2a22'; q.fillRect(0, 0, 128, 280); q.strokeStyle = '#5a1a14'; q.lineWidth = 4; for (const [x, y, w, h] of [[12, 14, 104, 110], [12, 140, 104, 126]]) q.strokeRect(x, y, w, h);
      q.fillStyle = '#d8b040'; q.fillRect(96, 130, 8, 26); q.fillStyle = '#d42a22'; q.save(); q.translate(64, 70); q.rotate(Math.PI / 4); q.fillRect(-26, -26, 52, 52); q.restore(); q.fillStyle = '#f0d060'; q.font = 'bold 36px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.save(); q.translate(64, 72); q.rotate(Math.PI); q.fillText('福', 0, 0); q.restore(); return ctx.ctex(c, false);})(), roughness: .5, metalness: .2});
    dm.userData.toy = true; const leaf = new T.Mesh(new T.BoxGeometry(.06, 2.08, 1.0), dm); leaf.position.set(.06, 1.04, -.5); dg.add(leaf);
    let open = false, ang = 0; const setDoor = o => {open = o; toast(o ? '开门' : '关门', '莲坂小区 13 号 402');};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y4) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > DU - .18 && u < DU + .18 && v > DV[0] && v < DV[1];});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? -Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: 7.8, v: 4.2, r: 1.0, label: () => open ? ['关门', '402 防盗门'] : ['开门', '402 防盗门 · 莲坂小区 13 号'], act: () => setDoor(!open)});
    // 楼梯间：水磨石平台、往下 / 往上的梯段、扶手、对门 401（春联）、电表箱、小广告
    f.rigid(9.2, 5.4, () => {
    const sc = '#c9c4ba', st0 = .161, sd = .18;
    for (let i = 0; i < 9; i++) {b(9.25, 10.5, -1.62, -(i + 1) * st0, 5.4 + i * sd, 5.4 + (i + 1) * sd, sc); b(7.9, 9.15, (i + 1) * st0 - .32, (i + 1) * st0, 5.4 + i * sd, 5.4 + (i + 1) * sd, sc);}
    b(7.9, 10.5, -1.62, -1.45, 7.02, 7.9, sc); b(7.9, 10.5, 1.3, 1.45, 7.02, 7.9, sc); addSolid(7.85, 5.42, 10.55, 7.95);
    {const rm = new T.MeshStandardMaterial({color: '#6a4a2c', roughness: .6}); rm.userData.toy = true; const len = Math.hypot(1.62, 1.45);
      for (const [y0, dy] of [[0, -1.45], [0, 1.45]]) {const r = new T.Mesh(new T.BoxGeometry(.06, .05, len), rm); r.position.set(f.W ? f.W.u(9.2) : 9.2, .95 + y0 + dy / 2, -(f.W ? f.W.v(5.4 + .81) : 5.4 + .81)); r.rotation.x = Math.atan2(dy, 1.62); f.g.add(r);}
      for (let i = 0; i <= 9; i += 3) {b(9.19, 9.21, -(i) * st0, -(i) * st0 + .95, 5.4 + i * sd - .01, 5.4 + i * sd + .01, '#4a4a4a'); b(9.19, 9.21, i * st0, i * st0 + .95, 5.4 + i * sd - .01, 5.4 + i * sd + .01, '#4a4a4a');}
      b(7.85, 9.2, .92, .97, 5.37, 5.43, rm); b(9.2, 10.55, .92, .97, 5.37, 5.43, rm);}
    });
    if (f.W) {b(7.9, 10.5, -1.62, -1.45, 7.0, 7.95, '#c9c4ba'); b(7.9, 10.5, 1.3, 1.45, 7.0, 7.95, '#c9c4ba');}   // 放大后楼梯整组平移，北边平台补到墙
    f.rigid(SU[1], 4.22, () => {
    picture(SU[1] - .07, 4.22, 1.05, .95, 2.05, 'W', (q, w, h) => {q.fillStyle = '#6a2a22'; q.fillRect(0, 0, w, h); q.strokeStyle = '#4a1a14'; q.lineWidth = 4; q.strokeRect(20, 30, w - 40, h * .42); q.strokeRect(20, h * .52, w - 40, h * .42); q.fillStyle = '#d8b040'; q.fillRect(w * .78, h * .5, 8, 24);
      q.fillStyle = '#d42a22'; q.save(); q.translate(w / 2, h * .25); q.rotate(Math.PI / 4); q.fillRect(-34, -34, 68, 68); q.restore(); q.fillStyle = '#f0d060'; q.font = `bold 44px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('福', w / 2, h * .25);});
    for (const [v, txt] of [[3.55, '春风得意万事顺'], [4.89, '家和人兴百业旺']]) picture(SU[1] - .07, v, 1.05, .16, 1.6, 'W', (q, w, h) => {q.fillStyle = '#d42a22'; q.fillRect(0, 0, w, h); q.fillStyle = '#f0d060'; q.font = `bold ${w * .62}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; [...txt].forEach((ch, i) => q.fillText(ch, w / 2, h * (i + .5) / txt.length));});
    picture(SU[1] - .07, 4.22, 2.25, 1.15, .2, 'W', (q, w, h) => {q.fillStyle = '#d42a22'; q.fillRect(0, 0, w, h); q.fillStyle = '#f0d060'; q.font = `bold ${h * .7}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('出入平安', w / 2, h / 2);});
    });
    b(SU[1] - .2, SU[1] - .06, 1.5, 2.1, 5.0, 5.35, '#c8c4b8'); picture(SU[1] - .21, 5.17, 1.8, .3, .5, 'W', (q, w, h) => {q.fillStyle = '#c8c4b8'; q.fillRect(0, 0, w, h); q.fillStyle = '#333'; for (let i = 0; i < 4; i++) q.fillRect(w * .15, h * (.12 + i * .2), w * .7, h * .12);});
    picture(9.0, 3.47, 1.4, .5, .3, 'N', (q, w, h) => {q.fillStyle = '#ece8de'; q.fillRect(0, 0, w, h); for (const [x, y, c, t] of [[.05, .1, '#f6e04a', '开锁换锁'], [.5, .45, '#f2f2f2', '疏通管道'], [.1, .62, '#8ad0f0', '家电维修']]) {q.fillStyle = c; q.fillRect(x * w, y * h, w * .42, h * .3); q.fillStyle = '#c62a2a'; q.font = `bold ${h * .16}px sans-serif`; q.fillText(t, x * w + 6, y * h + h * .2);}});
    addIA({id: 'down', u: 9.9, v: 5.1, r: .75, label: () => ['下楼', '莲坂小区 13 号 · 回到楼下'], act: () => goDown()});
    // 交互：床、电视、茶、冰箱、灶台、淋浴、洗衣机
    addIA({id: 'bed', u: 1.3, v: 2.0, r: 1.3, own: true, label: () => [ctx.game && ctx.game.isNight && ctx.game.isNight() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed2', u: 1.3, v: 7.2, r: 1.0, own: true, label: () => ['在次卧睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'tv', u: 4.45, v: 1.8, r: .95, label: () => [f.tvOn() ? '关电视' : '开电视', '老沙发上看一会儿'], act: () => KIT.tv()});
    addIA({id: 'tv2', u: 7.0, v: 1.8, r: .6, label: () => ['开 / 关电视', '电视柜'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 5.35, v: 1.8, r: .5, own: true, label: () => ['泡一壶功夫茶', '铁观音 · 体力 +8'], act: () => KIT.tea([4.85, 1.8])});
    addIA({id: 'fridge', u: 6.85, v: 3.25, r: .8, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶汽水' : '拿瓶汽水 · 体力 +10'], act: () => KIT.fridge()});
    addIA({id: 'cook', u: 4.05, v: 6.4, r: 1.0, own: true, label: () => ['做饭', '煤气灶 · 煮面线糊或照菜谱做家常菜'], act: () => KIT.cook([4.75, 6.7])});
    addIA({id: 'shower', u: 6.25, v: 6.3, r: .75, own: true, label: () => ['冲个热水澡', '体力 +30'], act: () => KIT.shower([6.3, 6.4])});
    addIA({id: 'washer', u: 1.0, v: -.6, r: .8, own: true, label: () => ['洗一桶衣服', '阳台洗衣机 · 40 分钟'], act: () => KIT.washer()});
  }

  // ---- 进出：楼下单元门 ↔ 4 楼楼梯间 ----
  const standG = (() => {const [x, z] = L2W(W.u(9.2), D1 + 2.2), [tx, tz] = L2W(W.u(9.2), D1); return {x, z, yaw: Math.atan2(tx - x, tz - z)};})();
  const P_ = () => ctx.__P;
  function goUp() {fl.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    fl.cut('🚶 爬楼梯…', '一楼、二楼、三楼……到 4 楼', () => {const [x, z] = L2W(W.u(9.4), W.v(4.2)), [tx, tz] = L2W(W.u(7.8), W.v(4.2)); P.x = x; P.z = z; P.y = Y4; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => toast('莲坂小区 13 号 · 4 楼', ctx.homes && ctx.homes.state().owned.includes('lianban') ? '402 是你家 · 门口按 F 开门' : '402 样板间 · 门口按 F 开门参观'), 2200);}
  function goDown() {const P = P_(); if (!P) return; fl.cut('🚶 下楼…', '四楼、三楼、二楼……', () => {if (ctx.teleport) ctx.teleport(standG.x, standG.z); P.x = standG.x; P.z = standG.z; P.y = ctx.ground(standG.x, standG.z); P.vy = 0; P.yaw = standG.yaw + Math.PI;}, () => toast('莲坂小区 13 号', '湖滨南路 · 莲坂'), 1800);}
  let nearDoor = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return; const vis = fl.built() && fl.g.visible; if (ph.visible === vis) ph.visible = !vis;
    const [u, v] = W2L(P.x, P.z); const n = walkMode() && !UI.busy() && u > SU1[0] && u < SU1[1] && v > D1 && v < D1 + 3.2 && Math.abs(P.y - g0) < 2.5;
    if (n !== nearDoor) {nearDoor = n; UI.prompt('lianban_door', n ? '按 F · 上楼' : '', n ? '莲坂小区 13 号 · 4 楼 402' : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); nearDoor = false; UI.prompt('lianban_door', ''); goUp();}, true);
  return ctx.homeLianban = {fl, SITE, Y4, g0, stand: standG, goUp, goDown, L2W, W2L};
}
