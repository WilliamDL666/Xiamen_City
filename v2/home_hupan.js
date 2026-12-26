import {freePix} from './freepix.js?v=1012';
import {refinedHome, rugPattern} from './residence_finish.js?v=1012';
// ---------- 湖畔润璟 2 号楼 2501（生图建模 · 房地产一期 ③，2026-12-10；v688 照开发商 E 户型重排）----------
// 现实：湖畔润璟在湖里区湖边水库片区（金盛路与金湫路交叉口西北），五栋纯板式高层、2 梯 2 户（网易房产介绍）；
// 户型照吉屋网「华润建发湖畔润璟 E 户型 170 ㎡」开发商户型图（东西镜像，入户门对着电梯厅）：南面 6 米多宽横厅落地窗、南北双阳台、双套房（主卧套房带浴缸 + 次卧套房），
// 另有转角窗大次卧、儿童房、封闭厨房、公卫（方案见 docs/会话笔记/房地产-一期方案.md）
// 游戏地图（map.json）小区名在 (7515, −5292)，湖边水库的水面在它西北 350～550 米：楼转到南立面（客厅、南阳台、次卧套房）正对湖
// 外立面没找到实景照片：照开发商效果图的样子——浅米灰石材感外墙 + 大玻璃 + 香槟金竖线条，顶上一圈框架
// 进出：楼北面大堂按 F「坐电梯」到 25 楼电梯厅；电梯口按 F 下楼
import {makeFlat, makeWinLights, makeYardLights, FURN, makeWarp, OLDHOME, OLDLOOK} from './home_flat.js?v=1012';
import {sharedUI} from './mall_act.js?v=1012';

const FH = 3.15, BASE = .6, NF = 32, FL = 24, UW = 16, CU = [16, 20], L = 36, DU = 9.75, LB = [14, 22];
// 层高、勒脚、层数、2501 在第 25 层（下标 24）、一户宽、核心筒、楼长、楼深（北阳台另外伸出去）、25 楼电梯厅 u 范围
const CENTER = {x: 7504.97, z: -5292.03}, A = -.44 - Math.PI / 2;
// 生图建模 12-12 房子放大 ×1.25（总策划：v762 的 ×1.12 看不出差别，返工）：净高 2.9 → 2.95，平面墙线 × 1.12，家具不放大；楼中心不动（SITE 按放大后的楼长、楼深算）
const KX = 1.25, LUI = [0, 2.45, 3.8, 5.2, 6.9, 9.9, 12.3, 13.3, 14, 14.3, 16, 20, 22];
const W = makeWarp(KX, [...new Set([...LUI, ...LUI.map(x => +(L - x).toFixed(2))])], [0, 2.0, 4.3, 5.2, 6.3, 7.6, 9.75, 10.5, 10.7]);
const L1 = W.u(L), DU1 = W.v(DU), CU1 = CU.map(W.u), LB1 = LB.map(W.u), UW1 = W.u(UW);   // 楼中心（v686 定的位置不动）；转角：南立面朝西北偏西，正对湖边水库
export const SITE = (() => {const ca = Math.cos(A), sa = Math.sin(A), u = L1 / 2, v = DU1 / 2; return {x: CENTER.x - (u * ca - v * sa), z: CENTER.z - (-u * sa - v * ca), a: A};})();   // 楼的西南角

export function makeHupan(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  {const [hx, hz] = L2W(L1 / 2, DU1 / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(hx, hz, Math.max(26, L1 / 2 + 6)); else (ctx.cityHide = ctx.cityHide || []).push({x: hx, z: hz, r: Math.max(26, L1 / 2 + 6)});}
  const g0 = ctx.ground(...L2W(L1 / 2, DU1 / 2)), Y25 = g0 + BASE + FL * FH, TOP = BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 外立面：一层一条贴图（米制 uv），浅米灰石材分格 + 香槟金楼层线，深灰窗框；'bal' = 凹进去的南阳台（玻璃栏板）----
  const PX = 64;
  const strip = (len, wins) => {const c = document.createElement('canvas'); c.width = Math.round(len * PX); c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#e3ddd1'; q.fillRect(0, 0, c.width, c.height); for (let i = 0; i < len * 14; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '110,100,85' : '255,255,250'},${Math.random() * .07})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 10, 6);}
    q.fillStyle = 'rgba(120,110,95,.22)'; for (let x = 0; x < c.width; x += .9 * PX) q.fillRect(x, 0, 1.5, c.height); q.fillRect(0, c.height * .5, c.width, 1.5);
    q.fillStyle = '#bba37c'; q.fillRect(0, c.height - .22 * PX, c.width, .22 * PX); q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, c.height - .23 * PX, c.width, 2);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      if (k === 'bal') {q.fillStyle = '#6a655e'; q.fillRect(x0, t0, x1 - x0, t1 - t0); q.fillStyle = '#4a4e52'; q.fillRect(x0 + .3 * PX, t0 + .1 * PX, (x1 - x0) * .5, t1 - t0 - .1 * PX);
        q.fillStyle = 'rgba(180,205,215,.55)'; q.fillRect(x0, c.height - 1.1 * PX, x1 - x0, 1.1 * PX - .22 * PX); q.fillStyle = '#b9a27a'; q.fillRect(x0, c.height - 1.12 * PX, x1 - x0, 5); continue;}
      const gr = q.createLinearGradient(x0, t0, x1, t1); gr.addColorStop(0, k === 'frost' ? '#c4ccd0' : '#56646e'); gr.addColorStop(1, k === 'frost' ? '#aab4b8' : '#36424c'); q.fillStyle = gr; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(200,220,232,.2)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .4, t0); q.lineTo(x0 + (x1 - x0) * .6, t0); q.lineTo(x0 + (x1 - x0) * .2, t1); q.fill();}
      q.strokeStyle = '#3e4246'; q.lineWidth = 5; q.strokeRect(x0, t0, x1 - x0, t1 - t0); const n = Math.max(1, Math.round((b - a) / 1.3)); q.lineWidth = 3; for (let i = 1; i < n; i++) {const x = x0 + (x1 - x0) * i / n; q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(PX / c.width, 1 / FH); t.anisotropy = 4; return freePix(t, '小区外墙');};
  const mir = w => w.flatMap(x => [x, [L - x[1], L - x[0], x[2], x[3], x[4]]]);
  // 南：转角次卧窗、南阳台（凹进去）、客厅 6 米落地窗、次卧套房窗；北：主卧阳台门 + 窗、公卫磨砂窗、餐厅阳台门、厨房窗，电梯厅窗；山墙（贴图 u = v）：转角窗、主卫磨砂窗
  const southW0 = mir([[.5, 3.3, .5, 2.6, 'win'], [3.8, 6.9, 0, 2.95, 'bal'], [7.3, 12.9, .05, 2.75, 'win'], [13.7, 15.6, .5, 2.6, 'win']]);
  const northW0 = mir([[2.7, 3.6, 0, 2.5, 'win'], [3.8, 5.0, .9, 2.4, 'win'], [5.6, 6.4, 1.4, 2.2, 'frost'], [7.3, 9.5, 0, 2.6, 'win'], [10.4, 12.0, 1.0, 2.3, 'win']]).concat([[16.5, 19.5, .9, 2.4, 'stair']]);
  const endW0 = [[.3, 1.8, .5, 2.6, 'win'], [8.4, 9.3, 1.4, 2.2, 'frost']];
  const southW = southW0.map(o => W.op(o, 'u')), northW = northW0.map(o => W.op(o, 'u')), endW = endW0.map(o => W.op(o, 'v'));
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .8}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(L1, southW)}), northM = MAT({map: strip(L1, northW)}), endM = MAT({map: strip(DU1, endW)});
  const roofM = MAT({color: '#a8a39a'}), paintM = MAT({color: '#ecebe6'}), baseM = MAT({color: '#6e6a64', roughness: .6}), stoneM = MAT({color: '#b8b0a2', roughness: .6});
  const goldM = MAT({color: '#b9a27a', roughness: .35, metalness: .6}), slabM = MAT({color: '#e6e1d6'}), metalM = MAT({color: '#4a4e52', roughness: .4, metalness: .5});
  const railM = MAT({color: '#a9c4cf', transparent: true, opacity: .35, roughness: .1, depthWrite: false});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; shell.userData.homeShell = 'hupan'; scene.add(shell);
  const FAC = [endM, endM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {[u0, u1] = W.eu(u0, u1); [v0, v1] = W.ev(v0, v1); const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const swap = (k, m) => FAC.map((x, i) => i === k ? m : x);
  // 32 层共用的栏板、金属饰条与百叶按材质画，保留原坐标和法线。
  // 25 层的可隐藏楼体 ph 不在这里，透明玻璃按楼层分段以保留透明排序。
  const rows=new Map(),unit=new T.BoxGeometry(1,1,1);
  const B=(u0,u1,y0,y1,v0,v1,m)=>{
    [u0,u1]=W.eu(u0,u1);[v0,v1]=W.ev(v0,v1);
    const id=m.id+':'+(m.transparent?Math.floor(y0/(FH*5)):0);
    if(!rows.has(id))rows.set(id,{m,parts:[]});
    const matrix=new T.Matrix4().makeScale(u1-u0,y1-y0,v1-v0);
    matrix.setPosition((u0+u1)/2,(y0+y1)/2,-(v0+v1)/2);
    rows.get(id).parts.push(matrix);
  };
  const y24 = BASE + FL * FH, y25 = y24 + FH;
  sbox(-.2, L + .2, 0, BASE, -.2, DU + .2, Array(6).fill(baseM));                // 勒脚（深灰石材）
  sbox(0, L, BASE, y24, 0, DU);                                                  // 1～24 层
  sbox(CU[1], L, y24, y25, 0, 6.3, swap(1, paintM)); sbox(LB[1], L, y24, y25, 6.3, DU, swap(1, paintM));   // 25 层：东户 2502（让出电梯厅）
  sbox(CU[0], CU[1], y24, y25, 0, 6.3, swap(5, paintM));                         //        核心筒南半（电梯井、楼梯）
  const ph = [sbox(0, UW, y24, y25, 0, DU), sbox(CU[0], LB[1], y24, y25, 6.3, DU)];   //        2501 + 电梯厅占位块：室内没画 / 离得远的时候顶上
  sbox(0, L, y25, TOP, 0, DU);                                                   // 26～32 层
  // 香槟金竖线条：南立面每户分界 + 楼角，北立面楼角和核心筒，从二层通到楼顶框架
  for (const u of [0, 6.9, 13.3, CU[0], CU[1], L - 13.3, L - 6.9, L]) B(u - .09, u + .09, BASE + FH, TOP + 3.2, -.28, -.02, goldM);
  for (const u of [0, CU[0], CU[1], L]) B(u - .09, u + .09, BASE + FH, TOP + 3.2, DU + .02, DU + .28, goldM);
  // 楼顶：女儿墙、机房、一圈框架（皇冠）
  B(0, L, TOP, TOP + 1.2, 0, .2, slabM); B(0, L, TOP, TOP + 1.2, DU - .2, DU, slabM); B(0, .2, TOP, TOP + 1.2, 0, DU, slabM); B(L - .2, L, TOP, TOP + 1.2, 0, DU, slabM);
  B(CU[0] - .6, CU[1] + .6, TOP, TOP + 4.5, 2.0, 8.4, MAT({map: strip(DU1, [])})); B(CU[0] - 1, CU[1] + 1, TOP + 4.5, TOP + 4.8, 1.6, 8.8, slabM);
  for (const [v0, v1] of [[-.3, 0], [DU, DU + .3]]) {B(-.3, L + .3, TOP + 3.0, TOP + 3.3, v0, v1, goldM); B(-.3, L + .3, TOP + 1.2, TOP + 1.4, v0, v1, slabM);}
  for (const u of [-.3, L]) B(u, u + .3, TOP + 1.2, TOP + 3.3, -.3, DU + .3, goldM);
  // 北阳台（每层两个：主卧阳台、餐厅阳台；2501 那层的地面、家具在室内画）
  const NB = [[2.45, 4.1, .75], [6.9, 10.5, .95]], NBall = NB.flatMap(([a, b, d]) => [[a, b, d], [L - b, L - a, d]]);
  for (let f = 1; f < NF; f++) for (const [a, b, d] of NBall) {const yb = BASE + f * FH, o = DU + d;
    B(a, b, yb - .15, yb + .02, DU, o, slabM); B(a, b, yb + .02, yb + 1.1, o - .02, o, railM); B(a, a + .02, yb + .02, yb + 1.1, DU, o, railM); B(b - .02, b, yb + .02, yb + 1.1, DU, o, railM);
    B(a, b, yb + 1.1, yb + 1.15, o - .05, o + .01, goldM); if (f === NF - 1) B(a, b, yb + FH - .15, yb + FH, DU, o, slabM);}
  // 北面空调机位（百叶，在管井那一段）
  const louM = MAT({map: (() => {const [c, q] = ctx.cv(64, 64); q.fillStyle = '#7a7670'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#56524c'; for (let y = 4; y < 64; y += 8) q.fillRect(0, y, 64, 3); return ctx.ctex(c, true);})()});
  for (let f = 1; f < NF; f++) for (const u of [12.7, L - 13.3]) B(u, u + .6, BASE + f * FH + .3, BASE + f * FH + 1.3, DU, DU + .5, louM);
  // 一楼：北面大堂（通高玻璃、雨棚、楼牌、台阶、花池）
  const gateM = MAT({map: (() => {const [c, q] = ctx.cv(256, 256); q.fillStyle = '#26303a'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(255,226,170,.35)'; q.fillRect(8, 8, 116, 240); q.fillRect(132, 8, 116, 240); q.strokeStyle = '#b9a27a'; q.lineWidth = 8; q.strokeRect(4, 4, 248, 248); q.beginPath(); q.moveTo(128, 4); q.lineTo(128, 252); q.stroke();
    q.fillStyle = '#d8c8a0'; q.fillRect(112, 100, 5, 60); q.fillRect(139, 100, 5, 60); return ctx.ctex(c, true);})()});
  const signM = MAT({map: (() => {const [c, q] = ctx.cv(512, 128); q.fillStyle = '#2e2c2a'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#d8c08a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 58px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('湖畔润璟', 256, 50); q.font = '30px "Microsoft YaHei",sans-serif'; q.fillText('2 号楼  1～32 层', 256, 102); return ctx.ctex(c, true);})()});
  {const du = (CU1[0] + CU1[1]) / 2; B(CU[0] - .6, CU[1] + .6, 0, BASE, DU, DU + 3.4, stoneM); const d = new T.Mesh(new T.PlaneGeometry(3.0, 2.8), gateM); d.position.set(du, BASE + 1.4, -(DU1 + .02)); d.rotation.y = Math.PI; shell.add(d);
    B(CU[0] - .9, CU[1] + .9, BASE + 3.1, BASE + 3.35, DU, DU + 3.0, goldM); for (const u of [CU[0] - .8, CU[1] + .7]) B(u, u + .1, BASE, BASE + 3.1, DU + 2.8, DU + 2.9, metalM);
    const sg = new T.Mesh(new T.PlaneGeometry(3.0, .75), signM); sg.position.set(du, BASE + 3.9, -(DU1 + .03)); sg.rotation.y = Math.PI; shell.add(sg);
    for (const u of [CU[0] - 3, CU[1] + 1.2]) {B(u, u + 1.8, 0, BASE + .5, DU + .3, DU + 2.8, stoneM); for (const k of [0, 1]) {const s = new T.Mesh(new T.SphereGeometry(.5, 10, 8), MAT({color: k ? '#5a8a4a' : '#466e3c'})); s.scale.set(1, .7, 1.2); s.position.set(W.u(u) + .5 + k * .8, BASE + .8, -(DU1 + 1.5)); shell.add(s);}}}

  for(const {m,parts} of rows.values()){
    const batch=new T.InstancedMesh(unit,m,parts.length);
    parts.forEach((p,i)=>batch.setMatrixAt(i,p));
    batch.name='湖畔润璟 · 外立面';batch.castShadow=true;batch.computeBoundingSphere();
    shell.add(batch);
  }
  rows.clear();
  // ---- 夜里窗户灯：32 层 × 两户（南北立面 + 两头山墙）+ 电梯厅；2501 自己那几扇（真墙外皮）买了以后天黑必亮 ----
  let fl = null;
  const WL = [];
  for (let f = 1; f < NF; f++) {
    for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const own = f === FL && b <= UW1 + .01, off = own ? .12 : .03, yy = k === 'bal' ? [.9, 2.6] : [y0, y1];
      WL.push({x: (a + b) / 2, y: BASE + f * FH + (yy[0] + yy[1]) / 2, z: south ? off : -(DU1 + off), ry: south ? 0 : Math.PI, w: (k === 'bal' ? .5 : 1) * (b - a) - .02, h: yy[1] - yy[0] - .02, k: k === 'stair' ? 'stair' : own ? 'own' : 'win'});}
    for (const west of [true, false]) for (const [a, b, y0, y1] of endW) {const own = f === FL && west, off = own ? .12 : .03;
      WL.push({x: west ? -off : L1 + off, y: BASE + f * FH + (y0 + y1) / 2, z: -(a + b) / 2, ry: west ? -Math.PI / 2 : Math.PI / 2, w: b - a - .02, h: y1 - y0 - .02, k: own ? 'own' : 'win'});}}
  makeWinLights(ctx, shell, WL, {id: 'hupan', seed: 25, hide: () => {const P = ctx.__P; return !!(P && fl && fl.built() && fl.g.visible && Math.abs(P.y - Y25) < 2 && W2L(P.x, P.z)[0] < LB1[1] + 1);}});
  // 夜灯（v692）：大堂雨棚下两盏筒灯、通高玻璃门和楼牌夜里发光、门前两盏路灯 + 楼四角路灯、入口小路两盏矮灯
  {const du = (CU1[0] + CU1[1]) / 2; makeYardLights(ctx, shell, [{u: du - 1, v: DU1 + 1.5, y: BASE + 3.08, k: 'down'}, {u: du + 1, v: DU1 + 1.5, y: BASE + 3.08, k: 'down'}, {u: du - 6, v: DU1 + 5, k: 'post'}, {u: du + 6, v: DU1 + 5, k: 'post'}, {u: -3, v: DU1 + 4, k: 'post'}, {u: L1 + 3, v: DU1 + 4, k: 'post'}, {u: -3, v: -4, k: 'post'}, {u: L1 + 3, v: -4, k: 'post'}, {u: du - 2, v: DU1 + 6.5, k: 'garden'}, {u: du + 2, v: DU1 + 6.5, k: 'garden'}], {glow: [gateM, signM]});}

  // ---- 外壳碰撞：整栋楼 + 北阳台挡人（2501 室内和电梯厅那一块除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + TOP + 1.5) return false; const [u, v] = W2L(x, z); if (u < -.35 || u > L1 + .35 || v < -.35 || v > DU1 + 1.05) return false;
    if (v > DU1 + .1 && !NBall.some(([a0, b0, d]) => {const [a, b] = W.eu(a0, b0); return u > a - .1 && u < b + .1 && v < DU1 + d + .1;})) return false; if (fl && fl.built() && fl.inside(x, z, y)) return false; return true;});

  // ---- 2501 室内 + 25 楼电梯厅 ----
  fl = makeFlat(ctx, {id: 'hupan', name: '湖畔润璟 2501', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y25}, W: LB[1], D: DU + 1, H: OLDHOME ? 2.9 : 2.95, warp: W, probe: [10.1, 3.1], mood: true, bb: [-.2, -.2, LB[1] + .1, DU + 1.05],
    style: {paint: '#f2f0ea', frame: '#3e4246', door: '#b89c7c', doorFrame: '#a88c6c', sill: '#e2ddd3', wallTile: '#e9e6e0', skirting: OLDLOOK ? '#d8d2c6' : '#a88c6c', age: .01, rod: '#8a7a5a'},
    build: f => buildFlat(f)});
  function rugTex(f, u, v, w, d, rot, draw) {const t = f.tex(256, Math.round(256 * d / w), draw); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1);
    const o = f.one(new T.PlaneGeometry(w, d), f.TM(t, {r: .95}), u, .012, v); o.rotation.x = -Math.PI / 2; o.rotation.z = rot; o.receiveShadow = true; return o;}
  function closet(f, {w = 1.8, h = 2.4, d = .55, c = '#d9cfc0', clothes = ['#3a3e48', '#e8e4dc', '#8a6a5a', '#c8b8a0', '#5a6a7a', '#f2f2ee', '#9a3a3a']} = {}) {   // 开放式衣柜：侧板、搁板、挂衣杆、衣服、鞋格
    for (const x of [-w / 2, w / 2 - .03, 0]) f.B(x, x + .03, 0, h, 0, d, c); f.B(-w / 2, w / 2, h - .03, h, 0, d, c); f.B(-w / 2, w / 2, 1.7, 1.73, 0, d, c); f.B(-w / 2, w / 2, .35, .38, 0, d, c);
    for (const s of [-1, 1]) {const x0 = s < 0 ? -w / 2 + .05 : .05, x1 = s < 0 ? -.05 : w / 2 - .05; f.C((x0 + x1) / 2, d / 2, .01, 1.62, 1.64, '#c8ccce', 6); f.B(x0, x1, 1.62, 1.63, d / 2 - .005, d / 2 + .005, '#c8ccce');
      const n = Math.floor((x1 - x0) / .07); for (let i = 0; i < n; i++) {const x = x0 + .035 + i * (x1 - x0) / n; f.B(x - .012, x + .012, s < 0 ? .5 : .95, 1.6, .08, d - .08, clothes[(i * 3 + (s > 0 ? 2 : 0)) % clothes.length]);}}
    for (let i = 0; i < 4; i++) f.B(-w / 2 + .1 + i * (w - .2) / 4, -w / 2 + .1 + i * (w - .2) / 4 + .18, .38, .48, .1, .4, ['#2a2a2a', '#c8a272', '#f2f2ee', '#8a3a2a'][i]);
    f.solid(-w / 2, w / 2, 0, d);}
  function buildFlat(f) {
    const {B: b, Cy, Cn, floor, ceiling, wall, tiles, picture, lamp, panel, pool, curtain, addWalk, addSolid, addIA, KIT, fr} = f, H = f.H, gm = f.glassM;
    const MARBLE = ['#ece8e1', '#cfc8bc'], OAK = ['#c4ad90', '#ad9478', 1.2], BATH = ['#d6d2cb', '#a29e96', .6], KTILE = ['#e2e0dc', '#aaa7a0', .6], BAL = ['#cfc8bc', '#a49c8e', .6];
    // 房间（E 户型镜像）：次卧 0–3.8 × 0–6.3，南阳台 3.8–6.9 × 0–2.0，儿童房 3.8–6.9 × 2.0–5.2，过道 3.8–6.9 × 5.2–6.3，客厅 6.9–13.3 × 0–6.3，
    //   次卧套房 13.3–16 × 0–6.3（卫生间 14.3–16 × 4.3–6.3），主卫·衣帽间 0–2.45 × 6.3–9.75，主卧 2.45–5.2 × 6.3–9.75，公卫 5.2–6.9 × 6.3–9.75，餐厅 6.9–9.9 × 6.3–9.75，
    //   厨房 9.9–12.3 × 6.3–9.75，玄关 12.3–14 × 6.3–7.6；北阳台 2.45–4.1、6.9–10.5 × 9.75 往北；电梯厅 14–22 × 6.3–9.75
    floor(6.9, 0, 13.3, 6.3, 'stone', MARBLE); floor(6.9, 6.3, 9.9, DU, 'stone', MARBLE); floor(3.8, 5.2, 6.9, 6.3, 'stone', MARBLE); floor(12.3, 6.3, 14, 7.6, 'stone', MARBLE);
    floor(0, 0, 3.8, 6.3, 'wood', OAK); floor(3.8, 2.0, 6.9, 5.2, 'wood', OAK); floor(2.45, 6.3, 5.2, DU, 'wood', OAK); floor(13.3, 0, 16, 4.3, 'wood', OAK); floor(13.3, 4.3, 14.3, 6.3, 'wood', OAK); floor(0, 6.3, 2.45, 7.5, 'wood', OAK);
    floor(0, 7.5, 2.45, DU, 'tile', BATH); floor(5.2, 6.3, 6.9, DU, 'tile', BATH); floor(14.3, 4.3, 16, 6.3, 'tile', BATH); floor(9.9, 6.3, 12.3, DU, 'tile', KTILE);
    floor(3.8, 0, 6.9, 2.0, 'tile', BAL); floor(6.9, DU, 10.5, DU + .95, 'tile', BAL, .022); floor(2.45, DU, 4.1, DU + .75, 'tile', BAL, .022); floor(LB[0], 6.3, LB[1], DU, 'stone', ['#e8e2d6', '#c9c1b2']);
    ceiling(0, 0, UW, 6.3); ceiling(0, 6.3, 12.3, DU); f.trough(6.9, .35, 13.3, 6.3); f.trough(.1, .35, 3.8, 6.3, {w: .4});   // 客厅、次卧灯槽（质感） ceiling(12.3, 6.3, 14, 7.6); ceiling(LB[0], 6.3, LB[1], DU, '#f2f0ea', FH - .1);
    for (const r of [[6.9, 0, 13.3, 6.3], [6.9, 6.3, 9.9, DU], [3.8, 5.2, 6.9, 6.3], [12.3, 6.3, 14, 7.6], [0, 0, 3.8, 6.3], [3.8, 2.0, 6.9, 5.2], [2.45, 6.3, 5.2, DU], [13.3, 0, 16, 4.3], [13.3, 4.3, 14.3, 6.3], [0, 6.3, 2.45, DU],
      [5.2, 6.3, 6.9, DU], [14.3, 4.3, 16, 6.3], [9.9, 6.3, 12.3, DU], [3.8, 0, 6.9, 2.0], [6.95, DU, 10.45, DU + .88], [2.5, DU, 4.05, DU + .68], [LB[0], 6.3, LB[1], DU]]) addWalk(...r);
    // 外墙（厚 0.2，高一层）
    const ext = {t: .2, h: FH};
    wall(0, 0, 3.8, 0, [[.5, 3.3, .5, 2.6, 'win', 0, {cur: '#d8d0c2', long: true}]], {...ext, out: 'S', outer: southM});
    wall(6.9, 0, UW, 0, [[7.3, 12.9, .05, 2.75, 'win', 0, {cur: '#e4ddd0', long: true}], [13.7, 15.6, .5, 2.6, 'win', 0, {cur: '#c8ccd0', long: true}]], {...ext, out: 'S', outer: southM});
    wall(0, 0, 0, DU, [[.3, 1.8, .5, 2.6, 'win', 0, {cur: '#d8d0c2'}], [8.4, 9.3, 1.4, 2.2, 'frost']], {...ext, out: 'W', outer: endM});
    wall(0, DU, 14, DU, [[2.5, 4.1, 0, f.H, 'slide'], [4.25, 5.05, .9, 2.4, 'win', 0, {cur: '#cfc6b4'}], [5.6, 6.4, 1.4, 2.2, 'frost'], [7.3, 9.5, 0, f.H, 'slide'], [10.4, 12.0, 1.0, 2.3, 'win']], {...ext, out: 'N', outer: northM});
    wall(UW, 0, UW, 6.3, [], ext); wall(13.3, 6.3, UW, 6.3, [], ext); wall(14, 6.3, 14, DU, [[6.45, 7.45, 0, 2.2, 'door']], ext); wall(12.3, 7.6, 14, 7.6, [], ext); wall(12.3, 7.6, 12.3, DU, [], ext);
    // 南阳台（凹进楼里）：两边墙、儿童房推拉门、客厅推拉门、玻璃栏板
    wall(3.8, 0, 3.8, 2.0, [], {t: .2}); wall(6.9, 0, 6.9, 2.0, [[.2, 1.8, 0, f.H, 'slide']], {t: .2}); wall(3.8, 2.0, 6.9, 2.0, [[4.2, 6.0, 0, f.H, 'slide']], {t: .2});
    b(3.8, 6.9, 0, 1.1, -.03, -.01, gm); b(3.8, 6.9, 1.1, 1.15, -.06, .02, '#b9a27a'); addSolid(3.8, -.12, 6.9, .04);
    addSolid(6.95, DU + .88, 10.45, DU + 1.0); addSolid(6.85, DU, 6.95, DU + .95); addSolid(10.45, DU, 10.55, DU + .95); addSolid(2.5, DU + .68, 4.05, DU + .8); addSolid(2.4, DU, 2.5, DU + .75); addSolid(4.05, DU, 4.15, DU + .75);
    b(7.1, 12.9, 2.8, 2.825, .16, .19, '#8a7a5a'); curtain(true, .12, 1, 7.1, 7.9, 2.8, .03, '#efece4'); curtain(true, .12, 1, 12.1, 12.9, 2.8, .03, '#efece4');
    // 内墙
    wall(3.8, 2.0, 3.8, 6.3, [[5.3, 6.2, 0, 2.1, 'door', -1]]); wall(3.8, 5.2, 6.9, 5.2, [[5.85, 6.75, 0, 2.1, 'door', -1]]); wall(6.9, 2.0, 6.9, 5.2);
    wall(0, 6.3, 6.9, 6.3, [[1.4, 2.2, 0, 2.1, 'door', 1], [3.85, 4.75, 0, 2.1, 'door', 1], [5.6, 6.4, 0, 2.1, 'door', 1]]); wall(2.45, 6.3, 2.45, DU); wall(5.2, 6.3, 5.2, DU); wall(6.9, 6.3, 6.9, DU);
    wall(9.9, 6.3, 9.9, DU); wall(9.9, 6.3, 12.3, 6.3, [[10.2, 12.0, 0, f.H, 'slide']]); wall(12.3, 6.3, 12.3, 7.6);
    wall(13.3, 0, 13.3, 6.3, [[5.25, 6.15, 0, 2.1, 'door', 1]]); wall(14.3, 4.3, 14.3, 6.3, [[4.6, 5.4, 0, 2.1, 'door', -1]]); wall(14.3, 4.3, UW, 4.3);
    // 电梯厅：南墙两部电梯（核心筒），北墙窗，东墙是 2502 的入户门
    wall(UW, 6.3, LB[1], 6.3, [], {t: .2, h: FH}); wall(LB[0], DU, LB[1], DU, [[16.5, 19.5, .9, 2.4, 'win']], {t: .2, h: FH, out: 'N', outer: northM}); wall(LB[1], 6.3, LB[1], DU, [[6.5, 7.4, 0, 2.2, 'door']], {t: .2, h: FH});
    // 墙砖：三个卫生间、厨房
    tiles(.15, 7.55, .15, 9.6, 0, 2.5, 'E', 0); tiles(2.4, 7.55, 2.4, 9.6, 0, 2.5, 'W', 0); tiles(.15, 9.6, 2.4, 9.6, 0, 2.5, 'S', 0);
    tiles(5.25, 6.35, 5.25, 9.6, 0, 2.4, 'E', 0); tiles(6.85, 6.35, 6.85, 9.6, 0, 2.4, 'W', 0); tiles(5.25, 9.6, 6.85, 9.6, 0, 2.4, 'S', 0); tiles(5.25, 6.35, 6.85, 6.35, 0, 2.4, 'N', 0);
    tiles(14.35, 4.35, 14.35, 6.2, 0, 2.4, 'E', 0); tiles(15.85, 4.35, 15.85, 6.2, 0, 2.4, 'W', 0); tiles(14.35, 6.2, 15.85, 6.2, 0, 2.4, 'S', 0); tiles(14.35, 4.35, 15.85, 4.35, 0, 2.4, 'N', 0);
    tiles(12.2, 7.0, 12.2, 9.6, .85, 1.5, 'W', 0); tiles(9.95, 9.6, 12.2, 9.6, .85, 1.0, 'S', 0);
    // 灯：客厅大吸顶灯、餐桌条形吊灯、各屋吸顶灯；开关插座
    lamp(10.1, 3.1, .5); lamp(1.9, 3.1, .3); lamp(5.35, 3.6, .24); lamp(3.8, 8.0, .28); lamp(1.2, 8.6, .16); lamp(1.2, 6.9, .12); lamp(6.05, 8.0, .14); lamp(11.1, 8.0, .2); lamp(13.15, 6.95, .14);
    lamp(14.6, 2.2, .26); lamp(15.15, 5.3, .12); lamp(5.35, 5.75, .12); lamp(5.35, 1.0, .14); lamp(18, 8.0, .24); lamp(8.7, DU + .48, .12);
    b(8.5, 8.7, 2.0, 2.06, 7.1, 8.7, '#2a2a2a'); b(8.54, 8.66, 1.98, 2.0, 7.15, 8.65, f.lampM); for (const v of [7.3, 8.5]) Cy(8.6, v, .005, 2.06, H, '#2a2a2a', 4); pool(8.6, 7.9, 1.8);
    panel(13.95, 7.3, 1.35, 'W', 'sw', 3); panel(7.0, 5.9, 1.35, 'E', 'sw', 2); panel(13.25, 2.0, .35, 'W', 'so', 2); panel(7.0, 1.8, .35, 'E', 'so'); panel(3.75, 5.0, 1.35, 'W', 'sw'); panel(.15, 4.6, .35, 'E', 'so');
    panel(4.75, 6.35, 1.35, 'N'); panel(5.15, 8.0, .35, 'W', 'so'); panel(6.8, 5.15, 1.35, 'S'); panel(13.4, 4.4, 1.35, 'E'); panel(15.9, 3.6, .35, 'W', 'so'); panel(9.95, 7.0, 1.1, 'E', 'so', 2); panel(12.25, 6.6, 1.1, 'W', 'so');

    // ===== 客厅（南面横厅，6 米落地窗正对湖）=====
    // 电视墙（西墙）：整面浅色岩板 + 悬空电视柜（杂物）+ 挂墙电视
    if (OLDLOOK) {b(6.95, 6.98, 0, 2.86, 1.8, 4.6, '#ddd7cc'); for (const v of [1.8, 4.57]) b(6.95, 7.01, 0, 2.86, v, v + .03, '#b9a27a');}
    else {   // 质感（总策划 12-12）：整面岩板电视墙，从南阳台门边一直铺到北头（v 2.0–6.3），1.2 米一块大板、浅灰细纹；两头各一条木饰面竖条收口
      const u = f.W.u(6.96), v0 = f.W.v(2.06), v1 = f.W.v(6.24), L = v1 - v0, Hh = H - .02;
      const st = f.tex(1024, 512, (q, w, h) => {q.fillStyle = '#e9e6e0'; q.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) {q.strokeStyle = `rgba(${Math.random() < .7 ? '120,112,104' : '200,190,176'},${.08 + Math.random() * .16})`; q.lineWidth = .6 + Math.random() * 2.2; q.beginPath(); let x = Math.random() * w, y = Math.random() * h; q.moveTo(x, y);
          for (let k = 0; k < 5; k++) {const x2 = x + (Math.random() - .3) * 260, y2 = y + (Math.random() - .5) * 140; q.quadraticCurveTo((x + x2) / 2 + (Math.random() - .5) * 80, (y + y2) / 2 + (Math.random() - .5) * 60, x2, y2); x = x2; y = y2;} q.stroke();}
        for (let i = 0; i < 500; i++) {q.fillStyle = `rgba(90,84,76,${Math.random() * .08})`; q.fillRect(Math.random() * w, Math.random() * h, 2, 2);}
        q.fillStyle = 'rgba(80,74,66,.35)'; for (const x of [0, w / 2]) q.fillRect(x, 0, 2, h); q.fillRect(0, h - 2, w, 2);});   // 一张图 = 2.4 × 1.2 米（两块竖板的一半高），板缝
      st.wrapS = st.wrapT = T.RepeatWrapping; st.repeat.set(L / 2.4, Hh / 1.2); const sm = f.TM(st, {r: .22}); sm.userData.refl = 1.3;
      const slab = new T.Mesh(new T.PlaneGeometry(L, Hh), sm); slab.rotation.y = Math.PI / 2; slab.position.set(u + .018, Hh / 2, -(v0 + v1) / 2); f.g.add(slab);
      for (const v of [v0, v1 - .14]) {const w0 = new T.Mesh(new T.BoxGeometry(.03, Hh, .14), f.M('#a07e5a', {r: .5})); w0.position.set(u + .02, Hh / 2, -(v + .07)); f.g.add(w0);}}
    const ts = fr(6.98, 3.2, 'E'); FURN.tvStand(ts, {w: 2.6, c: '#efece6', h: .42, clutter: true}); b(7.0, 7.05, .98, 1.92, 2.4, 4.0, '#141416'); f.addTV(7.06, 3.2, 1.45, 1.52, .86, 'E');
    ts.C(.95, .22, .05, .42, .72, '#3a5a4a', 10); ts.S(.95, .78, .22, .07, '#4f7a44', 1.6); ts.B(.4, .62, .42, .47, .08, .3, '#c8a272'); ts.B(.42, .6, .47, .5, .1, .28, '#3a3e48');
    // 沙发：三人位布艺（背靠边柜，朝电视）、单人看湖椅，大理石茶几，几何花纹地毯
    if (OLDLOOK) {FURN.sofa(fr(10.6, 3.2, 'W'), {w: 3.0, c: '#cdc4b4', leg: '#2a2a2a', d: .95, pil: ['#9aa8a0', '#d8a878']}); FURN.teaTable(fr(9.3, 3.2, 'W'), {w: 1.3, d: .7, c: '#e8e4dc'});}
    else {   // 总策划 12-12：放大以后客厅空，换 L 形沙发（三人位 3.2 米 + 南头一节 1.3 米贵妃位），茶几挪北一点让开贵妃位
      const sf = fr(10.6, 3.35, 'W'), SC = '#cdc4b4'; FURN.sofa(sf, {w: 3.2, c: SC, leg: '#2a2a2a', d: .95, pil: ['#9aa8a0', '#d8a878']});
      sf.B(-1.6, -.62, .1, .42, .95, 2.25, SC); sf.B(-1.58, -.64, .42, .52, .95, 2.23, SC); sf.B(-1.6, -1.44, .1, .6, .95, 2.25, SC); sf.B(-1.55, -.67, 0, .1, 2.12, 2.18, '#2a2a2a'); sf.E(-1.1, .6, 1.9, .42, .3, .14, '#e8dcc4'); sf.solid(-1.6, -.62, .95, 2.25, .6);
      FURN.teaTable(fr(9.3, 3.6, 'W'), {w: 1.3, d: .7, c: '#e8e4dc'});
      FURN.floorLamp(fr(10.85, 1.45, 'W'), 0, 0, {c: '#b9a27a', h: 1.7});
      f.rigid(12.45, 3.3, () => {const tb = fr(12.45, 2.9, 'N'); FURN.table(tb, {w: .8, d: .8, c: '#efece6', top: '#e4ddd2'}); FURN.chair(tb, 0, 1.12, '#b89c7c'); FURN.chair(fr(12.45, 3.7, 'S'), 0, 1.12, '#b89c7c'); tb.C(0, .4, .05, .75, .9, '#d8e4e8', 10); tb.S(0, .95, .4, .07, '#c86a6a', 1.3);});   // 窗边看湖小圆桌、两把椅子
      FURN.plant(fr(13.0, .55, 'W'), 0, 0, {s: 1.6, pot: '#3a3a3a', leaf: '#3f6f3a'}); FURN.plant(fr(7.5, 5.8, 'E'), 0, 0, {s: 1.3, pot: '#d8d2c6', leaf: '#4f7a44'});}
    FURN.sofa(fr(12.3, 1.95, 'S'), {w: .9, c: '#7a6a5a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(13.0, 2.3, 'S'), 0, 0, {c: '#b9a27a'});
    rugTex(f, OLDLOOK ? 8.9 : 9.15, OLDLOOK ? 3.2 : 3.35, OLDLOOK ? 2.6 : 3.8, OLDLOOK ? 3.4 : 4.6, 0, (q, w, h) => {if(refinedHome)return rugPattern(q,w,h,'#b9b5a6','#f1dfbb');q.fillStyle = '#d8cfc0'; q.fillRect(0, 0, w, h); q.strokeStyle = '#8a7a66'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.lineWidth = 2; q.strokeRect(20, 20, w - 40, h - 40);
      q.strokeStyle = 'rgba(110,96,80,.55)'; q.lineWidth = 3; for (let i = -6; i < 12; i++) {q.beginPath(); q.moveTo(i * 30, 24); q.lineTo(i * 30 + (h - 48), h - 24); q.stroke(); q.beginPath(); q.moveTo(i * 30 + (h - 48), 24); q.lineTo(i * 30, h - 24); q.stroke();}
      q.fillStyle = '#b07a52'; for (const [x, y] of [[.5, .25], [.5, .5], [.5, .75]]) {q.beginPath(); q.moveTo(w * x, h * y - 16); q.lineTo(w * x + 16, h * y); q.lineTo(w * x, h * y + 16); q.lineTo(w * x - 16, h * y); q.fill();}});
    if(refinedHome){
      const a=fr(10.6,3.35,'W');
      a.pad(-1.54,-.66,.52,.554,1.72,2.12,'#456669');
      for(const t of [1.77,2.04])a.B(-1.5,-.7,.554,.557,t,t+.012,'#e3d1a4');
    }
    // 沙发后面的边柜（花瓶、书、相框、香薰）
    {const cs = fr(10.98, 3.2, 'W'); FURN.counter(cs, {w: 2.0, d: .36, h: .78, body: '#8a6a4a', top: '#6a4e36'}); cs.C(-.7, .18, .07, .78, 1.12, '#e8e4dc', 12); cs.S(-.7, 1.2, .18, .09, '#c8a0a8', 1.4);
      cs.B(-.25, .05, .78, .82, .06, .3, '#3a4a5a'); cs.B(-.22, .02, .82, .85, .08, .28, '#d8c8a8'); cs.B(.25, .45, .78, 1.0, .2, .22, '#b9a27a'); cs.B(.27, .43, .8, .98, .222, .224, '#e8d8c0'); cs.C(.75, .16, .05, .78, .9, '#2a2a2a', 10); for (const x of [.7, .78]) cs.C(x, .16, .004, .9, 1.1, '#8a6a4a', 3);}
    FURN.plant(fr(7.45, 2.45, 'E'), 0, 0, {s: 1.5, pot: '#d8d2c6', leaf: '#3f6f3a'}); FURN.plant(fr(13.25, 4.2, 'W'), 0, 0, {s: 1.2, pot: '#8a7a66', leaf: '#4f7a44'}); FURN.plant(fr(10.6, .45, 'N'), 0, 0, {s: .9, pot: '#e8e4dc', leaf: '#5a8a3a'});
    // ===== 餐厅：六人餐桌、西墙边柜、条形吊灯；北阳台推拉门 =====
    f.rigid(8.6, 7.9, () => {
    const dt = fr(9.05, 7.9, 'W'); FURN.table(dt, {w: 1.6, d: .9, c: '#5a4434', top: '#ece8e1'}); dt.C(0, .45, .05, .76, .95, '#d8d2c6', 10); dt.S(0, 1.0, .45, .1, '#d8a0a0', 1.3);
    for (const [u, v, d] of [[7.85, 7.5, 'W'], [7.85, 8.3, 'W'], [9.35, 7.5, 'E'], [9.35, 8.3, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#c8bca8');
    });
    {const sb = fr(6.95, 8.0, 'E'); FURN.counter(sb, {w: 1.6, d: .42, h: .85, body: '#8a6a4a', top: '#ece8e1'}); sb.C(-.55, .22, .08, .85, 1.25, '#3a5a6a', 12); sb.B(-.15, .25, .85, 1.12, .1, .14, '#d8c8a8'); sb.B(-.13, .23, .87, 1.1, .14, .142, '#6a8a9a');
      sb.C(.5, .2, .16, .85, .92, '#d8d2c6', 14); for (const [x, z] of [[.45, .15], [.57, .25]]) sb.S(x, .96, z, .05, '#c8402e');}
    picture(6.95, 8.0, 1.85, 1.3, .75, 'E', (q, w, h) => {q.fillStyle = '#e8e4dc'; q.fillRect(0, 0, w, h); q.fillStyle = '#8aa4b4'; q.fillRect(0, h * .55, w, h * .45); q.fillStyle = '#5a7a5a'; q.beginPath(); q.moveTo(0, h * .58); q.quadraticCurveTo(w * .3, h * .3, w * .55, h * .55); q.quadraticCurveTo(w * .8, h * .4, w, h * .56); q.lineTo(w, h * .6); q.lineTo(0, h * .6); q.fill(); q.strokeStyle = '#b9a27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // 北阳台：两把椅子、小圆桌、绿植、晾衣杆
    {const bt = fr(9.9, DU + .45, 'W'); bt.C(0, 0, .25, .55, .58, '#e8e4dc', 16); bt.C(0, 0, .03, 0, .55, '#3a3a3a', 6);} FURN.chair(fr(9.3, DU + .45, 'W'), 0, 0, '#8a6a4a');
    FURN.plant(fr(7.2, DU + .5, 'S'), 0, 0, {s: 1.0}); for (const v of [DU + .3, DU + .65]) b(7.2, 9.2, 2.6, 2.62, v - .01, v + .01, '#c8ccce'); for (const [u, v, c] of [[7.6, DU + .3, '#e8e4dc'], [8.2, DU + .3, '#4a6a8a'], [8.8, DU + .65, '#b0504a']]) b(u - .2, u + .2, 1.8, 2.59, v - .02, v + .02, c);
    // ===== 厨房（封闭）：东墙燃气灶 + 油烟机 + 吊柜，北窗下水槽，西墙双开门冰箱，电饭煲、调料、碗、砧板 =====
    f.rigid(12.25, 9.65, () => {
    const k1 = fr(12.25, 8.1, 'W'); FURN.counter(k1, {w: 2.0, d: .6, body: '#efece6', top: '#d4d0ca'}); FURN.stove(k1, .1, .3, {c: '#1e1e20'}); FURN.hood(k1, .1, {y: 1.55, w: .8, c: '#c8ccce'});
    FURN.riceCooker(k1, -.7, .3); FURN.kettle(k1, .75, .3); FURN.wallCab(fr(12.25, 7.4, 'W'), {w: .6, y0: 1.5, y1: 2.3, c: '#efece6'}); FURN.wallCab(fr(12.25, 8.85, 'W'), {w: .5, y0: 1.5, y1: 2.3, c: '#efece6'});
    const k2 = fr(11.3, 9.65, 'S'); FURN.counter(k2, {w: 1.5, d: .6, body: '#efece6', top: '#d4d0ca'}); FURN.sink(k2, 0, .3); FURN.bowls(k2, .5, .35); FURN.board(k2, -.5, .3); FURN.condiments(k2, .2, .45);
    });
    FURN.fridge2(fr(9.95, 8.05, 'E'), {c: '#d8d6d0'}); b(10.0, 10.35, 1.6, 2.1, 9.2, 9.55, '#f2f2ee'); b(10.33, 10.35, 1.7, 1.75, 9.3, 9.34, '#3a8ad8');
    // ===== 玄关：鞋柜（换鞋凳）、穿衣镜、地垫；2501 门牌在电梯厅那面 =====
    FURN.shoeRack(fr(12.75, 7.55, 'S'), {w: .8, c: '#e9e5dd', d: .35}); b(12.33, 12.35, .3, 1.95, 6.5, 7.2, '#d8e0e2'); b(13.1, 13.9, 0, .01, 6.6, 7.3, '#5a544c');
    // ===== 次卧（北面）：1.8 米软包床（床头靠东墙）、床头柜台灯、北阳台 =====
    // 衣帽间 + 浴缸双台盆主卫：从西南角主卧北墙的门进
    f.rigid(5.15, 7.95, () => {
    FURN.bed(fr(5.15, 7.95, 'W'), {w: 1.5, l: 2.0, wood: '#d8d0c4', sheet: '#e8e2d8', turn: '#b8a890', pillow: '#f4f2ec', head: '#a89c8c', headH: 1.2, foot: false});
    FURN.nightstand(fr(5.15, 6.78, 'W'), '#d8d0c4', {clock: false}); FURN.nightstand(fr(5.15, 9.0, 'W'), '#d8d0c4');
    });
    picture(5.14, 7.95, 1.9, 1.4, .5, 'W', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.strokeStyle = '#8aa4b4'; q.lineWidth = 4; for (let i = 0; i < 5; i++) {q.beginPath(); q.moveTo(0, h * (.3 + i * .12)); q.bezierCurveTo(w * .3, h * (.2 + i * .12), w * .6, h * (.45 + i * .12), w, h * (.3 + i * .12)); q.stroke();} q.strokeStyle = '#b9a27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    FURN.rug(fr(3.6, 8.3, 'E'), {w: 2.2, d: 1.0, c: '#a89c8c'}); FURN.plant(fr(2.75, DU + .45, 'E'), 0, 0, {s: .8}); FURN.floorLamp(fr(5.0, 6.45, 'N'), 0, 0, {c: '#b9a27a'});
    closet(f.fr(.15, 6.9, 'E'), {w: 1.1});
    b(.15, .9, 0, .55, 7.7, 9.45, '#f4f4f2'); b(.22, .83, .5, .552, 7.78, 9.37, '#cfe0e8'); b(.78, .86, .55, .9, 8.9, 8.96, '#c8ccce'); addSolid(.15, 7.7, .9, 9.45, 0, .55);   // 浴缸
    FURN.vanity(fr(1.6, 9.6, 'S'), {w: 1.3, n: 2, c: '#3a3e42', top: '#ece8e1'}); FURN.mirrorCab(fr(1.6, 9.6, 'S'), {w: 1.2, y0: 1.15, y1: 1.95, c: '#3a3e42'}); FURN.toilet(fr(2.4, 8.2, 'W'), {c: '#f8f8f6'});
    FURN.towelRack(fr(.15, 7.6, 'E'), {w: .5, towels: ['#e8e2d8', '#b8a890']});
    // ===== 主卧套房（西南角转角窗，照 E 户型最大那间）：1.8 米床、床头柜、窗边书桌、地毯，北墙门进衣帽间和主卫 =====
    f.rigid(.15, 3.0, () => {
    FURN.bed(fr(.15, 3.0, 'E'), {w: 1.8, l: 2.0, wood: '#d8d0c4', sheet: '#c8d0d8', turn: '#eef0f2', head: '#b8b4ac', headH: 1.05, foot: false});
    FURN.nightstand(fr(.15, 1.85, 'E'), '#d8d0c4', {clock: false}); FURN.nightstand(fr(.15, 4.15, 'E'), '#d8d0c4');
    }); FURN.plant(fr(.45, 5.9, 'S'), 0, 0, {s: 1.0, pot: '#e8e4dc'});
    f.rigid(2.7, .12, () => {const dk = fr(2.7, .12, 'N'); FURN.desk(dk, {w: 1.2, c: '#d8d0c4', lampC: '#2a2a2a'}); FURN.chair(fr(2.7, .85, 'N'), 0, 0, '#5a5a5a');}); FURN.rug(fr(2.6, 3.0, 'E'), {w: 2.0, d: 1.0, c: '#a8b0b4'});
    // ===== 儿童房：1.2 米床、书桌、衣柜、地毯、墙上贴画；南阳台推拉门 =====
    FURN.bed(fr(3.9, 3.75, 'E'), {w: 1.2, l: 1.9, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false});
    f.rigid(6.85, 2.9, () => {const dk = fr(6.85, 2.9, 'W'); FURN.desk(dk, {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(6.1, 2.9, 'W'), 0, 0, '#d8a040');}); FURN.wardrobe(fr(4.7, 5.15, 'S'), {w: 1.5, h: 2.2, d: .5, c: '#ebe7df', mirror: false});
    picture(3.85, 3.6, 1.6, .9, .6, 'E', (q, w, h) => {q.fillStyle = '#fdf6e4'; q.fillRect(0, 0, w, h); q.fillStyle = '#4a8ad8'; q.fillRect(0, h * .6, w, h * .4); q.fillStyle = '#f2f2f2'; q.beginPath(); q.moveTo(w * .3, h * .6); q.lineTo(w * .5, h * .2); q.lineTo(w * .5, h * .6); q.fill(); q.fillStyle = '#e86a4a'; q.fillRect(w * .28, h * .6, w * .3, h * .08); q.strokeStyle = '#d8a040'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    // ===== 南阳台：洗衣机 + 烘干机、晾衣杆、绿植、看湖小凳 =====
    FURN.washer(fr(3.95, .55, 'E')); FURN.washer(fr(4.85, .06, 'N'), {c: '#d8dade'}); FURN.mopBucket(fr(3.95, 1.75, 'E'), 0, 0); FURN.plant(fr(5.6, .35, 'N'), 0, 0, {s: .9});
    for (const v of [.5, .9]) b(4.8, 6.6, 2.6, 2.62, v - .01, v + .01, '#c8ccce'); for (const [u, v, c] of [[5.1, .5, '#e8e4dc'], [5.7, .5, '#8a5a6a'], [6.2, .9, '#f2f2f2']]) b(u - .2, u + .2, 1.8, 2.59, v - .02, v + .02, c);
    // ===== 次卧套房（东南，正对湖）：1.5 米床、衣柜、卫生间（淋浴、坐便、台盆）=====
    f.rigid(15.95, 2.4, () => {
    FURN.bed(fr(15.95, 2.4, 'W'), {w: 1.5, l: 2.0, wood: '#d8d0c4', sheet: '#d8d0c0', turn: '#eeeae2', head: '#b8ac9c', headH: 1.05, foot: false}); FURN.nightstand(fr(15.95, 3.45, 'W'), '#d8d0c4');
    });
    FURN.wardrobe(fr(13.35, 1.0, 'E'), {w: 1.4, h: 2.4, d: .55, c: '#ece9e3', mirror: false}); FURN.plant(fr(13.6, 4.0, 'E'), 0, 0, {s: .8, pot: '#e8e4dc'});
    FURN.vanity(fr(15.95, 5.85, 'W'), {w: .7}); FURN.mirrorCab(fr(15.95, 5.85, 'W'), {w: .6}); FURN.toilet(fr(15.95, 4.8, 'W'), {c: '#f8f8f6'});
    f.rigid(14.35, 5.85, () => {
    FURN.shower(fr(14.35, 5.85, 'E'), {curtain: null, w: .8, d: .8}); b(15.15, 15.17, 0, 2.0, 5.45, 6.25, gm);
    });
    // ===== 公卫：浴室柜 + 镜柜、坐便、淋浴（玻璃隔断）=====
    FURN.vanity(fr(6.85, 7.2, 'W'), {w: .8}); FURN.mirrorCab(fr(6.85, 7.2, 'W'), {w: .7}); FURN.toilet(fr(5.25, 8.0, 'E'), {c: '#f8f8f6'});
    f.rigid(5.25, 9.2, () => {
    FURN.shower(fr(5.25, 9.2, 'E'), {curtain: null, w: .9, d: .85}); b(5.25, 6.1, 0, 2.0, 8.72, 8.74, gm);
    }); FURN.towelRack(fr(5.25, 7.3, 'E'), {w: .4, towels: ['#e8d8c8']});
    // ===== 25 楼电梯厅：两部电梯、对门 2502、消防栓箱、绿植 =====
    for (const u of [17, 19]) {b(u - .55, u + .55, 0, 2.4, 6.4, 6.44, '#b9a27a'); b(u - .48, u + .48, 0, 2.2, 6.44, 6.46, '#c8c4bc'); b(u - .005, u + .005, 0, 2.2, 6.46, 6.47, '#6a6e72');
      picture(u, 6.47, 2.55, .3, .16, 'N', (q, w, h) => {q.fillStyle = '#101418'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff5a3a'; q.font = `bold ${h * .7}px monospace`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('25', w / 2, h / 2);});}
    b(17.95, 18.05, 1.05, 1.35, 6.41, 6.44, '#c8ccce'); Cy(18, 6.45, .018, 1.12, 1.14, f.lampM, 8); Cy(18, 6.45, .018, 1.25, 1.27, f.lampM, 8);
    picture(LB[1] - .11, 6.95, 1.1, 1.0, 2.2, 'W', (q, w, h) => {q.fillStyle = '#4a4440'; q.fillRect(0, 0, w, h); q.strokeStyle = '#2a2622'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.fillStyle = '#c8b890'; q.fillRect(w * .2, h * .45, 10, 40); q.fillStyle = '#b9a27a'; q.fillRect(w * .4, h * .12, w * .2, 22); q.fillStyle = '#222'; q.font = `bold 18px sans-serif`; q.textAlign = 'center'; q.fillText('2502', w / 2, h * .12 + 17);});
    b(20.6, 21.6, .4, 1.6, DU - .32, DU - .1, '#b8282a'); picture(21.1, DU - .33, 1.0, .9, 1.1, 'S', (q, w, h) => {q.fillStyle = '#c8302a'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2f2f2'; q.font = `bold ${w * .16}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('消火栓', w / 2, h * .25); q.fillStyle = '#9ad0e8'; q.fillRect(w * .15, h * .35, w * .7, h * .5);});
    picture(14.11, 7.95, 1.5, .26, .36, 'E', (q, w, h) => {q.fillStyle = '#2e2a26'; q.fillRect(0, 0, w, h); q.fillStyle = '#d8c08a'; q.font = `bold ${w * .32}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('2501', w / 2, h / 2);});
    FURN.plant(fr(14.5, DU - .15, 'S'), 0, 0, {s: 1.2, pot: '#3a3a3a'}); b(14.2, 14.9, 0, .01, 6.55, 7.35, '#5a544c');

    // 入户门（2501，玄关东墙）：深色木纹防盗门、指纹锁，合页在南边，往屋里开，按 F 开关
    const DD = f.W ? f.W.door(6.45, 7.45, 'v') : [6.45, 7.45], DU_ = f.W ? f.W.u(14) : 14; const dg = new T.Group(); dg.position.set(DU_, 0, -DD[0]); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 280); q.fillStyle = '#4a3a2e'; q.fillRect(0, 0, 128, 280); q.strokeStyle = '#2e241c'; q.lineWidth = 2; for (let x = 8; x < 128; x += 10) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 3, 280); q.stroke();}
      q.strokeStyle = '#b9a27a'; q.lineWidth = 3; q.strokeRect(12, 14, 104, 252); q.fillStyle = '#1a1c1e'; q.fillRect(88, 126, 26, 50); q.fillStyle = '#4ab0e0'; q.fillRect(93, 136, 16, 4); q.fillStyle = '#c8b890'; q.fillRect(94, 150, 14, 18); return ctx.ctex(c, false);})(), roughness: .5, metalness: .2});
    dm.userData.toy = true; const leaf = new T.Mesh(new T.BoxGeometry(.07, 2.18, 1.0), dm); leaf.position.set(0, 1.09, -.5); dg.add(leaf);
    let open = false, ang = 0; const setDoor = o => {open = o; toast(o ? '开门' : '关门', '湖畔润璟 2501');};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y25) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > DU_ - .15 && u < DU_ + .15 && v > DD[0] && v < DD[1];});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: 14, v: 6.95, r: 1.0, label: () => open ? ['关门', '2501 入户门'] : ['开门', '2501 · 指纹锁'], act: () => setDoor(!open)});
    addIA({id: 'down', u: 18, v: 6.95, r: .7, label: () => ['坐电梯下楼', '湖畔润璟 2 号楼 · 1 楼大堂'], act: () => goDown()});
    // 交互：四张床、电视、功夫茶、冰箱、做饭、浴缸、两个淋浴、洗衣机、看湖
    const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
    addIA({id: 'bed', u: 2.6, v: 3.0, r: .9, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧套房 · 转角窗大床'], act: () => KIT.sleep()});
    addIA({id: 'bed2', u: 2.85, v: 8.3, r: .9, own: true, label: () => ['在次卧睡一觉', '北面次卧 · 体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed3', u: 5.2, v: 2.6, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'bed4', u: 14.9, v: 3.7, r: .8, own: true, label: () => ['在次卧套房睡一觉', '窗外就是湖 · 体力回满'], act: () => KIT.sleep()});
    addIA({id: 'tv', u: 8.3, v: 4.4, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '75 寸挂墙电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 8.9, v: 2.0, r: .6, own: true, label: () => ['泡一壶功夫茶', '大理石茶几 · 大红袍 · 体力 +8'], act: () => KIT.tea([8.95, 3.2])});
    addIA({id: 'fridge', u: 11.0, v: 8.05, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶杨桃汁' : '拿瓶杨桃汁 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的冰镇杨桃汁', id: 'home_ytz', st: 12})});
    addIA({id: 'cook', u: 11.2, v: 7.3, r: .8, own: true, label: () => ['做饭', '燃气灶 · 炖姜母鸭或照菜谱做家常菜'], act: () => KIT.cook([11.95, 8.0], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '炖一锅姜母鸭', id: 'home_jmy', st: 30, d: '老姜、麻油炖的番鸭，满屋子香'})});
    addIA({id: 'shower', u: 1.3, v: 8.6, r: .6, own: true, label: () => ['泡个热水澡', '主卫浴缸 · 体力 +30'], act: () => KIT.shower([.5, 8.6])});
    addIA({id: 'shower2', u: 6.3, v: 8.3, r: .6, own: true, label: () => ['冲个热水澡', '公卫 · 体力 +30'], act: () => KIT.shower([5.7, 9.2])});
    addIA({id: 'washer', u: 4.9, v: .9, r: .7, own: true, label: () => ['洗一桶衣服', '南阳台 · 洗完直接烘干'], act: () => KIT.washer()});
    addIA({id: 'lake', u: 10.0, v: .7, r: .9, label: () => ['看湖', '湖边水库 · 环湖步道'], act: () => toast('湖边水库', night() ? '对岸灯一圈一圈亮着，湖面很静' : '湖面就在落地窗外铺开，环湖步道上有人在跑步')});
  }

  // ---- 进出：楼下大堂 ↔ 25 楼电梯厅（坐电梯过场）----
  const standG = (() => {const [x, z] = L2W(W.u(18), DU1 + 2.6), [tx, tz] = L2W(W.u(18), DU1); return {x, z, yaw: Math.atan2(tx - x, tz - z)};})();
  const P_ = () => ctx.__P;
  function goUp() {fl.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    fl.cut('🛗 电梯上行…', '1 → 25 楼 · 叮', () => {const [x, z] = L2W(W.u(18), W.v(7.6)), [tx, tz] = L2W(W.u(14), W.v(6.95)); P.x = x; P.z = z; P.y = Y25; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => toast('湖畔润璟 2 号楼 · 25 楼', ctx.homes && ctx.homes.state().owned.includes('hupan') ? '2501 是你家 · 出电梯往西，门口按 F 开门' : '2501 样板间 · 出电梯往西，门口按 F 开门参观'), 2400);}
  function goDown() {const P = P_(); if (!P) return; fl.cut('🛗 电梯下行…', '25 → 1 楼', () => {if (ctx.teleport) ctx.teleport(standG.x, standG.z); P.x = standG.x; P.z = standG.z; P.y = ctx.ground(standG.x, standG.z); P.vy = 0; P.yaw = standG.yaw + Math.PI;}, () => toast('湖畔润璟', '湖边水库东岸 · 湖景四房'), 1800);}
  let nearDoor = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return; const vis = fl.built() && fl.g.visible; if (ph[0].visible === vis) for (const o of ph) o.visible = !vis;
    const [u, v] = W2L(P.x, P.z); const n = walkMode() && !UI.busy() && u > CU1[0] - 1 && u < CU1[1] + 1 && v > DU1 && v < DU1 + 3.8 && Math.abs(P.y - g0) < 2.5;
    if (n !== nearDoor) {nearDoor = n; UI.prompt('hupan_door', n ? '按 F · 坐电梯上楼' : '', n ? '湖畔润璟 2 号楼 · 25 楼 2501' : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); nearDoor = false; UI.prompt('hupan_door', ''); goUp();}, true);
  return ctx.homeHupan = {fl, SITE, Y25, g0, stand: standG, goUp, goDown, L2W, W2L};
}
